import { contextBridge, ipcRenderer } from 'electron'

// Expose safe API to renderer (Next.js)
contextBridge.exposeInMainWorld('electronAPI', {
  // System info
  getUserDataPath: () => ipcRenderer.invoke('get-user-data-path'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),

  // Backup
  createBackup: () => ipcRenderer.invoke('create-backup'),
  openFolder: (p: string) => ipcRenderer.invoke('open-folder', p),

  // File operations
  saveFile: (filename: string, data: number[]) =>
    ipcRenderer.invoke('save-file-dialog', { filename, data }),

  // Print
  print: () => ipcRenderer.invoke('print'),

  // License management
  activateLicense: (key: string) => ipcRenderer.invoke('activate-license', key),
  getLicenseStatus: () => ipcRenderer.invoke('get-license-status'),
  openWhatsappRenewal: () => ipcRenderer.invoke('open-whatsapp-renewal'),
  onLicenseStatusUpdate: (callback: (status: any) => void) =>
    ipcRenderer.on('license-status-update', (_event, status) => callback(status)),

  // Auto-update
  onUpdateAvailable: (callback: (info: { version: string; releaseDate: string }) => void) =>
    ipcRenderer.on('update-available', (_event, info) => callback(info)),

  onUpdateProgress: (callback: (progress: { percent: number; bytesPerSecond: number }) => void) =>
    ipcRenderer.on('update-progress', (_event, progress) => callback(progress)),

  onUpdateDownloaded: (callback: (info: { version: string }) => void) =>
    ipcRenderer.on('update-downloaded', (_event, info) => callback(info)),

  onUpdateError: (callback: (err: { message: string }) => void) =>
    ipcRenderer.on('update-error', (_event, err) => callback(err)),

  installUpdate: () => ipcRenderer.invoke('install-update'),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),

  // Check if running in Electron
  isElectron: true,
})

// TypeScript declaration for window.electronAPI
declare global {
  interface Window {
    electronAPI: {
      getUserDataPath: () => Promise<string>
      getAppVersion: () => Promise<string>
      createBackup: () => Promise<{ success: boolean; path?: string; error?: string }>
      openFolder: (path: string) => Promise<void>
      saveFile: (filename: string, data: number[]) => Promise<{ success: boolean; path?: string }>
      print: () => Promise<void>
      activateLicense: (key: string) => Promise<{ success: boolean; error?: string; data?: any }>
      getLicenseStatus: () => Promise<any>
      openWhatsappRenewal: () => Promise<void>
      onLicenseStatusUpdate: (callback: (status: any) => void) => void
      onUpdateAvailable: (callback: (info: { version: string; releaseDate: string }) => void) => void
      onUpdateProgress: (callback: (progress: { percent: number; bytesPerSecond: number }) => void) => void
      onUpdateDownloaded: (callback: (info: { version: string }) => void) => void
      onUpdateError: (callback: (err: { message: string }) => void) => void
      installUpdate: () => Promise<void>
      checkForUpdates: () => Promise<any>
      isElectron: boolean
    }
  }
}
