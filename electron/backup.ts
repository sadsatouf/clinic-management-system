import fs from 'fs'
import path from 'path'

const MAX_BACKUPS = 7

// Called on app startup — schedules daily backup
export function startBackupScheduler(dbPath: string, backupDir: string): void {
  // Run immediately on startup (if no backup today)
  runDailyBackupIfNeeded(dbPath, backupDir)

  // Check every hour if daily backup is needed
  setInterval(() => {
    runDailyBackupIfNeeded(dbPath, backupDir)
  }, 60 * 60 * 1000)
}

function runDailyBackupIfNeeded(dbPath: string, backupDir: string): void {
  const today = new Date().toISOString().split('T')[0] // "2025-01-15"
  const todayBackup = path.join(backupDir, `clinic-${today}.db`)

  if (!fs.existsSync(todayBackup)) {
    try {
      createBackup(dbPath, backupDir, `clinic-${today}.db`)
      cleanOldBackups(backupDir)
    } catch (err) {
      console.error('[Backup] Failed to create daily backup:', err)
    }
  }
}

export async function createManualBackup(
  dbPath: string,
  backupDir: string
): Promise<{ success: boolean; path?: string; error?: string }> {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const filename = `clinic-manual-${timestamp}.db`
    const destPath = createBackup(dbPath, backupDir, filename)
    return { success: true, path: destPath }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}

function createBackup(dbPath: string, backupDir: string, filename: string): string {
  if (!fs.existsSync(dbPath)) {
    throw new Error('Database file not found')
  }

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true })
  }

  const destPath = path.join(backupDir, filename)
  fs.copyFileSync(dbPath, destPath)

  // Also copy WAL and SHM files if they exist (SQLite journal mode)
  const walPath = dbPath + '-wal'
  const shmPath = dbPath + '-shm'
  if (fs.existsSync(walPath)) {
    fs.copyFileSync(walPath, destPath + '-wal')
  }
  if (fs.existsSync(shmPath)) {
    fs.copyFileSync(shmPath, destPath + '-shm')
  }

  console.log(`[Backup] Created: ${destPath}`)
  return destPath
}

function cleanOldBackups(backupDir: string): void {
  const files = fs
    .readdirSync(backupDir)
    .filter(f => f.startsWith('clinic-') && f.endsWith('.db') && !f.includes('manual'))
    .sort() // oldest first

  if (files.length > MAX_BACKUPS) {
    const toDelete = files.slice(0, files.length - MAX_BACKUPS)
    toDelete.forEach(file => {
      fs.unlinkSync(path.join(backupDir, file))
      // Also clean up WAL/SHM if they exist
      const walFile = path.join(backupDir, file + '-wal')
      const shmFile = path.join(backupDir, file + '-shm')
      if (fs.existsSync(walFile)) fs.unlinkSync(walFile)
      if (fs.existsSync(shmFile)) fs.unlinkSync(shmFile)
      console.log(`[Backup] Deleted old backup: ${file}`)
    })
  }
}
