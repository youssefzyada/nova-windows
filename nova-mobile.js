/* ============================================================
   NOVA v27.33 - phone shell behaviour
   On a phone viewport the desktop is replaced by a home screen with a dock;
   apps open full screen and a home bar takes you back. Desktop untouched.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_PHONE_SHELL) return;
  window.NOVA_PHONE_SHELL = true;

  /* A phone viewport is the trigger: 900px or narrower, which is the same breakpoint the
     rest of NOVA already treats as a phone. Desktop viewports are untouched. */
  const isPhone = () => window.innerWidth <= 900;

  const LABEL = {
    ai: 'NOVA AI', explorer: 'الملفات', files: 'الملفات', thispc: 'الكمبيوتر', notepad: 'المفكرة',
    calc: 'الحاسبة', settings: 'الإعدادات', browser: 'المتصفح', terminal: 'الطرفية', powershell: 'PowerShell',
    cmd: 'موجه الأوامر', photos: 'الصور', paint: 'الرسام', clock: 'الساعة', media: 'المشغل',
    store: 'المتجر', weather: 'الطقس', taskmgr: 'إدارة المهام', snake: 'الثعبان', mines: 'الألغام',
    sticky: 'الملاحظات', control: 'لوحة التحكم', about: 'حول'
  };
  const DOCK = ['ai', 'browser', 'files', 'settings'];
  const ICON = {
    ai: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    browser: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>',
    files: '<path d="M3 6h6l2 2h10v11H3z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    explorer: '<path d="M3 6h6l2 2h10v11H3z"/><path d="M3 10h18"/>',
    notepad: '<path d="M7 3h10v18H7z"/><path d="M9.5 8h5M9.5 12h5M9.5 16h3"/>',
    terminal: '<path d="M3 5h18v14H3z"/><path d="M7 10l2.5 2L7 14M12 14h4"/>',
    powershell: '<path d="M3 5h18v14H3z"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    photos: '<path d="M4 5h16v14H4z"/><path d="M4 15l4.5-4.5 4 4L16 11l4 4"/><circle cx="9" cy="9" r="1.4"/>',
    paint: '<path d="M4 20l4-1 10-10-3-3L5 16z"/><path d="M14 6l3 3"/>',
    calc: '<path d="M5 3h14v18H5z"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.5M8 16h2M12 16h2"/>',
    weather: '<circle cx="12" cy="9" r="3.5"/><path d="M12 2v2M12 14v2M4.5 9H2.5M21.5 9h-2"/><path d="M6 18h11a3 3 0 0 0 0-6"/>',
    taskmgr: '<path d="M4 4h16v16H4z"/><path d="M8 15V9M12 15v-4M16 15v-7"/>',
    store: '<path d="M4 8h16l-1.5 12H5.5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
  };
  const svg = k => '<svg viewBox="0 0 24 24">' + (ICON[k] || ICON.files) + '</svg>';

  let root = null, bar = null;

  const paintStatus = () => {
    if (!root) return;
    const t = root.querySelector('.np-time');
    if (t) t.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const battery = async () => {
    const el = root && root.querySelector('.np-batt b');
    if (!el || !navigator.getBattery) return;
    try { const b = await navigator.getBattery(); el.textContent = Math.round(b.level * 100) + '%'; } catch (e) {}
  };

  function appTile(id, inDock) {
    const app = (typeof Apps !== 'undefined' && Apps[id]) || null;
    if (!app) return null;
    const label = LABEL[id] || app.nameAr || app.name || id;
    const b = document.createElement('button');
    b.className = 'np-app';
    b.type = 'button';
    b.dataset.app = id;
    b.innerHTML = '<span class="np-ic">' + svg(id) + '</span>' + (inDock ? '' : '<span>' + label + '</span>');
    b.addEventListener('pointerup', () => openApp(id));
    b.addEventListener('click', () => openApp(id));
    return b;
  }

  function openApp(id) {
    if (typeof WM === 'undefined') return;
    root.classList.add('app-open');
    if (bar) bar.style.display = 'flex';
    try { WM.open(id); } catch (e) {}
  }

  function goHome() {
    if (typeof WM === 'undefined') return;
    WM.wins.slice().forEach(w => { try { WM.close(w); } catch (e) {} });
    if (root) root.classList.remove('app-open');
    if (bar) bar.style.display = 'none';
    paintStatus();
  }

  function build() {
    if (typeof Apps === 'undefined' || typeof WM === 'undefined') { setTimeout(build, 250); return; }
    if (document.getElementById('novaPhone')) return;

    root = document.createElement('div');
    root.id = 'novaPhone';
    root.className = 'no-i18n';

    const order = ['ai'].concat(Object.keys(Apps).filter(k => k !== 'ai'));
    const perPage = 12;
    const pages = [];
    for (let i = 0; i < order.length; i += perPage) pages.push(order.slice(i, i + perPage));

    let pagesHtml = '';
    pages.forEach((list, pi) => {
      const hero = pi === 0
        ? '<button class="np-hero" type="button">' + svg('ai')
          + '<span class="np-htx"><b>NOVA AI</b><small>اتكلم أو اسأل أو ابعت صورة</small></span></button>'
        : '';
      pagesHtml += '<div class="np-page" data-page="' + pi + '">' + hero + '</div>';
    });

    root.innerHTML = ''
      + '<div class="np-status"><span class="np-time"></span>'
      + '<span class="np-right"><span class="np-batt"><b>100%</b></span>'
      + '<svg viewBox="0 0 24 24"><path d="M2 8.5a15 15 0 0 1 20 0"/><path d="M5.5 12a10 10 0 0 1 13 0"/><path d="M9 15.5a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r=".7" fill="currentColor"/></svg></span></div>'
      + '<div class="np-pages">' + pagesHtml + '</div>'
      + '<div class="np-dots">' + pages.map((_, i) => '<span class="np-dot' + (i === 0 ? ' on' : '') + '"></span>').join('') + '</div>'
      + '<div class="np-dock"></div>';

    document.body.appendChild(root);

    const pageEls = Array.from(root.querySelectorAll('.np-page'));
    order.forEach((id, i) => {
      const pi = Math.floor(i / perPage);
      const tile = appTile(id, false);
      if (tile && pageEls[pi]) pageEls[pi].appendChild(tile);
    });
    const dock = root.querySelector('.np-dock');
    DOCK.forEach(id => { const t = appTile(id, true); if (t) dock.appendChild(t); });

    const hero = root.querySelector('.np-hero');
    if (hero) {
      hero.addEventListener('pointerup', () => openApp('ai'));
      hero.addEventListener('click', () => openApp('ai'));
    }

    const pager = root.querySelector('.np-pages');
    pager.addEventListener('scroll', () => {
      const idx = Math.round(pager.scrollLeft / pager.clientWidth);
      root.querySelectorAll('.np-dot').forEach((d, i) => d.classList.toggle('on', i === idx));
    }, { passive: true });

    bar = document.createElement('div');
    bar.className = 'np-homebar';
    bar.innerHTML = '<button type="button" aria-label="الرئيسية"></button>';
    bar.querySelector('button').addEventListener('click', goHome);
    bar.querySelector('button').addEventListener('pointerup', goHome);
    document.body.appendChild(bar);

    let ty = 0;
    document.addEventListener('touchstart', e => { if (root.classList.contains('app-open')) ty = e.touches[0].clientY; }, { passive: true });
    document.addEventListener('touchend', e => {
      if (!root.classList.contains('app-open')) return;
      const t = e.changedTouches && e.changedTouches[0];
      if (t && t.clientY - ty > 140) goHome();
    }, { passive: true });

    paintStatus();
    setInterval(paintStatus, 20000);
    battery();
    window.NOVA_PHONE_GO_HOME = goHome;
    window.NOVA_PHONE_OPEN = openApp;
  }

  const sync = () => {
    if (!isPhone()) {
      if (root) { root.classList.add('hidden'); root.classList.remove('app-open'); }
      if (bar) bar.style.display = 'none';
      return;
    }
    if (!root) { build(); return; }
    root.classList.remove('hidden');
  };

  if (document.readyState === 'complete') sync();
  else window.addEventListener('load', () => setTimeout(sync, 300));
  window.addEventListener('resize', () => setTimeout(sync, 200));
  window.addEventListener('orientationchange', () => setTimeout(sync, 400));
})();
