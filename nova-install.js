/* ============================================================
   NOVA Desktop v27.19 — install to the home screen
   - Android / desktop Chrome: catches beforeinstallprompt and offers a real Install button
   - iPhone / iPad Safari: shows the Add to Home Screen steps once (Safari has no install prompt)
   - Hidden entirely when NOVA is already running installed (display-mode: standalone)
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_INSTALL) return;
  window.NOVA_INSTALL = true;

  const KEY = 'nova.install.hint';
  const DAY = 864e5;

  const installed = () =>
    (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ||
    (window.matchMedia && matchMedia('(display-mode: fullscreen)').matches) ||
    navigator.standalone === true;

  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let deferred = null;
  let bar = null;

  function build(title, text, actionLabel, onAction) {
    if (bar) bar.remove();
    bar = document.createElement('div');
    bar.id = 'novaInstallBar';
    bar.className = 'no-i18n';
    bar.innerHTML = '<div class="ni-ic">N</div>'
      + '<div class="ni-tx"><b></b><span></span></div>'
      + (actionLabel ? '<button class="ni-go" type="button"></button>' : '')
      + '<button class="ni-x" type="button" aria-label="Dismiss">✕</button>';
    bar.querySelector('b').textContent = title;
    bar.querySelector('span').textContent = text;
    const go = bar.querySelector('.ni-go');
    if (go && actionLabel) {
      go.textContent = actionLabel;
      go.addEventListener('click', onAction);
    }
    bar.querySelector('.ni-x').addEventListener('click', () => {
      bar.classList.remove('on');
      try { localStorage.setItem(KEY, String(Date.now())); } catch (_) {}
    });
    document.body.appendChild(bar);
    requestAnimationFrame(() => bar.classList.add('on'));
    return bar;
  }

  const dismissedRecently = () => {
    try {
      const at = +(localStorage.getItem(KEY) || 0);
      return at && (Date.now() - at) < 3 * DAY;
    } catch (_) { return false; }
  };

  /* ---- Chrome / Edge / Android: the real install prompt ---- */
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    window.__novaInstallPrompt = true;
    if (installed()) return;
    build('Install NOVA', 'Add it to your home screen and open it like an app.', 'Install',
      async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } catch (_) {}
        deferred = null;
        if (bar) bar.classList.remove('on');
      });
  });

  window.addEventListener('appinstalled', () => {
    window.__novaInstalled = true;
    if (bar) bar.classList.remove('on');
  });

  /* ---- iOS Safari: no prompt exists, so show the two taps ---- */
  const iosHint = () => {
    if (installed() || dismissedRecently() || !isIOS()) return;
    build('Add NOVA to your Home Screen', 'Tap Share, then "Add to Home Screen". It opens full screen, like an app.',
      'Show me', () => {
        if (bar) bar.querySelector('.ni-tx span').textContent =
          'Tap the Share button at the bottom of Safari (square with an arrow), scroll, then tap "Add to Home Screen".';
      });
  };

  const start = () => {
    if (installed()) return;
    setTimeout(iosHint, 6000);
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
