/* AF · pixel sprites — 16×28 도트 캐릭터 생성기
   face_id / hair_id / body_id / uniform_id / gear_id / rank_index 가 모두 외형에 반영된다. */
(function () {
  'use strict';

  const SKIN = [
    { s: '#f3cba4', d: '#d9a87c', b: '#e89a85' },
    { s: '#eab98c', d: '#cd976a', b: '#e0917d' },
    { s: '#d49e6e', d: '#b57e53', b: '#c98066' },
    { s: '#b07a4e', d: '#8d5c39', b: '#a56a4d' },
  ];

  const UNIFORMS = [
    { body: '#5b6b3f', shade: '#45522e', trim: '#c9d6a4', belt: '#3b3324', boot: '#2b2a24', pants: '#4c5a34' }, // 0 기본 훈련복
    { body: '#28406b', shade: '#1c2f50', trim: '#cfe3f2', belt: '#182338', boot: '#20242c', pants: '#22375c' }, // 1 근무복
    { body: '#16203f', shade: '#0f1730', trim: '#e8e6dc', belt: '#0b1120', boot: '#14171f', pants: '#111a33' }, // 2 정복
    { body: '#3f5230', shade: '#2f3f24', trim: '#d3d96a', belt: '#2b2f1c', boot: '#2a2a22', pants: '#37482a' }, // 3 비행복
    { body: '#1c1c2c', shade: '#121220', trim: '#e8c766', belt: '#2b2410', boot: '#141418', pants: '#171723' }, // 4 명예
    { body: '#3d7fa8', shade: '#2c6386', trim: '#d7f0ff', belt: '#1e3b52', boot: '#243040', pants: '#356f94' }, // 5 스카이
    { body: '#6b6b35', shade: '#52522a', trim: '#d8d8a0', belt: '#3a3a20', boot: '#2e2e24', pants: '#5c5c2e' }, // 6 올리브
    { body: '#1e3a6b', shade: '#152a4f', trim: '#eef6ff', belt: '#101f38', boot: '#1b2230', pants: '#193159' }, // 7 세일러
    { body: '#8a7a52', shade: '#6d5f3e', trim: '#ded0a8', belt: '#4a3f28', boot: '#332c22', pants: '#7a6b47' }, // 8 카키
    { body: '#56636e', shade: '#414b54', trim: '#d9e3ea', belt: '#2c3339', boot: '#252a2f', pants: '#4c5761' }, // 9 그레이
    { body: '#7d2c2c', shade: '#5f1f1f', trim: '#f0c8a0', belt: '#3f1414', boot: '#2c1a1a', pants: '#6d2626' }, // 10 레드
    { body: '#3f7d70', shade: '#2e5f55', trim: '#d8f2ea', belt: '#22443d', boot: '#20302c', pants: '#376d62' }, // 11 민트
    { body: '#b09a6a', shade: '#917d52', trim: '#f2e6c4', belt: '#6a5a36', boot: '#4a3f2a', pants: '#9e8a5e' }, // 12 샌드
    { body: '#4a3a6b', shade: '#372a50', trim: '#d8c8f0', belt: '#2a2040', boot: '#241e30', pants: '#41325e' }, // 13 퍼플
    { body: '#cfd6dc', shade: '#aab4bd', trim: '#3d8fc4', belt: '#8d99a3', boot: '#6d7780', pants: '#bcc5cd' }, // 14 화이트
    { body: '#23262c', shade: '#171a1f', trim: '#e8c766', belt: '#101216', boot: '#101216', pants: '#1d2026' }, // 15 블랙
  ];

  const HAIR_COLORS = ['#241a14', '#3a2a1c', '#5a3d24', '#8a6a3a', '#d8c07a', '#6a6a72', '#22293a', '#a3502e', '#4a2a4a', '#1f3a2a',
                       '#2b2b2b', '#7a5432', '#c9a86a', '#3f4a5a', '#5e2f4a', '#8a8a8a'];

  const BODIES = [
    { tw: 6, arm: 1, top: 0, legW: 1 },  // 마른
    { tw: 7, arm: 1, top: 0, legW: 1 },  // 슬림
    { tw: 8, arm: 2, top: 0, legW: 2 },  // 보통
    { tw: 8, arm: 2, top: -1, legW: 2 }, // 균형(조금 큼)
    { tw: 9, arm: 2, top: 0, legW: 2 },  // 탄탄
    { tw: 9, arm: 2, top: 1, legW: 2 },  // 다부진
    { tw: 7, arm: 1, top: -2, legW: 2 }, // 장신
    { tw: 10, arm: 3, top: 0, legW: 3 }, // 광배
  ];

  const HAIR = [
    { f: [[4, 2, 8, 2], [4, 4, 8, 1], [3, 4, 1, 3], [12, 4, 1, 3]] },                                     // 0 스포츠
    { f: [[4, 3, 8, 1], [3, 4, 1, 2], [12, 4, 1, 2], [4, 4, 1, 1], [11, 4, 1, 1]] },                     // 1 삭발
    { f: [[4, 2, 8, 3], [3, 4, 1, 3], [12, 4, 1, 3], [4, 5, 8, 1]] },                                    // 2 단발
    { f: [[4, 2, 8, 2], [4, 4, 4, 1], [9, 4, 2, 1], [3, 4, 1, 3], [12, 4, 1, 3]] },                       // 3 가르마
    { f: [[4, 2, 2, 1], [6, 1, 2, 1], [8, 2, 2, 1], [10, 1, 2, 1], [4, 3, 8, 2], [3, 4, 1, 2], [12, 4, 1, 2]] }, // 4 뾰족
    { f: [[4, 2, 8, 2], [4, 4, 8, 2], [3, 5, 1, 2], [12, 5, 1, 2]] },                                    // 5 바가지
    { back: [[3, 4, 10, 8]], f: [[4, 2, 8, 2], [3, 4, 1, 6], [12, 4, 1, 6], [4, 4, 8, 1]] },              // 6 긴머리
    { back: [[12, 5, 2, 6], [14, 8, 1, 2]], f: [[4, 2, 8, 2], [3, 4, 1, 3], [4, 4, 8, 1]] },              // 7 포니테일
    { f: [[4, 2, 2, 1], [7, 1, 2, 1], [10, 2, 2, 1], [4, 3, 8, 1], [4, 4, 8, 1], [3, 4, 1, 3], [12, 4, 1, 3]] }, // 8 곱슬
    { f: [[7, 0, 2, 4], [6, 3, 4, 1], [4, 4, 1, 1], [11, 4, 1, 1]] },                                    // 9 모히칸
    { f: [[4, 2, 8, 1], [4, 3, 8, 1], [3, 4, 1, 1], [12, 4, 1, 1]] },                                    // 10 언더컷
    { f: [[4, 2, 8, 2], [4, 4, 2, 1], [7, 4, 2, 1], [10, 4, 2, 1], [3, 4, 1, 2], [12, 4, 1, 2]] },        // 11 물결
    { back: [[2, 4, 2, 6], [12, 4, 2, 6]], f: [[4, 2, 8, 2], [3, 4, 1, 3], [4, 4, 8, 1]] },               // 12 양갈래
    { f: [[4, 2, 8, 2], [4, 4, 4, 2], [3, 4, 1, 3], [12, 4, 1, 3]] },                                    // 13 앞머리
    { f: [[2, 1, 12, 4], [3, 5, 10, 2], [2, 5, 1, 2], [13, 5, 1, 2]] },                                  // 14 아프로
    { f: [[4, 2, 8, 2], [3, 3, 1, 2], [12, 3, 1, 2], [4, 4, 8, 1]] },                                    // 15 올백
  ];

  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function px(c, x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }

  function paletteFor(look) {
    const u = UNIFORMS[((look.uniform_id | 0) % 16 + 16) % 16];
    const f = SKIN[((look.face_id | 0) % 4 + 4) % 4];
    const hc = HAIR_COLORS[(((look.hair_id | 0) % 16) + 16) % 16];
    return { u, f, hc };
  }

  /* ── 몸통/머리 기본 블록 ───────────────────────────── */
  function drawBody(c, look, P, opts) {
    const b = BODIES[((look.body_id | 0) % 8 + 8) % 8];
    const u = P.u;
    const o = opts || {};
    const dx = o.dx || 0, dy = o.dy || 0;
    const tw = b.tw, tx = 8 - Math.floor(tw / 2);
    const torsoTop = 12 + dy, torsoBot = 20 + dy;

    // 다리
    const legW = b.legW;
    const lx1 = 8 - legW - (legW > 1 ? 1 : 0) + dx;
    const rx1 = 8 + (legW > 1 ? 1 : 0) + dx;
    if (!o.sit) {
      rect(c, lx1, torsoBot, legW, 5 + (o.legExt || 0), u.pants);
      rect(c, rx1, torsoBot, legW, 5 - (o.legExt || 0), u.pants);
      if (o.walk) {
        // 걷기: 다리 위치를 앞뒤로
        c.clearRect(lx1, torsoBot, legW, 6);
        c.clearRect(rx1, torsoBot, legW, 6);
        const swing = o.walk === 1 ? 1 : o.walk === 3 ? -1 : 0;
        rect(c, lx1 - swing, torsoBot, legW, 5, u.pants);
        rect(c, rx1 + swing, torsoBot, legW, 5, u.pants);
        rect(c, lx1 - swing - (swing < 0 ? 1 : 0), 25, legW + 1, 2, u.boot);
        rect(c, rx1 + swing - (swing > 0 ? 0 : 1), 25, legW + 1, 2, u.boot);
      } else {
        rect(c, lx1, 25, legW + 1, 2, u.boot);
        rect(c, rx1 - 1, 25, legW + 1, 2, u.boot);
      }
    } else {
      // 앉은 자세: 허벅지 + 정강이
      rect(c, 4 + dx, torsoBot, 4, 3, u.pants);
      rect(c, 8 + dx, torsoBot, 3, 3, u.pants);
      rect(c, 4 + dx, torsoBot + 3, 3, 3, u.pants);
      rect(c, 9 + dx, torsoBot + 3, 3, 3, u.pants);
      rect(c, 3 + dx, torsoBot + 5, 4, 2, u.boot);
      rect(c, 9 + dx, torsoBot + 5, 4, 2, u.boot);
    }

    // 몸통
    rect(c, tx + dx, torsoTop, tw, torsoBot - torsoTop, u.body);
    rect(c, tx + dx, torsoTop, tw, 2, u.trim);              // 어깨 견장/깃
    rect(c, tx + dx + Math.floor(tw / 2), torsoTop, Math.max(1, tw - Math.floor(tw / 2)), 2, u.trim);
    rect(c, tx + dx, torsoBot - 2, tw, 2, u.belt);          // 벨트
    px(c, tx + dx + Math.floor(tw / 2), torsoBot - 2, '#e8c766');
    rect(c, tx + dx, torsoTop + 3, 1, torsoBot - torsoTop - 5, u.shade); // 옆선 음영
    // 가슴 주머니
    if (tw >= 8) { rect(c, tx + dx + tw - 3, torsoTop + 3, 2, 2, u.shade); }

    // 팔
    const armW = b.arm;
    const ay = torsoTop + 1, ah = torsoBot - torsoTop - 1;
    if (o.armsUp) {
      rect(c, tx + dx - armW, ay - 3, armW, ah - 1, u.body);
      rect(c, tx + dx + tw, ay - 3, armW, ah - 1, u.body);
      rect(c, tx + dx - armW, ay - 4, armW, 1, P.f.s);
      rect(c, tx + dx + tw, ay - 4, armW, 1, P.f.s);
    } else if (o.armsFwd) {
      rect(c, tx + dx - armW, ay, armW, 4, u.body);
      rect(c, tx + dx + tw, ay, armW, 4, u.body);
      rect(c, tx + dx + tw, ay + 4, 3, 2, u.body);
      rect(c, tx + dx + tw + 3, ay + 4, 1, 2, P.f.s);
      rect(c, tx + dx - armW, ay + 4, 1, 2, P.f.s);
    } else if (o.armToMouth) {
      rect(c, tx + dx - armW, ay, armW, ah - 2, u.body);
      rect(c, tx + dx + tw, ay - 2, armW, 2, u.body);
      rect(c, tx + dx + tw, ay - 2, armW, 1, P.f.s);
    } else {
      rect(c, tx + dx - armW, ay, armW, ah, u.body);
      rect(c, tx + dx + tw, ay, armW, ah, u.body);
      rect(c, tx + dx - armW, ay + ah, armW, 1, P.f.s);
      rect(c, tx + dx + tw, ay + ah, armW, 1, P.f.s);
    }

    // 목 + 머리
    const headTop = 3 + (b.top < 0 ? b.top : 0);
    const headBot = 11;
    rect(c, 7 + dx, headBot, 2, 1, P.f.d);
    rect(c, 4 + dx, headTop, 8, headBot - headTop, P.f.s);
    rect(c, 4 + dx, headTop, 1, headBot - headTop, P.f.d);   // 얼굴 왼쪽 음영
    rect(c, 11 + dx, headTop, 1, headBot - headTop, P.f.d);
    // 귀
    px(c, 3 + dx, headTop + 4, P.f.s);
    px(c, 12 + dx, headTop + 4, P.f.s);
    return { headTop, headBot, b, tx, tw, dx, dy, torsoTop };
  }

  function drawFace(c, look, P, g, opts) {
    const o = opts || {};
    const { headTop, dx } = g;
    const expr = ((look.face_id | 0) % 16) % 4;
    const eyeY = headTop + 4;
    const blink = !!o.blink;
    const eye = '#2a1c14';
    if (blink) {
      rect(c, 6 + dx, eyeY + 1, 2, 1, eye);
      rect(c, 9 + dx, eyeY + 1, 2, 1, eye);
    } else if (expr === 3) { // 졸림
      rect(c, 6 + dx, eyeY + 1, 2, 1, eye);
      rect(c, 9 + dx, eyeY + 1, 2, 1, eye);
    } else if (expr === 1) { // 동그란 눈
      rect(c, 6 + dx, eyeY, 2, 2, '#fff');
      rect(c, 9 + dx, eyeY, 2, 2, '#fff');
      px(c, 6 + dx, eyeY, eye); px(c, 7 + dx, eyeY + 1, eye);
      px(c, 9 + dx, eyeY, eye); px(c, 10 + dx, eyeY + 1, eye);
    } else if (expr === 2) { // 치켜뜬 눈
      rect(c, 6 + dx, eyeY, 1, 2, eye);
      rect(c, 9 + dx, eyeY, 1, 2, eye);
      rect(c, 7 + dx, eyeY - 1, 1, 1, P.hc);
      rect(c, 10 + dx, eyeY - 1, 1, 1, P.hc);
    } else {
      px(c, 6 + dx, eyeY, eye); px(c, 7 + dx, eyeY, eye);
      px(c, 9 + dx, eyeY, eye); px(c, 10 + dx, eyeY, eye);
    }
    // 눈썹
    if (expr !== 3) {
      rect(c, 6 + dx, eyeY - 1, 2, 1, '#1f140f');
      rect(c, 9 + dx, eyeY - 1, 2, 1, '#1f140f');
    }
    // 입
    const mY = headTop + 7;
    if (expr === 1) { rect(c, 7 + dx, mY, 2, 1, '#8a4a44'); px(c, 8 + dx, mY + 1, '#c9706a'); }
    else if (expr === 3) { px(c, 8 + dx, mY, '#8a4a44'); }
    else if (expr === 2) { rect(c, 7 + dx, mY, 2, 1, '#7c3b34'); }
    else { px(c, 7 + dx, mY, '#8a4a44'); px(c, 8 + dx, mY, '#8a4a44'); }
    // 볼터치
    px(c, 5 + dx, mY - 2, P.f.b);
    px(c, 10 + dx, mY - 2, P.f.b);
  }

  function drawHair(c, look, P, g, opts) {
    const style = HAIR[((look.hair_id | 0) % 16 + 16) % 16];
    const hc = P.hc;
    const { headTop, dx } = g;
    const shift = headTop - 3;
    if (style.back) style.back.forEach(r => rect(c, r[0] + dx, r[1] + shift, r[2], r[3], hc));
    style.f.forEach(r => rect(c, r[0] + dx, r[1] + shift, r[2], r[3], hc));
    // 하이라이트
    if (style.f[0]) px(c, style.f[0][0] + 1 + dx, style.f[0][1] + shift, 'rgba(255,255,255,.22)');
  }

  function drawGear(c, look, P, g) {
    const id = ((look.gear_id | 0) % 16 + 16) % 16;
    const { headTop, dx } = g;
    const t = headTop - 3;
    switch (id) {
      case 1: // 고글
        rect(c, 3 + dx, 4 + t, 10, 2, '#22303f');
        rect(c, 3 + dx, 3 + t, 10, 1, '#3a4c5e');
        rect(c, 5 + dx, 4 + t, 2, 1, '#7fd4f0');
        rect(c, 9 + dx, 4 + t, 2, 1, '#7fd4f0');
        px(c, 5 + dx, 4 + t, '#e6ffff');
        break;
      case 2: // 베레모
        rect(c, 2 + dx, 1 + t, 12, 2, '#2f3a24');
        rect(c, 3 + dx, 0 + t, 10, 1, '#3f4c2e');
        rect(c, 3 + dx, 3 + t, 11, 1, '#24301c');
        px(c, 4 + dx, 2 + t, '#e8c766');
        break;
      case 3: // 헤드셋
        rect(c, 3 + dx, 1 + t, 10, 1, '#2a2f36');
        rect(c, 2 + dx, 2 + t, 1, 4, '#2a2f36');
        rect(c, 11 + dx, 3 + t, 2, 3, '#3a4048');
        rect(c, 12 + dx, 4 + t, 1, 1, '#e2604a');
        rect(c, 9 + dx, 7 + t, 3, 1, '#2a2f36');
        break;
      case 4: // 훈장
        rect(c, 6 + dx, g.torsoTop + 2, 3, 1, '#c0392b');
        rect(c, 6 + dx, g.torsoTop + 3, 3, 1, '#2c4a8a');
        px(c, 7 + dx, g.torsoTop + 4, '#e8c766');
        px(c, 8 + dx, g.torsoTop + 4, '#e8c766');
        break;
      case 5: // 야시경
        rect(c, 2 + dx, 0 + t, 12, 4, '#243226');
        rect(c, 3 + dx, 4 + t, 10, 3, '#1b2a1c');
        rect(c, 4 + dx, 4 + t, 3, 2, '#57c98a');
        rect(c, 9 + dx, 4 + t, 3, 2, '#57c98a');
        px(c, 4 + dx, 4 + t, '#d8ffe8');
        break;
      case 6: // 안경
        rect(c, 5 + dx, 6 + t, 3, 1, '#1b1b1b');
        rect(c, 8 + dx, 6 + t, 3, 1, '#1b1b1b');
        rect(c, 5 + dx, 7 + t, 1, 1, '#1b1b1b');
        rect(c, 10 + dx, 7 + t, 1, 1, '#1b1b1b');
        break;
      case 7: // 마스크
        rect(c, 5 + dx, 8 + t, 6, 3, '#e8eef4');
        rect(c, 5 + dx, 8 + t, 6, 1, '#b9c9d6');
        break;
      case 8: // 귀마개
        rect(c, 2 + dx, 4 + t, 2, 3, '#3a4048');
        rect(c, 12 + dx, 4 + t, 2, 3, '#3a4048');
        break;
      case 9: // 선글라스
        rect(c, 4 + dx, 6 + t, 8, 1, '#101418');
        rect(c, 4 + dx, 7 + t, 3, 1, '#101418');
        rect(c, 9 + dx, 7 + t, 3, 1, '#101418');
        break;
      case 10: // 모자
        rect(c, 3 + dx, 2 + t, 10, 2, '#1e3a6b');
        rect(c, 2 + dx, 4 + t, 12, 1, '#12233f');
        break;
      case 11: // 비니
        rect(c, 3 + dx, 1 + t, 10, 4, '#6b2f3a');
        rect(c, 3 + dx, 4 + t, 10, 1, '#8a4050');
        break;
      case 12: // 헤드밴드
        rect(c, 3 + dx, 4 + t, 10, 1, '#c0392b');
        break;
      case 13: // 배지
        px(c, 10 + dx, g.torsoTop + 3, '#7fc4e8');
        px(c, 10 + dx, g.torsoTop + 4, '#e8c766');
        break;
      case 14: // 숄더백
        rect(c, 4 + dx, g.torsoTop + 1, 1, 7, '#4a3a28');
        rect(c, 9 + dx, g.torsoTop + 3, 3, 3, '#5c4a32');
        break;
      case 15: // 손에 든 깃발
        rect(c, 12 + dx, g.torsoTop - 6, 1, 12, '#8a8a8a');
        rect(c, 13 + dx, g.torsoTop - 6, 3, 2, '#3d8fc4');
        px(c, 15 + dx, g.torsoTop - 5, '#e8eef4');
        break;
    }
  }

  function drawRank(c, look, P, g) {
    const r = Math.max(0, Math.min(8, look.rank_index | 0));
    if (r <= 0) return;
    const gold = '#e8c766', dark = '#8a6c22';
    const y0 = g.torsoTop + 2;
    if (r <= 3) {
      for (let i = 0; i < r; i++) {
        rect(c, g.tx - 1, y0 + 3 + i * 2, 2, 1, gold);
        px(c, g.tx - 1, y0 + 3 + i * 2, dark);
      }
    } else if (r <= 6) {
      rect(c, g.tx, g.torsoTop, Math.max(2, Math.floor(g.tw / 3)), 1, gold);
      rect(c, g.tx + g.tw - 1, g.torsoTop, Math.max(2, Math.floor(g.tw / 3)), 1, gold);
      for (let i = 0; i < r - 3; i++) rect(c, g.tx + 1 + i * 2, y0, 1, 2, gold);
    } else {
      rect(c, g.tx, g.torsoTop, Math.max(3, Math.floor(g.tw / 2)), 1, gold);
      rect(c, g.tx + g.tw - 1, g.torsoTop, Math.max(3, Math.floor(g.tw / 2)), 1, gold);
      rect(c, g.tx + 2, y0, 2, 2, gold);
      px(c, g.tx + 2, y0, '#fff2b8');
      rect(c, g.tx + g.tw - 4, y0, 2, 2, gold);
      rect(c, g.tx + 2, y0 + 3, 3, 1, gold);
    }
  }

  /* ── 포즈별 스프라이트 ───────────────────────────── */
  function build(look, pose, frame, W, H) {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    const P = paletteFor(look);
    const f = frame | 0;

    let dy = 0, sit = false, walk = 0, armsUp = false, armsFwd = false, armToMouth = false, blink = false;

    switch (pose) {
      case 'walk': walk = 1 + (f % 3); break;
      case 'idle': dy = (f === 1 || f === 3) ? -1 : 0; blink = f === 2; break;
      case 'parade': walk = 1 + (f % 3); dy = (f === 1 || f === 3) ? -1 : 0; break;
      case 'train':
        armsUp = (f % 2 === 0);
        dy = (f % 2 === 0) ? -1 : 1;
        break;
      case 'work': armsFwd = true; dy = 0; blink = f === 2; break;
      case 'study': sit = true; armsFwd = true; break;
      case 'rest': sit = true; dy = (f % 2) ? 1 : 0; break;
      case 'restSit': sit = true; dy = 0; break;
      case 'eat': sit = true; armToMouth = (f % 2 === 0); break;
      case 'sit': sit = true; break;
      default: dy = 0;
    }

    // 그림자
    c.fillStyle = 'rgba(0,0,0,.28)';
    if (!sit) c.fillRect(3, H - 3, 10, 2);
    else c.fillRect(3, H - 4, 11, 2);

    const g = drawBody(c, look, P, { dx: 0, dy, sit, walk, armsUp, armsFwd, armToMouth });
    drawFace(c, look, P, g, { blink });
    drawHair(c, look, P, g, {});
    drawGear(c, look, P, g);
    drawRank(c, look, P, g);
    return cv;
  }

  function buildSleep(look) {
    const cv = document.createElement('canvas');
    cv.width = 30; cv.height = 16;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    const P = paletteFor(look);
    const u = P.u;
    // 베개
    rect(c, 1, 6, 5, 3, '#e8e2d0');
    rect(c, 1, 9, 5, 1, '#cfc7b0');
    // 담요
    rect(c, 6, 6, 22, 6, u.body);
    rect(c, 6, 6, 22, 1, u.trim);
    rect(c, 6, 11, 22, 1, u.shade);
    rect(c, 24, 7, 3, 4, u.trim);
    // 머리
    rect(c, 2, 3, 6, 6, P.f.s);
    rect(c, 2, 3, 6, 1, P.hc);
    rect(c, 2, 4, 1, 3, P.hc);
    rect(c, 7, 4, 1, 3, P.hc);
    rect(c, 4, 6, 1, 1, '#2a1c14');
    rect(c, 5, 8, 2, 1, '#8a4a44');
    // 모자/장비 간단 표시
    if (((look.gear_id | 0) % 16) === 2) rect(c, 2, 2, 7, 1, '#2f3a24');
    return cv;
  }

  const cache = new Map();
  function keyOf(look, pose, frame) {
    return [look.face_id | 0, look.hair_id | 0, look.body_id | 0, look.uniform_id | 0,
            look.gear_id | 0, look.rank_index | 0, pose, frame].join(':');
  }

  function getSprite(look, pose, frame) {
    const k = keyOf(look, pose, frame);
    let sp = cache.get(k);
    if (sp) return sp;
    if (pose === 'sleep') sp = { cv: buildSleep(look), w: 30, h: 16, ax: 15, ay: 16 };
    else sp = { cv: build(look, pose, frame, 16, 28), w: 16, h: 28, ax: 8, ay: 27 };
    cache.set(k, sp);
    if (cache.size > 900) { const first = cache.keys().next().value; cache.delete(first); }
    return sp;
  }

  function drawSprite(ctx, look, pose, frame, x, y, scale) {
    const sp = getSprite(look, pose || 'idle', frame | 0);
    const s = scale || 1;
    ctx.imageSmoothingEnabled = false;
    if (pose === 'sleep') ctx.drawImage(sp.cv, Math.round(x - sp.ax * s), Math.round(y - sp.ay * s), sp.w * s, sp.h * s);
    else ctx.drawImage(sp.cv, Math.round(x - sp.ax * s), Math.round(y - sp.ay * s), sp.w * s, sp.h * s);
    return sp;
  }

  /* ── 큰 미리보기 / 초상화 ───────────────────────────── */
  function renderPreview(canvas, look, t) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const frame = Math.floor((t || 0) / 380) % 4;
    const pose = (Math.floor((t || 0) / 2600) % 4 === 3) ? 'walk' : 'idle';
    const sp = getSprite(look, pose, frame);
    const s = Math.min(canvas.width / sp.w, canvas.height / sp.h) * 0.94;
    const x = (canvas.width - sp.w * s) / 2;
    const y = (canvas.height - sp.h * s) / 2;
    ctx.drawImage(sp.cv, x, y, sp.w * s, sp.h * s);
  }

  function renderPortrait(canvas, look, pose) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sp = getSprite(look, pose || 'idle', 0);
    const s = Math.min(canvas.width / sp.w, canvas.height / sp.h);
    ctx.drawImage(sp.cv, (canvas.width - sp.w * s) / 2, (canvas.height - sp.h * s) / 2, sp.w * s, sp.h * s);
  }

  window.AFSprite = {
    get: getSprite,
    draw: drawSprite,
    preview: renderPreview,
    portrait: renderPortrait,
    UNIFORMS, HAIR_COLORS, BODIES,
    palette: paletteFor,
  };
})();
