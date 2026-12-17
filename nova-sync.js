/* ============================================================
   NOVA v27.50 — sync
   One sync code, generated on this device, copied to the other
   device by hand. Memory, bookmarks, history and settings travel
   through the private store on his Worker. Nothing public.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_SYNC) return;

  const WORKER = 'https://flat-moon-35a6.youssefzyada4292.workers.dev';
  const CLIENT = 'nova-windows-v27.51';
  const CODE_KEY = 'nova.sync.code';
  const LAST_KEY = 'nova.sync.last';
  const BROWSER_KEY = 'nova.browser.v2715';
  const MEM_KEY = 'nova.ai.memory';

  let panel = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* readable, typo-resistant code: no 0/O/1/I */
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function newCode() {
    const bytes = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < 16; i++) { out += ALPHABET[bytes[i] % ALPHABET.length]; if (i % 4 === 3 && i < 15) out += '-'; }
    return out;
  }
  const getCode = () => { let c = ''; try { c = localStorage.getItem(CODE_KEY) || ''; } catch (e) {} return c; };
  const setCode = c => { try { localStorage.setItem(CODE_KEY, c); } catch (e) {} };
  const pretty = c => (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');

  function payload() {
    const b = read(BROWSER_KEY, {}) || {};
    return {
      memory: read(MEM_KEY, []) || [],
      bookmarks: b.bookmarks || [],
      folders: b.folders || [],
      history: (b.history || []).slice(0, 60),
      settings: {
        browser: { engine: b.engine || 'google', homepage: b.homepage || '', startup: b.startup || 'newtab' },
        voice: (() => { try { return localStorage.getItem('nova.ai.voice') === '1'; } catch (e) { return false; } })(),
        desktop: read('nova.win.state', null)
      }
    };
  }

  function apply(data) {
    if (!data || typeof data !== 'object') return 0;
    let n = 0;
    if (Array.isArray(data.memory)) { write(MEM_KEY, data.memory); n++; }
    const b = read(BROWSER_KEY, {}) || {};
    if (Array.isArray(data.bookmarks)) { b.bookmarks = data.bookmarks; n++; }
    if (Array.isArray(data.folders)) { b.folders = data.folders; n++; }
    if (Array.isArray(data.history)) { b.history = data.history; n++; }
    if (data.settings && data.settings.browser) {
      b.engine = data.settings.browser.engine || b.engine;
      b.homepage = data.settings.browser.homepage || '';
      b.startup = data.settings.browser.startup || b.startup;
      n++;
    }
    write(BROWSER_KEY, b);
    if (data.settings && typeof data.settings.voice === 'boolean') { try { localStorage.setItem('nova.ai.voice', data.settings.voice ? '1' : '0'); } catch (e) {} }
    if (data.settings && data.settings.desktop) write('nova.win.state', data.settings.desktop);
    return n;
  }

  function build() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'novaSyncPanel';
    panel.className = 'no-i18n';
    panel.innerHTML = ''
      + '<div class="nsp-head"><b>مزامنة NOVA</b><button type="button" class="nsp-x" aria-label="اقفل">✕</button></div>'
      + '<div class="nsp-hint">كود واحد بيوصّل أجهزتك ببعض. بيتولد على الجهاز ده، وبتنقله بنفسك للجهاز التاني. الذاكرة والمفضلة والمجلدات والسجل والإعدادات بس، ومش بيتبعت لحد تالت. مفيش أي مفاتيح أو أسرار بتطلع من الجهاز. التحميل بيستبدل اللي على الجهاز، مش بيدمج.</div>'
      + '<div class="nsp-code"><code id="nspCode" dir="ltr">—</code>'
      + '  <button type="button" id="nspCopy" class="nsp-mini">انسخ</button>'
      + '  <button type="button" id="nspNew" class="nsp-mini ghost">كود جديد</button></div>'
      + '<div class="nsp-row"><input id="nspOther" class="nsp-input" placeholder="أو الصق كود جهاز تاني هنا" dir="ltr" autocomplete="off"></div>'
      + '<div class="nsp-row nsp-acts">'
      + '  <button type="button" id="nspPush" class="nsp-go">ارفع من الجهاز ده</button>'
      + '  <button type="button" id="nspPull" class="nsp-go ghost">نزّل على الجهاز ده</button>'
      + '</div>'
      + '<div class="nsp-wipe"><button type="button" id="nspWipe" class="nsp-wipe-btn">امسح نسختي من السيرفر</button></div>'
      + '<div class="nsp-out" id="nspOut"></div>';
    document.body.appendChild(panel);

    const $ = s => panel.querySelector(s);
    const out = (html, bad) => { const el = $('#nspOut'); el.className = 'nsp-out' + (bad ? ' bad' : ''); el.innerHTML = html; };
    const paintCode = () => { $('#nspCode').textContent = getCode() || '—'; };

    if (!getCode()) setCode(newCode());
    paintCode();

    $('.nsp-x').onclick = () => panel.classList.remove('open');
    $('#nspNew').onclick = () => {
      if (!confirm('كود جديد؟ الجهاز التاني هيفضل على الكود القديم لحد ما تنقله الكود الجديد.')) return;
      setCode(newCode()); paintCode(); out('اتعمل كود جديد. انقله للجهاز التاني عشان يبقوا على نفس الحساب.');
    };
    $('#nspCopy').onclick = async () => {
      const c = getCode();
      try { await navigator.clipboard.writeText(c); out('اتنسخ: <code dir="ltr">' + esc(c) + '</code>'); }
      catch (e) { out('انسخه بنفسك: <code dir="ltr">' + esc(c) + '</code>'); }
    };
    $('#nspOther').addEventListener('change', e => {
      const v = String(e.target.value || '').trim();
      if (!v) return;
      setCode(pretty(v)); paintCode(); out('بقى الجهاز ده على الكود: <code dir="ltr">' + esc(getCode()) + '</code>');
    });

    /* the server copy only: this device keeps everything it has */
    $('#nspWipe').onclick = async () => {
      const code = getCode();
      if (!code) { out('مفيش كود على الجهاز ده لسه.', true); return; }
      if (!confirm('هتمسح نسخة الكود ده من السيرفر. أي جهاز تاني على نفس الكود مش هيلاقي حاجة ينزّلها. البيانات اللي على الجهاز ده مش هتتأثر. تكمل؟')) return;
      if (!confirm('أكيد؟ المسح مش بيترجع. الكود: ' + code)) return;
      $('#nspWipe').disabled = true;
      out('بامسح…');
      try {
        const r = await fetch(WORKER + '/sync/delete?code=' + encodeURIComponent(code), {
          method: 'DELETE',
          headers: { 'X-NOVA-Client': CLIENT }
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || ('HTTP ' + r.status));
        out('نسخة السيرفر اتمسحت خلاص. الجهاز ده لسه فيه كل حاجة عنده — الذاكرة والمفضلة والسجل زي ما هي. لو رفعت تاني، هيبقى فيه نسخة جديدة.');
      } catch (e) {
        const m = String(e && e.message || e);
        out(m === 'empty' ? 'مفيش نسخة على السيرفر للكود ده أصلًا.' : 'المسح ماحصلش: ' + esc(m), true);
      } finally { $('#nspWipe').disabled = false; }
    };

    async function call(method, body, code) {
      if (!/^[A-Z0-9-]{10,}$/.test(code || '')) throw new Error('CODE');
      const url = WORKER + '/sync/' + (method === 'pull' ? 'pull?code=' + encodeURIComponent(code) : 'push');
      const r = await fetch(url, method === 'pull'
        ? { method: 'GET', headers: { 'X-NOVA-Client': CLIENT } }
        : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-NOVA-Client': CLIENT }, body: JSON.stringify({ code, data: body }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 404 && j.error === 'empty') return { empty: true };
      if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
      return j;
    }

    $('#nspPush').onclick = async () => {
      const code = getCode();
      out('برفع…');
      $('#nspPush').disabled = true;
      try {
        const j = await call('push', payload(), code);
        const when = j.updated ? new Date(j.updated).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : new Date().toLocaleString('ar-EG');
        write(LAST_KEY, { dir: 'push', ts: Date.now(), updated: j.updated });
        out('اترفع. آخر تحديث على السيرفر: ' + when + '.');
      } catch (e) {
        const m = String(e && e.message || e);
        if (m === 'CODE') out('الكود مش مظبوط. لازم 16 حرف/رقم على الأقل.', true);
        else if (/Failed to fetch|NetworkError|load failed/i.test(m)) out('مقدرتش أوصل لخدمة المزامنة. لو النت شغال، يبقى الخدمة لسه مش منشورة على السيرفر (الWorker).', true);
        else out('المزامنة وقفت: ' + esc(m), true);
      } finally { $('#nspPush').disabled = false; }
    };

    $('#nspPull').onclick = async () => {
      const code = getCode();
      /* a pull replaces what is on this device: say so before anything is lost */
      if (typeof confirm === 'function' && !confirm('التحميل هيستبدل الذاكرة والمفضلة والمجلدات والسجل والإعدادات اللي على الجهاز ده باللي على السيرفر. اللي عندك دلوقتي على الجهاز ده هيضيع. تكمل؟')) return;
      out('بنزّل…');
      $('#nspPull').disabled = true;
      try {
        const j = await call('pull', null, code);
        if (j.empty) { out('مفيش حاجة مرفوعة على الكود ده لسه. ارفع من الجهاز التاني الأول.', true); return; }
        const n = apply(j.data);
        const when = j.updated ? new Date(j.updated).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '';
        write(LAST_KEY, { dir: 'pull', ts: Date.now(), updated: j.updated });
        try { if (window.NOVA_AI_MEM_REFRESH) window.NOVA_AI_MEM_REFRESH(); } catch (e) {}
        out('اتنزّل. ' + (when ? 'آخر تحديث على السيرفر: ' + when + '. ' : '') + n + ' أقسام اتحدّثت. اقفل وافتح NOVA عشان كل حاجة تظهر.');
      } catch (e) {
        const m = String(e && e.message || e);
        if (m === 'CODE') out('الكود مش مظبوط. لازم 16 حرف/رقم على الأقل.', true);
        else if (/Failed to fetch|NetworkError|load failed/i.test(m)) out('مقدرتش أوصل لخدمة المزامنة. لو النت شغال، يبقى الخدمة لسه مش منشورة على السيرفر (الWorker).', true);
        else out('المزامنة وقفت: ' + esc(m), true);
      } finally { $('#nspPull').disabled = false; }
    };

    return panel;
  }

  window.NOVA_SYNC = {
    open() { build().classList.add('open'); },
    close() { if (panel) panel.classList.remove('open'); },
    code: getCode,
    payload
  };
})();
