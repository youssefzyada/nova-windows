/* ============================================================
   NOVA v27.66 — الرسائل (Messages composer)
   Apple does not let any app send iMessage. So this app never sends.
   It writes the message and hands it to the phone's own Messages app
   through the sms: handoff, where the person presses send themselves.
   On a computer there is no such handoff, so it copies the text and
   says so instead of pretending anything was sent.
   ============================================================ */
(function boot() {
  'use strict';
  if (typeof Apps === 'undefined') { setTimeout(boot, 200); return; }
  if (Apps.messages) return;

  const KEY = 'nova.messages';
  const MY_NUMBER = '+201113325085';
  const shell = () => (document.documentElement.getAttribute('data-shell') || '');
  const onPhone = () => shell() === 'phone' || (typeof NARROW === 'function' ? NARROW() : false);

  const load = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '{}');
      return { me: v.me || MY_NUMBER, to: v.to || '', draft: v.draft || '' };
    } catch (e) { return { me: MY_NUMBER, to: '', draft: '' }; }
  };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };

  const digits = s => String(s || '').replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');

  /* the exact URL the phone's Messages app receives */
  const handoff = (to, text) => 'sms:' + digits(to) + '&body=' + encodeURIComponent(String(text || ''));

  function copy(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    } catch (e) {}
    return new Promise((res, rej) => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        ok ? res() : rej(new Error('copy failed'));
      } catch (e) { rej(e); }
    });
  }

  Apps.messages = {
    name: 'Messages', nameAr: 'الرسائل', icon: 'messages', size: [470, 640],
    kw: 'imessage messages sms text رسائل رسالة مسج',

    mount(body, win) {
      const st = load();
      const phone = onPhone();
      body.innerHTML = `
        <div class="msg">
          <div class="msg-note">
            <b>التطبيق ده مش بيبعت رسائل.</b>
            ${phone
              ? 'بتكتب الرسالة هنا، ولما تدوس الزرار بيفتح تطبيق الرسائل بتاع التلفون والرسالة والمستلم جاهزين — الإرسال بضغطة منك هناك.'
              : 'الكمبيوتر مفيش فيه تطبيق رسائل، فالزرار بينسخ الرسالة وانت تلصقها في تليفونك وتبعت من هناك.'}
          </div>
          <label class="msg-lbl" for="msgMe">رقمي (الخط)</label>
          <input class="msg-in" id="msgMe" type="tel" dir="ltr" value="${st.me}">
          <label class="msg-lbl" for="msgTo">إلى</label>
          <input class="msg-in" id="msgTo" type="tel" dir="ltr" placeholder="+20…" value="${st.to}">
          <label class="msg-lbl" for="msgBody">الرسالة</label>
          <textarea class="msg-in msg-area" id="msgBody" rows="4" placeholder="اكتب رسالتك هنا">${st.draft}</textarea>
          <div class="msg-actions">
            <button class="btn msg-go" id="msgGo" type="button">${phone ? 'افتح في الرسائل' : 'انسخ الرسالة'}</button>
            ${phone ? '<button class="btn ghost" id="msgCopy" type="button">انسخ الرسالة</button>' : ''}
          </div>
          <div class="msg-out" id="msgOut" role="status" aria-live="polite"></div>
        </div>`;

      const me = body.querySelector('#msgMe');
      const to = body.querySelector('#msgTo');
      const text = body.querySelector('#msgBody');
      const go = body.querySelector('#msgGo');
      const cp = body.querySelector('#msgCopy');
      const out = body.querySelector('#msgOut');

      const persist = () => save({ me: me.value.trim(), to: to.value.trim(), draft: text.value });
      [me, to, text].forEach(el => el.addEventListener('input', persist));

      const target = () => digits(to.value.trim() || me.value.trim() || MY_NUMBER);
      const say = (html, kind) => { out.className = 'msg-out ' + (kind || ''); out.innerHTML = html; };

      const doCopy = () => {
        const t = text.value.trim();
        if (!t) { say('اكتب الرسالة الأول.', 'warn'); return; }
        copy(t).then(
          () => say('اتنسخت. الصقها في تطبيق الرسائل على تليفونك وابعت من هناك.', 'ok'),
          () => say('مقدرتش أنسخ لوحدي. علّم على النص وانسخه بالإيد.', 'warn')
        );
      };

      if (phone) {
        go.addEventListener('click', () => {
          const t = text.value.trim();
          if (!t) { say('اكتب الرسالة الأول.', 'warn'); return; }
          const url = handoff(target(), t);
          out.dataset.url = url;
          persist();
          say('بفتح تطبيق الرسائل… لو مفتحش، الرسالة لسه هنا في الصندوق.', 'ok');
          try { window.location.href = url; } catch (e) {
            try { window.open(url, '_self'); } catch (e2) {}
          }
        });
        if (cp) cp.addEventListener('click', doCopy);
      } else {
        go.addEventListener('click', doCopy);
        out.dataset.url = handoff(target(), text.value);
      }

      /* exposed so the handoff can be checked without opening anything */
      win.novaMessagesUrl = () => handoff(target(), text.value);
    }
  };

  /* put the app on the desktop of a profile that already saved its icon list */
  try {
    if (typeof State !== 'undefined' && Array.isArray(State.desktop) && State.desktop.indexOf('messages') < 0) {
      State.desktop.push('messages');
      if (typeof saveState === 'function') saveState();
      if (typeof renderDesktopIcons === 'function') renderDesktopIcons();
    }
  } catch (e) {}
})();
