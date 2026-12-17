/* ============================================================
   NOVA Desktop v27.14 — Ultimate layer
   A complete search system, a new launcher glyph, file-explorer
   tools and desktop polish. Additive: every existing app, window,
   file and setting keeps working exactly as before.
   ============================================================ */
(() => {
  'use strict';
  if (window.__novaUltimate) return;
  window.__novaUltimate = true;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const norm = s => String(s == null ? '' : s)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u200c-\u200f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  /* ---------- scoring: exact, prefix, word start, contains, subsequence, one typo ---------- */
  function isSub(s, t) {
    let i = 0;
    for (let j = 0; j < t.length && i < s.length; j++) if (t[j] === s[i]) i++;
    return i === s.length;
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const m = a.length, n = b.length;
    let prev = new Array(n + 1), cur = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      const t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }
  function score(text, q) {
    const t = norm(text);
    if (!t || !q) return 0;
    if (t === q) return 100;
    if (t.startsWith(q)) return 84;
    const words = t.split(/[\s\-_./\\()]+/).filter(Boolean);
    if (words.some(w => w === q)) return 78;
    if (words.some(w => w.startsWith(q))) return 68;
    if (t.includes(q)) return 54;
    if (q.length >= 2 && words.some(w => isSub(q, w) && q.length / w.length > 0.55)) return 34;
    if (q.length >= 4) {
      if (words.some(w => Math.abs(w.length - q.length) <= 2 && lev(w, q) <= 1)) return 28;
      if (lev(t.slice(0, Math.min(t.length, q.length + 1)), q) <= 1) return 22;
    }
    return 0;
  }
  function highlight(text, raw) {
    const s = String(text == null ? '' : text);
    if (!raw || raw.length < 1) return esc(s);
    const i = s.toLowerCase().indexOf(String(raw).toLowerCase());
    if (i < 0) return esc(s);
    return esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + raw.length)) + '</mark>' + esc(s.slice(i + raw.length));
  }

  /* ---------- what can be found ---------- */
  const AR_APP = {
    explorer: 'مستكشف الملفات', thispc: 'هذا الكمبيوتر', browser: 'المتصفح', notepad: 'المفكرة',
    terminal: 'الطرفية', calc: 'الآلة الحاسبة', settings: 'الإعدادات', photos: 'الصور', store: 'المتجر',
    paint: 'الرسام', clock: 'الساعة', media: 'الوسائط', weather: 'الطقس', taskmgr: 'إدارة المهام',
    snake: 'لعبة الأفعى', mines: 'كانسة الألغام', notes: 'الملاحظات',
    control: 'لوحة التحكم', powershell: 'باور شل', cmd: 'موجه الأوامر'
  };
  const APP_DESC = {
    explorer: 'اتفرج على المجلدات والملفات', thispc: 'Drives and folders on this device',
    browser: 'اتصفح الويب في تبويب', notepad: 'اكتب واحفظ ملفات نصية',
    terminal: 'Command line on the real files', calc: 'Calculator', settings: 'Change how NOVA looks and works',
    photos: 'شوف الصور', store: 'Install and remove apps', paint: 'Draw and save pictures',
    clock: 'World clocks and timers', media: 'Play audio and video', weather: 'Live Cairo weather',
    taskmgr: 'Open windows and session facts', snake: 'Classic snake game', mines: 'Minesweeper',
    notes: 'Quick notes', control: 'لوحة التحكم الكلاسيكية', powershell: 'سطر أوامر PowerShell',
    cmd: 'موجه الأوامر'
  };
  const SETTINGS = [
    { page: 'system', en: 'System', ar: 'النظام', desc: 'الشاشة والصوت والبطارية والتخزين', icon: 'thispc' },
    { page: 'personalization', en: 'Personalization', ar: 'التخصيص', desc: 'الخلفية ولون التمييز وشريط المهام', icon: 'photos' },
    { page: 'apps', en: 'Apps', ar: 'التطبيقات', desc: 'التطبيقات المثبتة', icon: 'store' },
    { page: 'time', en: 'Time & language', ar: 'الوقت واللغة', desc: 'التاريخ والمنطقة الزمنية واللغة', icon: 'clock' },
    { page: 'storage', en: 'Storage', ar: 'التخزين', desc: 'المساحة المستخدمة بملفات NOVA', icon: 'thispc' },
    { page: 'network', en: 'Network', ar: 'الشبكة', desc: 'حالة الاتصال وسرعته', icon: 'browser' },
    { page: 'bluetooth', en: 'Bluetooth', ar: 'البلوتوث', desc: 'توفر البلوتوث', icon: 'media' },
    { page: 'accounts', en: 'Accounts', ar: 'الحسابات', desc: 'المستخدم المحلي وشاشة القفل', icon: 'users' },
    { page: 'privacy', en: 'Privacy', ar: 'الخصوصية', desc: 'اللي NOVA بيخزنه على الجهاز ده', icon: 'settings' },
    { page: 'about', en: 'About', ar: 'حول', desc: 'الإصدار ومعلومات الجهاز', icon: 'settings' }
  ];
  const TOOLS = [
    { id: 'taskmgr', en: 'Task Manager', ar: 'إدارة المهام', desc: 'الشبابيك المفتوحة وخدمات النظام' },
    { id: 'control', en: 'Control Panel', ar: 'لوحة التحكم', desc: 'لوحة إعدادات كلاسيكية' },
    { id: 'terminal', en: 'Terminal', ar: 'الطرفية', desc: 'سطر أوامر' },
    { id: 'powershell', en: 'PowerShell', ar: 'باور شل', desc: 'كونسول PowerShell' },
    { id: 'cmd', en: 'موجه الأوامر', ar: 'موجه الأوامر', desc: 'موجه أوامر كلاسيكي' },
    { id: 'settings', en: 'Settings', ar: 'الإعدادات', desc: 'إعدادات النظام' }
  ];
  const COMMANDS = [
    { id: 'lock', en: 'Lock the desktop', ar: 'قفل سطح المكتب', desc: 'Command', icon: 'power', run: () => lockNow() },
    { id: 'theme', en: 'Switch light / dark theme', ar: 'تبديل الوضع الفاتح والداكن', desc: 'Command', icon: 'settings', run: () => setTheme(State.theme === 'dark' ? 'light' : 'dark') },
    { id: 'newfolder', en: 'New folder on the desktop', ar: 'مجلد جديد على سطح المكتب', desc: 'Command', icon: 'folder', run: () => { const n = FS.unique('/Desktop', 'New folder'); FS.mkdir('/Desktop/' + n); notify('Desktop', 'Created ' + n, 'folder'); } },
    { id: 'clearnotif', en: 'Clear notifications', ar: 'مسح الإشعارات', desc: 'Command', icon: 'notes', run: () => { NOTIFS = []; try { renderNotifs(); } catch (e) { } notify('Notifications', 'Cleared', 'notes'); } }
  ];

  /* ---------- recents + search history ---------- */
  const LS_REC = 'nova.ultimate.recents', LS_HIST = 'nova.ultimate.history';
  const readLS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : d; } catch (e) { return d; } };
  const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  let recents = readLS(LS_REC, []).filter(id => Apps[id]);
  let history = readLS(LS_HIST, []).slice(0, 8);

  /* every launch goes through WM.open, so the recents list is real */
  const openApp = WM.open.bind(WM);
  WM.open = function (id, opts) {
    const w = openApp(id, opts);
    try {
      if (Apps[id]) { recents = [id].concat(recents.filter(x => x !== id)).slice(0, 8); writeLS(LS_REC, recents); }
    } catch (e) { }
    return w;
  };

  /* ---------- the overlay ---------- */
  const overlay = document.createElement('div');
  overlay.className = 'ns-overlay';
  overlay.id = 'novaSearch';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <section class="ns-panel" role="dialog" aria-modal="true" aria-label="Search">
      <div class="ns-inputrow">
        <svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
        <input class="ns-input" id="nsInput" type="text" placeholder="Search apps, files, settings and commands" autocomplete="off" spellcheck="false" aria-label="Search NOVA">
        <span class="ns-kbd">ESC</span>
      </div>
      <div class="ns-body" id="nsBody"></div>
      <div class="ns-foot">
        <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
        <span><kbd>Enter</kbd> Open</span>
        <span><kbd>Esc</kbd> Close</span>
      </div>
    </section>`;
  /* inside #screen so the language layer translates it like the rest of the desktop */
  (document.getElementById('screen') || document.body).appendChild(overlay);
  const input = $('#nsInput', overlay);
  const bodyEl = $('#nsBody', overlay);

  let rows = [];          // flat, in visual order
  let active = 0;
  let lastQuery = '';

  function appRow(id, cat, extra) {
    const a = Apps[id]; if (!a) return null;
    return {
      cat, type: 'app', id,
      name: a.name, nameAr: AR_APP[id] || '',
      desc: (extra || APP_DESC[id] || a.kw || ''), icon: a.icon,
      run: () => { close(); WM.open(id); }
    };
  }
  function fileRow(node, path) {
    return {
      cat: 'Files', type: 'file', path,
      name: node.name, desc: path, icon: node.type === 'folder' ? 'folder' : (node.kind === 'img' ? 'img' : 'txt'),
      run: () => { close(); openPath(path); }
    };
  }
  function settingRow(s) {
    return {
      cat: 'Settings', type: 'setting', page: s.page,
      name: s.en, nameAr: s.ar, desc: s.desc, icon: s.icon,
      run: () => { close(); openSettings(s.page); }
    };
  }
  function toolRow(t) {
    return {
      cat: 'System tools', type: 'app', id: t.id,
      name: t.en, nameAr: t.ar, desc: t.desc, icon: (Apps[t.id] || {}).icon || 'settings',
      run: () => { close(); WM.open(t.id); }
    };
  }
  function commandRow(c) {
    return { cat: 'Commands', type: 'command', id: c.id, name: c.en, nameAr: c.ar, desc: c.desc, icon: c.icon, run: () => { close(); c.run(); } };
  }
  function historyRow(q) {
    return { cat: 'Recent searches', type: 'history', q, name: q, desc: 'Search again', icon: 'txt', run: () => { input.value = q; search(q); } };
  }

  function openSettings(page) {
    const live = WM.wins.filter(w => w.appId === 'settings').pop();
    if (live) {
      const nav = live.body.querySelector('.set-nav button[data-p="' + page + '"]');
      if (nav) nav.click(); else { WM.close(live); WM.open('settings', { page }); }
      WM.restore(live); WM.focus(live);
    } else WM.open('settings', { page });
  }

  function search(raw) {
    const q = norm(raw);
    lastQuery = raw;
    active = 0;
    rows = [];
    const groups = [];
    const push = (label, items) => { if (items.length) groups.push({ label, items }); };

    if (!q) {
      const recApps = recents.map(id => appRow(id, 'Recent apps', 'Recently opened')).filter(Boolean);
      push('تطبيقات حديثة', recApps.slice(0, 5));
      push('عمليات بحث حديثة', history.map(historyRow));
      const pinned = (State.pinned || []).map(id => appRow(id, 'Pinned')).filter(Boolean);
      push('مثبتة', pinned.slice(0, 8));
      render(groups);
      return;
    }

    /* applications */
    const appHits = [];
    Object.keys(Apps).forEach(id => {
      const a = Apps[id]; if (!a || !a.name) return;
      if (a.store && (State.installed || []).indexOf(id) < 0) return;
      const s = Math.max(
        score(a.name, q) * 1.0,
        score(AR_APP[id] || '', q) * 0.96,
        score(a.kw || '', q) * 0.55,
        score(APP_DESC[id] || '', q) * 0.45
      ) + (recents.indexOf(id) >= 0 ? 4 : 0);
      if (s > 0) appHits.push({ s, row: appRow(id, 'Applications') });
    });
    appHits.sort((a, b) => b.s - a.s);

    /* settings */
    const setHits = [];
    SETTINGS.forEach(st => {
      const s = Math.max(score(st.en, q), score(st.ar, q) * 0.96, score(st.desc, q) * 0.4);
      if (s > 0) setHits.push({ s, row: settingRow(st) });
    });
    setHits.sort((a, b) => b.s - a.s);

    /* files */
    const fileHits = [];
    try {
      FS.walk((node, path) => {
        const s = score(node.name, q);
        if (s > 0) fileHits.push({ s, row: fileRow(node, path) });
      });
    } catch (e) { }
    fileHits.sort((a, b) => b.s - a.s);

    /* tools + commands */
    const toolHits = [];
    TOOLS.forEach(t => { const s = Math.max(score(t.en, q), score(t.ar, q) * 0.96); if (s > 0) toolHits.push({ s, row: toolRow(t) }); });
    toolHits.sort((a, b) => b.s - a.s);
    const cmdHits = [];
    COMMANDS.forEach(c => { const s = Math.max(score(c.en, q), score(c.ar, q) * 0.96); if (s > 0) cmdHits.push({ s, row: commandRow(c) }); });
    cmdHits.sort((a, b) => b.s - a.s);

    const all = [...appHits, ...setHits, ...fileHits, ...toolHits, ...cmdHits].sort((a, b) => b.s - a.s);
    push('الأنسب', all.slice(0, 3).map(x => x.row));
    const best = new Set(all.slice(0, 3).map(x => x.row));
    push('التطبيقات', appHits.map(x => x.row).filter(r => !best.has(r)).slice(0, 6));
    push('الملفات', fileHits.map(x => x.row).filter(r => !best.has(r)).slice(0, 6));
    push('الإعدادات', setHits.map(x => x.row).filter(r => !best.has(r)).slice(0, 5));
    push('أدوات النظام', toolHits.map(x => x.row).filter(r => !best.has(r)).slice(0, 4));
    push('الأوامر', cmdHits.map(x => x.row).filter(r => !best.has(r)).slice(0, 4));
    push('عمليات بحث حديثة', history.filter(h => norm(h).includes(q)).slice(0, 3).map(historyRow));
    render(groups);
    if (q.length >= 2) queueWeb(raw);
  }

  /* ---------- real web results (Wikipedia + DuckDuckGo, both CORS-open) ---------- */
  let webToken = 0;
  function openWeb(url) {
    try {
      if (window.NOVA_BROWSER && window.NOVA_BROWSER.open) { window.NOVA_BROWSER.open(url); return; }
    } catch (e) { }
    window.open(url, '_blank', 'noopener');
  }
  async function queueWeb(raw) {
    if (!window.NOVA_WEB) return;
    const token = ++webToken;
    await new Promise(r => setTimeout(r, 300));          /* debounce: one request per pause, not per keystroke */
    if (token !== webToken) return;
    const box = document.createElement('div');
    box.className = 'ns-webbox no-i18n';
    box.innerHTML = '<div class="ns-group">نتائج من الويب <span class="ns-webnote">بيدوّر…</span></div>'
      + '<div class="ns-webstatus">بيدوّر في الويب…</div>';
    bodyEl.appendChild(box);
    let res;
    try { res = await window.NOVA_WEB.search(raw); } catch (e) { res = { results: [], sources: {}, errors: [String(e.message)] }; }
    if (token !== webToken) return;              /* a newer query replaced this one */
    if (!box.isConnected) return;
    const noteEl = box.querySelector('.ns-webnote');
    if (noteEl) noteEl.textContent = res.mode === 'web' ? 'من الويب' : (res.mode === 'fallback' ? 'Wikipedia · DuckDuckGo' : 'مش متاح');
    if (!res.results.length) {
      box.querySelector('.ns-webstatus').textContent = res.note || 'مصادر الويب مارجعتش حاجة للبحث ده.';
      return;
    }
    const status = box.querySelector('.ns-webstatus');
    if (res.mode === 'fallback' && res.note) status.textContent = res.note;
    else status.remove();
    let html = '';
    res.results.forEach(r => {
      const idx = rows.length;
      rows.push({ cat: 'Web', type: 'web', name: r.title, desc: r.snippet, icon: 'browser', url: r.url, run: () => { close(); openWeb(r.url); } });
      html += '<button class="ns-row" data-i="' + idx + '" type="button">'
        + '<span class="ns-ic">' + icon('browser') + '</span>'
        + '<span class="ns-txt"><span class="ns-name">' + esc(r.title) + '</span>'
        + '<span class="ns-desc">' + esc(r.snippet) + '</span></span>'
        + '<span class="ns-cat">' + esc(r.source) + '</span></button>';
    });
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    Array.from(wrap.children).forEach(el => {
      box.appendChild(el);
      el.addEventListener('click', () => { const r = rows[+el.dataset.i]; if (r) r.run(); });
      el.addEventListener('pointermove', () => setActive(+el.dataset.i, false));
    });
  }

  const CAT_AR = { 'Applications': 'تطبيقات', 'Files': 'ملفات', 'Settings': 'إعدادات', 'System tools': 'أدوات النظام', 'Commands': 'أوامر', 'Web': 'ويب', 'Recent searches': 'بحث حديث', 'Pinned': 'مثبتة' };
  const trCat = c => CAT_AR[c] || c;

  function render(groups) {
    rows = [];
    if (!groups.length) {
      bodyEl.innerHTML = '<div class="ns-empty">No results for <b>' + esc(lastQuery) + '</b>.<br>Try an app name, a file name, or a setting like “storage”.</div>';
      return;
    }
    let html = '';
    groups.forEach(g => {
      html += '<div class="ns-group">' + esc(g.label) + '</div>';
      g.items.forEach(item => {
        const idx = rows.length; rows.push(item);
        const label = item.nameAr || item.name;
        const second = item.nameAr && item.name !== item.nameAr ? item.name : (item.nameAr ? '' : '');
        const title = item.nameAr ? item.nameAr : item.name;
        const sub = item.type === 'app' || item.type === 'setting' || item.type === 'command' || item.type === 'history'
          ? (item.desc || '')
          : (item.name + ' · ' + item.desc);
        html += '<button class="ns-row' + (idx === 0 ? ' on' : '') + '" data-i="' + idx + '" type="button">'
          + '<span class="ns-ic">' + icon(item.icon) + '</span>'
          + '<span class="ns-txt"><span class="ns-name">' + (item.type === 'file' || !item.nameAr ? highlight(item.name, lastQuery) : esc(title)) + '</span>'
          + '<span class="ns-desc">' + highlight(sub, lastQuery) + '</span></span>'
          + '<span class="ns-cat">' + esc(trCat(item.cat)) + '</span></button>';
      });
    });
    bodyEl.innerHTML = html;
    $$('.ns-row', bodyEl).forEach(b => {
      b.addEventListener('click', () => { const r = rows[+b.dataset.i]; if (r) r.run(); });
      b.addEventListener('pointermove', () => setActive(+b.dataset.i, false));
    });
  }

  function setActive(i, scroll) {
    if (!rows.length) return;
    active = Math.max(0, Math.min(rows.length - 1, i));
    $$('.ns-row', bodyEl).forEach(b => b.classList.toggle('on', +b.dataset.i === active));
    if (scroll !== false) {
      const el = bodyEl.querySelector('.ns-row.on');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }
  }

  function open(seed) {
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    input.value = seed || '';
    search(input.value);
    setTimeout(() => { try { input.focus(); input.select(); } catch (e) { } }, 40);
  }
  function close() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }
  const isOpen = () => overlay.classList.contains('open');

  input.addEventListener('input', e => search(e.target.value));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const r = rows[active];
      if (r) {
        if (r.type !== 'history' && lastQuery.trim().length > 1) {
          history = [lastQuery.trim()].concat(history.filter(h => h !== lastQuery.trim())).slice(0, 8);
          writeLS(LS_HIST, history);
        }
        r.run();
      }
    } else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); setActive(active + 1); }
  });
  overlay.addEventListener('pointerdown', e => { if (e.target === overlay) close(); });

  /* Ctrl/Cmd+K opens search everywhere — captured first so nothing else answers it */
  document.addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'k') {
      e.preventDefault(); e.stopPropagation();
      isOpen() ? close() : open('');
      return;
    }
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);

  window.NOVA_SEARCH = { open, close, isOpen, search };

  /* ---------- launcher glyph: no START word, no NOVA mark ---------- */
  (function launcherGlyph() {
    const btn = document.getElementById('btnStart');
    if (!btn) return;
    btn.innerHTML = '<span class="ns-launcher" aria-hidden="true">'
      + '<svg viewBox="0 0 24 24">'
      + '<rect x="3.2" y="3.2" width="7.1" height="7.1" rx="2.2"/>'
      + '<rect x="13.7" y="3.2" width="7.1" height="7.1" rx="2.2"/>'
      + '<rect x="3.2" y="13.7" width="7.1" height="7.1" rx="2.2"/>'
      + '<circle class="ns-g-dot" cx="17.25" cy="17.25" r="3.4"/>'
      + '</svg></span>';
    btn.setAttribute('aria-label', 'Applications');
    btn.title = 'Applications';
  })();

  /* the taskbar search button and the Start menu's search box now open the real search */
  (function hookSearchEntryPoints() {
    const sBtn = document.getElementById('btnSearch');
    if (sBtn) {
      const clone = sBtn.cloneNode(true);
      sBtn.parentNode.replaceChild(clone, sBtn);
      clone.addEventListener('click', () => open(''));
      clone.setAttribute('aria-label', 'Search');
      clone.title = 'Search';
    }
    const field = document.getElementById('startSearch');
    if (field) field.addEventListener('focus', () => { try { closeStart(); } catch (e) { } open(''); });
  })();

  /* ---------- file explorer tools ---------- */
  (function explorerTools() {
    const A = Apps.explorer; if (!A || A._ult) return;
    const base = A.mount;
    let clip = null;
    A.mount = function (body, win, opts) {
      base.call(A, body, win, opts || {});
      const filesEl = body.querySelector('.ex-files');
      const crumbsEl = body.querySelector('.ex-crumbs');
      const bar = body.querySelector('.app-bar');
      if (!filesEl || !bar) return;

      const tools = document.createElement('div');
      tools.className = 'ex-tools';
      tools.innerHTML = '<label class="ex-search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>'
        + '<input type="text" placeholder="Search this folder" autocomplete="off" spellcheck="false"></label>'
        + '<button class="ex-tool" data-sort="name">Name</button>'
        + '<button class="ex-tool" data-sort="date">Date</button>'
        + '<button class="ex-tool" data-view="list">List</button>'
        + '<button class="ex-tool" data-paste hidden>Paste</button>';
      bar.insertAdjacentElement('afterend', tools);

      const searchInput = tools.querySelector('.ex-search input');
      const pasteBtn = tools.querySelector('[data-paste]');
      let sortMode = 'name', view = 'grid', query = '';

      const currentPath = () => {
        const btns = crumbsEl.querySelectorAll('button[data-p]');
        return btns.length ? btns[btns.length - 1].dataset.p : '/';
      };
      const refresh = () => { const b = body.querySelector('[data-act="refresh"]'); if (b) b.click(); };

      function apply() {
        const items = Array.from(filesEl.querySelectorAll('.fitem'));
        const path = currentPath();
        const q = norm(query);
        let shown = 0;
        items.forEach(el => {
          const match = !q || norm(el.dataset.n).includes(q);
          el.hidden = !match;
          if (match) shown++;
        });
        items.sort((a, b) => {
          const na = FS.get(FS.norm(path + '/' + a.dataset.n)) || {};
          const nb = FS.get(FS.norm(path + '/' + b.dataset.n)) || {};
          if (sortMode === 'date') {
            const ta = na.mtime || 0, tb = nb.mtime || 0;
            if (ta !== tb) return tb - ta;
          }
          if (na.type !== nb.type) return na.type === 'folder' ? -1 : 1;
          return a.dataset.n.localeCompare(b.dataset.n, 'ar');
        });
        const grid = filesEl.querySelector('.ex-grid');
        if (grid) items.forEach(el => grid.appendChild(el));
        filesEl.classList.toggle('ex-list', view === 'list');
        let note = filesEl.querySelector('.ex-empty-filter');
        if (q && !shown) {
          if (!note) { note = document.createElement('div'); note.className = 'ex-empty-filter'; filesEl.appendChild(note); }
          note.textContent = 'No items in this folder match “' + query + '”.';
        } else if (note) note.remove();
        pasteBtn.hidden = !clip;
      }

      new MutationObserver(() => apply()).observe(filesEl, { childList: true, subtree: false });
      apply();

      searchInput.addEventListener('input', e => { query = e.target.value; apply(); });
      searchInput.addEventListener('keydown', e => { if (e.key === 'Escape') { searchInput.value = ''; query = ''; apply(); } });
      tools.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => {
        sortMode = b.dataset.sort;
        tools.querySelectorAll('[data-sort]').forEach(o => o.classList.toggle('on', o === b));
        apply();
      }));
      tools.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
        view = view === 'list' ? 'grid' : 'list';
        b.classList.toggle('on', view === 'list');
        b.textContent = view === 'list' ? 'Grid' : 'List';
        apply();
      }));
      pasteBtn.addEventListener('click', () => pasteInto(currentPath()));

      function pasteInto(dir) {
        if (!clip) return;
        const name = clip.name;
        const target = FS.norm(dir + '/' + name);
        const existing = FS.get(target);
        const finalName = existing ? FS.unique(dir, name) : name;
        const finalPath = FS.norm(dir + '/' + finalName);
        const node = FS.get(clip.path);
        if (!node) { clip = null; pasteBtn.hidden = true; return; }
        if (node.type === 'folder') FS.mkdir(finalPath);
        else FS.writeFile(finalPath, node.content || '', node.kind);
        if (clip.cut) { FS.remove(clip.path); clip = null; }
        refresh();
        notify('File Explorer', (clip && clip.cut ? 'Moved ' : 'Copied ') + finalName, 'explorer');
      }

      /* our own context menu, with copy / cut / paste on top of what was there */
      filesEl.addEventListener('contextmenu', e => {
        e.preventDefault(); e.stopPropagation();
        const item = e.target.closest && e.target.closest('.fitem');
        const path = currentPath();
        const full = item ? FS.norm(path + '/' + item.dataset.n) : path;
        const node = FS.get(full);
        const items = [];
        if (item) {
          items.push({ label: 'Open', icon: 'folder', action: () => { const f = body.querySelector('.fitem.sel') || item; f.click(); f.click(); } });
          items.push({ label: 'Copy', icon: 'txt', action: () => { clip = { path: full, name: item.dataset.n, cut: false }; pasteBtn.hidden = false; notify('File Explorer', 'Copied ' + item.dataset.n, 'explorer'); } });
          items.push({ label: 'Cut', icon: 'txt', action: () => { clip = { path: full, name: item.dataset.n, cut: true }; pasteBtn.hidden = false; notify('File Explorer', 'Ready to move ' + item.dataset.n, 'explorer'); } });
        }
        if (clip) items.push({ label: 'Paste here', icon: 'folder', action: () => pasteInto(path) });
        items.push({ sep: true });
        items.push({ label: 'New folder', icon: 'folder', action: () => { const n = FS.unique(path, 'New folder'); FS.mkdir(FS.norm(path + '/' + n)); refresh(); } });
        items.push({ label: 'New text document', icon: 'txt', action: () => { const n = FS.unique(path, 'New document.txt'); FS.writeFile(FS.norm(path + '/' + n), ''); refresh(); } });
        if (item && node) {
          items.push({ sep: true });
          items.push({ label: 'Rename', icon: 'txt', action: async () => {
            const nn = await askText({ title: 'Rename', label: 'New name', value: item.dataset.n });
            if (nn && nn !== item.dataset.n) { FS.rename(full, nn); refresh(); }
          } });
          items.push({ label: 'Delete', icon: 'txt', action: () => { FS.remove(full); refresh(); notify('File Explorer', 'Deleted ' + item.dataset.n, 'explorer'); } });
          items.push({ label: 'Properties', icon: 'settings', action: () => {
            const bytes = node.type === 'file' ? new Blob([node.content || '']).size : 0;
            notify(item.dataset.n, (node.type === 'folder' ? 'Folder' : (node.kind || 'file')) + ' · ' + (node.type === 'folder' ? (node.children || []).length + ' items' : bytes + ' bytes') + ' · ' + full, 'explorer');
          } });
        }
        showCtx(e.clientX, e.clientY, items);
      }, true);
    };
    A._ult = true;
  })();

  /* ---------- keep the installed app on the newest shell ----------
     When a new service worker takes over, the page may still be running the previous version's
     scripts out of the cache. One reload fixes that; the guard stops it from looping. */
  (function swUpdateGuard() {
    if (!('serviceWorker' in navigator)) return;
    const hadController = !!navigator.serviceWorker.controller;
    let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || done) return;
      done = true;
      try {
        const key = 'nova.sw.reloaded.27.14';
        if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); location.reload(); }
      } catch (e) { }
    });
  })();
})();
