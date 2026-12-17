/* ============================================================
   NOVA Desktop v27.15 — the browser, rebuilt
   A real tabbed browser inside the desktop: working address bar that tells
   URLs from searches, four search engines, tabs with the full shortcut set,
   bookmarks with folders, history, downloads, settings and honest error pages.

   Platform truth: this page is served from GitHub Pages, so a website is shown
   in an <iframe>. Sites that send X-Frame-Options or a frame-ancestors CSP
   cannot be displayed by any page on the web - no proxy tricks here. Those get
   a clear error page with "Open outside", which hands the URL to the real browser.
   ============================================================ */
(() => {
  'use strict';
  if (window.__novaBrowser) return;
  window.__novaBrowser = true;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LS = 'nova.browser.v2715';

  const ENGINES = {
    google: { name: 'Google', q: 'https://www.google.com/search?q=' },
    bing: { name: 'Bing', q: 'https://www.bing.com/search?q=' },
    duckduckgo: { name: 'DuckDuckGo', q: 'https://duckduckgo.com/?q=' },
    brave: { name: 'Brave Search', q: 'https://search.brave.com/search?q=' }
  };

  const DEFAULT = {
    engine: 'google',
    homepage: '',
    bookmarks: [
      { id: 'b1', name: 'Wikipedia', url: 'https://en.wikipedia.org', folder: '' },
      { id: 'b2', name: 'GitHub', url: 'https://github.com', folder: '' },
      { id: 'b3', name: 'Open-Meteo', url: 'https://open-meteo.com', folder: '' }
    ],
    folders: [],
    history: [],
    closed: [],
    downloads: []
  };
  const load = () => { try { const v = JSON.parse(localStorage.getItem(LS) || '{}'); return Object.assign({}, DEFAULT, v); } catch (e) { return Object.assign({}, DEFAULT); } };
  const save = st => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } };

  /* ---------- address parsing ---------- */
  const TLDS = 'com|org|net|io|dev|app|co|me|info|edu|gov|eg|uk|us|de|fr|jp|cn|ru|br|in|ai|tv|xyz|online|site|store|blog|news|tech|cloud|page|wiki|ar|sa|ae|kw|qa|ma|tn|dz|jo|lb';
  function looksLikeUrl(s) {
    const t = String(s || '').trim();
    if (!t || /\s/.test(t)) return false;
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return true;
    if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(t)) return true;
    if (new RegExp('^[a-z0-9-]+(\\.[a-z0-9-]+)*\\.(' + TLDS + ')(:\\d+)?(/.*)?$', 'i').test(t)) return true;
    return false;
  }
  function toUrl(s) {
    let t = String(s || '').trim();
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) t = 'https://' + t.replace(/^\/+/, '');
    try { const u = new URL(t); return u.href; } catch (e) { return null; }
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function pretty(u) { try { const x = new URL(u); return x.href.replace(/^https:\/\//, '').replace(/\/$/, ''); } catch (e) { return u; } }
  const colorFor = h => { let n = 0; for (let i = 0; i < h.length; i++) n = (n * 31 + h.charCodeAt(i)) >>> 0; return 'hsl(' + (n % 360) + ' 62% 45%)'; };
  const favicon = (url, size) => {
    const h = hostOf(url) || 'nova';
    const ch = (h[0] || 'n').toUpperCase();
    const s = size || 16;
    return '<span class="nb-fav" style="--c:' + colorFor(h) + ';width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.6) + 'px">' + esc(ch) + '</span>';
  };

  /* ---------- internal pages ---------- */
  const INTERNAL = { newtab: 'nova://newtab', settings: 'nova://settings', bookmarks: 'nova://bookmarks', history: 'nova://history', downloads: 'nova://downloads' };

  Apps.browser = {
    _v27real: true,   /* keeps the older v27.6 browser patch from replacing this mount */
    name: 'Browser', icon: 'browser', size: [1080, 700], kw: 'internet web chrome edge search tabs bookmarks history downloads',
    mount(body, win) {
      const st = load();
      const tabs = [];
      let active = 0, nextId = 1, uid = Date.now();

      body.innerHTML = ''
        + '<div class="nb">'
        + '  <div class="nb-tabstrip"><div class="nb-tabs"></div><button class="nb-newtab" title="New tab (Ctrl+T)" aria-label="New tab">+</button></div>'
        + '  <div class="nb-toolbar">'
        + '    <button class="nb-btn" data-b="back" title="Back (Alt+←)" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'
        + '    <button class="nb-btn" data-b="fwd" title="Forward (Alt+→)" aria-label="Forward"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>'
        + '    <button class="nb-btn" data-b="reload" title="Reload (Ctrl+R)" aria-label="Reload"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg></button>'
        + '    <button class="nb-btn" data-b="home" title="Home" aria-label="Home"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg></button>'
        + '    <div class="nb-omni"><span class="nb-lock" title="Address"></span><input class="nb-url" type="text" spellcheck="false" autocomplete="off" placeholder="Search with Google or type a URL"></div>'
        + '    <button class="nb-btn" data-b="star" title="Bookmark this page" aria-label="Bookmark"><svg viewBox="0 0 24 24"><path d="M12 4l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 10.4l6-.8z"/></svg></button>'
        + '    <button class="nb-btn" data-b="downloads" title="Downloads" aria-label="Downloads"><svg viewBox="0 0 24 24"><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M4 18h16"/></svg></button>'
        + '    <button class="nb-btn" data-b="outside" title="Open this page in your real browser" aria-label="Open outside"><svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></button>'
        + '    <button class="nb-btn" data-b="menu" title="Menu" aria-label="Menu"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></svg></button>'
        + '  </div>'
        + '  <div class="nb-bmbar"></div>'
        + '  <div class="nb-suggest" aria-hidden="true"></div>'
        + '  <div class="nb-view"></div>'
        + '  <div class="nb-status"></div>'
        + '</div>';

      const tabsEl = $('.nb-tabs', body), viewEl = $('.nb-view', body), urlIn = $('.nb-url', body);
      const sugEl = $('.nb-suggest', body), bmBar = $('.nb-bmbar', body), statusEl = $('.nb-status', body);
      const lockEl = $('.nb-lock', body);

      /* ---------- tabs ---------- */
      const newTab = (url) => {
        const t = { id: nextId++, url: url || INTERNAL.newtab, title: url ? pretty(url) : 'New tab', hist: [], hi: -1, loading: false, err: null };
        tabs.push(t); active = tabs.length - 1;
        if (url) pushHist(t, url);
        drawTabs(); render();
        return t;
      };
      const cur = () => tabs[active];
      function closeTab(i) {
        if (tabs.length === 1) { tabs[0] = { id: nextId++, url: INTERNAL.newtab, title: 'New tab', hist: [], hi: -1 }; active = 0; drawTabs(); render(); return; }
        const gone = tabs[i];
        if (gone.url && gone.url.indexOf('nova://') !== 0) { st.closed = [gone.url].concat(st.closed || []).slice(0, 10); save(st); }
        tabs.splice(i, 1);
        active = Math.max(0, Math.min(active, tabs.length - 1));
        drawTabs(); render();
      }
      function drawTabs() {
        tabsEl.innerHTML = tabs.map((t, i) => '<button class="nb-tab' + (i === active ? ' on' : '') + (t.loading ? ' loading' : '') + '" data-t="' + i + '" title="' + esc(t.title) + '">'
          + (t.loading ? '<span class="nb-spin"></span>' : favicon(t.url, 14))
          + '<span class="nb-tabname">' + esc(t.title || 'New tab') + '</span>'
          + '<span class="nb-tabx" data-x="' + i + '">×</span></button>').join('');
        $$('.nb-tab', tabsEl).forEach(b => b.onclick = e => {
          if (e.target.dataset.x !== undefined) { closeTab(+e.target.dataset.x); return; }
          active = +b.dataset.t; drawTabs(); render();
        });
      }
      function pushHist(t, url) {
        t.hist = t.hist.slice(0, t.hi + 1);
        t.hist.push(url); t.hi = t.hist.length - 1;
      }

      /* ---------- navigation ---------- */
      function go(input, opts) {
        const t = cur(); if (!t) return;
        const raw = String(input == null ? '' : input).trim();
        if (!raw) return;
        let url;
        if (raw.indexOf('nova://') === 0) url = raw;
        else if (looksLikeUrl(raw)) url = toUrl(raw) || raw;
        else url = 'nova://search?q=' + encodeURIComponent(raw);

        if (!(opts && opts.replace)) pushHist(t, url);
        else { t.hist[t.hi] = url; }
        t.url = url; t.err = null; t.loading = url.indexOf('nova://') !== 0;
        t.title = url.indexOf('nova://search?q=') === 0
          ? decodeURIComponent(url.split('q=')[1] || '') + ' — NOVA search'
          : (url.indexOf('nova://') === 0 ? internalTitle(url) : pretty(url));
        if (url.indexOf('nova://') !== 0) recordVisit(url, t.title);
        drawTabs(); render();
      }
      function internalTitle(u) {
        const k = u.replace('nova://', '').split('?')[0];
        return { newtab: 'New tab', settings: 'Settings', bookmarks: 'Bookmarks', history: 'History', downloads: 'Downloads' }[k] || 'NOVA';
      }
      function recordVisit(url, title) {
        if (!url || url.indexOf('nova://') === 0) return;
        const last = st.history[0];
        if (last && last.url === url && Date.now() - last.ts < 60000) { last.ts = Date.now(); save(st); return; }
        st.history.unshift({ url, title: title || pretty(url), ts: Date.now() });
        st.history = st.history.slice(0, 400);
        save(st);
      }
      const back = () => { const t = cur(); if (t && t.hi > 0) { t.hi--; t.url = t.hist[t.hi]; t.err = null; t.loading = t.url.indexOf('nova://') !== 0; t.title = t.url.indexOf('nova://') === 0 ? internalTitle(t.url) : pretty(t.url); drawTabs(); render(); } };
      const fwd = () => { const t = cur(); if (t && t.hi < t.hist.length - 1) { t.hi++; t.url = t.hist[t.hi]; t.err = null; t.loading = t.url.indexOf('nova://') !== 0; t.title = t.url.indexOf('nova://') === 0 ? internalTitle(t.url) : pretty(t.url); drawTabs(); render(); } };
      const reload = () => { const t = cur(); if (!t) return; if (t.url.indexOf('nova://') === 0) { render(); return; } t.err = null; t.loading = true; drawTabs(); render(); };

      /* ---------- rendering ---------- */
      function render() {
        const t = cur(); if (!t) return;
        urlIn.value = t.url === INTERNAL.newtab ? '' : t.url;
        lockEl.textContent = t.url.indexOf('https://') === 0 ? '\u{1F512}' : (t.url.indexOf('nova://') === 0 ? '' : '');
        const b = $('[data-b="back"]', body), f = $('[data-b="fwd"]', body);
        if (b) b.disabled = t.hi <= 0;
        if (f) f.disabled = t.hi >= t.hist.length - 1;
        $('[data-b="reload"]', body).classList.toggle('stop', !!t.loading);
        drawBookmarkBar();
        viewEl.innerHTML = '';

        if (t.url.indexOf('nova://') === 0) {
          const page = t.url.replace('nova://', '').split('?')[0];
          if (page === 'newtab') return drawNewTab();
          if (page === 'search') return drawSearchPage(t);
          if (page === 'settings') return drawSettings();
          if (page === 'bookmarks') return drawBookmarksPage();
          if (page === 'history') return drawHistoryPage();
          if (page === 'downloads') return drawDownloadsPage();
        }
        if (t.err) return drawError(t);

        const frame = document.createElement('iframe');
        frame.className = 'nb-frame';
        frame.setAttribute('referrerpolicy', 'no-referrer');
        frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin');
        frame.src = t.url;
        let done = false;
        const finish = () => { if (done) return; done = true; t.loading = false; drawTabs(); };
        frame.addEventListener('load', finish);
        frame.addEventListener('error', () => { done = true; t.err = 'neterr'; t.loading = false; drawTabs(); render(); });
        viewEl.appendChild(frame);
        setTimeout(() => { if (!done) { finish(); statusEl.textContent = 'Still loading — some sites refuse to be embedded. Use Open outside if the page stays blank.'; } }, 7000);
        statusEl.textContent = 'Loaded ' + hostOf(t.url) + ' inside NOVA — sites that block embedding will show blank; use Open outside.';
      }

      function drawBookmarkBar() {
        const items = st.bookmarks.filter(b => !b.folder);
        const folders = (st.folders || []);
        bmBar.innerHTML = (items.length || folders.length)
          ? items.map(b => '<button class="nb-bm" data-bm="' + b.id + '" title="' + esc(b.url) + '">' + favicon(b.url, 12) + esc(b.name) + '</button>').join('')
          + folders.map(f => '<button class="nb-bm nb-bmf" data-bmf="' + esc(f) + '">' + esc(f) + ' ▾</button>').join('')
          : '<span class="nb-bmhint">Bookmarks you add show up here</span>';
        $$('[data-bm]', bmBar).forEach(b => b.onclick = () => go(st.bookmarks.find(x => x.id === b.dataset.bm).url));
        $$('[data-bmf]', bmBar).forEach(b => b.onclick = () => { go(INTERNAL.bookmarks); });
      }

      /* ---------- new tab page ---------- */
      function drawNewTab() {
        const freq = {};
        (st.history || []).forEach(h => { const k = hostOf(h.url); if (!k) return; freq[k] = (freq[k] || 0) + 1; });
        const top = Object.keys(freq).sort((a, b) => freq[b] - freq[a]).slice(0, 8);
        const recent = (st.history || []).slice(0, 5);
        viewEl.innerHTML = '<div class="nb-start">'
          + '<div class="nb-clock"><div class="nb-time" id="nbTime"></div><div class="nb-date" id="nbDate"></div></div>'
          + '<div class="nb-searchbig"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>'
          + '<input id="nbNewSearch" placeholder="Search with ' + ENGINES[st.engine].name + ' or type a URL" autocomplete="off"></div>'
          + '<div class="nb-sec">Frequently visited</div>'
          + (top.length ? '<div class="nb-tiles">' + top.map(h => '<button class="nb-tile" data-go="https://' + esc(h) + '">' + favicon('https://' + h, 26) + '<span>' + esc(h) + '</span></button>').join('') + '</div>'
            : '<div class="nb-empty">Nothing yet — visit a few sites and they will show up here.</div>')
          + '<div class="nb-sec">Recently visited</div>'
          + (recent.length ? '<div class="nb-recent">' + recent.map(h => '<button class="nb-rrow" data-go="' + esc(h.url) + '">' + favicon(h.url, 14) + '<span class="nb-rt">' + esc(h.title) + '</span><span class="nb-ru">' + esc(pretty(h.url)) + '</span></button>').join('') + '</div>'
            : '<div class="nb-empty">Your history is empty.</div>')
          + '<div class="nb-sec">Bookmarks</div>'
          + (st.bookmarks.length ? '<div class="nb-tiles">' + st.bookmarks.slice(0, 8).map(b => '<button class="nb-tile" data-go="' + esc(b.url) + '">' + favicon(b.url, 26) + '<span>' + esc(b.name) + '</span></button>').join('') + '</div>' : '<div class="nb-empty">No bookmarks yet.</div>')
          + '</div>';
        const tick = () => {
          const tEl = $('#nbTime', viewEl), dEl = $('#nbDate', viewEl);
          if (!tEl) return;
          tEl.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date());
          dEl.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
        };
        tick(); clearInterval(win._nbClock); win._nbClock = setInterval(tick, 1000);
        const sb = $('#nbNewSearch', viewEl);
        sb.addEventListener('keydown', e => { if (e.key === 'Enter' && sb.value.trim()) go(sb.value); });
        $$('[data-go]', viewEl).forEach(b => b.onclick = () => go(b.dataset.go));
      }

      /* ---------- NOVA's own web results ---------- */
      async function drawSearchPage(t) {
        const q = decodeURIComponent((t.url.split('q=')[1] || '').split('&')[0] || '');
        const engine = ENGINES[st.engine];
        viewEl.innerHTML = '<div class="nb-page nb-srch">'
          + '<h1>' + esc(q) + '</h1>'
          + '<div class="nb-srcnote">Live web results from NOVA&#39;s own search service, with Wikipedia and DuckDuckGo as a fallback. '
          + 'Another site&#39;s full ' + esc(engine.name) + ' page cannot be shown inside NOVA, so the button below opens it in your real browser.</div>'
          + '<div class="nb-row" style="margin:10px 0 4px"><button class="btn" data-full="' + esc(engine.q + encodeURIComponent(q)) + '">Open full results in ' + esc(engine.name) + '</button>'
          + '<button class="btn ghost" data-engine="' + esc(engine.q + encodeURIComponent(q)) + '">Try loading it inside NOVA</button></div>'
          + '<div id="nbWebRes" class="no-i18n"><div class="nb-empty">Searching the web…</div></div></div>';
        $$('[data-full]', viewEl).forEach(b => b.onclick = () => window.open(b.dataset.full, '_blank', 'noopener'));
        $$('[data-engine]', viewEl).forEach(b => b.onclick = () => { const u = b.dataset.engine; t.url = u; t.err = null; t.loading = true; pushHist(t, u); recordVisit(u, u); drawTabs(); render(); });
        const host = $('#nbWebRes', viewEl);
        let res;
        try { res = await window.NOVA_WEB ? await window.NOVA_WEB.search(q) : { results: [] }; } catch (e) { res = { results: [], note: '' }; }
        if (!host || !host.isConnected) return;
        if (!res.results.length) { host.innerHTML = '<div class="nb-empty">' + esc(res.note || 'The web sources returned nothing for this search.') + '</div>'; return; }
        host.innerHTML = (res.mode === 'fallback' && res.note ? '<div style="font-size:11.5px;color:#a9a9b2;margin:0 0 8px">' + esc(res.note) + '</div>' : '') + res.results.map(r => '<div class="nb-brow nb-wrow" data-url="' + esc(r.url) + '">' + favicon(r.url, 14)
          + '<span class="nb-bt">' + esc(r.title) + '</span><span class="nb-bu">' + esc(r.snippet) + '</span>'
          + '<span class="nb-hd">' + esc(r.source) + '</span>'
          + '<span class="nb-ba"><button class="btn ghost" data-open-w="' + esc(r.url) + '">Open</button></span></div>').join('');
        $$('[data-open-w]', viewEl).forEach(b => b.onclick = () => {
          const u = b.dataset.openW;
          const tab = cur(); tab.url = u; tab.err = null; tab.loading = true; pushHist(tab, u); recordVisit(u, u); drawTabs(); render();
        });
      }

      /* ---------- error page ---------- */
      function drawError(t) {
        const host = hostOf(t.url);
        viewEl.innerHTML = '<div class="nb-err"><div class="nb-erric">!</div>'
          + '<h2>This site cannot be shown inside NOVA</h2>'
          + '<p><b>' + esc(host) + '</b> did not load in the browser window.</p>'
          + '<div class="nb-errwhy"><b>Why:</b> most websites send a header (<code>X-Frame-Options</code> or a <code>frame-ancestors</code> CSP) that forbids any other page from displaying them. That rule is enforced by the browser itself — NOVA cannot bypass it without a proxy, and it will not use one.</div>'
          + '<div class="nb-erractions">'
          + '<button class="btn" data-err="outside">Open in your real browser</button>'
          + '<button class="btn ghost" data-err="reload">Reload</button>'
          + '<button class="btn ghost" data-err="search">Search the web for this address</button>'
          + '</div><div class="nb-erru">' + esc(t.url) + '</div></div>';
        $$('[data-err]', viewEl).forEach(b => b.onclick = () => {
          const a = b.dataset.err;
          if (a === 'outside') window.open(t.url, '_blank', 'noopener');
          if (a === 'reload') { t.err = null; t.loading = true; drawTabs(); render(); }
          if (a === 'search') go(ENGINES[st.engine].q + encodeURIComponent(host));
        });
      }

      /* ---------- internal pages ---------- */
      function drawSettings() {
        viewEl.innerHTML = '<div class="nb-page"><h1>Browser settings</h1>'
          + '<section><h3>Search engine</h3><div class="nb-seg" id="nbEngine">'
          + Object.keys(ENGINES).map(k => '<button data-e="' + k + '" class="' + (st.engine === k ? 'on' : '') + '">' + ENGINES[k].name + '</button>').join('')
          + '</div><p class="nb-hint">Used when what you type is not an address.</p></section>'
          + '<section><h3>Home page</h3><div class="nb-row"><input id="nbHome" placeholder="nova://newtab (default)" value="' + esc(st.homepage || '') + '"><button class="btn" id="nbHomeSave">Save</button></div>'
          + '<p class="nb-hint">The Home button opens this. Leave empty for the new tab page.</p></section>'
          + '<section><h3>Startup</h3><div class="nb-seg" id="nbStartup">'
          + ['newtab', 'home', 'restore'].map(k => '<button data-s="' + k + '" class="' + ((st.startup || 'newtab') === k ? 'on' : '') + '">' + ({ newtab: 'New tab page', home: 'Home page', restore: 'Restore last session' })[k] + '</button>').join('')
          + '</div><p class="nb-hint">"Restore last session" reopens the tabs that were open when NOVA last closed.</p></section>'
          + '<section><h3>Clear browsing data</h3><div class="nb-row">'
          + '<button class="btn ghost" id="nbClearHist">Clear history</button>'
          + '<button class="btn ghost" id="nbClearBm">Clear bookmarks</button>'
          + '<button class="btn ghost" id="nbReset">Reset browser settings</button></div></section>'
          + '<section><h3>Privacy</h3><p class="nb-hint">History, bookmarks and settings are stored in this browser profile on this device and are never uploaded. '
          + 'NOVA is a page inside your browser, so it does not add tracking protection of its own: the sites you open here are still governed by your real browser\'s privacy settings, and pages you open outside NOVA leave the NOVA window entirely. There is no private/incognito mode inside NOVA.</p></section>'
          + '<section><h3>What this browser cannot do</h3><p class="nb-hint">It cannot show sites that forbid embedding (that is the site\'s rule, enforced by the browser), it cannot download files from sites that do not allow cross-origin reads, and it cannot manage your real browser\'s certificates, extensions or passwords.</p></section>'
          + '</div>';
        $$('#nbEngine button', viewEl).forEach(b => b.onclick = () => { st.engine = b.dataset.e; save(st); drawSettings(); });
        $$('#nbStartup button', viewEl).forEach(b => b.onclick = () => { st.startup = b.dataset.s; save(st); drawSettings(); });
        $('#nbHomeSave', viewEl).onclick = () => { st.homepage = $('#nbHome', viewEl).value.trim(); save(st); notify('Browser', 'Home page saved', 'browser'); drawSettings(); };
        $('#nbClearHist', viewEl).onclick = () => { st.history = []; save(st); notify('Browser', 'History cleared', 'browser'); drawSettings(); };
        $('#nbClearBm', viewEl).onclick = () => { st.bookmarks = []; st.folders = []; save(st); drawBookmarkBar(); notify('Browser', 'Bookmarks cleared', 'browser'); drawSettings(); };
        $('#nbReset', viewEl).onclick = () => { Object.assign(st, JSON.parse(JSON.stringify(DEFAULT))); save(st); drawBookmarkBar(); notify('Browser', 'Browser settings reset', 'browser'); drawSettings(); };
      }

      function drawBookmarksPage() {
        const rows = st.bookmarks.map(b => '<div class="nb-brow">' + favicon(b.url, 14) + '<span class="nb-bt">' + esc(b.name) + '</span><span class="nb-bu">' + esc(pretty(b.url)) + '</span>'
          + '<span class="nb-ba"><button class="btn ghost" data-edit="' + b.id + '">Edit</button><button class="btn ghost" data-del="' + b.id + '">Remove</button></span></div>').join('')
          || '<div class="nb-empty">No bookmarks yet. Use the star in the toolbar.</div>';
        viewEl.innerHTML = '<div class="nb-page"><h1>Bookmarks</h1>'
          + '<section><h3>Folders</h3><div class="nb-row"><input id="nbFolder" placeholder="New folder name"><button class="btn" id="nbFolderAdd">Add folder</button></div>'
          + '<div class="nb-hint">' + ((st.folders || []).length ? (st.folders || []).map(f => '<span class="nb-chip">' + esc(f) + ' <button data-rf="' + esc(f) + '">×</button></span>').join(' ') : 'No folders yet.') + '</div></section>'
          + '<section><h3>All bookmarks</h3>' + rows + '</section></div>';
        $('#nbFolderAdd', viewEl).onclick = () => {
          const v = $('#nbFolder', viewEl).value.trim();
          if (!v) return;
          st.folders = (st.folders || []).concat([v]); save(st); drawBookmarkBar(); drawBookmarksPage();
        };
        $$('[data-rf]', viewEl).forEach(b => b.onclick = () => { st.folders = (st.folders || []).filter(f => f !== b.dataset.rf); save(st); drawBookmarkBar(); drawBookmarksPage(); });
        $$('[data-del]', viewEl).forEach(b => b.onclick = () => { st.bookmarks = st.bookmarks.filter(x => x.id !== b.dataset.del); save(st); drawBookmarkBar(); drawBookmarksPage(); });
        $$('[data-edit]', viewEl).forEach(b => b.onclick = async () => {
          const bm = st.bookmarks.find(x => x.id === b.dataset.edit);
          if (!bm) return;
          const name = await askText({ title: 'Edit bookmark', label: 'Name', value: bm.name });
          if (name) { bm.name = name; save(st); drawBookmarkBar(); drawBookmarksPage(); }
        });
      }

      function drawHistoryPage() {
        const rows = st.history.slice(0, 100).map((h, i) => '<div class="nb-brow">' + favicon(h.url, 14)
          + '<span class="nb-bt">' + esc(h.title) + '</span><span class="nb-bu">' + esc(pretty(h.url)) + '</span>'
          + '<span class="nb-hd">' + new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(h.ts)) + '</span>'
          + '<span class="nb-ba"><button class="btn ghost" data-open="' + i + '">Open</button><button class="btn ghost" data-rm="' + i + '">Remove</button></span></div>').join('')
          || '<div class="nb-empty">Nothing visited yet.</div>';
        viewEl.innerHTML = '<div class="nb-page"><h1>History</h1>'
          + '<section><div class="nb-row"><input id="nbHistQ" placeholder="Search history"><button class="btn ghost" id="nbHistClear">Clear all history</button></div></section>'
          + '<section>' + rows + '</section></div>';
        $('#nbHistQ', viewEl).addEventListener('input', e => {
          const q = e.target.value.toLowerCase();
          $$('.nb-brow', viewEl).forEach(r => { r.style.display = r.innerText.toLowerCase().includes(q) ? '' : 'none'; });
        });
        $('#nbHistClear', viewEl).onclick = () => { st.history = []; save(st); drawHistoryPage(); };
        $$('[data-rm]', viewEl).forEach(b => b.onclick = () => { st.history.splice(+b.dataset.rm, 1); save(st); drawHistoryPage(); });
        $$('[data-open]', viewEl).forEach(b => b.onclick = () => go(st.history[+b.dataset.open].url));
      }

      function drawDownloadsPage() {
        const rows = (st.downloads || []).map((d, i) => '<div class="nb-brow">' + favicon(d.url, 14)
          + '<span class="nb-bt">' + esc(d.name) + '</span><span class="nb-bu">' + esc(d.state) + '</span>'
          + '<span class="nb-ba"><button class="btn ghost" data-rmdl="' + i + '">Remove</button></span></div>').join('')
          || '<div class="nb-empty">No downloads yet. Downloads work only when the file\'s site allows NOVA to read it.</div>';
        viewEl.innerHTML = '<div class="nb-page"><h1>Downloads</h1>'
          + '<section><div class="nb-row"><input id="nbDlUrl" placeholder="Paste a file URL to download"><button class="btn" id="nbDlGo">Download</button></div>'
          + '<p class="nb-hint">A page can only save a file when the server allows cross-origin reads (CORS). When it does not, the download is reported as blocked instead of pretending it worked.</p></section>'
          + '<section>' + rows + '</section></div>';
        $('#nbDlGo', viewEl).onclick = () => download($('#nbDlUrl', viewEl).value.trim());
        $$('[data-rmdl]', viewEl).forEach(b => b.onclick = () => { st.downloads.splice(+b.dataset.rmdl, 1); save(st); drawDownloadsPage(); });
      }

      async function download(raw) {
        if (!raw) return;
        const url = looksLikeUrl(raw) ? toUrl(raw) : null;
        if (!url) { notify('Downloads', 'That is not a file address', 'browser'); return; }
        const name = decodeURIComponent(url.split('/').pop().split('?')[0] || 'download');
        const entry = { url, name, state: 'Starting…', ts: Date.now() };
        st.downloads = [entry].concat(st.downloads || []).slice(0, 30); save(st); drawDownloadsPage();
        try {
          const res = await fetch(url, { mode: 'cors' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const blob = await res.blob();
          entry.state = 'Saved · ' + (blob.size / 1024).toFixed(1) + ' KB'; save(st);
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = name;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } catch (err) {
          entry.state = 'Blocked — the site did not allow this download inside NOVA'; save(st);
        }
        drawDownloadsPage();
      }

      /* ---------- suggestions ---------- */
      function suggest(q) {
        const raw = String(q || '').trim();
        if (!raw) { sugEl.classList.remove('open'); return; }
        const lower = raw.toLowerCase();
        const out = [];
        if (looksLikeUrl(raw)) out.push({ kind: 'go', label: toUrl(raw) || raw, sub: 'Open address' });
        else out.push({ kind: 'search', label: raw, sub: 'Search with ' + ENGINES[st.engine].name });
        (st.history || []).filter(h => h.url.toLowerCase().includes(lower) || (h.title || '').toLowerCase().includes(lower)).slice(0, 4)
          .forEach(h => out.push({ kind: 'hist', label: h.title, sub: pretty(h.url), url: h.url }));
        st.bookmarks.filter(b => b.name.toLowerCase().includes(lower) || b.url.toLowerCase().includes(lower)).slice(0, 3)
          .forEach(b => out.push({ kind: 'bm', label: b.name, sub: pretty(b.url), url: b.url }));
        sugEl.innerHTML = out.map((o, i) => '<button class="nb-sug" data-s="' + i + '">'
          + '<span class="nb-sugic">' + (o.kind === 'search' ? '⌕' : '↗') + '</span>'
          + '<span class="nb-sugt">' + esc(o.label) + '</span><span class="nb-sugs">' + esc(o.sub) + '</span></button>').join('');
        sugEl.classList.add('open');
        $$('.nb-sug', sugEl).forEach(b => b.onclick = () => {
          const o = out[+b.dataset.s];
          sugEl.classList.remove('open');
          if (o.url) go(o.url); else go(raw);
        });
      }
      urlIn.addEventListener('input', () => suggest(urlIn.value));
      urlIn.addEventListener('focus', () => { if (urlIn.value) suggest(urlIn.value); });
      urlIn.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); const v = urlIn.value.trim(); sugEl.classList.remove('open'); if (v) go(v); }
        else if (e.key === 'Escape') { sugEl.classList.remove('open'); urlIn.blur(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); const f = $('.nb-sug', sugEl); if (f) f.focus(); }
      });
      document.addEventListener('pointerdown', e => { if (!sugEl.contains(e.target) && e.target !== urlIn) sugEl.classList.remove('open'); });

      /* v27.25 - on touch, a tap must always be able to type again.
         iOS leaves a field focused-but-dead if focus or the caret is moved for it. */
      const reviveUrl = () => {
        if (urlIn.disabled) urlIn.disabled = false;
        if (urlIn.readOnly) urlIn.readOnly = false;
        urlIn.removeAttribute('disabled');
        urlIn.removeAttribute('readonly');
        urlIn.style.pointerEvents = 'auto';
        if (document.activeElement !== urlIn) { try { urlIn.focus(); } catch (e) {} }
      };
      urlIn.addEventListener('pointerup', reviveUrl);
      urlIn.addEventListener('touchend', reviveUrl, { passive: true });
      urlIn.addEventListener('click', reviveUrl);
      const omni = urlIn.closest('.nb-omni');
      if (omni) omni.addEventListener('pointerup', e => { if (e.target !== urlIn) reviveUrl(); });

      /* ---------- toolbar wiring ---------- */
      const act = {
        back, fwd, reload,
        home: () => go(st.homepage || INTERNAL.newtab),
        star: async () => {
          const t = cur(); if (!t || t.url.indexOf('nova://') === 0) { notify('Browser', 'Nothing to bookmark on this page', 'browser'); return; }
          const exists = st.bookmarks.find(b => b.url === t.url);
          if (exists) { st.bookmarks = st.bookmarks.filter(b => b !== exists); save(st); drawBookmarkBar(); notify('Browser', 'Bookmark removed', 'browser'); return; }
          const name = await askText({ title: 'Add bookmark', label: 'Name', value: t.title || pretty(t.url) });
          if (!name) return;
          const folder = (st.folders && st.folders.length) ? await askText({ title: 'Folder', label: 'Folder name (empty = bookmark bar)', value: '' }) : '';
          st.bookmarks = st.bookmarks.concat([{ id: 'b' + (++uid), name, url: t.url, folder: folder || '' }]);
          save(st); drawBookmarkBar(); notify('Browser', 'Bookmarked ' + name, 'browser');
        },
        downloads: () => go(INTERNAL.downloads),
        outside: () => { const t = cur(); if (t && t.url.indexOf('nova://') !== 0) window.open(t.url, '_blank', 'noopener'); },
        menu: () => {
          const t = cur();
          showCtx(win.el.getBoundingClientRect().left + 60, win.el.getBoundingClientRect().top + 90, [
            { label: 'New tab', icon: 'browser', action: () => newTab() },
            { label: 'Duplicate tab', icon: 'browser', action: () => { if (t) newTab(t.url); } },
            { label: 'Reopen closed tab', icon: 'browser', action: () => { const u = (st.closed || [])[0]; if (u) { st.closed = st.closed.slice(1); save(st); newTab(u); } } },
            { sep: true },
            { label: 'Bookmarks', icon: 'txt', action: () => go(INTERNAL.bookmarks) },
            { label: 'History', icon: 'clock', action: () => go(INTERNAL.history) },
            { label: 'Downloads', icon: 'folder', action: () => go(INTERNAL.downloads) },
            { sep: true },
            { label: 'Settings', icon: 'settings', action: () => go(INTERNAL.settings) },
            { label: 'Open this page outside NOVA', icon: 'browser', action: () => act.outside() }
          ]);
        }
      };
      $$('[data-b]', body).forEach(b => b.onclick = () => { const f = act[b.dataset.b]; if (f) f(); });
      $('.nb-newtab', body).onclick = () => newTab();

      /* ---------- shortcuts (only while this window is focused) ---------- */
      win.el.addEventListener('keydown', e => {
        const meta = e.ctrlKey || e.metaKey;
        if (meta && e.key.toLowerCase() === 't') { e.preventDefault(); newTab(); }
        else if (meta && e.key.toLowerCase() === 'w') { e.preventDefault(); closeTab(active); }
        else if (meta && e.shiftKey && e.key.toLowerCase() === 't') { e.preventDefault(); const u = (st.closed || [])[0]; if (u) { st.closed = st.closed.slice(1); save(st); newTab(u); } }
        else if (meta && e.key.toLowerCase() === 'l') { e.preventDefault(); urlIn.focus(); urlIn.select(); }
        else if (meta && e.key.toLowerCase() === 'r') { e.preventDefault(); reload(); }
        else if (e.key === 'F5') { e.preventDefault(); reload(); }
        else if (e.ctrlKey && e.key === 'Tab') { e.preventDefault(); active = (active + 1) % tabs.length; drawTabs(); render(); }
        else if (e.ctrlKey && e.shiftKey && e.key === 'Tab') { e.preventDefault(); active = (active - 1 + tabs.length) % tabs.length; drawTabs(); render(); }
        else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); back(); }
        else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); fwd(); }
      });

      win.onClose = () => { clearInterval(win._nbClock); };

      /* ---------- first tab ---------- */
      const start = st.startup === 'home' && st.homepage ? st.homepage : INTERNAL.newtab;
      newTab(start);
    }
  };

  /* Several older layers patch Apps.browser.mount at load time. Keep ours in place: if any of
     them swapped the mount out, put it back once the page has finished loading. */
  (function keepOurMount() {
    const mine = Apps.browser.mount;
    const restore = () => {
      if (typeof Apps.browser.mount !== 'function' || Apps.browser.mount.toString().indexOf('nb-toolbar') < 0) {
        Apps.browser.mount = mine;
        Apps.browser._v27real = true;
      }
    };
    restore();
    window.addEventListener('load', () => { restore(); setTimeout(restore, 300); setTimeout(restore, 1200); });
  })();

  window.NOVA_BROWSER = {
    ENGINES,
    /* open a URL in the NOVA browser window (used by the NOVA search panel) */
    open(url) {
      let w = WM.wins.filter(x => x.appId === 'browser').pop();
      if (!w) w = WM.open('browser');
      setTimeout(() => {
        try { WM.focus(w); const inp = w.body.querySelector('.nb-url'); if (inp) { inp.value = url; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); } } catch (e) { }
      }, 260);
    }
  };
})();
