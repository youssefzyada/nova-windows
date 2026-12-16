/* ============================================================
   Apps part 2: Paint, Photos, Clock, Media player, Store,
   Weather, Task Manager, Snake, Minesweeper, Sticky notes
   ============================================================ */

/* ================= Paint ================= */
Apps.paint = {
  name: 'Paint', icon: 'paint', size: [880, 620], kw: 'draw image canvas sketch',
  mount(body, win) {
    const colors = ['#000000', '#ffffff', '#e81123', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#78716c', '#0ea5e9'];
    body.innerHTML = `<div class="pt">
      <div class="pt-tools">
        <button data-tool="pen" class="on" title="Brush"><svg viewBox="0 0 24 24" class="ic"><path d="M4 20s2-1 3-3 2-3 4-3 3 1 5-1 3-5 3-5-3 1-6 1-5-1-7 1-2 5-2 7z"/></svg></button>
        <button data-tool="eraser" title="Eraser"><svg viewBox="0 0 24 24" class="ic"><path d="M4 16l8-8 6 6-4 4H6z"/><path d="M9 21h11"/></svg></button>
        <input type="range" class="rng" id="size" min="1" max="40" value="4">
        <div class="pt-colors">${colors.map((c, i) => `<button class="pt-sw ${i === 0 ? 'on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
        <input type="color" id="pick" value="#000000" style="width:26px;height:26px;border:0;background:none">
        <div style="flex:1"></div>
        <button data-act="undo" title="Undo"><svg viewBox="0 0 24 24" class="ic"><path d="M9 7L4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 0 12"/></svg></button>
        <button data-act="clear" title="Clear"><svg viewBox="0 0 24 24" class="ic"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
        <button data-act="save" title="Save PNG"><svg viewBox="0 0 24 24" class="ic"><path d="M12 4v10M8 11l4 4 4-4"/><path d="M4 18v2h16v-2"/></svg></button>
      </div>
      <div class="pt-canvas-wrap"><canvas width="900" height="600"></canvas></div></div>`;
    const cv = $('canvas', body), ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    let color = '#000000', size = 4, tool = 'pen', drawing = false, last = null;
    const undoStack = [];
    const snap = () => { try { undoStack.push(ctx.getImageData(0, 0, cv.width, cv.height)); if (undoStack.length > 12) undoStack.shift(); } catch (e) { } };
    const pos = e => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) };
    };
    cv.addEventListener('pointerdown', e => {
      drawing = true; snap(); last = pos(e); cv.setPointerCapture(e.pointerId);
      ctx.strokeStyle = tool === 'eraser' ? '#fff' : color;
      ctx.lineWidth = tool === 'eraser' ? size * 2.4 : size;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(last.x + .1, last.y); ctx.stroke();
    });
    cv.addEventListener('pointermove', e => {
      if (!drawing) return;
      const p = pos(e);
      ctx.strokeStyle = tool === 'eraser' ? '#fff' : color;
      ctx.lineWidth = tool === 'eraser' ? size * 2.4 : size;
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    });
    ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => { drawing = false; }));
    $$('[data-tool]', body).forEach(b => b.onclick = () => { tool = b.dataset.tool; $$('[data-tool]', body).forEach(o => o.classList.toggle('on', o === b)); });
    $$('[data-c]', body).forEach(b => b.onclick = () => { color = b.dataset.c; $('#pick', body).value = color; $$('[data-c]', body).forEach(o => o.classList.toggle('on', o === b)); tool = 'pen'; $$('[data-tool]', body).forEach(o => o.classList.toggle('on', o.dataset.tool === 'pen')); });
    $('#size', body).oninput = e => size = +e.target.value;
    $('#pick', body).oninput = e => { color = e.target.value; };
    $('[data-act="undo"]', body).onclick = () => { const s = undoStack.pop(); if (s) ctx.putImageData(s, 0, 0); };
    $('[data-act="clear"]', body).onclick = () => { snap(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); };
    $('[data-act="save"]', body).onclick = () => {
      const a = document.createElement('a');
      a.href = cv.toDataURL('image/png'); a.download = 'drawing.png'; a.click();
      const small = document.createElement('canvas'); small.width = 480; small.height = 320;
      small.getContext('2d').drawImage(cv, 0, 0, 480, 320);
      const name = FS.unique('/Pictures', 'Drawing ' + new Date().toLocaleTimeString('en-GB').replace(/:/g, '-') + '.jpg');
      FS.writeFile('/Pictures/' + name, small.toDataURL('image/jpeg', 0.6), 'img');
      notify('Paint', 'Saved ' + name + ' to Pictures and downloaded a PNG', 'paint');
    };
  }
};

/* ================= Photos ================= */
Apps.photos = {
  name: 'Photos', icon: 'photos', size: [900, 620], kw: 'pictures gallery images',
  mount(body, win, opts = {}) {
    const seeds = ['nova1', 'nova2', 'nova3', 'nova4', 'nova5', 'nova6', 'nova7', 'nova8', 'nova9', 'nova10', 'nova11', 'nova12'];
    let items = seeds.map(s => ({ src: `https://picsum.photos/seed/${s}/600/450`, full: `https://picsum.photos/seed/${s}/1400/1000`, name: s }));
    const local = FS.list('/Pictures').filter(f => f.type === 'file' && f.kind === 'img');
    items = [...local.map(f => ({ src: f.content, full: f.content, name: f.name })), ...items];
    let idx = 0, viewing = !!opts.path;
    if (opts.path) { const i = items.findIndex(x => x.name === opts.path.split('/').pop()); idx = i < 0 ? 0 : i; }
    body.innerHTML = `<div class="app" style="padding:0">
      <div class="app-bar"><button class="tb-action" data-act="back" style="display:none">‹ Library</button><div class="sp"></div><span class="muted" style="font-size:11.5px" id="cnt"></span></div>
      <div class="ph-grid"></div>
      <div class="ph-view" style="display:none"><img><button class="ph-nav" style="left:10px" data-nav="-1">‹</button><button class="ph-nav" style="right:10px" data-nav="1">›</button></div>
    </div>`;
    const grid = $('.ph-grid', body), viewEl = $('.ph-view', body), img = $('img', viewEl), cnt = $('#cnt', body), back = $('[data-act="back"]', body);
    grid.innerHTML = items.map((it, i) => `<button class="ph-item" data-i="${i}"><img loading="lazy" src="${it.src}" alt=""></button>`).join('');
    cnt.textContent = items.length + ' photos';
    grid.querySelectorAll('[data-i]').forEach(b => b.onclick = () => show(+b.dataset.i));
    function show(i) {
      idx = (i + items.length) % items.length;
      img.src = items[idx].full; viewing = true;
      grid.style.display = 'none'; viewEl.style.display = 'grid'; back.style.display = '';
      cnt.textContent = items[idx].name + ' · ' + (idx + 1) + '/' + items.length;
      WM.setTitle(win, items[idx].name + ' - Photos');
    }
    function library() {
      viewing = false; grid.style.display = ''; viewEl.style.display = 'none'; back.style.display = 'none';
      cnt.textContent = items.length + ' photos'; WM.setTitle(win, 'Photos');
    }
    back.onclick = library;
    viewEl.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => show(idx + +b.dataset.nav));
    win.el.addEventListener('keydown', e => {
      if (!viewing) return;
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    if (viewing) show(idx);
  }
};

/* ================= Clock ================= */
Apps.clock = {
  name: 'Clock', icon: 'clock', size: [520, 560], kw: 'time stopwatch timer alarm',
  mount(body, win) {
    body.innerHTML = `<div class="ck">
      <div class="ck-tabs"><button class="on" data-t="clock">Clock</button><button data-t="stop">Stopwatch</button><button data-t="timer">Timer</button></div>
      <div class="ck-body"></div></div>`;
    const bodyEl = $('.ck-body', body);
    let tab = 'clock', iv = null;
    function clear() { if (iv) { clearInterval(iv); iv = null; } }
    function drawClock() {
      const zones = [['Cairo', 'Africa/Cairo'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['Tokyo', 'Asia/Tokyo'], ['Dubai', 'Asia/Dubai']];
      bodyEl.innerHTML = `<div class="ck-big">${tzTime(new Date(), true)}</div>
        <div class="ck-date">${tzLongDate()} · Africa/Cairo</div>
        <div class="ck-world">${zones.map(([n, z]) => `<div class="ck-city"><b>${n}</b><span>${new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())}</span><i>${z.split('/')[1].replace('_', ' ')}</i></div>`).join('')}</div>`;
    }
    let swT = 0, swRun = false, swStart = 0, laps = [];
    function drawStop() {
      bodyEl.innerHTML = `<div class="ck-big" id="sw">00:00.00</div>
        <div class="ck-ctrl"><button class="btn" id="swT">${swRun ? 'Stop' : 'Start'}</button><button class="btn ghost" id="swL">Lap</button><button class="btn ghost" id="swR">Reset</button></div>
        <div class="ck-laps" id="laps">${laps.map((l, i) => `<div><span>Lap ${laps.length - i}</span><span>${l}</span></div>`).join('')}</div>`;
      const upd = () => {
        const ms = swT + (swRun ? performance.now() - swStart : 0);
        const el = $('#sw', bodyEl); if (!el) return;
        el.textContent = `${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)}.${pad(Math.floor(ms / 10) % 100)}`;
      };
      $('#swT', bodyEl).onclick = () => {
        if (swRun) { swT += performance.now() - swStart; swRun = false; }
        else { swStart = performance.now(); swRun = true; }
        drawStop();
      };
      $('#swL', bodyEl).onclick = () => {
        const ms = swT + (swRun ? performance.now() - swStart : 0);
        laps.unshift(`${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)}.${pad(Math.floor(ms / 10) % 100)}`);
        drawStop();
      };
      $('#swR', bodyEl).onclick = () => { swT = 0; swRun = false; laps = []; drawStop(); };
      clear(); iv = setInterval(upd, 40); upd();
    }
    let tmLeft = 0, tmRun = false, tmEnd = 0;
    function beep() {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        [0, .18, .36].forEach(t => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.frequency.value = 880; o.connect(g); g.connect(ac.destination);
          g.gain.setValueAtTime(.25, ac.currentTime + t);
          g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t + .15);
          o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .16);
        });
      } catch (e) { }
    }
    function drawTimer() {
      bodyEl.innerHTML = `<div class="ck-big" id="tm">${fmtMs(tmLeft)}</div>
        <div class="ck-ctrl"><button class="btn ghost" data-add="60">+1 min</button><button class="btn ghost" data-add="300">+5 min</button><button class="btn" id="tmT">${tmRun ? 'Pause' : 'Start'}</button><button class="btn ghost" id="tmR">Reset</button></div>
        <div class="muted" style="text-align:center;font-size:11.5px;margin-top:12px">Countdown plays a tone when it reaches zero.</div>`;
      bodyEl.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { tmLeft += +b.dataset.add * 1000; drawTimer(); });
      $('#tmT', bodyEl).onclick = () => {
        if (tmRun) { tmLeft = Math.max(0, tmEnd - Date.now()); tmRun = false; clear(); }
        else if (tmLeft > 0) { tmEnd = Date.now() + tmLeft; tmRun = true; tickTimer(); }
        drawTimer();
      };
      $('#tmR', bodyEl).onclick = () => { tmRun = false; tmLeft = 0; clear(); drawTimer(); };
    }
    function fmtMs(ms) {
      const s = Math.max(0, Math.ceil(ms / 1000));
      return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
    }
    function tickTimer() {
      clear();
      iv = setInterval(() => {
        const left = tmEnd - Date.now();
        const el = $('#tm', bodyEl);
        if (el) el.textContent = fmtMs(left);
        if (left <= 0) { clear(); tmRun = false; beep(); notify('Clock', 'Timer finished', 'clock'); drawTimer(); }
      }, 200);
    }
    $$('.ck-tabs button', body).forEach(b => b.onclick = () => {
      tab = b.dataset.t; clear();
      $$('.ck-tabs button', body).forEach(o => o.classList.toggle('on', o === b));
      if (tab === 'clock') { drawClock(); iv = setInterval(drawClock, 1000); }
      if (tab === 'stop') drawStop();
      if (tab === 'timer') drawTimer();
    });
    drawClock(); iv = setInterval(drawClock, 1000);
    // without this the 1s (and 40ms stopwatch) interval kept running after the
    // window closed, piling up a new one on every open
    win.onClose = () => clear();
  }
};

/* ================= Media player ================= */
const TRACKS = [
  { name: 'Neon Drive', artist: 'NOVA Sessions', bpm: 112, root: 45, seq: [0, 3, 7, 10, 7, 3, 0, -2, 0, 3, 7, 12, 10, 7, 3, 0] },
  { name: 'Soft Rain', artist: 'NOVA Sessions', bpm: 84, root: 40, seq: [0, 2, 4, 7, 4, 2, 0, -3, 0, 2, 4, 9, 7, 4, 2, 0] },
  { name: 'Night Circuit', artist: 'NOVA Sessions', bpm: 128, root: 43, seq: [0, 5, 7, 12, 7, 5, 0, 3, 0, 5, 8, 12, 10, 8, 5, 0] }
];
let AC = null, MD = { playing: false, idx: 0, start: 0, loop: 0, timer: null, gain: null, analyser: null };
window.MEDIA_VOL = window.MEDIA_VOL ?? 0.7;
function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
Apps.media = {
  name: 'Media player', icon: 'media', size: [420, 600], kw: 'music audio sound play',
  mount(body, win) {
    body.innerHTML = `<div class="md">
      <div class="md-art"><canvas></canvas></div>
      <div class="md-info"><b id="mTitle">—</b><span id="mArtist">NOVA Sessions</span></div>
      <div class="md-bar"><small id="mCur">0:00</small><div class="track"><div class="fill" id="mFill"></div></div><small id="mDur">0:00</small></div>
      <div class="md-ctrl">
        <button data-c="prev"><svg viewBox="0 0 24 24" class="ic"><path d="M18 6v12L9 12z"/><path d="M6 6v12"/></svg></button>
        <button class="play" data-c="play"><svg viewBox="0 0 24 24" class="ic" id="mIcon"><path d="M8 5l11 7-11 7z"/></svg></button>
        <button data-c="next"><svg viewBox="0 0 24 24" class="ic"><path d="M6 6v12l9-6z"/><path d="M18 6v12"/></svg></button>
      </div>
      <div class="md-list">${TRACKS.map((t, i) => `<button data-t="${i}">${icon('media')}<span>${esc(t.name)}</span><span style="margin-left:auto;opacity:.6">${t.bpm} BPM</span></button>`).join('')}</div>
    </div>`;
    const cv = $('canvas', body), c2 = cv.getContext('2d');
    const title = $('#mTitle', body), fill = $('#mFill', body), cur = $('#mCur', body), dur = $('#mDur', body), iconEl = $('#mIcon', body);
    function audio() {
      if (!AC) {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        MD.gain = AC.createGain(); MD.gain.gain.value = window.MEDIA_VOL;
        MD.analyser = AC.createAnalyser(); MD.analyser.fftSize = 128;
        MD.gain.connect(MD.analyser); MD.analyser.connect(AC.destination);
      }
      if (AC.state === 'suspended') AC.resume();
      return AC;
    }
    function scheduleLoop(i) {
      const t = TRACKS[i], ac = audio(), step = 60 / t.bpm / 2, start = ac.currentTime + .05;
      MD.loop = t.seq.length * step;
      MD.start = start;
      t.seq.forEach((n, k) => {
        if (n === 0 && k % 4 !== 0) return;
        const at = start + k * step;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = k % 8 === 0 ? 'sawtooth' : 'triangle';
        o.frequency.value = midiToFreq(t.root + 12 + n);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(k % 4 === 0 ? .22 : .12, at + .02);
        g.gain.exponentialRampToValueAtTime(.0001, at + step * 1.6);
        o.connect(g); g.connect(MD.gain); o.start(at); o.stop(at + step * 1.8);
        const b = ac.createOscillator(), bg = ac.createGain();
        b.type = 'sine'; b.frequency.value = midiToFreq(t.root - 12 + (k % 4 === 0 ? 0 : 7));
        bg.gain.setValueAtTime(0.0001, at); bg.gain.exponentialRampToValueAtTime(.18, at + .03);
        bg.gain.exponentialRampToValueAtTime(.0001, at + step * 2);
        b.connect(bg); bg.connect(MD.gain); b.start(at); b.stop(at + step * 2.2);
      });
      clearTimeout(MD.timer);
      MD.timer = setTimeout(() => { if (MD.playing) scheduleLoop(i); }, Math.max(200, (MD.loop - .25) * 1000));
    }
    function setPlaying(on) {
      MD.playing = on;
      iconEl.innerHTML = on ? '<path d="M8 5v14M16 5v14"/>' : '<path d="M8 5l11 7-11 7z"/>';
      if (on) scheduleLoop(MD.idx); else { clearTimeout(MD.timer); if (MD.gain) { try { AC.close(); } catch (e) { } AC = null; } }
    }
    function select(i) {
      MD.idx = (i + TRACKS.length) % TRACKS.length;
      title.textContent = TRACKS[MD.idx].name;
      $$('[data-t]', body).forEach(b => b.classList.toggle('on', +b.dataset.t === MD.idx));
      dur.textContent = Math.round(TRACKS[MD.idx].seq.length * (60 / TRACKS[MD.idx].bpm / 2) * 8) + 's loop';
      if (MD.playing) { clearTimeout(MD.timer); if (MD.gain) { try { AC.close(); } catch (e) { } AC = null; } scheduleLoop(MD.idx); }
    }
    $$('[data-c]', body).forEach(b => b.onclick = () => {
      const c = b.dataset.c;
      if (c === 'play') setPlaying(!MD.playing);
      if (c === 'next') select(MD.idx + 1);
      if (c === 'prev') select(MD.idx - 1);
    });
    $$('[data-t]', body).forEach(b => b.onclick = () => { select(+b.dataset.t); if (!MD.playing) setPlaying(true); });
    select(0);
    let raf;
    function draw() {
      const w = cv.width = cv.clientWidth || 300, h = cv.height = cv.clientHeight || 200;
      c2.clearRect(0, 0, w, h);
      let data = null;
      if (MD.analyser) { data = new Uint8Array(MD.analyser.frequencyBinCount); MD.analyser.getByteFrequencyData(data); }
      const bars = 36, bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const v = data ? data[i % data.length] / 255 : (Math.sin(Date.now() / 600 + i) * .1 + .08);
        const bh = Math.max(2, v * h * .8);
        const grd = c2.createLinearGradient(0, h - bh, 0, h);
        grd.addColorStop(0, State.accent); grd.addColorStop(1, 'rgba(255,255,255,.05)');
        c2.fillStyle = grd;
        c2.fillRect(i * bw + bw * .18, h - bh, bw * .64, bh);
      }
      if (MD.playing && AC) {
        const el = AC.currentTime - MD.start;
        const total = MD.loop * 8;
        cur.textContent = Math.floor(el / 60) + ':' + pad(Math.floor(el % 60));
        fill.style.width = ((el % total) / total * 100) + '%';
      }
      raf = requestAnimationFrame(draw);
    }
    draw();
    win.onClose = () => { cancelAnimationFrame(raf); clearTimeout(MD.timer); MD.playing = false; if (AC) { try { AC.close(); } catch (e) { } AC = null; } };
  }
};

/* ================= Microsoft Store ================= */
const STORE_APPS = [
  { id: 'weather', name: 'Weather', desc: 'Live forecast for Cairo and any city, from open-meteo.com.', icon: 'weather' },
  { id: 'snake', name: 'Snake', desc: 'Classic arcade game. Swipe or arrow keys.', icon: 'snake' },
  { id: 'mines', name: 'Minesweeper', desc: 'Clear the field without hitting a mine.', icon: 'mines' },
  { id: 'notes', name: 'Sticky notes', desc: 'Quick notes that stay on your desktop.', icon: 'notes' },
  { id: 'taskmgr', name: 'Task manager', desc: 'See what is running, memory and frame rate.', icon: 'taskmgr' }
];
Apps.store = {
  name: 'Store', icon: 'store', size: [820, 580], kw: 'install apps download', single: true,
  mount(body, win) {
    function draw() {
      body.innerHTML = `<div class="app" style="padding:0">
        <div class="app-bar"><b style="font-size:13px">Store</b><div class="sp"></div><span class="muted" style="font-size:11.5px">${STORE_APPS.filter(a => State.installed.includes(a.id)).length} installed</span></div>
        <div class="st-grid">${STORE_APPS.map(a => {
        const inst = State.installed.includes(a.id);
        return `<div class="st-card"><div class="top">${icon(a.icon)}<b>${esc(a.name)}</b></div><p>${esc(a.desc)}</p>
            <button data-i="${a.id}" class="${inst ? 'inst' : ''}">${inst ? 'Installed · Open' : 'Install'}</button></div>`;
      }).join('')}</div></div>`;
      body.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        const id = b.dataset.i;
        if (State.installed.includes(id)) { WM.open(id); return; }
        State.installed.push(id);
        if (!State.pinned.includes(id)) State.pinned.push(id);
        saveState(); renderTaskbar(); renderDesktopIcons();
        notify('Store', Apps[id].name + ' installed', Apps[id].icon);
        draw();
      });
    }
    draw();
  }
};

/* ================= Weather ================= */
Apps.weather = {
  name: 'Weather', icon: 'weather', size: [560, 620], kw: 'forecast temperature rain',
  mount(body, win) {
    let place = { name: 'Cairo', lat: 30.0444, lon: 31.2357 };
    const codeText = c => {
      if (c === 0) return 'Clear sky';
      if (c <= 2) return 'Partly cloudy';
      if (c === 3) return 'Overcast';
      if (c <= 48) return 'Fog';
      if (c <= 57) return 'Drizzle';
      if (c <= 67) return 'Rain';
      if (c <= 77) return 'Snow';
      if (c <= 82) return 'Showers';
      if (c <= 86) return 'Snow showers';
      return 'Thunderstorm';
    };
    body.innerHTML = `<div class="wx">
      <div class="row" style="gap:6px;margin-bottom:14px">
        <input class="inp" id="city" placeholder="Search a city" value="" style="flex:1">
        <button class="btn ghost" id="go">Search</button>
      </div>
      <div class="wx-body"><div class="muted">Loading live weather…</div></div>
    </div>`;
    const wrap = $('.wx-body', body);
    async function load() {
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;
        const r = await fetch(u); const j = await r.json();
        const c = j.current;
        const hours = j.hourly.time.map((t, i) => ({ t, temp: j.hourly.temperature_2m[i], code: j.hourly.weather_code[i] }))
          .filter(h => new Date(h.t) >= new Date()).slice(0, 12);
        wrap.innerHTML = `
          <div class="wx-now"><div><div class="wx-city">${esc(place.name)}</div><div class="wx-temp">${Math.round(c.temperature_2m)}°</div>
            <div style="font-size:12px;opacity:.85">${codeText(c.weather_code)}</div></div>
            <div class="wx-meta">Feels like ${Math.round(c.apparent_temperature)}°<br>Humidity ${c.relative_humidity_2m}%<br>Wind ${Math.round(c.wind_speed_10m)} km/h</div></div>
          <div class="wx-hours">${hours.map(h => `<div class="wx-hour"><div>${new Date(h.t).getHours()}:00</div><b>${Math.round(h.temp)}°</b><div style="font-size:10px;opacity:.75">${codeText(h.code).split(' ')[0]}</div></div>`).join('')}</div>
          <div style="margin-top:16px">${j.daily.time.map((d, i) => `<div class="wx-day"><span class="d">${new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}</span>
            <span style="flex:1;opacity:.8;font-size:11px">${codeText(j.daily.weather_code[i])}</span>
            <span class="r">${Math.round(j.daily.temperature_2m_min[i])}° / <b>${Math.round(j.daily.temperature_2m_max[i])}°</b></span></div>`).join('')}</div>
          <div class="muted" style="font-size:10.5px;margin-top:10px">Live data from open-meteo.com · updated ${new Date().toLocaleTimeString('en-GB')}</div>`;
        WM.setTitle(win, place.name + ' - Weather');
      } catch (e) {
        wrap.innerHTML = `<div class="muted">Could not reach the weather service. Check the connection and try again.</div>`;
      }
    }
    async function search() {
      const q = $('#city', body).value.trim();
      if (!q) return;
      try {
        const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`);
        const j = await r.json();
        if (!j.results || !j.results.length) { notify('Weather', 'City not found: ' + q, 'weather'); return; }
        const c = j.results[0];
        place = { name: c.name + (c.country ? ', ' + c.country : ''), lat: c.latitude, lon: c.longitude };
        load();
      } catch (e) { notify('Weather', 'Search failed', 'weather'); }
    }
    $('#go', body).onclick = search;
    $('#city', body).addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
    load();
  }
};

/* ================= Task manager ================= */
Apps.taskmgr = {
  name: 'Task manager', icon: 'taskmgr', size: [760, 540], kw: 'processes performance cpu memory', single: true,
  mount(body, win) {
    const startedAt = performance.now();
    let fps = 0, lastFrame = performance.now(), frameCount = 0, raf = 0;
    body.innerHTML = `<div class="tm">
      <div class="tm-head">
        <div class="tm-stat"><b id="sCpu">N/A</b><span>Host CPU · unavailable in browser</span></div>
        <div class="tm-stat"><b id="sMem">—</b><span>Browser JS heap · when supported</span></div>
        <div class="tm-stat"><b id="sFps">—</b><span>Shell frame rate</span></div>
        <div class="tm-stat"><b id="sUp">—</b><span>Session uptime</span></div>
      </div>
      <div class="tm-toolbar"><div><b>Apps running in NOVA</b><span class="muted" id="tmCount"> — </span></div><button class="btn" id="tmRefresh" type="button">Refresh</button></div>
      <div class="tm-table"><div class="tm-row head"><span>Application</span><span>Status</span><span>Kind</span><span>Memory</span></div><div class="rows"></div></div>
      <div class="tm-footnote">NOVA is running inside your web browser. Browser security does not expose real Windows CPU usage or per-process memory, so unavailable values are not estimated.</div>
    </div>`;
    const rows = $('.rows', body);
    function frame() {
      frameCount++;
      const now = performance.now();
      if (now - lastFrame >= 1000) {
        fps = Math.round(frameCount * 1000 / (now - lastFrame));
        frameCount = 0; lastFrame = now;
      }
      raf = requestAnimationFrame(frame);
    }
    frame();
    function draw() {
      const heap = performance.memory && Number.isFinite(performance.memory.usedJSHeapSize)
        ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} MB` : 'Unavailable';
      $('#sMem', body).textContent = heap;
      $('#sFps', body).textContent = `${fps || '—'} fps`;
      const elapsed = Math.floor((performance.now() - startedAt) / 1000);
      const hours = Math.floor(elapsed / 3600), minutes = Math.floor((elapsed % 3600) / 60), seconds = elapsed % 60;
      $('#sUp', body).textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
      const windows = WM.wins.map(w => ({
        name: w.title, icon: (Apps[w.appId] || {}).icon || 'folder',
        status: w.min ? 'Minimized' : 'Running', kind: 'NOVA app'
      }));
      const services = [
        { name: 'NOVA Desktop Shell', icon: 'settings', status: 'Running', kind: 'System' },
        { name: 'Virtual File System', icon: 'explorer', status: 'Ready', kind: 'System' },
        { name: 'Window Manager', icon: 'thispc', status: 'Running', kind: 'System' }
      ];
      const all = [...windows, ...services];
      $('#tmCount', body).textContent = `${all.length} entries`;
      rows.innerHTML = all.map(p => `<div class="tm-row"><span class="nm">${icon(p.icon)}<span>${esc(p.name)}</span></span><span class="muted">${p.status}</span><span>${p.kind}</span><span>Shared browser</span></div>`).join('');
    }
    $('#tmRefresh', body).addEventListener('click', draw);
    draw();
    const iv = setInterval(draw, 1000);
    win.onClose = () => { clearInterval(iv); cancelAnimationFrame(raf); };
  }
};

/* ================= Snake ================= */
Apps.snake = {
  name: 'Snake', icon: 'snake', size: [420, 520], kw: 'game arcade play',
  mount(body, win) {
    body.innerHTML = `<div class="sn"><div class="hud"><span>Score <b id="sc">0</b></span><span>Best <b id="bs">0</b></span></div>
      <canvas width="330" height="330"></canvas>
      <div class="muted" style="font-size:11.5px">Swipe or use arrow keys</div>
      <button class="btn" id="restart">Restart</button></div>`;
    const cv = $('canvas', body), ctx = cv.getContext('2d');
    const N = 15, S = cv.width / N;
    let snake, dir, food, score, best = +(localStorage.getItem('nova.snake.best') || 0), alive, iv;
    $('#bs', body).textContent = best;
    function reset() {
      snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
      dir = { x: 1, y: 0 }; score = 0; alive = true;
      $('#sc', body).textContent = 0;
      placeFood(); draw();
      clearInterval(iv); iv = setInterval(step, 130);
    }
    function placeFood() {
      do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
      while (snake.some(s => s.x === food.x && s.y === food.y));
    }
    function step() {
      if (!alive) return;
      const head = { x: (snake[0].x + dir.x + N) % N, y: (snake[0].y + dir.y + N) % N };
      if (snake.some(s => s.x === head.x && s.y === head.y)) return over();
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10; $('#sc', body).textContent = score; placeFood();
        if (score > best) { best = score; localStorage.setItem('nova.snake.best', best); $('#bs', body).textContent = best; }
      } else snake.pop();
      draw();
    }
    function over() {
      alive = false; clearInterval(iv);
      ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff'; ctx.font = '600 18px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Game over', cv.width / 2, cv.height / 2 - 8);
      ctx.font = '13px system-ui'; ctx.fillText('Score ' + score, cv.width / 2, cv.height / 2 + 18);
    }
    function draw() {
      ctx.fillStyle = '#0e1a2e'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#22c55e';
      snake.forEach((s, i) => { ctx.globalAlpha = i === 0 ? 1 : .75; ctx.fillRect(s.x * S + 2, s.y * S + 2, S - 4, S - 4); });
      ctx.globalAlpha = 1; ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(food.x * S + S / 2, food.y * S + S / 2, S / 2 - 3, 0, 7); ctx.fill();
    }
    const turn = (dx, dy) => { if (dx === -dir.x && dy === -dir.y) return; dir = { x: dx, y: dy }; };
    win.el.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { turn(0, -1); e.preventDefault(); }
      if (e.key === 'ArrowDown') { turn(0, 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { turn(-1, 0); e.preventDefault(); }
      if (e.key === 'ArrowRight') { turn(1, 0); e.preventDefault(); }
    });
    let sx = 0, sy = 0;
    cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    cv.addEventListener('pointerup', e => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0); else turn(0, dy > 0 ? 1 : -1);
    });
    $('#restart', body).onclick = reset;
    reset();
    win.onClose = () => clearInterval(iv);
  }
};

/* ================= Minesweeper ================= */
Apps.mines = {
  name: 'Minesweeper', icon: 'mines', size: [430, 520], kw: 'game puzzle mines',
  mount(body, win) {
    const N = 9, MINES = 10;
    let grid, dead, flags, started;
    body.innerHTML = `<div class="ms"><div class="row" style="gap:14px"><span>Mines left <b id="left">10</b></span><button class="btn ghost" id="again">New game</button></div>
      <div class="ms-grid" style="grid-template-columns:repeat(${N},26px)"></div>
      <div class="muted" style="font-size:11px">Tap to reveal · long-press to flag</div></div>`;
    const gridEl = $('.ms-grid', body);
    function reset() {
      grid = Array.from({ length: N * N }, (_, i) => ({ mine: false, open: false, flag: false, n: 0 }));
      dead = false; flags = 0; started = false;
      $('#left', body).textContent = MINES;
      render();
    }
    function place(safe) {
      let placed = 0;
      while (placed < MINES) {
        const i = Math.floor(Math.random() * N * N);
        if (grid[i].mine || Math.abs((i % N) - (safe % N)) < 2 && Math.abs(Math.floor(i / N) - Math.floor(safe / N)) < 2) continue;
        grid[i].mine = true; placed++;
      }
      for (let i = 0; i < N * N; i++) {
        let n = 0;
        neighbors(i).forEach(j => { if (grid[j].mine) n++; });
        grid[i].n = n;
      }
    }
    function neighbors(i) {
      const x = i % N, y = Math.floor(i / N), out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < N && ny >= 0 && ny < N) out.push(ny * N + nx);
      }
      return out;
    }
    function reveal(i) {
      const c = grid[i];
      if (c.open || c.flag) return;
      c.open = true;
      if (c.mine) { dead = true; return; }
      if (c.n === 0) neighbors(i).forEach(reveal);
    }
    function render() {
      gridEl.innerHTML = grid.map((c, i) => {
        if (c.open) return `<div class="ms-cell open" data-i="${i}" style="color:${['','#3b82f6','#10b981','#ef4444','#8b5cf6','#f59e0b','#0ea5e9','#111','#666'][c.n] || ''}">${c.n || ''}</div>`;
        if (c.flag) return `<div class="ms-cell flag" data-i="${i}">⚑</div>`;
        if (dead && c.mine) return `<div class="ms-cell mine" data-i="${i}">✱</div>`;
        return `<div class="ms-cell" data-i="${i}"></div>`;
      }).join('');
      gridEl.querySelectorAll('[data-i]').forEach(el => {
        const i = +el.dataset.i;
        el.onclick = () => {
          if (dead) return;
          if (!started) { started = true; place(i); }
          reveal(i); render();
          if (dead) notify('Minesweeper', 'You hit a mine. Try again.', 'mines');
          else if (grid.every(c => c.open || c.mine)) notify('Minesweeper', 'Field cleared!', 'mines');
        };
        el.oncontextmenu = e => { e.preventDefault(); toggleFlag(i); };
        let lp;
        el.addEventListener('pointerdown', () => { lp = setTimeout(() => toggleFlag(i), 500); });
        ['pointerup', 'pointermove', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => clearTimeout(lp)));
      });
    }
    function toggleFlag(i) {
      if (dead || grid[i].open) return;
      grid[i].flag = !grid[i].flag;
      flags += grid[i].flag ? 1 : -1;
      $('#left', body).textContent = MINES - flags;
      render();
    }
    $('#again', body).onclick = reset;
    reset();
  }
};

/* ================= Sticky notes ================= */
Apps.notes = {
  name: 'Sticky notes', icon: 'notes', size: [560, 460], kw: 'notes memo reminder',
  mount(body, win) {
    let notes = [];
    try { notes = JSON.parse(localStorage.getItem('nova.win.notes') || '[]'); } catch (e) { }
    if (!notes.length) notes = [{ id: 1, title: 'Ideas', body: 'Anything you write here stays on this device.' }];
    let sel = notes[0].id;
    const save = () => localStorage.setItem('nova.win.notes', JSON.stringify(notes));
    body.innerHTML = `<div class="nt"><div class="nt-list"></div>
      <div class="nt-main"><input id="nTitle" placeholder="Title"><textarea id="nBody" placeholder="Write a note…"></textarea>
      <div class="row" style="padding:8px 14px;border-top:1px solid var(--border)"><button class="btn ghost" id="nDel">Delete</button><button class="btn" id="nNew">New note</button><div class="sp" style="flex:1"></div><span class="muted" style="font-size:11px" id="nSaved"></span></div></div></div>`;
    const list = $('.nt-list', body), tIn = $('#nTitle', body), bIn = $('#nBody', body), saved = $('#nSaved', body);
    function drawList() {
      list.innerHTML = notes.map(n => `<button data-n="${n.id}" class="${n.id === sel ? 'on' : ''}">${esc(n.title || 'Untitled')}</button>`).join('');
      list.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { sel = +b.dataset.n; load(); });
    }
    function load() {
      const n = notes.find(x => x.id === sel) || notes[0];
      if (!n) return;
      sel = n.id; tIn.value = n.title; bIn.value = n.body; drawList();
    }
    function persist() {
      const n = notes.find(x => x.id === sel);
      if (!n) return;
      n.title = tIn.value; n.body = bIn.value;
      save(); saved.textContent = 'Saved ' + tzTime(new Date());
      drawList();
    }
    tIn.oninput = persist; bIn.oninput = persist;
    $('#nNew', body).onclick = () => { const id = Math.max(0, ...notes.map(n => n.id)) + 1; notes.unshift({ id, title: 'New note', body: '' }); sel = id; save(); load(); tIn.focus(); };
    $('#nDel', body).onclick = () => { notes = notes.filter(n => n.id !== sel); if (!notes.length) notes = [{ id: 1, title: 'New note', body: '' }]; sel = notes[0].id; save(); load(); };
    load();
  }
};

/* register installed apps as available */
State.installed = State.installed || [];

/* store-only apps */
['weather', 'snake', 'mines', 'notes', 'taskmgr'].forEach(id => { if (Apps[id]) Apps[id].store = true; });
