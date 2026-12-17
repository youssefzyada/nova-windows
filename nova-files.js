/* ============================================================
   NOVA Desktop v27.23 — Files
   A real file manager for the user's own files, stored on the device in the
   Origin Private File System (OPFS). Nothing is uploaded anywhere.
   Other apps can save into it: NOVA_FILES.save(blob, name) / saveFromUrl(url, name)
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_FILES) return;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtSize = n => {
    if (n == null) return '';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  };
  const fmtDate = t => new Date(t).toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
  const ext = name => (String(name).split('.').pop() || '').toLowerCase();
  const kindOf = name => {
    const e = ext(name);
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'].includes(e)) return 'image';
    if (['txt', 'md', 'json', 'js', 'css', 'html', 'csv', 'log', 'xml'].includes(e)) return 'text';
    if (e === 'pdf') return 'pdf';
    if (['mp4', 'webm', 'mov', 'mkv'].includes(e)) return 'video';
    if (['mp3', 'wav', 'ogg', 'm4a'].includes(e)) return 'audio';
    if (['zip', 'rar', '7z', 'gz'].includes(e)) return 'archive';
    return 'file';
  };

  const root = () => navigator.storage.getDirectory();

  async function dirAt(pathParts, create) {
    let d = await root();
    for (const part of pathParts) d = await d.getDirectoryHandle(part, { create: !!create });
    return d;
  }

  async function listDir(parts) {
    const d = await dirAt(parts, false);
    const out = [];
    for await (const [name, handle] of d.entries()) {
      if (handle.kind === 'directory') { out.push({ name, dir: true }); continue; }
      let size = 0, mod = 0;
      try { const f = await handle.getFile(); size = f.size; mod = f.lastModified; } catch (e) {}
      out.push({ name, dir: false, size, mod });
    }
    out.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : (a.dir ? -1 : 1)));
    return out;
  }

  async function writeFile(parts, name, blob) {
    const d = await dirAt(parts, true);
    const h = await d.getFileHandle(name, { create: true });
    const w = await h.createWritable();
    await w.write(blob);
    await w.close();
  }

  async function readFile(parts, name) {
    const d = await dirAt(parts, false);
    const h = await d.getFileHandle(name);
    return h.getFile();
  }

  async function removeEntry(parts, name, isDir) {
    const d = await dirAt(parts, false);
    await d.removeEntry(name, { recursive: !!isDir });
  }

  const ICONS = {
    image: '<path d="M4 5h16v14H4z"/><path d="M4 15l4.5-4.5 4 4L16 11l4 4"/><circle cx="9" cy="9" r="1.4"/>',
    text: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9.5 12h6M9.5 15.5h6"/>',
    pdf: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
    video: '<path d="M4 6h11v12H4z"/><path d="M15 10l5-3v10l-5-3"/>',
    audio: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    archive: '<path d="M4 6h16v13H4z"/><path d="M4 10h16"/><path d="M11 13h2"/>',
    file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
    folder: '<path d="M3 6h6l2 2h10v11H3z"/>'
  };
  const svg = (k, cls) => '<svg viewBox="0 0 24 24" class="' + (cls || 'nf-ic') + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[k] || ICONS.file) + '</svg>';

  function mount(body, win) {
    let path = [];
    let sel = null;
    let previewUrl = null;

    body.innerHTML = ''
      + '<div class="nf">'
      + '  <div class="nf-bar">'
      + '    <button class="nf-btn" data-a="up" title="Up">Up</button>'
      + '    <div class="nf-crumbs" id="nfCrumbs"></div>'
      + '    <span class="nf-spacer"></span>'
      + '    <button class="nf-btn" data-a="newfolder" title="New folder">New folder</button>'
      + '    <button class="nf-btn" data-a="upload" title="Upload files">Upload</button>'
      + '    <input type="file" id="nfInput" multiple hidden>'
      + '    <button class="nf-btn" data-a="refresh" title="Refresh">Refresh</button>'
      + '  </div>'
      + '  <div class="nf-body">'
      + '    <div class="nf-list" id="nfList"></div>'
      + '    <div class="nf-prev" id="nfPrev"><div class="nf-empty">Pick a file to look at it.<br><span>Files stay on this device.</span></div></div>'
      + '  </div>'
      + '  <div class="nf-foot"><span id="nfCount"></span><span class="nf-spacer"></span><span id="nfUsage"></span></div>'
      + '</div>';

    const listEl = body.querySelector('#nfList');
    const prevEl = body.querySelector('#nfPrev');
    const crumbsEl = body.querySelector('#nfCrumbs');
    const inputEl = body.querySelector('#nfInput');

    const crumbs = () => {
      let h = '<button class="nf-crumb" data-p="">Files</button>';
      path.forEach((p, i) => { h += '<span class="nf-sep">/</span><button class="nf-crumb" data-p="' + i + '">' + esc(p) + '</button>'; });
      crumbsEl.innerHTML = h;
      crumbsEl.querySelectorAll('.nf-crumb').forEach(b => b.onclick = () => {
        const i = b.dataset.p;
        path = i === '' ? [] : path.slice(0, +i + 1);
        sel = null; render();
      });
    };

    const usage = async () => {
      try {
        const est = await navigator.storage.estimate();
        body.querySelector('#nfUsage').textContent = fmtSize(est.usage || 0) + ' used of ' + fmtSize(est.quota || 0);
      } catch (e) { body.querySelector('#nfUsage').textContent = ''; }
    };

    async function render() {
      crumbs();
      let items = [];
      try { items = await listDir(path); }
      catch (e) { listEl.innerHTML = '<div class="nf-empty">Could not read the folder.<br><span>' + esc(String(e.message || e)) + '</span></div>'; return; }
      body.querySelector('#nfCount').textContent = items.length + (items.length === 1 ? ' item' : ' items');
      if (!items.length) {
        listEl.innerHTML = '<div class="nf-empty">Nothing here yet.<br><span>Use Upload, or drag files into this window.</span></div>';
        usage();
        return;
      }
      listEl.innerHTML = items.map((it, i) => {
        const k = it.dir ? 'folder' : kindOf(it.name);
        return '<button class="nf-row' + (sel === it.name ? ' on' : '') + '" data-i="' + i + '">'
          + svg(k, 'nf-ic' + (it.dir ? ' dir' : ''))
          + '<span class="nf-name">' + esc(it.name) + '</span>'
          + '<span class="nf-meta">' + (it.dir ? 'folder' : fmtSize(it.size)) + '</span>'
          + '<span class="nf-meta">' + (it.mod ? fmtDate(it.mod) : '') + '</span>'
          + '</button>';
      }).join('');
      listEl.querySelectorAll('.nf-row').forEach(row => {
        const it = items[+row.dataset.i];
        row.onclick = () => { if (it.dir) { path = path.concat(it.name); sel = null; render(); } else { sel = it.name; render(); open(it); } };
      });
      usage();
    }

    async function open(it) {
      const k = kindOf(it.name);
      if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
      try {
        const f = await readFile(path, it.name);
        if (k === 'image') {
          previewUrl = URL.createObjectURL(f);
          prevEl.innerHTML = '<img class="nf-img" src="' + previewUrl + '" alt=""><div class="nf-pinfo"><b>' + esc(it.name) + '</b><span>' + fmtSize(f.size) + '</span></div>';
        } else if (k === 'text') {
          const t = await f.text();
          prevEl.innerHTML = '<div class="nf-pinfo"><b>' + esc(it.name) + '</b><span>' + fmtSize(f.size) + '</span></div>'
            + '<pre class="nf-text">' + esc(t.slice(0, 20000)) + '</pre>';
        } else if (k === 'pdf' || k === 'video' || k === 'audio') {
          previewUrl = URL.createObjectURL(f);
          const tag = k === 'pdf' ? '<iframe class="nf-frame" src="' + previewUrl + '"></iframe>'
            : (k === 'video' ? '<video class="nf-frame" src="' + previewUrl + '" controls></video>'
              : '<audio src="' + previewUrl + '" controls style="width:100%;margin:8px 0"></audio>');
          prevEl.innerHTML = '<div class="nf-pinfo"><b>' + esc(it.name) + '</b><span>' + fmtSize(f.size) + '</span></div>' + tag;
        } else {
          prevEl.innerHTML = '<div class="nf-pinfo"><b>' + esc(it.name) + '</b><span>' + fmtSize(f.size) + '</span></div>'
            + '<div class="nf-empty">No preview for this type.<br><span>You can download it.</span></div>';
        }
        const acts = document.createElement('div');
        acts.className = 'nf-pacts';
        acts.innerHTML = '<button class="nf-btn" data-x="dl">Download</button>'
          + '<button class="nf-btn" data-x="ren">Rename</button>'
          + '<button class="nf-btn danger" data-x="del">Delete</button>';
        prevEl.appendChild(acts);
        acts.querySelector('[data-x="dl"]').onclick = async () => {
          const file = await readFile(path, it.name);
          const a = document.createElement('a');
          a.href = URL.createObjectURL(file);
          a.download = it.name;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        };
        acts.querySelector('[data-x="ren"]').onclick = async () => {
          const nn = prompt('New name', it.name);
          if (!nn || nn === it.name) return;
          const blob = await readFile(path, it.name);
          await writeFile(path, nn, blob);
          await removeEntry(path, it.name, false);
          sel = nn; render();
        };
        acts.querySelector('[data-x="del"]').onclick = async () => {
          if (!confirm('Delete ' + it.name + '?')) return;
          await removeEntry(path, it.name, false);
          sel = null;
          prevEl.innerHTML = '<div class="nf-empty">Deleted.<br><span>Files stay on this device.</span></div>';
          render();
        };
      } catch (e) {
        prevEl.innerHTML = '<div class="nf-empty">Could not open that file.<br><span>' + esc(String(e.message || e)) + '</span></div>';
      }
    }

    const upload = async files => {
      if (!files || !files.length) return;
      let n = 0;
      for (const f of files) {
        try { await writeFile(path, f.name, f); n++; } catch (e) {}
      }
      if (n) render();
      if (n < files.length) alert('Saved ' + n + ' of ' + files.length + ' files.');
    };

    body.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
      const a = b.dataset.a;
      if (a === 'up') { path = path.slice(0, -1); sel = null; render(); }
      if (a === 'refresh') render();
      if (a === 'upload') inputEl.click();
      if (a === 'newfolder') {
        const nn = prompt('Folder name');
        if (!nn) return;
        try { await dirAt(path.concat(nn), true); render(); } catch (e) { alert('Could not create the folder.'); }
      }
    });
    inputEl.onchange = async () => { await upload(Array.from(inputEl.files || [])); inputEl.value = ''; };

    body.addEventListener('dragover', e => { e.preventDefault(); body.classList.add('nf-drop'); });
    body.addEventListener('dragleave', () => body.classList.remove('nf-drop'));
    body.addEventListener('drop', async e => {
      e.preventDefault(); body.classList.remove('nf-drop');
      await upload(Array.from((e.dataTransfer && e.dataTransfer.files) || []));
    });

    if (win) win.onClose = () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
    render();
  }

  const fileIcon = '<path d="M3 6h6l2 2h10v11H3z"/>';

  const register = () => {
    if (typeof Apps === 'undefined') { setTimeout(register, 200); return; }
    try { if (typeof ICONS !== 'undefined' && !ICONS.files) ICONS.files = { svg: fileIcon }; } catch (e) {}
    Apps.files = { name: 'Files', icon: 'files', size: [940, 640], kw: 'files documents photos storage manager folder upload download', mount };

    window.NOVA_FILES = {
      async save(blob, name, dir) {
        await writeFile(dir || [], name || ('file-' + Date.now()), blob);
        return name;
      },
      async saveFromUrl(url, name) {
        const r = await fetch(url);
        if (!r.ok) throw new Error('http ' + r.status);
        const blob = await r.blob();
        const nm = name || decodeURIComponent((url.split('/').pop() || 'download').split('?')[0]) || 'download';
        await writeFile([], nm, blob);
        return nm;
      },
      async list(dir) { return listDir(dir || []); },
      open() { try { WM.open('files'); } catch (e) {} }
    };

    try {
      if (typeof State !== 'undefined') {
        State.desktop = State.desktop || [];
        if (State.desktop.indexOf('files') < 0) State.desktop.splice(1, 0, 'files');
        if (typeof saveState === 'function') saveState();
        if (typeof renderDesktop === 'function') renderDesktop();
      }
    } catch (e) {}
  };
  register();
})();
