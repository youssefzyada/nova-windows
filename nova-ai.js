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
      + '    <span class="na-spacer"></span><button class="na-new" type="button">New chat</button></div>'
      + '  <div class="na-log" id="naLog"></div>'
      + '  <div class="na-compose">'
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

    render();
    setTimeout(() => input.focus(), 120);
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
