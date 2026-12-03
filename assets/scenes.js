/* AF · scenes — 320×180 픽셀 부대 7(+1)구역.
   낮/노을/밤 조명, 날씨, 시간대별 불빛, 개인 공간 room_layout 을 실제 가구로 그린다. */
(function () {
  'use strict';
  const W = 320, H = 180;

  const SKY = {
    dawn: ['#26355e', '#6c4f74', '#c97b6b', '#f0b07a'],
    day: ['#3f86c4', '#6fb6e0', '#a9dcf2', '#dcf2fb'],
    dusk: ['#2a2f57', '#6b3f66', '#b95f52', '#f0a05c'],
    night: ['#040a18', '#081226', '#101c36', '#1b2745'],
  };
  const OUTDOOR = { parade: 1, training: 1 };

  function r(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function p(c, x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
  function circ(c, cx, cy, rad, col) {
    c.fillStyle = col;
    for (let y = -rad; y <= rad; y++) {
      const w = Math.floor(Math.sqrt(rad * rad - y * y));
      c.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
  }

  function drawClock(c, cx, cy, rad) {
    circ(c, cx, cy, rad, '#2b3542');
    circ(c, cx, cy, rad - 1, '#eef3f7');
    circ(c, cx, cy, 1, '#8a97a3');
    // 10시 10분 바늘
    for (let i = 0; i < Math.max(2, rad - 3); i++) p(c, cx - Math.round(i * 0.5), cy - i, '#2b3542');
    for (let i = 0; i < Math.max(2, rad - 2); i++) p(c, cx + Math.round(i * 0.7), cy - Math.round(i * 0.35), '#2b3542');
  }

  // 태극 문양 (9×9 명시 패턴 — 픽셀 단위에서도 확실히 읽히도록)
  // 태극 문양 (11×11 원형 — 위 빨강 / 아래 파랑, 4괘와 함께 태극기로 읽히도록)
  const TAE = [
    '...RRR...',
    '..RRRRR..',
    '.RRRRRRR.',
    'RRRRRRRRR',
    'RRRRRRRRR',
    'RRRRRRRRR',
    'BBBBBBBBB',
    'BBBBBBBBB',
    '.BBBBBBB.',
    '..BBBBB..',
    '...BBB...',
  ];

  function flagKR(c, x, y, w, h) {
    r(c, x, y, w, h, '#f6f6f0');
    const tx = x + Math.round((w - 11) / 2), ty = y + Math.round((h - 11) / 2);
    TAE.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === 'R') p(c, tx + rx, ty + ry, '#cd2e3a');
        else if (ch === 'B') p(c, tx + rx, ty + ry, '#0047a0');
      }
    });
    // 4괘
    const bars = [[x + 2, y + 2], [x + w - 5, y + 2], [x + 2, y + h - 4], [x + w - 5, y + h - 4]];
    bars.forEach(([bx, by]) => {
      r(c, bx, by, 3, 1, '#2f3542');
      r(c, bx, by + 2, 3, 1, '#2f3542');
    });
  }

  /* ── 학교 교표(영천전자고) — 노란 삼각 테두리 + 흰 활공기 픽셀판 ──
     s = 폭(px). 어두운 배경에서도 노란 테두리가 살아나도록 안쪽은 먹색으로 채운다. */
  function emblem(c, x, y, s, opt) {
    opt = opt || {};
    const gold = opt.gold || '#f0e04a';
    const gold2 = opt.gold2 || '#cdba34';
    const dark = opt.dark || '#22242a';
    const white = opt.white || '#f2f5f8';
    const h = Math.max(6, Math.round(s * 0.84));
    const cx = x + s / 2;
    const ring = Math.max(1, Math.round(s * 0.10));
    for (let row = 0; row < h; row++) {
      const half = Math.max(1, Math.round(((row + 1) / h) * s / 2));
      const y0 = y + row;
      const left = Math.round(cx - half), right = Math.round(cx + half);
      r(c, left, y0, right - left + 1, 1, gold);
      const innerL = left + ring, innerR = right - ring;
      if (innerR - innerL >= 1) {
        r(c, innerL, y0, innerR - innerL + 1, 1, dark);
        if (s >= 22 && row >= Math.floor(h * 0.25) && innerR - innerL >= 5) {
          p(c, innerL + 1, y0, gold2); p(c, innerR - 1, y0, gold2);
        }
      }
    }
    const base = Math.max(1, Math.round(h * 0.07));
    r(c, x, y + h - base, s, base, gold);

    // 흰 활공기 — 날개는 삼각형 밖으로 살짝 뻗는다 (작은 크기는 1px 덜어 실루엣을 살린다)
    const small = s < 20;
    const ry = y + Math.round(h * 0.46);
    const halfW = Math.round(((ry - y + 1) / h) * s / 2);
    const wing = small ? halfW + Math.max(2, Math.round(s * 0.12)) : Math.max(2, Math.round(s * 0.50));
    r(c, Math.round(cx - wing), ry, wing * 2 + 1, 1, white);
    if (!small) r(c, Math.round(cx - wing) + 1, ry + 1, wing * 2 - 1, 1, white);
    r(c, Math.round(cx) - 2, ry - 1, 5, 1, white);
    r(c, Math.round(cx) - 1, ry - 2, 3, 1, white);
    const body = small ? Math.max(2, Math.round(s * 0.10)) : Math.max(2, Math.round(s * 0.13));
    const by = ry + 1;
    const bh = Math.max(2, (y + h - base - 1) - by);
    r(c, Math.round(cx - body / 2), by, body + 1, bh, white);
    if (!small) r(c, Math.round(cx) - body - 1, y + h - base - 1, body * 2 + 3, 1, white);
  }

  // 교표 깃발 — 먹색 깃면 위에 교표를 여백 있게 앉힌다
  function flagSchool(c, x, y, w, h, opt) {
    opt = opt || {};
    r(c, x, y, w, h, opt.edge || '#101318');
    r(c, x + 1, y + 1, w - 2, h - 2, opt.field || '#1a1d22');
    const s = Math.max(8, Math.min(w - 6, Math.round((h - 5) / 0.84)));
    emblem(c, x + Math.round((w - s) / 2), y + Math.round((h - Math.round(s * 0.84)) / 2), s);
    r(c, x, y, 1, h, '#e8eef4');
    r(c, x + 1, y + h - 1, w - 1, 1, 'rgba(0,0,0,.35)');
  }

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  const STARS = (() => {
    const rand = rng(20261203); const out = [];
    for (let i = 0; i < 54; i++) out.push({ x: Math.floor(rand() * W), y: Math.floor(rand() * 96), b: 0.35 + rand() * 0.65, ph: rand() * 6.28 });
    return out;
  })();

  const CLOUDS = [
    { x: 20, y: 26, s: 1.0 }, { x: 150, y: 16, s: 1.35 }, { x: 246, y: 34, s: .8 },
  ];

  const FONT3 = {
    A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
    C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
    E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
    G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'],
    I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'],
    M: ['101', '111', '111', '101', '101'], N: ['101', '111', '111', '111', '101'],
    O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
    Q: ['010', '101', '101', '110', '011'], R: ['110', '101', '110', '101', '101'],
    S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
    U: ['101', '101', '101', '101', '011'], V: ['101', '101', '101', '101', '010'],
    W: ['101', '101', '111', '111', '101'], Y: ['101', '101', '010', '010', '010'],
  };
  function text3(c, str, x, y, col, scale, gap) {
    const s = scale || 1, g = gap === undefined ? 1 : gap;
    c.fillStyle = col;
    let cx = x;
    for (const ch of str) {
      const gl = FONT3[ch];
      if (gl) {
        for (let row = 0; row < 5; row++)
          for (let col2 = 0; col2 < 3; col2++)
            if (gl[row][col2] === '1') c.fillRect(cx + col2 * s, y + row * s, s, s);
      }
      cx += (3 + g) * s;
    }
  }

  /* ── 하늘 ─────────────────────────────────────────── */
  function sky(c, phase, weather, hour) {
    const pal = SKY[phase] || SKY.day;
    const gr = c.createLinearGradient(0, 0, 0, 118);
    gr.addColorStop(0, pal[0]); gr.addColorStop(.45, pal[1]); gr.addColorStop(.78, pal[2]); gr.addColorStop(1, pal[3]);
    c.fillStyle = gr; c.fillRect(0, 0, W, 120);

    if (phase === 'night') {
      STARS.forEach((s, i) => {
        const tw = s.b * (0.6 + 0.4 * Math.sin(i));
        c.fillStyle = `rgba(220,235,255,${tw})`;
        c.fillRect(s.x, s.y, 1, 1);
      });
      // 달
      circ(c, 262, 34, 9, '#e8edf0');
      circ(c, 259, 31, 7, pal[0]);
    } else {
      // 해
      let sx = 20 + ((Math.max(6, Math.min(18, hour)) - 6) / 12) * 280;
      let sy = 92 - Math.sin(((hour - 6) / 12) * Math.PI) * 62;
      if (phase === 'dawn') { sx = 40; sy = 84; }
      if (phase === 'dusk') { sx = 286; sy = 78; }
      circ(c, Math.round(sx), Math.round(sy), 11, 'rgba(255,236,170,.18)');
      circ(c, Math.round(sx), Math.round(sy), 7, '#ffe9a8');
      circ(c, Math.round(sx), Math.round(sy), 5, '#fff8d8');
    }

    // 구름
    if (weather !== 'clear' || true) {
      const density = weather === 'cloudy' || weather === 'rain' || weather === 'snow' ? 1 : .45;
      CLOUDS.forEach((cl, i) => {
        const a = 0.22 * density + (weather === 'rain' ? .2 : 0);
        const shade = phase === 'night' ? 'rgba(120,140,170,' + (a * .7) + ')' : `rgba(255,255,255,${a})`;
        const x = cl.x + Math.sin(i) * 4 + (i * 30);
        const y = cl.y;
        r(c, x, y + 4, 34 * cl.s, 5 * cl.s, shade);
        r(c, x + 5 * cl.s, y, 12 * cl.s, 6 * cl.s, shade);
        r(c, x + 17 * cl.s, y + 2, 10 * cl.s, 5 * cl.s, shade);
      });
    }
    if (weather === 'fog') {
      for (let i = 0; i < 5; i++) r(c, 0, 60 + i * 12, W, 6, 'rgba(200,215,225,.10)');
    }
  }

  function hills(c, phase) {
    const dark = phase === 'night' ? '#0c1626' : phase === 'dusk' ? '#3a3448' : '#3f5a45';
    const dark2 = phase === 'night' ? '#0a1220' : phase === 'dusk' ? '#2e2a3c' : '#33503c';
    c.fillStyle = dark2;
    c.beginPath(); c.moveTo(0, 112);
    for (let x = 0; x <= W; x += 20) c.lineTo(x, 100 - Math.sin(x * .05) * 10);
    c.lineTo(W, 120); c.lineTo(0, 120); c.fill();
    c.fillStyle = dark;
    c.beginPath(); c.moveTo(0, 118);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, 108 - Math.sin(x * .08 + 1) * 6);
    c.lineTo(W, 128); c.lineTo(0, 128); c.fill();
  }

  /* ── 생활관 ───────────────────────────────────────── */
  function barracks(c, phase, weather, lights) {
    const n = phase === 'night' || phase === 'dusk';
    r(c, 0, 0, W, 112, n ? '#333c4b' : '#5b6472');
    r(c, 0, 0, W, 12, n ? '#2a3240' : '#48525f');
    r(c, 0, 92, W, 20, n ? '#28303c' : '#3b4250');
    r(c, 0, 110, W, 70, n ? '#3a3129' : '#6b5a45');
    // 바닥 판자
    for (let y = 116; y < H; y += 12) r(c, 0, y, W, 1, n ? '#312a23' : '#5c4d3b');
    for (let x = 0; x < W; x += 48) r(c, x, 110, 1, 70, n ? '#332b24' : '#5f503d');

    // 창문
    [26, 246].forEach((wx) => {
      const glass = n ? '#0d1830' : phase === 'dusk' ? '#5a4a6a' : '#8fd0ef';
      r(c, wx, 24, 48, 40, '#2b3542');
      r(c, wx + 3, 27, 42, 34, glass);
      if (n) { p(c, wx + 8, 34, '#e8edf0'); p(c, wx + 30, 30, '#e8edf0'); p(c, wx + 20, 42, '#dfe8f0'); }
      else r(c, wx + 3, 27, 42, 6, 'rgba(255,255,255,.28)');
      r(c, wx + 23, 27, 2, 34, '#2b3542');
      r(c, wx + 3, 43, 42, 2, '#2b3542');
      // 커튼
      r(c, wx - 4, 22, 6, 46, n ? '#3a3a4a' : '#5f6a7a');
      r(c, wx + 46, 22, 6, 46, n ? '#3a3a4a' : '#5f6a7a');
    });

    // 천장등
    [96, 210].forEach((lx) => {
      r(c, lx, 6, 26, 4, n ? '#f0d79a' : '#d8dfe6');
      r(c, lx + 2, 4, 22, 2, '#8a97a4');
      if (n) lights.push({ x: lx + 13, y: 12, w: 26, h: 10, c: 'rgba(255,222,150,.5)', glow: 22 });
    });

    // 2층 침대 (좌/우)
    [18, 220].forEach((bx) => {
      // 기둥
      r(c, bx, 84, 5, 74, '#7a848f'); r(c, bx + 74, 84, 5, 74, '#7a848f');
      r(c, bx, 84, 79, 4, '#8a939e');
      // 1층 침상
      r(c, bx + 2, 120, 76, 8, '#c9c2a8');
      r(c, bx + 2, 128, 76, 10, '#41597a');
      r(c, bx + 2, 138, 76, 3, '#354963');
      // 2층 침상
      r(c, bx + 2, 88, 76, 6, '#c9c2a8');
      r(c, bx + 2, 94, 76, 8, '#5c6b45');
      r(c, bx + 2, 102, 76, 2, '#4a5740');
      r(c, bx, 108, 79, 3, '#6f7984');
      // 베개
      r(c, bx + 5, 116, 14, 5, '#eae4d2');
      r(c, bx + 5, 86, 14, 4, '#eae4d2');
      // 사다리
      r(c, bx + 70, 104, 2, 40, '#8a939e');
      for (let i = 0; i < 4; i++) r(c, bx + 70, 110 + i * 9, 6, 1, '#8a939e');
      // 발치 사물함
      r(c, bx + 10, 146, 22, 12, '#5c6672');
      r(c, bx + 10, 146, 22, 2, '#7a848f');
    });

    // 사물함 3개
    for (let i = 0; i < 3; i++) {
      const lx = 120 + i * 20;
      r(c, lx, 72, 19, 58, i === 1 ? '#5d6b78' : '#6d7a86');
      r(c, lx, 72, 19, 3, '#8a97a3');
      r(c, lx + 2, 78, 15, 1, '#4a5460');
      r(c, lx + 2, 82, 15, 1, '#4a5460');
      r(c, lx + 7, 96, 4, 4, '#2f3841');
      r(c, lx + 7, 112, 4, 4, '#2f3841');
    }

    // 시계
    drawClock(c, 166, 30, 9);
    // 게시판
    r(c, 178, 30, 34, 26, '#6b5a45'); r(c, 180, 32, 30, 22, '#d8d2b8');
    emblem(c, 186, 34, 14);
    r(c, 186, 47, 18, 1, '#8a8378'); r(c, 186, 50, 12, 1, '#8a8378');

    // 바닥 매트
    r(c, 118, 140, 84, 20, n ? '#3f3a30' : '#7a6a4e');
    r(c, 120, 142, 80, 16, n ? '#4a4438' : '#8a7a5a');

    if (n) {
      lights.push({ x: 36, y: 60, w: 40, h: 30, c: 'rgba(190,215,255,.16)', glow: 10 });
      lights.push({ x: 256, y: 60, w: 40, h: 30, c: 'rgba(190,215,255,.16)', glow: 10 });
    }
  }

  /* ── 연병장 ───────────────────────────────────────── */
  function parade(c, phase, weather, lights, detail, hour) {
    sky(c, phase, weather, hour);
    hills(c, phase);
    const n = phase === 'night' || phase === 'dusk';

    // 본부 건물
    r(c, 0, 64, 74, 52, n ? '#2a3446' : '#4a5568');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      r(c, 8 + i * 16, 76 + j * 16, 10, 9, n ? '#f0d79a' : '#88a8c0');
    }
    r(c, 18, 56, 38, 8, n ? '#22304a' : '#3a4452');
    r(c, 24, 44, 4, 12, '#8a97a3');
    text3(c, 'HQ', 30, 96, n ? '#8fa8c0' : '#c9d6e2', 2);

    // 격납고
    r(c, 182, 66, 120, 50, n ? '#2c3646' : '#5a6472');
    r(c, 182, 60, 120, 8, '#7a848f');
    r(c, 196, 88, 92, 28, n ? '#1e2836' : '#3a4452');
    for (let i = 0; i < 5; i++) r(c, 200 + i * 18, 88, 1, 28, n ? '#2c3646' : '#4a5460');
    emblem(c, 226, 70, 18);

    // 관제탑
    r(c, 84, 60, 26, 52, n ? '#2c3646' : '#5a6472');
    r(c, 80, 50, 34, 12, n ? '#22304a' : '#3a4452');
    r(c, 83, 53, 28, 7, n ? '#f0e2b0' : '#9fd4ef');
    r(c, 96, 40, 2, 12, '#8a97a3');

    // 지면
    r(c, 0, 112, W, 68, n ? '#2f333b' : '#4b4f56');
    r(c, 0, 112, W, 3, n ? '#252a32' : '#3c4047');
    // 활주로
    r(c, 0, 142, W, 26, n ? '#2a2e36' : '#43474e');
    for (let x = 0; x < W; x += 34) r(c, x, 154, 18, 2, '#c9ced6');
    for (let x = 0; x < W; x += 68) r(c, x, 132, 22, 2, '#c9ced6');
    // 잔디
    r(c, 0, 168, W, 12, n ? '#243024' : '#3f6b3a');
    for (let i = 0; i < 40; i++) p(c, (i * 37) % W, 170 + (i % 8), n ? '#2f3c2f' : '#4d7d46');

    // 울타리
    for (let x = 0; x < W; x += 10) r(c, x, 108, 1, 6, '#7a848f');
    r(c, 0, 106, W, 2, '#7a848f');

    // 국기 게양대
    r(c, 152, 40, 3, 74, '#c9ced6');
    r(c, 147, 112, 13, 4, '#9aa4ae');
    // 태극기
    flagKR(c, 155, 43, 22, 15);
    r(c, 155, 43, 22, 1, '#c9ced6');
    // 학교 교표기 (영천전자고)
    flagSchool(c, 155, 60, 26, 18);
    r(c, 155, 60, 26, 1, '#c9ced6');

    // 조명탑
    [56, 262].forEach((x) => {
      r(c, x, 66, 3, 48, '#8a97a3');
      r(c, x - 6, 62, 15, 5, '#5a6472');
      if (n) { lights.push({ x: x, y: 64, w: 16, h: 10, c: 'rgba(255,240,190,.75)', glow: 26 }); }
    });

    // 초소
    r(c, 12, 96, 22, 16, n ? '#2a3446' : '#5a6472');
    r(c, 10, 92, 26, 5, '#8a97a3');
    r(c, 18, 100, 10, 7, n ? '#f0d79a' : '#9fd4ef');
  }

  /* ── 훈련장 ───────────────────────────────────────── */
  function training(c, phase, weather, lights, detail, hour) {
    sky(c, phase, weather, hour);
    hills(c, phase);
    const n = phase === 'night' || phase === 'dusk';

    r(c, 0, 110, W, 70, n ? '#3a3327' : '#8a7a5a');
    r(c, 0, 110, W, 2, n ? '#2c271e' : '#6d5f45');
    // 잔디 패치
    for (let i = 0; i < 26; i++) r(c, (i * 53) % W, 118 + ((i * 17) % 54), 10, 3, n ? '#2f3a2a' : '#5a7a45');
    // 트랙
    c.strokeStyle = n ? '#4a2c22' : '#a1502e';
    c.lineWidth = 9;
    c.beginPath(); c.moveTo(0, 150); c.quadraticCurveTo(160, 128, 320, 150); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, 150); c.quadraticCurveTo(160, 128, 320, 150); c.stroke();

    // 장애물 벽
    r(c, 26, 104, 42, 34, '#8a6a42');
    for (let i = 0; i < 6; i++) r(c, 26, 108 + i * 6, 42, 1, '#6d5232');
    r(c, 26, 100, 46, 5, '#5c4529');
    r(c, 46, 100, 3, 38, '#5c4529');
    // 타이어
    for (let i = 0; i < 4; i++) circ(c, 90 + i * 11, 138 - (i % 2) * 5, 5, '#1f1f22');
    for (let i = 0; i < 4; i++) circ(c, 90 + i * 11, 138 - (i % 2) * 5, 3, n ? '#3a3327' : '#8a7a5a');

    // 철봉
    r(c, 132, 84, 2, 52, '#9aa4ae'); r(c, 168, 84, 2, 52, '#9aa4ae');
    r(c, 132, 84, 38, 2, '#c9ced6');
    r(c, 132, 130, 2, 8, '#6d7780'); r(c, 168, 130, 2, 8, '#6d7780');

    // 평균대
    r(c, 176, 132, 54, 4, '#a9855a'); r(c, 182, 136, 4, 14, '#7a5f3c'); r(c, 218, 136, 4, 14, '#7a5f3c');

    // 비행 시뮬레이터
    r(c, 236, 96, 62, 44, n ? '#3a424e' : '#7a8794');
    r(c, 232, 92, 70, 8, '#5a6472');
    r(c, 242, 100, 50, 16, n ? '#1b2a34' : '#7fc4e8');
    r(c, 242, 100, 50, 16, 'rgba(255,255,255,.12)');
    r(c, 246, 104, 14, 8, '#2f3841');
    r(c, 264, 104, 14, 8, '#2f3841');
    r(c, 236, 140, 8, 10, '#4a5460'); r(c, 290, 140, 8, 10, '#4a5460');
    for (let i = 0; i < 5; i++) r(c, 238 + i * 13, 134, 6, 3, i % 2 ? '#e8c766' : '#2f3841');
    text3(c, 'SIM', 252, 86, n ? '#8fa8c0' : '#2f3841', 1);

    // 깃발
    r(c, 206, 96, 1, 34, '#9aa4ae'); r(c, 207, 96, 9, 6, '#3d8fc4');

    if (n) {
      lights.push({ x: 36, y: 70, w: 20, h: 12, c: 'rgba(255,240,190,.5)', glow: 18 });
      lights.push({ x: 280, y: 76, w: 20, h: 12, c: 'rgba(255,240,190,.5)', glow: 18 });
      lights.push({ x: 267, y: 108, w: 30, h: 12, c: 'rgba(140,220,255,.45)', glow: 14 });
    }
    r(c, 30, 92, 3, 40, '#8a97a3');
    r(c, 24, 88, 15, 5, '#5a6472');
  }

  /* ── 식당 ─────────────────────────────────────────── */
  function mess(c, phase, weather, lights) {
    const n = phase === 'night' || phase === 'dusk';
    r(c, 0, 0, W, 116, n ? '#40382e' : '#6b5b4a');
    r(c, 0, 0, W, 10, n ? '#332c24' : '#584a3b');
    r(c, 0, 100, W, 16, n ? '#332c24' : '#57493a');
    r(c, 0, 116, W, 64, n ? '#3a3a3c' : '#8a8378');
    for (let x = 0; x < W; x += 24) r(c, x, 116, 1, 64, n ? '#333336' : '#7a736a');
    for (let y = 116; y < H; y += 16) r(c, 0, y, W, 1, n ? '#333336' : '#7a736a');

    // 창문
    [28, 240].forEach((wx) => {
      r(c, wx, 22, 44, 34, '#2b3542');
      r(c, wx + 3, 25, 38, 28, n ? '#0d1830' : '#9fd4ef');
      if (n) { p(c, wx + 9, 32, '#e8edf0'); p(c, wx + 28, 28, '#e8edf0'); }
      else r(c, wx + 3, 25, 38, 5, 'rgba(255,255,255,.3)');
      r(c, wx + 21, 25, 2, 28, '#2b3542');
    });

    // 메뉴판
    r(c, 200, 18, 90, 40, '#2b3a2e');
    r(c, 202, 20, 86, 36, n ? '#22302a' : '#3a4a3a');
    text3(c, 'MENU', 210, 24, '#d8e8c8', 2);
    r(c, 208, 40, 60, 1, '#8a9a7a'); r(c, 208, 45, 44, 1, '#8a9a7a');

    // 배식대
    r(c, 14, 92, 104, 8, '#b8c2cc');
    r(c, 14, 100, 104, 26, '#6d7a86');
    r(c, 18, 82, 96, 10, '#8a97a3');
    r(c, 18, 82, 96, 2, '#a8b4bf');
    // 음식 트레이
    const foods = ['#d9822b', '#8aa84a', '#e8c766', '#c05a4a'];
    for (let i = 0; i < 4; i++) {
      r(c, 24 + i * 24, 86, 18, 8, '#5a6672');
      r(c, 26 + i * 24, 88, 14, 5, foods[i]);
      r(c, 26 + i * 24, 88, 14, 1, 'rgba(255,255,255,.25)');
    }
    // 국자/스푼
    r(c, 112, 78, 1, 12, '#c9ced6');

    // 식탁 + 벤치
    for (let t = 0; t < 2; t++) {
      const tx = 148 + t * 84;
      r(c, tx, 118, 76, 5, '#a9855a');
      r(c, tx + 4, 123, 4, 12, '#7a5f3c'); r(c, tx + 68, 123, 4, 12, '#7a5f3c');
      r(c, tx - 4, 110, 80, 5, '#8a6a42');
      r(c, tx - 4, 115, 80, 2, '#6d5232');
      r(c, tx + 2, 136, 72, 5, '#8a6a42');
      // 식판
      for (let i = 0; i < 3; i++) {
        r(c, tx + 8 + i * 22, 113, 14, 5, '#c9ced6');
        r(c, tx + 9 + i * 22, 113, 5, 2, '#d9822b');
        r(c, tx + 15 + i * 22, 113, 5, 2, '#8aa84a');
      }
      r(c, tx + 30, 115, 6, 2, '#e8eef4');
    }

    // 조리대 위 냄비
    circ(c, 130, 84, 6, '#5a6672'); r(c, 124, 78, 13, 3, '#8a97a3');

    // 조명
    [70, 180, 280].forEach((lx) => {
      r(c, lx, 6, 18, 3, n ? '#f0d79a' : '#e8edf0');
      if (n) lights.push({ x: lx + 9, y: 12, w: 24, h: 8, c: 'rgba(255,226,160,.45)', glow: 20 });
    });
    if (n) lights.push({ x: 66, y: 96, w: 60, h: 12, c: 'rgba(255,226,160,.22)', glow: 12 });
  }

  /* ── 본부 건물 ────────────────────────────────────── */
  function hq(c, phase, weather, lights) {
    const n = phase === 'night' || phase === 'dusk';
    r(c, 0, 0, W, 118, n ? '#243040' : '#3a4658');
    r(c, 0, 0, W, 8, n ? '#1b2530' : '#2c3644');
    r(c, 0, 104, W, 14, n ? '#1e2834' : '#2e3a4a');
    r(c, 0, 118, W, 62, n ? '#2a3340' : '#3c4652');
    for (let y = 118; y < H; y += 10) r(c, 0, y, W, 1, n ? '#242c38' : '#343e4a');

    // 레이더 스크린 (동적 스윕은 ambient)
    r(c, 20, 16, 84, 68, '#0f1a1e');
    r(c, 23, 19, 78, 62, '#0a2a20');
    circ(c, 62, 50, 27, '#0f3a2a');
    c.strokeStyle = 'rgba(120,230,160,.25)'; c.lineWidth = 1;
    for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(62, 50, i * 8.5, 0, 6.283); c.stroke(); }
    c.beginPath(); c.moveTo(35, 50); c.lineTo(89, 50); c.moveTo(62, 23); c.lineTo(62, 77); c.stroke();
    r(c, 20, 16, 84, 3, '#1c2b33');
    text3(c, 'RADAR', 26, 78, '#57c98a', 1);

    // 콘솔
    r(c, 110, 76, 96, 48, '#2c3644');
    r(c, 110, 76, 96, 4, '#3c4658');
    for (let i = 0; i < 3; i++) {
      r(c, 116 + i * 30, 84, 24, 16, n ? '#0c2028' : '#12303a');
      r(c, 117 + i * 30, 85, 22, 14, '#0a2630');
      for (let j = 0; j < 3; j++) r(c, 119 + i * 30, 88 + j * 4, 12 + (j % 2) * 4, 1, j === 0 ? '#57c98a' : '#3d8fc4');
      r(c, 116 + i * 30, 104, 24, 8, '#3c4658');
      for (let k = 0; k < 4; k++) p(c, 118 + i * 30 + k * 5, 107, k % 2 ? '#e2604a' : '#e8c766');
    }
    // 의자
    r(c, 118, 124, 10, 10, '#2a3340'); r(c, 150, 124, 10, 10, '#2a3340'); r(c, 182, 124, 10, 10, '#2a3340');

    // 지도 테이블
    r(c, 214, 100, 86, 40, '#3c4658');
    r(c, 216, 96, 82, 6, '#4a5460');
    r(c, 222, 92, 68, 10, '#d8d2b8');
    r(c, 222, 92, 68, 1, '#b8b09a');
    c.strokeStyle = '#8a5a3a'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(228, 98); c.lineTo(248, 94); c.lineTo(270, 97); c.lineTo(286, 94); c.stroke();
    for (let i = 0; i < 3; i++) r(c, 234 + i * 16, 95, 3, 3, '#c0392b');
    r(c, 214, 140, 4, 12, '#2a3340'); r(c, 296, 140, 4, 12, '#2a3340');

    // 벽 패널 / 케이블
    r(c, 200, 22, 100, 3, '#2c3644');
    r(c, 208, 32, 86, 44, n ? '#1c2836' : '#2e3a4a');
    for (let i = 0; i < 3; i++) r(c, 214 + i * 26, 38, 20, 32, n ? '#16202c' : '#263242');
    text3(c, 'OPS', 240, 60, n ? '#6d8299' : '#8fa8c0', 2);

    // 시계
    drawClock(c, 296, 28, 7);

    if (n) {
      lights.push({ x: 62, y: 50, w: 54, h: 54, c: 'rgba(90,230,160,.22)', glow: 30 });
      lights.push({ x: 158, y: 92, w: 60, h: 20, c: 'rgba(90,190,255,.18)', glow: 18 });
      lights.push({ x: 256, y: 94, w: 40, h: 16, c: 'rgba(255,226,160,.20)', glow: 14 });
    }
  }

  /* ── 지휘관실 ─────────────────────────────────────── */
  function commanderOffice(c, phase, weather, lights, detail) {
    const n = phase === 'night' || phase === 'dusk';
    // 벽
    r(c, 0, 0, W, 118, n ? '#3a2e22' : '#5a4632');
    for (let x = 0; x < W; x += 16) r(c, x, 0, 1, 118, n ? '#332819' : '#4e3c2a');
    r(c, 0, 100, W, 18, n ? '#2e241a' : '#4a3a28');
    r(c, 0, 118, W, 62, n ? '#3a2e22' : '#6b533a');
    for (let y = 118; y < H; y += 12) r(c, 0, y, W, 1, n ? '#332819' : '#5c462f');
    // 러그
    r(c, 100, 138, 130, 30, n ? '#4a2c2c' : '#7a3a34');
    r(c, 106, 142, 118, 22, n ? '#5a3636' : '#8a4a42');

    // 창문
    r(c, 236, 20, 66, 46, '#2b2419');
    r(c, 240, 24, 58, 38, n ? '#0d1830' : '#9fd4ef');
    if (!n) r(c, 240, 24, 58, 6, 'rgba(255,255,255,.28)');
    r(c, 266, 24, 2, 38, '#2b2419'); r(c, 240, 42, 58, 2, '#2b2419');

    // 부대 현황판
    r(c, 20, 20, 70, 62, '#2b2419');
    r(c, 23, 23, 64, 56, n ? '#1e2a26' : '#2e3a36');
    text3(c, 'UNIT', 28, 27, '#e8c766', 1);
    emblem(c, 68, 25, 14);
    for (let i = 0; i < 4; i++) {
      r(c, 28, 38 + i * 9, 46, 3, '#1a2420');
      r(c, 28, 38 + i * 9, 12 + i * 11, 3, i === 0 ? '#57c98a' : i === 1 ? '#7fc4e8' : '#e8c766');
    }
    r(c, 28, 72, 40, 1, '#8a9a7a');

    // 책장
    r(c, 14, 92, 56, 44, '#4a3a28');
    for (let i = 0; i < 3; i++) {
      r(c, 16, 96 + i * 13, 52, 2, '#5c462f');
      for (let j = 0; j < 7; j++) r(c, 18 + j * 7, 88 + i * 13, 5, 8, ['#8a4a3a', '#4a6a8a', '#6a7a4a', '#8a7a4a'][(i + j) % 4]);
    }

    // 지휘관 책상
    r(c, 92, 96, 144, 8, '#7a5a38');
    r(c, 92, 104, 144, 22, '#5c4228');
    r(c, 92, 126, 6, 14, '#4a3520'); r(c, 230, 126, 6, 14, '#4a3520');
    r(c, 100, 88, 34, 10, '#2a3340');   // 모니터
    r(c, 102, 90, 30, 6, n ? '#3d8fc4' : '#7fc4e8');
    r(c, 110, 98, 14, 2, '#1c242e');
    // 서류/명패
    r(c, 146, 92, 22, 5, '#e8e2d0'); r(c, 148, 93, 18, 1, '#8a8378');
    r(c, 172, 93, 20, 5, '#c9b06a'); text3(c, 'CMD', 174, 93, '#2b2419', 1);
    // 전화기
    r(c, 202, 91, 10, 6, '#1c242e');

    // 지휘관 의자 + 지휘관
    r(c, 152, 78, 24, 20, '#3a2c1e');
    r(c, 154, 80, 20, 10, '#4a3a28');

    // 국기
    r(c, 78, 58, 2, 48, '#b8a276');
    r(c, 80, 58, 14, 9, '#3d8fc4'); circ(c, 87, 62, 3, '#e8c766');

    if (n || true) {
      lights.push({ x: 140, y: 88, w: 60, h: 26, c: 'rgba(255,222,150,.30)', glow: 26 });
      lights.push({ x: 268, y: 44, w: 40, h: 30, c: 'rgba(190,215,255,.12)', glow: 8 });
    }
    // 책상 위 조명
    r(c, 216, 78, 2, 12, '#8a7a5a'); r(c, 210, 74, 14, 5, '#e8c766');
    lights.push({ x: 216, y: 80, w: 26, h: 16, c: 'rgba(255,226,160,.35)', glow: 20 });

    if (detail && detail.commander) {
      // 착석한 지휘관 (간단 도트)
      const cx = 164, cy = 100;
      r(c, cx - 5, cy - 16, 10, 10, '#d9a87c');
      r(c, cx - 5, cy - 18, 10, 3, '#1f1f28');
      r(c, cx - 6, cy - 6, 12, 8, '#1c1c2c');
      r(c, cx - 6, cy - 6, 12, 2, '#e8c766');
      p(c, cx - 2, cy - 12, '#2a1c14'); p(c, cx + 2, cy - 12, '#2a1c14');
    }
  }

  /* ── 휴게실 ───────────────────────────────────────── */
  function lounge(c, phase, weather, lights) {
    const n = phase === 'night' || phase === 'dusk';
    r(c, 0, 0, W, 112, n ? '#2f4040' : '#4a5b5b');
    r(c, 0, 0, W, 9, n ? '#263636' : '#3d4d4d');
    r(c, 0, 104, W, 10, n ? '#263636' : '#3d4d4d');
    r(c, 0, 114, W, 66, n ? '#3a3129' : '#7a6a4e');
    for (let y = 120; y < H; y += 12) r(c, 0, y, W, 1, n ? '#332b23' : '#6b5c43');

    // TV
    r(c, 56, 18, 74, 44, '#1c242e');
    r(c, 59, 21, 68, 38, n ? '#0d2430' : '#123240');
    r(c, 59, 21, 68, 8, 'rgba(127,196,232,.18)');
    r(c, 56, 62, 74, 4, '#2c3644');
    r(c, 88, 66, 2, 8, '#2c3644');

    // 벽시계
    drawClock(c, 158, 28, 8);

    // 소파
    r(c, 36, 104, 78, 14, '#b06a3a');
    r(c, 36, 118, 78, 20, '#c07a46');
    r(c, 30, 106, 8, 30, '#a05e32'); r(c, 112, 106, 8, 30, '#a05e32');
    for (let i = 0; i < 3; i++) r(c, 42 + i * 24, 108, 20, 10, '#cc8652');
    r(c, 36, 136, 80, 4, '#8a4a28');

    // 커피 테이블
    r(c, 126, 124, 62, 5, '#a9855a');
    r(c, 130, 129, 4, 10, '#7a5f3c'); r(c, 180, 129, 4, 10, '#7a5f3c');
    r(c, 136, 118, 8, 6, '#e8eef4'); r(c, 150, 120, 10, 4, '#c9ced6');

    // 자판기
    r(c, 244, 58, 48, 82, '#8a2f2f');
    r(c, 247, 61, 42, 34, n ? '#3d1414' : '#d8e2ea');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r(c, 250 + j * 13, 65 + i * 11, 9, 8, ['#e8c766', '#7fc4e8', '#c0392b', '#57c98a'][(i + j) % 4]);
    r(c, 247, 98, 42, 10, '#5c1c1c');
    r(c, 244, 58, 48, 3, '#b04a4a');
    text3(c, 'AF', 258, 118, '#f0c8a0', 2);

    // 책장
    r(c, 132, 70, 52, 40, '#4a3a28');
    for (let i = 0; i < 3; i++) {
      r(c, 134, 74 + i * 12, 48, 2, '#5c462f');
      for (let j = 0; j < 6; j++) r(c, 136 + j * 8, 66 + i * 12, 6, 8, ['#4a6a8a', '#8a4a3a', '#6a7a4a', '#8a7a4a'][(i + j) % 4]);
    }

    // 화분
    r(c, 230, 130, 10, 10, '#8a5a3a');
    r(c, 228, 122, 14, 8, '#4a7a4a'); r(c, 232, 116, 6, 8, '#5c8a5c');

    // 조명
    [70, 210].forEach((lx) => {
      r(c, lx, 4, 20, 3, n ? '#f0d79a' : '#e8edf0');
      if (n) lights.push({ x: lx + 10, y: 10, w: 26, h: 10, c: 'rgba(255,226,160,.40)', glow: 20 });
    });
    if (n) lights.push({ x: 268, y: 72, w: 30, h: 50, c: 'rgba(255,170,120,.30)', glow: 24 });
    lights.push({ x: 94, y: 40, w: 50, h: 30, c: 'rgba(120,190,255,.10)', glow: 10 });
  }

  /* ── 개인 공간 (room_layout 실제 반영) ─────────────── */
  function personal(c, phase, weather, lights, detail) {
    const n = phase === 'night' || phase === 'dusk';
    const layout = (detail && detail.roomLayout) || {};
    const owned = (detail && detail.owned) || [];
    // 벽지 (장식에 따라 약간 달라짐)
    const wallpaper = layout.deco === 'neon_sign' ? (n ? '#2a2038' : '#3d3050')
      : layout.deco === 'poster' ? (n ? '#2a3240' : '#475a70')
      : layout.deco === 'af_flag' ? (n ? '#26303e' : '#3f5266')
      : (n ? '#2e3a3a' : '#52646a');
    r(c, 0, 0, W, 112, wallpaper);
    r(c, 0, 0, W, 8, 'rgba(0,0,0,.25)');
    r(c, 0, 100, W, 12, 'rgba(0,0,0,.18)');
    r(c, 0, 112, W, 68, n ? '#3a3228' : '#8a7658');
    for (let y = 118; y < H; y += 12) r(c, 0, y, W, 1, n ? '#332c23' : '#7a6749');
    for (let x = 0; x < W; x += 42) r(c, x, 112, 1, 68, n ? '#332c23' : '#7a6749');

    // 창문
    r(c, 244, 20, 56, 44, '#2b3542');
    r(c, 247, 23, 50, 38, n ? '#0d1830' : '#9fd4ef');
    if (n) { p(c, 252, 30, '#e8edf0'); p(c, 282, 26, '#e8edf0'); }
    r(c, 271, 23, 2, 38, '#2b3542'); r(c, 247, 41, 50, 2, '#2b3542');
    // 커튼
    r(c, 240, 18, 7, 48, n ? '#3a3040' : '#6a7a8a');
    r(c, 297, 18, 7, 48, n ? '#3a3040' : '#6a7a8a');

    // 러그
    r(c, 96, 140, 120, 28, n ? '#3a3a4a' : '#5a6a7a');
    r(c, 102, 144, 108, 20, n ? '#44465a' : '#6a7a8a');

    // ── 침대
    const bed = layout.bed || 'basic_bed';
    if (bed === 'bunk_bed' || bed === 'royal_bed') {
      // 2층 침상
      r(c, 14, 66, 6, 86, '#8a939e'); r(c, 96, 66, 6, 86, '#8a939e');
      r(c, 14, 66, 88, 4, bed === 'royal_bed' ? '#c9a227' : '#8a939e');
      r(c, 16, 86, 84, 7, '#c9c2a8');
      r(c, 16, 93, 84, 9, bed === 'royal_bed' ? '#6a2f4a' : '#41597a');
      r(c, 16, 70, 84, 6, '#c9c2a8');
      r(c, 16, 76, 84, 7, bed === 'royal_bed' ? '#7a3a54' : '#5c6b45');
      r(c, 20, 82, 16, 5, '#eae4d2');
      r(c, 20, 90, 16, 4, '#eae4d2');
      r(c, 86, 84, 2, 30, '#8a939e');
      if (bed === 'royal_bed') { r(c, 14, 60, 88, 6, '#c9a227'); r(c, 14, 60, 4, 40, '#c9a227'); r(c, 94, 60, 4, 40, '#c9a227'); }
    } else {
      const w = bed === 'premium_bed' ? 92 : 84;
      const frame = bed === 'premium_bed' ? '#6a4a2a' : '#8a939e';
      r(c, 14, 112, w, 8, frame);
      r(c, 16, 104, w - 4, 9, bed === 'premium_bed' ? '#e0d6c0' : '#c9c2a8');
      r(c, 16, 113, w - 4, 16, bed === 'premium_bed' ? '#5a3a6a' : '#41597a');
      r(c, 16, 129, w - 4, 3, '#354963');
      r(c, 20, 106, 16, 6, '#f0ece0');
      r(c, 14, 112, 4, 22, frame); r(c, 14 + w - 4, 112, 4, 22, frame);
      if (bed === 'premium_bed') { r(c, 14, 100, w, 5, '#6a4a2a'); r(c, 14, 100, 2, 34, '#6a4a2a'); }
    }

    // ── 사물함
    const locker = layout.locker || 'basic_locker';
    const lcol = locker === 'premium_locker' ? '#4a5460' : locker === 'steel_locker' ? '#8a97a3' : '#6d7a86';
    r(c, 108, 92, 24, 48, lcol);
    r(c, 108, 92, 24, 3, '#a8b4bf');
    r(c, 111, 98, 18, 1, 'rgba(0,0,0,.25)');
    r(c, 111, 102, 18, 1, 'rgba(0,0,0,.25)');
    r(c, 117, 108, 5, 5, locker === 'premium_locker' ? '#e8c766' : '#2f3841');
    if (locker === 'premium_locker') { r(c, 110, 120, 20, 14, '#3a4450'); r(c, 114, 124, 12, 6, '#e8c766'); }

    // ── 책상 + 컴퓨터
    const desk = layout.desk || 'basic_desk';
    const dcol = desk === 'gaming_desk' ? '#3a4450' : desk === 'study_desk' ? '#8a6a42' : '#a9855a';
    r(c, 150, 112, 78, 6, dcol);
    r(c, 150, 118, 5, 24, '#7a5f3c'); r(c, 223, 118, 5, 24, '#7a5f3c');
    r(c, 156, 118, 26, 12, '#8a8378');
    const pc = layout.pc || 'none';
    if (pc === 'gaming_pc') {
      r(c, 168, 88, 30, 18, '#141a24');
      r(c, 170, 90, 26, 14, '#1b3a5c');
      r(c, 172, 92, 22, 10, n ? '#3d8fc4' : '#7fc4e8');
      r(c, 174, 94, 18, 2, '#e6f6ff');
      r(c, 166, 106, 4, 4, '#e2604a'); r(c, 196, 106, 4, 4, '#57c98a');
      r(c, 180, 106, 6, 3, '#2f3841');
      lights.push({ x: 183, y: 96, w: 30, h: 18, c: 'rgba(120,190,255,.30)', glow: 16 });
    } else if (pc === 'old_pc') {
      r(c, 170, 84, 26, 22, '#c9c2a8');
      r(c, 173, 87, 20, 15, n ? '#2a4a3a' : '#3a6a4a');
      r(c, 178, 94, 10, 1, '#8ae8b0');
      r(c, 172, 106, 22, 4, '#b8b09a');
    }
    // 책상 위 소품
    r(c, 204, 106, 8, 6, '#8a4a3a');
    r(c, 214, 108, 10, 4, '#e8e2d0');

    // ── 장식
    const deco = layout.deco || 'none';
    if (deco === 'plant') {
      r(c, 132, 130, 12, 12, '#8a5a3a');
      r(c, 129, 122, 18, 9, '#4a7a4a');
      r(c, 134, 116, 8, 8, '#5c8a5c');
    } else if (deco === 'poster') {
      r(c, 106, 24, 40, 50, '#2b3542');
      r(c, 108, 26, 36, 46, n ? '#1b3a5c' : '#2c5a8a');
      // 전투기 실루엣
      r(c, 112, 40, 28, 3, '#d8e8f4');
      r(c, 120, 36, 12, 3, '#d8e8f4');
      r(c, 124, 43, 4, 6, '#d8e8f4');
      text3(c, 'ROKAF', 112, 54, '#e8c766', 1);
    } else if (deco === 'af_flag') {
      r(c, 138, 70, 2, 66, '#b8a276');
      flagSchool(c, 140, 68, 24, 16);
      r(c, 136, 134, 10, 4, '#7a5a38');
    } else if (deco === 'trophy') {
      r(c, 110, 82, 8, 3, '#e8c766'); r(c, 112, 85, 4, 5, '#c9a227');
      r(c, 108, 90, 12, 3, '#8a6c22');
      if (n) lights.push({ x: 114, y: 82, w: 18, h: 12, c: 'rgba(255,226,150,.35)', glow: 12 });
    } else if (deco === 'neon_sign') {
      text3(c, 'AF', 176, 26, n ? '#ff6ac8' : '#d84a9a', 4, 2);
      r(c, 172, 46, 40, 2, n ? '#ff6ac8' : '#d84a9a');
      lights.push({ x: 196, y: 32, w: 60, h: 26, c: 'rgba(255,120,200,.25)', glow: 26 });
    }

    // 천장등
    r(c, 136, 6, 40, 3, n ? '#f0d79a' : '#e8edf0');
    if (n) lights.push({ x: 156, y: 12, w: 40, h: 12, c: 'rgba(255,226,160,.35)', glow: 26 });
    // 책상 스탠드
    if (n) lights.push({ x: 196, y: 100, w: 26, h: 16, c: 'rgba(255,226,160,.30)', glow: 18 });
  }

  const PAINT = {
    barracks, parade, training, mess, hq, lounge,
    personal, commander_office: commanderOffice,
  };

  /* ── 조명 적용 ─────────────────────────────────────── */
  function applyLight(c, phase, lights, outdoor) {
    if (phase === 'night') {
      c.fillStyle = outdoor ? 'rgba(5,10,28,.55)' : 'rgba(8,12,30,.45)';
      c.fillRect(0, 0, W, H);
    } else if (phase === 'dusk') {
      c.fillStyle = 'rgba(90,40,50,.20)';
      c.fillRect(0, 0, W, H);
    } else if (phase === 'dawn') {
      c.fillStyle = 'rgba(60,50,90,.14)';
      c.fillRect(0, 0, W, H);
    }
    (lights || []).forEach((l) => {
      if (l.glow) {
        const g = c.createRadialGradient(l.x + l.w / 2, l.y + l.h / 2, 1, l.x + l.w / 2, l.y + l.h / 2, l.glow);
        g.addColorStop(0, l.c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(l.x + l.w / 2 - l.glow, l.y + l.h / 2 - l.glow, l.glow * 2, l.glow * 2);
      }
      c.fillStyle = l.c;
      c.fillRect(l.x - Math.floor(l.w / 4), l.y - Math.floor(l.h / 4), Math.floor(l.w / 2), Math.floor(l.h / 2));
    });
    // 비네트
    const vg = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 210);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(2,8,16,.42)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }

  const cache = new Map();
  function baseFor(zone, phase, weather, hour, detail) {
    const key = [zone, phase, weather, Math.floor(hour), detail && detail.commander ? 1 : 0,
                 detail && detail.roomLayout ? JSON.stringify(detail.roomLayout) : ''].join('|');
    if (cache.has(key)) return cache.get(key);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    const lights = [];
    (PAINT[zone] || barracks)(c, phase, weather, lights, detail || {}, hour);
    applyLight(c, phase, lights, !!OUTDOOR[zone]);
    cache.set(key, cv);
    if (cache.size > 30) cache.delete(cache.keys().next().value);
    return cv;
  }

  /* ── 동적 요소 ─────────────────────────────────────── */
  function ambient(ctx, zone, o) {
    const t = o.t;
    const n = o.phase === 'night' || o.phase === 'dusk';
    if (zone === 'hq') {
      const a = (t / 1600) % (Math.PI * 2);
      ctx.save();
      ctx.beginPath(); ctx.arc(62, 50, 26, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(110,240,170,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(62, 50);
      ctx.lineTo(62 + Math.cos(a) * 26, 50 + Math.sin(a) * 26); ctx.stroke();
      ctx.strokeStyle = 'rgba(110,240,170,.14)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(62, 50);
      ctx.lineTo(62 + Math.cos(a) * 26, 50 + Math.sin(a) * 26); ctx.stroke();
      ctx.restore();
      const bl = Math.floor(t / 400) % 4;
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i === bl ? '#a8ffcc' : '#2f6b4d'; ctx.fillRect(119 + i * 5, 107, 2, 2); }
      for (let i = 0; i < 3; i++) {
        const ph = (t / 700 + i) % 3;
        if (ph < 1) { ctx.fillStyle = 'rgba(120,200,255,.35)'; ctx.fillRect(118 + i * 30, 86, 22, 1); }
      }
    } else if (zone === 'mess') {
      for (let i = 0; i < 3; i++) {
        const ph = ((t / 900) + i * 1.7) % 3;
        const x = 30 + i * 24, y = 86 - ph * 10;
        ctx.fillStyle = `rgba(230,235,240,${0.22 * (1 - ph / 3)})`;
        ctx.fillRect(x, y, 3, 2);
      }
    } else if (zone === 'lounge') {
      const flick = (Math.floor(t / 700) % 3);
      ctx.fillStyle = ['rgba(90,150,220,.20)', 'rgba(220,170,90,.16)', 'rgba(140,220,200,.18)'][flick];
      ctx.fillRect(60, 22, 66, 36);
      if (Math.floor(t / 5000) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(66, 30, 40, 2); }
    } else if (zone === 'commander_office') {
      ctx.fillStyle = 'rgba(120,190,255,.10)';
      ctx.fillRect(102, 90, 30, (Math.floor(t / 500) % 6) + 1);
    } else if (zone === 'barracks') {
      for (let i = 0; i < 2; i++) {
        const ph = ((t / 1200) + i * 1.9) % 2.6;
        ctx.fillStyle = `rgba(200,220,240,${0.5 * (1 - ph / 2.6)})`;
        ctx.fillRect(60 + i * 4 + ph * 3, 84 - ph * 8, 3, 1);
        ctx.fillRect(63 + i * 4 + ph * 3, 82 - ph * 8, 2, 1);
      }
    } else if (zone === 'parade') {
      // 국기 펄럭임 — 깃면 위에 옅은 하이라이트만 흔든다(그림을 덮지 않는다)
      const ph = Math.sin(t / 260);
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillRect(156 + (ph > 0 ? 0 : 1), 45, 20, 1);
      ctx.fillStyle = 'rgba(0,0,0,.10)';
      ctx.fillRect(156, 56 + (ph > 0 ? 0 : 1), 20, 1);
    } else if (zone === 'training') {
      const a = (t / 2400) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - a)})`;
      ctx.fillRect(268, 104 + a * 8, 2, 2);
    } else if (zone === 'personal') {
      if ((o.roomLayout || {}).pc === 'gaming_pc') {
        ctx.fillStyle = 'rgba(120,200,255,.10)';
        ctx.fillRect(172, 92, 22, (Math.floor(t / 400) % 8) + 1);
      }
    }
  }

  function weatherFx(ctx, zone, o) {
    if (!OUTDOOR[zone]) return;
    const t = o.t;
    if (o.weather === 'rain') {
      ctx.strokeStyle = 'rgba(160,200,235,.5)'; ctx.lineWidth = 1;
      for (let i = 0; i < 46; i++) {
        const x = (i * 71 + t * 0.24) % (W + 40) - 20;
        const y = (i * 97 + t * 0.6) % H;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 8); ctx.stroke();
      }
    } else if (o.weather === 'snow') {
      for (let i = 0; i < 40; i++) {
        const x = (i * 83 + Math.sin(t / 900 + i) * 8 + t * 0.05) % W;
        const y = (i * 61 + t * 0.09) % H;
        ctx.fillStyle = 'rgba(240,250,255,.85)';
        ctx.fillRect(x, y, 2, 2);
      }
    } else if (o.weather === 'fog') {
      ctx.fillStyle = 'rgba(210,225,235,.10)';
      ctx.fillRect(0, 100, W, 80);
    }
  }

  function draw(ctx, o) {
    ctx.imageSmoothingEnabled = false;
    const base = baseFor(o.zone, o.phase, o.weather, o.hour, o.detail);
    ctx.drawImage(base, 0, 0);
    ambient(ctx, o.zone, o);
    weatherFx(ctx, o.zone, o);
  }

  window.AFScenes = { draw, W, H, text3 };
})();
