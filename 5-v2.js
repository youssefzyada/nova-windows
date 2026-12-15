/* ============================================================
   NOVA — v2 layer
   Adds: window polish (8-way resize, snap layouts, title-bar
   menu, geometry memory), taskbar upgrades (right-click menus,
   hover previews, battery), calendar flyout, widgets panel,
   Settings > System update, keyboard shortcuts.
   Runs on top of app.js / apps.js / apps2.js — nothing in v1 is
   replaced or removed.
   ============================================================ */
(function () {
  const N2 = () => innerWidth < 720;
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => Array.from(r.querySelectorAll(s));
  const isTouch = () => matchMedia('(pointer:coarse)').matches;

  /* ================= 1. window polish ================= */
  const open0 = WM.open.bind(WM);
  WM.open = function (appId, opts) {
    const w = open0(appId, opts || {});
    if (w) polish(w);
    return w;
  };

  const close0 = WM.close.bind(WM);
  WM.close = function (w) {
    if (!w || !w.el || w._closing) { try { close0(w); } catch (e) { } return; }
    w._closing = true;
    saveGeom(w);
    w.el.classList.add('w2-out');
    setTimeout(() => close0(w), 120);
  };

  const min0 = WM.minimize.bind(WM);
  WM.minimize = function (w) {
    if (!w || !w.el) return min0(w);
    w.el.classList.add('w2-min');
    setTimeout(() => { min0(w); w.el.classList.remove('w2-min'); }, 130);
  };

  function saveGeom(w) {
    if (N2() || w.max) return;
    State.winRects = State.winRects || {};
    State.winRects[w.appId] = { x: w.rect.x, y: w.rect.y, w: w.rect.w, h: w.rect.h };
    saveState();
  }

  function polish(w) {
    const el = w.el;
    // remember geometry from a previous session
    const g = (State.winRects || {})[w.appId];
    if (g && !N2() && g.w > 240 && g.h > 160) {
      w.max = false; el.classList.remove('max');
      w.rect = { x: Math.max(0, Math.min(g.x, WM.area().w - 160)), y: Math.max(0, Math.min(g.y, WM.area().h - 80)), w: g.w, h: g.h };
      WM.applyRect(w);
    }
    el.classList.add('w2-in');
    setTimeout(() => el.classList.remove('w2-in'), 240);

    const bar = q('.win-bar', el);

    // double-click the title bar to maximise / restore
    bar.addEventListener('dblclick', e => {
      if (e.target.closest('.win-ctrls')) return;
      if (N2()) return;
      WM.toggleMax(w);
    });

    // right-click the title bar for the window menu
    bar.addEventListener('contextmenu', e => {
      e.preventDefault(); e.stopPropagation();
      showCtx(e.clientX, e.clientY, [
        { label: 'Restore', action: () => { if (w.max) WM.toggleMax(w); WM.restore(w); WM.focus(w); } },
        { label: 'Minimize', action: () => WM.minimize(w) },
        { label: w.max ? 'Restore down' : 'Maximize', action: () => WM.toggleMax(w) },
        { sep: true },
        { label: 'Snap left', action: () => applySnap(w, { x: 0, y: 0, w: .5, h: 1 }) },
        { label: 'Snap right', action: () => applySnap(w, { x: .5, y: 0, w: .5, h: 1 }) },
        { sep: true },
        { label: 'Close', key: 'Alt+F4', action: () => WM.close(w) }
      ]);
    });

    // hover the maximize button for snap layouts
    const maxBtn = q('[data-act=max]', el);
    if (maxBtn && !N2()) {
      maxBtn.addEventListener('pointerenter', () => showSnapLayouts(w, maxBtn));
      maxBtn.addEventListener('pointerleave', () => hideSnapSoon());
    }

    if (!N2()) addResizers(w);
    el.addEventListener('pointerup', () => saveGeom(w));
    clampWin(w);
  }

  /* ---------- keep every window inside the desktop ---------- */
  function clampWin(w) {
    if (!w || !w.rect || !w.el) return;
    const a = WM.area();
    if (!a || !a.w || !a.h) return;
    if (w.max) { w.rect = { x: 0, y: 0, w: a.w, h: a.h }; }
    else {
      w.rect.w = Math.min(w.rect.w, a.w - 8);
      w.rect.h = Math.min(w.rect.h, a.h - 8);
      w.rect.x = Math.max(0, Math.min(w.rect.x, a.w - w.rect.w));
      w.rect.y = Math.max(0, Math.min(w.rect.y, a.h - w.rect.h));
    }
    if (WM.applyRect) WM.applyRect(w);
  }

  /* ---------- 8-way resize ---------- */
  const DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
  function addResizers(w) {
    DIRS.forEach(d => {
      const h = document.createElement('div');
      h.className = 'w2-rz rz-' + d;
      h.setAttribute('aria-hidden', 'true');
      w.el.appendChild(h);
      h.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        if (w.max) { w.max = false; w.el.classList.remove('max'); }
        const o = Object.assign({}, w.rect), sx = e.clientX, sy = e.clientY;
        w.el.setPointerCapture(e.pointerId);
        const move = ev => {
          const dx = ev.clientX - sx, dy = ev.clientY - sy;
          let x = o.x, y = o.y, ww = o.w, hh = o.h;
          if (d.includes('e')) ww = Math.max(300, o.w + dx);
          if (d.includes('s')) hh = Math.max(200, o.h + dy);
          if (d.includes('w')) { ww = Math.max(300, o.w - dx); x = o.x + (o.w - ww); }
          if (d.includes('n')) { hh = Math.max(200, o.h - dy); y = o.y + (o.h - hh); }
          w.rect = { x, y, w: ww, h: hh };
          WM.applyRect(w);
        };
        const up = () => {
          w.el.removeEventListener('pointermove', move);
          w.el.removeEventListener('pointerup', up);
          w.el.removeEventListener('pointercancel', up);
          saveGeom(w);
        };
        w.el.addEventListener('pointermove', move);
        w.el.addEventListener('pointerup', up);
        w.el.addEventListener('pointercancel', up);
      });
    });
  }

  /* ---------- snapping ---------- */
  function applySnap(w, rel) {
    const a = WM.area();
    if (N2()) return;
    if (!w.savedRect || !w.max) w.savedRect = Object.assign({}, w.rect);
    w.max = rel.w === 1 && rel.h === 1;
    w.el.classList.toggle('max', w.max);
    w.rect = {
      x: Math.round(rel.x * a.w), y: Math.round(rel.y * a.h),
      w: Math.round(rel.w * a.w), h: Math.round(rel.h * a.h)
    };
    WM.applyRect(w);
    WM.focus(w);
    saveGeom(w);
  }

  /* ---------- snap layouts flyout ---------- */
  const LAYOUTS = {
    halves: [{ x: 0, y: 0, w: .5, h: 1 }, { x: .5, y: 0, w: .5, h: 1 }],
    quarters: [{ x: 0, y: 0, w: .5, h: .5 }, { x: .5, y: 0, w: .5, h: .5 }, { x: 0, y: .5, w: .5, h: .5 }, { x: .5, y: .5, w: .5, h: .5 }],
    thirds: [{ x: 0, y: 0, w: 1 / 3, h: 1 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }]
  };
  let snapEl = null, snapTimer = null, snapWin = null;

  function snapPanel() {
    if (snapEl) return snapEl;
    snapEl = document.createElement('div');
    snapEl.className = 'snap-layouts';
    snapEl.innerHTML = `<div class="sl-title">Snap layouts</div><div class="sl-row">` +
      Object.keys(LAYOUTS).map(k => `<div class="sl-thumb" data-l="${k}">` +
        LAYOUTS[k].map((z, i) => `<button class="sl-zone" data-z="${k}:${i}" aria-label="Snap zone ${i + 1}" style="left:${z.x * 100}%;top:${z.y * 100}%;width:${z.w * 100}%;height:${z.h * 100}%"></button>`).join('') +
        `</div>`).join('') + `</div><div class="sl-hint">Pick a zone to snap this window</div>`;
    document.getElementById('screen').appendChild(snapEl);
    snapEl.addEventListener('pointerenter', () => clearTimeout(snapTimer));
    snapEl.addEventListener('pointerleave', () => hideSnapSoon());
    snapEl.addEventListener('click', e => {
      const z = e.target.closest('.sl-zone'); if (!z || !snapWin) return;
      const [k, i] = z.dataset.z.split(':');
      const rel = LAYOUTS[k][+i];
      const w = snapWin;
      hideSnap();
      applySnap(w, rel);
    });
    return snapEl;
  }
  function showSnapLayouts(w, anchor) {
    clearTimeout(snapTimer);
    snapWin = w;
    const p = snapPanel();
    p.classList.add('open');
    const r = anchor.getBoundingClientRect();
    const pr = p.getBoundingClientRect();
    p.style.left = Math.round(Math.min(innerWidth - pr.width - 8, Math.max(8, r.left + r.width / 2 - pr.width / 2))) + 'px';
    p.style.top = Math.round(Math.min(innerHeight - pr.height - 8, r.bottom + 8)) + 'px';
  }
  function hideSnapSoon() { clearTimeout(snapTimer); snapTimer = setTimeout(hideSnap, 320); }
  function hideSnap() { if (snapEl) snapEl.classList.remove('open'); snapWin = null; }

  /* ================= 2. taskbar upgrades ================= */
  let pvEl = null;
  function previewEl() {
    if (pvEl) return pvEl;
    pvEl = document.createElement('div');
    pvEl.className = 'tb-preview';
    document.getElementById('screen').appendChild(pvEl);
    pvEl.addEventListener('pointerenter', () => clearTimeout(pvEl._t));
    pvEl.addEventListener('pointerleave', () => hidePreview());
    return pvEl;
  }
  function hidePreview() { if (pvEl) pvEl.classList.remove('open'); }

  function wireTaskbar() {
    const apps = document.getElementById('tbApps');
    if (!apps || apps._wired) return;
    apps._wired = true;

    // right-click an app for its jump list
    apps.addEventListener('contextmenu', e => {
      const b = e.target.closest('.tb-app'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const id = b.dataset.app, app = Apps[id] || {};
      const ws = WM.wins.filter(w => w.appId === id);
      const pinned = State.pinned.includes(id);
      showCtx(e.clientX, e.clientY, [
        { label: app.name || id, action: () => { if (ws.length) { WM.restore(ws[ws.length - 1]); WM.focus(ws[ws.length - 1]); } else WM.open(id); } },
        { sep: true },
        { label: ws.length ? `Close ${ws.length > 1 ? 'all windows' : 'window'}` : 'Close', action: () => ws.forEach(w => WM.close(w)) },
        { label: pinned ? 'Unpin from taskbar' : 'Pin to taskbar', action: () => { if (pinned) State.pinned = State.pinned.filter(x => x !== id); else State.pinned.push(id); saveState(); renderTaskbar(); } }
      ]);
    });

    // hover preview with open window titles (desktop pointers only)
    apps.addEventListener('pointerenter', e => {
      if (isTouch()) return;
      const b = e.target.closest('.tb-app'); if (!b) return;
      showPreview(b);
    }, true);
    apps.addEventListener('pointerleave', e => {
      if (isTouch()) return;
      if (e.target.closest && e.target.closest('.tb-app')) hidePreview();
    }, true);
  }

  function showPreview(btn) {
    const id = btn.dataset.app, app = Apps[id] || {};
    const ws = WM.wins.filter(w => w.appId === id);
    const p = previewEl();
    p.innerHTML = `<b>${esc(app.name || id)}</b>` +
      (ws.length ? ws.map(w => `<div class="pv-row">${icon(app.icon || 'folder')}<span>${esc(w.title)}</span></div>`).join('')
        : `<div class="pv-row">Not running — click to open</div>`);
    p.classList.add('open');
    const r = btn.getBoundingClientRect(), pr = p.getBoundingClientRect();
    p.style.left = Math.round(Math.min(innerWidth - pr.width - 8, Math.max(8, r.left + r.width / 2 - pr.width / 2))) + 'px';
    p.style.top = Math.round(r.top - pr.height - 8) + 'px';
  }

  /* ---------- battery in the tray ---------- */
  function batteryTray() {
    const right = q('.tb-right'); if (!right || q('#trayBat', right)) return;
    const el = document.createElement('div');
    el.id = 'trayBat'; el.className = 'tray-bat';
    el.innerHTML = '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="17" height="10" rx="2.4"/><path d="M21 10.5v3"/><rect id="batFill" x="4" y="9" width="10" height="6" rx="1.2" fill="currentColor" stroke="none"/></svg><span id="batTxt">--%</span>';
    const clock = q('#btnClock');
    right.insertBefore(el, clock);
    const paint = b => {
      const pct = Math.round(b.level * 100);
      q('#batTxt', el).textContent = pct + '%' + (b.charging ? '+' : '');
      const fill = q('#batFill', el);
      fill.setAttribute('width', String(Math.max(1, Math.round(13 * b.level))));
      el.classList.toggle('low', pct <= 20 && !b.charging);
      el.title = 'Battery ' + pct + '%' + (b.charging ? ' (charging)' : '');
    };
    if (navigator.getBattery) {
      navigator.getBattery().then(b => {
        paint(b);
        ['levelchange', 'chargingchange'].forEach(ev => b.addEventListener(ev, () => paint(b)));
      }).catch(() => { el.style.display = 'none'; });
    } else { el.style.display = 'none'; }
  }

  /* ================= 3. calendar flyout ================= */
  let calMonth = new Date();
  let calEl = null;

  function calPanel() {
    if (calEl) return calEl;
    calEl = document.createElement('div');
    calEl.className = 'cal-panel';
    calEl.id = 'calPanel';
    document.getElementById('screen').appendChild(calEl);
    return calEl;
  }

  function renderCal() {
    const p = calPanel();
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    const first = new Date(y, m, 1);
    const startDow = first.getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const today = new Date();
    const sameMonth = today.getFullYear() === y && today.getMonth() === m;
    const monthName = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    let cells = '';
    for (let i = startDow - 1; i >= 0; i--) cells += `<div class="cal-day dim">${prevDays - i}</div>`;
    for (let d = 1; d <= days; d++) cells += `<div class="cal-day ${sameMonth && d === today.getDate() ? 'today' : ''}" data-d="${d}">${d}</div>`;
    const tail = (7 - ((startDow + days) % 7)) % 7;
    for (let d = 1; d <= tail; d++) cells += `<div class="cal-day dim">${d}</div>`;

    const notifs = (typeof NOTIFS !== 'undefined' ? NOTIFS : []).slice(0, 4);
    p.innerHTML = `<div class="cal-head"><b>${esc(monthName)}</b>
        <div class="cal-nav"><button data-mv="-1" aria-label="Previous month">‹</button><button data-mv="1" aria-label="Next month">›</button></div></div>
      <div class="cal-grid">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<div class="cal-dow">${d}</div>`).join('')}${cells}</div>
      <div class="cal-foot"><div class="cf-t">Today · ${esc(tzLongDate(new Date()))} · ${esc(tzTime(new Date()))} Cairo</div>
        ${notifs.length ? notifs.map(n => `<div class="cf-item">${icon(n.icon || 'settings')}<span>${esc(n.title)} — ${esc(n.body)}</span></div>`).join('') : '<div class="cf-item" style="color:var(--text-dim)">No notifications today</div>'}
      </div>`;
    qa('[data-mv]', p).forEach(b => b.onclick = () => { calMonth = new Date(y, m + (+b.dataset.mv), 1); renderCal(); });
    qa('.cal-day[data-d]', p).forEach(d => d.onclick = () => {
      const sel = new Date(y, m, +d.dataset.d);
      notify('Calendar', sel.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), 'clock', true);
      closeCal();
    });
  }

  function toggleCal() {
    const p = calPanel();
    const open = !p.classList.contains('open');
    closeStart();
    q('#actionCenter').classList.remove('open');
    p.classList.toggle('open', open);
    if (open) renderCal();
  }
  function closeCal() { if (calEl) calEl.classList.remove('open'); }

  /* ================= 4. widgets panel ================= */
  let wdEl = null;
  function widgetsPanel() {
    if (wdEl) return wdEl;
    wdEl = document.createElement('div');
    wdEl.className = 'widgets';
    wdEl.id = 'widgets';
    document.getElementById('screen').appendChild(wdEl);
    return wdEl;
  }

  function renderWidgets() {
    const p = widgetsPanel();
    const now = new Date();
    p.innerHTML = `
      <div class="wdg" id="wdgWeather">
        <h4>Weather · Cairo</h4>
        <div class="big" id="wdgTemp">--°</div>
        <div class="sub" id="wdgDesc">loading live data…</div>
        <div class="fc" id="wdgFc"></div>
      </div>
      <div class="wdg">
        <h4>Clock</h4>
        <div class="big" id="wdgTime">${esc(tzTime(now, true))}</div>
        <div class="sub">${esc(tzLongDate(now))} · Africa/Cairo</div>
      </div>
      <div class="wdg">
        <h4>Quick note</h4>
        <textarea id="wdgNote" placeholder="Type a note — it saves to Documents"></textarea>
        <div class="sub" id="wdgNoteState">Saved to /Documents/quick notes.txt</div>
      </div>
      <div class="wdg">
        <h4>Storage</h4>
        <div class="bar"><i id="wdgStoreBar" style="width:0%"></i></div>
        <div class="meter"><span id="wdgStoreTxt">measuring…</span><span id="wdgFiles">— files</span></div>
      </div>
      <div class="wdg">
        <h4>System</h4>
        <div class="row"><span>Open windows</span><b id="wdgWins">0</b></div>
        <div class="row"><span>Logical cores</span><b>${navigator.hardwareConcurrency || '—'}</b></div>
        <div class="row"><span>Network</span><b>${navigator.onLine ? 'Online' : 'Offline'}</b></div>
        <div class="row"><span>Screen</span><b>${innerWidth} × ${innerHeight}</b></div>
      </div>`;

    // note
    const note = q('#wdgNote', p);
    const saved = FS.get('/Documents/quick notes.txt');
    note.value = saved ? saved.content : '';
    let nt = null;
    note.addEventListener('input', () => {
      clearTimeout(nt);
      q('#wdgNoteState', p).textContent = 'Saving…';
      nt = setTimeout(() => {
        FS.writeFile('/Documents/quick notes.txt', note.value);
        q('#wdgNoteState', p).textContent = 'Saved to /Documents/quick notes.txt';
      }, 500);
    });

    // storage + file count
    let files = 0;
    FS.walk(n => { if (n.type === 'file') files++; });
    q('#wdgFiles', p).textContent = files + ' files';
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(e => {
        const usedKB = e.usage / 1024, quotaMB = e.quota / 1048576;
        const pct = Math.max(1, Math.min(100, (e.usage / e.quota) * 100));
        const bar = q('#wdgStoreBar', p); if (bar) bar.style.width = pct.toFixed(2) + '%';
        const txt = q('#wdgStoreTxt', p); if (txt) txt.textContent = usedKB.toFixed(0) + ' KB of ' + quotaMB.toFixed(0) + ' MB';
      }).catch(() => { });
    }
    q('#wdgWins', p).textContent = WM.wins.length;

    // live weather
    const codes = { 0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Freezing fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Rain showers', 81: 'Showers', 82: 'Violent showers', 95: 'Thunderstorm', 96: 'Thunderstorm + hail', 99: 'Severe storm' };
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Africa%2FCairo&forecast_days=4';
    fetch(url).then(r => r.json()).then(j => {
      const t = q('#wdgTemp', p), d = q('#wdgDesc', p), fc = q('#wdgFc', p);
      if (!t || !j.current) return;
      t.textContent = Math.round(j.current.temperature_2m) + '°';
      d.textContent = (codes[j.current.weather_code] || 'Cairo') + ' · wind ' + Math.round(j.current.wind_speed_10m) + ' km/h · humidity ' + j.current.relative_humidity_2m + '%';
      if (j.daily && fc) {
        fc.innerHTML = j.daily.time.slice(1, 4).map((iso, i) => {
          const day = new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
          return `<div>${day}<b>${Math.round(j.daily.temperature_2m_max[i + 1])}° / ${Math.round(j.daily.temperature_2m_min[i + 1])}°</b></div>`;
        }).join('');
      }
    }).catch(() => { const d = q('#wdgDesc', p); if (d) d.textContent = 'Live weather unavailable offline'; });
  }

  function toggleWidgets() {
    const p = widgetsPanel();
    const open = !p.classList.contains('open');
    closeStart(); closeCal();
    q('#actionCenter').classList.remove('open');
    p.classList.toggle('open', open);
    q('#btnWidgets').classList.toggle('on', open);
    if (open) renderWidgets();
  }

  function widgetsButton() {
    const left = q('.tb-left'); if (!left || q('#btnWidgets')) return;
    const b = document.createElement('button');
    b.className = 'tb-btn'; b.id = 'btnWidgets'; b.setAttribute('aria-label', 'Widgets');
    b.innerHTML = '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="3" width="8" height="8" rx="1.6"/><rect x="13" y="3" width="8" height="5" rx="1.6"/><rect x="13" y="10" width="8" height="11" rx="1.6"/><rect x="3" y="13" width="8" height="8" rx="1.6"/></svg>';
    b.onclick = e => { e.stopPropagation(); toggleWidgets(); };
    left.insertBefore(b, left.firstChild);
  }

  /* ================= 5. Settings > System update ================= */
  const VER = '2.0';
  window.NOVA_VER = VER;
  function patchSettings() {
    if (!Apps.settings || Apps.settings._v2) return;
    const mount0 = Apps.settings.mount.bind(Apps.settings);
    Apps.settings.mount = function (body, win, opts) {
      mount0(body, win, opts);
      const nav = q('.set-nav', body), main = q('.set-main', body);
      if (!nav || !main) return;
      const btn = document.createElement('button');
      btn.dataset.p = 'update';
      btn.innerHTML = `<svg viewBox="0 0 24 24" class="ic"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 4v4.5H16"/></svg><span class="lbl">System update</span>`;
      nav.appendChild(btn);
      btn.onclick = () => {
        qa('.set-nav button', body).forEach(b => b.classList.toggle('on', b === btn));
        renderUpdate(main);
      };
      // v1 re-binds every nav button on each render, so the Update page is
      // driven from a capture-phase listener rather than the button's onclick
      nav.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || b.dataset.p !== 'update') return;
        qa('.set-nav button', body).forEach(x => x.classList.toggle('on', x === b));
        renderUpdate(main);
      }, true);
    };
    Apps.settings._v2 = true;
  }

  function renderUpdate(main) {
    main.innerHTML = `<h2 class="set-h">System update</h2><div class="set-sub">Keep the desktop up to date</div>
      <div class="upd-hero"><div class="upd-ic"><svg viewBox="0 0 24 24"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 4v4.5H16"/></svg></div>
        <div><b id="updTitle">You're up to date</b><p id="updSub">NOVA Desktop ${VER} · build 22631.20 · checked just now</p></div></div>
      <div class="set-row"><div class="grow"><b>Check for updates</b><p id="updStatus">Last checked: ${esc(tzTime(new Date()))}</p></div>
        <button class="btn" id="updBtn">Check</button></div>
      <div class="upd-bar" id="updBarWrap" style="display:none"><i id="updBar"></i></div>
      <div class="upd-note" id="updNote"></div>
      <h3 class="sec">Update history</h3>
      <div class="set-row"><div class="grow"><b>NOVA Desktop 2.0</b><p>Window snapping layouts, calendar, widgets, 8-way resize</p></div><span style="font-size:11px;color:var(--text-dim)">Installed</span></div>
      <div class="set-row"><div class="grow"><b>NOVA Desktop 1.0</b><p>First release of the desktop</p></div><span style="font-size:11px;color:var(--text-dim)">Installed</span></div>`;

    const btn = q('#updBtn', main), bar = q('#updBar', main), wrap = q('#updBarWrap', main);
    const note = q('#updNote', main), status = q('#updStatus', main), title = q('#updTitle', main), sub = q('#updSub', main);
    btn.onclick = () => {
      btn.disabled = true; btn.textContent = 'Checking…';
      title.textContent = 'Checking for updates';
      sub.textContent = 'Talking to the update service';
      wrap.style.display = 'block'; bar.style.width = '0%'; note.textContent = 'Preparing…';
      let pct = 0;
      const steps = ['Preparing…', 'Downloading update information…', 'Verifying packages…', 'Finishing up…'];
      const t = setInterval(() => {
        pct = Math.min(100, pct + 4 + Math.random() * 9);
        bar.style.width = pct.toFixed(0) + '%';
        note.textContent = steps[Math.min(steps.length - 1, Math.floor(pct / 26))];
        if (pct >= 100) {
          clearInterval(t);
          setTimeout(() => {
            wrap.style.display = 'none';
            title.textContent = "You're up to date";
            sub.textContent = 'NOVA Desktop ' + VER + ' · build 22631.20 · checked just now';
            status.textContent = 'Last checked: ' + tzTime(new Date());
            note.textContent = '';
            btn.disabled = false; btn.textContent = 'Check';
            notify('System update', 'Your device is up to date', 'settings', true);
          }, 420);
        }
      }, 160);
    };
  }

  /* ================= 6. keyboard shortcuts ================= */
  function shortcuts() {
    document.addEventListener('keydown', e => {
      const k = e.key;
      const meta = e.metaKey || (e.ctrlKey && !e.altKey);
      const typing = /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '') || (document.activeElement || {}).isContentEditable;
      if (e.ctrlKey && e.shiftKey && k === 'Escape') { e.preventDefault(); WM.open('taskmgr'); return; }
      if (e.altKey && k === 'F4') { e.preventDefault(); if (WM.active) WM.close(WM.active); return; }
      if (typing) return;
      if (meta && k.toLowerCase() === 'd') { e.preventDefault(); WM.minimizeAll(); return; }
      if (meta && k.toLowerCase() === 'e') { e.preventDefault(); WM.open('explorer'); return; }
      if (meta && k.toLowerCase() === 'i') { e.preventDefault(); WM.open('settings'); return; }
      if (meta && k.toLowerCase() === 'l') { e.preventDefault(); lockNow(); return; }
      if (meta && k.toLowerCase() === 'w' && WM.active) { e.preventDefault(); WM.close(WM.active); return; }
      if (meta && (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp') && WM.active) {
        e.preventDefault();
        if (k === 'ArrowLeft') applySnap(WM.active, { x: 0, y: 0, w: .5, h: 1 });
        if (k === 'ArrowRight') applySnap(WM.active, { x: .5, y: 0, w: .5, h: 1 });
        if (k === 'ArrowUp') WM.toggleMax(WM.active);
      }
    });
  }

  /* ================= 9. landscape-only gate ================= */
  function rotateGate() {
    if (q('#rotateGate')) return;
    const g = document.createElement('div');
    g.id = 'rotateGate';
    g.setAttribute('role', 'status');
    g.innerHTML = `<div class="rg-ic"><svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.5 18.5h3"/></svg></div>
      <b>Rotate your phone</b>
      <p>This desktop is made for landscape. Turn the phone sideways and everything is laid out to fit.</p>
      <div class="rg-tip">If it does not turn, switch off portrait lock in Control Centre.</div>`;
    document.body.appendChild(g);
  }

  /* ================= 7. wire it up ================= */
  function init() {
    rotateGate();
    patchSettings();
    widgetsButton();
    batteryTray();
    wireTaskbar();
    shortcuts();

    // clock opens the calendar flyout (replaces the v1 action-centre binding)
    const clock = q('#btnClock');
    if (clock) clock.onclick = e => { e.stopPropagation(); toggleCal(); };

    // keep widgets live while open
    setInterval(() => {
      if (!wdEl || !wdEl.classList.contains('open')) return;
      const t = q('#wdgTime'); if (t) t.textContent = tzTime(new Date(), true);
      const w = q('#wdgWins'); if (w) w.textContent = WM.wins.length;
    }, 1000);

    // close flyouts on outside click
    document.addEventListener('pointerdown', e => {
      const t = e.target;
      if (!t.closest('#calPanel') && !t.closest('#btnClock')) closeCal();
      if (!t.closest('#widgets') && !t.closest('#btnWidgets')) {
        if (wdEl) wdEl.classList.remove('open');
        const b = q('#btnWidgets'); if (b) b.classList.remove('on');
      }
      if (!t.closest('.snap-layouts') && !t.closest('.win-ctrls')) hideSnap();
      if (!t.closest('.tb-app')) hidePreview();
    });

    // keep every window inside the desktop when the screen changes shape
    let rzT = null;
    window.addEventListener('resize', () => {
      clearTimeout(rzT);
      rzT = setTimeout(() => WM.wins.forEach(clampWin), 150);
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(() => WM.wins.forEach(clampWin), 260);
    });

    // deep links for testing / sharing: ?panel=widgets|cal|snap
    const qs = new URLSearchParams(location.search);
    const panel = qs.get('panel2');
    if (panel) setTimeout(() => {
      if (panel === 'widgets') toggleWidgets();
      if (panel === 'cal') toggleCal();
      if (panel === 'snap' && WM.active) {
        const mb = q('[data-act=max]', WM.active.el);
        if (mb) showSnapLayouts(WM.active, mb);
      }
    }, 600);
  }

  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);

  // expose a tiny bit of state for verification / debugging
  window.NOVA_V2 = { version: VER, applySnap, renderWidgets, renderCal, toggleWidgets, toggleCal };
})();
