/* ------------------------------------------------------------
 * 서사 화면들: 랜딩 / 만화 인트로 / 전화 수신 / 납품(Finder)
 * ---------------------------------------------------------- */
(function () {
  'use strict';
  const { esc, pad } = App;

  /* ================= 1. LANDING : 알림 ================= */
  // 흰 화면 → 첫 알림이 "띠롱" → 스크롤할 때마다 다음 알림(메시지/부재중 전화)이 쌓임
  // repeat 가 있는 알림은 스크롤 한 번에 여러 통이 도로로록 연달아 쌓임 → 다 쌓이면 클릭해서 인트로
  const ICON_GRAD = (id) =>
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
      '<stop offset="0" stop-color="#6BF27F"/><stop offset="1" stop-color="#0FC738"/></linearGradient></defs>' +
    `<rect width="100" height="100" rx="23" fill="url(#${id})"/>`;
  const ICONS = {
    message:
      '<svg viewBox="0 0 100 100" aria-hidden="true">' + ICON_GRAD('ntg-m') +
        '<ellipse cx="50" cy="47" rx="33" ry="27.5" fill="#fff"/>' +
        '<path d="M29 62 C 28.5 70, 25 76, 18.5 80.5 C 28 81, 36 77.5, 41.5 72 Z" fill="#fff"/>' +
      '</svg>',
    call:
      '<svg viewBox="0 0 100 100" aria-hidden="true">' + ICON_GRAD('ntg-c') +
        '<g transform="translate(21 21) scale(2.45)">' +
          '<path fill="#fff" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>' +
        '</g>' +
      '</svg>'
  };

  const PERSON_ICON =
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<defs><linearGradient id="dlg-g" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#B4B4B9"/><stop offset="1" stop-color="#6E6E73"/></linearGradient></defs>' +
      '<rect width="100" height="100" rx="23" fill="url(#dlg-g)"/>' +
      '<circle cx="50" cy="38" r="15" fill="#fff"/>' +
      '<path d="M22 80 C 22 63, 35 56, 50 56 C 65 56, 78 63, 78 80 Z" fill="#fff"/>' +
    '</svg>';

  // 짧은 알림음 "띠링" (오프닝 알림 + 오리 이야기의 A사 알림). 오디오 준비·켜기/끄기는 js/sound.js
  // 오른쪽 위 소리 버튼을 끄면 안 남
  function ding(type) {
    try {
      const actx = window.Sound && Sound.ctx();
      if (!actx || actx.state !== 'running' || !Sound.on) return;
      const t = actx.currentTime;
      const notes = type === 'call' ? [[880, 0]] : [[1318.5, 0], [1760, 0.09]];
      const len = type === 'call' ? 0.18 : 0.45;
      notes.forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + d);
        g.gain.linearRampToValueAtTime(0.14, t + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + len);
        o.connect(g).connect(Sound.out());
        o.start(t + d); o.stop(t + d + len + 0.05);
      });
    } catch (_) {}
  }
  const unlockAudio = () => { if (window.Sound && Sound.on) Sound.unlock(); };

  App.route('landing', (root, _p, data) => {
    const op = data.opening || {};
    const dlg = op.dialog || {};
    const src = (op.notifications || []).filter(Boolean);
    const STEP = 0.3;       // 스크롤 한 단계 길이 (화면 높이 비율)
    const BURST_GAP = 65;   // 도로로록 간격(ms)
    const STEP_GAP = 90;    // 스크롤을 빨리 내렸을 때 단계 사이 간격(ms)
    const HOT_AT = 0.6;     // 알림이 이만큼(0~1) 붉어지면 글자를 흰색으로

    // 알림 → 카드 목록으로 펼치기 (repeat 만큼 복제, 같은 step 번호)
    const items = [];
    const stepEnd = []; // 각 단계까지 누적 카드 수
    src.forEach((n, step) => {
      const k = Math.max(1, Math.min(30, parseInt(n.repeat, 10) || 1));
      for (let j = 0; j < k; j++) items.push({ ...n, step, j, k });
      stepEnd.push(items.length);
    });

    root.innerHTML = `
      <section class="nt-scene" style="height:${100 + Math.max(src.length - 1, 0) * STEP * 100}vh">
        <div class="nt-stage">
          <div class="nt-list">
            ${items.map((n, i) => {
              const type = n.type === 'call' ? 'call' : 'message';
              // 뒤에 오는 알림일수록 붉게 (0 = 원래 회색, 1 = 진한 빨강). 살짝 가속되게 제곱근.
              const r = items.length > 1 ? i / (items.length - 1) : 0;
              return `
              <div class="nt nt--${type}${r >= HOT_AT ? ' is-hot' : ''}" style="--r:${r.toFixed(3)}" role="status" data-step="${n.step}" data-type="${type}" data-j="${n.j}" data-k="${n.k}">
                <div class="nt-icon">${ICONS[type]}</div>
                <div class="nt-txt">
                  <div class="nt-row"><span class="nt-name">${esc(n.sender)}</span><span class="nt-time">${esc(n.time || '지금')}</span></div>
                  <p class="nt-msg">${esc(n.text || (type === 'call' ? '부재중 전화' : ''))}</p>
                </div>
              </div>`;
            }).join('')}
          </div>
          <p class="nt-cue" aria-hidden="true">SCROLL ↓</p>
          <div class="dlg-wrap" aria-hidden="true">
            <div class="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dlgTitle" aria-describedby="dlgBody">
              <span class="dlg-help" aria-hidden="true">?</span>
              <div class="dlg-icon">${PERSON_ICON}</div>
              <p class="dlg-title" id="dlgTitle">${esc(dlg.title || '')}</p>
              <p class="dlg-body" id="dlgBody">${esc(dlg.body || '')}</p>
              <div class="dlg-btns">
                <button type="button" class="dlg-btn dlg-no">${esc(dlg.no || '아니오')}</button>
                <button type="button" class="dlg-btn dlg-yes">${esc(dlg.yes || '네')}</button>
              </div>
            </div>
          </div>
        </div>
      </section>`;

    // '예'를 누르면 이 아래에 대화 + 인물 이야기가 이어 붙음 (한 페이지라 위로 올리면 알림까지 다 보임)
    root.insertAdjacentHTML('beforeend', '<div class="after-yes" hidden></div>');
    const after = root.querySelector('.after-yes');
    let afterCleanup = null;

    const listEl = root.querySelector('.nt-list');
    const cards = [...root.querySelectorAll('.nt')];
    const cue = root.querySelector('.nt-cue');
    const stage = root.querySelector('.nt-stage');
    const wrap = root.querySelector('.dlg-wrap');
    const yesBtn = root.querySelector('.dlg-yes');
    let shown = 0, target = 0, timer = null, askTimer = null;

    // 알림이 다 쌓이면 잠시 뒤 알림이 흐려지고 그 위에 확인창이 뜸
    let answered = false; // '예'를 누른 뒤엔 확인창을 다시 띄우지 않음 (위로 올려도 알림이 또렷하게 보이게)
    function setAsk(on) {
      if (answered && on) return;
      stage.classList.toggle('is-ask', on);
      if (on) window.Sound?.stop();   // 확인창이 뜨면 진동음·떨림 멈춤
      wrap.setAttribute('aria-hidden', on ? 'false' : 'true');
      wrap.inert = !on;
      if (on) setTimeout(() => { if (stage.classList.contains('is-ask')) yesBtn.focus({ preventScroll: true }); }, 900);
    }

    // 가장 최근 알림이 화면 중앙에 오도록 목록을 위로 밀어올림
    function center() {
      const last = cards[shown - 1];
      if (!last) return;
      listEl.style.transform = `translate(-50%, ${-(last.offsetTop + last.offsetHeight / 2)}px)`;
    }
    function apply() {
      cards.forEach((c, i) => c.classList.toggle('on', i < shown));
      // 쌓인 만큼 화면이 검게 (0 → 1)
      stage.style.setProperty('--p', cards.length ? (shown / cards.length).toFixed(3) : 0);
      center();
      const done = shown >= cards.length;
      cue.classList.toggle('off', done);
      clearTimeout(askTimer);
      if (done) askTimer = setTimeout(() => setAsk(true), App.reduceMotion() ? 300 : 1400);
      else setAsk(false);
    }
    // 목표 개수까지 한 장씩 (같은 묶음이면 도로로록 빠르게)
    function pump() {
      if (timer || shown >= target) return;
      shown++;
      apply();
      const c = cards[shown - 1];
      if (!stage.classList.contains('is-ask')) ding(c.dataset.type);   // 알림이 뜨는 순간 "띠링"
      if (shown < target) {
        const burst = cards[shown].dataset.step === c.dataset.step;
        timer = setTimeout(() => { timer = null; pump(); }, burst ? BURST_GAP : STEP_GAP);
      }
    }
    function setSteps(n) {
      n = Math.max(0, Math.min(n, stepEnd.length));
      target = n ? stepEnd[n - 1] : 0;
      if (shown > target) {
        clearTimeout(timer); timer = null;
        shown = target; apply();
      } else pump();
    }

    // 자동 진행: 스크롤을 안 하면 1초 → 점점 빨라지며 알림이 저절로 쌓이고,
    // 마지막까지 가면 확인창에서 멈춤 ('예'를 눌러야 넘어감).
    // 스크롤해도 같이 진행되고, 스크롤을 멈추면 1초 뒤 자동 진행이 다시 이어짐.
    const AUTO_START = 800;  // 첫 간격(ms)
    const AUTO_ACCEL = 0.75; // 매번 간격에 곱하는 값 (작을수록 더 빨리 빨라짐)
    const AUTO_MIN = 70;     // 가장 빠를 때 간격(ms)
    const totalSteps = stepEnd.length;
    let started = false;
    let reached = 0;          // 지금까지 도달한 단계 (뒤로 돌아가지 않음)
    let autoDelay = AUTO_START;
    let autoTimer = null;

    function goTo(n) {
      n = Math.min(n, totalSteps);
      if (n <= reached) return;
      reached = n;
      setSteps(n);
    }
    function scheduleAuto(delay) {
      clearTimeout(autoTimer);
      if (reached >= totalSteps) return; // 확인창에서 멈춤
      autoTimer = setTimeout(() => {
        goTo(reached + 1);
        autoDelay = Math.max(AUTO_MIN, autoDelay * AUTO_ACCEL);
        scheduleAuto(autoDelay);
      }, delay);
    }
    function onScroll() {
      if (!started) return;
      const vh = window.innerHeight;
      goTo(1 + Math.floor((window.scrollY + vh * 0.15) / (vh * STEP)));
      scheduleAuto(Math.max(autoDelay, 1000)); // 스크롤 중엔 자동 진행 잠시 쉼
    }

    // 들어오면 바로 알림 시작
    let first = null;
    const begin = () => {
      first = setTimeout(() => {
        started = true;
        goTo(1);
        scheduleAuto(AUTO_START);
      }, App.reduceMotion() ? 0 : 900);
    };
    begin();
    const onDown = () => unlockAudio();
    const enter = () => {
      clearTimeout(askTimer);
      setAsk(false);
      answered = true;
      if (!afterCleanup) {
        after.hidden = false;
        afterCleanup = mountChat(after, data);
      }
      const top = after.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: App.reduceMotion() ? 'auto' : 'smooth' });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', center);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onDown);
    wrap.inert = true;
    root.querySelector('.dlg-yes').addEventListener('click', enter);
    // '아니오'는 거절할 수 없음: macOS 처럼 창이 좌우로 흔들리기만 함
    const box = root.querySelector('.dlg');
    root.querySelector('.dlg-no').addEventListener('click', () => {
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    });

    return () => {
      clearTimeout(first); clearTimeout(timer); clearTimeout(askTimer); clearTimeout(autoTimer);
      window.Sound?.stop();
      if (afterCleanup) afterCleanup();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', center);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onDown);
    };
  });

  /* ================= 2. CHAT : 을의 시점 메시지 대화 (자동 재생) ================= */
  // 독자 = 디자이너(나). 메시지 앱을 실제로 보고 있는 것처럼 저절로 진행됨.
  // 재생이 끝난 뒤 스크롤하면 대화가 흐려지고 그 위로 chat.outro / outro2 문장이 떠오름 (스크롤 위치에 연동)
  // 그다음 네 동물 나열(js/lineup.js) → 오리 이야기(js/descent.js)
  const CHAT = {
    START_DELAY: 600,        // 대화 화면이 보이고 첫 메시지까지 (ms)
    ITEM_GAP: 1000,          // 메시지 사이 기본 간격 (ms)
    TYPING_MIN: 900,         // 상대 "…" 입력 중 표시 최소 시간 (ms)
    TYPING_MAX: 1600,        // 상대 "…" 입력 중 표시 최대 시간 (ms)
    TIME_PAUSE: 1200,        // 가운데 시간 표시 뒤 멈춤 (ms)
    KEY_MS: 85,              // 내가 한 글자 칠 때 간격 (ms)
    KEY_JITTER: 60,          // 타이핑 간격에 더해지는 랜덤 (ms)
    DEL_MS: 35,              // draft 를 한 글자 지울 때 간격 (ms)
    DRAFT_PAUSE: 600,        // draft 를 다 친 뒤 지우기 전 멈춤 (ms)
    SEND_PAUSE: 260,         // 다 친 뒤 전송 버튼 누르기까지 (ms)
    FAST_RATE: 0.12,         // (사용 안 함) 예전: 재생 중 스크롤하면 이 배율로 빨리 감기
    FAST_TRIGGER: 0.12,      // (사용 안 함) 예전: 이만큼 내려가면 빨리 감기 시작
    // 지금은 재생 중엔 아래로 스크롤이 막히고(대화 화면 고정), 다 끝나거나 '건너뛰기'를 누르면 풀림
    FADE_VH: 3,              // 재생 후 페이드아웃 + 문장 구간 길이 (화면 높이 배수, 3 = 300vh)
    // 페이드 구간 안의 비율 (0~1)
    APP_DIM_END: 0.35,       // 0 ~ 이 지점: 대화 화면 흐려짐
    APP_DIM_OPACITY: 0.25,   // 흐려졌을 때 대화 화면 진하기
    APP_BLUR: 4,             // 흐려졌을 때 blur(px)
    APP_SCALE: 0.97,         // 흐려졌을 때 크기
    LINE1: [0.15, 0.45],     // 첫 문장이 떠오르는 구간
    LINE2: [0.45, 0.70],     // 두 번째 문장이 떠오르는 구간
    OUT: [0.70, 1.0],        // 대화 화면과 문장이 모두 사라지는 구간
    RISE: 8,                 // 문장이 떠오를 때 아래에서 올라오는 거리(px)
    EXIT_RISE: 60            // 마지막에 문장이 위로 빠지는 거리(px)
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const seg = (p, [a, b]) => clamp01((p - a) / (b - a));
  const SEND_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function mountChat(root, data) {
    const c = data.chat || {};
    const items = (c.items || []).filter(Boolean);
    const lines = (t) => String(t || '').split('\n').map(esc).join('<br>');

    const itemHTML = (it) => {
      const t = it.type;
      if (t === 'time') return `<p class="ms ms--time">${esc(it.text)}</p>`;
      if (t === 'read') return `<p class="ms ms--read">${esc(it.text || '읽음')}</p>`;
      if (t === 'system') {
        const [head, ...rest] = String(it.text || '').split('\n');
        return `<div class="ms ms--them ms--system"><b>${esc(head)}</b>${rest.map((r) => esc(r)).join('<br>')}</div>`;
      }
      return `<div class="ms ms--${t === 'me' ? 'me' : 'them'}">${esc(it.text)}</div>`;
    };

    root.innerHTML = `
      <section class="ch-scene" style="height:${100 + CHAT.FADE_VH * 100}vh">
        <div class="ch-stage">
          <div class="ch-app">
            <header class="ch-head">
              <span class="ch-ava" aria-hidden="true">${esc((c.contact || '?').charAt(0))}</span>
              <span class="ch-name">${esc(c.contact || '')} <i aria-hidden="true">›</i></span>
            </header>
            <div class="ch-view">
              <div class="ch-list" role="log" aria-live="polite">
                ${items.map(itemHTML).join('')}
                <div class="ms ms--them ms--typing" aria-hidden="true"><i></i><i></i><i></i></div>
              </div>
            </div>
            <div class="ch-input" aria-hidden="true">
              <span class="ch-field"><span class="ch-typed"></span><i class="ch-caret"></i><span class="ch-ph">iMessage</span></span>
              <span class="ch-send">${SEND_ICON}</span>
            </div>
          </div>
          <button type="button" class="ch-skip">건너뛰기 ›</button>
          <p class="ch-cue" aria-hidden="true">SCROLL ↓</p>
          <div class="ch-words" aria-hidden="true">
            <div class="ch-veil"></div>
            <p class="ch-outro">${lines(c.outro)}</p>
            ${c.outro2 ? `<p class="ch-outro ch-outro--q">${lines(c.outro2)}</p>` : ''}
          </div>
        </div>
      </section>
      ${window.Lineup ? Lineup.html(data) : ''}
      ${window.Descent ? Descent.html(data) : ''}`;

    const scene = root.querySelector('.ch-scene');
    const stage = root.querySelector('.ch-stage');
    const app = root.querySelector('.ch-app');
    const els = [...root.querySelectorAll('.ms:not(.ms--typing)')];
    const typingEl = root.querySelector('.ms--typing');
    const field = root.querySelector('.ch-field');
    const typed = root.querySelector('.ch-typed');
    const sendBtn = root.querySelector('.ch-send');
    const skipBtn = root.querySelector('.ch-skip');
    const words = root.querySelector('.ch-words');
    const veil = root.querySelector('.ch-veil');
    const [line1, line2] = root.querySelectorAll('.ch-outro');
    let shown = 0;

    function show(n) {
      n = Math.max(0, Math.min(n, els.length));
      els.forEach((el, i) => {
        const on = i < n;
        el.classList.toggle('pop', on && i >= shown);
        el.classList.toggle('on', on);
      });
      // 같은 사람이 연달아 보낸 말풍선은 마지막 것만 꼬리
      const side = (el) => el.classList.contains('ms--me') ? 'me' : (el.classList.contains('ms--them') ? 'them' : '');
      els.forEach((el, i) => {
        el.classList.toggle('notail', !!side(el) && i + 1 < n && side(els[i + 1]) === side(el));
      });
      // '읽음'은 마지막 내 메시지 바로 아래 것 하나만 보이게 (실제 메시지 앱처럼)
      els.forEach((el, i) => {
        if (!el.classList.contains('ms--read')) return;
        const later = els.slice(i + 1, n);
        el.classList.toggle('gone', later.some((x) => x.classList.contains('ms--me') || x.classList.contains('ms--read')));
      });
      shown = n;
    }

    /* ---- 재생 ---- */
    const STOP = Symbol('stop');
    let alive = true, started = false, done = false, skipped = false;
    const timers = new Set();
    const rate = () => 1;   // 재생 속도는 스크롤과 상관없이 항상 같음
    // 기다리는 도중 건너뛰기/화면 이동이 생기면 STOP 으로 재생을 끊음
    const wait = (ms) => new Promise((res, rej) => {
      const t = setTimeout(() => { timers.delete(t); (alive && !skipped) ? res() : rej(STOP); }, ms * rate());
      timers.add(t);
    });
    const rand = (a, b) => a + Math.random() * (b - a);
    const setTyped = (s) => { typed.textContent = s; field.classList.toggle('has', s.length > 0); };

    async function typeOut(text) {
      const chars = Array.from(text);
      for (let i = 1; i <= chars.length; i++) { setTyped(chars.slice(0, i).join('')); await wait(CHAT.KEY_MS + Math.random() * CHAT.KEY_JITTER); }
    }
    async function erase() {
      let chars = Array.from(typed.textContent);
      while (chars.length) { chars.pop(); setTyped(chars.join('')); await wait(CHAT.DEL_MS); }
    }

    async function runItem(it, i) {
      const t = it.type;
      if (t === 'them') {
        typingEl.classList.add('on');
        await wait(rand(CHAT.TYPING_MIN, CHAT.TYPING_MAX));
        typingEl.classList.remove('on');
        show(i + 1);
        await wait(CHAT.ITEM_GAP);
      } else if (t === 'me') {
        field.classList.add('focus');
        if (it.draft) { await typeOut(String(it.draft)); await wait(CHAT.DRAFT_PAUSE); await erase(); await wait(CHAT.DRAFT_PAUSE / 2); }
        await typeOut(String(it.text || ''));
        await wait(CHAT.SEND_PAUSE);
        sendBtn.classList.add('press');
        setTyped('');
        field.classList.remove('focus');
        show(i + 1);
        await wait(160);
        sendBtn.classList.remove('press');
        await wait(CHAT.ITEM_GAP);
      } else if (t === 'time') {
        show(i + 1);
        await wait(CHAT.TIME_PAUSE + CHAT.ITEM_GAP);
      } else {
        show(i + 1);   // system, read: 바로
        await wait(CHAT.ITEM_GAP * 0.6);
      }
    }

    function finish() {
      done = true;
      typingEl.classList.remove('on');
      setTyped(''); field.classList.remove('focus'); sendBtn.classList.remove('press');
      show(els.length);
      stage.classList.add('is-done');
      skipBtn.hidden = true;
      unlock();
      onScroll();
    }
    async function play() {
      if (started) return;
      started = true;
      try {
        await wait(CHAT.START_DELAY);
        for (let i = shown; i < items.length; i++) await runItem(items[i], i);
      } catch (e) { if (e !== STOP) console.error(e); }
      if (alive) finish();
    }
    skipBtn.addEventListener('click', () => { skipped = true; finish(); });

    /* ---- 스크롤: 재생 시작 / 빨리 감기 / 페이드아웃 ---- */
    function setFade(p) {
      const dim = seg(p, [0, CHAT.APP_DIM_END]);
      const out = seg(p, CHAT.OUT);
      const op = (1 - dim * (1 - CHAT.APP_DIM_OPACITY)) * (1 - out);
      app.style.opacity = op.toFixed(3);
      app.style.filter = dim > 0 ? `blur(${(dim * CHAT.APP_BLUR).toFixed(2)}px)` : '';
      app.style.transform = dim > 0 ? `scale(${(1 - dim * (1 - CHAT.APP_SCALE)).toFixed(4)})` : '';
      const l1 = seg(p, CHAT.LINE1), l2 = seg(p, CHAT.LINE2);
      const exitY = -out * CHAT.EXIT_RISE;
      line1.style.opacity = (l1 * (1 - out)).toFixed(3);
      line1.style.transform = `translateY(${((1 - l1) * CHAT.RISE + exitY).toFixed(1)}px)`;
      if (line2) {
        line2.style.opacity = (l2 * (1 - out)).toFixed(3);
        line2.style.transform = `translateY(${((1 - l2) * CHAT.RISE + exitY).toFixed(1)}px)`;
      }
      veil.style.opacity = (l1 * (1 - out)).toFixed(3);
      words.setAttribute('aria-hidden', l1 > 0.5 && out < 0.5 ? 'false' : 'true');
      stage.classList.toggle('is-fading', p > 0);
    }
    /* ---- 재생 중 스크롤 잠금: 아래로만 막음 (위로는 올라갈 수 있음) ---- */
    let locked = false, touchY = 0;
    const lockTop = () => scene.getBoundingClientRect().top + window.scrollY;
    const atLock = () => window.scrollY >= lockTop() - 2;
    const DOWN_KEYS = new Set([' ', 'Spacebar', 'PageDown', 'ArrowDown', 'End']);
    const onWheel = (e) => { if (locked && e.deltaY > 0 && atLock()) e.preventDefault(); };
    const onTouchStart = (e) => { touchY = e.touches[0] ? e.touches[0].clientY : 0; };
    const onTouchMove = (e) => {
      const y = e.touches[0] ? e.touches[0].clientY : touchY;
      if (locked && e.cancelable && touchY - y > 0 && atLock()) e.preventDefault();   // 손가락을 위로 밀면 = 아래로 스크롤
      touchY = y;
    };
    const onKey = (e) => {
      if (!locked || !DOWN_KEYS.has(e.key) || e.target.closest('button, input, textarea')) return;
      if (atLock()) e.preventDefault();
    };
    function lock() {
      if (locked || done) return;
      locked = true;
      // 터치 기기(휴대폰)는 브라우저가 스크롤 도중 막기를 무시할 때가 있어서, 재생 중엔 페이지 스크롤 자체를 잠금
      if (matchMedia('(pointer: coarse)').matches) document.documentElement.classList.add('ch-locked');
      window.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('keydown', onKey);
    }
    function unlock() {
      if (!locked) return;
      locked = false;
      document.documentElement.classList.remove('ch-locked');
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    }

    function onScroll() {
      const vh = window.innerHeight;
      const passed = -scene.getBoundingClientRect().top;
      if (!started && passed > -vh * 0.25) play();
      if (!done) {
        if (started) {
          if (passed > 2) window.scrollTo({ top: lockTop(), behavior: 'instant' });   // 스크롤바를 끌어도 대화 화면에 고정
          if (passed >= -2) lock();
        }
        setFade(0);
        return;
      }
      setFade(clamp01(passed / (vh * CHAT.FADE_VH)));
    }

    show(0);
    if (App.reduceMotion()) { started = true; finish(); }   // 움직임 줄이기: 대화 전체를 바로 보여줌
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // (예전) 동물 소개 창: Journal.info / Journal.mountInfo — 지금은 안 씀, 대신 네 동물 나열
    const stopLineup = window.Lineup ? Lineup.mount(root) : () => {};
    const stopDescent = window.Descent ? Descent.mount(root, data) : () => {};
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      unlock();
      stopDescent();
      stopLineup();
    };
  }
  // 대화부터 바로 보고 싶을 때: #/chat
  App.route('chat', (root, _p, data) => mountChat(root, data));

  // 오리의 이야기(하강 구조)만 바로 보고 싶을 때: #/descent
  App.route('descent', (root, _p, data) => {
    root.innerHTML = Descent.html(data);
    const stopD = Descent.mount(root, data);
    const stopL = window.Lineup ? Lineup.mount(root) : () => {};   // 인물 사이 전환 장면
    return () => { stopD(); stopL(); };
  });

  // (예전) 층별 챕터만 보고 싶을 때: #/floors — 데이터는 _legacy 안에 있음
  App.route('floors', (root, _p, data) => {
    root.innerHTML = Journal.html(data);
    return Journal.mount(root, data);
  });

  // 알림 아이콘·알림음은 descent.js · journal.js 에서도 씀
  App.ICONS = ICONS;
  App.ding = ding;

  /* ---------- (예전) 인물별 이야기 — 지금은 journal.js 의 층별 챕터를 씀. 되돌릴 때를 위해 남겨둠 ---------- */
  // 기울임꼴: 한글 글꼴엔 이탤릭이 없어서 단어마다 따로 기울임 (문단째 기울이면 줄마다 밀림)
  function slant(text) {
    return String(text || '').split(/(\s+)/).filter(Boolean)
      .map((w) => (/^\s+$/.test(w) ? ' ' : `<span class="skw">${esc(w)}</span>`)).join('');
  }

  function storiesHTML(st) {
    const list = (st && st.list) || [];
    const br = (t) => String(t || '').split('\n').map(esc).join('<br>');
    const block = (b, who, prev, next, faces) => {
      switch (b.type) {
        // 질문 = 왼쪽 회색 말풍선(인터뷰어), 답 = 오른쪽 파란 말풍선(판다가 직접 침)
        // 같은 쪽이 이어지면 이름표는 첫 번째에만, 꼬리는 마지막에만
        case 'q': {
          const first = prev?.type !== 'q', last = next?.type !== 'q';
          return `<div class="sb bb-row bb-row--q sr${first ? ' first' : ''}${last ? ' last' : ''}">` +
            (first ? '<span class="bb-who">인터뷰어</span>' : '') +
            `<p class="bb bb--q">${esc(b.text)}</p></div>`;
        }
        case 'a': {
          const first = prev?.type !== 'a', last = next?.type !== 'a';
          return `<div class="sb bb-row bb-row--a sr${first ? ' first' : ''}${last ? ' last' : ''}" aria-label="${esc(b.text)}">` +
            (first ? `<span class="bb-who">${esc(who)}</span>` : '') +
            `<div class="bb-line"><p class="bb bb--a"><span class="sb-txt" data-full="${esc(b.text)}"></span></p>` +
            (faces ? `<span class="bb-face"><img src="${esc(faces + (b.face || 'meh') + '.svg')}" alt=""></span>` : '') +
            '</div></div>';
        }
        case 'note': return `<p class="sb sb--note sr">${esc(b.text)}</p>`;
        case 'profile': return `
          <div class="sb sb--profile sr">
            <div class="pf-photo">${b.photo ? `<img src="${esc(b.photo)}" alt="${esc(b.name || '')} 증명사진">` : ''}</div>
            <div class="pf-text">
              <p class="pf-name">${esc(b.name || who)}</p>
              <p class="pf-desc">${slant(b.text)}</p>
            </div>
          </div>`;
        case 'stat': return `
          <div class="sb sb--stat">
            <div class="stat-row">
              <div class="stat sr"><strong>${esc(b.left?.num)}</strong><span>${esc(b.left?.label)}</span></div>
              <div class="stat stat--hot sr"><strong>${esc(b.right?.num)}</strong><span>${esc(b.right?.label)}</span></div>
            </div>
            ${b.caption ? `<p class="stat-cap sr">${esc(b.caption)}</p>` : ''}
          </div>`;
        case 'files': {
          // Finder 파일 목록처럼 시안 파일이 한 줄씩 쌓임 (hot 묶음은 파랗게, 더 빨리)
          let n = 0;
          const rows = (b.groups || []).map((g) =>
            `<li class="fl-label sr" style="transition-delay:${(n++) * 0.12}s">${esc(g.label)}</li>` +
            (g.items || []).map((f) =>
              `<li class="fl-row sr${g.hot ? ' hot' : ''}" style="transition-delay:${(n++) * (g.hot ? 0.09 : 0.18)}s">` +
              `<span class="fl-ic" aria-hidden="true"></span>${esc(f)}</li>`).join('')).join('');
          return `<div class="sb sb--files"><ul class="fl">${rows}</ul>${b.caption ? `<p class="sb-cap sr">${esc(b.caption)}</p>` : ''}</div>`;
        }
        case 'notis': return `
          <div class="sb sb--notis">
            ${(b.items || []).map((x, i) => `
              <div class="mn sr" style="transition-delay:${i * 0.5}s">
                <div class="mn-ic">${ICONS[x.kind === 'call' ? 'call' : 'message']}</div>
                <div class="mn-txt">
                  <div class="mn-row"><b>${esc(x.sender)}</b><span>${esc(x.time)}</span></div>
                  <p>${esc(x.text)}</p>
                </div>
              </div>`).join('')}
            ${b.caption ? `<p class="sb-cap sr">${esc(b.caption)}</p>` : ''}
          </div>`;
        case 'days': {
          // 달력 30칸 중 앞의 27칸이 하나씩 지워지고, 마지막 3칸만 남음
          const total = b.total || 30, left = b.left || 3;
          const cells = Array.from({ length: total }, (_, i) => {
            const gone = i < total - left;
            return `<i class="dy${gone ? ' gone' : ' left'}" style="--d:${gone ? i * 0.06 : (total - left) * 0.06 + 0.3}s"></i>`;
          }).join('');
          return `
          <div class="sb sb--days sr">
            <div class="dy-grid">${cells}</div>
            <div class="dy-labels"><span>${esc(b.startLabel || '')}</span><span class="hot">${esc(b.endLabel || '')}</span></div>
            ${b.caption ? `<p class="sb-cap">${esc(b.caption)}</p>` : ''}
          </div>`;
        }
        case 'quote': return `
          <figure class="sb--quote">
            <blockquote class="sr">${br(b.text)}</blockquote>
            ${b.caption ? `<figcaption class="sr">— ${esc(b.caption)}</figcaption>` : ''}
          </figure>`;
        default: return '';
      }
    };
    return list.map((p) => `
      <article class="story">
        <header class="story-cover">
          ${p.icon ? `<span class="story-icon sr"><img src="${esc(p.icon)}" alt=""></span>` : ''}
          <p class="story-no sr">${esc(p.no)}</p>
          <h2 class="story-title sr">${esc(p.title)}</h2>
        </header>
        <div class="story-body">${(p.blocks || []).map((b, i, arr) => block(b, p.who || '', arr[i - 1], arr[i + 1], p.faces)).join('')}</div>
      </article>`).join('');
  }

  function observeStories(scope) {
    const els = scope.querySelectorAll('.sr');
    if (App.reduceMotion() || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      scope.querySelectorAll('.sb-txt').forEach((t) => { t.innerHTML = slant(t.dataset.full); });
      return () => {};
    }
    // 답변은 화면에 들어오면 한 글자씩 "토독토독" 타이핑 (여러 개가 동시에 보이면 순서대로)
    const queue = [];
    let typing = false, alive = true, tTimer = null;
    function typeNext() {
      if (!alive || typing || !queue.length) return;
      typing = true;
      const el = queue.shift();
      const parts = String(el.dataset.full || '').split(/(\s+)/).filter(Boolean);
      const caret = document.createElement('i');
      caret.className = 'tw-caret';
      el.appendChild(caret);
      let pi = 0, ci = 0, cur = null, chars = [];
      (function tick() {
        if (!alive) return;
        if (pi >= parts.length) {
          setTimeout(() => caret.remove(), 500);
          typing = false; typeNext(); return;
        }
        const part = parts[pi];
        if (/^\s+$/.test(part)) {
          el.insertBefore(document.createTextNode(' '), caret);
          pi++; tTimer = setTimeout(tick, 30); return;
        }
        if (!cur) {
          cur = document.createElement('span'); cur.className = 'skw';
          el.insertBefore(cur, caret);
          chars = Array.from(part); ci = 0;
        }
        const ch = chars[ci++];
        cur.textContent += ch;
        if (ci >= chars.length) { cur = null; pi++; }
        const pause = /[.?!…]/.test(ch) ? 260 : /[,]/.test(ch) ? 140 : 26 + Math.random() * 30;
        tTimer = setTimeout(tick, pause);
      })();
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in'); io.unobserve(en.target);
        const t = en.target.querySelector('.sb-txt');
        if (t && !t.dataset.started) { t.dataset.started = '1'; queue.push(t); typeNext(); }
      });
    }, { rootMargin: '0px 0px -18% 0px', threshold: 0.01 });
    els.forEach((el) => io.observe(el));
    return () => { alive = false; clearTimeout(tTimer); io.disconnect(); };
  }

  /* ================= 3. COMIC INTRO ================= */
  App.route('intro', (root, _p, data) => {
    const intro = data.intro || {};
    const panels = intro.panels || [];
    root.innerHTML = `
      <section class="intro">
        <header class="intro-head">
          <span>${esc(intro.kicker || 'PROLOGUE')}</span>
          <span>${esc(intro.title || '')}</span>
          <span>SCROLL ↓</span>
        </header>
        ${panels.map((pn, i) => `
          <figure class="comic reveal">
            ${App.media(pn, `COMIC ${pad(i + 1)}`, 'comic-media')}
            ${pn.caption ? `<figcaption class="comic-cap">${esc(pn.caption)}</figcaption>` : ''}
          </figure>`).join('')}
        <div class="intro-end reveal">
          <p class="intro-time">${esc(intro.endTime || '02:47')}</p>
          <p class="intro-end-text">${esc(intro.endText || '')}</p>
          <a class="btn" href="#/call" data-go>CONTINUE →</a>
        </div>
      </section>`;
    return App.observeReveal(root);
  });

  /* ================= 4. INCOMING CALL ================= */
  const ICON_PHONE =
    '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/></svg>';
  const ICON_ALARM =
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="13" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 9v4l2.5 2M5 4 2.5 6.5M19 4l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const ICON_MSG =
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 4C6.8 4 3 7.2 3 11c0 2.2 1.3 4.2 3.4 5.4L6 20l3.6-2.2c.8.1 1.6.2 2.4.2 5.2 0 9-3.2 9-7S17.2 4 12 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const ICON_STATUS =
    '<svg viewBox="0 0 64 14" width="64" height="14" aria-hidden="true" fill="currentColor">' +
      '<rect x="0" y="9" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="7" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="13" rx="1"/>' +
      '<rect x="36" y="1" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="38.5" y="3.5" width="6" height="7" rx="1.5"/><rect x="60.5" y="5" width="2" height="4" rx="1"/></svg>';

  App.route('call', (root, _p, data) => {
    const c = data.call || {};
    const caller = c.caller || 'A사 담당자';
    const label = c.sliderLabel || '밀어서 사연보기';
    root.innerHTML = `
      <section class="call">
        <div class="phone${App.reduceMotion() ? '' : ' is-ringing'}">
          <div class="phone-status"><span>${esc(c.time || '02:47')}</span><span class="phone-island"></span>${ICON_STATUS}</div>
          <div class="caller">
            <div class="caller-avatar"><span>${esc(caller.trim().charAt(0))}</span></div>
            <p class="caller-sub">${esc(c.subtitle || '휴대전화')}</p>
            <h2 class="caller-name">${esc(caller)}</h2>
          </div>
          <div class="call-quick">
            <span>${ICON_ALARM}<em>알림</em></span>
            <span>${ICON_MSG}<em>메시지</em></span>
          </div>
          <div class="slider">
            <span class="slider-fill"></span>
            <span class="slider-label">${esc(label)}</span>
            <button class="slider-knob" type="button" role="slider" aria-label="${esc(label)}"
                    aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">${ICON_PHONE}</button>
          </div>
          <span class="phone-home" aria-hidden="true"></span>
        </div>
      </section>`;

    const slider = root.querySelector('.slider');
    const knob = root.querySelector('.slider-knob');
    const fill = root.querySelector('.slider-fill');
    const lab = root.querySelector('.slider-label');
    const INSET = 4;
    let startX = 0, x = 0, max = 0, dragging = false, done = false;

    const measure = () => { max = Math.max(0, slider.clientWidth - knob.offsetWidth - INSET * 2); };
    function set(v) {
      x = v;
      knob.style.transform = `translateX(${v}px)`;
      fill.style.width = `${v + knob.offsetWidth + INSET * 2}px`;
      lab.style.opacity = String(Math.max(0, 1 - v / (max * 0.55 || 1)));
      knob.setAttribute('aria-valuenow', String(Math.round((v / (max || 1)) * 100)));
    }
    function complete() {
      if (done) return;
      done = true;
      measure();
      set(max);
      slider.classList.add('is-done');
      setTimeout(() => App.go('#/archive'), 260);
    }

    knob.addEventListener('pointerdown', (e) => {
      if (done) return;
      dragging = true;
      measure();
      knob.setPointerCapture(e.pointerId);
      startX = e.clientX - x;
      slider.classList.add('is-drag');
    });
    knob.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      set(Math.min(max, Math.max(0, e.clientX - startX)));
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      slider.classList.remove('is-drag');
      if (x >= max * 0.9) complete();
      else set(0); // 스프링백 (CSS transition)
    };
    knob.addEventListener('pointerup', end);
    knob.addEventListener('pointercancel', end);
    knob.addEventListener('keydown', (e) => {
      if (['Enter', ' ', 'ArrowRight', 'End'].includes(e.key)) { e.preventDefault(); complete(); }
    });
  });

  /* ================= 7. DELIVERY (Finder) ================= */
  App.route('delivery', (root, _p, data) => {
    const d = data.delivery || {};
    const files = d.files || [];
    const folder = d.folder || '납품_최종';
    const FOLDER_ICON = '<svg viewBox="0 0 20 16" width="18" height="14" aria-hidden="true"><path d="M1 3a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

    root.innerHTML = `
      <section class="desk">
        <div class="finder">
          <div class="finder-bar">
            <span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="finder-nav" aria-hidden="true">‹ ›</span>
            <span class="finder-title">${FOLDER_ICON}${esc(folder)}</span>
          </div>
          <div class="finder-body">
            <nav class="finder-side" aria-label="Sidebar">
              <p>즐겨찾기</p>
              <span>최근 항목</span><span>데스크탑</span><span>다운로드</span>
              <span class="on">${esc(folder)}</span>
              <p>위치</p>
              <span>iCloud Drive</span><span>외장하드_백업3</span>
            </nav>
            <div class="finder-list">
              <div class="frow frow--head" aria-hidden="true">
                <span>이름</span><span class="fc-date">수정일</span><span class="fc-size">크기</span><span class="fc-kind">종류</span>
              </div>
              <ul class="files"></ul>
            </div>
          </div>
          <div class="finder-status"><span class="fcount">0개 항목</span></div>
        </div>

        <div class="ql" role="dialog" aria-live="polite" hidden>
          <div class="ql-bar"><span class="ql-name"></span><button type="button" class="ql-close">CLOSE</button></div>
          <p class="ql-text"></p>
        </div>

        <div class="desk-foot">
          <a class="link-inv" href="#/archive" data-go>← 외주_사례</a>
          <span>${esc(d.note || '')}</span>
        </div>
      </section>`;

    const list = root.querySelector('.files');
    const countEl = root.querySelector('.fcount');
    const ql = root.querySelector('.ql');
    const qlName = root.querySelector('.ql-name');
    const qlText = root.querySelector('.ql-text');

    function openQL(f) {
      if (!f.testimony) { ql.hidden = true; return; }
      qlName.textContent = f.name;
      qlText.textContent = f.testimony;
      ql.hidden = false;
    }
    root.querySelector('.ql-close').addEventListener('click', () => { ql.hidden = true; });

    function addFile(f, i) {
      const li = document.createElement('li');
      li.innerHTML =
        `<button type="button" class="frow" data-i="${i}">` +
          `<span class="fname"><span class="ficon" aria-hidden="true">Ai</span><em></em>${f.testimony ? '<b class="fdot" aria-hidden="true"></b>' : ''}</span>` +
          `<span class="fc-date">${esc(f.date || '')}</span>` +
          `<span class="fc-size">${esc(f.size || '')}</span>` +
          `<span class="fc-kind">${esc(f.kind || 'Illustrator 문서')}</span>` +
        '</button>';
      li.querySelector('em').textContent = f.name;
      list.appendChild(li);
      list.scrollTop = list.scrollHeight;
      countEl.textContent = `${i + 1}개 항목`;
    }

    list.addEventListener('click', (e) => {
      const btn = e.target.closest('.frow');
      if (!btn) return;
      list.querySelectorAll('.frow.sel').forEach((el) => el.classList.remove('sel'));
      btn.classList.add('sel');
      openQL(files[Number(btn.dataset.i)]);
    });

    // 파일이 하나씩 "쌓이는" 연출
    let i = 0;
    let timer = null;
    if (App.reduceMotion()) files.forEach(addFile);
    else {
      timer = setInterval(() => {
        if (i >= files.length) { clearInterval(timer); return; }
        addFile(files[i], i); i++;
      }, 160);
    }

    // 창 드래그 (마우스 기기)
    const finder = root.querySelector('.finder');
    const bar = root.querySelector('.finder-bar');
    let drag = null, ox = 0, oy = 0;
    bar.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      drag = { sx: e.clientX - ox, sy: e.clientY - oy };
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag) return;
      ox = e.clientX - drag.sx; oy = e.clientY - drag.sy;
      finder.style.transform = `translate(${ox}px, ${oy}px)`;
    });
    const stop = () => { drag = null; };
    bar.addEventListener('pointerup', stop);
    bar.addEventListener('pointercancel', stop);

    const onKey = (e) => { if (e.key === 'Escape') ql.hidden = true; };
    document.addEventListener('keydown', onKey);
    return () => { clearInterval(timer); document.removeEventListener('keydown', onKey); };
  });
})();
