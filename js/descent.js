/* ------------------------------------------------------------
 * 인물 이야기 — 하강 구조 (페이드아웃 문장 바로 다음)
 *   data/people.js 의 "descents" 배열을 순서대로 그림. 첫 항목 = 오리.
 *   지상(1F)에서 시작해 스크롤할수록 지하로 내려감. 다음 인물은 이어지는 층(B6~)부터.
 *   - 오른쪽 위 층 표시: 인물 구간에서만 보임
 *   - 배경: 각 층의 tone 색으로 스크롤에 따라 조금씩 어두워짐, 어두우면 글자가 흰색으로
 * 모든 내용은 스크롤만으로 보임. 시간 기반 애니메이션은 '등장'에만 쓰고,
 * 장면 연출(calendar · call · break · code · question)은 스크롤 위치에 연동.
 * ---------------------------------------------------------- */
(function () {
  'use strict';

  /* ===== 조절용 상수 ===== */
  const DC = {
    DARK_AT: 0.45,           // 배경 밝기(0~1)가 이보다 낮으면 글자를 흰색으로
    BG_SAMPLE: 0.5,          // 배경색을 정할 기준점 (화면 위에서부터 비율)
    FLOOR_AT: 0.5,           // 층 표시가 바뀌는 기준점 (화면 위에서부터 비율)
    SAY_MIN: 320,            // 말풍선 "•••" 최소 시간 (ms)
    SAY_PER_CHAR: 5,         // 글자 수마다 더해지는 시간 (ms)
    SAY_MAX: 850,            // 말풍선 "•••" 최대 시간 (ms)
    SAY_FAST: 90,            // 여러 말풍선이 한꺼번에 보일 때 간격 (ms)
    ALERT_SEEN: 0.9,         // alert: 맥 화면이 이만큼(비율) 화면 안에 들어오면 '띠링'
    ALERT_DELAY: 350,        // alert: 화면이 다 보이고 나서 알림이 뜨기까지 (ms)
    CAL_STEP: 0.6,           // calendar: 날짜 한 칸 넘어가는 데 필요한 스크롤 (화면 높이 비율)
    CALL_VH: 3.6,            // call: 장면 길이 (화면 높이 배수)
    CALL_BLINKS: [[0.04, 0.08], [0.12, 0.16], [0.2, 0.23]],   // call: 화면이 깜박이는 구간들
    CALL_DARK: [0.14, 0.28], // call: 배경이 새벽처럼 어두워지는 구간
    CALL_BLUR: [0.22, 0.42], // (사용 안 함) 예전: 화면이 흐려지는 구간
    CALL_BLUR_PX: 6,         // (사용 안 함) 예전: 흐려졌을 때 blur(px)
    CALL_PHONE: [0.24, 0.36],// call: 아이폰 수신 화면이 뜨는 구간 (뜬 뒤엔 울림)
    CALL_ANSWER: [0.5, 0.6], // call: '밀어서 받기'가 밀리며 전화를 받는 구간 (버튼을 눌러도 받음)
    CALL_QUOTE: [0.66, 0.78],// call: 폰 아래 이탤릭 인용이 떠오르는 구간
    BREAK_VH: 2.8,           // break: 장면 길이 (화면 높이 배수)
    BREAK_RANGE: [0.08, 0.85], // break: 깨지기 시작 ~ 다 깨짐
    BREAK_MOVE: 90,          // break: 요소가 어긋나는 최대 거리(px)
    BREAK_ROT: 16,           // break: 요소가 기우는 최대 각도(deg)
    CODE_LINE_VH: 0.9,       // code: 대사 한 줄당 스크롤 (화면 높이 배수)
    QUESTION_VH: 2.2,        // question: 장면 길이 (화면 높이 배수)
    QUESTION_ANSWER: [0.4, 0.6], // question: 답이 떠오르는 구간
    FADE_VH: 1.6,            // fade: 어두워지는 구간 기본 길이 (화면 높이 배수)
    // --- 판다 이야기에서 새로 쓰는 장면 ---
    CHAP_NUM: false,         // 구간 제목 앞 번호(1. 2. 3. …): false = 안 붙임 (층 이름 B1·B2…가 대신)
    GLITCH_VH: 2.4,          // glitch: 장면 길이 (화면 높이 배수)
    GLITCH_STRIPS: 14,       // glitch: 글자를 가로로 몇 줄로 잘라서 밀지
    GLITCH_STEPS: 70,        // (사용 안 함) 예전: 스크롤에 따라 모양이 바뀌던 횟수. 지금은 화면이 보이는 동안 저절로 지직거림
    GLITCH_BURST_MS: [250, 700],  // glitch: 한 번 지직거리는 시간 (최소~최대, ms)
    GLITCH_CALM_MS: [350, 1300],  // glitch: 지직거림 사이에 멀쩡히 보이는 시간 (최소~최대, ms)
    GLITCH_TICK_MS: [50, 120],    // glitch: 지직거리는 동안 모양이 바뀌는 간격 (ms)
    GLITCH_CUE_HIDE: 0.8,    // glitch: 오른쪽 아래 '스크롤하기 ↓'가 사라지는 지점 (장면 안 비율)
    GLITCH_SHIFT: 70,        // glitch: 줄이 옆으로 밀리는 최대 거리(px, 화면 폭 1200px 기준 — 좁은 화면은 비율대로 줄어듦)
    GLITCH_JIT_MS: 90,       // glitch: 순간 떨림 길이 (ms)
    FILES_STEP: 0.22,        // files: 파일 하나 떠오르는 데 필요한 스크롤 (화면 높이 비율)
    INBOX_STEP: 0.2,         // inbox: 메시지 한 줄 쌓이는 데 필요한 스크롤
    INBOX_ASK: 0.3,          // inbox: '클릭하시겠습니까?' 창이 뜨는 지점 (장면 안 비율)
    INBOX_BONUS_MS: [260, 60], // inbox: 확인을 누른 뒤 메시지가 쌓이는 간격 (처음 → 가장 빠를 때, ms)
    INBOX_BONUS_KEEP: 40,    // inbox: 화면에 남겨둘 보너스 메시지 수 (넘으면 아래부터 지움)
    THREAD_STEP: 0.32,       // thread: 대화 한 줄 넘어가는 데 필요한 스크롤
    FLIP_STEP: 0.24,         // calendar(flip): 달력 한 장 넘어가는 데 필요한 스크롤 (누르지 않아도 스크롤로 넘어감)
    FLIP_ANGLE: 110,         // calendar(flip): 한 장이 위로 넘어갈 때 접히는 각도(deg)
    CLOSE_VH: 3.4,           // close: 장면 길이 (화면 높이 배수)
    CLOSE_SHUT: [0.04, 0.3], // close: 천장과 바닥이 맞닿는 구간
    CLOSE_LINES: [0.36, 0.86], // close: 정리 문장들이 한 줄씩 떠오르는 구간
    MAP_ROW: 26,             // 단면도: 층 한 칸 높이(px, 모바일은 CSS 에서 줄어듦)
    MAP_PEEK_MS: 1800        // (사용 안 함) 예전: 모바일 단면도가 층이 바뀔 때만 잠깐 보이던 시간 (ms)
  };

  const esc = (s) => App.esc(s);
  const br = (t) => String(t ?? '').split('\n').map(esc).join('<br>');

  /* 용어 표시: term 블록이 있는 단어는 본문에 처음 나올 때 파란색으로 */
  let termLeft = [];
  function tx(t) {
    let h = br(t);
    termLeft = termLeft.filter((w) => {
      const e = esc(w), i = h.indexOf(e);
      if (i < 0) return true;
      h = h.slice(0, i) + `<em class="dc-word">${e}</em>` + h.slice(i + e.length);
      return false;
    });
    return h;
  }
  const reduce = () => App.reduceMotion();
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const seg = (p, [a, b]) => clamp01((p - a) / (b - a));
  const noteIcon = (kind) => (App.ICONS || {})[kind === 'call' ? 'call' : 'message'] || '';

  /* ---------- 층 번호: "1F" → 1, "B1" → -1 ---------- */
  const floorNum = (f) => {
    const s = String(f || '').trim().toUpperCase();
    let m = /^B(\d+)$/.exec(s); if (m) return -Number(m[1]);
    m = /^(\d+)F$/.exec(s); return m ? Number(m[1]) : null;
  };
  const floorName = (n) => (n > 0 ? `${n}F` : `B${-n}`);
  const below = (n) => (n - 1 === 0 ? -1 : n - 1);

  /* ---------- 색 ---------- */
  const hex = (c) => {
    let s = String(c || '#ffffff').replace('#', '');
    if (s.length === 3) s = s.split('').map((x) => x + x).join('');
    return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) || 0);
  };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  /* ---------- 얼굴 ---------- */
  function avatar(d, face) {
    const src = d.faces ? d.faces + (face || 'meh') + '.svg' : (d.avatar || d.icon || '');
    return `<span class="dc-av" aria-hidden="true"><i>${esc((d.name || d.who || '?').charAt(0))}</i>${src ? `<img src="${esc(src)}" alt="" data-ph>` : ''}</span>`;
  }

  /* ================= 블록 ================= */
  function talk(d, b, first) {
    return `
      <div class="dc-tk sr${first ? ' first' : ''}${b.clear ? ' dc-clear' : ''}">
        ${avatar(d, b.face)}
        <div class="dc-tk-col">
          ${first ? `<span class="dc-tk-name">${esc(d.name || d.who)}</span>` : ''}
          <p class="dc-bub"><span class="dc-tk-txt">${tx(b.text)}</span></p>
        </div>
      </div>`;
  }

  // Finder 문서 아이콘 (흑백 + 작은 라벨)
  const FILE_ICON = '<svg viewBox="0 0 64 80" aria-hidden="true"><path d="M6 2h36l16 16v58a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#c9c9ce" stroke-width="2"/><path d="M42 2v14a2 2 0 0 0 2 2h14" fill="#f2f2f4" stroke="#c9c9ce" stroke-width="2"/><rect x="14" y="40" width="36" height="20" rx="3" fill="#111"/><text x="32" y="55" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-size="13" font-weight="700" fill="#fff">AI</text></svg>';
  // 법원 건물 (임시 그림: 납작한 회색 면)
  const COURT_SVG = '<svg class="dc-court-bd" viewBox="0 0 400 260" aria-hidden="true"><path d="M200 18 372 78H28Z" fill="#cfcfd2"/><rect x="40" y="78" width="320" height="16" fill="#bdbdc1"/>' +
    [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${58 + i * 54}" y="100" width="22" height="118" fill="#d9d9dc"/>`).join('') +
    '<rect x="32" y="218" width="336" height="14" fill="#bdbdc1"/><rect x="16" y="232" width="368" height="16" fill="#cfcfd2"/><circle cx="200" cy="56" r="9" fill="#fff" opacity=".8"/></svg>';

  // 아이폰 통화 화면 아이콘 (흰 선/면)
  const sv = (d, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IPH = {
    phone: sv('<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>', true),
    alarm: sv('<circle cx="12" cy="13" r="7"/><path d="M12 10v3l2 1.5M4.5 4.5l2.5-2M19.5 4.5l-2.5-2"/>'),
    message: sv('<path d="M20 11.5c0 3.9-3.6 7-8 7-1 0-2-.15-2.9-.45L5 19.5l1.2-3.3C4.8 14.9 4 13.3 4 11.5c0-3.9 3.6-7 8-7s8 3.1 8 7z"/>'),
    mute: sv('<path d="M9 9V6a3 3 0 0 1 5.8-1M15 10v1a3 3 0 0 1-4.6 2.5M19 11a7 7 0 0 1-1.4 4.2M5 11a7 7 0 0 0 10.6 6M12 18v3M4 4l16 16"/>'),
    keypad: sv([6, 12, 18].map((y) => [6, 12, 18].map((x) => `<circle cx="${x}" cy="${y - 1}" r="1.6"/>`).join('')).join('') + '<circle cx="12" cy="22" r="1.6"/>', true),
    speaker: sv('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    add: sv('<path d="M12 5v14M5 12h14"/>'),
    video: sv('<rect x="3" y="7" width="12" height="10" rx="2.2" fill="currentColor" stroke="none"/><path d="M16 10.5l5-3v9l-5-3z" fill="currentColor" stroke="none"/>'),
    contact: sv('<circle cx="12" cy="8.5" r="3.6"/><path d="M5 19.5c.8-3.4 3.6-5.2 7-5.2s6.2 1.8 7 5.2z"/>', true),
    signal: '<svg viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx=".8" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx=".8" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx=".8" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx=".8" fill="currentColor"/></svg>',
    wifi: '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.2 6.7a6.8 6.8 0 0 1 9.6 0l-1.5 1.5a4.7 4.7 0 0 0-6.6 0zM.8 4.3a10.2 10.2 0 0 1 14.4 0l-1.5 1.5a8.1 8.1 0 0 0-11.4 0z" fill="currentColor"/></svg>',
    battery: '<svg viewBox="0 0 27 12" aria-hidden="true"><rect x=".5" y=".5" width="23" height="11" rx="3" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="9" height="8" rx="1.6" fill="currentColor"/><path d="M25 4v4c.8-.3 1.3-1.1 1.3-2S25.8 4.3 25 4z" fill="currentColor" opacity=".45"/></svg>'
  };

  const MAC_ICON = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor"/></svg>';

  function codeText() {
    // 화면 가득 흐르는 가짜 코드
    const src = [
      '<!DOCTYPE html>', '<html lang="ko">', '<head>', '  <meta charset="utf-8">', '  <title>NEW SINGLE — PROMOTION</title>',
      '  <link rel="stylesheet" href="css/promo.css">', '</head>', '<body>', '  <main id="stage" data-release="D-3">',
      '    <section class="hero" data-scroll="pin">', '      <canvas id="cover"></canvas>', '      <h1 class="title">NEW SINGLE</h1>',
      '    </section>', '    <section class="teaser" data-scroll="reveal">', '      <video src="media/teaser.mp4" muted playsinline></video>',
      '    </section>', '  </main>', '  <script src="js/promo.js"></script>', '</body>', '</html>', '',
      '// promo.js', "const stage = document.getElementById('stage');", "const cover = document.getElementById('cover');",
      'const api = await fetch(CONFIG.ASSET_SERVER + \'/release\');', 'if (!api.ok) {', "  console.error('asset server not ready');",
      '  showFallback(stage);', '}', 'window.addEventListener(\'scroll\', () => {', '  const p = scrollY / (stage.offsetHeight - innerHeight);',
      '  cover.style.setProperty(\'--p\', p.toFixed(3));', '  if (p > 0.5) stage.classList.add(\'is-open\');', '});', '',
      'function showFallback(el) {', "  el.innerHTML = '<p>잠시 후 다시 시도해주세요</p>';", '}', '',
      '/* TODO: 서버 준비 확인 (클라이언트 측) */', '/* TODO: 영상 파일 전달 받기 */', '/* TODO: 도메인 연결 */'
    ];
    return src.concat(src).map(esc).join('\n');
  }

  function block(d, b, prev) {
    switch (b.type) {
      case 'profile': return `
        <div class="dc-profile">
          ${d.icon ? `<div class="dc-pf-pic sr"><img src="${esc(d.icon)}" alt="${esc(d.name)} 그림" data-ph></div>` : ''}
          <p class="dc-pf-name sr">${esc(b.name || d.name)}</p>
          ${b.kind || d.kind ? `<p class="dc-pf-kind sr">${esc(b.kind || d.kind)}</p>` : ''}
          ${b.text ? `<p class="dc-pf-text sr">${tx(b.text)}</p>` : ''}
        </div>
        ${b.question ? `<div class="dc-keyq"><p class="sr">${br(b.question)}</p></div>` : ''}`;
      // tag: 일화 옆에 붙는 작은 정보 라벨 (macOS 정보 가져오기처럼 항목명 | 값)
      //   { "type": "tag", "items": [ { "k": "가장 늦은 연락", "v": "오전 2:00 · A사 담당자" } ] }
      case 'tag': {
        const items = (b.items || []).filter((x) => x && (x.k || x.v));
        if (!items.length) return '';
        const after = prev && prev.type === 'a' ? ' dc-tag-w--a' : '';
        return `<div class="dc-tag-w sr${after}"><dl class="dc-tag">${items.map((x) => `<div><dt>${esc(x.k || '')}</dt><dd>${tx(x.v)}</dd></div>`).join('')}</dl></div>`;
      }
      case 'keyq': return `<div class="dc-keyq${b.italic ? ' dc-keyq--i' : ''}"><p class="sr">${br(b.text)}</p></div>`;
      case 'term': return `
        <aside class="dc-term sr" aria-label="용어 설명: ${esc(b.word)}">
          <p class="dc-term-k">${esc(b.label || '용어')}</p>
          <p class="dc-term-w">${esc(b.word)}</p>
          <p class="dc-term-t">${br(b.text)}</p>
        </aside>`;
      case 'q': return `<p class="dc-q sr"><b>Q.</b> ${tx(b.text)}</p>`;
      case 'a': return talk(d, b, !(prev && prev.type === 'a'));
      case 'note': return `<p class="dc-note sr">${tx(b.text)}</p>`;
      case 'line': return `<div class="dc-line"><p class="sr">${br(b.text)}</p></div>`;
      case 'quote': return `
        <figure class="dc-quote">
          ${b.lead ? `<p class="dc-quote-lead sr">${br(b.lead)}</p>` : ''}
          <blockquote class="sr">${br(b.text)}</blockquote>
          ${b.caption ? `<figcaption class="sr">— ${esc(b.caption)}</figcaption>` : ''}
        </figure>`;
      case 'notis': return `
        <div class="dc-notis">
          ${(b.items || []).map((x, i) => `
            <div class="mn sr" style="transition-delay:${i * 0.5}s">
              <div class="mn-ic">${noteIcon(x.kind)}</div>
              <div class="mn-txt"><div class="mn-row"><b>${esc(x.sender)}</b><span>${esc(x.time)}</span></div><p>${esc(x.text)}</p></div>
            </div>`).join('')}
          ${b.caption ? `<p class="dc-cap sr">${esc(b.caption)}</p>` : ''}
        </div>`;
      case 'alert': return `
        <div class="dc-alert sr${b.mood ? ' is-' + esc(b.mood) : ''}">
          <div class="dc-mac">
            <div class="dc-mac-bar">${MAC_ICON}<span>${esc(b.clock || '')}</span></div>
            <div class="mn dc-alert-n" role="status">
              <div class="mn-ic">${noteIcon(b.kind)}</div>
              <div class="mn-txt"><div class="mn-row"><b>${esc(b.sender)}</b><span>${esc(b.time || '지금')}</span></div><p>${esc(b.text)}</p></div>
            </div>
            ${b.image ? `<img class="dc-alert-pic" src="${esc(b.image)}" alt="${esc(b.imageAlt || '')}" data-ph>` : ''}
          </div>
          ${b.caption ? `<p class="dc-cap">${esc(b.caption)}</p>` : ''}
        </div>`;
      case 'calendar': {
        // flip: 달력을 누르면(또는 스크롤하면) 한 장씩 위로 넘어감 (1월 → 12월)
        //   가운데 hint('달력을 눌러보세요!'), 마지막 장까지 가면 아래에 caption
        if (b.flip) {
          const pages = (b.pages || []).filter(Boolean);
          const n = pages.length || 1;
          const cells = Array.from({ length: 35 }, (_, k) => `<i>${k < 3 || k > 32 ? '' : k - 2}</i>`).join('');
          return `
          <div class="dc-flip" data-scene="flip" data-n="${n}" style="height:${100 + (n * DC.FLIP_STEP + 0.8) * 100}vh">
            <div class="dc-stick">
              <button type="button" class="dc-flip-stack" aria-label="달력 한 장 넘기기">
                ${pages.map((m, i) => `
                  <div class="dc-page" style="z-index:${n - i}">
                    <div class="dc-page-top" aria-hidden="true"><i></i><i></i></div>
                    <b class="dc-page-m">${esc(m)}</b>
                    <div class="dc-page-grid" aria-hidden="true">${cells}</div>
                  </div>`).join('')}
                ${b.hint === '' ? '' : `<span class="dc-flip-hint">${esc(b.hint || '달력을 눌러보세요!')}</span>`}
              </button>
              ${b.caption ? `<p class="dc-flip-cap" aria-live="polite">${esc(b.caption)}</p>` : ''}
            </div>
          </div>`;
        }
        const days = (b.days || []).filter(Boolean);
        const n = Math.max(1, days.length);
        const last = days[days.length - 1] || {};
        const msg = last.message;
        return `
        <div class="dc-cal" data-scene="cal" data-n="${n}" style="height:${100 + (n + 0.8) * DC.CAL_STEP * 100}vh">
          <div class="dc-stick">
            <div class="dc-cal-win">
              <div class="dc-win-bar"><span class="fd-lights" aria-hidden="true"><i></i><i></i><i></i></span><span>${esc(b.title || '캘린더')}</span></div>
              <div class="dc-cal-row" style="--n:${n}">
                ${days.map((x, i) => `
                  <div class="dc-cell" data-i="${i}">
                    <span class="dc-cell-d">${esc(x.date || '')}</span>
                    <b class="dc-cell-l">${esc(x.label || '')}</b>
                    ${x.sub ? `<span class="dc-cell-s">${esc(x.sub)}</span>` : ''}
                    ${x.stamp ? `<span class="dc-stamp" aria-hidden="true"><img src="${esc(x.stamp)}" alt="" data-ph></span>` : ''}
                  </div>`).join('')}
              </div>
              ${msg ? `
              <div class="mn dc-cal-n">
                <div class="mn-ic">${noteIcon(msg.kind)}</div>
                <div class="mn-txt"><div class="mn-row"><b>${esc(msg.sender)}</b><span>${esc(msg.time || '')}</span></div><p>${esc(msg.text)}</p></div>
              </div>` : ''}
            </div>
            ${b.caption ? `<p class="dc-cap">${esc(b.caption)}</p>` : ''}
          </div>
        </div>`;
      }
      // call: 새벽에 아이폰이 울림 → (스크롤 또는 버튼으로) 받음 → 통화 화면 + 폰 아래 이탤릭 인용
      case 'call': {
        const clock = (String(b.clock || b.time || '').match(/\d{1,2}:\d{2}/) || [''])[0];   // 상태바 시각 (오전 2:00 → 2:00)
        const btn = (icon, label) => `<span class="dc-iph-b"><i>${IPH[icon]}</i>${esc(label)}</span>`;
        return `
        <div class="dc-call" data-scene="call" style="height:${DC.CALL_VH * 100}vh">
          <div class="dc-stick dc-call-stage">
            <div class="dc-call-dark"></div>
            <div class="dc-iph-wrap">
              <div class="dc-iph" role="group" aria-label="${esc(b.caller)} 전화 수신 ${esc(b.time || '')}">
                <div class="dc-iph-screen">
                  <div class="dc-iph-status" aria-hidden="true"><b>${esc(clock)}</b><i class="dc-iph-island"></i><span>${IPH.signal}${IPH.wifi}${IPH.battery}</span></div>
                  <div class="dc-iph-in">
                    <p class="dc-iph-sub">${esc(b.subtitle || '휴대전화')}</p>
                    <p class="dc-iph-name">${esc(b.caller || '')}</p>
                    <div class="dc-iph-quick" aria-hidden="true">${btn('alarm', '알림')}${btn('message', '메시지')}</div>
                    <button type="button" class="dc-iph-slide" aria-label="전화 받기">
                      <span class="dc-iph-knob">${IPH.phone}</span><span class="dc-iph-lbl">${esc(b.slide || '밀어서 받기')}</span>
                    </button>
                  </div>
                  <div class="dc-iph-on" aria-hidden="true">
                    <p class="dc-iph-name">${esc(b.caller || '')}</p>
                    <p class="dc-iph-timer">00:00</p>
                    <div class="dc-iph-grid">${btn('mute', '소리 끔')}${btn('keypad', '키패드')}${btn('speaker', '스피커')}${btn('add', '통화 추가')}${btn('video', 'FaceTime')}${btn('contact', '연락처')}</div>
                    <span class="dc-iph-end">${IPH.phone}</span>
                  </div>
                  <i class="dc-iph-home" aria-hidden="true"></i>
                </div>
              </div>
            </div>
            <blockquote class="dc-call-q">“${String(b.quote || '').split('\n').map(esc).join(' <br>')}”</blockquote>
            <div class="dc-call-blink"></div>
          </div>
        </div>`;
      }
      case 'break': {
        // 요소마다 어긋나는 방향·각도를 고정된 값으로 (새로고침해도 같은 모양으로 깨짐)
        let k = 0;
        const bk = (cls, inner = '') => {
          k++;
          const r = (s) => (Math.sin(k * 12.9898 + s * 78.233) * 43758.5453) % 1;
          return `<div class="dc-bk ${cls}" style="--dx:${r(1).toFixed(3)};--dy:${(Math.abs(r(2)) + 0.2).toFixed(3)};--rt:${r(3).toFixed(3)}">${inner}</div>`;
        };
        return `
        <div class="dc-break" data-scene="break" style="height:${DC.BREAK_VH * 100}vh">
          <div class="dc-stick">
            <div class="dc-browser">
              <div class="dc-win-bar dc-br-bar"><span class="fd-lights" aria-hidden="true"><i></i><i></i><i></i></span><span class="dc-url">${esc(b.url || 'promo-site.html')}</span></div>
              <div class="dc-site" aria-hidden="true">
                <div class="dc-site-nav">${bk('dc-logo', esc(b.logo || 'NEW SINGLE'))}${bk('dc-nav-i')}${bk('dc-nav-i')}${bk('dc-nav-i')}</div>
                ${bk('dc-hero', `<span>${esc(b.headline || 'COMING SOON')}</span>`)}
                <div class="dc-site-txt">${bk('dc-tl')}${bk('dc-tl dc-tl--s')}</div>
                <div class="dc-site-cards">${bk('dc-card')}${bk('dc-card')}${bk('dc-card')}</div>
                ${bk('dc-btn', esc(b.button || 'PRE-SAVE'))}
              </div>
              <p class="dc-br-err">${esc(b.error || '페이지를 표시할 수 없습니다.')}</p>
            </div>
            ${b.caption ? `<p class="dc-cap">${esc(b.caption)}</p>` : ''}
          </div>
        </div>`;
      }
      case 'code': {
        const lines = (b.lines || []).filter(Boolean);
        return `
        <div class="dc-code" data-scene="code" data-n="${lines.length}" style="height:${100 + (lines.length + 0.6) * DC.CODE_LINE_VH * 100}vh">
          <div class="dc-stick dc-code-stage">
            <pre class="dc-code-txt" aria-hidden="true">${codeText()}</pre>
            <div class="dc-code-lines">${lines.map((l) => `<p class="dc-cl">${br(l)}</p>`).join('')}</div>
          </div>
        </div>`;
      }
      case 'fade': return `
        <div class="dc-fade" data-fade-tone="${esc(b.tone || '#0a0a0a')}" style="height:${(Number(b.vh) || DC.FADE_VH) * 100}vh">
          ${b.text ? `<p class="dc-fade-t">${br(b.text)}</p>` : ''}
        </div>`;
      case 'question': return `
        <div class="dc-question" data-scene="question" style="height:${DC.QUESTION_VH * 100}vh">
          <div class="dc-stick">
            <p class="dc-qq">${br(b.text)}</p>
            ${b.answer ? `<p class="dc-qa">${br(b.answer)}</p>` : ''}
          </div>
        </div>`;
      /* ----- 판다 이야기에서 새로 쓰는 블록 ----- */
      // glitch: 화면 가득 이탤릭 큰 글씨가 저절로 지직지직 깨짐 (흑백 가로 줄 밀림 + 순간 떨림)
      //   오른쪽 아래에 작게 '스크롤하기 ↓' (cue 로 문구 변경, "cue": "" 면 없음)
      case 'glitch': {
        const N = DC.GLITCH_STRIPS;
        const t = br(b.text);
        const strips = Array.from({ length: N }, (_, i) =>
          `<p class="dc-gl-t dc-gl-s" style="--a:${(i * 100 / N).toFixed(3)}%;--b:${(100 - (i + 1) * 100 / N).toFixed(3)}%">${t}</p>`).join('');
        return `
        <div class="dc-gl" data-scene="glitch" style="height:${DC.GLITCH_VH * 100}vh">
          <div class="dc-stick">
            <div class="dc-gl-box" role="img" aria-label="${esc(b.text)}">
              <p class="dc-gl-t dc-gl-base" aria-hidden="true">${t}</p>
              <div aria-hidden="true">${strips}</div>
            </div>
            ${b.cue === '' ? '' : `<p class="dc-gl-cue" aria-hidden="true">${esc(b.cue || '스크롤하기')}<span class="dc-gl-arrow">↓</span></p>`}
          </div>
        </div>`;
      }
      // files: 수정 파일 아이콘들이 화면을 가득 채우며 하나씩 떠오름 (Finder 아이콘)
      case 'files': {
        const items = (b.items || []).filter(Boolean);
        const n = items.length || 1;
        return `
        <div class="dc-files" data-scene="files" data-n="${n}" style="height:${100 + (n * DC.FILES_STEP + 0.6) * 100}vh">
          <div class="dc-stick">
            <div class="dc-files-desk">
              ${items.map((f, i) => {
                // 화면 전체에 고르게 흩어지도록 (새로고침해도 같은 자리)
                const x = 10 + ((i * 0.618 + 0.13) % 1) * 80;
                const y = 12 + ((i * 0.382 + (i % 3) * 0.21) % 1) * 70;
                const r = ((i * 37) % 17) - 8;
                const sc = 0.9 + (i / n) * 0.55;
                return `<div class="dc-file${i === n - 1 ? ' is-last' : ''}" style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--r:${r}deg;--s:${sc.toFixed(2)};z-index:${i + 1}">
                  <span class="dc-file-ic">${FILE_ICON}</span><span class="dc-file-n">${esc(f)}</span></div>`;
              }).join('')}
            </div>
            ${b.caption ? `<p class="dc-cap dc-files-cap">${esc(b.caption)}</p>` : ''}
          </div>
        </div>`;
      }
      // inbox: 메시지 앱 대화 목록에 연락이 위에서부터 계속 쌓임 + '클릭하시겠습니까?' (클릭은 덤)
      case 'inbox': {
        const items = (b.items || []).filter(Boolean);
        const n = items.length || 1;
        const row = (x, i) => `
          <li class="dc-ib-row" data-i="${i}">
            <span class="dc-ib-dot" aria-hidden="true"></span>
            <span class="dc-ib-av" aria-hidden="true">${esc((x.sender || '?').charAt(0))}</span>
            <span class="dc-ib-tx"><b>${esc(x.sender)}</b><em>${esc(x.text)}</em></span>
            <time>${esc(x.time || '')}</time>
          </li>`;
        return `
        <div class="dc-inbox" data-scene="inbox" data-n="${n}" style="height:${100 + (n * DC.INBOX_STEP + 0.8) * 100}vh"
             data-more="${esc(JSON.stringify(b.more || items.map((x) => x.text)))}" data-sender="${esc((items[0] || {}).sender || '')}">
          <div class="dc-stick">
            <div class="dc-ib-win">
              <div class="dc-win-bar"><span class="fd-lights" aria-hidden="true"><i></i><i></i><i></i></span><span>${esc(b.title || '메시지')}</span><b class="dc-ib-badge" aria-label="읽지 않은 메시지">0</b></div>
              <ul class="dc-ib-list">${items.map(row).reverse().join('')}</ul>
              <div class="dc-ib-dlg" role="alertdialog" aria-label="${esc(b.confirm || '클릭하시겠습니까?')}">
                <p>${esc(b.confirm || '클릭하시겠습니까?')}</p>
                <button type="button" class="dc-ib-ok">${esc(b.button || '확인')}</button>
              </div>
            </div>
          </div>
        </div>`;
      }
      // thread: 메시지 대화가 스크롤에 따라 한 줄씩 (자동 재생 아님). 마지막 system 에서 창이 회색으로 죽음
      case 'thread': {
        const items = (b.items || []).filter(Boolean);
        const n = items.length || 1;
        const it = (x) => {
          if (x.type === 'time') return `<p class="ms ms--time">${esc(x.text)}</p>`;
          if (x.type === 'status') return `<p class="ms ms--read dc-th-st">${esc(x.text)}</p>`;
          if (x.type === 'system') return `<p class="ms dc-th-sys">${esc(x.text)}</p>`;
          return `<div class="ms ms--${x.type === 'me' ? 'me' : 'them'}">${esc(x.text)}</div>`;
        };
        return `
        <div class="dc-th" data-scene="thread" data-n="${n}" style="height:${100 + (n * DC.THREAD_STEP + 0.6) * 100}vh">
          <div class="dc-stick">
            <div class="dc-th-win">
              <header class="dc-th-head"><span class="dc-th-ava" aria-hidden="true">${esc((b.contact || '?').charAt(0))}</span><span>${esc(b.contact || '')}</span></header>
              <div class="dc-th-list" role="log">${items.map(it).join('')}</div>
            </div>
          </div>
        </div>`;
      }
      // court: 단순한 법원 건물 앞에 지친 동물이 엎드려 있음 (image 를 넣으면 건물 대신 그 그림)
      case 'court': return `
        <figure class="dc-court sr">
          <div class="dc-court-pic">
            ${b.image ? `<img class="dc-court-bd" src="${esc(b.image)}" alt="${esc(b.label || '')}" data-ph>` : COURT_SVG}
            ${d.icon ? `<img class="dc-court-an" src="${esc(d.icon)}" alt="지친 ${esc(d.name)}" data-ph>` : ''}
          </div>
          ${b.label ? `<figcaption class="dc-cap">${esc(b.label)}</figcaption>` : ''}
        </figure>`;
      // close: 천장과 바닥이 맞닿으며 화면이 검게 닫히고, 정리 문장이 한 줄씩
      case 'close': return `
        <div class="dc-close" data-scene="close" data-fade-tone="#000000" style="height:${DC.CLOSE_VH * 100}vh">
          <div class="dc-stick dc-close-stage">
            <div class="dc-close-ceil"></div>
            <div class="dc-close-floor"></div>
            <div class="dc-close-lines">${(b.lines || []).map((l) => `<p>${br(l)}</p>`).join('')}</div>
          </div>
        </div>`;
      default: return '';
    }
  }

  /* ================= 조립 ================= */
  function html(data) {
    const list = (data.descents || []).filter(Boolean);
    return list.map((d, di) => {
      // 한 줄 소개(kind)가 없으면 animals 에서 가져옴
      const an = (data.animals || {})[d.who] || {};
      d = { ...d, kind: d.kind || an.kind || '' };
      termLeft = [];
      let chap = 0;   // 구간 제목 번호 (1. 2. 3. …) — 인물마다 1부터. DC.CHAP_NUM 이 false 면 안 보임
      const num = (tag = 'span') => {
        ++chap;
        if (!DC.CHAP_NUM) return '';
        return tag === 'i' ? `<i>${chap}.</i> ` : `<span class="dc-chap-n">${chap}.</span> `;
      };
      (d.sections || []).forEach((s) => (s && s.blocks || []).forEach((b) => { if (b && b.type === 'term' && b.word) termLeft.push(b.match || b.word); }));
      // 인물마다 자기 건물: startFloor 가 없으면 1F 부터
      const start = floorNum(d.startFloor);
      let cur = start != null ? start : 1;
      let prevFloor = null;   // 바로 앞 구간의 층 (null = 아직 건물 안에 안 들어감)
      const sections = (d.sections || []).filter(Boolean).map((s) => {
        const blocks = (s.blocks || []).filter(Boolean);
        const inner = blocks.map((b, i) => block(d, b, blocks[i - 1])).join('');
        const cls = `dc-sec${s.past ? ' dc-sec--past' : ''}${s.entrance ? ' dc-sec--entrance' : ''}`;
        // 입구(프롤로그): 층 표시 없음
        if (s.entrance) {
          return `
          <section class="${cls}" data-floor="" data-tone="${esc(s.tone || '#ffffff')}">
            ${s.title ? `<h2 class="dc-chap sr">${num()}${esc(s.title)}</h2>` : ''}
            ${inner}
          </section>`;
        }
        const f = floorNum(s.floor);
        if (f != null) cur = f; else if (prevFloor != null) cur = below(cur);
        const name = floorName(cur);
        // 층이 바뀌면 천장·바닥 슬래브를 지나감. 제목은 슬래브 위에
        let slab = '';
        let head = '';
        if (name !== prevFloor) {
          const t = s.title ? `<span class="dc-slab-t">${num('i')}${esc(s.title)}</span>` : '';
          slab = `
          <div class="dc-slab${prevFloor == null ? ' dc-slab--ground' : ''}" data-floor="${name}" aria-label="${name}${s.title ? ' ' + esc(s.title) : ''}">
            <div class="dc-slab-band" aria-hidden="true"></div>
            <p class="dc-slab-l sr"><b>${name}</b>${t}</p>
          </div>`;
        } else if (s.title) {
          head = `<h2 class="dc-chap sr">${num()}${esc(s.title)}</h2>`;
        }
        prevFloor = name;
        return `${slab}
          <section class="${cls}" data-floor="${name}" data-tone="${esc(s.tone || '#ffffff')}">
            ${head}
            ${inner}
          </section>`;
      }).join('');
      // 앞 인물이 끝나고 이 인물로 넘어가는 장면 (js/lineup.js)
      let handoff = '';
      if (di > 0 && d.handoff && window.Lineup && Lineup.handoff) {
        const prev = list[di - 1];
        const ps = (prev.sections || []).filter(Boolean);
        const last = ps[ps.length - 1] || {};
        const closed = (last.blocks || []).some((b) => b && b.type === 'close');
        handoff = Lineup.handoff(data, {
          done: list.slice(0, di).map((x) => x.who),
          next: d.who,
          text: d.handoff,
          from: closed ? '#000000' : (last.tone || '#ffffff')
        });
      }
      const face = d.faces ? d.faces + 'meh.svg' : (d.avatar || an.avatar || '');
      return `${handoff}<article class="dc" data-who="${esc(d.who || '')}" data-face="${esc(face)}" aria-label="${esc(d.name || d.who || '')}의 이야기">${sections}<div class="dc-end"></div></article>`;
    }).join('');
  }

  /* ================= 동작 ================= */
  function mount(root, data) {
    const arts = [...root.querySelectorAll('.dc')];
    if (!arts.length) return () => {};
    let alive = true;
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };

    // 배경 레이어 + 층 표시 (화면에 고정)
    const bg = document.createElement('div');
    bg.className = 'dc-bg';
    const fi = document.createElement('div');
    fi.className = 'dc-fi';
    fi.setAttribute('aria-live', 'polite');
    fi.innerHTML = '<span class="dc-fi-arrow" aria-hidden="true">▼</span><b class="dc-fi-n"></b>';
    // 세로 단면도: 지금 보고 있는 인물의 건물 (층 칸 + 지금 층에 그 인물 얼굴)
    const map = document.createElement('div');
    map.className = 'dc-map';
    map.setAttribute('aria-hidden', 'true');
    root.append(bg, fi, map);
    const fiN = fi.querySelector('.dc-fi-n');
    let curArt = null, mapFloors = [], peekT = 0;
    function buildMap(art) {
      const fl = [];
      art.querySelectorAll('.dc-sec').forEach((s) => { const f = s.dataset.floor; if (f && !fl.includes(f)) fl.push(f); });
      mapFloors = fl;
      const gi = fl.findIndex((f) => /^B/.test(f));   // 땅 위(1F…)와 땅 아래(B1…) 사이에 지면 선
      map.innerHTML =
        `<span class="dc-map-roof"></span><ol>${fl.map((f, i) => `<li${i === gi ? ' class="under"' : ''} data-f="${f}"><span>${f}</span></li>`).join('')}</ol>` +
        `<span class="dc-map-face">${art.dataset.face ? `<img src="${esc(art.dataset.face)}" alt="">` : ''}</span>`;
      map.style.setProperty('--rows', fl.length);
    }
    const secs = [...root.querySelectorAll('.dc-sec')];
    const fades = [...root.querySelectorAll('.dc-fade, .dc-close')];   // close 도 끝에서 검게 (배경 기준점)
    const scenes = [...root.querySelectorAll('[data-scene]')];
    const alerts = [...root.querySelectorAll('.dc-alert')];
    let curFloor = '', dark = null;

    /* --- 스크롤 연동 장면 --- */
    const sceneP = (el, vh) => {
      const r = el.getBoundingClientRect();
      return clamp01(-r.top / Math.max(1, r.height - vh));
    };
    /* --- inbox 보너스: '확인'을 누르면 연락이 점점 빠르게 끝없이 쌓임 --- */
    function startBonus(el) {
      if (el._bt) return;
      const list = el.querySelector('.dc-ib-list');
      const more = (() => { try { return JSON.parse(el.dataset.more || '[]'); } catch (e) { return []; } })();
      const sender = el.dataset.sender || '';
      const [slow, fast] = DC.INBOX_BONUS_MS;
      const tick = () => {
        if (!alive) return;
        el._extra = (el._extra || 0) + 1;
        const k = el._extra;
        const li = document.createElement('li');
        li.className = 'dc-ib-row extra on';
        li.innerHTML = `<span class="dc-ib-dot" aria-hidden="true"></span><span class="dc-ib-av" aria-hidden="true">${esc(sender.charAt(0) || '?')}</span>` +
          `<span class="dc-ib-tx"><b>${esc(sender)}</b><em>${esc(more[k % Math.max(1, more.length)] || '')}</em></span><time>지금</time>`;
        list.prepend(li);
        const extras = list.querySelectorAll('.extra');
        if (extras.length > DC.INBOX_BONUS_KEEP) extras[extras.length - 1].remove();
        el.querySelector('.dc-ib-badge').textContent = (el._base || 0) + k;
        if (k <= 3) App.ding?.('message');
        el._bt = setTimeout(() => { el._bt = null; tick(); }, Math.max(fast, slow * Math.pow(0.9, k)));
      };
      el._bt = setTimeout(() => { el._bt = null; tick(); }, reduce() ? 400 : 120);
    }
    function stopBonus(el) { if (el._bt) { clearTimeout(el._bt); el._bt = null; } }
    /* --- call: 받은 뒤 통화 시간이 흐름 (00:01, 00:02 …) --- */
    function callTimer(el, on) {
      const t = el.querySelector('.dc-iph-timer');
      if (!on) { if (el._ct) { clearInterval(el._ct); el._ct = null; } t.textContent = '00:00'; return; }
      if (el._ct) return;
      const t0 = Date.now();
      const draw = () => { const s = Math.floor((Date.now() - t0) / 1000); t.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
      draw();
      el._ct = setInterval(draw, 1000);
    }

    const onInboxClick = (e) => {
      // 전화: '밀어서 받기'를 누르면 바로 받음
      const slide = e.target.closest('.dc-iph-slide');
      if (slide) { slide.closest('.dc-call')._picked = true; onScroll(); return; }
      // 달력(flip): 누르면 한 장 위로
      const cal = e.target.closest('.dc-flip-stack');
      if (cal) {
        const el = cal.closest('.dc-flip');
        const n = el.querySelectorAll('.dc-page').length;
        el._clicks = Math.min(n - 1, Math.floor((el._pos || 0) + 1e-6) + 1);
        onScroll();
        return;
      }
      const btn = e.target.closest('.dc-ib-ok');
      if (!btn) return;
      const el = btn.closest('.dc-inbox');
      el.dataset.bonus = '1';
      el.classList.add('bonus');
      startBonus(el);
    };
    root.addEventListener('click', onInboxClick);

    /* --- glitch: 지직거림(짧게) ↔ 멀쩡함(조금 길게)을 번갈아 --- */
    const rnd = ([a, b]) => a + Math.random() * (b - a);
    function drawGlitch(el, k) {
      const box = el.querySelector('.dc-gl-box');
      const strips = el._strips || (el._strips = [...el.querySelectorAll('.dc-gl-s')]);
      const w = Math.max(0.3, Math.min(1, window.innerWidth / 1200));   // 좁은 화면은 덜 밀림
      strips.forEach((st) => {
        const on = k > 0 && Math.random() < k * 0.45;
        const x = on ? (Math.random() * 2 - 1) * k * DC.GLITCH_SHIFT * w : 0;
        st.style.transform = x ? `translateX(${x.toFixed(1)}px)` : '';
        st.classList.toggle('inv', on && Math.random() < 0.3);
      });
      if (k > 0.3) {   // 순간 떨림
        box.classList.remove('jit'); void box.offsetWidth; box.classList.add('jit');
        clearTimeout(el._jt); el._jt = setTimeout(() => box.classList.remove('jit'), DC.GLITCH_JIT_MS);
      }
    }
    function startGlitch(el) {
      if (el._gt) return;
      let burstEnd = performance.now() + rnd(DC.GLITCH_BURST_MS);
      const tick = () => {
        if (!alive) return;
        const now = performance.now();
        if (now < burstEnd) {
          drawGlitch(el, 0.45 + Math.random() * 0.55);
          el._gt = setTimeout(tick, rnd(DC.GLITCH_TICK_MS));
        } else {
          drawGlitch(el, 0);
          const calm = rnd(DC.GLITCH_CALM_MS);
          burstEnd = now + calm + rnd(DC.GLITCH_BURST_MS);
          el._gt = setTimeout(tick, calm);
        }
      };
      el._gt = setTimeout(tick, 200);
    }
    function stopGlitch(el) {
      if (el._gt) { clearTimeout(el._gt); el._gt = null; drawGlitch(el, 0); }
    }

    const SCENES = {
      glitch(el, p, vh) {
        // 화면에 보이는 동안 저절로 지직거림 (스크롤 위치와 상관없음)
        const r = el.getBoundingClientRect();
        const vis = r.top < vh && r.bottom > 0;
        if (vis && !reduce()) startGlitch(el); else stopGlitch(el);
        el.classList.toggle('cue-off', p >= DC.GLITCH_CUE_HIDE);
      },
      files(el, p) {
        const fs = el._fs || (el._fs = [...el.querySelectorAll('.dc-file')]);
        const pos = p * (fs.length + 0.6) - 0.2;
        fs.forEach((f, i) => f.classList.toggle('on', pos >= i));
      },
      inbox(el, p, vh) {
        const rows = el._rows || (el._rows = [...el.querySelectorAll('.dc-ib-row:not(.extra)')]);
        const n = rows.length;
        const shown = Math.max(0, Math.min(n, Math.floor(p * (n + 0.8) + 0.3)));
        rows.forEach((r) => r.classList.toggle('on', Number(r.dataset.i) < shown));
        el._base = shown;
        el.querySelector('.dc-ib-badge').textContent = shown + (el._extra || 0);
        el.classList.toggle('ask', p >= DC.INBOX_ASK);
        // 보너스: 화면 밖으로 나가면 멈추고, 다시 보이면 이어서
        const r = el.getBoundingClientRect();
        const vis = r.top < vh && r.bottom > 0;
        if (el.dataset.bonus === '1') { if (vis) startBonus(el); else stopBonus(el); }
      },
      thread(el, p) {
        const ms = el._ms || (el._ms = [...el.querySelectorAll('.dc-th-list > .ms')]);
        const n = ms.length;
        const shown = Math.max(0, Math.min(n, Math.floor(p * (n + 0.6) + 0.4)));
        const was = Number(el.dataset.shown || 0);
        ms.forEach((m, i) => {
          m.classList.toggle('on', i < shown);
          m.classList.toggle('pop', i < shown && i >= was && !reduce());
        });
        // 같은 사람이 연달아 보낸 말풍선은 마지막 것만 꼬리
        const side = (m) => m.classList.contains('ms--me') ? 'me' : (m.classList.contains('ms--them') ? 'them' : '');
        ms.forEach((m, i) => m.classList.toggle('notail', !!side(m) && i + 1 < shown && side(ms[i + 1]) === side(m)));
        el.dataset.shown = shown;
        el.classList.toggle('dead', shown >= n);
      },
      flip(el, p) {
        const pg = el._pg || (el._pg = [...el.querySelectorAll('.dc-page')]);
        const n = pg.length;
        if (p <= 0 && el.getBoundingClientRect().top > 0) el._clicks = 0;   // 장면 위로 다시 올라가면 처음부터
        // 스크롤 위치와 누른 횟수 중 더 많이 넘긴 쪽
        const pos = Math.max(p * (n + 0.8) - 0.4, el._clicks || 0);
        el._pos = pos;
        pg.forEach((g, i) => {
          if (i === n - 1) return;   // 마지막 장은 남음
          const t = clamp01(pos - i);
          g.style.transform = t ? `translateY(${(-t * 6).toFixed(1)}%) rotateX(${(t * DC.FLIP_ANGLE).toFixed(1)}deg)` : '';
          g.style.opacity = (1 - seg(t, [0.6, 1])).toFixed(3);
        });
        el.classList.toggle('done', pos >= n - 1);
      },
      close(el, p) {
        const k = reduce() ? (p > DC.CLOSE_SHUT[0] ? 1 : 0) : seg(p, DC.CLOSE_SHUT);
        const e = 1 - Math.pow(1 - k, 3);
        el.querySelector('.dc-close-ceil').style.transform = `translateY(${(-100 + e * 100).toFixed(2)}%)`;
        el.querySelector('.dc-close-floor').style.transform = `translateY(${(100 - e * 100).toFixed(2)}%)`;
        el.classList.toggle('shut', k >= 1);
        const ls = [...el.querySelectorAll('.dc-close-lines p')];
        const [a, b] = DC.CLOSE_LINES;
        const st = (b - a) / Math.max(1, ls.length);
        ls.forEach((l, i) => {
          const t = seg(p, [a + i * st, a + i * st + st * 0.7]);
          l.style.opacity = t.toFixed(3);
          l.style.transform = `translateY(${((1 - t) * 12).toFixed(1)}px)`;
        });
      },
      cal(el, p) {
        const n = Number(el.dataset.n) || 1;
        const pos = p * (n + 0.8);
        const at = Math.min(n - 1, Math.floor(pos));
        el.querySelectorAll('.dc-cell').forEach((c, i) => {
          c.classList.toggle('past', i < at);
          c.classList.toggle('on', i === at);
        });
        el.classList.toggle('msg', pos >= n - 0.6);
      },
      call(el, p) {
        const rm = reduce();
        const blink = !rm && DC.CALL_BLINKS.some(([a, b]) => p >= a && p < b);
        el.querySelector('.dc-call-blink').style.opacity = blink ? 1 : 0;
        el.querySelector('.dc-call-dark').style.opacity = seg(p, DC.CALL_DARK).toFixed(3);
        // 장면 위로 다시 올라가면 처음부터 (버튼으로 받았던 것도 취소)
        if (p <= 0 && el.getBoundingClientRect().top > 0) el._picked = false;
        const wrap = el.querySelector('.dc-iph-wrap');
        const ph = seg(p, DC.CALL_PHONE);
        wrap.style.opacity = ph.toFixed(3);
        wrap.style.transform = rm ? '' : `translateY(${((1 - ph) * 40).toFixed(1)}px) scale(${(0.96 + ph * 0.04).toFixed(3)})`;
        // 받기: 스크롤로 손잡이가 밀리거나, 버튼을 누르면 바로
        const a = el._picked ? 1 : seg(p, DC.CALL_ANSWER);
        el.style.setProperty('--ans', a.toFixed(3));
        const onCall = a >= 1;
        el.classList.toggle('on-call', onCall);
        el.querySelector('.dc-iph').classList.toggle('ring', ph > 0.9 && !onCall && !rm);
        callTimer(el, onCall);
        const qt = seg(p, DC.CALL_QUOTE);
        const q = el.querySelector('.dc-call-q');
        q.style.opacity = (onCall ? qt : 0).toFixed(3);
        q.style.transform = `translateY(${((1 - qt) * 12).toFixed(1)}px)`;
      },
      break(el, p) {
        const k = seg(p, DC.BREAK_RANGE);
        el.style.setProperty('--k', k.toFixed(3));
        el.classList.toggle('glitch', k > 0.45);
        el.classList.toggle('broken', k > 0.85);
      },
      code(el, p, vh) {
        const pre = el.querySelector('.dc-code-txt');
        pre.style.transform = `translateY(${(-p * Math.max(0, pre.scrollHeight - vh * 0.6)).toFixed(1)}px)`;
        const ls = el.querySelectorAll('.dc-cl');
        const n = ls.length || 1;
        ls.forEach((l, i) => {
          const a = i / n, b = (i + 1) / n;
          const inn = clamp01((p - a) / (0.25 / n));
          const out = i === n - 1 ? 0 : clamp01((p - (b - 0.2 / n)) / (0.2 / n));
          l.style.opacity = (inn * (1 - out)).toFixed(3);
          l.style.transform = `translateY(${((1 - inn) * 30 - out * 30).toFixed(1)}px)`;
        });
      },
      question(el, p) {
        const a = el.querySelector('.dc-qa');
        if (!a) return;
        const t = seg(p, DC.QUESTION_ANSWER);
        a.style.opacity = t.toFixed(3);
        a.style.transform = `translateY(${((1 - t) * 14).toFixed(1)}px)`;
      }
    };

    /* --- 배경색: 층 tone 들을 기준점으로 이어서 섞음 --- */
    function anchors() {
      const out = [];
      const y0 = window.scrollY;
      const list = [...secs, ...fades].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      list.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (el.classList.contains('dc-fade') || el.classList.contains('dc-close')) {
          const prevC = out.length ? out[out.length - 1].c : hex('#ffffff');
          out.push({ y: r.top + y0, c: prevC });
          out.push({ y: r.bottom + y0, c: hex(el.dataset.fadeTone) });
        } else {
          out.push({ y: r.top + y0, c: hex(el.dataset.tone) });
        }
      });
      return out.sort((a, b) => a.y - b.y);
    }
    function colorAt(y, as) {
      if (!as.length) return hex('#ffffff');
      if (y <= as[0].y) return as[0].c;
      for (let i = 0; i < as.length - 1; i++) {
        if (y < as[i + 1].y) return mix(as[i].c, as[i + 1].c, (y - as[i].y) / Math.max(1, as[i + 1].y - as[i].y));
      }
      return as[as.length - 1].c;
    }

    function update() {
      const vh = window.innerHeight;
      // 인물 구간이 화면에 걸쳐 있을 때만 배경·층 표시
      const first = arts[0].getBoundingClientRect(), lastR = arts[arts.length - 1].getBoundingClientRect();
      const inView = first.top < vh * DC.FLOOR_AT && lastR.bottom > 0;
      const near = first.top < vh && lastR.bottom > 0;
      bg.classList.toggle('on', near);

      const c = colorAt(window.scrollY + vh * DC.BG_SAMPLE, anchors());
      const rgb = `rgb(${c.join(',')})`;
      bg.style.backgroundColor = rgb;
      const isDark = lum(c) < DC.DARK_AT;
      if (isDark !== dark) {
        dark = isDark;
        arts.forEach((a) => a.classList.toggle('is-dark', isDark));
        fi.classList.toggle('is-dark', isDark);
      }
      arts.forEach((a) => a.style.setProperty('--dc-bg', rgb));

      // 지금 보고 있는 인물(건물): 기준점이 그 article 안에 있을 때만. 인물 사이 전환 장면에선 없음
      const y = vh * DC.FLOOR_AT;
      const art = inView ? arts.find((a) => { const r = a.getBoundingClientRect(); return r.top <= y && r.bottom > y; }) || null : null;
      if (art !== curArt) { curArt = art; if (art) buildMap(art); }
      let f = '';
      if (art) for (const s of art.querySelectorAll('.dc-sec')) { if (s.getBoundingClientRect().top <= y) f = s.dataset.floor; }
      fi.classList.toggle('on', !!f);
      map.classList.toggle('on', !!art);
      map.classList.toggle('is-dark', !!dark);
      if (art) {
        const at = mapFloors.indexOf(f);   // -1 = 입구 (건물 위)
        map.style.setProperty('--at', at);
        map.querySelectorAll('li').forEach((li) => li.classList.toggle('cur', li.dataset.f === f));
        if (map.dataset.f !== f) {
          map.dataset.f = f;
          map.classList.add('peek'); clearTimeout(peekT);
          peekT = setTimeout(() => map.classList.remove('peek'), DC.MAP_PEEK_MS);
        }
      }
      if (f && f !== curFloor) {
        fiN.textContent = f;
        fi.classList.remove('flip'); void fi.offsetWidth; fi.classList.add('flip');
      }
      curFloor = f || curFloor;

      // alert: 맥 화면이 거의 다 보일 때 한 번만 띠링
      alerts.forEach((el) => {
        if (el.dataset.rung) return;
        const r = (el.querySelector('.dc-mac') || el).getBoundingClientRect();
        const seen = (Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(r.height, vh);
        if (seen >= DC.ALERT_SEEN) {
          el.dataset.rung = '1';
          later(() => { el.classList.add('ring'); App.ding?.('message'); }, reduce() ? 0 : DC.ALERT_DELAY);
        }
      });

      scenes.forEach((el) => {
        const r = el.getBoundingClientRect();
        // 장면보다 위로 올라가면 누른 것(전화 받기 · 달력 넘기기)도 처음으로
        if (r.top > vh * 0.5) { el._picked = false; el._clicks = 0; }
        if (r.bottom < -vh || r.top > vh * 2) return;
        SCENES[el.dataset.scene]?.(el, sceneP(el, vh), vh);
      });
    }
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; if (alive) update(); });
    };

    /* --- 등장: 말풍선은 "•••" 다음 말 (여러 개면 차례로) --- */
    const queue = [];
    let speaking = false;
    function pump() {
      if (!alive || speaking || !queue.length) return;
      speaking = true;
      const el = queue.shift();
      const len = (el.textContent || '').trim().length;
      const wait = queue.length > 1 ? DC.SAY_FAST : Math.min(DC.SAY_MAX, DC.SAY_MIN + len * DC.SAY_PER_CHAR);
      later(() => { el.classList.add('said'); speaking = false; later(pump, 110); }, wait);
    }
    function enter(el) {
      el.classList.add('in');
      if (el.classList.contains('dc-tk')) { if (reduce()) el.classList.add('said'); else { queue.push(el); pump(); } }
    }
    const srs = [...root.querySelectorAll('.dc .sr')];
    if (reduce()) alerts.forEach((el) => { el.dataset.rung = '1'; el.classList.add('ring'); });
    let io = null;
    if (reduce() || !('IntersectionObserver' in window)) srs.forEach(enter);
    else {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); enter(en.target); } });
      }, { rootMargin: '0px 0px -15% 0px', threshold: 0.01 });
      srs.forEach((el) => io.observe(el));
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      io && io.disconnect();
      bg.remove(); fi.remove(); map.remove(); clearTimeout(peekT);
      root.removeEventListener('click', onInboxClick);
      root.querySelectorAll('.dc-inbox').forEach(stopBonus);
      root.querySelectorAll('.dc-gl').forEach((el) => { clearTimeout(el._gt); clearTimeout(el._jt); });
      root.querySelectorAll('.dc-call').forEach((el) => clearInterval(el._ct));
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }

  window.Descent = { html, mount };
})();
