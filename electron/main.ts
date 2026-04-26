import { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, nativeImage } from 'electron'
import path from 'path'
import fs from 'fs'
import http from 'http'
import net from 'net'
import { initAutoUpdater } from './updater'

// ── Import Express app directly (no spawn) ────────────────
import { createExpressApp } from '../server/app'
import { initDatabase } from './db-init'
import { startBackupScheduler, createManualBackup } from './backup'
import { Logger, setupGlobalErrorHandlers } from './logger'
import { checkLicense, activateLicense, LicenseCheckResult } from './licenseManager'

const isDev = process.env.NODE_ENV === 'development'
const RENDERER_PORT = 3000
const NEXT_PORT = 3786 // production Next.js server port

let mainWindow: BrowserWindow | null = null
let splashWindow: BrowserWindow | null = null
let licenseStatus: LicenseCheckResult | null = null
let tray: Tray | null = null

// ── Server instance stored globally ──────────────────────
let httpServer: http.Server | null = null
let actualPort = 3785

// ── Paths ────────────────────────────────────────────────
const userData   = app.getPath('userData')
const dbPath     = path.join(userData, 'clinic.db')
const logsPath   = path.join(userData, 'logs')
const backupPath = path.join(userData, 'backups')

// Ensure dirs exist
for (const dir of [logsPath, backupPath]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

const logger = new Logger(logsPath, 'main')
setupGlobalErrorHandlers(logger)

// ── Single instance ──────────────────────────────────────
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  dialog.showErrorBox(
    'Already Running',
    'Clinic Management System is already running.\nCheck the system tray.'
  )
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })
}

// ── JWT Secret ───────────────────────────────────────────
function getOrCreateJWTSecret(): string {
  const secretFile = path.join(userData, '.jwt_secret')
  if (fs.existsSync(secretFile)) {
    return fs.readFileSync(secretFile, 'utf-8').trim()
  }
  const crypto = require('crypto')
  const secret = crypto.randomBytes(64).toString('hex')
  fs.writeFileSync(secretFile, secret, { mode: 0o600 })
  return secret
}

// ── Find available port ───────────────────────────────────
async function findFreePort(startPort: number): Promise<number> {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.unref()
    server.on('error', () => {
      resolve(findFreePort(startPort + 1))
    })
    server.listen(startPort, '127.0.0.1', () => {
      server.close(() => resolve(startPort))
    })
  })
}

// ── Kill any process using a port (Windows) ───────────────
function killPortWindows(port: number): void {
  try {
    const { execSync } = require('child_process')
    // Find PID using the port
    const result = execSync(
      `netstat -ano | findstr :${port}`,
      { encoding: 'utf8', windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
    )
    const lines = result.split('\n').filter((l: string) => l.includes('LISTENING'))
    for (const line of lines) {
      const parts = line.trim().split(/\s+/)
      const pid = parts[parts.length - 1]
      if (pid && pid !== process.pid.toString()) {
        try {
          execSync(`taskkill /PID ${pid} /F`, { windowsHide: true, stdio: 'pipe' })
          logger.info(`[Port] Killed PID ${pid} on port ${port}`)
        } catch {
          // Ignore if already dead
        }
      }
    }
  } catch {
    // netstat failed or no process found — ignore
  }
}

// ── Add connection tracking for force-close ───────────────
function makeServerDestroyable(server: http.Server): void {
  const connections = new Map<string, net.Socket>()

  server.on('connection', (conn: net.Socket) => {
    const key = `${conn.remoteAddress}:${conn.remotePort}`
    connections.set(key, conn)
    conn.on('close', () => connections.delete(key))
  })

  ;(server as any).destroy = () => {
    for (const conn of connections.values()) {
      conn.destroy()
    }
    connections.clear()
  }
}

// ── Start Express server ──────────────────────────────────
async function startServer(): Promise<number> {
  // Try to free the preferred port first (Windows-specific)
  killPortWindows(3785)
  killPortWindows(3786)

  // Find a free port starting from 3785
  actualPort = await findFreePort(3785)

  // Set env vars before importing server
  process.env.PORT           = String(actualPort)
  process.env.DATABASE_PATH  = dbPath
  process.env.USER_DATA_PATH = userData
  process.env.JWT_SECRET     = getOrCreateJWTSecret()
  process.env.NODE_ENV       = isDev ? 'development' : 'production'

  const expressApp = await createExpressApp()

  return new Promise((resolve, reject) => {
    httpServer = expressApp.listen(actualPort, '127.0.0.1', () => {
      logger.info(`[Server] Running on http://127.0.0.1:${actualPort}`)
      resolve(actualPort)
    })

    httpServer!.on('error', (err: NodeJS.ErrnoException) => {
      logger.error('[Server] Error:', { err: err.message })
      reject(err)
    })

    // Make server destroyable for force-close
    makeServerDestroyable(httpServer!)
  })
}

// ── Graceful server shutdown ──────────────────────────────
async function stopServer(): Promise<void> {
  return new Promise((resolve) => {
    if (!httpServer) return resolve()

    // Force close after 3 seconds
    const timeout = setTimeout(() => {
      logger.info('[Server] Force closing...')
      ;(httpServer as any)?.destroy?.()
      httpServer = null
      resolve()
    }, 3000)

    httpServer.close(() => {
      clearTimeout(timeout)
      httpServer = null
      logger.info('[Server] Stopped cleanly')
      resolve()
    })

    // Close all open connections immediately
    httpServer.closeAllConnections?.()
  })
}

// ── Start Next.js standalone server in production ────────
async function startNextServer(): Promise<number> {
  // Resolve the standalone directory
  const standaloneDir = app.isPackaged
    ? path.join(process.resourcesPath!, 'nextjs-standalone')
    : path.join(__dirname, '../../.next/standalone')

  const serverJs = path.join(standaloneDir, 'server.js')

  logger.info(`Next.js standalone dir: ${standaloneDir}`)
  logger.info(`Next.js server.js exists: ${fs.existsSync(serverJs)}`)

  if (!fs.existsSync(serverJs)) {
    throw new Error(`Next.js standalone server not found at: ${serverJs}`)
  }

  // Set environment for Next.js standalone server
  process.env.PORT = String(NEXT_PORT)
  process.env.HOSTNAME = '127.0.0.1'
  process.env.NODE_ENV = 'production'

  // The standalone server needs to run from its own directory
  // so it can find .next/server/ and .next/static/ relative to itself
  process.chdir(standaloneDir)

  // Require the standalone server — this starts Next.js
  require(serverJs)
  logger.info(`Next.js server starting on http://127.0.0.1:${NEXT_PORT}`)

  // Wait for the server to be ready
  await waitForServer(`http://127.0.0.1:${NEXT_PORT}`, 15000)
  logger.info('Next.js server ready')

  return NEXT_PORT
}

function waitForServer(url: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    function tryConnect() {
      const req = http.get(url, (res) => {
        res.resume()
        resolve()
      })
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server at ${url} did not start within ${timeoutMs}ms`))
        } else {
          setTimeout(tryConnect, 200)
        }
      })
      req.end()
    }
    tryConnect()
  })
}


// ── Asset path helper ────────────────────────────────────
function getAssetPath(...segments: string[]): string {
  const base = app.isPackaged
    ? path.join(process.resourcesPath!, 'assets')
    : path.join(__dirname, '../../assets')
  return path.join(base, ...segments)
}

// ── Splash window ────────────────────────────────────────
function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 500,
    height: 350,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
    icon: getAssetPath('icon.ico'),
  })
  splashWindow.loadFile(path.join(__dirname, 'splash.html'))
  splashWindow.center()
}

// ── Main window ──────────────────────────────────────────
function createMainWindow(rendererPort: number) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    show: false,
    frame: true,
    titleBarStyle: 'default',
    icon: getAssetPath('icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true,
    },
  })

  // Dev → load Next.js dev server; Prod → load Next.js standalone server
  const appUrl = `http://127.0.0.1:${rendererPort}`
  logger.info(`Loading URL: ${appUrl}`)

  // ── License-aware URL routing ──────────────────────────
  if (licenseStatus) {
    const ls = licenseStatus.status
    if (ls === 'not_activated' || ls === 'revoked' || ls === 'hardware_mismatch') {
      mainWindow.loadURL(`${appUrl}/activate`)
    } else if (ls === 'expired') {
      mainWindow.loadURL(`${appUrl}/expired`)
    } else {
      mainWindow.loadURL(appUrl)
    }
  } else {
    mainWindow.loadURL(appUrl)
  }

  // Inject dynamic API port for frontend API calls
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow?.webContents.executeJavaScript(
      `window.__API_PORT__ = ${actualPort}; window.__API_BASE__ = 'http://127.0.0.1:${actualPort}/api';`
    )
  })

  // Show when ready
  mainWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close()
      splashWindow = null
    }
    mainWindow!.show()
    mainWindow!.maximize()
    logger.info('Main window shown')
  })

  // Prevent closing, minimize to tray instead
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault()
      mainWindow!.hide()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

// ── System Tray ──────────────────────────────────────────
function createTray() {
  const iconPath = getAssetPath('icon.ico')
  if (!fs.existsSync(iconPath)) {
    logger.warn('Tray icon not found, skipping tray creation')
    return
  }

  try {
    const icon = nativeImage.createFromPath(iconPath)
    tray = new Tray(icon.resize({ width: 16, height: 16 }))

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open Clinic System / فتح نظام العيادة',
        click: () => {
          mainWindow?.show()
          mainWindow?.focus()
        },
      },
      { type: 'separator' },
      {
        label: 'Backup Now / نسخ احتياطي',
        click: async () => {
          const result = await createManualBackup(dbPath, backupPath)
          dialog.showMessageBox({
            type: result.success ? 'info' : 'error',
            title: 'Backup / نسخ احتياطي',
            message: result.success
              ? `Backup saved: ${result.path}`
              : result.error || 'Backup failed',
          })
        },
      },
      {
        label: 'Open Data Folder / فتح مجلد البيانات',
        click: () => shell.openPath(userData),
      },
      { type: 'separator' },
      {
        label: 'Quit / خروج',
        click: () => {
          app.isQuitting = true
          app.quit()
        },
      },
    ])

    tray.setToolTip('Clinic Management System / نظام إدارة العيادة')
    tray.setContextMenu(contextMenu)
    tray.on('double-click', () => {
      mainWindow?.show()
      mainWindow?.focus()
    })
  } catch (err) {
    logger.warn('Tray creation failed', { err: String(err) })
  }
}

// ── IPC Handlers ─────────────────────────────────────────
function registerIpcHandlers() {
  ipcMain.handle('get-user-data-path', () => userData)
  ipcMain.handle('get-db-path', () => dbPath)
  ipcMain.handle('get-app-version', () => app.getVersion())

  ipcMain.handle('create-backup', async () => {
    return createManualBackup(dbPath, backupPath)
  })

  ipcMain.handle('open-folder', (_: unknown, folderPath: string) => {
    shell.openPath(folderPath)
  })

  ipcMain.handle('save-file-dialog', async (_: unknown, { filename, data }: { filename: string; data: number[] }) => {
    const { filePath } = await dialog.showSaveDialog({
      defaultPath: filename,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })
    if (filePath) {
      fs.writeFileSync(filePath, Buffer.from(data))
      return { success: true, path: filePath }
    }
    return { success: false }
  })

  ipcMain.handle('print', () => {
    mainWindow?.webContents.print({ silent: false, printBackground: true })
  })

  // ── License IPC handlers ─────────────────────────────
  ipcMain.handle('activate-license', async (_: unknown, key: string) => {
    return await activateLicense(key)
  })

  ipcMain.handle('get-license-status', async () => {
    licenseStatus = await checkLicense()
    return licenseStatus
  })

  ipcMain.handle('open-whatsapp-renewal', () => {
    shell.openExternal('https://api.whatsapp.com/send/?phone=963937363122')
  })

  // ── Auto-update IPC handlers are registered in updater.ts ──
}

// ── App lifecycle ────────────────────────────────────────
app.whenReady().then(async () => {
  logger.info('App starting...')

  // 1. Show splash
  createSplashWindow()

  // 2. Init database (using better-sqlite3 — no Prisma CLI needed)
  try {
    initDatabase(dbPath)
    logger.info('Database ready')
  } catch (err) {
    logger.error('Database init failed', { err: String(err) })
    dialog.showErrorBox(
      'Database Error / خطأ في قاعدة البيانات',
      `Failed to initialize database.\n\nPath: ${dbPath}\n\nError: ${err}`
    )
    app.quit()
    return
  }

  // 3. Start Express API server (with dynamic port)
  try {
    const port = await startServer()
    logger.info(`Express API ready on port ${port}`)
  } catch (err) {
    logger.error('API server failed', { err: String(err) })
    dialog.showErrorBox(
      'Server Error / خطأ في الخادم',
      `Failed to start API server.\n\nError: ${err}\n\nCheck logs at: ${logsPath}`
    )
    app.quit()
    return
  }

  // 4. Determine the renderer port
  let rendererPort: number

  if (isDev) {
    // Dev: Next.js dev server runs separately on RENDERER_PORT
    rendererPort = RENDERER_PORT
    logger.info(`Dev mode: using Next.js dev server on port ${rendererPort}`)
  } else {
    // Production: Start Next.js standalone server
    try {
      rendererPort = await startNextServer()
      logger.info(`Production: Next.js server on port ${rendererPort}`)
    } catch (err) {
      logger.error('Next.js server failed', { err: String(err) })
      dialog.showErrorBox(
        'UI Error / خطأ في الواجهة',
        `Failed to start UI server.\n\nError: ${err}\n\nCheck logs at: ${logsPath}`
      )
      app.quit()
      return
    }
  }

  // 5. Check license before showing main window
  try {
    licenseStatus = await checkLicense()
    logger.info(`License status: ${licenseStatus.status}`)
  } catch (err) {
    logger.warn('License check failed, proceeding anyway', { err: String(err) })
    licenseStatus = { status: 'not_activated' }
  }

  // 6. Create main window + tray + IPC
  createMainWindow(rendererPort)
  createTray()
  registerIpcHandlers()

  // 7. Start backup scheduler
  startBackupScheduler(dbPath, backupPath)

  // 8. Background license verification every 24 hours
  setInterval(async () => {
    try {
      licenseStatus = await checkLicense()
      mainWindow?.webContents.send('license-status-update', licenseStatus)
      logger.info(`Background license check: ${licenseStatus.status}`)
    } catch (err) {
      logger.warn('Background license check failed', { err: String(err) })
    }
  }, 24 * 60 * 60 * 1000)

  // 9. Auto-update setup — pass getter to avoid stale window reference
  initAutoUpdater(() => mainWindow)

  logger.info('App ready')
})

app.on('window-all-closed', () => {
  // Keep running in tray on Windows — only quit from tray menu
})

// ── CRITICAL: Proper cleanup before quit ─────────────────
app.on('before-quit', async (event) => {
  if (!app.isQuitting) {
    event.preventDefault()
    app.isQuitting = true

    logger.info('[Main] Shutting down...')

    // Stop server gracefully
    await stopServer()

    // Destroy tray
    tray?.destroy()
    tray = null

    // Now actually quit
    app.quit()
  }
})

// Extend app type for quitting flag
declare global {
  namespace Electron {
    interface App {
      isQuitting: boolean
    }
  }
}
app.isQuitting = false


