/* ============================================================
   NOVA v27.52 — stay current
   The bare address must serve the newest build, not whatever the
   browser or the service worker kept. On every load we ask for a
   tiny version.json (never cached) and, if this page is older than
   what is published, we drop the caches, drop the service worker
   and reload once onto the current build.
   ============================================================ */
(() => {
  'use strict';
  const RUNNING = document.documentElement.getAttribute('data-nova-version') || '';
  /* the tab always names the build it is really running, never a stale hard-coded title */
  if (RUNNING) { try { document.title = 'NOVA v' + RUNNING; } catch (e) {} }
  const GUARD = 'nova.version.reload';
  const check = async () => {
    try {
      if (!navigator.onLine) return;
      const r = await fetch('version.json?ts=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      const latest = String(j && j.v || '');
      if (!latest || !RUNNING || latest === RUNNING) return;
      if (sessionStorage.getItem(GUARD) === latest) return;   /* already tried once */
      sessionStorage.setItem(GUARD, latest);
      if (window.caches && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(reg => reg.unregister()));
      }
      const url = new URL(location.href);
      url.searchParams.set('v', latest);
      url.searchParams.set('fresh', String(Date.now()));
      location.replace(url.toString());
    } catch (e) {}
  };
  if (document.readyState === 'complete') setTimeout(check, 1200);
  else window.addEventListener('load', () => setTimeout(check, 1200));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  window.NOVA_VERSION_CHECK = check;
})();
