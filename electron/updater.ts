import { autoUpdater } from "electron-updater";
import { BrowserWindow, ipcMain } from "electron";
import log from "electron-log";

autoUpdater.logger = log;
(autoUpdater.logger as any).transports.file.level = "info";
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

// Use a getter function instead of direct reference
// This prevents stale window reference issues
export function initAutoUpdater(getWindow: () => BrowserWindow | null) {
  function send(channel: string, data?: any) {
    const win = getWindow();
    if (!win || win.isDestroyed()) {
      log.warn(`[updater] Cannot send "${channel}" — window not ready`);
      return;
    }
    // Wait for renderer to finish loading before sending
    if (win.webContents.isLoading()) {
      win.webContents.once("did-finish-load", () => {
        win.webContents.send(channel, data);
      });
    } else {
      win.webContents.send(channel, data);
    }
  }

  autoUpdater.on("checking-for-update", () => {
    log.info("[updater] checking-for-update");
  });

  autoUpdater.on("update-not-available", (info) => {
    log.info("[updater] update-not-available — already on latest:", info.version);
  });

  autoUpdater.on("update-available", (info) => {
    log.info("[updater] update-available:", info.version);
    send("update-available", { version: info.version, releaseDate: info.releaseDate });
  });

  autoUpdater.on("download-progress", (progress) => {
    const percent = Math.round(progress.percent);
    log.info(`[updater] download-progress: ${percent}%`);
    send("update-progress", {
      percent,
      transferred: progress.transferred,
      total: progress.total,
      bytesPerSecond: progress.bytesPerSecond,
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    log.info("[updater] update-downloaded:", info.version);
    send("update-downloaded", { version: info.version });
  });

  autoUpdater.on("error", (err) => {
    log.error("[updater] error:", err.message);
    // Don't send error to UI — silent fail for background updates
  });

  ipcMain.handle("install-update", () => {
    log.info("[updater] installing update...");
    autoUpdater.quitAndInstall(false, true);
  });

  ipcMain.handle("check-for-updates", () => {
    return autoUpdater.checkForUpdates();
  });

  // Check after 10 seconds — gives renderer time to mount and register listeners
  setTimeout(() => {
    log.info("[updater] running startup check...");
    autoUpdater.checkForUpdates().catch((e) =>
      log.error("[updater] startup check failed:", e.message)
    );
  }, 10000);

  // Re-check every 6 hours
  setInterval(() => {
    autoUpdater.checkForUpdates().catch((e) =>
      log.error("[updater] interval check failed:", e.message)
    );
  }, 6 * 60 * 60 * 1000);
}
