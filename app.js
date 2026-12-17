/* ============================================================
   Core: state, virtual file system, window manager, shell UI
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const TZ = 'Africa/Cairo';
const NARROW = () => innerWidth < 720;

/* ---------- time ---------- */
function tzTime(d = new Date(), sec = false) {
  return new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true, ...(sec ? { second: '2-digit' } : {}) }).format(d);
}
function tzDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}
function tzLongDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(d);
}

/* ---------- icons ---------- */
const ICONS = {
  explorer: { bg: 'linear-gradient(150deg,#ffd34d,#e8a300)', svg: '<path d="M3 8a2 2 0 0 1 2-2h4l1.6 2H19a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 11h18"/>' },
  notepad: { bg: 'linear-gradient(150deg,#8ec5ff,#3b82f6)', svg: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>' },
  calc: { bg: 'linear-gradient(150deg,#a5b4fc,#4f46e5)', svg: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/>' },
  settings: { bg: 'linear-gradient(150deg,#9ca3af,#4b5563)', svg: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>' },
  browser: { bg: 'linear-gradient(150deg,#4fd1c5,#0ea5e9)', svg: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>' },
  terminal: { bg: 'linear-gradient(150deg,#374151,#111827)', svg: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>' },
  paint: { bg: 'linear-gradient(150deg,#fda4af,#e11d48)', svg: '<path d="M4 20s2-1 3-3 2-3 4-3 3 1 5-1 3-5 3-5-3 1-6 1-5-1-7 1-2 5-2 7z"/><circle cx="8" cy="9" r="1"/>' },
  photos: { bg: 'linear-gradient(150deg,#fbbf24,#f97316)', svg: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M4 17l5-5 4 4 3-3 4 4"/>' },
  clock: { bg: 'linear-gradient(150deg,#93c5fd,#1d4ed8)', svg: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  media: { bg: 'linear-gradient(150deg,#c084fc,#7c3aed)', svg: '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>' },
  store: { bg: 'linear-gradient(150deg,#60a5fa,#2563eb)', svg: '<path d="M4 8h16l-1 12H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>' },
  taskmgr: { bg: 'linear-gradient(150deg,#34d399,#059669)', svg: '<path d="M4 18V9M9 18V5M14 18v-6M19 18v-9"/>' },
  weather: { bg: 'linear-gradient(150deg,#7dd3fc,#0284c7)', svg: '<circle cx="9" cy="10" r="3"/><path d="M9 3v2M3 10h2M4.5 5.5l1.5 1.5M4.5 14.5l1.5-1.5"/><path d="M7 18h9a3 3 0 0 0 0-6 4 4 0 0 0-7.6-1"/>' },
  snake: { bg: 'linear-gradient(150deg,#86efac,#15803d)', svg: '<path d="M4 8h6a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h7"/><circle cx="17" cy="8" r="2"/>' },
  mines: { bg: 'linear-gradient(150deg,#94a3b8,#334155)', svg: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>' },
  notes: { bg: 'linear-gradient(150deg,#fde68a,#f59e0b)', svg: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>' },
  thispc: { bg: 'linear-gradient(150deg,#cbd5e1,#64748b)', svg: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>' },
  folder: { bg: 'linear-gradient(150deg,#ffd34d,#e8a300)', svg: '<path d="M3 8a2 2 0 0 1 2-2h4l1.6 2H19a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' },
  txt: { bg: 'linear-gradient(150deg,#e5e7eb,#9ca3af)', svg: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>' },
  img: { bg: 'linear-gradient(150deg,#fbbf24,#f97316)', svg: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M4 17l5-5 4 4 3-3 4 4"/>' },
  messages: { bg: 'linear-gradient(150deg,#5ee27a,#0e9b3c)', svg: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-4 4v-4H6a2 2 0 0 1-2-2z"/>' },
  power: { bg: 'linear-gradient(150deg,#6b7280,#111827)', svg: '<path d="M12 3v8"/><path d="M6.2 6.2a8 8 0 1 0 11.6 0"/>' }
};
function icon(name, cls = '') {
  const i = ICONS[name] || ICONS.folder;
  return `<span class="gi ${cls}" style="background:${i.bg}"><svg viewBox="0 0 24 24">${i.svg}</svg></span>`;
}

/* ---------- persisted state ---------- */
const DEF_STATE = {
  theme: 'dark', wallpaper: 'bloom', accent: '#3b82f6', taskbarAlign: 'center',
  installed: [], recent: [], pinned: ['explorer', 'browser', 'notepad', 'terminal', 'calc', 'settings', 'photos', 'store'],
  desktop: ['thispc', 'browser', 'notepad', 'terminal', 'paint', 'photos', 'settings', 'store']
};
let State = Object.assign({}, DEF_STATE);
try { State = Object.assign(State, JSON.parse(localStorage.getItem('nova.win.state') || '{}')); } catch (e) { }
function saveState() { try { localStorage.setItem('nova.win.state', JSON.stringify(State)); } catch (e) { } }

/* ---------- virtual file system ---------- */
const FS = {
  root: null,
  load() {
    try {
      const raw = localStorage.getItem('nova.win.fs');
      if (raw) { this.root = JSON.parse(raw); return; }
    } catch (e) { }
    this.root = {
      name: 'This PC', type: 'folder', children: [
        { name: 'Desktop', type: 'folder', children: [{ name: 'Welcome.txt', type: 'file', kind: 'txt', content: 'Welcome to NOVA.\r\n\r\nThis desktop is a real, working environment: windows move, files save, and the terminal can create files you can open in Notepad.\r\n\r\nTry:\r\n  - Right-click (or long-press) the desktop\r\n  - Open Terminal and type: help\r\n  - Save a file in Notepad and find it in File Explorer\r\n' }] },
        { name: 'Documents', type: 'folder', children: [{ name: 'notes.txt', type: 'file', kind: 'txt', content: 'Notes\r\n\r\n- Weather uses live data\r\n- Settings changes the wallpaper and theme\r\n' }] },
        { name: 'Downloads', type: 'folder', children: [] },
        { name: 'Pictures', type: 'folder', children: [] }
      ]
    };
    this.save();
  },
  save() { try { localStorage.setItem('nova.win.fs', JSON.stringify(this.root)); } catch (e) { } },
  norm(p) { return ('/' + String(p).split('/').filter(Boolean).join('/')); },
  get(path) {
    const parts = String(path).split('/').filter(Boolean);
    let node = this.root;
    for (const part of parts) {
      if (!node || node.type !== 'folder') return null;
      node = (node.children || []).find(c => c.name === part);
    }
    return node || null;
  },
  dir(path) {
    const n = path === '/' ? this.root : this.get(path);
    return n && n.type === 'folder' ? n : null;
  },
  parentPath(path) { const p = String(path).split('/').filter(Boolean); p.pop(); return '/' + p.join('/'); },
  list(path) { const d = this.dir(path); return d ? (d.children || []).slice() : []; },
  unique(parent, name) {
    const d = this.dir(parent); if (!d) return name;
    let n = name, i = 1;
    const ext = name.includes('.') ? name.slice(name.lastIndexOf('.')) : '';
    const base = ext ? name.slice(0, name.lastIndexOf('.')) : name;
    while ((d.children || []).some(c => c.name === n)) { n = `${base} (${i++})${ext}`; }
    return n;
  },
  mkdir(path) {
    const parent = this.dir(this.parentPath(path)); if (!parent) return false;
    const name = path.split('/').filter(Boolean).pop();
    if ((parent.children || []).some(c => c.name === name)) return false;
    parent.children.push({ name, type: 'folder', children: [] }); this.save(); return true;
  },
  writeFile(path, content, kind = 'txt') {
    const existing = this.get(path);
    if (existing && existing.type === 'file') { existing.content = content; if (kind) existing.kind = kind; this.save(); return true; }
    const parent = this.dir(this.parentPath(path)); if (!parent) return false;
    const name = path.split('/').filter(Boolean).pop();
    parent.children.push({ name, type: 'file', kind, content }); this.save(); return true;
  },
  remove(path) {
    const parent = this.dir(this.parentPath(path)); if (!parent) return false;
    const i = (parent.children || []).findIndex(c => c.name === path.split('/').filter(Boolean).pop());
    if (i < 0) return false;
    parent.children.splice(i, 1); this.save(); return true;
  },
  rename(path, newName) {
    const node = this.get(path); if (!node || !newName) return false;
    node.name = newName; this.save(); return true;
  },
  walk(fn, node = this.root, path = '') {
    (node.children || []).forEach(c => {
      const p = path + '/' + c.name;
      fn(c, p);
      if (c.type === 'folder') this.walk(fn, c, p);
    });
  }
};
FS.load();

function touchRecent(path) {
  State.recent = [{ path, ts: Date.now() }, ...State.recent.filter(r => r.path !== path)].slice(0, 8);
  saveState();
}

/* ---------- notifications ---------- */
let NOTIFS = [];
function notify(title, body, iconName = 'settings', silent = false) {
  const n = { id: 'n' + Date.now() + Math.random().toString(16).slice(2, 6), title, body, icon: iconName, ts: Date.now() };
  NOTIFS.unshift(n); NOTIFS = NOTIFS.slice(0, 40);
  renderNotifs();
  if (silent) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `${icon(iconName)}<div><b>${esc(title)}</b><p>${esc(body)}</p></div>`;
  $('#toasts').appendChild(t);
  const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 220); };
  t.addEventListener('click', kill);
  setTimeout(kill, 5200);
}
function renderNotifs() {
  const box = $('#acNotifs');
  if (!box) return;
  if (!NOTIFS.length) { box.innerHTML = '<div class="empty-note">No new notifications</div>'; return; }
  box.innerHTML = NOTIFS.map(n => `<div class="notif">${icon(n.icon)}<div class="nb"><b>${esc(n.title)}</b><p>${esc(n.body)}</p></div><span class="nt">${tzTime(new Date(n.ts))}</span></div>`).join('');
}

/* ---------- context menu ---------- */
function showCtx(x, y, items) {
  const m = $('#ctxMenu');
  m.innerHTML = items.map((it, i) => it.sep ? '<div class="ctx-sep"></div>' :
    `<button class="ctx-item" data-i="${i}">${it.icon ? `<svg viewBox="0 0 24 24" class="ic">${(ICONS[it.icon] || ICONS.folder).svg}</svg>` : ''}<span>${esc(it.label)}</span>${it.key ? `<span class="k">${esc(it.key)}</span>` : ''}</button>`).join('');
  m.classList.add('open');
  const r = m.getBoundingClientRect();
  m.style.left = clamp(x, 6, innerWidth - r.width - 6) + 'px';
  m.style.top = clamp(y, 6, innerHeight - r.height - 6) + 'px';
  m.onclick = e => {
    const b = e.target.closest('.ctx-item'); if (!b) return;
    const it = items[+b.dataset.i]; hideCtx();
    if (it && it.action) setTimeout(it.action, 0);
  };
}
function hideCtx() { $('#ctxMenu').classList.remove('open'); }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#ctxMenu')) hideCtx(); }, true);

/* ---------- window manager ---------- */
const WM = {
  wins: [], z: 10, active: null, seq: 0,
  area() { const r = $('#desktop').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; },
  open(appId, opts = {}) {
    const app = Apps[appId];
    if (!app) return null;
    /* one window per app: a second open brings the existing one forward.
       a file handed to an app that cannot re-point its window still gets its own window. */
    {
      const ex = this.wins.find(w => w.appId === appId);
      if (ex && (!opts.file || app.reopen)) {
        this.restore(ex); this.focus(ex);
        if (opts.file && app.reopen) { try { app.reopen(ex, opts); } catch (e) {} }
        return ex;
      }
    }
    const a = this.area();
    const [dw, dh] = app.size || [900, 600];
    const narrow = NARROW();
    const w = narrow ? a.w : Math.min(dw, Math.max(320, a.w - 40));
    const h = narrow ? a.h : Math.min(dh, Math.max(220, a.h - 40));
    const n = this.wins.length % 6;
    const x = narrow ? 0 : Math.max(8, Math.round((a.w - w) / 2) + n * 18 - 45);
    const y = narrow ? 0 : Math.max(8, Math.round((a.h - h) / 2) + n * 18 - 45);
    const win = {
      id: 'w' + (++this.seq), appId, title: opts.title || app.nameAr || app.name,
      rect: { x, y, w, h }, max: narrow, min: false, el: null, body: null, onClose: null
    };
    const el = document.createElement('div');
    el.className = 'win';
    el.dataset.id = win.id;
    el.innerHTML = `<div class="win-bar">${icon(app.icon)}
        <div class="win-title">${esc(win.title)}</div>
        <div class="win-ctrls">
          <button data-act="min" aria-label="Minimize"><svg viewBox="0 0 12 12"><path d="M2 6h8"/></svg></button>
          <button data-act="max" aria-label="Maximize"><svg viewBox="0 0 12 12"><rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1"/></svg></button>
          <button data-act="close" aria-label="Close"><svg viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg></button>
        </div>
      </div>
      <div class="win-body"></div>
      ${narrow ? '' : '<div class="win-resize"></div>'}`;
    win.el = el; win.body = el.querySelector('.win-body');
    $('#windows').appendChild(el);
    this.wins.push(win);
    this.applyRect(win);
    if (win.max) el.classList.add('max');
    el.querySelector('.win-bar').addEventListener('pointerdown', e => this.startDrag(e, win));
    el.querySelector('.win-ctrls').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'min') this.minimize(win);
      else if (act === 'max') this.toggleMax(win);
      else this.close(win);
    });
    el.addEventListener('pointerdown', () => this.focus(win), true);
    const rs = el.querySelector('.win-resize');
    if (rs) rs.addEventListener('pointerdown', e => this.startResize(e, win));
    this.focus(win);
    try { if (app.mount) app.mount(win.body, win, opts); } catch (err) {
      win.body.innerHTML = `<div style="padding:20px;font-size:12px">App failed to start: ${esc(err.message)}</div>`;
      console.error(err);
    }
    renderTaskbar();
    if (app.onOpen) app.onOpen(win, opts);
    return win;
  },
  applyRect(w) {
    const el = w.el; if (!el) return;
    el.style.left = w.rect.x + 'px'; el.style.top = w.rect.y + 'px';
    el.style.width = w.rect.w + 'px'; el.style.height = w.rect.h + 'px';
  },
  focus(w) {
    if (!w || w.min) { if (w) this.restore(w); }
    this.active = w;
    this.wins.forEach(o => { o.el.classList.toggle('inactive', o !== w); });
    w.el.style.zIndex = ++this.z;
    renderTaskbar();
  },
  minimize(w) {
    w.min = true; w.el.classList.add('min');
    if (this.active === w) {
      const next = this.wins.filter(o => !o.min).pop();
      this.active = null;
      if (next) this.focus(next); else renderTaskbar();
    }
    renderTaskbar();
  },
  restore(w) { w.min = false; w.el.classList.remove('min'); },
  toggleMax(w) {
    const a = this.area();
    if (w.max) {
      w.max = false; w.el.classList.remove('max');
      w.rect = Object.assign({}, w.savedRect || { x: 40, y: 40, w: Math.min(900, a.w - 80), h: Math.min(600, a.h - 80) });
    } else {
      w.savedRect = Object.assign({}, w.rect);
      w.max = true; w.el.classList.add('max');
      w.rect = { x: 0, y: 0, w: a.w, h: a.h };
    }
    this.applyRect(w);
  },
  close(w) {
    if (w.onClose) { try { w.onClose(); } catch (e) { } }
    w.el.remove();
    this.wins = this.wins.filter(o => o !== w);
    if (this.active === w) {
      this.active = null;
      const next = this.wins.filter(o => !o.min).pop();
      if (next) this.focus(next);
    }
    renderTaskbar();
  },
  setTitle(w, t) { w.title = t; w.el.querySelector('.win-title').textContent = t; },
  startDrag(e, w) {
    if (e.target.closest('.win-ctrls')) return;
    const a = this.area();
    let startX = e.clientX, startY = e.clientY;
    let orig = Object.assign({}, w.rect);
    if (w.max && !NARROW()) {
      const ratio = (e.clientX) / a.w;
      this.toggleMax(w);
      orig = Object.assign({}, w.rect);
      w.rect.x = clamp(e.clientX - w.rect.w * ratio, -w.rect.w * .5, a.w - w.rect.w * .5);
      this.applyRect(w);
      orig = Object.assign({}, w.rect);
      startX = e.clientX; startY = e.clientY;
    }
    if (w.max && NARROW()) return;
    w.el.setPointerCapture(e.pointerId);
    let snap = null;
    const move = ev => {
      const dx = ev.clientX - startX, dy = ev.clientY - startY;
      w.rect.x = clamp(orig.x + dx, -w.rect.w + 120, a.w - 120);
      w.rect.y = clamp(orig.y + dy, 0, a.h - 40);
      this.applyRect(w);
      if (!NARROW()) {
        const edge = 18;
        let s = null;
        if (ev.clientY < edge) s = { x: 0, y: 0, w: a.w, h: a.h };
        else if (ev.clientX < edge) s = { x: 0, y: 0, w: Math.round(a.w / 2), h: a.h };
        else if (ev.clientX > a.w - edge) s = { x: Math.round(a.w / 2), y: 0, w: Math.round(a.w / 2), h: a.h };
        const p = $('#snapPreview');
        if (s) { snap = s; p.style.display = 'block'; p.style.left = s.x + 'px'; p.style.top = s.y + 'px'; p.style.width = s.w + 'px'; p.style.height = s.h + 'px'; }
        else { snap = null; p.style.display = 'none'; }
      }
    };
    const up = () => {
      w.el.removeEventListener('pointermove', move);
      w.el.removeEventListener('pointerup', up);
      w.el.removeEventListener('pointercancel', up);
      $('#snapPreview').style.display = 'none';
      if (snap) {
        w.savedRect = Object.assign({}, orig);
        w.rect = Object.assign({}, snap);
        w.max = snap.w === a.w && snap.h === a.h;
        w.el.classList.toggle('max', w.max);
        this.applyRect(w);
      }
    };
    w.el.addEventListener('pointermove', move);
    w.el.addEventListener('pointerup', up);
    w.el.addEventListener('pointercancel', up);
    e.preventDefault();
  },
  startResize(e, w) {
    const startX = e.clientX, startY = e.clientY, orig = Object.assign({}, w.rect);
    w.el.setPointerCapture(e.pointerId);
    const move = ev => {
      w.rect.w = Math.max(280, orig.w + (ev.clientX - startX));
      w.rect.h = Math.max(160, orig.h + (ev.clientY - startY));
      this.applyRect(w);
    };
    const up = () => { w.el.removeEventListener('pointermove', move); w.el.removeEventListener('pointerup', up); };
    w.el.addEventListener('pointermove', move);
    w.el.addEventListener('pointerup', up);
    e.preventDefault(); e.stopPropagation();
  },
  minimizeAll() { this.wins.forEach(w => { w.min = true; w.el.classList.add('min'); }); this.active = null; renderTaskbar(); }
};

/* ---------- taskbar ---------- */
function taskbarApps() {
  const running = [...new Set(WM.wins.map(w => w.appId))];
  const list = [...new Set([...State.pinned.filter(id => Apps[id]), ...running])];
  return list;
}
function renderTaskbar() {
  const box = $('#tbApps');
  if (!box) return;
  box.innerHTML = taskbarApps().map(id => {
    const app = Apps[id]; if (!app) return '';
    const ws = WM.wins.filter(w => w.appId === id);
    const foc = ws.some(w => w === WM.active && !w.min);
    return `<button class="tb-app ${ws.length ? 'run' : ''} ${foc ? 'foc' : ''}" data-app="${id}" title="${esc(app.name)}">${icon(app.icon)}</button>`;
  }).join('');
  $$('#tbApps .tb-app').forEach(b => b.onclick = () => taskbarClick(b.dataset.app));
}
function taskbarClick(id) {
  const ws = WM.wins.filter(w => w.appId === id);
  if (!ws.length) return WM.open(id);
  const live = ws.filter(w => !w.min);
  if (!live.length) { const w = ws[ws.length - 1]; WM.restore(w); WM.focus(w); return; }
  if (WM.active && WM.active.appId === id && live.length === 1) { WM.minimize(WM.active); return; }
  const w = live[live.length - 1];
  WM.restore(w); WM.focus(w);
}

/* ---------- start menu ---------- */
function appList() {
  return Object.keys(Apps).filter(id => Apps[id].name && (!Apps[id].store || (State.installed || []).includes(id)));
}
function renderStart(query = '') {
  const body = $('#startBody');
  const q = query.trim().toLowerCase();
  if (q) {
    const apps = appList().filter(id => Apps[id].name.toLowerCase().includes(q) || (Apps[id].kw || '').includes(q));
    let files = [];
    FS.walk((node, path) => {
      if (node.name.toLowerCase().includes(q)) files.push({ node, path });
    });
    let calcHtml = '';
    if (/^[\d\s+\-*/().%^]+$/.test(q) && /\d/.test(q)) {
      try {
        const val = Function('"use strict";return (' + q.replace(/\^/g, '**') + ')')();
        if (typeof val === 'number' && isFinite(val)) calcHtml = `<div class="srow" data-calc="${val}">${icon('calc')}<span class="t">${esc(q)} = <b>${val}</b></span></div>`;
      } catch (e) { }
    }
    body.innerHTML = calcHtml +
      (apps.length ? `<div class="start-sec"><b>Apps</b></div><div class="start-list">${apps.map(id => `<button class="srow" data-open="${id}">${icon(Apps[id].icon)}<span class="t">${esc(Apps[id].name)}</span></button>`).join('')}</div>` : '') +
      (files.length ? `<div class="start-sec"><b>Documents</b></div><div class="start-list">${files.slice(0, 8).map(f => `<button class="srow" data-file="${esc(f.path)}">${icon(f.node.type === 'folder' ? 'folder' : (f.node.kind === 'img' ? 'img' : 'txt'))}<span class="t">${esc(f.node.name)}</span><span class="s">${esc(f.path)}</span></button>`).join('')}</div>` : '') +
      (!apps.length && !files.length && !calcHtml ? `<div class="empty-note">No results for "${esc(query)}"</div>` : '');
  } else {
    const pinned = State.pinned.filter(id => Apps[id]);
    const rec = State.recent.slice(0, 4);
    body.innerHTML = `
      <div class="start-sec"><b>Pinned</b><button id="allAppsBtn">All apps ›</button></div>
      <div class="start-grid">${pinned.map(id => `<button class="sitem" data-open="${id}">${icon(Apps[id].icon)}<span>${esc(Apps[id].name)}</span></button>`).join('')}</div>
      <div class="start-sec"><b>Recommended</b></div>
      ${rec.length ? `<div class="start-list">${rec.map(r => {
      const n = FS.get(r.path); if (!n) return '';
      return `<button class="srow" data-file="${esc(r.path)}">${icon(n.type === 'folder' ? 'folder' : (n.kind === 'img' ? 'img' : 'txt'))}<span class="t">${esc(n.name)}</span><span class="s">${esc(r.path)}</span></button>`;
    }).join('')}</div>` : '<div class="empty-note">Files you open will show up here.</div>'}`;
  }
  body.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { WM.open(b.dataset.open); closeStart(); });
  body.querySelectorAll('[data-file]').forEach(b => b.onclick = () => { openPath(b.dataset.file); closeStart(); });
  body.querySelectorAll('[data-calc]').forEach(b => b.onclick = () => { copyText(b.dataset.calc); closeStart(); notify('Calculator', 'Result copied: ' + b.dataset.calc, 'calc'); });
  const all = $('#allAppsBtn');
  if (all) all.onclick = () => {
    body.innerHTML = `<div class="start-sec"><b>All apps</b><button id="backPinned">‹ Back</button></div><div class="start-list">${appList().sort((a, b) => Apps[a].name.localeCompare(Apps[b].name)).map(id => `<button class="srow" data-open="${id}">${icon(Apps[id].icon)}<span class="t">${esc(Apps[id].name)}</span></button>`).join('')}</div>`;
    body.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { WM.open(b.dataset.open); closeStart(); });
    $('#backPinned').onclick = () => renderStart('');
  };
}
function openStart(focusSearch = false) {
  $('#startMenu').classList.add('open');
  $('#startMenu').setAttribute('aria-hidden', 'false');
  $('#btnStart').classList.add('on');
  renderStart($('#startSearch').value || '');
  if (focusSearch) setTimeout(() => $('#startSearch').focus(), 60);
}
function closeStart() {
  $('#startMenu').classList.remove('open');
  $('#startMenu').setAttribute('aria-hidden', 'true');
  $('#btnStart').classList.remove('on');
  $('#startSearch').value = '';
}
function toggleStart() { $('#startMenu').classList.contains('open') ? closeStart() : openStart(false); }

function copyText(t) {
  try { navigator.clipboard.writeText(t); } catch (e) { }
}

/* ---------- quick settings ---------- */
const QUICK = { bt: false, airplane: false, night: false, focus: false };
function renderQuick() {
  const q = $('#acQuick');
  const online = navigator.onLine;
  const items = [
    { k: 'wifi', label: online ? 'Wi-Fi' : 'Offline', icon: '<path d="M3 9a15 15 0 0 1 18 0"/><path d="M6.5 12.5a10 10 0 0 1 11 0"/><path d="M10 16a5 5 0 0 1 4 0"/><circle cx="12" cy="19" r=".6" fill="currentColor"/>', on: online },
    { k: 'bt', label: 'Bluetooth', icon: '<path d="M8 6l8 12-4 3V3l4 3-8 12"/>', on: QUICK.bt },
    { k: 'airplane', label: 'Airplane', icon: '<path d="M12 3l2 6 7 2v2l-7 1-2 7h-2l-1-6-6-1v-2l6-2 1-6z"/>', on: QUICK.airplane },
    { k: 'night', label: 'Night light', icon: '<path d="M20 14a8 8 0 1 1-9.9-9.9A7 7 0 0 0 20 14z"/>', on: QUICK.night },
    { k: 'theme', label: State.theme === 'dark' ? 'Dark mode' : 'Light mode', icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>', on: State.theme === 'dark' },
    { k: 'focus', label: 'Focus assist', icon: '<path d="M12 3a7 7 0 0 0-7 7v5l-2 3h18l-2-3v-5a7 7 0 0 0-7-7z"/><path d="M9.5 21h5"/>', on: QUICK.focus }
  ];
  q.innerHTML = items.map(i => `<button class="qbtn ${i.on ? 'on' : ''}" data-q="${i.k}"><svg viewBox="0 0 24 24" class="ic">${i.icon}</svg><span>${i.label}</span></button>`).join('');
  q.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const k = b.dataset.q;
    if (k === 'wifi') { notify('Network', navigator.onLine ? 'Connected' : 'No connection', 'settings'); return; }
    if (k === 'theme') { setTheme(State.theme === 'dark' ? 'light' : 'dark'); renderQuick(); return; }
    QUICK[k] = !QUICK[k];
    if (k === 'night') $('#screen').style.filter = QUICK.night ? 'sepia(.18) saturate(1.05) brightness(.96)' : '';
    if (k === 'airplane') notify('Airplane mode', QUICK.airplane ? 'On — radios off' : 'Off', 'settings');
    if (k === 'bt') notify('Bluetooth', QUICK.bt ? 'On' : 'Off', 'settings');
    renderQuick();
  });
}
function toggleActionCenter() {
  const ac = $('#actionCenter');
  const open = !ac.classList.contains('open');
  closeStart();
  ac.classList.toggle('open', open);
  ac.setAttribute('aria-hidden', String(!open));
  if (open) { renderQuick(); renderNotifs(); }
}

/* ---------- theme / wallpaper / accent ---------- */
function setTheme(t) { State.theme = t; saveState(); applyLook(); }
function setWallpaper(w) { State.wallpaper = w; saveState(); applyLook(); }
function setAccent(c) {
  State.accent = c; saveState(); applyLook();
}
function applyLook() {
  const s = $('#screen');
  s.className = 'theme-' + State.theme;
  s.classList.add('wp-' + State.wallpaper);
  s.style.setProperty('--wp-bg', WALLS[State.wallpaper] || WALLS.bloom);
  const a = State.accent;
  s.style.setProperty('--accent', a);
  s.style.setProperty('--accent-2', shade(a, -18));
  document.querySelector('meta[name=theme-color]').setAttribute('content', State.theme === 'dark' ? '#0b1220' : '#eef1f6');
  $('#tbApps').style.justifyContent = State.taskbarAlign === 'left' ? 'flex-start' : 'center';
}
function shade(hex, amt) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* ---------- desktop icons ---------- */
function renderDesktopIcons() {
  const box = $('#desktopIcons');
  box.innerHTML = State.desktop.filter(id => Apps[id]).map(id => `<button class="dicon" data-app="${id}">${icon(Apps[id].icon)}<span>${esc(Apps[id].name)}</span></button>`).join('');
  box.querySelectorAll('.dicon').forEach(el => {
    const id = el.dataset.app;
    let lastTap = 0, lp = null;
    el.addEventListener('click', e => {
      $$('.dicon').forEach(d => d.classList.remove('sel'));
      el.classList.add('sel');
      const now = Date.now();
      if (now - lastTap < 380 || matchMedia('(pointer:coarse)').matches) { WM.open(id); }
      lastTap = now;
    });
    el.addEventListener('dblclick', () => WM.open(id));
    el.addEventListener('pointerdown', e => {
      lp = setTimeout(() => {
        showCtx(e.clientX, e.clientY, [
          { label: 'Open', action: () => WM.open(id) },
          { label: 'Pin to taskbar', action: () => { if (!State.pinned.includes(id)) State.pinned.push(id); saveState(); renderTaskbar(); } },
          { sep: true },
          { label: 'Properties', action: () => notify('Properties', Apps[id].name + ' — application', Apps[id].icon) }
        ]);
      }, 560);
    });
    ['pointerup', 'pointermove', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => clearTimeout(lp)));
  });
  box.addEventListener('contextmenu', e => { e.preventDefault(); });
}

/* ---------- open a file path ---------- */
function openPath(path) {
  const n = FS.get(path); if (!n) return;
  if (n.type === 'folder') { WM.open('explorer', { path }); return; }
  touchRecent(path);
  if (n.kind === 'img') WM.open('photos', { path });
  else WM.open('notepad', { path });
}

/* ---------- task view ---------- */
function toggleTaskView() {
  const tv = $('#taskView');
  const open = !tv.classList.contains('open');
  tv.classList.toggle('open', open);
  tv.setAttribute('aria-hidden', String(!open));
  if (!open) return;
  const inner = $('#tvInner');
  if (!WM.wins.length) { inner.innerHTML = '<div class="empty-note" style="color:#fff">No open windows</div>'; return; }
  inner.innerHTML = WM.wins.map(w => {
    const app = Apps[w.appId] || {};
    return `<button class="tv-card" data-w="${w.id}"><div class="th">${icon(app.icon || 'folder')}<span>${esc(w.title)}</span></div><div class="prev">${icon(app.icon || 'folder')}</div></button>`;
  }).join('');
  inner.querySelectorAll('[data-w]').forEach(b => b.onclick = () => {
    const w = WM.wins.find(x => x.id === b.dataset.w);
    tv.classList.remove('open');
    if (w) { WM.restore(w); WM.focus(w); }
  });
}

/* ---------- lock / power / boot ---------- */
let locked = true;
function lockNow() {
  locked = true;
  closeStart(); $('#actionCenter').classList.remove('open');
  const l = $('#lockScreen');
  l.style.display = '';
  l.classList.remove('hidden');
  updateLock();
}
function unlock() {
  if (!locked) return;
  locked = false;
  const l = $('#lockScreen');
  l.classList.add('hidden');
  setTimeout(() => { if (!locked) l.style.display = 'none'; }, 480);
  if (!WM.wins.length) notify('NOVA', 'Right-click or long-press the desktop for options.', 'settings', true);
}
function updateLock() {
  $('#lockTime').textContent = tzTime(new Date());
  $('#lockDate').textContent = tzLongDate(new Date());
}
function bootSequence() {
  const b = $('#bootScreen');
  b.classList.remove('done');
  $('#lockScreen').classList.add('hidden');
  setTimeout(() => b.classList.add('done'), 2100);
  setTimeout(() => { lockNow(); }, 2500);
  setTimeout(() => { if (b.classList.contains('done')) b.style.display = 'none'; }, 2900);
}
function powerOff() {
  closeStart(); $('#actionCenter').classList.remove('open');
  const p = $('#powerScreen');
  p.classList.add('open');
  p.setAttribute('aria-hidden', 'false');
}

/* ---------- clock ---------- */
function tickClock() {
  $('#clockTime').textContent = tzTime(new Date());
  $('#clockDate').textContent = tzDate(new Date());
  if (locked) updateLock();
}

/* ---------- weather (live) ---------- */
async function fetchCairoWeather() {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&timezone=Africa%2FCairo';
    const r = await fetch(url);
    const j = await r.json();
    const t = Math.round(j.current.temperature_2m);
    return { temp: t, code: j.current.weather_code, wind: Math.round(j.current.wind_speed_10m), humidity: j.current.relative_humidity_2m };
  } catch (e) { return null; }
}

/* ---------- boot ---------- */
function boot() {
  applyLook();
  FS.load();
  renderDesktopIcons();
  renderTaskbar();
  renderNotifs();
  tickClock();
  setInterval(tickClock, 1000);
  applyLook();

  $('#btnStart').onclick = e => { e.stopPropagation(); toggleStart(); };
  $('#btnSearch').onclick = () => { openStart(true); };
  $('#btnTaskView').onclick = () => toggleTaskView();
  $('#btnTray').onclick = e => { e.stopPropagation(); toggleActionCenter(); };
  $('#btnClock').onclick = e => { e.stopPropagation(); toggleActionCenter(); };
  $('#btnShowDesktop').onclick = () => WM.minimizeAll();
  $('#startSearch').addEventListener('input', e => renderStart(e.target.value));
  $('#startPower').onclick = () => {
    closeStart();
    showCtx(innerWidth - 190, innerHeight - 120, [
      { label: 'Lock', icon: 'settings', action: lockNow },
      { label: 'Restart', icon: 'settings', action: () => location.reload() },
      { label: 'Shut down', icon: 'power', action: powerOff }
    ]);
  };
  $('#startUser').onclick = () => { closeStart(); WM.open('settings'); };
  $('#acClear').onclick = () => { NOTIFS = []; renderNotifs(); };
  $('#powerBoot').onclick = () => { $('#powerScreen').classList.remove('open'); bootSequence(); };

  // lock interactions
  let sy = 0;
  const lock = $('#lockScreen');
  lock.addEventListener('pointerdown', e => { sy = e.clientY; });
  lock.addEventListener('pointerup', e => { if (sy - e.clientY > 40 || Math.abs(e.clientY - sy) < 12) unlock(); });
  document.addEventListener('keydown', e => {
    if (locked && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) unlock();
    if (e.key === 'Escape') { closeStart(); $('#actionCenter').classList.remove('open'); $('#taskView').classList.remove('open'); hideCtx(); }
    if (e.key === 'Meta' || (e.ctrlKey && e.key === 'Escape')) { e.preventDefault(); toggleStart(); }
  });

  // desktop context menu
  const desk = $('#desktop');
  desk.addEventListener('contextmenu', e => {
    if (e.target.closest('.win') || e.target.closest('.dicon')) return;
    e.preventDefault();
    showCtx(e.clientX, e.clientY, [
      { label: 'New folder', icon: 'folder', action: () => { const n = FS.unique('/Desktop', 'New folder'); FS.mkdir('/Desktop/' + n); notify('File Explorer', 'Created ' + n + ' on Desktop', 'folder'); } },
      { label: 'New text document', icon: 'txt', action: () => { const n = FS.unique('/Desktop', 'New document.txt'); FS.writeFile('/Desktop/' + n, ''); touchRecent('/Desktop/' + n); WM.open('notepad', { path: '/Desktop/' + n }); } },
      { sep: true },
      { label: 'Open Terminal here', icon: 'terminal', action: () => WM.open('terminal', { cwd: '/Desktop' }) },
      { label: 'Personalize', icon: 'settings', action: () => WM.open('settings', { page: 'personalization' }) },
      { label: 'Display settings', icon: 'settings', action: () => WM.open('settings', { page: 'system' }) },
      { sep: true },
      { label: 'Refresh', icon: 'settings', action: () => { renderDesktopIcons(); notify('Desktop', 'Refreshed', 'settings'); } }
    ]);
  });
  let deskLp = null;
  desk.addEventListener('pointerdown', e => {
    if (e.target.closest('.win') || e.target.closest('.dicon')) return;
    if (!matchMedia('(pointer:coarse)').matches) return;
    deskLp = setTimeout(() => {
      showCtx(e.clientX, e.clientY, [
        { label: 'New folder', icon: 'folder', action: () => { const n = FS.unique('/Desktop', 'New folder'); FS.mkdir('/Desktop/' + n); notify('File Explorer', 'Created ' + n + ' on Desktop', 'folder'); } },
        { label: 'Personalize', icon: 'settings', action: () => WM.open('settings', { page: 'personalization' }) },
        { label: 'Refresh', icon: 'settings', action: () => renderDesktopIcons() }
      ]);
    }, 600);
  });
  ['pointerup', 'pointermove', 'pointercancel'].forEach(ev => desk.addEventListener(ev, () => clearTimeout(deskLp)));

  // click outside closes panels
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#startMenu') && !e.target.closest('#btnStart')) closeStart();
    if (!e.target.closest('#actionCenter') && !e.target.closest('#btnTray') && !e.target.closest('#btnClock')) $('#actionCenter').classList.remove('open');
    if (e.target.closest('#taskView') && !e.target.closest('.tv-card')) $('#taskView').classList.remove('open');
  });

  window.addEventListener('resize', () => {
    const a = WM.area();
    WM.wins.forEach(w => {
      if (w.max || NARROW()) { w.rect = { x: 0, y: 0, w: a.w, h: a.h }; w.el.classList.add('max'); }
      else {
        w.rect.w = Math.min(w.rect.w, a.w - 16); w.rect.h = Math.min(w.rect.h, a.h - 16);
        w.rect.x = clamp(w.rect.x, 0, Math.max(0, a.w - w.rect.w)); w.rect.y = clamp(w.rect.y, 0, Math.max(0, a.h - w.rect.h));
      }
      WM.applyRect(w);
    });
  });
  window.addEventListener('online', () => { notify('Network', 'You are online', 'settings'); renderQuick(); });
  window.addEventListener('offline', () => { notify('Network', 'You are offline', 'settings'); renderQuick(); });

  const qs = new URLSearchParams(location.search);
  if (qs.get('skip') === '1') {
    locked = false;
    $('#bootScreen').style.display = 'none';
    const l = $('#lockScreen'); l.style.display = 'none'; l.classList.add('hidden');
  } else {
    bootSequence();
  }
  const deepApp = qs.get('app');
  if (deepApp && Apps[deepApp]) setTimeout(() => WM.open(deepApp), qs.get('skip') === '1' ? 200 : 3000);
  const panel = qs.get('panel');
  if (panel) setTimeout(() => {
    if (panel === 'start') openStart(false);
    if (panel === 'quick') toggleActionCenter();
    if (panel === 'taskview') { WM.open('notepad'); WM.open('calc'); toggleTaskView(); }
    if (panel === 'settings') WM.open('settings', { page: 'personalization' });
  }, qs.get('skip') === '1' ? 400 : 3200);
  fetchCairoWeather().then(w => {
    if (w) $('#lockWeather').textContent = `Cairo · ${w.temp}° · humidity ${w.humidity}%`;
    setTimeout(() => {
      if (w) notify('Weather', `Cairo is ${w.temp}° now, wind ${w.wind} km/h`, 'weather');
      notify('NOVA', 'Right-click or long-press the desktop for more options.', 'settings', true);
    }, 3200);
  });
}
document.addEventListener('DOMContentLoaded', boot);
