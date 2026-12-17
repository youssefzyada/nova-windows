/* ============================================================
   NOVA Desktop v27.73 — NOVA AI
   A real chat surface for the model behind NOVA's Worker.
   The key never exists in this page: the Worker holds it.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_AI) return;

  const ENDPOINT = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/chat';
  const CLIENT = 'nova-windows-v27.73';
  const SESSION_KEY = 'nova.auth.session';
  const sessionToken = () => { try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return s && s.token && Number(s.exp) > Date.now() ? String(s.token) : ''; } catch { return ''; } };
  const chatHeaders = () => ({ 'Content-Type': 'application/json', 'X-NOVA-Client': CLIENT, 'X-NOVA-Session': sessionToken() });
  const STORE = 'nova.ai.chat';
  const MEMKEY = 'nova.ai.memory';
  const loadMem = () => { try { const v = JSON.parse(localStorage.getItem(MEMKEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const saveMem = list => { try { localStorage.setItem(MEMKEY, JSON.stringify(list.slice(-40))); } catch (e) {} };
  const addMem = (text, kind) => {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!t) return false;
    const list = loadMem();
    if (list.some(m => m.text === t)) return false;
    list.push({ text: t, kind: kind || 'fact', ts: Date.now() });
    saveMem(list);
    return true;
  };
  const learnFrom = text => {
    const t = String(text || '');
    const hits = [];
    const rules = [
      [/^(?:اسمي|أنا اسمي|انا اسمي)\s+(.{2,40})$/i, 'الاسم'],
      [/(?:my name is|i am|i'm)\s+([A-Za-z\u0600-\u06FF][^.,\n]{1,40})/i, 'الاسم'],
      [/(?:ساكن|عايش|بسكن)\s+(?:في|ف)\s+(.{2,40})/i, 'السكن'],
      [/i live in\s+([^.,\n]{2,40})/i, 'السكن'],
      [/(?:بشتغل|شغال|اشتغل)\s+(?:في|ب)\s*(.{2,50})/i, 'الشغل'],
      [/(?:بحب|أحب|باحب)\s+(.{2,60})/i, 'بيفضّل'],
      [/i (?:like|love)\s+([^.,\n]{2,60})/i, 'بيفضّل'],
      [/(?:remember|احفظ|افتكر|خد بالك)\s*(?:that|إن|ان|:)?\s*(.{3,140})/i, 'ملاحظة']
    ];
    rules.forEach(pair => {
      const m = t.match(pair[0]);
      if (m && m[1]) {
        let v = m[1].trim().replace(/[.،,]$/, '');
        /* stop a fact where the next clause starts, so "اسمي يوسف وبحب القهوة" gives two clean facts */
        v = v.split(/\s+و(?=[بأاأ])/)[0].trim();
        if (pair[1] === 'الاسم') v = v.split(/\s+/).slice(0, 3).join(' ');
        if (v.length > 1) hits.push(pair[1] + ': ' + v);
      }
    });
    hits.forEach(h => addMem(h, 'auto'));
  };
  const factBlock = () => {
    const list = loadMem();
    if (!list.length) return '';
    return '\n\nKnown facts about the user, remembered from earlier conversations. Use them when they are relevant; never invent new ones: '
      + list.map(m => '- ' + m.text).join(' ');
  };

  const STT = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/stt';
  const TTS = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/tts';
  const VISION = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/vision';
  const IMAGE = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/image';
  const SYSTEM = 'You are NOVA, the assistant built into the NOVA desktop environment. '
    + 'Answer in the language the user writes in. Be direct and useful, no filler. '
    + 'When the user asks for something the desktop does, name the app (Browser, Files, Settings, Terminal).';

  /* v27.53 — the image model only reads English; translate an Arabic request before generating */
  const imagePromptEnglish = async p => {
    const s = String(p || '');
    if (!/[\u0600-\u06FF]/.test(s)) return s;
    try {
      const r = await fetch(ENDPOINT, {
        method: 'POST',
        headers: chatHeaders(),
        body: JSON.stringify({
          messages: [{ role: 'user', content: s }],
          system: 'You turn image requests into ONE short English image-generation prompt. Keep every visual detail the user asked for (subject, action, setting, time of day, style). Output only the prompt: no quotes, no explanation, no preamble.',
          grounded: false
        })
      });
      const j = await r.json().catch(() => ({}));
      const t = String(j.reply || '').trim().replace(/^["'`\s]+|[\"'`\s]+$/g, '').split('\n')[0].trim();
      return t.length > 2 ? t.slice(0, 400) : s;
    } catch (e) { return s; }
  };

  /* v27.52 — asking for a picture in plain words should generate one, not get "I cannot make images" */
  const imageIntent = raw => {
    const s = String(raw || '').trim();
    if (!s || s.length > 400) return null;
    const slash = s.match(/^\/image\s+(.+)$/i);
    if (slash) return slash[1].trim();
    const wants = /(صورة|صوره|ارسم|أرسم|ارسملّي|ارسملي|image|picture|draw|generate)/i.test(s);
    if (!wants) return null;
    const m1 = s.match(/^(?:اعمل|أعمل|ارسم|أرسم|ارسملّي|ارسملي|ولد|generate|draw|create|make|اصنع)\s*(?:لي|لى|ليّ|me)?\s*(?:صورة|صوره|image|picture)?\s*(?:ل|عن|من|of|for|بتاع|عن طريق)?\s*(.+)$/i);
    if (m1 && m1[1] && m1[1].trim().length > 2) return m1[1].trim();
    const m2 = s.match(/(?:صورة|صوره|image|picture)\s+(?:ل|عن|من|of|for|بتاع)\s+(.+)$/i);
    if (m2 && m2[1] && m2[1].trim().length > 2) return m2[1].trim();
    return null;
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = t => {
    let s = esc(t);
    s = s.replace(/```([\s\S]*?)```/g, (m, code) => '<code style="display:block;white-space:pre-wrap;padding:8px;margin:6px 0">' + code.replace(/^\n/, '') + '</code>');
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
    return s;
  };
  const clock = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const load = () => {
    try {
      const v = JSON.parse(localStorage.getItem(STORE) || '[]');
      return Array.isArray(v) ? v.slice(-40) : [];
    } catch { return []; }
  };
  const save = msgs => {
    try {
      const slim = msgs.slice(-40).map(m => m.img ? { role: m.role, content: m.content, ts: m.ts, hadImage: true } : m);
      localStorage.setItem(STORE, JSON.stringify(slim));
    } catch {}
  };

  let history = [];
  let busy = false;
  /* iOS/Android: never move focus ourselves after an async send. A programmatic focus
     that lands while the keyboard is dismissing leaves the field focused-but-dead:
     the next tap then closes the keyboard instead of opening it. */
  const TOUCH = (window.matchMedia && window.matchMedia('(hover:none)').matches) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  function mount(body) {
    history = load();
    body.innerHTML = ''
      + '<div class="na">'
      + '  <div class="na-top"><span class="na-title">NOVA AI</span><span class="na-model">AI · via NOVA</span>'
      + '    <span class="na-spacer"></span><button class="na-speak" id="naSpeak" type="button" title="اقرأ الإجابة بصوت">🔊</button><button class="na-sync" id="naSync" type="button" title="مزامنة بين أجهزتك">مزامنة</button><button class="na-page" id="naPage" type="button" title="لخّص أو ترجم صفحة">الصفحة</button><button class="na-mem" id="naMem" type="button" title="ذاكرة NOVA">الذاكرة <b id="naMemN">' + loadMem().length + '</b></button><button class="na-new" type="button">محادثة جديدة</button></div>'
      + '  <div class="na-log" id="naLog"></div>'
      + '  <div class="na-mempanel" id="naMemPanel"></div>'
      + '  <div class="na-attached" id="naAttached" hidden><img alt=""><span class="na-attname"></span><button type="button" class="na-attx" aria-label="شيل الصورة">✕</button></div>'
      + '  <div class="na-compose">'
      + '    <button class="na-attach" id="naAttach" type="button" aria-label="ابعت صورة" title="ابعت صورة"><svg viewBox="0 0 24 24"><path d="M21 12.5l-8.5 8.5a5 5 0 0 1-7-7L14 5.5a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L16 7.5"/></svg></button>'
      + '    <input type="file" id="naFile" accept="image/*" hidden>'
      + '    <button class="na-mic" id="naMic" type="button" aria-label="اتكلم مع NOVA" title="اتكلم مع NOVA"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg></button>'
      + '    <textarea class="na-in" id="naIn" rows="1" placeholder="اسأل NOVA أي حاجة…" autocomplete="off" spellcheck="false"></textarea>'
      + '    <button class="na-send" id="naSend" type="button" aria-label="ابعت"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 8 6 8z"/></svg></button>'
      + '  </div>'
      + '</div>';

    const log = body.querySelector('#naLog');
    const input = body.querySelector('#naIn');
    const send = body.querySelector('#naSend');

    const empty = () => {
      log.innerHTML = '<div class="na-empty"><b>اسأل NOVA</b>موديل حقيقي بيجاوب من خدمة NOVA نفسها. '
        + 'مفيش أي مفتاح في الصفحة.'
        + '<div class="na-chips">'
        + '<button class="na-chip" type="button">اشرحلي الفرق بين SSD و HDD</button>'
        + '<button class="na-chip" type="button">اشرحلي ببساطة يعني إيه Service Worker</button>'
        + '<button class="na-chip" type="button">اكتبلي خطة مذاكرة أسبوع</button>'
        + '<button class="na-chip" type="button">/image لوجو NOVA على خلفية كحلي</button>'
        + '</div></div>';
      log.querySelectorAll('.na-chip').forEach(c => c.onclick = () => { input.value = c.textContent; sendNow(); });
    };

    const pickSources = j => {
      const raw = (j && (j.sources || j.citations || j.results || j.searchResults)) || [];
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw.items) ? raw.items : []);
      return list.map(x => ({
        title: String((x && (x.title || x.name || x.heading)) || '').slice(0, 120),
        url: String((x && (x.url || x.link)) || '')
      })).filter(x => x.url).slice(0, 6);
    };

    const bubble = (role, text, ts, img) => {
      const el = document.createElement('div');
      el.className = 'na-msg ' + (role === 'user' ? 'me' : 'ai');
      const pic = img ? '<img class="na-shot" src="' + img + '" alt="attached image">' : '';
      let srcLine = '';
      if (role !== 'user' && srcs.length) {
        srcLine = '<div class="na-src">المصادر: ' + srcs.map((s2, i) =>
          '<a href="' + esc(s2.url) + '" target="_blank" rel="noopener">' + esc(s2.title || ('source ' + (i + 1))) + '</a>'
        ).join(' · ') + '</div>';
        srcs = [];
      }
      el.innerHTML = '<div class="na-av">' + (role === 'user' ? 'Y' : 'N') + '</div>'
        + '<div>' + pic + '<div class="na-bub">' + fmt(text) + '</div>' + srcLine
        + '<div class="na-time">' + clock(ts || Date.now()) + '</div></div>';
      return el;
    };

    let srcs = [];
    const render = () => {
      if (!history.length) { empty(); return; }
      log.innerHTML = '';
      history.forEach(m => {
        srcs = Array.isArray(m.sources) ? m.sources : [];
        log.appendChild(bubble(m.role === 'user' ? 'user' : 'assistant', m.content, m.ts, m.img));
      });
      srcs = [];
      log.scrollTop = log.scrollHeight;
      paintMemBadge();
    };

    const showError = msg => {
      const old = body.querySelector('.na-err');
      if (old) old.remove();
      const d = document.createElement('div');
      d.className = 'na-err';
      d.textContent = msg;
      body.querySelector('.na').insertBefore(d, body.querySelector('.na-compose'));
    };
    const clearError = () => { const e = body.querySelector('.na-err'); if (e) e.remove(); };

    async function sendNow() {
      const text = input.value.trim();
      const pic = attached ? attached.data : null;
      if ((!text && !pic) || busy) return;
      clearError();
      if (navigator.onLine === false) {
        showError('مفيش نت دلوقتي. NOVA AI والبحث محتاجين اتصال، لكن باقي NOVA شغال من النسخة المحفوظة على الجهاز.');
        return;
      }
      busy = true;
      send.disabled = true;
      input.value = '';
      input.style.height = 'auto';

      setAttached(null);
      history.push({ role: 'user', content: text || 'إيه اللي في الصورة دي؟', ts: Date.now(), img: pic || undefined });
      if (text) { try { learnFrom(text); paintMemBadge(); } catch (e) {} }
      save(history);
      render();
      log.scrollTop = log.scrollHeight;

      const thinking = document.createElement('div');
      thinking.className = 'na-msg ai';
      thinking.innerHTML = '<div class="na-av">N</div><div class="na-bub"><span class="na-dots"><span></span><span></span><span></span></span></div>';
      log.appendChild(thinking);
      log.scrollTop = log.scrollHeight;

      const picPrompt = pic ? null : imageIntent(text);
      if (!pic && picPrompt) {
        try {
          const englishPrompt = await imagePromptEnglish(String(picPrompt).slice(0, 800));
          const r = await fetch(IMAGE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-NOVA-Client': CLIENT },
            body: JSON.stringify({ prompt: englishPrompt })
          });
          const j = await r.json().catch(() => ({}));
          if (r.status === 404 || r.status === 405) throw new Error('توليد الصور لسه مش مفعّل على السيرفر.');
          if (!r.ok || !j.image) throw new Error(j.error || 'مقدرتش أعمل الصورة دي.');
          history.push({ role: 'assistant', content: 'دي الصورة اللي عملتها.', ts: Date.now(), img: j.image });
          save(history);
          thinking.remove();
          render();
          log.scrollTop = log.scrollHeight;
        } catch (e) {
          thinking.remove();
          const m = String(e && e.message || e);
          showError(m.indexOf('Failed to fetch') >= 0 ? 'توليد الصور لسه مش مفعّل على السيرفر.' : m);
          render();
        } finally {
          busy = false; send.disabled = false; if (!TOUCH) input.focus();
        }
        return;
      }

      const payload = {
        messages: history.map(m => ({ role: m.role, content: m.content })),
        system: SYSTEM + factBlock(),
        grounded: true          /* Worker runs the search and passes the results as context */
      };

      if (pic) {
        try {
          const r = await fetch(VISION, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-NOVA-Client': CLIENT },
            body: JSON.stringify({ image: pic, prompt: text || 'Explain what this image shows. If there is text in it, read it. Answer in the language the user is writing in.' })
          });
          const j = await r.json().catch(() => ({}));
          if (r.status === 404 || r.status === 405) throw new Error('قراءة الصور لسه مش مفعّلة على السيرفر.');
          if (!r.ok || !j.reply) throw new Error(j.error || 'NOVA مقدرش يقرأ الصورة دي.');
          history.push({ role: 'assistant', content: j.reply, ts: Date.now() });
          save(history);
          thinking.remove();
          render();
          log.scrollTop = log.scrollHeight;
          if (typeof body.__naSpeak === 'function' && body.__naVoiceOn && body.__naVoiceOn()) body.__naSpeak(j.reply);
        } catch (e) {
          thinking.remove();
          const m = String(e && e.message || e);
          showError(m.indexOf('Failed to fetch') >= 0 ? 'قراءة الصور لسه مش مفعّلة على السيرفر.' : m);
          render();
        } finally {
          busy = false; send.disabled = false; if (!TOUCH) input.focus();
        }
        return;
      }

      try {
        const r = await fetch(ENDPOINT, {
          method: 'POST',
          headers: chatHeaders(),
          body: JSON.stringify(payload)
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.reply) {
          throw new Error(r.status === 401 || r.status === 403 ? 'سجّل دخولك بالحساب المصرّح به لاستخدام NOVA AI.'
            : r.status === 413 ? 'المحادثة طويلة جدًا. اختصر الرسائل أو ابدأ محادثة جديدة.'
            : r.status === 429 ? 'NOVA مشغول دلوقتي (حد أقصى للطلبات). جرّب تاني بعد دقيقة.'
            : (j.error || ('NOVA مقدرش يجاوب (HTTP ' + r.status + ').')));
        }
        history.push({ role: 'assistant', content: j.reply, ts: Date.now(), sources: pickSources(j), model: j.model || '' });
        const modelTag = body.querySelector('.na-model');
        if (modelTag) modelTag.textContent = /^gpt-/i.test(String(j.model || '')) ? 'OpenAI · via NOVA' : /^gemini/i.test(String(j.model || '')) ? 'Gemini · via NOVA' : 'AI · via NOVA';
        save(history);
        thinking.remove();
        render();
        log.scrollTop = log.scrollHeight;
        if (typeof body.__naSpeak === 'function' && body.__naVoiceOn && body.__naVoiceOn()) body.__naSpeak(j.reply);
      } catch (e) {
        thinking.remove();
        const msg = String(e && e.message || e);
        showError(msg.indexOf('Failed to fetch') >= 0
          ? 'مش قادر أوصل لـ NOVA دلوقتي. اتأكد من النت وجرّب تاني.'
          : msg);
        render();
      } finally {
        busy = false;
        send.disabled = false;
        if (!TOUCH) if (!TOUCH) input.focus();
      }
    }

    /* tapping the composer always wins: inside the gesture, so iOS opens the keyboard */
    const revive = () => {
      if (input.disabled) input.disabled = false;
      if (input.readOnly) input.readOnly = false;
      input.removeAttribute('disabled');
      input.removeAttribute('readonly');
      input.style.pointerEvents = 'auto';
      if (document.activeElement !== input) { try { input.focus(); } catch (e) {} }
    };
    input.addEventListener('pointerup', revive);
    input.addEventListener('touchend', revive, { passive: true });
    input.addEventListener('click', revive);

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendNow(); }
    });
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(132, input.scrollHeight) + 'px';
    });
    send.onclick = sendNow;
    function paintMemBadge() {
      const n = loadMem().length;
      /* paint every badge on the page: the app can be mounted in more than one place */
      document.querySelectorAll('#naMemN').forEach(b => { b.textContent = String(n); });
    }
    function paintMemPanel() {
      const p = body.querySelector('.na-mempanel');
      if (!p) return;
      const list = loadMem();
      p.innerHTML = '<div class="na-mp-head"><b>ذاكرة NOVA</b><span>الحاجات اللي NOVA فاكرها عنك، وبتتستخدم في كل محادثة.</span></div>'
        + (list.length
          ? '<div class="na-mp-list">' + list.map((m, i) => '<div class="na-mp-row"><span>' + esc(m.text) + '</span><button type="button" data-mi="' + i + '">✕</button></div>').join('') + '</div>'
            + '<button class="na-mp-clear" type="button">امسح الكل</button>'
          : '<div class="na-mp-empty"><b>الذاكرة فاضية على الجهاز ده.</b><br>لو عندك ذاكرة محفوظة على جهاز تاني، دوس «مزامنة» فوق ونزّل بكود الجهاز التاني.<br>أو اكتب هنا في الشات «اسمي يوسف» أو «افتكر إن بحب القهوة السادة» وهو هيفضل فاكرها.</div>');
      p.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => {
        const l = loadMem(); l.splice(+b.dataset.mi, 1); saveMem(l); paintMemPanel(); paintMemBadge();
      });
      const c = p.querySelector('.na-mp-clear');
      if (c) c.onclick = () => { saveMem([]); paintMemPanel(); paintMemBadge(); };
    }
    const syncBtn = body.querySelector('#naSync');
    if (syncBtn) syncBtn.onclick = () => { try { if (window.NOVA_SYNC) NOVA_SYNC.open(); } catch (e) {} };
    const pageBtn = body.querySelector('#naPage');
    if (pageBtn) pageBtn.onclick = () => { try { if (window.NOVA_PAGE) NOVA_PAGE.open(); } catch (e) {} };
    const memBtn = body.querySelector('#naMem');
    if (memBtn) memBtn.onclick = () => {
      const p = body.querySelector('.na-mempanel');
      p.classList.toggle('open');
      if (p.classList.contains('open')) paintMemPanel();
    };
    paintMemBadge();
    window.NOVA_AI_MEM_REFRESH = () => { try { paintMemBadge(); const p = body.querySelector('.na-mempanel'); if (p && p.classList.contains('open')) paintMemPanel(); } catch (e) {} };
    body.querySelector('.na-new').onclick = () => {
      history = []; save(history); clearError(); render(); input.focus();
    };

    /* ---------- images in ---------- */
    const attachBtn = body.querySelector('#naAttach');
    const fileIn = body.querySelector('#naFile');
    const chip = body.querySelector('#naAttached');
    let attached = null;

    const setAttached = (data, name) => {
      attached = data ? { data, name: name || 'image' } : null;
      if (!attached) { chip.hidden = true; return; }
      chip.querySelector('img').src = data;
      chip.querySelector('.na-attname').textContent = attached.name;
      chip.hidden = false;
    };
    const readFile = f => new Promise(res => {
      if (!f || !/^image\//.test(f.type)) { res(null); return; }
      if (f.size > 6 * 1024 * 1024) { showError('الصورة أكبر من 6 ميجا.'); res(null); return; }
      const r = new FileReader();
      r.onload = () => res({ data: String(r.result), name: f.name || 'pasted image' });
      r.onerror = () => res(null);
      r.readAsDataURL(f);
    });
    attachBtn.onclick = () => fileIn.click();
    fileIn.onchange = async () => {
      const f = fileIn.files && fileIn.files[0];
      const got = await readFile(f);
      if (got) setAttached(got.data, got.name);
      fileIn.value = '';
    };
    chip.querySelector('.na-attx').onclick = () => setAttached(null);
    input.addEventListener('paste', async e => {
      const items = (e.clipboardData && e.clipboardData.items) || [];
      for (const it of items) {
        if (it.kind === 'file' && /^image\//.test(it.type)) {
          e.preventDefault();
          const got = await readFile(it.getAsFile());
          if (got) setAttached(got.data, 'pasted image');
          return;
        }
      }
    });
    log.addEventListener('dragover', e => { e.preventDefault(); });
    log.addEventListener('drop', async e => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      const got = await readFile(f);
      if (got) setAttached(got.data, got.name);
    });

    /* ---------- voice out ---------- */
    const speakBtn = body.querySelector('#naSpeak');
    let voiceOn = false;
    try { voiceOn = localStorage.getItem('nova.ai.voice') === '1'; } catch (e) {}
    const paintSpeak = () => {
      speakBtn.classList.toggle('on', voiceOn);
      speakBtn.textContent = voiceOn ? '🔊' : '🔈';
      speakBtn.title = voiceOn ? 'الإجابات بتتقرأ بصوت' : 'اقرأ الإجابات بصوت';
    };
    paintSpeak();
    let audioEl = null;
    const stopAudio = () => { if (audioEl) { try { audioEl.pause(); } catch (e) {} audioEl = null; } };
    speakBtn.onclick = () => {
      voiceOn = !voiceOn;
      try { localStorage.setItem('nova.ai.voice', voiceOn ? '1' : '0'); } catch (e) {}
      paintSpeak();
      if (!voiceOn) stopAudio();
    };

    async function speak(text) {
      const clean = String(text || '').replace(/```[\s\S]*?```/g, ' ').replace(/[*_`#>]/g, ' ').trim().slice(0, 900);
      if (!clean) return;
      try {
        const r = await fetch(TTS, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-NOVA-Client': CLIENT },
          body: JSON.stringify({ text: clean })
        });
        if (!r.ok) {
          if (r.status === 404 || r.status === 405) showError('الردود الصوتية لسه مش مفعّلة على السيرفر.');
          return;
        }
        const blob = await r.blob();
        stopAudio();
        audioEl = new Audio(URL.createObjectURL(blob));
        audioEl.play().catch(() => {});
      } catch (e) {
        showError('مقدرتش أشغّل الإجابة بصوت.');
      }
    }

    /* ---------- voice in ---------- */
    const micBtn = body.querySelector('#naMic');
    let rec = null, chunks = [], recording = false;
    const paintMic = () => {
      micBtn.classList.toggle('rec', recording);
      micBtn.title = recording ? 'اقفل وابعت' : 'اتكلم مع NOVA';
    };

    async function startRec() {
      clearError();
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        showError('المتصفح ده مش قادر يسجّل صوت هنا.');
        return;
      }
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        showError('المايك متقفل. اسمح للميكروفون للصفحة دي وجرّب تاني.');
        return;
      }
      chunks = [];
      const type = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '');
      try { rec = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream); }
      catch (e) { showError('مقدرتش أبدأ التسجيل.'); stream.getTracks().forEach(t => t.stop()); return; }
      rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        recording = false;
        paintMic();
        const blob = new Blob(chunks, { type: (rec && rec.mimeType) || 'audio/webm' });
        if (blob.size < 1200) { showError('ده كان قصير أوي، جرّب تاني.'); return; }
        busy = true; send.disabled = true;
        try {
          const r = await fetch(STT, {
            method: 'POST',
            headers: { 'Content-Type': blob.type || 'audio/webm', 'X-NOVA-Client': CLIENT },
            body: blob
          });
          const j = await r.json().catch(() => ({}));
          if (r.status === 404 || r.status === 405) throw new Error('إدخال الصوت لسه مش مفعّل على السيرفر.');
          if (!r.ok || !j.text) throw new Error(j.error || 'NOVA مسمعش الكلام ده.');
          input.value = j.text;
          busy = false; send.disabled = false;
          sendNow();
          return;
        } catch (e) {
          showError(String(e && e.message || e));
        } finally {
          busy = false; send.disabled = false;
        }
      };
      rec.start();
      recording = true;
      paintMic();
    }
    const stopRec = () => { if (rec && recording) { try { rec.stop(); } catch (e) {} } };
    micBtn.onclick = () => { recording ? stopRec() : startRec(); };

    render();
    setTimeout(() => input.focus(), 120);
    body.__naSpeak = speak;
    body.__naVoiceOn = () => voiceOn;
  }

  const aiIcon = '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>';

  const register = () => {
    if (typeof Apps === 'undefined') { setTimeout(register, 200); return; }
    try { if (typeof ICONS !== 'undefined') ICONS.ai = { svg: aiIcon }; } catch (e) {}
    Apps.ai = {
      name: 'NOVA AI', nameAr: 'NOVA AI', icon: 'ai', size: [880, 640],
      kw: 'مساعد ذكي: اسأل NOVA عن أي حاجة',
      mount
    };
    try {
      if (typeof State !== 'undefined') {
        State.desktop = State.desktop || [];
        if (State.desktop.indexOf('ai') < 0) State.desktop.unshift('ai');
        if (typeof saveState === 'function') saveState();
        if (typeof renderDesktop === 'function') renderDesktop();
      }
    } catch (e) {}
    /* v27.32 — on a phone the AI is one tap from the desktop, whatever else is on screen */
    const addFab = () => {
      if (document.getElementById('novaAiFab')) return;
      const b = document.createElement('button');
      b.id = 'novaAiFab';
      b.type = 'button';
      b.className = 'no-i18n';
      b.setAttribute('aria-label', 'NOVA AI');
      b.title = 'NOVA AI';
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
        + aiIcon + '</svg><span>NOVA AI</span>';
      const open = () => { try { WM.open('ai'); } catch (e) {} };
      b.addEventListener('pointerup', open);
      b.addEventListener('click', open);
      document.body.appendChild(b);
    };
    addFab();

    window.NOVA_AI = { open: () => { try { WM.open('ai'); } catch (e) {} }, endpoint: ENDPOINT };
  };
  register();
})();
