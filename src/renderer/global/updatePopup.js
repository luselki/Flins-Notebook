function initUpdatePopup() {
  if (!window.updater) return;

  const overlay = document.getElementById('update-popup-overlay');
  const versionEl = document.getElementById('update-popup-version');
  const actionsEl = document.getElementById('update-popup-actions');
  const progressEl = document.getElementById('update-popup-progress');
  const percentEl = document.getElementById('update-popup-percent');
  const btnNow = document.getElementById('update-popup-now');
  const btnLater = document.getElementById('update-popup-later');

  if (!overlay || !versionEl || !actionsEl || !progressEl || !percentEl || !btnNow || !btnLater) {
    console.error('Update popup markup is incomplete');
    return;
  }

  let dismissed = false;
  let waitingForDownload = false;
  const cleanups = [];

  function showAvailable(version) {
    if (dismissed) return;
    versionEl.textContent = version;
    actionsEl.hidden = false;
    progressEl.hidden = true;
    btnNow.disabled = false;
    btnLater.disabled = false;
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
  }

  function showDownloading(percent) {
    actionsEl.hidden = true;
    progressEl.hidden = false;
    percentEl.textContent = String(Math.max(0, Math.min(100, Math.round(percent || 0))));
    btnNow.disabled = true;
    btnLater.disabled = true;
  }

  function hidePopup() {
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden', 'true');
  }

  async function chooseInstallOnQuit() {
    if (dismissed) return;
    dismissed = true;
    hidePopup();
    try {
      await window.updater.installOnQuit();
    } catch (err) {
      console.error('update:install-on-quit failed:', err);
    }
  }

  async function chooseInstallNow() {
    waitingForDownload = true;
    showDownloading(0);
    try {
      const result = await window.updater.installNow();
      if (result?.status === 'installing') {
        // App will restart; no further UI.
      }
    } catch (err) {
      console.error('update:install-now failed:', err);
      waitingForDownload = false;
      hidePopup();
    }
  }

  btnNow.addEventListener('click', (e) => {
    e.stopPropagation();
    chooseInstallNow();
  });

  btnLater.addEventListener('click', (e) => {
    e.stopPropagation();
    chooseInstallOnQuit();
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay && !waitingForDownload) {
      chooseInstallOnQuit();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (overlay.classList.contains('hidden') || waitingForDownload) return;
    chooseInstallOnQuit();
  });

  cleanups.push(window.updater.onAvailable(({ version }) => {
    showAvailable(version);
  }));

  cleanups.push(window.updater.onProgress(({ percent }) => {
    if (!waitingForDownload) return;
    showDownloading(percent);
  }));

  cleanups.push(window.updater.onDownloaded(() => {
    if (!waitingForDownload) return;
    // quitAndInstall is handled in main; keep progress visible until restart.
    showDownloading(100);
  }));

  cleanups.push(window.updater.onError((payload) => {
    console.error('Update error:', payload?.message || payload);
    waitingForDownload = false;
    hidePopup();
  }));

  window.addEventListener('beforeunload', () => {
    cleanups.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore
      }
    });
  });
}

window.initUpdatePopup = initUpdatePopup;
