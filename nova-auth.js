/* ============================================================
   NOVA v27.66 — login gate
   Asks for an email, sends a code, and only lets you in when the
   Worker confirms the code. Accounts and codes live on the Worker,
   never in this page. If the send route is not live yet the gate
   says so and stays shut: it never lets anyone in on any code.
   ============================================================ */
(function () {
  'use strict';
  if (window.NOVA_AUTH) return;

  /* ------------------------------------------------------------------
     THE SWITCH. The gate is OFF in this build.
     It goes ON only as a deliberate change, after the Worker's /auth/*
     routes are live and a real code has been received on a real inbox
     and verified end to end. Until then the system opens as it always
     did. This flag is the only thing that decides it: there is no
     fallback that quietly lets someone in, and no fallback that
     quietly locks them out.

     ON since v27.69: the Worker's /auth/* routes are live and a real code
     was delivered to a real inbox and verified end to end.
     ------------------------------------------------------------------ */
  const GATE_ON = true;

  const CLIENT = 'nova-windows-v27.73';
  const WORKER = 'https://flat-moon-35a6.youssefzyada4292.workers.dev';
  const ROUTES = { start: '/auth/start', verify: '/auth/verify', resend: '/auth/resend' };
  const SKEY = 'nova.auth.session';
  const RESEND_AFTER = 45;
  /* Resend's onboarding@resend.dev sender only delivers to the account owner's
     address, so today exactly this inbox can receive a code. */
  const CAN_RECEIVE = 'youssefzyada4292@gmail.com';

  const live = () => {
    try {
      const s = JSON.parse(localStorage.getItem(SKEY) || 'null');
      if (!s || !s.token || !s.exp) return null;
      if (Date.now() > Number(s.exp)) return null;
      return s;
    } catch (e) { return null; }
  };
  const keep = s => { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} };
  /* the Worker returns exp as Unix seconds; the page compares milliseconds */
  const normExp = v => {
    const n = Number(v) || 0;
    if (n > 1e12) return n;                 /* already ms */
    if (n > 1e9) return n * 1000;           /* Unix seconds */
    if (n > 0) return Date.now() + n * 1000;/* a duration in seconds */
    return Date.now() + 7 * 864e5;
  };

  const post = async (path, payload) => {
    let r;
    try {
      r = await fetch(WORKER + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'X-NOVA-Client': CLIENT },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      const err = new Error('network'); err.code = 'not_wired'; throw err;
    }
    let j = null;
    try { j = await r.json(); } catch (e) {}
    if (!r.ok) {
      const err = new Error('http_' + r.status);
      const why = (j && j.error) || '';
      err.code = (r.status === 404 || r.status === 501 || r.status === 405) ? 'not_wired'
        : (r.status === 429 ? 'rate'
        : (/code_invalid|bad_code|wrong/i.test(why) ? 'bad_code'
        : (/code_expired|expired/i.test(why) ? 'expired'
        : (/too_many|attempt/i.test(why) ? 'too_many'
        : (r.status === 400 ? 'bad_request' : 'server')))));
      err.status = r.status;
      err.body = j;
      throw err;
    }
    return j || {};
  };

  /* ---- the one send call: point this at whatever route ends up live ---- */
  async function sendCode(email) {
    let j;
    try {
      j = await post(ROUTES.start, { email: String(email || '').trim().toLowerCase() });
    } catch (e) {
      if (e.code === 'bad_request') e.code = 'bad_email';   /* a 400 on start is a bad address */
      const why = String((e.body && e.body.error) || '');
      if (/recipient|resend|send_failed|not_allowed|owner|domain/i.test(why)) e.code = 'recipient';
      throw e;
    }
    if (j.ok !== true) { const e = new Error('refused'); e.code = 'server'; e.body = j; throw e; }
    return j;                       /* {ok:true, expiresIn, resendAfter} */
  }
  /* ---- the one check call ---- */
  async function verifyCode(email, code) {
    let j;
    try {
      j = await post(ROUTES.verify, { email: String(email || '').trim().toLowerCase(), code: String(code || '').trim() });
    } catch (e) {
      if (e.code === 'bad_request') e.code = 'bad_code';    /* wrong code, not a bad address */
      throw e;
    }
    if (j.ok !== true) {
      const e = new Error('bad_code');
      e.code = (j && j.error === 'code_expired') ? 'expired'
        : (j && j.error === 'too_many_attempts') ? 'too_many' : 'bad_code';
      throw e;
    }
    /* a 400 on verify is a wrong code, never a bad email */
        if (!j.token || !j.exp) { const e = new Error('no_token'); e.code = 'server'; throw e; }
    keep({ email: String(email).trim().toLowerCase(), token: j.token, exp: normExp(j.exp) });
    return j;
  }

  const MSG = {
    not_wired: 'خدمة التحقق لسه مش متوصلة على السيرفر. مش هينفع الدخول من غير كود، والبوابة قافلة لحد ما تتوصل.',
    rate: 'بعتنالك كذا كود ورا بعض. استنى شوية وجرّب تاني.',
    bad_email: 'الإيميل ده مش مقبول. اكتب إيميل صحيح.',
    bad_code: 'الكود غلط. راجع الرقم وجرّب تاني.',
    expired: 'الكود انتهى. ابعت واحد جديد.',
    too_many: 'جرّبت كتير. ابعت كود جديد.',
    server: 'السيرفر رد بحاجة مش مفهومة. جرّب تاني.',
    recipient: 'السيرفر رفض يبعت الكود للعنوان ده. العنوان الوحيد اللي بيوصله كود دلوقتي هو youssefzyada4292@gmail.com — اكتبه فوق وجرّب.',
    empty_code: 'اكتب الكود اللي وصلك.',
    empty_email: 'اكتب إيميلك الأول.'
  };

  function build() {
    if (document.getElementById('novaGate')) return null;
    const el = document.createElement('div');
    el.id = 'novaGate';
    el.className = 'ng';
    el.innerHTML = `
      <div class="ng-card" role="dialog" aria-modal="true" aria-labelledby="ngTitle">
        <div class="ng-brand">NOVA</div>
        <h1 class="ng-title" id="ngTitle">سجّل دخولك</h1>
        <p class="ng-sub" id="ngSub">هنبعت كود تحقق على إيميلك، ومش هيفتح النظام غير بالكود.</p>

        <div class="ng-step" id="ngStepEmail">
          <label class="ng-lbl" for="ngEmail">الإيميل</label>
          <input class="ng-in" id="ngEmail" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="you@example.com" value="youssefzyada4292@gmail.com">
          <button class="ng-btn" id="ngSend" type="button">ابعت كود التحقق</button>
        </div>

        <div class="ng-step" id="ngStepCode" hidden>
          <div class="ng-to">الكود راح على <b id="ngTo" dir="ltr"></b></div>
          <label class="ng-lbl" for="ngCode">الكود (6 أرقام)</label>
          <input class="ng-in ng-code" id="ngCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" placeholder="------">
          <div class="ng-timer" id="ngTimer"></div>
          <button class="ng-btn" id="ngVerify" type="button">دخول</button>
          <div class="ng-row">
            <button class="ng-link" id="ngResend" type="button" disabled>ابعت الكود تاني</button>
            <button class="ng-link" id="ngChange" type="button">غيّر الإيميل</button>
          </div>
        </div>

        <div class="ng-out" id="ngOut" role="status" aria-live="polite"></div>
        <div class="ng-foot">NOVA بتسأل عن إيميلك عشان تتأكد إنه إنت. الحساب والأكواد على السيرفر، مش في المتصفح.</div>
      </div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('nova-locked');
    return el;
  }

  function start() {
    if (!GATE_ON) return;                     /* gate switched off in this build */
    if (live()) return;                       /* already signed in */
    const gate = build();
    if (!gate) return;

    const email = gate.querySelector('#ngEmail');
    const code = gate.querySelector('#ngCode');
    const send = gate.querySelector('#ngSend');
    const verify = gate.querySelector('#ngVerify');
    const resend = gate.querySelector('#ngResend');
    const change = gate.querySelector('#ngChange');
    const stepEmail = gate.querySelector('#ngStepEmail');
    const stepCode = gate.querySelector('#ngStepCode');
    const to = gate.querySelector('#ngTo');
    const timer = gate.querySelector('#ngTimer');
    const out = gate.querySelector('#ngOut');

    let addr = '';
    let tick = null;
    let cooldown = null;

    const say = (text, kind) => { out.className = 'ng-out ' + (kind || ''); out.textContent = text || ''; };
    const busy = (b) => { send.disabled = b; verify.disabled = b; };

    const countdown = seconds => {
      clearInterval(tick);
      let left = seconds;
      const paint = () => {
        if (left <= 0) { clearInterval(tick); timer.textContent = 'الكود انتهى — ابعت واحد جديد'; return; }
        const m = Math.floor(left / 60), s = left % 60;
        timer.textContent = 'الكود صالح لمدة ' + m + ':' + String(s).padStart(2, '0');
        left--;
      };
      paint();
      tick = setInterval(paint, 1000);
    };
    const startCooldown = seconds => {
      clearInterval(cooldown);
      let left = seconds || RESEND_AFTER;
      resend.disabled = true;
      const paint = () => {
        if (left <= 0) { clearInterval(cooldown); resend.disabled = false; resend.textContent = 'ابعت الكود تاني'; return; }
        resend.textContent = 'ابعت الكود تاني بعد ' + left + 'ث';
        left--;
      };
      paint();
      cooldown = setInterval(paint, 1000);
    };

    const goCode = seconds => {
      stepEmail.hidden = true;
      stepCode.hidden = false;
      to.textContent = addr;
      countdown(seconds || 600);
      startCooldown(RESEND_AFTER);
      try { code.focus(); } catch (e) {}
    };

    const doSend = async () => {
      const v = (email.value || '').trim();
      if (!v || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { say(MSG.empty_email, 'warn'); return; }
      addr = v.toLowerCase();
      busy(true);
      say('بيبعت الكود…');
      try {
        const j = await sendCode(addr);
        busy(false);
        say('وصل الكود على إيميلك. اكتبه تحت.', 'ok');
        goCode(Number(j.expiresIn) || 600);
      } catch (e) {
        busy(false);
        let code = e.code;
        /* a failed send to any other address is the sender refusing that recipient */
        if (code === 'server' && addr !== CAN_RECEIVE.toLowerCase()) code = 'recipient';
        say(MSG[code] || MSG.server, 'warn');
        if (code === 'not_wired') out.dataset.wired = 'no';
        out.dataset.code = code;
      }
    };

    const doVerify = async () => {
      const c = (code.value || '').replace(/\D/g, '');
      if (c.length < 6) { say(MSG.empty_code, 'warn'); return; }
      busy(true);
      say('بتأكد الكود…');
      try {
        await verifyCode(addr, c);
        clearInterval(tick); clearInterval(cooldown);
        gate.remove();
        document.documentElement.classList.remove('nova-locked');
        try { window.dispatchEvent(new Event('nova-auth-ok')); } catch (e) {}
      } catch (e) {
        busy(false);
        say(MSG[e.code] || MSG.server, 'warn');
      }
    };

    send.addEventListener('click', doSend);
    verify.addEventListener('click', doVerify);
    resend.addEventListener('click', doSend);
    change.addEventListener('click', () => {
      stepCode.hidden = true; stepEmail.hidden = false;
      clearInterval(tick); clearInterval(cooldown);
      say('');
      try { email.focus(); } catch (e) {}
    });
    email.addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });
    code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, '').slice(0, 6); });
    code.addEventListener('keydown', e => { if (e.key === 'Enter') doVerify(); });
    setTimeout(() => { try { email.focus(); } catch (e) {} }, 60);
  }

  window.NOVA_AUTH = {
    session: live,
    signOut() { try { localStorage.removeItem(SKEY); } catch (e) {} location.reload(); },
    sendCode: sendCode,
    verifyCode: verifyCode
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
