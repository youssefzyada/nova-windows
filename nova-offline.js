/* ============================================================
   NOVA v27.44 — offline
   NOVA is an installed app: the shell, the apps and his files
   live on the device. This shows him when the network is gone
   and says plainly what still works.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_OFFLINE) return;

  let pill = null;
  const ensure = () => {
    if (pill) return pill;
    pill = document.createElement('div');
    pill.id = 'novaOffline';
    pill.className = 'no-i18n';
    pill.innerHTML = '<b>غير متصل</b><span>NOVA شغال من النسخة المحفوظة على الجهاز. الملفات والتطبيقات شغالة، والبحث وNOVA AI محتاجين نت.</span>';
    document.body.appendChild(pill);
    return pill;
  };

  const show = on => {
    const el = ensure();
    el.classList.toggle('on', !!on);
    document.documentElement.classList.toggle('nova-offline', !!on);
  };

  const sync = () => show(!navigator.onLine);
  /* the events are the browser telling us the state changed: trust them over navigator.onLine */
  window.addEventListener('online', () => show(false));
  window.addEventListener('offline', () => show(true));
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('load', () => setTimeout(sync, 800));
  sync();

  window.NOVA_OFFLINE = {
    isOffline: () => !navigator.onLine,
    refresh: sync,
    /* used by tests and by the AI when a request fails with no network */
    setForTest(v) { show(!!v); }
  };
})();
