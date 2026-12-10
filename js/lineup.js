/* ------------------------------------------------------------
 * 네 동물 나열 (대화 페이드 다음, 첫 인물 이야기 바로 앞)
 *   1) 흰 화면에 lineup.order 순서대로 동물이 하나씩 철퍼덕 놓임
 *   2) 다 놓이면 위로 lineup.title 문장
 *   3) lineup.first 만 남고 나머지는 흐려짐 → 가운데로 오며 커짐, 아래에 lineup.next
 *   4) first 가 화면을 채우며 사라지고 → 그 동물 이야기 1F 로 이어짐
 * 전부 스크롤 위치에 연동 (위로 올리면 거꾸로 돌아감). 글은 data/people.js 의 lineup.
 *
 * 인물 사이 전환(handoff)에도 같은 장면을 짧게 재사용:
 *   앞 인물들은 회색 + 체크, 다음 인물이 가운데로 → descents 의 "handoff" 문장 → 그 인물 1F
 *   descent.js 가 Lineup.handoff(data, { done, next, text, from }) 로 불러서 인물 사이에 끼워 넣음
 * ---------------------------------------------------------- */
(function () {
  'use strict';

  /* ===== 조절용 상수 (p = 장면 안에서 스크롤한 비율 0~1) ===== */
  const LU = {
    VH: 3,                   // 장면 길이: 스크롤 몇 화면 분량인지 (3 = 300vh)
    DROP: [0.03, 0.40],      // 동물이 하나씩 놓이는 구간 (왼쪽부터 순서대로)
    TITLE: [0.42, 0.50],     // "이들은 모두 피해자입니다." 떠오르는 구간
    TITLE_OUT: [0.58, 0.66], // 그 문장이 사라지는 구간
    FOCUS: [0.56, 0.74],     // 나머지는 흐려지고 first 가 가운데로 오며 커지는 구간
    DIM: 0.15,               // 흐려진 동물 진하기
    FOCUS_SCALE: 1.45,       // 가운데로 왔을 때 크기 (모바일은 FOCUS_SCALE_M)
    FOCUS_SCALE_M: 1.7,
    NEXT: [0.68, 0.78],      // "오리의 이야기부터 들어보겠습니다." 떠오르는 구간
    NEXT_OUT: [0.84, 0.90],  // 그 문장이 사라지는 구간
    FILL: [0.84, 1.0],       // first 가 화면을 채우며 커지는 구간
    FILL_SCALE: 9,           // 화면을 채울 때 최종 크기
    FILL_FADE: [0.90, 0.99], // 커지면서 사라지는 구간
    RISE: 10                 // 문장이 떠오를 때 아래에서 올라오는 거리(px)
  };
  // 인물 사이 전환 (짧은 버전). 이름이 같은 값은 LU 와 같은 뜻
  const LH = {
    VH: 1.8,                 // 장면 길이 (1.8 = 180vh)
    FROM: [0.0, 0.12],       // 앞 이야기의 끝 색(검정 등)이 걷히는 구간
    CHECK: 0.12,             // 이 지점부터 앞 인물이 회색 + 체크
    TITLE: [2, 3], TITLE_OUT: [2, 3],   // (전환에는 위 문장 없음)
    FOCUS: [0.22, 0.5],
    DIM: 0.15,
    FOCUS_SCALE: 1.45,
    FOCUS_SCALE_M: 1.7,
    NEXT: [0.4, 0.55],
    NEXT_OUT: [0.8, 0.88],
    FILL: [0.74, 1.0],
    FILL_SCALE: 9,
    FILL_FADE: [0.86, 0.99],
    RISE: 10
  };

  const esc = (s) => App.esc(s);
  const br = (t) => String(t ?? '').split('\n').map(esc).join('<br>');
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const seg = (p, [a, b]) => clamp01((p - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const reduce = () => App.reduceMotion();

  function list(data) {
    const lu = data.lineup || {};
    const all = data.animals || {};
    const order = (lu.order && lu.order.length ? lu.order : Object.keys(all).filter((k) => k[0] !== '_'));
    return order.filter((k) => all[k]).map((k) => ({ key: k, ...all[k], name: all[k].name || k }));
  }

  // 장면 하나 그리기 (intro = 처음 나열, handoff = 인물 사이 전환)
  function scene(data, { mode, first, title, next, done = [], from = '' }) {
    const an = list(data);
    if (!an.length) return '';
    first = first || an[0].key;
    const T = mode === 'handoff' ? LH : LU;
    return `
      <section class="lu-scene lu-scene--${mode}" data-mode="${mode}" style="height:${100 + T.VH * 100}vh" aria-label="${esc(title || next || '')}">
        <div class="lu-stage">
          ${title ? `<p class="lu-title">${br(title)}</p>` : '<p class="lu-title" aria-hidden="true"></p>'}
          <div class="lu-row" style="--n:${an.length}">
            ${an.map((a, i) => `
              <div class="lu-slot${a.key === first ? ' is-first' : ''}${done.includes(a.key) ? ' is-done' : ''}${a.epilogue ? ' is-epilogue' : ''}" data-k="${esc(a.key)}" style="--i:${i}">
                <div class="lu-move">
                  <div class="lu-fig">${a.icon ? `<img src="${esc(a.icon)}" alt="${esc(a.name)} 그림" data-ph>` : ''}${done.includes(a.key) ? '<span class="lu-check" aria-label="이야기 끝">✓</span>' : ''}</div>
                  <span class="lu-name">${esc(a.name)}</span>
                </div>
              </div>`).join('')}
          </div>
          <p class="lu-next">${br(next)}</p>
          ${from ? `<div class="lu-from" style="background:${esc(from)}" aria-hidden="true"></div>` : ''}
        </div>
      </section>`;
  }
  function html(data) {
    const lu = data.lineup;
    if (!lu) return '';
    return scene(data, { mode: 'intro', first: lu.first, title: lu.title, next: lu.next });
  }
  function handoff(data, { done, next, text, from }) {
    return scene(data, { mode: 'handoff', first: next, next: text, done, from });
  }

  function mount(root) {
    const stops = [...root.querySelectorAll('.lu-scene')].map(mountOne);
    return () => stops.forEach((f) => f());
  }
  function mountOne(scene) {
    const T = scene.dataset.mode === 'handoff' ? LH : LU;
    const handoffMode = T === LH;
    const from = scene.querySelector('.lu-from');
    const stage = scene.querySelector('.lu-stage');
    const slots = [...scene.querySelectorAll('.lu-slot')];
    const moves = slots.map((s) => s.querySelector('.lu-move'));
    const fi = Math.max(0, slots.findIndex((s) => s.classList.contains('is-first')));
    const title = scene.querySelector('.lu-title');
    const next = scene.querySelector('.lu-next');
    const n = slots.length;
    let ticking = false;

    function update() {
      ticking = false;
      const vh = window.innerHeight;
      const r = scene.getBoundingClientRect();
      const p = clamp01(-r.top / Math.max(1, r.height - vh));
      const rm = reduce();

      // 1) 하나씩 놓임 (놓이는 순간의 철퍼덕은 CSS 애니메이션). 전환 장면은 처음부터 다 놓여 있음
      if (handoffMode) {
        slots.forEach((s) => s.classList.add('on'));
        scene.classList.toggle('is-checked', p >= T.CHECK);
        if (from) from.style.opacity = (1 - seg(p, T.FROM)).toFixed(3);
      } else {
        const step = (T.DROP[1] - T.DROP[0]) / n;
        slots.forEach((s, i) => s.classList.toggle('on', p >= T.DROP[0] + i * step));
      }

      // 2) 문장
      const t = seg(p, T.TITLE) * (1 - seg(p, T.TITLE_OUT));
      title.style.opacity = t.toFixed(3);
      title.style.transform = `translateY(${((1 - seg(p, T.TITLE)) * T.RISE).toFixed(1)}px)`;

      // 3) first 만 남기
      const f = ease(seg(p, T.FOCUS));
      const fill = ease(seg(p, T.FILL));
      const gone = seg(p, T.FILL_FADE);
      scene.classList.toggle('is-focus', f > 0.04);   // 가운데로 오기 시작하면 이름은 숨김 (아래 문장이 대신)
      const st = stage.getBoundingClientRect();
      const mobile = window.matchMedia('(max-width: 600px)').matches;
      const S = rm ? 1 : 1 + ((mobile ? T.FOCUS_SCALE_M : T.FOCUS_SCALE) - 1) * f;
      const scale = rm ? 1 : S + (T.FILL_SCALE - S) * fill * fill;
      moves.forEach((m, i) => {
        if (i === fi) {
          const sr = slots[i].getBoundingClientRect();
          const dx = rm ? 0 : (st.left + st.width / 2 - (sr.left + sr.width / 2)) * f;
          const dy = rm ? 0 : (st.top + st.height / 2 - (sr.top + sr.height / 2)) * f;
          m.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})`;
          m.style.opacity = (1 - gone).toFixed(3);
        } else {
          m.style.transform = '';
          m.style.opacity = ((1 - (1 - T.DIM) * f) * (1 - seg(p, T.FILL))).toFixed(3);
        }
      });

      // 4) 아래 문장: 가운데 온 동물 바로 밑
      const fh = slots[fi] ? slots[fi].offsetHeight : 0;
      next.style.top = `${Math.round(st.height / 2 + (fh * S) / 2 + 18)}px`;
      const nx = seg(p, T.NEXT) * (1 - seg(p, T.NEXT_OUT));
      next.style.opacity = nx.toFixed(3);
      next.style.transform = `translate(-50%, ${((1 - seg(p, T.NEXT)) * T.RISE).toFixed(1)}px)`;
    }

    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }

  window.Lineup = { html, handoff, mount, LU, LH };
})();
