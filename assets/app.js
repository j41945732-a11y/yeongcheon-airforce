/* AF · app — 로그인/입대, 부대 캔버스, 패널, 활동, 상점, 임무 */
(function () {
  'use strict';
  const C = window.AFCONF;
  const $ = (id) => document.getElementById(id);
  const sprite = window.AFSprite;

  const S = {
    view: 'auth',
    token: localStorage.getItem('af_token') || null,
    state: null,
    zone: 'barracks',
    serverOffset: 0,
    lastPoll: 0,
    pollTimer: null,
    busy: false,
    busyMsg: '',
    dress: { face: 0, hair: 0, body: 0, uniform: 0, gear: 0 },
    walkUntil: 0,
    walkFromX: -14,
    lastDraw: 0,
    lastTags: 0,
    sheet: null,
    cmdToken: localStorage.getItem('af_cmd_token') || null,
    cmd: null,
    cmdTab: 'students',
    lastAuthScene: 0,
  };
  window.AFS = S;

  /* ── 유틸 ─────────────────────────────────────────── */
  const fmt = (n) => (n === null || n === undefined) ? '0' : Number(n).toLocaleString('ko-KR');
  const esc = (s) => String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad2 = (n) => String(n).padStart(2, '0');

  function kstNow() { return new Date(Date.now() + S.serverOffset); }
  function kstParts() {
    const d = kstNow();
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
    const parts = f.formatToParts(d);
    const hh = Number((parts.find(p => p.type === 'hour') || {}).value || 0);
    const mm = Number((parts.find(p => p.type === 'minute') || {}).value || 0);
    return { hh, mm, hour: hh + mm / 60 };
  }
  function phaseOf(hour) {
    if (hour >= 5 && hour < 8) return 'dawn';
    if (hour >= 8 && hour < 18) return 'day';
    if (hour >= 18 && hour < 20) return 'dusk';
    return 'night';
  }
  function timeAgo(iso) {
    let t;
    if (!iso) return '';
    if (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(iso) && !/[zZ+]/.test(iso)) {
      t = Date.parse(iso + '+09:00');
    } else t = Date.parse(iso);
    if (isNaN(t)) return '';
    const diff = (Date.now() + S.serverOffset - t) / 1000;
    if (diff < 0) {
      const f = -diff;
      if (f < 60) return '곧';
      if (f < 3600) return Math.ceil(f / 60) + '분 후';
      if (f < 86400) return Math.ceil(f / 3600) + '시간 후';
      return Math.ceil(f / 86400) + '일 후';
    }
    if (diff < 45) return '방금';
    if (diff < 3600) return Math.max(1, Math.floor(diff / 60)) + '분 전';
    if (diff < 86400) return Math.floor(diff / 3600) + '시간 전';
    return Math.floor(diff / 86400) + '일 전';
  }
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function toast(msg, kind, ms) {
    const box = $('toasts');
    const t = el('div', 'toast' + (kind ? ' ' + kind : ''), msg);
    box.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, (ms || 2600) - 300);
    setTimeout(() => t.remove(), ms || 2600);
  }
  function toastErr(e) {
    const msg = (e && e.data && e.data.retry_after)
      ? `아직 ${e.data.retry_after}초 남았습니다.`
      : (window.afFriendly ? window.afFriendly(e && e.code, e && e.message) : (e && e.message) || '오류가 발생했습니다.');
    toast(msg, 'red', 3000);
  }

  window.AFUI = { openModal, closeModal, el, toast, toastErr, fmt, esc, timeAgo, refreshSheet: () => renderSheet(), kstNow };

  /* ── 모달 ─────────────────────────────────────────── */
  let overlayEl, modalEl, escBound = false;
  function openModal(cfg) {
    if (!cfg.keepSheet) S.sheet = null;
    overlayEl = $('overlay'); modalEl = $('modal');
    modalEl.className = 'modal' + (cfg.size ? ' ' + cfg.size : '');
    modalEl.innerHTML =
      `<div class="m-head"><div><h2>${esc(cfg.title || '')}</h2>${cfg.sub ? `<div class="m-sub">${esc(cfg.sub)}</div>` : ''}</div>` +
      `<button class="m-close" aria-label="닫기">✕</button></div>` +
      `<div class="m-body"></div>` +
      (cfg.foot ? `<div class="m-foot">${cfg.foot}</div>` : '');
    const body = modalEl.querySelector('.m-body');
    if (typeof cfg.body === 'string') body.innerHTML = cfg.body;
    else if (cfg.body) body.appendChild(cfg.body);
    modalEl.querySelector('.m-close').onclick = () => { if (cfg.onClose) cfg.onClose(); closeModal(); };
    overlayEl.hidden = false;
    if (!escBound) {
      escBound = true;
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlayEl.hidden) closeModal(); });
      overlayEl.addEventListener('mousedown', (e) => { if (e.target === overlayEl) closeModal(); });
    }
    return { modal: modalEl, body };
  }
  function closeModal() {
    if (overlayEl) overlayEl.hidden = true;
    if (modalEl) modalEl.innerHTML = '';
    S.sheet = null;
  }

  function renderSheet() {
    if (!S.sheet) return;
    const cfg = S.sheet;
    const saved = (modalEl && !$('overlay').hidden) ? (modalEl.querySelector('.m-body') || {}).scrollTop : 0;
    const sub = typeof cfg.sub === 'function' ? cfg.sub() : cfg.sub;
    const keep = !!S.sheet;
    const { body } = openModal({ title: cfg.title, sub, size: cfg.size, foot: cfg.foot, keepSheet: keep });
    cfg.render(body);
    body.scrollTop = saved || 0;
  }
  function openSheet(cfg) { S.sheet = cfg; renderSheet(); }

  /* ══════════════════════ AUTH ══════════════════════ */
  const PREVIEW_CANVAS = () => $('preview');

  function dressLook() {
    return { face_id: S.dress.face, hair_id: S.dress.hair, body_id: S.dress.body, uniform_id: S.dress.uniform, gear_id: S.dress.gear, rank_index: 0 };
  }

  function buildDressOptions(host) {
    host.innerHTML = '';
    const rows = [
      { key: 'face', label: '얼굴', names: C.FACE_NAMES, max: 16 },
      { key: 'hair', label: '헤어', names: C.HAIR_NAMES, max: 16 },
      { key: 'body', label: '체형', names: C.BODY_NAMES, max: 8 },
      { key: 'uniform', label: '군복', names: C.UNIFORMS, max: 16 },
      { key: 'gear', label: '장비', names: C.GADGET_NAMES, max: 16 },
    ];
    rows.forEach((r) => {
      const row = el('div', 'opt-row');
      row.innerHTML = `<button type="button" class="opt-arrow" data-dir="-1" aria-label="${r.label} 이전">◀</button>
        <span class="opt-k">${r.label}</span>
        <span class="opt-name">${esc(r.names[S.dress[r.key]] || '')}</span>
        <button type="button" class="opt-arrow" data-dir="1" aria-label="${r.label} 다음">▶</button>`;
      row.querySelectorAll('.opt-arrow').forEach((b) => {
        b.onclick = () => {
          const d = Number(b.dataset.dir);
          S.dress[r.key] = (S.dress[r.key] + d + r.max) % r.max;
          row.querySelector('.opt-name').textContent = r.names[S.dress[r.key]] || '';
          const pv = host.parentElement.querySelector('canvas');
          if (pv) sprite.preview(pv, dressLook(), performance.now());
        };
      });
      host.appendChild(row);
    });
  }

  function initAuth() {
    buildDressOptions($('dress-options'));
    document.querySelectorAll('#auth-tabs .tab').forEach((t) => {
      t.onclick = () => {
        document.querySelectorAll('#auth-tabs .tab').forEach(x => x.classList.toggle('active', x === t));
        $('form-join').hidden = t.dataset.tab !== 'join';
        $('form-login').hidden = t.dataset.tab !== 'login';
      };
    });
    $('form-join').onsubmit = (e) => { e.preventDefault(); doRegister(); };
    $('form-login').onsubmit = (e) => { e.preventDefault(); doLogin(); };
    $('open-commander').onclick = () => window.AFAdmin.openLogin();
    loadPublicStats();
  }

  async function loadPublicStats() {
    try {
      const st = await AF.game('state', undefined, null);
      S.serverOffset = (Date.parse(st.server_now) || Date.now()) - Date.now();
      $('auth-stats').innerHTML =
        `<div><b>${fmt(st.unit.students)}</b><span>부대원</span></div>` +
        `<div><b>${fmt(st.unit.online)}</b><span>접속 중</span></div>` +
        `<div><b>${fmt(st.unit.avg_level)}</b><span>평균 레벨</span></div>`;
    } catch (e) { /* 조용히 */ }
  }

  function setAuthNote(id, msg, isErr) {
    const e = $(id);
    e.textContent = msg;
    e.className = 'form-note' + (isErr ? ' err' : '');
  }

  async function doRegister() {
    const username = $('join-username').value.trim();
    const password = $('join-password').value;
    const nickname = $('join-nickname').value.trim();
    if (!username || !password || !nickname) { setAuthNote('join-note', '모든 칸을 채워 주세요.', true); return; }
    const btn = $('btn-join');
    btn.disabled = true; btn.textContent = '입대 처리 중…';
    try {
      const r = await AF.game('register', {
        username, password, nickname, display_name: nickname,
        face_id: S.dress.face, hair_id: S.dress.hair, body_id: S.dress.body,
        uniform_id: S.dress.uniform, gear_id: S.dress.gear,
      });
      AF.token = r.token; S.token = r.token;
      localStorage.setItem('af_token', r.token);
      applyState(r.state);
      enterGame();
      toast(`${nickname} 훈련병 입대 완료!`, 'gold', 3200);
    } catch (e) {
      setAuthNote('join-note', window.afFriendly(e.code, e.message), true);
    } finally {
      btn.disabled = false; btn.textContent = '이대로 입대하기';
    }
  }

  async function doLogin() {
    const username = $('login-username').value.trim();
    const password = $('login-password').value;
    if (!username || !password) { setAuthNote('login-note', '아이디와 비밀번호를 입력해 주세요.', true); return; }
    try {
      const r = await AF.game('login', { username, password });
      AF.token = r.token; S.token = r.token;
      localStorage.setItem('af_token', r.token);
      applyState(r.state);
      enterGame();
      if (r.catchup && r.catchup.xp) toast(`미접속 자동 성장 정산 +${fmt(r.catchup.xp)} XP`, 'gold', 3000);
    } catch (e) {
      setAuthNote('login-note', window.afFriendly(e.code, e.message), true);
    }
  }

  function applyState(st) {
    S.state = st;
    S.serverOffset = (Date.parse(st.server_now) || Date.now()) - Date.now();
    if (st.me && st.me.character) S.zone = st.me.character.current_zone || 'barracks';
  }

  function logout() {
    AF.game('logout', {}).catch(() => {});
    AF.token = null; S.token = null; S.state = null;
    localStorage.removeItem('af_token');
    S.view = 'auth';
    $('game').hidden = true;
    $('commander').hidden = true;
    $('auth').hidden = false;
    closeModal();
    loadPublicStats();
    toast('부대에서 나왔습니다. 또 복귀하세요!');
  }

  /* ══════════════════════ GAME ENTRY ══════════════════════ */
  function enterGame() {
    S.view = 'game';
    $('auth').hidden = true;
    $('commander').hidden = true;
    $('game').hidden = false;
    renderStaticBars();
    refreshUi();
    if (S.pollTimer) clearInterval(S.pollTimer);
    S.pollTimer = setInterval(() => {
      if (S.view !== 'game' || document.hidden || S.busy) return;
      refresh(false);
    }, 15000);
    const me = S.state.me;
    const os = me && me.character && me.character.offline_summary;
    if (os && (os.ticks || os.xp || os.minutes)) setTimeout(() => showOffline(os), 450);
  }

  function renderStaticBars() {
    $('map-row').innerHTML = C.ZONES.slice(0, 7).map(z =>
      `<button data-zone="${z.id}"><i>${z.icon}</i>${z.name}</button>`).join('') +
      `<button data-zone="commander_office"><i>★</i>지휘관실</button>`;
    $('map-row').querySelectorAll('button').forEach(b => { b.onclick = () => doMove(b.dataset.zone); });
    document.querySelectorAll('#bottom-nav button').forEach(b => {
      b.onclick = () => openMainSheet(b.dataset.sheet);
    });
    $('btn-map').onclick = openMapSheet;
    $('chip-map').onclick = openMapSheet;
    $('chip-room').onclick = () => doMove('personal');
    $('btn-logout').onclick = () => {
      openModal({
        title: '부대에서 나가기', size: 'narrow',
        body: '<p class="muted" style="font-size:12.5px;line-height:1.6">로그아웃해도 군 생활은 계속됩니다. 다시 들어오면 복귀 보고서로 밀린 성장을 확인할 수 있어요.</p>',
        foot: '<button class="btn ghost" id="lg-cancel">취소</button><button class="btn red" id="lg-out">로그아웃</button>',
      });
      $('lg-cancel').onclick = closeModal;
      $('lg-out').onclick = () => { closeModal(); logout(); };
    };
  }

  /* ── 상태 반영 ─────────────────────────────────────── */
  function refreshUi() {
    if (!S.state || !S.state.me) return;
    const me = S.state.me, ch = me.character, rank = me.rank;
    const stat = (k, v, cap) => `<div class="stat-row"><span>${k}</span><span class="bar"><i style="width:${Math.min(100, (v / cap) * 100)}%"></i></span><b>${v}</b></div>`;
    const cap = (S.state.ranks && S.state.ranks[rank.index] ? S.state.ranks[rank.index].stat_cap : 30);
    $('side-me').innerHTML =
      `<div class="rank-head"><div class="rank-badge">${esc(rank.name)}</div>
        <div><div class="rh-name">${esc(ch.nickname)} <span class="tiny">Lv.${ch.level}</span></div>
        <div class="rh-sub">${esc(rank.name)} · ${fmt(me.score)}점 · ${fmt(ch.credits)}원</div></div></div>
      <div class="xp-line"><span>진급 게이지</span><span>${me.next_rank ? Math.round((me.rank_progress || 0) * 100) + '%' : '최고 계급'}</span></div>
      <div class="bar gold"><i style="width:${Math.round((me.rank_progress || 0) * 100)}%"></i></div>
      ${stat('체력', ch.stamina, cap)}${stat('정신력', ch.mental, cap)}${stat('숙련', ch.drill, cap)}${stat('지식', ch.knowledge, cap)}${stat('리더십', ch.leadership, cap)}`;
    const slot = S.state.kst.slot;
    $('side-schedule').innerHTML =
      `<h3>오늘의 일과 <span class="tiny">${esc(S.state.kst.date_label)}</span></h3>` +
      `<div class="kv"><span>현재</span><b>${esc(slot.label)}</b></div>` +
      `<div class="kv"><span>자리</span><b>${esc(zoneName(slot.zone))}</b></div>` +
      `<div class="kv"><span>날씨</span><b>${esc(S.state.weather.icon + ' ' + S.state.weather.label + ' ' + S.state.weather.temp_c + '°')}</b></div>` +
      `<div class="kv"><span>오늘 활동</span><b>${me.daily_actions} / ${me.daily_action_cap}회</b></div>`;
    const rankRows = (S.state.ranking || []).slice(0, 5).map(r => `<div class="kv"><span>${r.position}. ${esc(r.nickname)}${r.is_me ? ' (나)' : ''}</span><b>${fmt(r.score)}</b></div>`).join('');
    $('side-rank').innerHTML = `<h3>부대 랭킹 <span class="tiny">TOP 5</span></h3>${rankRows || '<div class="tiny">아직 순위가 없습니다.</div>'}`;
    const news = [];
    (S.state.announcements || []).slice(0, 2).forEach(a => news.push(`<div class="news-item"><i>📢</i><span>${esc(a.title)}</span></div>`));
    (S.state.logs || []).slice(0, 3).forEach(l => news.push(`<div class="news-item"><i>·</i><span>${esc(l.message)}</span></div>`));
    $('side-news').innerHTML = `<h3>부대 소식 <span class="tiny">${S.state.unit.online}/${S.state.unit.students} 접속</span></h3><div class="news-list">${news.join('') || '<div class="tiny">아직 소식이 없습니다.</div>'}</div>`;
    document.querySelectorAll('#map-row button').forEach(b => b.classList.toggle('on', b.dataset.zone === S.zone));
    renderMobileQuick();
    updateHud();
  }

  function renderMobileQuick() {
    const host = $('mobile-quick');
    if (!host) return;
    const me = S.state.me, ch = me.character, rank = me.rank;
    const cd = cooldownLeft();
    host.innerHTML = `
      <div class="mq-top">
        <div class="mq-card"><div class="t"><span>${esc(rank.name)} · Lv.${ch.level}</span><span>진급 ${me.next_rank ? Math.round((me.rank_progress || 0) * 100) + '%' : 'MAX'}</span></div>
          <b>${esc(ch.nickname)}</b><div class="bar gold" style="margin-top:3px"><i style="width:${Math.round((me.rank_progress || 0) * 100)}%"></i></div></div>
        <div class="mq-card"><div class="t"><span>자금</span><span>오늘 ${me.daily_actions}/${me.daily_action_cap}</span></div>
          <b>${fmt(ch.credits)}원</b><div class="bar" style="margin-top:3px"><i style="width:${Math.min(100, (me.daily_actions / me.daily_action_cap) * 100)}%"></i></div></div>
      </div>
      <div class="mq-acts">${C.ACTIONS.map(a => `<button data-act="${a.type}" ${cd > 0 ? 'disabled' : ''}><b>${a.icon}</b>${a.name}</button>`).join('')}</div>`;
    host.querySelectorAll('[data-act]').forEach(b => { b.onclick = () => doAction(b.dataset.act); });
  }

  function zoneName(id) { const z = C.ZONES.find(x => x.id === id); return z ? z.name : id; }
  function zoneOf(id) { return C.ZONES.find(x => x.id === id) || C.ZONES[0]; }

  function updateHud() {
    if (!S.state) return;
    const { hh, mm, hour } = kstParts();
    const phase = phaseOf(hour);
    $('hud-time').textContent = `${pad2(hh)}:${pad2(mm)}`;
    $('hud-weather').textContent = `${S.state.weather.icon} ${S.state.weather.label} ${S.state.weather.temp_c}°`;
    $('hud-phase').textContent = `${C.PHASE_LABEL[phase]} · ${S.state.weather.label}`;
    $('hud-slot').textContent = S.state.kst.slot.label;
    const z = zoneOf(S.zone);
    $('zone-name').textContent = z.name;
    $('zone-desc').textContent = z.desc;
    const me = S.state.me;
    if (me) {
      $('me-chip').innerHTML = `<b>${esc(me.character.nickname)}</b><br>${esc(me.rank.name)} · Lv.${me.character.level} · ${fmt(me.character.credits)}원`;
    } else $('me-chip').textContent = '';
    document.querySelectorAll('#map-row button').forEach(b => b.classList.toggle('on', b.dataset.zone === S.zone));
  }

  /* ── 상태 새로고침 ─────────────────────────────────── */
  async function refresh(full) {
    if (!S.token) return;
    try {
      const st = await AF.game('state');
      applyState(st);
      refreshUi();
      if (S.sheet) renderSheet();
    } catch (e) {
      if (e.code === 'invalid_token' || e.status === 401) {
        toast('접속이 만료되었습니다. 다시 로그인해 주세요.', 'red');
        logout();
      }
    }
  }

  /* ── 액션 ─────────────────────────────────────────── */
  function cooldownLeft() {
    const me = S.state && S.state.me;
    if (!me || !me.manual_ready_at) return 0;
    const t = Date.parse(me.manual_ready_at);
    if (isNaN(t)) return 0;
    return Math.max(0, Math.ceil((t - (Date.now() + S.serverOffset)) / 1000));
  }

  async function doAction(type) {
    if (S.busy || !S.state) return;
    const cd = cooldownLeft();
    if (cd > 0) { toast(`아직 ${cd}초 남았습니다.`, 'red'); return; }
    S.busy = true;
    try {
      const r = await AF.game('action', { type });
      const rw = r.rewards || {};
      const bits = [`+${fmt(rw.xp)} XP`, `+${fmt(rw.credits)}원`];
      Object.keys(rw.stats || {}).forEach(k => { if (rw.stats[k]) bits.push(statName(k) + ' +' + rw.stats[k]); });
      toast(bits.join(' · '), 'gold', 2600);
      if (r.zone && r.zone !== S.zone) { S.zone = r.zone; }
      S.walkUntil = performance.now() + 800; S.walkFromX = -14;
      if (r.promotion && r.promotion.promoted) showPromotion(r.promotion);
      await refresh();
    } catch (e) { toastErr(e); }
    finally { S.busy = false; }
  }

  async function doMove(zone) {
    if (S.busy || !S.state || zone === S.zone) return;
    S.busy = true;
    try {
      await AF.game('move', { zone });
      S.zone = zone;
      S.walkUntil = performance.now() + 850; S.walkFromX = -14;
      closeModal();
      updateHud();
      await refresh();
    } catch (e) { toastErr(e); }
    finally { S.busy = false; }
  }

  async function doBuy(itemId, btn) {
    if (S.busy) return;
    S.busy = true;
    if (btn) { btn.disabled = true; btn.textContent = '구매 중…'; }
    try {
      const r = await AF.game('buy-item', { item_id: itemId });
      toast(`구매 완료! ${r.item ? r.item.name : ''}`, 'gold');
      await refresh();
    } catch (e) { toastErr(e); }
    finally { S.busy = false; }
  }

  async function doEquip(slot, itemId) {
    if (S.busy) return;
    S.busy = true;
    try {
      await AF.game('equip-room', { slot, item_id: itemId });
      toast(`${C.SLOT_LABEL[slot]} 배치를 바꿨습니다.`, 'gold');
      await refresh();
    } catch (e) { toastErr(e); }
    finally { S.busy = false; }
  }

  async function doClaim(eventId, btn) {
    if (S.busy) return;
    S.busy = true;
    if (btn) { btn.disabled = true; }
    try {
      const r = await AF.game('claim-event', { event_id: eventId });
      toast(`임무 완료! +${fmt(r.rewards.xp)} XP · +${fmt(r.rewards.credits)}원`, 'gold', 3000);
      if (r.promotion && r.promotion.promoted) showPromotion(r.promotion);
      await refresh();
    } catch (e) { toastErr(e); }
    finally { S.busy = false; }
  }

  function statName(k) {
    return { stamina: '체력', mental: '정신력', drill: '훈련 숙련도', knowledge: '군사지식', leadership: '리더십' }[k] || k;
  }

  async function clearOffline() {
    try { await AF.game('clear-offline-summary', {}); } catch (e) { }
    if (S.state && S.state.me && S.state.me.character) S.state.me.character.offline_summary = null;
  }

  function showOffline(os) {
    const stats = Object.keys(os.stats || {}).filter(k => os.stats[k]).map(k => `${statName(k)} +${os.stats[k]}`).join(' · ') || '변화 없음';
    const acts = (os.activities || []).map(a => `<div class="kv"><span>${esc(a.label || zoneName(a.zone))}</span><b>${a.ticks}틱</b></div>`).join('');
    const promos = (os.promotions || []).map(p => `<div class="kv"><span>🎖 진급</span><b>${esc(p.rank)} (+${fmt(p.bonus_credits)}원)</b></div>`).join('');
    openModal({
      title: '복귀 보고서', size: 'narrow',
      body: `<div class="report-head"><div class="rh-badge">RETURN REPORT</div>
        <h2>${esc(os.rank_name || (S.state.me ? S.state.me.rank.name : ''))} 복귀</h2>
        <div class="tiny">${esc(timeAgo(os.since))} ~ 지금 · ${fmt(os.minutes)}분 자리 비움</div></div>
        <div class="report-grid">
          <div><b>${fmt(os.ticks)}</b><span>자동 훈련 틱</span></div>
          <div><b>+${fmt(os.xp)}</b><span>획득 XP</span></div>
          <div><b>+${fmt(os.credits)}</b><span>획득 월급(원)</span></div>
        </div>
        <div class="report-sec"><h4>능력치 변화</h4><div class="tiny">${esc(stats)}</div></div>
        ${acts ? `<div class="report-sec"><h4>미접속 동안의 생활</h4>${acts}</div>` : ''}
        ${promos ? `<div class="report-sec"><h4>진급</h4>${promos}</div>` : ''}
        <p class="tiny" style="margin-top:10px">부대는 당신 없이도 계속 훈련했습니다. 이제 다시 합류하세요.</p>`,
      foot: '<button class="btn primary" id="off-ok">확인했습니다</button>',
    });
    $('off-ok').onclick = async () => { closeModal(); await clearOffline(); refresh(); };
  }

  function showPromotion(prom) {
    const last = (prom.promotions || [])[prom.promotions.length - 1];
    if (!last) return;
    openModal({
      title: '진급', size: 'narrow',
      body: `<div class="report-head" style="position:relative;overflow:hidden">
        <div class="rh-badge">PROMOTION</div>
        <h2>${esc(last.rank)} 진급!</h2>
        <div class="tiny">계급장이 바뀌었습니다 · 보너스 ${fmt(last.bonus_credits)}원</div>
        <div class="promo-toast"><div class="pt-rank">${esc(last.rank)}</div></div>
        <p class="tiny" style="margin-top:6px">${esc((last.unlocks || []).join(' · '))}</p></div>`,
      foot: '<button class="btn gold" id="promo-ok">계속</button>',
    });
    $('promo-ok').onclick = closeModal;
    const head = $('modal').querySelector('.report-head');
    for (let i = 0; i < 18; i++) {
      const c = el('div', 'confetti');
      c.style.left = Math.random() * 100 + '%';
      c.style.top = '-6px';
      c.style.background = ['#e8c766', '#7fc4e8', '#57c98a', '#e2604a'][i % 4];
      c.style.animationDuration = (1 + Math.random() * 1.2) + 's';
      head.appendChild(c);
      setTimeout(() => c.remove(), 2400);
    }
  }

  /* ══════════════════════ SHEETS ══════════════════════ */
  function openMainSheet(key) {
    if (key === 'stats') openStatsSheet();
    else if (key === 'act') openActSheet();
    else if (key === 'unit') openUnitSheet('roster');
    else if (key === 'shop') openShopSheet('shop');
    else if (key === 'mission') openMissionSheet();
  }

  function openStatsSheet() {
    openSheet({
      title: '내 정보', sub: '능력치 · 계급장 · 진급 게이지', size: 'wide',
      render(body) {
        const me = S.state.me, ch = me.character, rank = me.rank, next = me.next_rank;
        const cap = me.rank.stat_cap || 30;
        body.innerHTML = `
          <div class="two-col">
            <div>
              <div class="rank-head"><div class="rank-badge">${esc(rank.name)}</div>
                <div><div class="rh-name">${esc(ch.nickname)}</div><div class="rh-sub">${esc(rank.name)} · Lv.${ch.level} · ${esc(S.state.unit.name)}</div></div></div>
              <div class="xp-line"><span>진급 게이지 (${fmt(me.score)}점)</span><span>${next ? `${fmt(me.score)} / ${fmt(next.required_score)}` : '원사'}</span></div>
              <div class="bar gold" style="height:12px"><i style="width:${Math.round((me.rank_progress || 0) * 100)}%"></i></div>
              <p class="tiny" style="margin-top:6px">진급 점수 = XP + 3 × (능력치 합 − 50) · 부대 ${me.rank_position}위</p>
              <div class="hr"></div>
              <div class="grid2">
                <div class="card"><h4>자금</h4><p style="font-size:16px;color:#e8c766">${fmt(ch.credits)}원</p><p class="tiny">틱당 월급 ${fmt(rank.salary_per_tick)}원</p></div>
                <div class="card"><h4>오늘 활동</h4><p style="font-size:16px">${me.daily_actions} / ${me.daily_action_cap}회</p><p class="tiny">수동 활동 3분 쿨타임</p></div>
              </div>
            </div>
            <div>
              ${[['stamina', '체력', '💪'], ['mental', '정신력', '🧠'], ['drill', '훈련 숙련도', '🎯'], ['knowledge', '군사지식', '📖'], ['leadership', '리더십', '⭐']]
                .map(([k, n, i]) => `<div class="stat-row" style="grid-template-columns:84px 1fr 34px;font-size:11.5px">${i} ${n}<span class="bar"><i style="width:${Math.min(100, (ch[k] / cap) * 100)}%"></i></span><b>${ch[k]}</b></div>`).join('')}
              <div class="hr"></div>
              <div class="kv"><span>능력치 합</span><b>${me.stat_sum} / ${cap * 5}</b></div>
              <div class="kv"><span>계급 상한</span><b>${cap}</b></div>
              <div class="kv"><span>총 활동</span><b>${fmt(ch.total_actions)}회</b></div>
              <div class="kv"><span>소지품</span><b>${(ch.owned_items || []).length}개</b></div>
              ${next ? `<div class="hr"></div><div class="tiny">다음 계급 <b style="color:#e8c766">${esc(next.name)}</b><br>해금: ${esc((next.unlocks || []).join(' · '))}</div>` : ''}
            </div>
          </div>
          <div class="hr"></div>
          <div class="grid2">
            <div class="card"><h4>현재 배치</h4>
              <p class="tiny">${Object.keys(C.SLOT_LABEL).map(s => `${C.SLOT_LABEL[s]}: <b style="color:#dbe7f3">${esc(itemName(ch.room_layout[s], s))}</b>`).join('<br>')}</p></div>
            <div class="card"><h4>외형</h4>
              <p class="tiny">얼굴 ${esc(C.FACE_NAMES[ch.face_id] || ch.face_id)} · 헤어 ${esc(C.HAIR_NAMES[ch.hair_id] || ch.hair_id)}<br>
              체형 ${esc(C.BODY_NAMES[ch.body_id] || ch.body_id)} · 군복 ${esc(C.UNIFORMS[ch.uniform_id] || ch.uniform_id)}<br>
              장비 ${esc(C.GADGET_NAMES[ch.gear_id] || ch.gear_id)} · 계급장 ${esc(rank.name)}</p>
              <button class="btn small" id="st-appearance" style="margin-top:6px">외형 변경</button></div>
          </div>`;
        $('st-appearance').onclick = openAppearanceModal;
      },
    });
  }

  function itemName(id, slot) {
    if (!id || id === 'none') return '없음';
    const it = (S.state.shop || []).find(s => s.id === id);
    if (it) return it.name;
    return id;
  }

  function openActSheet() {
    openSheet({
      title: '활동', sub: '수동 활동으로 성장을 앞당기세요 (3분 쿨타임)', size: 'wide',
      render(body) {
        const cd = cooldownLeft();
        const me = S.state.me;
        body.innerHTML = `
          <div class="grid2">
            ${C.ACTIONS.map(a => `<div class="card"><h4>${a.icon} ${a.name}</h4><p>${a.desc}</p>
              <button class="btn small primary" data-act="${a.type}" style="margin-top:6px;width:100%">${a.name} 하러 가기</button></div>`).join('')}
          </div>
          <div class="hr"></div>
          <div class="kv"><span>오늘 남은 활동</span><b>${Math.max(0, me.daily_action_cap - me.daily_actions)} / ${me.daily_action_cap}회</b></div>
          <div class="kv"><span>쿨타임</span><b id="act-cd">${cd > 0 ? cd + '초' : '준비 완료'}</b></div>
          <div class="hr"></div>
          <h4 style="font-size:12.5px;color:#e8c766;margin-bottom:6px">지금 이동</h4>
          <div class="zone-grid">${zoneButtonsHtml()}</div>`;
        body.querySelectorAll('[data-act]').forEach(b => { b.onclick = () => doAction(b.dataset.act); });
        wireZoneButtons(body);
        if (S._cdTimer) clearInterval(S._cdTimer);
        S._cdTimer = setInterval(() => {
          const e = $('act-cd');
          if (!e) { clearInterval(S._cdTimer); return; }
          const c = cooldownLeft();
          e.textContent = c > 0 ? c + '초' : '준비 완료';
        }, 500);
      },
    });
  }

  function zoneButtonsHtml() {
    const counts = {};
    (S.state.roster || []).forEach(r => { counts[r.zone] = (counts[r.zone] || 0) + 1; });
    return C.ZONES.map(z => `<button data-zone="${z.id}" class="${z.id === S.zone ? 'on' : ''}"><i>${z.icon}</i><span>${z.name}</span><span class="cnt">${counts[z.id] || ''}</span></button>`).join('');
  }
  function wireZoneButtons(root) {
    root.querySelectorAll('[data-zone]').forEach(b => { b.onclick = () => doMove(b.dataset.zone); });
  }

  function openMapSheet() {
    openSheet({
      title: '부대 지도', sub: '구역을 골라 바로 이동합니다', size: 'narrow',
      render(body) {
        body.innerHTML = `<div class="zone-grid">${zoneButtonsHtml()}</div>
          <p class="tiny" style="margin-top:8px">이동한 곳에서 30분간 머뭅니다. 수동 활동은 자동으로 그 장소로 이동합니다.</p>`;
        wireZoneButtons(body);
      },
    });
  }

  function rosterRow(r) {
    return `<button class="row" data-pid="${r.player_id}">
      <canvas class="mini-sprite" width="26" height="46" data-sprite="${r.player_id}"></canvas>
      <div class="r-main">
        <div class="r-name"><span class="dot ${r.online ? '' : 'off'}"></span>${esc(r.nickname)} ${r.is_me ? '<span class="tiny">(나)</span>' : ''}</div>
        <div class="r-sub">${esc(r.rank_name)} · Lv.${r.level} · ${esc(r.zone_label)} · ${esc(C.POSES[r.action] || '')}</div>
      </div>
      <div class="r-right"><b>${fmt(r.score)}</b><span class="tiny">점 · ${fmt(r.credits)}원</span></div>
    </button>`;
  }

  function openUnitSheet(tab) {
    openSheet({
      title: '부대 & 친구', sub: `${S.state.unit.students}명 · 접속 ${S.state.unit.online}명`, size: 'wide',
      render(body) {
        body.innerHTML = `
          <div class="chips" id="unit-tabs" style="margin-bottom:8px">
            <button data-t="${'roster'}" class="${tab === 'roster' ? 'on' : ''}">명부</button>
            <button data-t="ranking" class="${tab === 'ranking' ? 'on' : ''}">랭킹</button>
            <button data-t="logs" class="${tab === 'logs' ? 'on' : ''}">최근 활동</button>
          </div>
          <div id="unit-list"></div>`;
        body.querySelectorAll('#unit-tabs button').forEach(b => {
          b.onclick = () => { tab = b.dataset.t; openUnitSheet(tab); };
        });
        const host = body.querySelector('#unit-list');
        if (tab === 'roster') {
          const list = (S.state.roster || []).slice().sort((a, b) => (b.is_me ? 1 : 0) - (a.is_me ? 1 : 0) || b.score - a.score);
          host.innerHTML = `<div class="list">${list.map(rosterRow).join('') || '<p class="tiny">아직 부대원이 없습니다.</p>'}</div>`;
          host.querySelectorAll('[data-pid]').forEach(b => { b.onclick = () => openFriend(b.dataset.pid); });
          host.querySelectorAll('canvas[data-sprite]').forEach(cv => {
            const r = S.state.roster.find(x => x.player_id === cv.dataset.sprite);
            if (r) sprite.portrait(cv, r, r.action === 'sleep' ? 'sleep' : 'idle');
          });
        } else if (tab === 'ranking') {
          host.innerHTML = `<div class="list">${(S.state.ranking || []).map(r => `
            <div class="row ${r.is_me ? 'me' : ''}"><div class="rank-badge" style="width:30px;height:30px;font-size:10px">${r.position}</div>
            <div class="r-main"><div class="r-name">${esc(r.nickname)} ${r.is_me ? '<span class="tiny">(나)</span>' : ''}</div>
            <div class="r-sub">${esc(r.rank_name)} · Lv.${r.level}</div></div>
            <div class="r-right"><b>${fmt(r.score)}</b><span class="tiny">점</span></div></div>`).join('')}</div>`;
        } else {
          host.innerHTML = `<div class="list">${(S.state.logs || []).map(l => `
            <div class="row"><div class="r-main"><div class="r-name" style="font-size:11.5px">${esc(l.message)}</div>
            <div class="r-sub">${esc(l.nickname || '부대')} · ${timeAgo(l.created_at)}</div></div>
            <div class="r-right">${l.xp ? `<b>+${l.xp}</b>` : ''}${l.credits ? `<span class="tiny">+${fmt(l.credits)}원</span>` : ''}</div></div>`).join('') || '<p class="tiny">기록이 없습니다.</p>'}</div>`;
        }
      },
    });
  }

  function openFriend(pid) {
    const r = (S.state.roster || []).find(x => x.player_id === pid);
    if (!r) return;
    const me = S.state.me, ch = me.character;
    const cap = 126;
    const rows = [['stamina', '체력'], ['mental', '정신력'], ['drill', '훈련 숙련도'], ['knowledge', '군사지식'], ['leadership', '리더십']];
    openModal({
      title: r.nickname, sub: `${r.rank_name} · Lv.${r.level} · ${r.zone_label}`, size: 'narrow',
      body: `<div class="two-col">
        <div class="center"><canvas id="friend-pv" width="96" height="168" style="width:96px;image-rendering:pixelated"></canvas>
          <div class="tiny">${r.online ? '<span class="dot"></span> 접속 중' : '<span class="dot off"></span> 자동 생활'}</div></div>
        <div>
          ${rows.map(([k, n]) => `<div class="stat-row" style="grid-template-columns:64px 1fr 30px"><span>${n}</span><span class="bar"><i style="width:${Math.min(100, (r[k] / cap) * 100)}%"></i></span><b>${r[k]}</b></div>`).join('')}
          <div class="hr"></div>
          <div class="kv"><span>능력치 합</span><b>${r.stat_sum}</b></div>
          <div class="kv"><span>진급 점수</span><b>${fmt(r.score)}</b></div>
          <div class="kv"><span>자금</span><b>${fmt(r.credits)}원</b></div>
          <div class="kv"><span>총 활동</span><b>${r.total_actions}회</b></div>
          <div class="kv"><span>최근 접속</span><b>${timeAgo(r.last_seen_at) || '기록 없음'}</b></div>
        </div></div>
        <div class="hr"></div>
        <h4 style="font-size:12px;color:#e8c766;margin-bottom:4px">능력치 비교 (나 ↔ ${esc(r.nickname)})</h4>
        ${rows.map(([k, n]) => {
          const d = (me && k in ch) ? r[k] - ch[k] : 0;
          return `<div class="kv"><span>${n}</span><b style="color:${d > 0 ? '#e2604a' : d < 0 ? '#57c98a' : '#9fb4c9'}">${d > 0 ? '+' : ''}${d}</b></div>`;
        }).join('')}
        <div class="hr"></div>
        <h4 style="font-size:12px;color:#e8c766;margin-bottom:4px">최근 활동</h4>
        <div class="tiny">${(S.state.logs || []).filter(l => l.nickname === r.nickname).slice(0, 6).map(l => `· ${esc(l.message)} <span style="opacity:.6">(${timeAgo(l.created_at)})</span>`).join('<br>') || '표시할 활동이 없습니다.'}</div>`,
      foot: '<button class="btn ghost" id="fr-close">닫기</button>',
    });
    sprite.portrait($('friend-pv'), r, r.action === 'sleep' ? 'sleep' : 'idle');
    $('fr-close').onclick = closeModal;
  }

  const ITEM_ICON = {
    basic_bed: '🛏', bunk_bed: '🛏', premium_bed: '🛌', royal_bed: '👑',
    basic_locker: '🗄', steel_locker: '🗄', premium_locker: '🔐',
    basic_desk: '🪑', study_desk: '📚', gaming_desk: '🖥',
    old_pc: '🖥', gaming_pc: '💻',
    plant: '🌱', poster: '🖼', af_flag: '🚩', trophy: '🏆', neon_sign: '💡',
    service_uniform: '👕', dress_uniform: '🎽', flight_suit: '🥼', honor_uniform: '🎖',
    goggles: '🥽', beret: '🎩', headset: '🎧', medal: '🏅', night_scope: '🔭',
  };

  function openShopSheet(tab) {
    openSheet({
      title: '상점 & 내 공간', sub: () => `${fmt(S.state.me.character.credits)}원 보유`, size: 'wide',
      render(body) {
        const ch = S.state.me.character;
        const shop = S.state.shop || [];
        const owned = ch.owned_items || [];
        if (tab === 'shop') {
          const cats = ['room', 'uniform', 'gear', 'accessory'];
          body.innerHTML = `
            <div class="chips" style="margin-bottom:8px" id="shop-tabs">
              <button data-t="shop" class="on">상점</button><button data-t="room">내 공간 배치</button>
            </div>
            ${cats.map(cat => {
              const items = shop.filter(s => s.category === cat);
              if (!items.length) return '';
              return `<h4 style="font-size:12px;color:#e8c766;margin:10px 0 5px">${C.CAT_LABEL[cat] || cat}</h4>
                <div class="grid3">${items.map(it => {
                  const isOwned = it.owned;
                  const locked = it.locked;
                  const btn = isOwned ? `<span class="tag-pill">보유 중</span>`
                    : locked ? `<span class="tag-pill">${esc(rankName(it.min_rank))} 이상</span>`
                    : `<button class="btn small ${it.price <= ch.credits ? 'gold' : 'ghost'}" data-buy="${it.id}" ${it.price > ch.credits ? 'disabled' : ''}>구매</button>`;
                  return `<div class="shop-item ${isOwned ? 'owned' : ''} ${locked ? 'locked' : ''}">
                    <div class="si-top"><span class="si-icon">${ITEM_ICON[it.id] || '📦'}</span><div style="flex:1"><div class="si-name">${esc(it.name)}</div><div class="si-desc">${esc(it.description)}</div></div></div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span class="si-price">${fmt(it.price)}원</span>${btn}</div>
                  </div>`;
                }).join('')}</div>`;
            }).join('')}`;
          body.querySelectorAll('[data-buy]').forEach(b => {
            b.onclick = async () => { await doBuy(b.dataset.buy, b); renderSheet(); };
          });
          const st = body.querySelector('#shop-tabs');
          st.querySelectorAll('button').forEach(b => { b.onclick = () => openShopSheet(b.dataset.t); });
        } else {
          body.innerHTML = `
            <div class="chips" style="margin-bottom:8px" id="shop-tabs">
              <button data-t="shop">상점</button><button data-t="room" class="on">내 공간 배치</button>
            </div>
            <p class="tiny" style="margin-bottom:8px">내 공간(개인 휴식 공간)에 실제로 그려집니다. 보유한 아이템만 배치할 수 있어요.</p>
            <div class="list">${Object.keys(C.SLOT_LABEL).map(slot => {
              const cur = ch.room_layout[slot];
              const pool = shop.filter(s => s.slot === slot && (owned.includes(s.id) || s.price === 0));
              return `<div class="seat-slot"><div><span class="tiny">${C.SLOT_LABEL[slot]}</span><br><b>${esc(itemName(cur, slot))}</b></div>
                <select data-slot="${slot}" style="max-width:180px">${(slot === 'pc' || slot === 'deco') ? `<option value="none">비우기</option>` : ''}
                ${pool.length ? pool.map(p => `<option value="${p.id}" ${p.id === cur ? 'selected' : ''}>${esc(p.name)}</option>`).join('') : '<option value="" disabled selected>보유 아이템 없음</option>'}</select></div>`;
            }).join('')}</div>
            <div class="hr"></div>
            <button class="btn primary" id="go-room">내 공간 보러 가기 ⌂</button>`;
          body.querySelectorAll('select[data-slot]').forEach(sel => {
            sel.onchange = async () => { await doEquip(sel.dataset.slot, sel.value); };
          });
          $('go-room').onclick = () => doMove('personal');
          const st = body.querySelector('#shop-tabs');
          st.querySelectorAll('button').forEach(b => { b.onclick = () => openShopSheet(b.dataset.t); });
        }
      },
    });
  }

  function rankName(idx) {
    const r = (S.state.ranks || []).find(x => x.index === idx);
    return r ? r.name : '훈련병';
  }

  function openMissionSheet() {
    openSheet({
      title: '임무 & 이벤트', sub: '참여 보상은 1인 1회', size: 'wide',
      render(body) {
        const evs = S.state.events || [];
        const anns = S.state.announcements || [];
        body.innerHTML = `
          <h4 style="font-size:12.5px;color:#e8c766;margin-bottom:6px">진행 중인 임무</h4>
          <div class="list">${evs.map(ev => `
            <div class="event-card ${ev.claimed ? 'done' : ''}">
              <div class="ev-type">${esc(C.EVENT_LABEL[ev.event_type] || ev.event_type)} · ${ev.claim_count}명 참여</div>
              <h4>${esc(ev.title)}</h4>
              <p>${esc(ev.description)}</p>
              <div class="reward-line"><span>+${fmt(ev.reward_xp)} XP</span><span>+${fmt(ev.reward_credits)}원</span>
                ${Object.keys(ev.stat_bonus || {}).map(k => `<span>${statName(k)} +${ev.stat_bonus[k]}</span>`).join('')}</div>
              <div style="margin-top:6px">${ev.claimed
                ? '<span class="tag-pill">보상 수령 완료</span>'
                : `<button class="btn small gold" data-claim="${ev.id}">보상 받기</button>`}</div>
            </div>`).join('') || '<p class="tiny">진행 중인 임무가 없습니다.</p>'}</div>
          <div class="hr"></div>
          <h4 style="font-size:12.5px;color:#e8c766;margin-bottom:6px">부대 공지</h4>
          <div class="list">${anns.map(a => `<div class="ann ${a.is_pinned ? 'pinned' : ''}">
            <h4>${a.is_pinned ? '📌 ' : ''}${esc(a.title)}</h4>
            <div class="ann-meta">${esc(a.author_name)} · ${timeAgo(a.created_at)}</div>
            <p>${esc(a.body)}</p></div>`).join('') || '<p class="tiny">공지가 없습니다.</p>'}</div>`;
        body.querySelectorAll('[data-claim]').forEach(b => { b.onclick = () => doClaim(b.dataset.claim, b); });
      },
    });
  }

  function openAppearanceModal() {
    const ch = S.state.me.character;
    const d = { face: ch.face_id, hair: ch.hair_id, body: ch.body_id, uniform: ch.uniform_id, gear: ch.gear_id };
    S.dress = d;
    openModal({
      title: '외형 변경', sub: '실시간 미리보기로 확인하고 저장하세요', size: 'narrow',
      body: `<div class="dress"><div class="dress-stage"><canvas id="preview2" width="96" height="168" style="width:88px"></canvas><div class="dress-tag">LIVE</div></div>
        <div class="dress-opts" id="dress-options2"></div></div>
        <div class="hr"></div>
        <label class="field"><span>닉네임</span><input id="ap-nick" maxlength="12" value="${esc(ch.nickname)}"></label>`,
      foot: '<button class="btn ghost" id="ap-cancel">취소</button><button class="btn primary" id="ap-save">저장</button>',
    });
    buildDressOptions($('dress-options2'));
    $('ap-cancel').onclick = closeModal;
    $('ap-save').onclick = async () => {
      try {
        await AF.game('update-appearance', {
          nickname: $('ap-nick').value.trim(), face_id: S.dress.face, hair_id: S.dress.hair,
          body_id: S.dress.body, uniform_id: S.dress.uniform, gear_id: S.dress.gear,
        });
        toast('외형을 저장했습니다.', 'gold');
        closeModal();
        await refresh();
      } catch (e) { toastErr(e); }
    };
  }

  /* ══════════════════════ 캔버스 루프 ══════════════════════ */
  function drawAuthScene() {
    const cv = $('auth-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const { hour } = kstParts();
    const phase = phaseOf(hour);
    AFScenes.draw(ctx, { zone: 'parade', phase, weather: 'clear', hour, t: performance.now(), detail: {} });
  }

  function poseFor(action, zone) {
    if (action === 'sleep') return 'sleep';
    if (action === 'eat') return 'eat';
    if (action === 'training') return 'train';
    if (action === 'hq') return 'work';
    if (action === 'study') return 'study';
    if (action === 'work') return 'work';
    if (action === 'parade') return 'parade';
    if (action === 'rest') return 'rest';
    if (action === 'barracks') return 'rest';
    return 'idle';
  }

  const SPOTS = {
    barracks: {
      sleep: [{ x: 46, y: 105 }, { x: 84, y: 105 }, { x: 250, y: 105 }, { x: 288, y: 105 }, { x: 52, y: 141 }],
      rest: [{ x: 46, y: 158 }, { x: 90, y: 158 }, { x: 140, y: 160 }, { x: 196, y: 158 }, { x: 250, y: 160 }, { x: 292, y: 158 }],
      idle: [{ x: 44, y: 160 }, { x: 100, y: 162 }, { x: 150, y: 160 }, { x: 206, y: 162 }, { x: 262, y: 160 }],
    },
    parade: {
      parade: [{ x: 126, y: 150 }, { x: 150, y: 150 }, { x: 174, y: 150 }, { x: 198, y: 150 },
               { x: 126, y: 163 }, { x: 150, y: 163 }, { x: 174, y: 163 }, { x: 198, y: 163 },
               { x: 102, y: 156 }, { x: 222, y: 156 }, { x: 54, y: 162 }, { x: 270, y: 162 }],
      idle: [{ x: 60, y: 162 }, { x: 110, y: 158 }, { x: 160, y: 164 }, { x: 210, y: 158 }, { x: 262, y: 164 }],
    },
    training: {
      train: [{ x: 82, y: 146 }, { x: 108, y: 152 }, { x: 144, y: 158 }, { x: 180, y: 148 }, { x: 214, y: 156 }, { x: 258, y: 150 }, { x: 290, y: 158 }],
      idle: [{ x: 60, y: 158 }, { x: 120, y: 164 }, { x: 180, y: 160 }, { x: 240, y: 164 }, { x: 296, y: 158 }],
    },
    mess: {
      eat: [{ x: 168, y: 126 }, { x: 198, y: 126 }, { x: 228, y: 126 }, { x: 258, y: 126 }, { x: 286, y: 126 }],
      idle: [{ x: 60, y: 150 }, { x: 100, y: 156 }, { x: 140, y: 150 }, { x: 200, y: 156 }, { x: 260, y: 150 }],
    },
    hq: {
      work: [{ x: 126, y: 126 }, { x: 158, y: 126 }, { x: 190, y: 126 }, { x: 236, y: 100 }],
      idle: [{ x: 70, y: 152 }, { x: 120, y: 158 }, { x: 180, y: 152 }, { x: 240, y: 158 }, { x: 290, y: 152 }],
    },
    lounge: {
      rest: [{ x: 52, y: 120 }, { x: 78, y: 120 }, { x: 104, y: 120 }],
      study: [{ x: 150, y: 126 }, { x: 180, y: 126 }],
      idle: [{ x: 60, y: 158 }, { x: 120, y: 162 }, { x: 190, y: 158 }, { x: 250, y: 162 }, { x: 296, y: 158 }],
    },
    personal: { idle: [{ x: 168, y: 158 }], rest: [{ x: 64, y: 130 }] },
    commander_office: {
      work: [{ x: 150, y: 140 }, { x: 210, y: 140 }],
      idle: [{ x: 90, y: 156 }, { x: 180, y: 158 }, { x: 240, y: 156 }],
    },
  };

  function spotsFor(zone, pose) {
    const z = SPOTS[zone] || SPOTS.barracks;
    return z[pose] || z.idle || z.rest || [{ x: 160, y: 156 }];
  }

  function drawFrame(ts) {
    requestAnimationFrame(drawFrame);
    if (S.view === 'auth') {
      if (ts - S.lastAuthScene > 120) { S.lastAuthScene = ts; drawAuthScene(); }
      const pv = PREVIEW_CANVAS();
      if (pv) sprite.preview(pv, dressLook(), ts);
      const pv2 = $('preview2');
      if (pv2) sprite.preview(pv2, dressLook(), ts);
      return;
    }
    if (S.view !== 'game' || !S.state) return;
    if (ts - S.lastDraw < 33) return;
    S.lastDraw = ts;

    const { hh, mm, hour } = kstParts();
    const phase = phaseOf(hour);
    const cv = $('world');
    const ctx = cv.getContext('2d');
    const me = S.state.me ? S.state.me.character : null;
    const detail = { roomLayout: me ? me.room_layout : {}, commander: !!S.state.unit.commander };
    AFScenes.draw(ctx, { zone: S.zone, phase, weather: S.state.weather.kind, hour, t: ts, detail });

    // 인원 배치
    const people = (S.state.roster || []).filter(r => r.zone === S.zone);
    const buckets = {};
    const list = people.map(r => {
      let pose = poseFor(r.action, r.zone);
      if (!r.online && r.action === 'idle') pose = 'idle';
      if (S.zone === 'personal' && !r.is_me) pose = 'idle';
      return { r, pose };
    }).sort((a, b) => (b.r.is_me ? 1 : 0) - (a.r.is_me ? 1 : 0));

    const placed = [];
    const used = [];
    list.forEach((p) => {
      const key = p.pose;
      buckets[key] = buckets[key] || 0;
      const spots = spotsFor(S.zone, key);
      const idx = buckets[key];
      buckets[key]++;
      let sp = null;
      for (let k = 0; k < spots.length; k++) {
        const cand = spots[(idx + k) % spots.length];
        if (!used.some(u => Math.abs(u.x - cand.x) < 12 && Math.abs(u.y - cand.y) < 7)) { sp = cand; break; }
      }
      if (!sp) {
        const base = spots[idx % spots.length];
        sp = { x: Math.min(302, Math.max(18, base.x + ((idx % 5) - 2) * 15)), y: base.y + (idx % 2) * 7 };
      }
      used.push(sp);
      if (S.zone === 'personal' && p.r.is_me) { sp = spots[0]; }
      placed.push({ ...p, x: sp.x, y: sp.y });
    });

    // 걷기 연출
    const walking = performance.now() < S.walkUntil;
    placed.forEach((p) => {
      if (p.r.is_me && walking) {
        const prog = 1 - (S.walkUntil - performance.now()) / 850;
        p.x = S.walkFromX + (p.x - S.walkFromX) * Math.max(0, Math.min(1, prog));
        p.pose = 'walk';
      }
    });

    placed.sort((a, b) => a.y - b.y);
    const frame = Math.floor(ts / 150) % 4;
    placed.forEach((p) => {
      sprite.draw(ctx, p.r, p.pose, frame, p.x, p.y, 1);
      p._h = (p.pose === 'sleep') ? 16 : 28;
    });

    // 이름표
    if (ts - S.lastTags > 110) {
      S.lastTags = ts;
      syncTags(placed);
    }
    S._placed = placed;
    updateClockOnly();
  }

  function syncTags(placed) {
    const host = $('tags');
    const stage = $('stage');
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const sx = rect.width / 320, sy = rect.height / 180;
    const seen = new Set();
    placed.forEach((p) => {
      const id = p.r.player_id;
      seen.add(id);
      let node = host.querySelector(`[data-pid="${id}"]`);
      if (!node) {
        node = el('div', 'tag');
        node.dataset.pid = id;
        node.innerHTML = `<span class="t-name"><i class="t-dot"></i><span></span></span><span class="t-rank"></span>`;
        node.onclick = (e) => { e.stopPropagation(); openFriend(id); };
        host.appendChild(node);
      }
      node.classList.toggle('me', !!p.r.is_me);
      const dot = node.querySelector('.t-dot');
      dot.classList.toggle('off', !p.r.online);
      node.querySelector('.t-name span:last-child').textContent = p.r.nickname;
      const act = p.pose === 'sleep' ? '취침 중' : (C.POSES[p.r.action] || '');
      node.querySelector('.t-rank').textContent = `${p.r.rank_name} · ${act}`;
      node.style.left = (p.x * sx) + 'px';
      node.style.top = ((p.y - p._h) * sy - 2) + 'px';
    });
    host.querySelectorAll('.tag').forEach(n => { if (!seen.has(n.dataset.pid)) n.remove(); });
  }

  let lastClock = 0;
  function updateClockOnly() {
    const now = performance.now();
    if (now - lastClock < 1000) return;
    lastClock = now;
    updateHud();
  }

  // 캔버스 클릭
  document.addEventListener('DOMContentLoaded', () => {
    const cv = $('world');
    if (cv) cv.addEventListener('click', (ev) => {
      const rect = cv.getBoundingClientRect();
      const x = (ev.clientX - rect.left) / rect.width * 320;
      const y = (ev.clientY - rect.top) / rect.height * 180;
      let best = null, bd = 1e9;
      (S._placed || []).forEach(p => {
        const dy = y - p.y;
        const d = Math.abs(x - p.x) + Math.abs(dy + 12) * .6;
        if (dy > 6 || dy < -34) return;
        if (d < bd) { bd = d; best = p; }
      });
      if (best && bd < 26) openFriend(best.r.player_id);
    });
  });

  /* ══════════════════════ BOOT ══════════════════════ */
  async function boot() {
    initAuth();
    if (window.AFAdmin) window.AFAdmin.boot();
    requestAnimationFrame(drawFrame);
    if (S.token) {
      AF.token = S.token;
      try {
        const st = await AF.game('state');
        applyState(st);
        if (st.me) { enterGame(); return; }
        S.token = null; localStorage.removeItem('af_token');
      } catch (e) {
        if (e.code === 'invalid_token') { S.token = null; localStorage.removeItem('af_token'); }
      }
    }
    S.view = 'auth';
    $('auth').hidden = false;
  }

  window.AFGame = { refresh, openSheet, closeModal, doMove, logout, enterGame };
  document.addEventListener('DOMContentLoaded', boot);
})();
