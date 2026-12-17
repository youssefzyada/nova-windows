/* ============================================================
   NOVA Desktop v27.17 — phone input + layout behaviour
   - portrait phones: windows open full-screen instead of hidden behind a gate
   - every input is made typable on iOS (no readonly/disabled, tap focuses it)
   - keyboard: window height follows the visual viewport
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_PHONE) return;
  window.NOVA_PHONE = true;

  const portraitPhone = () =>
    matchMedia('(orientation:portrait) and (max-width:900px)').matches;

  /* ---- keyboard height as a CSS var ---- */
  const vv = window.visualViewport;
  const syncKb = () => {
    if (!vv) return;
    const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    document.documentElement.style.setProperty('--kb', kb + 'px');
  };
  if (vv) {
    vv.addEventListener('resize', syncKb);
    vv.addEventListener('scroll', syncKb);
    syncKb();
  }

  /* ---- windows fill the screen in portrait ---- */
  const fitWin = w => {
    if (!w || !w.el) return;
    if (!portraitPhone()) return;
    try { if (!w.max) WM.maximize(w); } catch (_) {}
  };

  const boot = () => {
    if (typeof WM === 'undefined') { setTimeout(boot, 200); return; }
    if (!WM.__phoneWrapped) {
      const open = WM.open.bind(WM);
      WM.open = function (id, opts) { const w = open(id, opts); setTimeout(() => fitWin(w), 0); return w; };
      WM.__phoneWrapped = true;
    }
    const refit = () => { if (portraitPhone()) WM.wins.forEach(fitWin); };
    refit();
    window.addEventListener('orientationchange', () => setTimeout(refit, 300));
    window.addEventListener('resize', () => setTimeout(refit, 200));
  };
  boot();

  /* ---- inputs: make them typable, and focus on the tap itself ---- */
  const prep = el => {
    if (!el || !el.tagName) return;
    const t = el.tagName;
    if (t !== 'INPUT' && t !== 'TEXTAREA') return;
    if (el.hasAttribute('readonly')) el.removeAttribute('readonly');
    if (el.hasAttribute('disabled')) el.removeAttribute('disabled');
    if (!el.getAttribute('autocapitalize')) el.setAttribute('autocapitalize', 'off');
    if (!el.getAttribute('autocorrect')) el.setAttribute('autocorrect', 'off');
    if (!el.hasAttribute('spellcheck')) el.setAttribute('spellcheck', 'false');
    if (t === 'INPUT' && (el.type === 'text' || el.type === 'search') && !el.getAttribute('enterkeyhint'))
      el.setAttribute('enterkeyhint', 'go');
  };

  /* On touch, the tap itself focuses the field: forcing focus here (and moving the caret)
     is what left iOS fields focused but unable to take typing after the first send. */
  const focusField = el => {
    if (!el) return;
    if (document.activeElement === el) return;
    const touch = (window.matchMedia && window.matchMedia('(hover:none)').matches) || ('ontouchstart' in window);
    if (touch) return;
    try { el.focus({ preventScroll: true }); } catch (_) { try { el.focus(); } catch (__) {} }
  };

  const onTap = e => {
    const el = e.target && e.target.closest ? e.target.closest('input,textarea') : null;
    if (!el) return;
    prep(el);
    focusField(el);
  };

  // capture phase: runs before the app's own handlers can swallow the tap
  document.addEventListener('pointerup', onTap, true);
  document.addEventListener('touchend', onTap, { capture: true, passive: true });
  document.addEventListener('click', onTap, true);
  document.addEventListener('focusin', e => { prep(e.target); syncKb(); }, true);

  /* keep a focused field above the keyboard */
  document.addEventListener('focusin', e => {
    const el = e.target;
    if (!el || !el.closest) return;
    if (!el.closest('input,textarea')) return;
    setTimeout(() => { try { el.scrollIntoView({ block: 'nearest' }); } catch (_) {} }, 260);
  }, true);
})();
