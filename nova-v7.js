/* ============================================================
   NOVA v27.53 - the v7 phone shell (recovered from youssefzyada/iosos@da24980)
   The v7 home screen, status bar, icon grid, dock and app-open behaviour,
   with everything NOVA has built since mounted on top of it.
   Desktop viewports are untouched: nova-v7.css only applies at <=900px.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_PHONE_SHELL) return;
  /* the computer page has its own shell: never mount the phone here */
  if (document.documentElement.getAttribute('data-shell') === 'desktop') return;
  window.NOVA_PHONE_SHELL = true;

  const isPhone = () => window.innerWidth <= 900;

  const LABEL = {
    ai: 'NOVA AI', explorer: 'الملفات', files: 'الملفات', downloads: 'التنزيلات', thispc: 'الكمبيوتر',
    notepad: 'المفكرة', calc: 'الحاسبة', settings: 'الإعدادات', browser: 'المتصفح', terminal: 'الطرفية',
    powershell: 'PowerShell', cmd: 'موجه الأوامر', photos: 'الصور', paint: 'الرسام', clock: 'الساعة',
    media: 'المشغل', store: 'المتجر', weather: 'الطقس', taskmgr: 'إدارة المهام', snake: 'الثعبان',
    mines: 'الألغام', sticky: 'الملاحظات', control: 'لوحة التحكم', about: 'حول', messages: 'الرسائل'
  };
  /* v7 gradient pairs, reused for NOVA's own apps so the grid looks like the original */
  const GRAD = {
    ai: ['#8f8bff', '#3b39b8'], browser: ['#5ec8ff', '#0b5ed7'], files: ['#ffc14d', '#e06b00'],
    downloads: ['#7ff0e4', '#009a92'], settings: ['#e9e9ee', '#5c5c62'], explorer: ['#ffc14d', '#e06b00'],
    notepad: ['#ffe479', '#f0a800'], calc: ['#e9e9ee', '#5c5c62'], terminal: ['#3a3a3e', '#0a0a0c'],
    powershell: ['#5ec8ff', '#0b5ed7'], cmd: ['#3a3a3e', '#0a0a0c'], photos: ['#ff6b81', '#c1003a'],
    paint: ['#8f8bff', '#5e5ce6'], clock: ['#3a3a3e', '#0a0a0c'], weather: ['#7ff0e4', '#009a92'],
    store: ['#5ee27a', '#0e9b3c'], taskmgr: ['#ff9f0a', '#c1003a'], media: ['#ff6b81', '#ff2d55'],
    sticky: ['#ffe479', '#f0a800'], control: ['#9b9ba1', '#1c1c1f'], about: ['#5e5ce6', '#3b39b8'],
    messages: ['#5ee27a', '#0e9b3c']
  };
  const ICON = {
    ai: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    messages: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-4 4v-4H6a2 2 0 0 1-2-2z"/>',
    browser: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>',
    files: '<path d="M3 6h6l2 2h10v11H3z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    explorer: '<path d="M3 6h6l2 2h10v11H3z"/><path d="M3 10h18"/>',
    downloads: '<path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M4 18h16"/>',
    notepad: '<path d="M7 3h10v18H7z"/><path d="M9.5 8h5M9.5 12h5M9.5 16h3"/>',
    terminal: '<path d="M3 5h18v14H3z"/><path d="M7 10l2.5 2L7 14M12 14h4"/>',
    powershell: '<path d="M3 5h18v14H3z"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    photos: '<path d="M4 5h16v14H4z"/><path d="M4 15l4.5-4.5 4 4L16 11l4 4"/><circle cx="9" cy="9" r="1.4"/>',
    paint: '<path d="M4 20l4-1 10-10-3-3L5 16z"/><path d="M14 6l3 3"/>',
    calc: '<path d="M5 3h14v18H5z"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.5M8 16h2M12 16h2"/>',
    weather: '<circle cx="12" cy="9" r="3.5"/><path d="M12 2v2M12 14v2M4.5 9H2.5M21.5 9h-2"/><path d="M6 18h11a3 3 0 0 0 0-6"/>',
    taskmgr: '<path d="M4 4h16v16H4z"/><path d="M8 15V9M12 15v-4M16 15v-7"/>',
    store: '<path d="M4 8h16l-1.5 12H5.5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    media: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>',
    sticky: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    control: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 8h.01"/>'
  };
  const svg = k => '<svg viewBox="0 0 24 24">' + (ICON[k] || ICON.files) + '</svg>';

  /* The apps that live on the v7 grid. Anything in Apps that is not listed here still shows. */
  const FIRST = ['ai', 'messages', 'browser', 'files', 'downloads', 'explorer', 'notepad', 'calc', 'settings', 'photos', 'paint', 'clock', 'weather', 'terminal', 'store', 'downloads', 'media'];
  const DOCK = ['ai', 'browser', 'explorer', 'settings'];
  const PER_PAGE = 16;

  let root = null, homebar = null, current = null;

  const paintClock = () => {
    if (!root) return;
    const t = root.querySelector('#sbTime');
    if (t) t.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const battery = async () => {
    const el = root && root.querySelector('#v7BattPct');
    if (!el || !navigator.getBattery) return;
    try {
      const b = await navigator.getBattery();
      el.textContent = Math.round(b.level * 100);
      const fill = root.querySelector('#v7BattFill');
      if (fill) fill.style.width = Math.round(b.level * 100) + '%';
    } catch (e) {}
  };

  function iconEl(id) {
    const app = (typeof Apps !== 'undefined' && Apps[id]) || null;
    if (!app) return null;
    const label = LABEL[id] || app.nameAr || app.name || id;
    const g = GRAD[id] || ['#5e5ce6', '#3b39b8'];
    const b = document.createElement('button');
    b.className = 'appicon';
    b.type = 'button';
    b.dataset.app = id;
    b.innerHTML = '<span class="appicon__img" style="--g1:' + g[0] + ';--g2:' + g[1] + ';color:#fff">' + svg(id) + '</span>'
      + '<span class="appicon__label">' + label + '</span>';
    b.addEventListener('click', () => openApp(id, b));
    b.addEventListener('pointerdown', () => root && root.classList.add('dock-press'));
    b.addEventListener('pointerup', () => root && root.classList.remove('dock-press'));
    b.addEventListener('pointercancel', () => root && root.classList.remove('dock-press'));
    return b;
  }

  function openApp(id, originEl) {
    if (typeof WM === 'undefined') return;
    current = id;
    if (root) root.classList.add('app-open');
    if (homebar) homebar.classList.add('is-on');
    const hm = root && root.querySelector('.home');
    if (hm) hm.classList.add('is-dim');
    try { WM.open(id); } catch (e) { return; }
    /* v7 opens an app by growing it out of the icon it was tapped on */
    try {
      const wins = document.querySelectorAll('.win');
      const win = (typeof WM !== 'undefined' && WM.active && WM.active.el) ? WM.active.el : wins[wins.length - 1];
      const icon = originEl && originEl.querySelector('.appicon__img');
      if (win && icon && win.animate) {
        const a = icon.getBoundingClientRect(), b = win.getBoundingClientRect();
        const sx = Math.max(.12, a.width / b.width);
        const sy = Math.max(.12, a.height / b.height);
        const ox = (a.left + a.width / 2) - b.left;
        const oy = (a.top + a.height / 2) - b.top;
        win.animate([
          { transformOrigin: ox + 'px ' + oy + 'px', transform: 'scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')', opacity: 0 },
          { transformOrigin: ox + 'px ' + oy + 'px', transform: 'scale(1,1)', opacity: 1 }
        ], { duration: 340, easing: 'cubic-bezier(.32,.92,.24,1)' });
      }
    } catch (e) {}
  }

  function goHome() {
    if (typeof WM === 'undefined') return;
    WM.wins.slice().forEach(w => { try { WM.close(w); } catch (e) {} });
    current = null;
    if (root) root.classList.remove('app-open');
    if (homebar) homebar.classList.remove('is-on');
    const hm2 = root && root.querySelector('.home');
    if (hm2) hm2.classList.remove('is-dim');
    paintClock();
  }

  function build() {
    if (typeof Apps === 'undefined' || typeof WM === 'undefined' || !Apps.downloads) { setTimeout(build, 250); return; }
    if (document.getElementById('novaPhone')) return;

    root = document.createElement('div');
    root.id = 'novaPhone';
    root.className = 'stage no-i18n';

    const SKIP = ['taskmgr'];
    const order = FIRST.filter(id => Apps[id]).concat(Object.keys(Apps).filter(id => FIRST.indexOf(id) < 0 && SKIP.indexOf(id) < 0));
    const pages = [];
    for (let i = 0; i < order.length; i += PER_PAGE) pages.push(order.slice(i, i + PER_PAGE));

    root.innerHTML = ''
      + '<div class="device"><div class="screen">'
      + '  <div class="wallpaper" data-wp="1"><div class="wallpaper__mesh"></div><div class="wallpaper__bloom"></div><div class="wallpaper__grain"></div></div>'
      + '  <header class="statusbar"><div class="statusbar__l"><span id="sbTime"></span></div>'
      + '    <div class="statusbar__r">'
      + '      <svg class="sb-signal" viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8.2" width="3" height="3.8" rx="1"/><rect x="5" y="5.6" width="3" height="6.4" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0.4" width="3" height="11.6" rx="1"/></svg>'
      + '      <svg class="sb-wifi" viewBox="0 0 16 12" aria-hidden="true"><path d="M8 11.1a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2z"/><path d="M8 2.1c2.4 0 4.6 1 6.2 2.5l-1.5 1.5A6.7 6.7 0 008 4.2c-1.9 0-3.6.7-4.8 1.9L1.7 4.6A8.7 8.7 0 018 2.1z"/><path d="M8 5.8c1.5 0 2.8.6 3.8 1.5l-1.5 1.5a3.4 3.4 0 00-4.6 0L4.2 7.3A5.4 5.4 0 018 5.8z"/></svg>'
      + '      <span class="batt"><i class="batt__fill" id="v7BattFill" style="width:100%"></i></span>'
      + '      <span class="batt-pct" id="v7BattPct">100</span>'
      + '    </div>'
      + '  </header>'
      + '  <main class="home"><div class="track">'
      + pages.map((_, i) => '<div class="home__page" data-page="' + i + '"><div class="home__grid"></div></div>').join('')
      + '  </div><div class="pager"></div><div class="dock"></div></main>'
      + '</div></div>';

    document.body.appendChild(root);

    const pageEls = Array.from(root.querySelectorAll('.home__grid'));

    /* v7's home widgets sit above the first page of icons */
    const widgets = document.createElement('div');
    widgets.className = 'home__widgets';
    widgets.innerHTML = ''
      + '<button class="widget" type="button" data-widget="ai">'
      + '  <span class="widget__head">مكالمات</span>'
      + '  <span class="widget__title">أهلاً يا يوسف</span>'
      + '  <span class="widget__sub">NOVA AI معاك على طول — اسأل، اتكلم، أو ابعت صورة.</span>'
      + '</button>'
      + '<button class="widget widget--music" type="button">'
      + '  <span class="widget__top"><span class="widget__art"></span>'
      + '    <span data-p="play"><svg viewBox="0 0 24 24"><path d="M8 5l12 7-12 7z"/></svg></span></span>'
      + '  <span class="widget__meta"><b>Midnight Drive</b><span>Neon Cairo</span></span>'
      + '</button>';
    const firstPage = root.querySelector('.home__page');
    if (firstPage) firstPage.insertBefore(widgets, pageEls[0]);
    const aiW = widgets.querySelector('[data-widget=ai]');
    if (aiW) { aiW.addEventListener('click', () => openApp('ai')); }
    order.forEach((id, i) => {
      const pi = Math.floor(i / PER_PAGE);
      const el = iconEl(id);
      if (el && pageEls[pi]) pageEls[pi].appendChild(el);
    });

    const dockEl = root.querySelector('.dock');
    DOCK.forEach(id => { const el = iconEl(id); if (el) { el.classList.add('is-dock'); dockEl.appendChild(el); } });

    const dotsEl = root.querySelector('.pager');
    if (dotsEl) dotsEl.innerHTML = pages.map((_, i) => '<i class="' + (i === 0 ? 'on' : '') + '"></i>').join('');
    const trackEl = root.querySelector('.track');
    if (trackEl && pages.length > 1) {
      trackEl.addEventListener('scroll', () => {
        const i = Math.round(trackEl.scrollLeft / Math.max(1, trackEl.clientWidth));
        [...dotsEl.children].forEach((d, n) => d.classList.toggle('on', n === i));
      }, { passive: true });
    }

    homebar = document.createElement('div');
    homebar.className = 'homebar';
    homebar.setAttribute('role', 'button');
    homebar.setAttribute('aria-label', 'الرئيسية');
    homebar.addEventListener('click', goHome);
    homebar.addEventListener('pointerup', goHome);
    root.querySelector('.screen').appendChild(homebar);

    /* v7 lock screen: swipe up (or tap) to reach the home screen */
    const lock = document.createElement('div');
    lock.className = 'lock';
    lock.id = 'v7Lock';
    lock.innerHTML = '<div class="lock__top"><div class="lock__date" id="v7LockDate"></div>'
      + '<div class="lock__time" id="v7LockTime"></div></div>'
      + '<div class="lock__hint">اسحب لفوق للفتح</div>';
    root.querySelector('.screen').appendChild(lock);
    const paintLock = () => {
      const t = lock.querySelector('#v7LockTime'), dt = lock.querySelector('#v7LockDate');
      const now = new Date();
      if (t) t.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      if (dt) dt.textContent = now.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
    };
    paintLock();
    setInterval(paintLock, 20000);
    let sy = null;
    const unlockShell = () => { lock.classList.add('is-up'); setTimeout(() => { lock.style.display = 'none'; }, 420); };
    lock.addEventListener('pointerdown', e => { sy = e.clientY; });
    lock.addEventListener('pointerup', e => { if (sy == null || sy - e.clientY > 40) unlockShell(); sy = null; });
    lock.addEventListener('click', unlockShell);

    paintClock();
    battery();
    setInterval(paintClock, 20000);

    document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) goHome(); });
    window.NOVA_PHONE_OPEN = openApp;
    window.NOVA_PHONE_HOME = goHome;
  }

  if (isPhone()) build();
  else {
    /* build lazily the first time the viewport becomes a phone, then keep it */
    let tries = 0;
    const t = setInterval(() => {
      if (isPhone()) { clearInterval(t); build(); }
      if (++tries > 40) clearInterval(t);
    }, 250);
  }
})();
