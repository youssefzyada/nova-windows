/* ============================================================
   NOVA v27.42 — Downloads
   A real downloads manager: paste a link, NOVA fetches it,
   saves the bytes into the Files app and keeps the record.
   Everything stays on the device.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_DOWNLOADS) return;

  const KEY = 'nova.downloads';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const save = l => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 60))); } catch (e) {} };
  const kb = n => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' ميجا' : (n / 1024).toFixed(0) + ' كيلو');
  const when = ts => new Date(ts).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  const dlIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></svg>';

  function mount(body) {
    let list = load();

    body.innerHTML = ''
      + '<div class="nd">'
      + '  <div class="nd-head">'
      + '    <input class="nd-url" id="ndUrl" placeholder="الصق رابط ملف ونزّله" autocomplete="off">'
      + '    <button class="nd-go" id="ndGo" type="button">نزّل</button>'
      + '    <button class="nd-open" id="ndOpen" type="button">افتح الملفات</button>'
      + '  </div>'
      + '  <div class="nd-note" id="ndNote">الملف بيتحفظ في تطبيق الملفات على الجهاز. التنزيل بيشتغل لما الموقع يسمح بالقراءة من أصل تاني (CORS).</div>'
      + '  <div class="nd-list" id="ndList"></div>'
      + '</div>';

    const $ = sel => body.querySelector(sel);
    const listEl = $('#ndList');
    const noteEl = $('#ndNote');
    const input = $('#ndUrl');
    const go = $('#ndGo');

    const say = (msg, bad) => { noteEl.textContent = msg; noteEl.className = 'nd-note' + (bad ? ' bad' : ''); };

    function paint() {
      list = load();
      if (!list.length) {
        listEl.innerHTML = '<div class="nd-empty">مفيش تنزيلات لسه. الصق رابط ملف فوق واضغط «نزّل».</div>';
        return;
      }
      listEl.innerHTML = list.map((d, i) => ''
        + '<div class="nd-row' + (d.state === 'error' ? ' err' : '') + '">'
        + '  <span class="nd-ic">' + dlIcon + '</span>'
        + '  <span class="nd-meta"><b>' + esc(d.name) + '</b>'
        + '    <small>' + (d.state === 'done' ? kb(d.size || 0) + ' · ' : '') + when(d.ts) + (d.state === 'error' ? ' · ' + esc(d.msg || 'فشل') : '') + '</small></span>'
        + '  <span class="nd-acts">'
        + (d.state === 'done' ? '<button type="button" data-open="' + i + '">افتح</button>' : '')
        + '<button type="button" data-del="' + i + '" class="danger">حذف</button>'
        + '  </span>'
        + '</div>').join('');
      listEl.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        const l = load(); l.splice(+b.dataset.del, 1); save(l); paint();
      });
      listEl.querySelectorAll('[data-open]').forEach(b => b.onclick = () => {
        const d = load()[+b.dataset.open];
        if (!d) return;
        try { WM.open('files'); } catch (e) {}
        say('الملف «' + d.name + '» في تطبيق الملفات.');
      });
    }

    async function download(raw) {
      const url = String(raw || '').trim();
      if (!url) return;
      let full = url;
      if (!/^https?:\/\//i.test(full)) full = 'https://' + full;
      let name = decodeURIComponent((full.split('/').pop() || 'ملف').split('?')[0]) || 'ملف';
      const entry = { name, url: full, size: 0, state: 'working', ts: Date.now() };
      const l = load(); l.unshift(entry); save(l); paint();
      go.disabled = true; input.value = '';
      say('بيتنزّل ' + name + ' …');
      try {
        if (typeof NOVA_FILES === 'undefined' || !NOVA_FILES.saveFromUrl) throw new Error('تطبيق الملفات لسه مش جاهز');
        const savedName = await NOVA_FILES.saveFromUrl(full, name);
        const r = await fetch(full, { mode: 'cors' });
        const size = r.ok ? (await r.blob()).size : 0;
        const l2 = load();
        const idx = l2.findIndex(x => x.ts === entry.ts);
        if (idx >= 0) { l2[idx].state = 'done'; l2[idx].size = size; l2[idx].name = savedName || name; save(l2); }
        paint();
        say('خلص: ' + (savedName || name) + (size ? ' · ' + kb(size) : '') + '. موجود في تطبيق الملفات.');
      } catch (e) {
        const raw = String(e && e.message || e);
        const httpCode = (raw.match(/http (\d{3})/) || [])[1];
        const why = httpCode
          ? (httpCode === '404' ? 'الملف مش موجود على الرابط ده (404).' : 'السيرفر رفض الطلب (' + httpCode + ').')
          : 'الموقع مش سامح بالقراءة من أصل تاني (CORS).';
        const l3 = load();
        const idx = l3.findIndex(x => x.ts === entry.ts);
        if (idx >= 0) { l3[idx].state = 'error'; l3[idx].msg = why; save(l3); }
        paint();
        say('مقدرتش أنزّل الملف: ' + why + ' جرّب رابط تاني، أو افتحه في المتصفح الحقيقي.', true);
      } finally {
        go.disabled = false;
      }
    }

    go.onclick = () => download(input.value);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') download(input.value); });
    $('#ndOpen').onclick = () => { try { WM.open('files'); } catch (e) {} };

    paint();
    window.NOVA_DOWNLOADS = { download, list: load };
  }

  const register = () => {
    if (typeof Apps === 'undefined') { setTimeout(register, 200); return; }
    try { if (typeof ICONS !== 'undefined') ICONS.downloads = { svg: dlIcon }; } catch (e) {}
    Apps.downloads = {
      name: 'Downloads', nameAr: 'التنزيلات', icon: 'downloads', size: [760, 560],
      kw: 'downloads files تنزيل تحميل', mount
    };
    try {
      if (typeof State !== 'undefined') {
        State.desktop = State.desktop || [];
        if (State.desktop.indexOf('downloads') < 0) State.desktop.push('downloads');
        if (typeof saveState === 'function') saveState();
        if (typeof renderDesktop === 'function') renderDesktop();
      }
    } catch (e) {}
  };
  register();
})();
