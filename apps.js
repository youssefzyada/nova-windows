/* ============================================================
   Apps: File Explorer, Notepad, Calculator, Settings,
   Browser, Terminal
   ============================================================ */
const Apps = {};
const COARSE = matchMedia('(pointer:coarse)').matches;
const WALLS = {
  bloom: 'radial-gradient(90% 80% at 78% 18%,#2e6bff 0%,rgba(46,107,255,0) 55%),radial-gradient(80% 70% at 22% 82%,#0a3bd8 0%,rgba(10,59,216,0) 60%),linear-gradient(160deg,#0a1130 0%,#0b1738 45%,#060a18 100%)',
  sunset: 'radial-gradient(70% 60% at 80% 15%,#ff9a3c 0%,rgba(255,154,60,0) 60%),radial-gradient(70% 70% at 15% 85%,#ff2e63 0%,rgba(255,46,99,0) 62%),linear-gradient(160deg,#2a1030 0%,#3a1338 50%,#150a1c 100%)',
  mint: 'radial-gradient(70% 60% at 78% 18%,#2bd6a8 0%,rgba(43,214,168,0) 58%),radial-gradient(70% 70% at 18% 82%,#0a7f6b 0%,rgba(10,127,107,0) 62%),linear-gradient(160deg,#04231f 0%,#07322c 50%,#031713 100%)',
  aurora: 'radial-gradient(60% 50% at 25% 20%,#7a5cff 0%,rgba(122,92,255,0) 60%),radial-gradient(60% 55% at 75% 30%,#12d6df 0%,rgba(18,214,223,0) 60%),linear-gradient(160deg,#0a0a1f 0%,#141033 50%,#06060f 100%)',
  graphite: 'radial-gradient(80% 60% at 70% 12%,#5b6472 0%,rgba(91,100,114,0) 60%),radial-gradient(70% 70% at 20% 88%,#242a33 0%,rgba(36,42,51,0) 60%),linear-gradient(160deg,#1a1e24 0%,#2a2f37 45%,#0e1115 100%)',
  rose: 'radial-gradient(70% 60% at 75% 20%,#ff7ab6 0%,rgba(255,122,182,0) 58%),radial-gradient(70% 70% at 20% 85%,#7a2bff 0%,rgba(122,43,255,0) 60%),linear-gradient(160deg,#1c0a24 0%,#2a0f38 50%,#0d0413 100%)'
};

/* ---- in-app text dialog (replaces native prompt) ---- */
function askText(opts) {
  const o = Object.assign({ title: 'Rename', label: 'Name', value: '', okLabel: 'OK' }, opts || {});
  return new Promise(resolve => {
    const host = document.getElementById('screen') || document.body;
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px';
    overlay.innerHTML = `<div role="dialog" aria-modal="true" style="background:var(--surface-solid);border:1px solid var(--border);border-radius:12px;width:min(420px,100%);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.5)">
      <div style="padding:14px 16px;font-size:13px;font-weight:600;border-bottom:1px solid var(--border)">${esc(o.title)}</div>
      <div style="padding:14px 16px">
        <div style="font-size:12px;color:var(--text-dim);margin-bottom:8px">${esc(o.label)}</div>
        <input class="dlg-in" type="text" value="${esc(o.value)}" style="width:100%;padding:9px 11px;border-radius:6px;border:1px solid var(--border);background:rgba(255,255,255,.07);color:inherit;font:inherit;font-size:13px;outline:none">
      </div>
      <div style="padding:12px 16px;border-top:1px solid var(--border);display:flex;gap:8px;justify-content:flex-end">
        <button class="btn ghost" data-a="cancel">Cancel</button>
        <button class="btn" data-a="ok">${esc(o.okLabel)}</button>
      </div>
    </div>`;
    host.appendChild(overlay);
    const inp = overlay.querySelector('.dlg-in');
    let settled = false;
    const finish = v => { if (settled) return; settled = true; overlay.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = e => {
      if (e.key === 'Escape') { e.stopPropagation(); finish(null); }
      else if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); finish(inp.value.trim() || null); }
    };
    overlay.querySelector('[data-a=ok]').onclick = () => finish(inp.value.trim() || null);
    overlay.querySelector('[data-a=cancel]').onclick = () => finish(null);
    overlay.addEventListener('pointerdown', e => { if (e.target === overlay) finish(null); });
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) {} }, 40);
  });
}

/* ================= File Explorer ================= */
Apps.explorer = {
  name: 'File Explorer', nameAr: 'الملفات', icon: 'explorer', size: [900, 580], kw: 'files folders documents this pc',
  mount(body, win, opts = {}) {
    let path = opts.path || '/';
    body.innerHTML = `<div class="ex">
      <div class="ex-side">
        <button data-p="/">${icon('thispc')}<span class="lbl">Home</span></button>
        <button data-p="/Desktop">${icon('folder')}<span class="lbl">Desktop</span></button>
        <button data-p="/Documents">${icon('folder')}<span class="lbl">Documents</span></button>
        <button data-p="/Downloads">${icon('folder')}<span class="lbl">Downloads</span></button>
        <button data-p="/Pictures">${icon('folder')}<span class="lbl">Pictures</span></button>
      </div>
      <div class="ex-main">
        <div class="app-bar">
          <button class="tb-action" data-act="up" title="Up"><svg viewBox="0 0 24 24" class="ic"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
          <button class="tb-action" data-act="new"><svg viewBox="0 0 24 24" class="ic"><path d="M12 5v14M5 12h14"/></svg>New</button>
          <div class="sp"></div>
          <button class="tb-action" data-act="refresh"><svg viewBox="0 0 24 24" class="ic"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg></button>
        </div>
        <div class="ex-crumbs"></div>
        <div class="ex-files"></div>
        <div class="ex-status"></div>
      </div></div>`;
    const filesEl = $('.ex-files', body), crumbsEl = $('.ex-crumbs', body), statusEl = $('.ex-status', body);
    const go = p => { path = FS.norm(p); if (!FS.dir(path)) path = '/'; render(); };
    function render() {
      const items = FS.list(path).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1));
      crumbsEl.innerHTML = `<button data-p="/">This PC</button>` + path.split('/').filter(Boolean).map((seg, i, arr) => {
        const p = '/' + arr.slice(0, i + 1).join('/');
        return `<span class="sep">›</span><button data-p="${esc(p)}">${esc(seg)}</button>`;
      }).join('');
      filesEl.innerHTML = items.length ? `<div class="ex-grid">${items.map(it => {
        const ic = it.type === 'folder' ? 'folder' : (it.kind === 'img' ? 'img' : 'txt');
        return `<button class="fitem" data-n="${esc(it.name)}">${icon(ic, 'fi')}<span>${esc(it.name)}</span></button>`;
      }).join('')}</div>` : `<div class="ex-empty">This folder is empty.<br>Use <b>+ New</b> to create something.</div>`;
      statusEl.textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;
      $$('[data-p]', crumbsEl).forEach(b => b.onclick = () => go(b.dataset.p));
      $$('.fitem', filesEl).forEach(el => {
        const name = el.dataset.n;
        const full = FS.norm(path + '/' + name);
        let last = 0, lp;
        el.onclick = () => {
          $$('.fitem', filesEl).forEach(o => o.classList.remove('sel'));
          el.classList.add('sel');
          const now = Date.now();
          if (COARSE || now - last < 380) openItem(full, name);
          last = now;
        };
        el.ondblclick = () => openItem(full, name);
        el.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); fileMenu(e.clientX, e.clientY, full, name); };
        el.addEventListener('pointerdown', e => {
          if (!COARSE) return;
          lp = setTimeout(() => fileMenu(e.clientX, e.clientY, full, name), 560);
        });
        ['pointerup', 'pointermove', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => clearTimeout(lp)));
      });
    }
    function openItem(full, name) {
      const n = FS.get(full); if (!n) return;
      if (n.type === 'folder') go(full); else { touchRecent(full); openPath(full); }
    }
    function fileMenu(x, y, full, name) {
      showCtx(x, y, [
        { label: 'Open', icon: 'folder', action: () => openItem(full, name) },
        { label: 'Rename', icon: 'txt', action: async () => { const nn = await askText({ title: 'Rename', label: 'New name', value: name }); if (nn && nn !== name) { FS.rename(full, nn); render(); } } },
        { label: 'Delete', icon: 'txt', action: () => { FS.remove(full); render(); notify('File Explorer', `Deleted ${name}`, 'explorer'); } },
        { sep: true },
        { label: 'Properties', icon: 'settings', action: () => { const n = FS.get(full) || {}; notify(name, `${n.type === 'folder' ? 'Folder' : (n.kind || 'file')} · ${(n.content || '').length} bytes`, 'explorer'); } }
      ]);
    }
    $('[data-act="up"]', body).onclick = () => go(FS.parentPath(path) || '/');
    $('[data-act="refresh"]', body).onclick = () => render();
    $('[data-act="new"]', body).onclick = e => {
      const r = e.currentTarget.getBoundingClientRect();
      showCtx(r.left, r.bottom + 4, [
        { label: 'Folder', icon: 'folder', action: () => { const n = FS.unique(path, 'New folder'); FS.mkdir(FS.norm(path + '/' + n)); render(); } },
        { label: 'Text document', icon: 'txt', action: () => { const n = FS.unique(path, 'New document.txt'); FS.writeFile(FS.norm(path + '/' + n), ''); render(); } }
      ]);
    };
    $$('.ex-side button', body).forEach(b => b.onclick = () => go(b.dataset.p));
    filesEl.oncontextmenu = e => {
      e.preventDefault();
      showCtx(e.clientX, e.clientY, [
        { label: 'New folder', icon: 'folder', action: () => { const n = FS.unique(path, 'New folder'); FS.mkdir(FS.norm(path + '/' + n)); render(); } },
        { label: 'New text document', icon: 'txt', action: () => { const n = FS.unique(path, 'New document.txt'); FS.writeFile(FS.norm(path + '/' + n), ''); render(); } }
      ]);
    };
    render();
    win.explorerGo = go;
  },
  reopen(win, opts) { if (opts.path && win.explorerGo) win.explorerGo(opts.path); }
};

/* ================= Notepad ================= */
Apps.notepad = {
  name: 'Notepad', nameAr: 'المفكرة', icon: 'notepad', size: [720, 520], kw: 'text editor write notes',
  mount(body, win, opts = {}) {
    let path = opts.path || null;
    let dirty = false;
    body.innerHTML = `<div class="app" style="padding:0">
      <div class="np-menu">
        <button data-m="new">New</button>
        <button data-m="open">Open</button>
        <button data-m="save">Save</button>
        <button data-m="saveas">Save as</button>
        <button data-m="wrap">Word wrap</button>
        <div class="sp" style="flex:1"></div>
        <button data-m="download">Download</button>
      </div>
      <textarea class="np-area wrap" spellcheck="false" placeholder="Type something…"></textarea>
      <div class="np-status"><span class="p"></span><span class="pos">Ln 1, Col 1</span><span class="ch">0 characters</span></div>
    </div>`;
    const ta = $('textarea', body), pos = $('.pos', body), ch = $('.ch', body), pathEl = $('.p', body);
    function setTitle() { WM.setTitle(win, (dirty ? '• ' : '') + (path ? path.split('/').pop() : 'Untitled') + ' - Notepad'); }
    function load(p) {
      const n = FS.get(p);
      if (!n || n.type !== 'file') { notify('Notepad', 'File not found: ' + p, 'notepad'); return; }
      path = p; ta.value = n.content || ''; dirty = false; touchRecent(p); refresh(); setTitle();
    }
    function refresh() {
      const v = ta.value;
      const upto = v.slice(0, ta.selectionStart);
      const lines = upto.split('\n');
      pos.textContent = `Ln ${lines.length}, Col ${lines[lines.length - 1].length + 1}`;
      ch.textContent = `${v.length} characters`;
      pathEl.textContent = path || 'Untitled';
    }
    async function save(saveAs) {
      let p = path;
      if (!p || saveAs) {
        p = await askText({ title: 'Save as', label: 'File path', value: path || '/Documents/Untitled.txt', okLabel: 'Save' });
        if (!p) return;
        p = FS.norm(p);
        if (!FS.dir(FS.parentPath(p))) { notify('Notepad', 'Folder does not exist: ' + FS.parentPath(p), 'notepad'); return; }
      }
      FS.writeFile(p, ta.value);
      path = p; dirty = false; touchRecent(p); refresh(); setTitle();
      notify('Notepad', 'Saved to ' + p, 'notepad');
    }
    function pickFile() {
      const files = [];
      FS.walk((n, p) => { if (n.type === 'file') files.push({ n, p }); });
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:9;padding:16px';
      overlay.innerHTML = `<div style="background:var(--surface-solid);border:1px solid var(--border);border-radius:10px;width:min(440px,100%);max-height:80%;display:flex;flex-direction:column;overflow:hidden">
        <div style="padding:12px 14px;font-size:12.5px;font-weight:600;border-bottom:1px solid var(--border)">Open file</div>
        <div class="scroll" style="padding:6px">${files.map((f, i) => `<button class="srow" data-i="${i}" style="width:100%">${icon('txt')}<span class="t">${esc(f.n.name)}</span><span class="s">${esc(f.p)}</span></button>`).join('') || '<div class="empty-note">No files yet</div>'}</div>
        <div style="padding:10px 14px;border-top:1px solid var(--border);text-align:right"><button class="btn ghost" data-close>Cancel</button></div>
      </div>`;
      body.appendChild(overlay);
      overlay.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { load(files[+b.dataset.i].p); overlay.remove(); });
      overlay.querySelector('[data-close]').onclick = () => overlay.remove();
    }
    ta.addEventListener('input', () => { dirty = true; refresh(); setTitle(); });
    ta.addEventListener('keyup', refresh);
    ta.addEventListener('click', refresh);
    ta.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(false); } });
    body.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      const m = b.dataset.m;
      if (m === 'new') { path = null; ta.value = ''; dirty = false; refresh(); setTitle(); }
      if (m === 'open') pickFile();
      if (m === 'save') save(false);
      if (m === 'saveas') save(true);
      if (m === 'wrap') { ta.classList.toggle('wrap'); }
      if (m === 'download') {
        const blob = new Blob([ta.value], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (path ? path.split('/').pop() : 'Untitled.txt');
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
    });
    if (path) load(path); else { refresh(); setTitle(); }
    win.onClose = () => { if (dirty && ta.value.trim()) { FS.writeFile('/Documents/' + (path ? path.split('/').pop() : 'Unsaved note ' + new Date().toLocaleTimeString('en-GB') + '.txt'), ta.value); } };
  }
};

/* ================= Calculator ================= */
Apps.calc = {
  name: 'Calculator', nameAr: 'الحاسبة', icon: 'calc', size: [330, 500], kw: 'math numbers', single: true,
  mount(body, win) {
    let cur = '0', prev = null, op = null, fresh = true, expr = '';
    body.innerHTML = `<div class="calc">
      <div class="calc-disp"><div class="calc-expr"></div><div class="calc-out">0</div></div>
      <div class="calc-mem"><button data-k="mc">MC</button><button data-k="mr">MR</button><button data-k="m+">M+</button><button data-k="m-">M−</button><button data-k="ms">MS</button></div>
      <div class="calc-keys">
        <button class="fn" data-k="%">%</button><button class="fn" data-k="ce">CE</button><button class="fn" data-k="c">C</button><button class="fn" data-k="back">⌫</button>
        <button class="fn" data-k="inv">1/x</button><button class="fn" data-k="sq">x²</button><button class="fn" data-k="sqrt">√x</button><button class="fn" data-k="/">÷</button>
        <button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="fn" data-k="*">×</button>
        <button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="fn" data-k="-">−</button>
        <button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="fn" data-k="+">+</button>
        <button class="fn" data-k="neg">±</button><button data-k="0">0</button><button data-k=".">.</button><button class="eq" data-k="=">=</button>
      </div></div>`;
    const out = $('.calc-out', body), exp = $('.calc-expr', body);
    let mem = 0;
    const fmt = n => {
      if (!isFinite(n)) return 'Cannot divide by zero';
      const s = Math.abs(n) >= 1e12 || (Math.abs(n) < 1e-9 && n !== 0) ? n.toExponential(8) : String(Math.round(n * 1e10) / 1e10);
      return s;
    };
    function draw() { out.textContent = cur; exp.textContent = expr; }
    function num(d) {
      if (fresh) { cur = d === '.' ? '0.' : d; fresh = false; }
      else {
        if (d === '.' && cur.includes('.')) return;
        cur = cur === '0' && d !== '.' ? d : cur + d;
      }
      draw();
    }
    function calc(a, b, o) {
      a = parseFloat(a); b = parseFloat(b);
      switch (o) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return b === 0 ? NaN : a / b; }
      return b;
    }
    function key(k) {
      if (/^[0-9]$/.test(k) || k === '.') return num(k);
      if (['+', '-', '*', '/'].includes(k)) {
        if (op && !fresh) { cur = fmt(calc(prev, cur, op)); }
        prev = parseFloat(cur); op = k; fresh = true;
        expr = `${fmt(prev)} ${k === '*' ? '×' : k === '/' ? '÷' : k} `;
        draw(); return;
      }
      if (k === '=') {
        if (op) {
          const r = calc(prev, cur, op);
          expr = `${fmt(prev)} ${op === '*' ? '×' : op === '/' ? '÷' : op} ${cur} =`;
          cur = fmt(r); op = null; prev = null; fresh = true; draw();
        }
        return;
      }
      if (k === 'c') { cur = '0'; prev = null; op = null; fresh = true; expr = ''; draw(); return; }
      if (k === 'ce') { cur = '0'; fresh = true; draw(); return; }
      if (k === 'back') { cur = cur.length > 1 ? cur.slice(0, -1) : '0'; draw(); return; }
      if (k === 'neg') { cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur; draw(); return; }
      if (k === '%') { cur = fmt(parseFloat(cur) / 100); fresh = true; draw(); return; }
      if (k === 'sqrt') { cur = fmt(Math.sqrt(parseFloat(cur))); fresh = true; draw(); return; }
      if (k === 'sq') { cur = fmt(Math.pow(parseFloat(cur), 2)); fresh = true; draw(); return; }
      if (k === 'inv') { cur = fmt(1 / parseFloat(cur)); fresh = true; draw(); return; }
      if (k === 'mc') { mem = 0; notify('Calculator', 'Memory cleared', 'calc'); return; }
      if (k === 'mr') { cur = fmt(mem); fresh = true; draw(); return; }
      if (k === 'm+') { mem += parseFloat(cur); notify('Calculator', 'Memory: ' + fmt(mem), 'calc'); return; }
      if (k === 'm-') { mem -= parseFloat(cur); notify('Calculator', 'Memory: ' + fmt(mem), 'calc'); return; }
      if (k === 'ms') { mem = parseFloat(cur); notify('Calculator', 'Stored ' + cur, 'calc'); return; }
    }
    body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => key(b.dataset.k));
    win.el.addEventListener('keydown', e => {
      const m = { Enter: '=', Escape: 'c', Backspace: 'back', '%': '%' };
      if (/^[0-9.]$/.test(e.key)) { key(e.key); e.preventDefault(); }
      else if (['+', '-', '*', '/'].includes(e.key)) { key(e.key); e.preventDefault(); }
      else if (m[e.key]) { key(m[e.key]); e.preventDefault(); }
    });
    win.el.tabIndex = 0;
    draw();
  }
};

/* ================= Settings ================= */
Apps.settings = {
  name: 'Settings', nameAr: 'الإعدادات', icon: 'settings', size: [860, 600], kw: 'personalize wallpaper theme system about', single: true,
  mount(body, win, opts = {}) {
    let page = opts.page || 'system';
    body.innerHTML = `<div class="set">
      <div class="set-nav">
        <button data-p="system">${icon('thispc')}<span class="lbl">System</span></button>
        <button data-p="personalization">${icon('photos')}<span class="lbl">Personalization</span></button>
        <button data-p="apps">${icon('store')}<span class="lbl">Apps</span></button>
        <button data-p="time">${icon('clock')}<span class="lbl">Time &amp; language</span></button>
        <button data-p="storage">${icon('thispc')}<span class="lbl">Storage</span></button>
        <button data-p="network">${icon('browser')}<span class="lbl">Network</span></button>
        <button data-p="bluetooth">${icon('media')}<span class="lbl">Bluetooth</span></button>
        <button data-p="accounts">${icon('users')}<span class="lbl">Accounts</span></button>
        <button data-p="privacy">${icon('settings')}<span class="lbl">Privacy</span></button>
        <button data-p="about">${icon('settings')}<span class="lbl">About</span></button>
      </div>
      <div class="set-main"></div></div>`;
    const main = $('.set-main', body);
    function nav() {
      $$('.set-nav button', body).forEach(b => {
        b.classList.toggle('on', b.dataset.p === page);
        b.onclick = () => { page = b.dataset.p; nav(); render(); };
      });
    }
    const fmtSize = b => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB'
      : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB'
        : b >= 1024 ? (b / 1024).toFixed(1) + ' KB' : b + ' B';
    async function render() {
      nav();
      if (page === 'system') {
        const bat = navigator.getBattery ? await navigator.getBattery().catch(() => null) : null;
        let storage = '';
        if (navigator.storage && navigator.storage.estimate) {
          try { const e = await navigator.storage.estimate(); storage = `${(e.usage / 1024).toFixed(0)} KB used of ${(e.quota / 1048576).toFixed(0)} MB`; } catch (err) { }
        }
        main.innerHTML = `<h2 class="set-h">System</h2><div class="set-sub">Display, sound, notifications, power</div>
          <div class="set-row"><div class="grow"><b>Display</b><p>${innerWidth} × ${innerHeight} · ${devicePixelRatio.toFixed(2)}x pixel ratio · ${innerWidth < 720 ? 'phone layout' : 'desktop layout'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Battery</b><p>${bat ? `${Math.round(bat.level * 100)}%${bat.charging ? ' — charging' : ''}` : 'Not reported by this browser'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Network</b><p>${navigator.onLine ? 'Connected' : 'Offline'}${navigator.connection && navigator.connection.effectiveType ? ' · ' + navigator.connection.effectiveType : ''}</p></div></div>
          <div class="set-row"><div class="grow"><b>Storage</b><p>${storage || 'Not reported'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Dark mode</b><p>Switch the whole desktop between light and dark</p></div><button class="toggle ${State.theme === 'dark' ? 'on' : ''}" data-t="theme"></button></div>
          <div class="set-row"><div class="grow"><b>Sound</b><p>Media player volume</p></div><input type="range" class="rng" id="setVol" min="0" max="100" value="${Math.round((window.MEDIA_VOL ?? 0.7) * 100)}"></div>`;
        $('[data-t="theme"]', main).onclick = () => { setTheme(State.theme === 'dark' ? 'light' : 'dark'); render(); };
        $('#setVol', main).oninput = e => { window.MEDIA_VOL = e.target.value / 100; };
      }
      if (page === 'personalization') {
        const accents = ['#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#64748b'];
        main.innerHTML = `<h2 class="set-h">Personalization</h2><div class="set-sub">Background, colors, taskbar</div>
          <h3 class="sec">Background</h3>
          <div class="wp-grid">${Object.keys(WALLS).map(k => `<button class="wp-th ${State.wallpaper === k ? 'on' : ''}" data-w="${k}" style="background:${WALLS[k]}"><span>${k}</span></button>`).join('')}</div>
          <h3 class="sec">Accent color</h3>
          <div class="swatches">${accents.map(c => `<button class="sw ${State.accent === c ? 'on' : ''}" data-a="${c}" style="background:${c}"></button>`).join('')}</div>
          <h3 class="sec">Taskbar</h3>
          <div class="set-row"><div class="grow"><b>Alignment</b><p>Where the taskbar icons sit</p></div>
            <div class="seg"><button data-al="center" class="${State.taskbarAlign === 'center' ? 'on' : ''}">Center</button><button data-al="left" class="${State.taskbarAlign === 'left' ? 'on' : ''}">Left</button></div></div>
          <div class="set-row"><div class="grow"><b>Desktop icons</b><p>${State.desktop.length} shortcuts on the desktop</p></div><button class="btn ghost" data-reset-desk>Reset</button></div>`;
        $$('[data-w]', main).forEach(b => b.onclick = () => { setWallpaper(b.dataset.w); render(); });
        $$('[data-a]', main).forEach(b => b.onclick = () => { setAccent(b.dataset.a); render(); });
        $$('[data-al]', main).forEach(b => b.onclick = () => { State.taskbarAlign = b.dataset.al; saveState(); applyLook(); render(); });
        $('[data-reset-desk]', main).onclick = () => { State.desktop = DEF_STATE.desktop.slice(); saveState(); renderDesktopIcons(); render(); };
      }
      if (page === 'apps') {
        main.innerHTML = `<h2 class="set-h">Apps</h2><div class="set-sub">Installed applications</div>
          ${appList().sort((a, b) => Apps[a].name.localeCompare(Apps[b].name)).map(id => `<div class="set-row">${icon(Apps[id].icon)}<div class="grow"><b>${esc(Apps[id].name)}</b><p>${esc(Apps[id].kw || '')}</p></div><button class="btn ghost" data-open="${id}">Open</button></div>`).join('')}`;
        $$('[data-open]', main).forEach(b => b.onclick = () => WM.open(b.dataset.open));
      }
      if (page === 'time') {
        const zones = ['Africa/Cairo', 'Europe/London', 'America/New_York', 'Asia/Tokyo', 'Asia/Dubai'];
        main.innerHTML = `<h2 class="set-h">Time &amp; language</h2><div class="set-sub">Clocks follow your device time zone: ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</div>
          <div class="set-row"><div class="grow"><b>Current date and time</b><p>${tzLongDate()} · ${tzTime(new Date())} (Africa/Cairo)</p></div></div>
          <div class="set-row"><div class="grow"><b>Language</b><p>${esc(navigator.language)}</p></div></div>
          ${zones.map(z => `<div class="set-row"><div class="grow"><b>${z.split('/')[1].replace('_', ' ')}</b><p>${z}</p></div><span style="font-variant-numeric:tabular-nums">${new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date())}</span></div>`).join('')}`;
      }
      if (page === 'storage') {
        let usage = null, quota = null;
        if (navigator.storage && navigator.storage.estimate) {
          try { const e = await navigator.storage.estimate(); usage = e.usage; quota = e.quota; } catch (err) { }
        }
        let files = 0, folders = 0, bytes = 0;
        FS.walk(n => { if (n.type === 'file') { files++; bytes += new Blob([n.content || '']).size; } else folders++; });
        main.innerHTML = `<h2 class="set-h">Storage</h2><div class="set-sub">Space used by NOVA's own files</div>
          <div class="set-row"><div class="grow"><b>NOVA files</b><p>${files} files · ${folders} folders · ${fmtSize(bytes)}</p></div></div>
          <div class="set-row"><div class="grow"><b>Storage for this site</b><p>${usage != null ? fmtSize(usage) + ' used of ' + fmtSize(quota) + ' the browser allows' : 'This browser does not report storage usage'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Device drive</b><p>A web page cannot read the drive it runs on. NOVA's files live in this browser's storage for this site, not on the drive directly.</p></div></div>`;
      }
      if (page === 'network') {
        const c = navigator.connection || {};
        main.innerHTML = `<h2 class="set-h">Network</h2><div class="set-sub">Reported by the browser</div>
          <div class="set-row"><div class="grow"><b>Connection</b><p>${navigator.onLine ? 'Online' : 'Offline'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Type</b><p>${c.effectiveType || 'Not reported by this browser'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Downlink</b><p>${c.downlink ? c.downlink + ' Mb/s (browser estimate)' : 'Not reported by this browser'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Round-trip time</b><p>${c.rtt ? c.rtt + ' ms (browser estimate)' : 'Not reported by this browser'}</p></div></div>`;
      }
      if (page === 'bluetooth') {
        const has = !!navigator.bluetooth;
        main.innerHTML = `<h2 class="set-h">Bluetooth</h2><div class="set-sub">What a web app is allowed to see</div>
          <div class="set-row"><div class="grow"><b>Bluetooth for web pages</b><p>${has ? 'Available in this browser' : 'Not exposed to web pages in this browser'}</p></div></div>
          <div class="set-row"><div class="grow"><b>Devices</b><p>${has ? 'NOVA does not pair devices: a web page can only talk to a device you pick for it, and cannot change the system Bluetooth settings.' : 'NOVA cannot see or change Bluetooth devices here; the browser does not provide it.'}</p></div></div>`;
      }
      if (page === 'accounts') {
        main.innerHTML = `<h2 class="set-h">Accounts</h2><div class="set-sub">This device</div>
          <div class="set-row"><div class="grow"><b>Youssef</b><p>Local account · no password · signs in with a tap on the lock screen</p></div></div>
          <div class="set-row"><div class="grow"><b>Lock the desktop now</b><p>The lock screen comes back and waits for a tap</p></div><button class="btn" id="setLockNow">Lock</button></div>
          <div class="set-row"><div class="grow"><b>Sign-in options</b><p>A web page cannot read or change your Apple or Google account, so NOVA keeps its own local profile.</p></div></div>`;
        $('#setLockNow', main).onclick = () => lockNow();
      }
      if (page === 'privacy') {
        const keys = [];
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.indexOf('nova.') === 0) keys.push({ k, kb: ((localStorage.getItem(k) || '').length / 1024).toFixed(1) });
          }
        } catch (e) { }
        main.innerHTML = `<h2 class="set-h">Privacy</h2><div class="set-sub">What NOVA keeps on this device</div>
          <div class="set-row"><div class="grow"><b>Everything stays on this device</b><p>Files, settings and search history live in this browser's storage. Nothing is uploaded anywhere.</p></div></div>
          ${keys.map(x => `<div class="set-row"><div class="grow"><b>${esc(x.k)}</b><p>${x.kb} KB</p></div></div>`).join('')}
          <div class="set-row"><div class="grow"><b>Search history</b><p>Your last searches, kept on this device</p></div><button class="btn ghost" id="setClearHist">Clear</button></div>
          <div class="set-row"><div class="grow"><b>Network use</b><p>Only the weather widget and web pages you open in the browser leave the device.</p></div></div>`;
        const clr = $('#setClearHist', main);
        if (clr) clr.onclick = () => { try { localStorage.removeItem('nova.ultimate.history'); } catch (e) { } notify('Privacy', 'Search history cleared', 'settings'); };
      }
      if (page === 'about') {
        main.innerHTML = `<h2 class="set-h">About</h2><div class="set-sub">Device specifications</div>
          <div class="set-row"><div class="grow"><b>Device name</b><p>NOVA-PHONE</p></div></div>
          <div class="set-row"><div class="grow"><b>Processor</b><p>${navigator.hardwareConcurrency || 4} logical cores · ${esc(navigator.platform || 'mobile')}</p></div></div>
          <div class="set-row"><div class="grow"><b>Memory</b><p>${performance.memory ? (performance.memory.jsHeapSizeLimit / 1048576).toFixed(0) + ' MB heap limit' : 'Not reported'}</p></div></div>
          <div class="set-row"><div class="grow"><b>System type</b><p>64-bit operating system, web runtime</p></div></div>
          <div class="set-row"><div class="grow"><b>Browser</b><p style="word-break:break-word">${esc(navigator.userAgent)}</p></div></div>
          <div class="set-row"><div class="grow"><b>Version</b><p>NOVA Desktop 1.0 · build ${new Date().toISOString().slice(0, 10)}</p></div></div>`;
      }
    }
    nav(); render();
  }
};

/* ================= Browser ================= */
Apps.browser = {
  name: 'Browser', nameAr: 'المتصفح', icon: 'browser', size: [1000, 660], kw: 'internet web edge chrome surf',
  mount(body, win) {
    const tabs = [{ id: 1, title: 'New tab', url: '' }];
    let active = 1;
    body.innerHTML = `<div class="br">
      <div class="br-tabs"></div>
      <div class="br-bar">
        <button data-b="back"><svg viewBox="0 0 24 24" class="ic"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button data-b="fwd"><svg viewBox="0 0 24 24" class="ic"><path d="M9 5l7 7-7 7"/></svg></button>
        <button data-b="reload"><svg viewBox="0 0 24 24" class="ic"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg></button>
        <div class="br-url"><input id="urlIn" placeholder="Search or enter web address" autocomplete="off" spellcheck="false"></div>
        <button data-b="ext"><svg viewBox="0 0 24 24" class="ic"><path d="M14 4h6v6"/><path d="M20 4l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></button>
        <button data-b="newtab"><svg viewBox="0 0 24 24" class="ic"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>
      <div class="br-view"></div>
    </div>`;
    const view = $('.br-view', body), tabsEl = $('.br-tabs', body), urlIn = $('#urlIn', body);
    const history = {};
    function startPage() {
      return `<div class="br-start"><h2>Where to?</h2><p>Type an address above, or pick a shortcut.</p>
        <div class="br-short">
          ${[['Bing', 'https://www.bing.com', 'browser'], ['Wikipedia', 'https://en.wikipedia.org', 'txt'], ['Open-Meteo', 'https://open-meteo.com', 'weather'], ['GitHub', 'https://github.com', 'terminal'], ['Example', 'https://example.com', 'browser'], ['Images', 'https://picsum.photos', 'photos']]
          .map(([n, u, i]) => `<a href="${u}" data-go="${u}">${icon(i)}${n}</a>`).join('')}
        </div>
        <p style="margin-top:18px;opacity:.6;font-size:11px">Note: many sites refuse to load inside another page. When that happens, use the open-in-new-tab button.</p>
      </div>`;
    }
    function drawTabs() {
      tabsEl.innerHTML = tabs.map(t => `<button class="br-tab ${t.id === active ? 'on' : ''}" data-t="${t.id}">${icon('browser')}<span>${esc(t.title)}</span><span class="x" data-x="${t.id}">×</span></button>`).join('');
      tabsEl.querySelectorAll('[data-t]').forEach(b => b.onclick = e => {
        if (e.target.dataset.x) { closeTab(+e.target.dataset.x); return; }
        active = +b.dataset.t; drawTabs(); renderTab();
      });
    }
    function closeTab(id) {
      if (tabs.length === 1) { tabs[0] = { id: tabs[0].id, title: 'New tab', url: '' }; active = tabs[0].id; }
      else { const i = tabs.findIndex(t => t.id === id); tabs.splice(i, 1); active = tabs[Math.max(0, i - 1)].id; }
      drawTabs(); renderTab();
    }
    function renderTab() {
      const t = tabs.find(x => x.id === active);
      if (!t) return;
      urlIn.value = t.url;
      view.innerHTML = '';
      if (!t.url) {
        view.innerHTML = startPage();
        view.querySelectorAll('[data-go]').forEach(a => a.onclick = e => { e.preventDefault(); navigate(a.dataset.go); });
        return;
      }
      const frame = document.createElement('iframe');
      frame.setAttribute('referrerpolicy', 'no-referrer');
      frame.src = t.url;
      const fb = document.createElement('div');
      fb.className = 'br-fallback';
      fb.innerHTML = `<div>This site did not load inside the browser window.</div>
        <div class="muted" style="font-size:12px">Some sites block being embedded. You can open it in a real tab instead.</div>
        <button class="btn" data-open-tab>Open in new tab</button>`;
      fb.querySelector('[data-open-tab]').onclick = () => window.open(t.url, '_blank', 'noopener');
      view.appendChild(frame); view.appendChild(fb);
      let loaded = false;
      frame.onload = () => { loaded = true; };
      setTimeout(() => { if (!loaded) fb.style.display = 'flex'; }, 3500);
      try { t.title = new URL(t.url).hostname.replace('www.', ''); } catch (e) { t.title = t.url; }
      drawTabs(); WM.setTitle(win, t.title + ' - Browser');
    }
    function navigate(input) {
      let url = input.trim();
      if (!url) return;
      if (!/^[a-z]+:\/\//i.test(url)) {
        if (/^[\w-]+(\.[\w-]+)+/.test(url)) url = 'https://' + url;
        else url = 'https://www.bing.com/search?q=' + encodeURIComponent(url);
      }
      const t = tabs.find(x => x.id === active);
      t.url = url; renderTab();
    }
    $('[data-b="back"]', body).onclick = () => notify('Browser', 'No back history in this session', 'browser');
    $('[data-b="fwd"]', body).onclick = () => notify('Browser', 'No forward history', 'browser');
    $('[data-b="reload"]', body).onclick = () => renderTab();
    $('[data-b="ext"]', body).onclick = () => { const t = tabs.find(x => x.id === active); if (t && t.url) window.open(t.url, '_blank', 'noopener'); };
    $('[data-b="newtab"]', body).onclick = () => { const id = Math.max(...tabs.map(t => t.id)) + 1; tabs.push({ id, title: 'New tab', url: '' }); active = id; drawTabs(); renderTab(); };
    urlIn.addEventListener('keydown', e => { if (e.key === 'Enter') { navigate(urlIn.value); urlIn.blur(); } });
    drawTabs(); renderTab();
  }
};

/* ================= Terminal ================= */
Apps.terminal = {
  name: 'Terminal', nameAr: 'الطرفية', icon: 'terminal', size: [760, 480], kw: 'command shell console powershell',
  mount(body, win, opts = {}) {
    let cwd = opts.cwd || '/';
    const hist = []; let hi = -1;
    body.innerHTML = `<div class="term"><div class="out"></div>
      <div class="term-in"><span class="ps">PS ${esc(cwd)}&gt;&nbsp;</span><input autocomplete="off" spellcheck="false" autocapitalize="off"></div></div>`;
    const term = $('.term', body), out = $('.out', body), inp = $('input', body), ps = $('.ps', body);
    const print = (html, cls = '') => { const d = document.createElement('div'); d.className = 'ln ' + cls; d.innerHTML = html; out.appendChild(d); term.scrollTop = term.scrollHeight; };
    const setPs = () => { ps.textContent = `PS ${cwd}> `; };
    print('<span class="dim">NOVA Terminal — type <b>help</b> for commands.</span>');
    const resolve = p => {
      if (!p) return cwd;
      if (p.startsWith('/')) return FS.norm(p);
      return FS.norm(cwd + '/' + p);
    };
    const commands = {
      help() {
        print('Available commands:');
        print('  <b>ls</b> [path]         list files');
        print('  <b>cd</b> &lt;path&gt;        change directory (use .. to go up)');
        print('  <b>cat</b> &lt;file&gt;        print a text file');
        print('  <b>mkdir</b> &lt;name&gt;      create a folder');
        print('  <b>touch</b> &lt;name&gt;      create an empty file');
        print('  <b>echo</b> text &gt; file  write text to a file');
        print('  <b>rm</b> &lt;name&gt;         delete a file or folder');
        print('  <b>pwd</b> · <b>date</b> · <b>whoami</b> · <b>clear</b>');
        print('  <b>open</b> &lt;app&gt;        launch an app (explorer, notepad, calc, settings, browser, paint, photos, clock, media, store, taskmgr, weather)');
        print('  <b>apps</b> · <b>calc</b> &lt;expr&gt; · <b>weather</b> · <b>neofetch</b>');
        print('  <b>theme</b> dark|light · <b>wallpaper</b> &lt;name&gt;');
      },
      ls(a) {
        const p = resolve(a[0]);
        const d = FS.dir(p);
        if (!d) { print('Path not found: ' + esc(p), 'err'); return; }
        const items = (d.children || []).slice().sort((x, y) => (x.type === y.type ? x.name.localeCompare(y.name) : x.type === 'folder' ? -1 : 1));
        if (!items.length) { print('<span class="dim">(empty)</span>'); return; }
        items.forEach(it => print(`${it.type === 'folder' ? '<span style="color:#3b9dff">d</span>' : '-'} ${esc(it.name)}${it.type === 'folder' ? '/' : ''}`));
      },
      cd(a) {
        if (!a[0] || a[0] === '~' || a[0] === '/') { cwd = '/'; setPs(); return; }
        if (a[0] === '..') { cwd = FS.parentPath(cwd) || '/'; setPs(); return; }
        const p = resolve(a[0]);
        if (FS.dir(p)) { cwd = p; setPs(); } else print('Directory not found: ' + esc(a[0]), 'err');
      },
      cat(a) {
        const p = resolve(a[0]); const n = FS.get(p);
        if (!n || n.type !== 'file') { print('File not found: ' + esc(a[0] || ''), 'err'); return; }
        print(esc(n.content || '').replace(/\n/g, '<br>'));
      },
      mkdir(a) { if (!a[0]) return print('Usage: mkdir <name>', 'err'); FS.mkdir(resolve(a[0])); print('Created folder ' + esc(a[0])); },
      touch(a) { if (!a[0]) return print('Usage: touch <name>', 'err'); FS.writeFile(resolve(a[0]), ''); print('Created ' + esc(a[0])); },
      rm(a) { if (!a[0]) return print('Usage: rm <name>', 'err'); FS.remove(resolve(a[0])) ? print('Deleted ' + esc(a[0])) : print('Not found', 'err'); },
      pwd() { print(cwd); },
      date() { print(tzLongDate() + ' · ' + tzTime(new Date(), true) + ' (Africa/Cairo)'); },
      whoami() { print('youssef'); },
      clear() { out.innerHTML = ''; },
      apps() { print(appList().join(', ')); },
      open(a) {
        const id = a[0];
        if (Apps[id]) { WM.open(id); print('Launched ' + Apps[id].name); }
        else print('Unknown app: ' + esc(id || '') + '. Try: apps', 'err');
      },
      calc(a) {
        const expr = a.join(' ');
        try { const v = Function('"use strict";return (' + expr.replace(/[^0-9+\-*/().%\s]/g, '') + ')')(); print(expr + ' = <b>' + v + '</b>'); }
        catch (e) { print('Bad expression', 'err'); }
      },
      theme(a) { setTheme(a[0] === 'light' ? 'light' : 'dark'); print('Theme: ' + State.theme); },
      wallpaper(a) { if (WALLS[a[0]]) { setWallpaper(a[0]); print('Wallpaper: ' + a[0]); } else print('Options: ' + Object.keys(WALLS).join(', '), 'err'); },
      neofetch() {
        print(`<span style="color:#3b9dff">        NOVA Desktop</span>`);
        print('  OS      NOVA Desktop 1.0 (web runtime)');
        print('  Shell   nova-sh');
        print('  Uptime  ' + Math.round(performance.now() / 1000) + 's');
        print('  Cores   ' + (navigator.hardwareConcurrency || '?'));
        print('  Screen  ' + innerWidth + 'x' + innerHeight);
        print('  Theme   ' + State.theme + ' · ' + State.wallpaper);
      },
      async weather() {
        print('<span class="dim">Fetching…</span>');
        const w = await fetchCairoWeather();
        if (!w) return print('Network unavailable', 'err');
        print(`Cairo: ${w.temp}°C, wind ${w.wind} km/h, humidity ${w.humidity}%`);
      },
      ip() { print('Online: ' + navigator.onLine + ' · ' + (navigator.connection ? navigator.connection.effectiveType : 'unknown') + ' · tz ' + Intl.DateTimeFormat().resolvedOptions().timeZone); }
    };
    function run(line) {
      const raw = line.trim();
      print(`<span class="ps">PS ${esc(cwd)}&gt;</span> ${esc(line)}`);
      if (!raw) return;
      hist.push(raw); hi = hist.length;
      const redirect = raw.match(/^echo\s+(.+?)\s*>\s*(\S+)$/);
      if (redirect) {
        const text = redirect[1].replace(/^["']|["']$/g, '');
        FS.writeFile(resolve(redirect[2]), text + '\n');
        print('Wrote ' + esc(redirect[2]));
        return;
      }
      const [cmd, ...args] = raw.split(/\s+/);
      const fn = commands[cmd.toLowerCase()];
      if (fn) { try { fn(args); } catch (e) { print('Error: ' + esc(e.message), 'err'); } }
      else print(`'${esc(cmd)}' is not recognized. Type help.`, 'err');
    }
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { run(inp.value); inp.value = ''; }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) { hi--; inp.value = hist[hi] || ''; } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length - 1) { hi++; inp.value = hist[hi] || ''; } else { hi = hist.length; inp.value = ''; } }
      else if (e.key === 'Tab') { e.preventDefault(); }
    });
    term.addEventListener('click', () => { if (!getSelection().toString()) inp.focus(); });
    setTimeout(() => { if (!COARSE) inp.focus(); }, 120);
  }
};

/* ================= This PC (Explorer shortcut) ================= */
Apps.thispc = {
  name: 'This PC', nameAr: 'الكمبيوتر', icon: 'thispc', size: [900, 580], kw: 'computer files drives',
  mount(body, win, opts = {}) { Apps.explorer.mount(body, win, Object.assign({ path: '/' }, opts)); }
};
