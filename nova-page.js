/* ============================================================
   NOVA v27.47 — page summarize / translate
   Only the address leaves the device. The Worker fetches the page,
   pulls the readable text out of it, and the model summarizes or
   translates it. If a site blocks the Worker, we say so plainly.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_PAGE) return;

  const WORKER = 'https://flat-moon-35a6.youssefzyada4292.workers.dev';
  const CLIENT = 'nova-windows-v27.47';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let panel = null;

  function build() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'novaPagePanel';
    panel.className = 'no-i18n';
    panel.innerHTML = ''
      + '<div class="npp-head"><b>لخّص أو ترجم صفحة</b><button type="button" class="npp-x" aria-label="اقفل">✕</button></div>'
      + '<div class="npp-hint">اكتب عنوان الصفحة. العنوان بس هو اللي بيتبعت للسيرفر، والسيرفر بيقرا الصفحة ويرجّع الملخص.</div>'
      + '<div class="npp-row"><input class="npp-url" id="nppUrl" placeholder="https://…" autocomplete="off" dir="ltr"></div>'
      + '<div class="npp-row npp-acts">'
      + '  <button type="button" class="npp-go" data-mode="summarize">لخّص</button>'
      + '  <button type="button" class="npp-go ghost" data-mode="translate">ترجم للعربي</button>'
      + '</div>'
      + '<div class="npp-out" id="nppOut"></div>';
    document.body.appendChild(panel);
    panel.querySelector('.npp-x').onclick = () => panel.classList.remove('open');
    panel.querySelectorAll('.npp-go').forEach(b => b.onclick = () => run(panel.querySelector('#nppUrl').value, b.dataset.mode));
    panel.querySelector('#nppUrl').addEventListener('keydown', e => { if (e.key === 'Enter') run(e.target.value, 'summarize'); });
    return panel;
  }

  function out(html, cls) {
    const el = panel.querySelector('#nppOut');
    el.className = 'npp-out' + (cls ? ' ' + cls : '');
    el.innerHTML = html;
  }

  async function run(raw, mode) {
    const url = String(raw || '').trim();
    if (!url) { out('اكتب عنوان الصفحة الأول.', 'bad'); return; }
    if (!/^https?:\/\//i.test(url)) { out('العنوان لازم يبدأ بـ http أو https.', 'bad'); return; }
    out('<span class="npp-dots"><span></span><span></span><span></span></span> بقرا الصفحة…');
    panel.querySelectorAll('.npp-go').forEach(b => b.disabled = true);
    try {
      const r = await fetch(WORKER + '/page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-NOVA-Client': CLIENT },
        body: JSON.stringify({ url, mode: mode === 'translate' ? 'translate' : 'summarize', lang: 'ar' })
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 404 || r.status === 405) throw new Error('ENDPOINT_MISSING');
      if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
      if (!j.text) throw new Error('EMPTY');
      const title = j.title ? '<div class="npp-title">' + esc(j.title) + '</div>' : '';
      const src = '<div class="npp-src" dir="ltr">' + esc(url) + '</div>';
      const body = esc(j.text).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>');
      out(title + '<p>' + body + '</p>' + src);
    } catch (e) {
      const m = String(e && e.message || e);
      if (m === 'ENDPOINT_MISSING') out('خدمة لخّص/ترجم الصفحة لسه مش مفعّلة على السيرفر. الكود جاهز ومحتاج النشر على Worker.', 'bad');
      else if (m === 'EMPTY') out('السيرفر رجع صفحة فاضية. جرّب عنوان تاني.', 'bad');
      else if (/blocked|403|401|captcha/i.test(m)) out('الموقع رفض إن السيرفر يقرا الصفحة دي. جرّب موقع تاني، أو افتح الصفحة في المتصفح الحقيقي.', 'bad');
      else if (/Failed to fetch|NetworkError|load failed/i.test(m)) {
        /* the Worker answers with CORS headers only on routes it knows; a bare 404 looks like a network error,
           so ask the Worker itself whether it is reachable before blaming the connection */
        let reachable = false;
        try { await fetch(WORKER + '/chat', { method: 'OPTIONS', mode: 'cors' }); reachable = true; } catch (e2) { reachable = false; }
        out(reachable
          ? 'خدمة لخّص/ترجم الصفحة لسه مش مفعّلة على السيرفر. الكود جاهز ومحتاج النشر على Worker.'
          : 'مش قادر أوصل للسيرفر. اتأكد من النت.', 'bad');
      }
      else out('مقدرتش ألخّص الصفحة: ' + esc(m), 'bad');
    } finally {
      panel.querySelectorAll('.npp-go').forEach(b => b.disabled = false);
    }
  }

  window.NOVA_PAGE = {
    open(url) {
      build().classList.add('open');
      if (url) build().querySelector('#nppUrl').value = url;
    },
    close() { if (panel) panel.classList.remove('open'); },
    run
  };
})();
