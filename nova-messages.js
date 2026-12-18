/* ============================================================
   NOVA v27.77 — رسايل (in-NOVA messages)
   A real messenger between NOVA accounts: pick a username once,
   then send to any other username from the phone site or the
   desktop site. Messages live on the NOVA Worker, not in this page.
   This is not SMS and not iMessage: it only reaches NOVA accounts.
   ============================================================ */
(function boot() {
  'use strict';
  if (typeof Apps === 'undefined') { setTimeout(boot, 200); return; }
  if (Apps.messages && Apps.messages.__novaChat) return;

  const CLIENT = 'nova-windows-v27.77';
  const BASE = 'https://flat-moon-35a6.youssefzyada4292.workers.dev';
  const R = { register: '/msg/register', send: '/msg/send', inbox: '/msg/inbox', thread: '/msg/thread', lookup: '/msg/lookup' };
  const ME_KEY = 'nova.chat.me';
  const CACHE_KEY = 'nova.chat.cache';
  const POLL_MS = 5000;
  const THREAD_MS = 3000;

  const me = () => { try { const v = JSON.parse(localStorage.getItem(ME_KEY) || 'null'); return v && v.token && v.username ? v : null; } catch (e) { return null; } };
  const setMe = v => { try { v ? localStorage.setItem(ME_KEY, JSON.stringify(v)) : localStorage.removeItem(ME_KEY); } catch (e) {} };
  const cache = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch (e) { return {}; } };
  const setCache = c => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (e) {} };

  async function call(path, opts) {
    const o = opts || {};
    let r;
    try {
      const isGet = !o.method || o.method === 'GET';
      /* every read carries a cache-buster: the edge keeps a copy of the inbox list
         for up to a minute, and a cached inbox never marks anything as delivered */
      const url = BASE + path + (isGet ? (path.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now() : '');
      r = await fetch(url, {
        method: o.method || 'GET',
        cache: 'no-store',
        headers: Object.assign({ 'X-NOVA-Client': CLIENT }, o.body ? { 'content-type': 'application/json' } : {}),
        body: o.body ? JSON.stringify(o.body) : undefined
      });
    } catch (e) { const err = new Error('network'); err.code = 'not_wired'; throw err; }
    let j = null;
    try { j = await r.json(); } catch (e) {}
    if (!r.ok) {
      const err = new Error('http_' + r.status);
      const why = String((j && j.error) || '');
      err.code = /no_such_user/.test(why) ? 'no_user'
        : /invalid_recipient/.test(why) ? 'bad_recipient'
        : /username_taken/.test(why) ? 'taken'
        : /unauthorized|bad_token/.test(why) ? 'auth'
        : /invalid_username/.test(why) ? 'bad_input'
        : (r.status === 401 ? 'auth'
        : (r.status === 409 ? 'taken'
        : ((r.status === 404 || r.status === 405 || r.status === 501) && !why ? 'not_wired'
        : (r.status === 400 ? 'bad_input' : 'server'))));
      err.body = j;
      throw err;
    }
    return j || {};
  }

  const fmt = ts => {
    try { return new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const MSG = {
    not_wired: 'خدمة الرسايل لسه مش متوصلة على السيرفر، مش هينفع تبعت دلوقتي.',
    auth: 'الجلسة باظت. سجّل الاسم تاني.',
    taken: 'الاسم ده محجوز. جرّب اسم تاني.',
    bad_input: 'الاسم لازم يكون من 3 لـ 20 حرف: حروف إنجليزي صغيرة أو أرقام أو _.',
    server: 'السيرفر رد بحاجة مش مفهومة. جرّب تاني.',
    empty: 'اكتب الرسالة الأول.',
    no_user: 'مفيش مستخدم بالاسم ده. راجع الاسم بالظبط زي ما صاحبه سجّله — مش ببعت لحد تاني.',
    no_input: 'اكتب اسم المستخدم اللي هتبعتله.'
  };

  Apps.messages = {
    name: 'Messages', nameAr: 'الرسائل', icon: 'messages', size: [760, 620],
    kw: 'messages chat رسائل دردشة رسالة',
    __novaChat: true,

    mount(body, win) {
      let account = me();
      let peer = '';
      let timer = null;
      let lastSeen = Date.now();

      body.innerHTML = '<div class="ch"><div class="ch-head"><b>رسايل NOVA</b>'
        + '<span class="ch-sub">رسايل بين حسابات NOVA — مش SMS ولا iMessage</span>'
        + '<span class="ch-me" id="chMe"></span></div><div class="ch-body" id="chBody"></div>'
        + '<div class="ch-foot" id="chFoot"></div></div>';

      const head = body.querySelector('#chMe');
      const main = body.querySelector('#chBody');
      const foot = body.querySelector('#chFoot');

      const out = (text, kind) => { foot.className = 'ch-foot ' + (kind || ''); foot.textContent = text || ''; };

      function signup() {
        main.innerHTML = `
          <div class="ch-signup">
            <h3>اختار اسم المستخدم بتاعك</h3>
            <p>الاسم ده هو اللي هيوصلك عليه الرسايل، ومحدش يقدر يخده غيرك. بيتعمل مرة واحدة على السيرفر.</p>
            <div class="ch-row">
              <input class="ch-in" id="chName" dir="ltr" placeholder="username" autocomplete="off" maxlength="20">
              <button class="btn" id="chClaim" type="button">احجز الاسم</button>
            </div>
            <div class="ch-hint">حروف إنجليزي صغيرة، أرقام، أو _ — من 3 لـ 20.</div>
          </div>`;
        const inp = main.querySelector('#chName');
        const btn = main.querySelector('#chClaim');
        const claim = async () => {
          const u = (inp.value || '').trim().toLowerCase();
          if (!/^[a-z0-9_]{3,20}$/.test(u)) { out(MSG.bad_input, 'warn'); return; }
          btn.disabled = true; out('بيحجز الاسم…');
          try {
            const j = await call(R.register, { method: 'POST', body: { username: u } });
            if (!j.ok || !j.token) throw Object.assign(new Error('bad'), { code: 'server' });
            account = { username: j.username || u, token: j.token };
            setMe(account);
            out('اتحجز. ابعت لأي اسم مستخدم على NOVA.', 'ok');
            render();
          } catch (e) {
            btn.disabled = false;
            out(MSG[e.code] || MSG.server, 'warn');
            foot.dataset.code = e.code || 'server';
          }
        };
        btn.addEventListener('click', claim);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') claim(); });
        try { inp.focus(); } catch (e) {}
      }

      function render() {
        account = me();
        if (!account) { head.textContent = ''; signup(); return; }
        head.innerHTML = '@' + esc(account.username) + ' <button class="ch-out" id="chSignOut" type="button">خروج</button>';
        head.querySelector('#chSignOut').onclick = () => { setMe(null); account = null; render(); };
        const c = cache();
        const threads = Object.keys(c).sort((a, b) => (c[b].ts || 0) - (c[a].ts || 0));
        main.innerHTML = `
          <div class="ch-cols">
            <div class="ch-list">
              <div class="ch-newrow"><input class="ch-in" id="chTo" dir="ltr" placeholder="username" autocomplete="off" maxlength="20">
                <button class="btn ghost" id="chOpen" type="button">افتح</button></div>
              <div id="chThreads">${threads.length ? threads.map(t => {
                const m = c[t];
                return `<button class="ch-t ${peer === t ? 'on' : ''}" data-t="${esc(t)}">
                  <b>@${esc(t)}</b><span>${esc((m.last || '').slice(0, 38))}</span><i>${fmt(m.ts)}</i></button>`;
              }).join('') : '<div class="ch-empty">لسه مفيش محادثات. اكتب اسم مستخدم فوق وابدأ.</div>'}</div>
            </div>
            <div class="ch-thread">
              <div class="ch-thead" id="chThead">${peer ? '<button class="ch-out" id="chBack" type="button">رجوع</button> @' + esc(peer) : 'اختار محادثة'}</div>
              <div class="ch-msgs" id="chMsgs"></div>
              <div class="ch-compose">
                <textarea class="ch-in ch-area" id="chText" rows="2" placeholder="اكتب رسالتك…"></textarea>
                <button class="btn" id="chSend" type="button">ابعت</button>
              </div>
            </div>
          </div>`;
        const cols = main.querySelector('.ch-cols');
        if (cols && peer) cols.classList.add('has-peer');
        const back = main.querySelector('#chBack');
        if (back) back.onclick = () => { peer = ''; render(); };
        main.querySelectorAll('.ch-t').forEach(b => b.onclick = () => { peer = b.dataset.t; render(); });
        const to = main.querySelector('#chTo');
        main.querySelector('#chOpen').onclick = () => {
          const u = (to.value || '').trim().toLowerCase();
          if (!u) { out(MSG.no_input, 'warn'); return; }
          peer = u; render(); refreshThread(); clearTimeout(timer); timer = setTimeout(poll, THREAD_MS);
        };
        const ta = main.querySelector('#chText');
        const sendBtn = main.querySelector('#chSend');
        const send = async () => {
          const text = (ta.value || '').trim();
          if (!text) { out(MSG.empty, 'warn'); return; }
          if (!peer) { out('اختار محادثة الأول.', 'warn'); return; }
          sendBtn.disabled = true; out('بيتأكد من الاسم…');
          try {
            const look = await call(R.lookup + '?username=' + encodeURIComponent(peer));
            if (look && look.exists === false) { out(MSG.no_user, 'warn'); foot.dataset.code = 'no_user'; sendBtn.disabled = false; return; }
            out('بيبعت…');
            const j = await call(R.send, { method: 'POST', body: { token: account.token, to: peer, text: text } });
            const c2 = cache();
            c2[peer] = c2[peer] || { msgs: [] };
            c2[peer].msgs.push({ id: j.id || String(Date.now()), from: account.username, to: peer, text: text, ts: j.ts || Date.now(), state: 'sent' });
            c2[peer].ts = j.ts || Date.now();
            c2[peer].last = text;
            setCache(c2);
            ta.value = '';
            out('اتبعتت.', 'ok');
            render();
          } catch (e) {
            out(MSG[e.code] || MSG.server, 'warn');
            foot.dataset.code = e.code || 'server';
          }
          sendBtn.disabled = false;
        };
        sendBtn.onclick = send;
        ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
        paintThread();
        poll();
      }

      function paintThread() {
        const box = main.querySelector('#chMsgs');
        if (!box) return;
        const c = cache();
        const list = (peer && c[peer] && c[peer].msgs) || [];
        box.innerHTML = list.length ? list.map(m => `
          <div class="ch-b ${m.from === account.username ? 'me' : 'them'}">
            <div class="ch-txt">${esc(m.text)}</div>
            <div class="ch-meta">${fmt(m.ts)}${m.from === account.username ? ' · ' + (m.state === 'delivered' ? 'وصلت' : 'في السيرفر') : ''}</div>
          </div>`).join('') : '<div class="ch-empty">مفيش رسايل هنا لسه.</div>';
        box.scrollTop = box.scrollHeight;
      }

      async function refreshThread() {
        if (!account || !peer) return;
        try {
          const j = await call(R.thread + '?token=' + encodeURIComponent(account.token) + '&with=' + encodeURIComponent(peer) + '&limit=20');
          const server = (j && j.messages) || [];
          if (!server.length) return;
          const c = cache();
          const cur = (c[peer] && c[peer].msgs) || [];
          const byId = new Map(cur.map(m => [m.id, m]));
          server.forEach(m => byId.set(m.id, Object.assign({}, m, { state: m.delivered ? 'delivered' : (m.from === account.username ? 'sent' : 'delivered') })));
          const merged = [...byId.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));
          c[peer] = c[peer] || {};
          c[peer].msgs = merged;
          const lastMsg = merged[merged.length - 1];
          if (lastMsg) { c[peer].ts = lastMsg.ts; c[peer].last = lastMsg.text; }
          setCache(c);
          paintThread();
        } catch (e) { /* the inbox pass reports a dead service */ }
      }

      async function poll() {
        clearTimeout(timer);
        if (!account) return;
        /* the open thread is read first, straight from its own key:
           one key, no list cache, so a new message and its delivered flag land right away */
        if (peer) await refreshThread();
        try {
          const j = await call(R.inbox + '?token=' + encodeURIComponent(account.token) + '&since=' + lastSeen);
          const msgs = (j && j.messages) || [];
          if (msgs.length) {
            const c = cache();
            msgs.forEach(m => {
              const other = m.from === account.username ? m.to : m.from;
              c[other] = c[other] || { msgs: [] };
              if (!c[other].msgs.some(x => x.id === m.id)) c[other].msgs.push(m);
              c[other].ts = Math.max(c[other].ts || 0, m.ts || 0);
              c[other].last = m.text;
              if (m.from === account.username && m.delivered) {
                const mine = c[other].msgs.find(x => x.id === m.id);
                if (mine) mine.state = 'delivered';
              }
            });
            setCache(c);
            lastSeen = Math.max(lastSeen, ...msgs.map(m => m.ts || 0)) + 1;
            paintThread();
            if (main.querySelector('#chThreads')) render();
          }
        } catch (e) {
          if (e.code === 'not_wired') out(MSG.not_wired, 'warn');
        }
        if (peer) await refreshThread();
        timer = setTimeout(poll, peer ? THREAD_MS : POLL_MS);
      }

      render();
      win.novaChat = { me: me(), setPeer: u => { peer = u; render(); }, send: () => main.querySelector('#chSend') && main.querySelector('#chSend').click(), poll };
      window.NOVA_CHAT = {
        me: me,
        register: u => call(R.register, { method: 'POST', body: { username: String(u || '').toLowerCase() } }),
        send: (t, text) => call(R.send, { method: 'POST', body: { token: (me() || {}).token, to: String(t || '').toLowerCase(), text: String(text || '') } }),
        inbox: since => call(R.inbox + '?token=' + encodeURIComponent((me() || {}).token || '') + '&since=' + (since || 0)),
        clear() { setMe(null); setCache({}); }
      };
    }
  };
})();
