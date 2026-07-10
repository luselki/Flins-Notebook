const { ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');

function sendUpdate(ctx, channel, payload) {
  if (!ctx.mainWindow || ctx.mainWindow.isDestroyed()) return;
  ctx.mainWindow.webContents.send(channel, payload);
}

function initUpdater(ctx) {
  autoUpdater.logger = log;
  autoUpdater.logger.transports.file.level = 'info';
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  let downloadComplete = false;
  let installWhenReady = false;

  autoUpdater.on('checking-for-update', () => {
    log.info('Checking for update…');
  });

  autoUpdater.on('update-available', (info) => {
    downloadComplete = false;
    log.info(`Update available: ${info.version} (current: ${ctx.app.getVersion()})`);
    if (typeof ctx.showMainWindow === 'function') {
      ctx.showMainWindow();
    }
    sendUpdate(ctx, 'update:available', { version: info.version });
  });

  autoUpdater.on('update-not-available', (info) => {
    log.info(`Update not available (latest: ${info.version}, current: ${ctx.app.getVersion()})`);
  });

  autoUpdater.on('download-progress', (progress) => {
    const percent = Math.round(progress.percent || 0);
    sendUpdate(ctx, 'update:progress', { percent });
  });

  autoUpdater.on('update-downloaded', (info) => {
    downloadComplete = true;
    log.info(`Update downloaded: ${info.version}`);
    sendUpdate(ctx, 'update:downloaded', { version: info.version });
    if (installWhenReady) {
      installWhenReady = false;
      autoUpdater.quitAndInstall();
    }
  });

  autoUpdater.on('error', (err) => {
    log.error('Auto-update error:', err);
    sendUpdate(ctx, 'update:error', { message: err?.message || String(err) });
  });

  ipcMain.handle('update:install-now', () => {
    if (downloadComplete) {
      autoUpdater.quitAndInstall();
      return { status: 'installing' };
    }
    installWhenReady = true;
    return { status: 'waiting' };
  });

  ipcMain.handle('update:install-on-quit', () => ({ status: 'ok' }));
  ipcMain.handle('update:dismiss', () => ({ status: 'ok' }));

  if (!ctx.app.isPackaged) {
    log.info('Skipping update check (unpackaged / dev build)');
    return;
  }

  const runCheck = () => {
    autoUpdater.checkForUpdates().catch((err) => {
      log.error('checkForUpdates failed:', err);
    });
  };

  const win = ctx.mainWindow;
  if (win && !win.isDestroyed()) {
    const start = () => setTimeout(runCheck, 800);
    if (win.webContents.isLoading()) {
      win.webContents.once('did-finish-load', start);
    } else {
      start();
    }
  } else {
    runCheck();
  }
}

module.exports = { initUpdater };
