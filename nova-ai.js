/* ============================================================
   NOVA Desktop v27.20 — NOVA AI
   A real chat surface for the model behind NOVA's Worker.
   The key never exists in this page: the Worker holds it.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_AI) return;

  const ENDPOINT = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/chat';
  const CLIENT = 'nova-windows-v27.20';
  const STORE = 'nova.ai.chat';
  const STT = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/stt';
  const TTS = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/tts';
  const SYSTEM = 'You are NOVA, the assistant built into the NOVA desktop environment. '
    + 'Answer in the language the user writes in. Be direct and useful, no filler. '
    + 'When the user asks for something the desktop does, name the app (Browser, Files, Settings, Terminal).';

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
  const save = msgs => { try { localStorage.setItem(STORE, JSON.stringify(msgs.slice(-40))); } catch {} };

  let history = [];
  let busy = false;

  function mount(body) {
    history = load();
    body.innerHTML = ''
      + '<div class="na">'
      + '  <div class="na-top"><span class="na-title">NOVA AI</span><span class="na-model">gemini · via NOVA</span>'
      + '    <span class="na-spacer"></span><button class="na-speak" id="naSpeak" type="button" title="Answer out loud">🔊</button><button class="na-new" type="button">New chat</button></div>'
      + '  <div class="na-log" id="naLog"></div>'
      + '  <div class="na-compose">'
      + '    <button class="na-mic" id="naMic" type="button" aria-label="Talk to NOVA" title="Talk to NOVA"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg></button>'
      + '    <textarea class="na-in" id="naIn" rows="1" placeholder="Ask NOVA anything…" autocomplete="off" spellcheck="false"></textarea>'
      + '    <button class="na-send" id="naSend" type="button" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 8 6 8z"/></svg></button>'
      + '  </div>'
      + '</div>';

    const log = body.querySelector('#naLog');
    const input = body.querySelector('#naIn');
    const send = body.querySelector('#naSend');

    const empty = () => {
      log.innerHTML = '<div class="na-empty"><b>Ask NOVA</b>A real model answers here, running behind NOVA&#39;s own service. '
        + 'Nothing about the key is in this page.'
        + '<div class="na-chips">'
        + '<button class="na-chip" type="button">اشرحلي الفرق بين SSD و HDD</button>'
        + '<button class="na-chip" type="button">Summarize what a service worker does</button>'
        + '<button class="na-chip" type="button">اكتبلي خطة مذاكرة أسبوع</button>'
        + '</div></div>';
      log.querySelectorAll('.na-chip').forEach(c => c.onclick = () => { input.value = c.textContent; sendNow(); });
    };

    const bubble = (role, text, ts) => {
      const el = document.createElement('div');
      el.className = 'na-msg ' + (role === 'user' ? 'me' : 'ai');
      el.innerHTML = '<div class="na-av">' + (role === 'user' ? 'Y' : 'N') + '</div>'
        + '<div><div class="na-bub">' + fmt(text) + '</div><div class="na-time">' + clock(ts || Date.now()) + '</div></div>';
      return el;
    };

    const render = () => {
      if (!history.length) { empty(); return; }
      log.innerHTML = '';
      history.forEach(m => log.appendChild(bubble(m.role === 'user' ? 'user' : 'assistant', m.content, m.ts)));
      log.scrollTop = log.scrollHeight;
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
      if (!text || busy) return;
      clearError();
      busy = true;
      send.disabled = true;
      input.value = '';
      input.style.height = 'auto';

      history.push({ role: 'user', content: text, ts: Date.now() });
      save(history);
      render();
      log.scrollTop = log.scrollHeight;

      const thinking = document.createElement('div');
      thinking.className = 'na-msg ai';
      thinking.innerHTML = '<div class="na-av">N</div><div class="na-bub"><span class="na-dots"><span></span><span></span><span></span></span></div>';
      log.appendChild(thinking);
      log.scrollTop = log.scrollHeight;

      const payload = {
        messages: history.map(m => ({ role: m.role, content: m.content })),
        system: SYSTEM
      };

      try {
        const r = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-NOVA-Client': CLIENT },
          body: JSON.stringify(payload)
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.reply) {
          throw new Error(r.status === 429 ? 'NOVA AI is busy right now (rate limit). Try again in a minute.'
            : (j.error || ('NOVA AI could not answer (HTTP ' + r.status + ').')));
        }
        history.push({ role: 'assistant', content: j.reply, ts: Date.now() });
        save(history);
        thinking.remove();
        render();
        log.scrollTop = log.scrollHeight;
        if (typeof body.__naSpeak === 'function' && body.__naVoiceOn && body.__naVoiceOn()) body.__naSpeak(j.reply);
      } catch (e) {
        thinking.remove();
        const msg = String(e && e.message || e);
        showError(msg.indexOf('Failed to fetch') >= 0
          ? 'NOVA AI is unreachable right now. Check the connection and try again.'
          : msg);
        render();
      } finally {
        busy = false;
        send.disabled = false;
        input.focus();
      }
    }

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendNow(); }
    });
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(132, input.scrollHeight) + 'px';
    });
    send.onclick = sendNow;
    body.querySelector('.na-new').onclick = () => {
      history = []; save(history); clearError(); render(); input.focus();
    };

    /* ---------- voice out ---------- */
    const speakBtn = body.querySelector('#naSpeak');
    let voiceOn = false;
    try { voiceOn = localStorage.getItem('nova.ai.voice') === '1'; } catch (e) {}
    const paintSpeak = () => {
      speakBtn.classList.toggle('on', voiceOn);
      speakBtn.textContent = voiceOn ? '🔊' : '🔈';
      speakBtn.title = voiceOn ? 'Answers are read out loud' : 'Read answers out loud';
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
          if (r.status === 404 || r.status === 405) showError('Voice replies are not switched on at the server yet.');
          return;
        }
        const blob = await r.blob();
        stopAudio();
        audioEl = new Audio(URL.createObjectURL(blob));
        audioEl.play().catch(() => {});
      } catch (e) {
        showError('Could not play the answer out loud.');
      }
    }

    /* ---------- voice in ---------- */
    const micBtn = body.querySelector('#naMic');
    let rec = null, chunks = [], recording = false;
    const paintMic = () => {
      micBtn.classList.toggle('rec', recording);
      micBtn.title = recording ? 'Stop and send' : 'Talk to NOVA';
    };

    async function startRec() {
      clearError();
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        showError('This browser cannot record audio here.');
        return;
      }
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        showError('Microphone blocked. Allow the mic for this page and try again.');
        return;
      }
      chunks = [];
      const type = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '');
      try { rec = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream); }
      catch (e) { showError('Could not start recording.'); stream.getTracks().forEach(t => t.stop()); return; }
      rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        recording = false;
        paintMic();
        const blob = new Blob(chunks, { type: (rec && rec.mimeType) || 'audio/webm' });
        if (blob.size < 1200) { showError('That was too short, try again.'); return; }
        busy = true; send.disabled = true;
        try {
          const r = await fetch(STT, {
            method: 'POST',
            headers: { 'Content-Type': blob.type || 'audio/webm', 'X-NOVA-Client': CLIENT },
            body: blob
          });
          const j = await r.json().catch(() => ({}));
          if (r.status === 404 || r.status === 405) throw new Error('Voice input is not switched on at the server yet.');
          if (!r.ok || !j.text) throw new Error(j.error || 'NOVA could not hear that.');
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
      name: 'NOVA AI', icon: 'ai', size: [880, 640],
      kw: 'ai chat assistant ask nova gemini model copilot',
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
    window.NOVA_AI = { open: () => { try { WM.open('ai'); } catch (e) {} }, endpoint: ENDPOINT };
  };
  register();
})();
