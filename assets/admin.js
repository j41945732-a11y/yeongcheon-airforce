/* AF · 지휘관(선생님) 모드 v3 — 키 + 계정 인증, 대시보드, 보상·부대활동,
   공지 작성/수정/삭제·중요도, 이벤트 생성/수정/종료(우승자·보상), 참여 현황,
   8종 랭킹과 주간 초기화. */
(function () {
  'use strict';
  const C = window.AFCONF;
  const $ = (id) => document.getElementById(id);
  const UI = () => window.AFUI;

  const A = {
    token: sessionStorage.getItem('af_cmd_token') || null,
    data: null,
    tab: 'students',
    prevView: 'auth',
    timer: null,
    statusReady: false,
    rankCat: 'level',
    busy: false,
  };

  const fmt = (n) => Number(n || 0).toLocaleString('ko-KR');
  const esc = (s) => String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const STATUS_LABEL = () => C.STATUS_LABEL || {};

  const MODES = [
    { id: 'normal', name: '정상 (일과표)' },
    { id: 'training', name: '전 부대 훈련' },
    { id: 'ceremony', name: '전 부대 행사/제식' },
    { id: 'recall', name: '전 부대 소집' },
    { id: 'holiday', name: '부대 휴식' },
  ];

  const COND_LABEL = {
    none: '조건 없음', min_level: '레벨 이상', min_rank: '계급 이상',
    min_actions: '활동 횟수 이상', target_student: '지정 학생',
  };

  function parseTs(iso) {
    if (!iso) return NaN;
    if (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(iso) && !/[zZ+]/.test(iso)) {
      return Date.parse(iso + '+09:00');
    }
    const t = Date.parse(iso); return isNaN(t) ? NaN : t;
  }
  function kstPartsFrom(ms) {
    const f = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    });
    const parts = f.formatToParts(new Date(ms));
    const get = (k) => Number((parts.find(p => p.type === k) || {}).value || 0);
    return { y: get('year'), mo: get('month'), dd: get('day'), hh: get('hour'), mi: get('minute') };
  }
  const pad2 = (n) => String(n).padStart(2, '0');
  function dtLabel(iso) {
    const t = parseTs(iso); if (isNaN(t)) return '—';
    const p = kstPartsFrom(t);
    return `${p.y}.${pad2(p.mo)}.${pad2(p.dd)} ${pad2(p.hh)}:${pad2(p.mi)}`;
  }
  // datetime-local 입력값(한국 시간 기준) ↔ ISO
  function toLocalInput(iso) {
    const t = parseTs(iso); if (isNaN(t)) return '';
    const p = kstPartsFrom(t);
    return `${p.y}-${pad2(p.mo)}-${pad2(p.dd)}T${pad2(p.hh)}:${pad2(p.mi)}`;
  }
  function fromLocalInput(v) {
    if (!v) return '';
    return v.length === 16 ? v + ':00+09:00' : v;
  }
  function nowLocalInput(offsetMin) {
    const t = Date.now() + (offsetMin || 0) * 60000;
    const p = kstPartsFrom(t);
    return `${p.y}-${pad2(p.mo)}-${pad2(p.dd)}T${pad2(p.hh)}:${pad2(p.mi)}`;
  }
  function remainShort(iso) {
    const t = parseTs(iso); if (isNaN(t)) return '';
    const d = t - Date.now();
    if (d <= 0) return '종료';
    const m = Math.floor(d / 60000);
    if (m < 60) return `${m}분 남음`;
    const h = Math.floor(m / 60);
    return h < 24 ? `${h}시간 남음` : `${Math.floor(h / 24)}일 남음`;
  }

  /* ── 버튼 잠금 유틸 ─────────────────────────────── */
  async function act(btn, label, fn) {
    if (A.busy) return false;
    A.busy = true;
    const old = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; if (label) btn.textContent = label; }
    try { await fn(); return true; }
    catch (e) { UI().toastErr(e); return false; }
    finally {
      A.busy = false;
      if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = old; }
    }
  }

  /* ══════════════ 로그인 ══════════════ */
  async function openLogin() {
    let ready = false;
    try { const st = await AF.admin('status'); ready = !!st.commander_ready; A.statusReady = ready; } catch (e) { }
    UI().openModal({
      title: '선생님(지휘관) 로그인',
      sub: ready ? '이미 등록된 지휘관 계정이 있습니다' : '최초 등록 — 지휘관 키가 필요합니다',
      size: 'narrow',
      body: `<div class="card" style="border-color:#5b4a22;background:#131f2c;margin-bottom:10px">
          <p class="tiny">지휘관 키는 선생님께만 전달된 비밀 코드입니다. 학생 계정으로는 접근할 수 없습니다.</p></div>
        <label class="field"><span>지휘관 키 코드</span><input id="cm-key" type="password" placeholder="YCAF-CMD-XXXXXXXX" autocomplete="off"></label>
        <div class="field-row" style="margin-top:8px">
          <label class="field"><span>아이디</span><input id="cm-user" maxlength="20" placeholder="teacher"></label>
          <label class="field"><span>비밀번호</span><input id="cm-pass" type="password" maxlength="72" placeholder="6자 이상"></label>
        </div>
        ${ready ? '' : `<div class="field-row" style="margin-top:8px">
          <label class="field"><span>닉네임</span><input id="cm-nick" maxlength="12" value="부대 지휘관"></label>
          <label class="field"><span>표시 이름</span><input id="cm-disp" maxlength="20" value="담임 선생님"></label>
        </div>`}
        <p class="form-note" id="cm-note">${ready ? '등록된 계정의 아이디·비밀번호로 로그인합니다.' : '처음 한 번만 계정이 만들어지고, 이후에는 같은 아이디/비밀번호로 로그인합니다.'}</p>`,
      foot: '<button class="btn ghost" id="cm-cancel">취소</button><button class="btn gold" id="cm-go">지휘관 접속</button>',
    });
    $('cm-cancel').onclick = UI().closeModal;
    $('cm-go').onclick = submitLogin;
    $('cm-key').focus();
  }

  async function submitLogin() {
    const body = {
      commander_key: $('cm-key').value.trim(),
      username: $('cm-user').value.trim(),
      password: $('cm-pass').value,
    };
    if (!body.commander_key || !body.username || !body.password) {
      setNote('지휘관 키·아이디·비밀번호를 모두 입력해 주세요.', true); return;
    }
    if ($('cm-nick')) { body.nickname = $('cm-nick').value.trim() || '부대 지휘관'; body.display_name = $('cm-disp').value.trim() || '담임 선생님'; }
    const btn = $('cm-go');
    btn.disabled = true; btn.textContent = '확인 중…';
    try {
      const r = await AF.admin('commander-auth', body);
      A.token = r.commander_token;
      sessionStorage.setItem('af_cmd_token', r.commander_token);
      A.data = r.dashboard;
      UI().closeModal();
      showCommander();
      UI().toast(r.created ? '지휘관 계정이 등록되었습니다.' : '지휘관 접속 완료', 'gold');
    } catch (e) {
      setNote(window.afFriendly(e.code, e.message), true);
    } finally { btn.disabled = false; btn.textContent = '지휘관 접속'; }
  }

  function setNote(msg, err) {
    const n = $('cm-note');
    if (!n) return;
    n.textContent = msg;
    n.className = 'form-note' + (err ? ' err' : '');
  }

  /* ══════════════ 화면 ══════════════ */
  async function showCommander() {
    const S = window.AFS;
    A.prevView = S.view === 'commander' ? A.prevView : S.view;
    S.view = 'commander';
    $('auth').hidden = true; $('game').hidden = true; $('commander').hidden = false;
    if (!A.data) await loadDashboard();
    else renderDashboard();
    if (A.timer) clearInterval(A.timer);
    A.timer = setInterval(() => {
      if (window.AFS.view !== 'commander' || document.hidden) return;
      if (A.tab !== 'students' && A.tab !== 'rankings') return;   // 입력 중인 폼을 지우지 않는다
      if (!$('overlay').hidden) return;
      const ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
      loadDashboard(true);
    }, 25000);
  }

  async function loadDashboard(silent) {
    if (!A.token) return;
    try {
      A.data = await AF.admin('dashboard', undefined, A.token);
      $('commander').hidden = false;
      renderDashboard();
    } catch (e) {
      if (e.status === 401 || e.code === 'invalid_token') {
        A.token = null; sessionStorage.removeItem('af_cmd_token');
        if (!silent) { UI().toast('지휘관 세션이 만료되었습니다.', 'red'); exitCommander(); }
      } else if (!silent) UI().toastErr(e);
    }
  }

  function exitCommander() {
    const S = window.AFS;
    if (A.timer) { clearInterval(A.timer); A.timer = null; }
    $('commander').hidden = true;
    if (S.token && S.state) { S.view = 'game'; $('game').hidden = false; if (window.AFGame) window.AFGame.refresh(); }
    else { S.view = 'auth'; $('auth').hidden = false; }
  }

  async function cmdLogout() {
    try { await AF.admin('logout', {}, A.token); } catch (e) { }
    A.token = null; A.data = null; sessionStorage.removeItem('af_cmd_token');
    exitCommander();
    UI().toast('지휘관 모드에서 나왔습니다.');
  }

  function renderDashboard() {
    const d = A.data;
    if (!d) return;
    $('cmd-who').textContent = `${d.commander.display_name} (${d.commander.username})`;
    const st = d.stats || {};
    $('cmd-stats').innerHTML = [
      ['학생', fmt(st.students)], ['접속 중', fmt(st.online)], ['평균 레벨', fmt(st.avg_level)],
      ['총 경험치', fmt(st.total_xp)], ['총 자금', fmt(st.total_credits) + '원'], ['오늘 활동', fmt(st.today_actions) + '회'],
    ].map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');
    document.querySelectorAll('#cmd-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.cmdtab === A.tab));
    const host = $('cmd-content');
    if (A.tab === 'students') renderStudents(host);
    else if (A.tab === 'ops') renderOps(host);
    else if (A.tab === 'notice') renderNotice(host);
    else renderRankings(host);
  }

  /* ── 학생 명부 ─────────────────────────────────── */
  function renderStudents(host) {
    const d = A.data;
    const students = d.students || [];
    host.innerHTML = `
      <div class="cmd-sec" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div><b style="color:#fff">부대원 ${students.length}명</b> <span class="tiny">접속 ${fmt(d.stats.online)}명 · 평균 계급 ${fmt(d.stats.avg_rank)}</span></div>
          <div class="tiny">행을 누르면 상세 능력치·업적·개별 로그가 열립니다</div>
        </div>
      </div>
      <div class="cmd-sec" style="overflow:auto;margin-bottom:10px">
        <table class="cmd-table">
          <thead><tr><th>닉네임</th><th>아이디</th><th>칭호</th><th>계급</th><th>LV</th><th>능력치</th><th>자금</th><th>이번 주</th><th>구역</th><th>접속</th><th>활동</th></tr></thead>
          <tbody>${students.map(s => `<tr data-user="${esc(s.username)}">
            <td class="nm">${esc(s.nickname)}</td><td class="tiny">${esc(s.username)}</td>
            <td class="tiny">${esc(s.equipped_title || '—')}</td>
            <td>${esc(s.rank_name)}</td><td>${s.level}</td>
            <td>${s.stat_sum}</td><td>${fmt(s.credits)}원</td>
            <td class="tiny">+${fmt((s.weekly || {}).xp)}XP</td>
            <td>${esc(s.zone_label)}</td>
            <td>${s.online ? '<span class="dot"></span>' : '<span class="dot off"></span>'}</td><td>${fmt(s.total_actions)}</td></tr>`).join('') ||
            '<tr><td colspan="11" class="tiny">아직 가입한 학생이 없습니다.</td></tr>'}</tbody>
        </table>
      </div>
      <div class="two-col">
        <div class="cmd-sec">
          <h3>최근 부대 활동 로그</h3>
          <div style="max-height:200px;overflow:auto">${(d.logs || []).slice(0, 18).map(l => `<div class="cmd-log"><time>${UI().timeAgo(l.created_at)}</time>${esc(l.nickname || '부대')} · ${esc(l.message)}</div>`).join('') || '<p class="tiny">로그가 없습니다.</p>'}</div>
        </div>
        <div class="cmd-sec">
          <h3>부대 활동 상태</h3>
          <div class="kv"><span>모드</span><b>${esc((MODES.find(m => m.id === (d.unit_activity || {}).mode) || MODES[0]).name)}</b></div>
          <div class="kv"><span>종료</span><b>${(d.unit_activity || {}).until_at ? UI().timeAgo((d.unit_activity || {}).until_at) + '까지' : '계속'}</b></div>
          <div class="kv"><span>메시지</span><b>${esc((d.unit_activity || {}).message || '—')}</b></div>
          <div class="hr"></div>
          <div class="kv"><span>오늘 활동</span><b>${fmt(d.stats.today_actions)}회</b></div>
          <div class="kv"><span>오늘 진급</span><b>${fmt(d.stats.promotions_today)}명</b></div>
          <div class="kv"><span>부대 평균 계급</span><b>${fmt(d.stats.avg_rank)}</b></div>
        </div>
      </div>`;
    host.querySelectorAll('tr[data-user]').forEach(tr => {
      tr.onclick = () => openStudent(tr.dataset.user);
    });
  }

  function openStudent(username) {
    const s = (A.data.students || []).find(x => x.username === username);
    if (!s) return;
    const rows = [['stamina', '체력'], ['mental', '정신력'], ['drill', '훈련 숙련도'], ['knowledge', '군사지식'], ['leadership', '리더십']];
    const owned = (s.owned_items || []).map(id => {
      const it = (A.data.shop || []).find(x => x.id === id);
      return it ? it.name : id;
    });
    UI().openModal({
      title: s.nickname, sub: `${s.display_name} · ${s.username} · ${s.rank_name} Lv.${s.level}`, size: 'wide',
      body: `<div class="two-col">
        <div>
          ${rows.map(([k, n]) => `<div class="stat-row" style="grid-template-columns:70px 1fr 32px"><span>${n}</span><span class="bar"><i style="width:${Math.min(100, s[k] / 1.26)}%"></i></span><b>${s[k]}</b></div>`).join('')}
          <div class="hr"></div>
          <div class="kv"><span>진급 점수</span><b>${fmt(s.score)}</b></div>
          <div class="kv"><span>자금</span><b>${fmt(s.credits)}원</b></div>
          <div class="kv"><span>현재 위치</span><b>${esc(s.zone_label)} · ${esc(C.POSES[s.action] || s.action)}</b></div>
          <div class="kv"><span>접속</span><b>${s.online ? '접속 중' : '자동 생활'} (${UI().timeAgo(s.last_seen_at)})</b></div>
          <div class="kv"><span>총 활동</span><b>${s.total_actions}회</b></div>
          <div class="kv"><span>칭호</span><b>${esc(s.equipped_title || '없음')}</b></div>
          <div class="kv"><span>연속 접속</span><b>${fmt(s.login_streak || 1)}일</b></div>
          <div class="kv"><span>이번 주</span><b>+${fmt((s.weekly || {}).xp)}XP · 활동 ${fmt((s.weekly || {}).actions)}회</b></div>
          <div class="kv"><span>가입</span><b>${UI().timeAgo(s.created_at)}</b></div>
        </div>
        <div>
          <h4 style="font-size:12px;color:#e8c766;margin-bottom:4px">업적 ${fmt(s.achievement_count)}개</h4>
          <p class="tiny">${(A.data.achievements_catalog || []).filter(a => (s.achievements || []).includes(a.id)).map(a => `${a.icon} ${a.name}`).join(' · ') || '아직 없음'}</p>
          <h4 style="font-size:12px;color:#e8c766;margin:8px 0 4px">소지품 (${owned.length})</h4>
          <p class="tiny">${owned.join(', ') || '없음'}</p>
          <h4 style="font-size:12px;color:#e8c766;margin:8px 0 4px">개인 공간 배치</h4>
          <p class="tiny">${Object.keys(s.room_layout || {}).map(k => `${C.SLOT_LABEL[k] || k}: ${esc(s.room_layout[k])}`).join('<br>')}</p>
          <h4 style="font-size:12px;color:#e8c766;margin:8px 0 4px">개별 로그</h4>
          <div style="max-height:150px;overflow:auto">${(s.logs || []).map(l => `<div class="cmd-log"><time>${UI().timeAgo(l.created_at)}</time>${esc(l.message)}</div>`).join('') || '<p class="tiny">로그가 없습니다.</p>'}</div>
        </div></div>`,
      foot: `<button class="btn ghost" id="cs-close">닫기</button><button class="btn gold" id="cs-reward">이 학생에게 보상</button>`,
    });
    $('cs-close').onclick = UI().closeModal;
    $('cs-reward').onclick = () => { UI().closeModal(); A.tab = 'ops'; renderDashboard(); const t = $('gr-target'); if (t) t.value = s.username; };
  }

  /* ── 부대 운영 ─────────────────────────────────── */
  function renderOps(host) {
    const d = A.data;
    const students = d.students || [];
    const ua = d.unit_activity || {};
    host.innerHTML = `
      <div class="cmd-sec" style="margin-bottom:10px">
        <h3>🎖 특정 학생 보상 지급</h3>
        <div class="cmd-form">
          <label class="field"><span>대상</span>
            <select id="gr-target">${students.map(s => `<option value="${esc(s.username)}">${esc(s.nickname)} (${esc(s.username)})</option>`).join('') || '<option>학생 없음</option>'}</select></label>
          <label class="field"><span>경험치</span><input id="gr-xp" type="number" min="0" value="300" inputmode="numeric"></label>
          <label class="field"><span>자금(원)</span><input id="gr-credits" type="number" min="0" value="200" inputmode="numeric"></label>
          <label class="field"><span>메모</span><input id="gr-note" maxlength="60" placeholder="예: 주간 우수 부대원"></label>
          <label class="field full" style="flex-direction:row;align-items:center;gap:8px">
            <input id="gr-promote" type="checkbox" style="width:18px;height:18px">
            <span style="font-size:12px;color:#dbe7f3">특별 진급 (계급 +1, 최대 원사)</span></label>
        </div>
        <button class="btn gold" id="gr-go" style="margin-top:8px">보상 지급</button>
      </div>

      <div class="cmd-sec">
        <h3>📣 부대 활동 상태 전환</h3>
        <p class="tiny" style="margin-bottom:8px">현재: <b style="color:#e8c766">${esc((MODES.find(m => m.id === ua.mode) || MODES[0]).name)}</b>
          ${ua.until_at ? ` · ${UI().timeAgo(ua.until_at)}까지` : ''} ${ua.message ? ` · "${esc(ua.message)}"` : ''}</p>
        <div class="cmd-form">
          <label class="field"><span>모드</span><select id="ua-mode">${MODES.map(m => `<option value="${m.id}" ${m.id === ua.mode ? 'selected' : ''}>${m.name}</option>`).join('')}</select></label>
          <label class="field"><span>유지 시간(분)</span><input id="ua-min" type="number" min="5" max="1440" value="30" inputmode="numeric"></label>
          <label class="field full"><span>공지 메시지 (선택)</span><input id="ua-msg" maxlength="80" placeholder="예: 전 부대 특별 훈련 실시"></label>
        </div>
        <button class="btn primary" id="ua-go" style="margin-top:8px">전 부대에 적용</button>
      </div>`;
    $('gr-go').onclick = () => {
      const target = $('gr-target').value;
      if (!target || !students.length) { UI().toast('보상할 학생이 없습니다.', 'red'); return; }
      return act($('gr-go'), '지급 중…', async () => {
        const r = await AF.admin('grant-reward', {
          target,
          xp: Number($('gr-xp').value || 0),
          credits: Number($('gr-credits').value || 0),
          promote: $('gr-promote').checked,
          note: $('gr-note').value.trim() || undefined,
        }, A.token);
        UI().toast(`보상 지급 완료${r.promoted ? ' · 특별 진급!' : ''}`, 'gold', 3200);
        A.data = r.dashboard || A.data;
        await loadDashboard(true);
      });
    };
    $('ua-go').onclick = () => act($('ua-go'), '적용 중…', async () => {
      await AF.admin('set-unit-activity', {
        mode: $('ua-mode').value,
        minutes: Number($('ua-min').value || 30),
        message: $('ua-msg').value.trim() || undefined,
      }, A.token);
      UI().toast('부대 활동 상태를 전환했습니다.', 'gold');
      await loadDashboard(true);
    });
  }

  /* ── 공지·이벤트 ───────────────────────────────── */
  function importanceBadge(imp) {
    const lv = C.IMPORTANCE_LABEL || {};
    return `<span class="imp-badge ${esc(imp || 'normal')}">${esc(lv[imp] || '일반')}</span>`;
  }

  function eventCardAdmin(ev) {
    const status = ev.status || 'active';
    const pct = ev.goal_target ? Math.min(100, Math.round((ev.goal_progress / ev.goal_target) * 100)) : 0;
    const cond = ev.condition_type && ev.condition_type !== 'none'
      ? `<span class="cond-badge">${esc(COND_LABEL[ev.condition_type] || ev.condition_type)} ${esc(ev.target_nickname || ev.condition_value || '')}</span>`
      : '<span class="cond-badge">조건 없음</span>';
    const parts = ev.participants || [];
    return `<div class="cmd-ev st-${esc(status)}">
      <div class="ev-top">
        <span class="ev-badge ${esc(status)}">${esc((STATUS_LABEL())[status] || status)}</span>
        <span class="ev-type">${esc(C.EVENT_LABEL[ev.event_type] || ev.event_type)}</span>
        ${ev.is_coop ? '<span class="ev-coop">🤝 공동 목표</span>' : ''}
        ${(ev.xp_multiplier || 1) > 1 ? `<span class="chip-gold">경험치 ×${ev.xp_multiplier}</span>` : ''}
      </div>
      <h4>${esc(ev.title)}</h4>
      <p>${esc(ev.description || '')}</p>
      <div class="cmd-ev-meta">
        <span>🕒 ${ev.starts_at ? dtLabel(ev.starts_at) : '상시'} ~ ${ev.ends_at ? dtLabel(ev.ends_at) : '제한 없음'}
          ${ev.ends_at && status === 'active' ? `<b class="ev-left">${remainShort(ev.ends_at)}</b>` : ''}</span>
        <span>참여 <b>${fmt(ev.participants_count || 0)}</b>명 · 수령 ${fmt(ev.claim_count || 0)}명</span>
      </div>
      <div class="ev-condline">${cond}<span class="tiny">+${fmt(ev.reward_xp)}XP · +${fmt(ev.reward_credits)}원</span></div>
      ${ev.goal_target ? `<div class="ev-goal"><div class="ev-goal-top"><span>${esc(C.GOAL_LABEL[ev.goal_type] || '공동 목표')}</span>
        <b>${fmt(ev.goal_progress)} / ${fmt(ev.goal_target)} (${pct}%)</b></div>
        <div class="bar green"><i style="width:${pct}%"></i></div></div>` : ''}
      ${parts.length ? `<div class="ev-people"><span class="tiny">참여자</span>${parts.slice(0, 5).map(p => `<span class="ev-person">${esc(p.nickname)} <b>${fmt(p.contribution)}</b></span>`).join('')}${parts.length > 5 ? `<span class="tiny">외 ${parts.length - 5}명</span>` : ''}</div>` : ''}
      ${ev.winner_nickname ? `<div class="ev-winner">🏆 우승 <b>${esc(ev.winner_nickname)}</b>${ev.ended_at ? ` · ${dtLabel(ev.ended_at)}` : ''}</div>` : ''}
      <div class="cmd-ev-actions">
        <button class="btn small ghost" data-ev-view="${esc(ev.id)}">참여 현황</button>
        <button class="btn small" data-ev-edit="${esc(ev.id)}">수정</button>
        <button class="btn small red" data-ev-end="${esc(ev.id)}" ${status === 'ended' ? 'disabled' : ''}>종료·우승자</button>
      </div>
    </div>`;
  }

  function renderNotice(host) {
    const d = A.data;
    const evs = (d.events || []).slice();
    const anns = d.announcements || [];
    const activeEvs = evs.filter(e => e.status === 'active').length;
    host.innerHTML = `
      <div class="cmd-toolbar">
        <div><b style="color:#fff">공지 ${anns.length}건</b> <span class="tiny">· 이벤트 ${evs.length}건 (진행 중 ${activeEvs})</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn small gold" id="an-new">＋ 공지 작성</button>
          <button class="btn small primary" id="ev-new">＋ 이벤트 만들기</button>
        </div>
      </div>

      <div class="cmd-sec" style="margin-bottom:10px">
        <h3>🎯 이벤트 관리 <span class="tiny">기간·조건·공동 목표·우승자</span></h3>
        <div class="cmd-ev-list">${evs.map(eventCardAdmin).join('') || '<p class="tiny">이벤트가 없습니다.</p>'}</div>
      </div>

      <div class="cmd-sec">
        <h3>📢 부대 공지 <span class="tiny">중요도 · 고정 · 수정 · 삭제</span></h3>
        <div class="list">${anns.map(a => `<div class="ann imp-${esc(a.importance || 'normal')} ${a.is_pinned ? 'pinned' : ''}">
          <div class="ann-top">${importanceBadge(a.importance)}${a.is_pinned ? '<span class="tiny">📌 고정</span>' : ''}
            <span class="tiny" style="margin-left:auto">${esc(a.author_name)} · ${UI().timeAgo(a.created_at)}${a.updated_at && a.updated_at !== a.created_at ? ' · 수정됨' : ''}</span></div>
          <h4>${esc(a.title)}</h4>
          <p>${esc(a.body)}</p>
          <div class="ann-actions">
            <button class="btn small ghost" data-an-edit="${esc(a.id)}">수정</button>
            <button class="btn small red" data-an-del="${esc(a.id)}">삭제</button>
          </div>
        </div>`).join('') || '<p class="tiny">공지가 없습니다.</p>'}</div>
      </div>`;

    $('an-new').onclick = () => openAnnModal(null);
    $('ev-new').onclick = () => openEventModal(null);
    host.querySelectorAll('[data-an-edit]').forEach(b => b.onclick = () => {
      const a = anns.find(x => x.id === b.dataset.anEdit);
      if (a) openAnnModal(a);
    });
    host.querySelectorAll('[data-an-del]').forEach(b => b.onclick = () => {
      const a = anns.find(x => x.id === b.dataset.anDel);
      if (a) confirmAnnDelete(a);
    });
    host.querySelectorAll('[data-ev-view]').forEach(b => b.onclick = () => {
      const e = evs.find(x => x.id === b.dataset.evView);
      if (e) openParticipants(e);
    });
    host.querySelectorAll('[data-ev-edit]').forEach(b => b.onclick = () => {
      const e = evs.find(x => x.id === b.dataset.evEdit);
      if (e) openEventModal(e);
    });
    host.querySelectorAll('[data-ev-end]').forEach(b => b.onclick = () => {
      const e = evs.find(x => x.id === b.dataset.evEnd);
      if (e) openEndEvent(e);
    });
  }

  /* ── 공지 작성/수정 ─────────────────────────────── */
  function openAnnModal(a) {
    const editing = !!a;
    UI().openModal({
      title: editing ? '공지 수정' : '공지 작성',
      sub: editing ? '수정하면 수정 시각이 표시됩니다' : '중요도에 따라 학생 화면 상단에 강조됩니다',
      size: 'narrow',
      body: `<label class="field"><span>제목 <em>1~80자</em></span>
          <input id="anm-title" maxlength="80" value="${editing ? esc(a.title) : ''}" placeholder="예: 금요일 점호 안내"></label>
        <label class="field" style="margin-top:8px"><span>내용 <em>1~2000자</em></span>
          <textarea id="anm-body" rows="5" maxlength="2000" placeholder="학생들에게 전할 내용">${editing ? esc(a.body) : ''}</textarea></label>
        <div class="field-row" style="margin-top:8px">
          <label class="field"><span>중요도</span>
            <select id="anm-imp">
              ${['normal', 'important', 'urgent'].map(k => `<option value="${k}" ${((editing ? a.importance : 'normal') === k) ? 'selected' : ''}>${esc((C.IMPORTANCE_LABEL || {})[k] || k)}</option>`).join('')}
            </select></label>
          <label class="field" style="flex-direction:row;align-items:center;gap:8px;justify-content:flex-start">
            <input id="anm-pin" type="checkbox" style="width:18px;height:18px" ${editing && a.is_pinned ? 'checked' : ''}>
            <span style="font-size:12px;color:#dbe7f3">상단 고정</span></label>
        </div>
        <p class="form-note" id="anm-note"></p>`,
      foot: `<button class="btn ghost" id="anm-cancel">취소</button>
        <button class="btn primary" id="anm-go">${editing ? '수정 저장' : '공지 올리기'}</button>`,
    });
    $('anm-cancel').onclick = UI().closeModal;
    $('anm-go').onclick = () => act($('anm-go'), '저장 중…', async () => {
      const title = $('anm-title').value.trim();
      const body = $('anm-body').value.trim();
      if (!title) { $('anm-note').textContent = '제목을 입력해 주세요.'; $('anm-note').className = 'form-note err'; return; }
      if (!body) { $('anm-note').textContent = '내용을 입력해 주세요.'; $('anm-note').className = 'form-note err'; return; }
      const payload = { title, body, importance: $('anm-imp').value, is_pinned: $('anm-pin').checked };
      if (editing) payload.announcement_id = a.id;
      await AF.admin(editing ? 'update-announcement' : 'create-announcement', payload, A.token);
      UI().toast(editing ? '공지를 수정했습니다.' : '공지를 올렸습니다.', 'gold');
      UI().closeModal();
      await loadDashboard(true);
    });
  }

  function confirmAnnDelete(a) {
    UI().openModal({
      title: '공지 삭제', size: 'narrow',
      body: `<p class="muted" style="font-size:12.5px;line-height:1.6">아래 공지를 삭제합니다. 삭제한 공지는 되돌릴 수 없습니다.</p>
        <div class="ann" style="margin-top:8px"><h4>${esc(a.title)}</h4><p class="tiny">${esc((a.body || '').slice(0, 100))}</p></div>`,
      foot: '<button class="btn ghost" id="and-cancel">취소</button><button class="btn red" id="and-go">삭제</button>',
    });
    $('and-cancel').onclick = UI().closeModal;
    $('and-go').onclick = () => act($('and-go'), '삭제 중…', async () => {
      await AF.admin('delete-announcement', { announcement_id: a.id }, A.token);
      UI().toast('공지를 삭제했습니다.', 'gold');
      UI().closeModal();
      await loadDashboard(true);
    });
  }

  /* ── 이벤트 생성/수정 ───────────────────────────── */
  function openEventModal(ev) {
    const editing = !!ev;
    const students = (A.data.students || []);
    const cond = editing ? (ev.condition_type || 'none') : 'none';
    const goalType = editing ? (ev.goal_type || 'actions') : 'actions';
    const bonus = (editing && ev.stat_bonus) || {};
    const byId = editing ? (students.find(s => s.account_id === ev.target_account_id) || {}) : {};
    UI().openModal({
      title: editing ? '이벤트 수정' : '이벤트 만들기',
      sub: '기간·참여 조건·공동 목표·보상·경험치 배수를 한 번에 설정합니다',
      size: 'wide',
      body: `
        <div class="cmd-form">
          <label class="field full"><span>제목 <em>1~60자</em></span>
            <input id="evm-title" maxlength="60" value="${editing ? esc(ev.title) : ''}" placeholder="예: 이번 주 부대 공동 목표"></label>
          <label class="field full"><span>설명</span>
            <input id="evm-desc" maxlength="200" value="${editing ? esc(ev.description || '') : ''}" placeholder="어떤 훈련·이벤트인지"></label>

          <label class="field"><span>종류</span><select id="evm-type">
            ${Object.keys(C.EVENT_LABEL).map(k => `<option value="${k}" ${(editing ? ev.event_type : 'unit_mission') === k ? 'selected' : ''}>${esc(C.EVENT_LABEL[k])}</option>`).join('')}
          </select></label>
          <label class="field"><span>경험치 보상</span><input id="evm-xp" type="number" min="0" max="100000" value="${editing ? ev.reward_xp : 250}" inputmode="numeric"></label>
          <label class="field"><span>자금 보상(원)</span><input id="evm-credits" type="number" min="0" max="1000000" value="${editing ? ev.reward_credits : 300}" inputmode="numeric"></label>
          <label class="field"><span>경험치 배수 <em>1~10</em></span><input id="evm-mult" type="number" min="1" max="10" step="0.5" value="${editing ? (ev.xp_multiplier || 1) : 1}" inputmode="decimal"></label>

          <label class="field"><span>시작 시각 (KST)</span><input id="evm-starts" type="datetime-local" value="${editing ? toLocalInput(ev.starts_at) : nowLocalInput(5)}"></label>
          <label class="field"><span>종료 시각 (KST, 비우면 제한 없음)</span><input id="evm-ends" type="datetime-local" value="${editing && ev.ends_at ? toLocalInput(ev.ends_at) : nowLocalInput(60 * 24 * 7)}"></label>

          <label class="field"><span>참여 조건</span><select id="evm-cond">
            ${Object.keys(COND_LABEL).map(k => `<option value="${k}" ${cond === k ? 'selected' : ''}>${esc(COND_LABEL[k])}</option>`).join('')}
          </select></label>
          <label class="field"><span>조건 값 (숫자)</span><input id="evm-condv" type="number" min="0" value="${editing && ev.condition_value ? esc(ev.condition_value) : 3}" inputmode="numeric"></label>
          <label class="field full" id="evm-target-wrap" ${cond === 'target_student' ? '' : 'hidden'}>
            <span>대상 학생</span>
            <select id="evm-target">${students.map(s => `<option value="${esc(s.username)}" ${byId.username === s.username ? 'selected' : ''}>${esc(s.nickname)} (${esc(s.username)})</option>`).join('') || '<option value="">학생 없음</option>'}</select>
          </label>

          <label class="field"><span>공동 목표</span><select id="evm-coop">
            <option value="0" ${!editing || !ev.is_coop ? 'selected' : ''}>아니오 (개인 참여형)</option>
            <option value="1" ${editing && ev.is_coop ? 'selected' : ''}>예 (부대 공동 목표)</option>
          </select></label>
          <label class="field"><span>목표 방식</span><select id="evm-goaltype">
            ${Object.keys(C.GOAL_LABEL).map(k => `<option value="${k}" ${goalType === k ? 'selected' : ''}>${esc(C.GOAL_LABEL[k])}</option>`).join('')}
          </select></label>
          <label class="field"><span>목표 값</span><input id="evm-goal" type="number" min="0" max="1000000" value="${editing ? (ev.goal_target || 300) : 300}" inputmode="numeric"></label>
          <label class="field"><span>상태</span><select id="evm-status">
            ${['scheduled', 'active', 'ended'].map(k => `<option value="${k}" ${(editing ? (ev.status || 'active') : 'active') === k ? 'selected' : ''}>${esc((STATUS_LABEL())[k] || k)}</option>`).join('')}
          </select></label>

          <div class="field full"><span>능력치 보너스</span>
            <div class="bonus-row">
              ${[['stamina', '체력'], ['mental', '정신력'], ['drill', '숙련'], ['knowledge', '지식'], ['leadership', '리더십']].map(([k, n]) =>
                `<label class="mini-field"><span>${n}</span><input id="evm-b-${k}" type="number" min="0" max="99" value="${bonus[k] || 0}" inputmode="numeric"></label>`).join('')}
            </div>
          </div>
        </div>
        <p class="form-note" id="evm-note"></p>`,
      foot: `<button class="btn ghost" id="evm-cancel">취소</button>
        <button class="btn gold" id="evm-go">${editing ? '수정 저장' : '이벤트 만들기'}</button>`,
    });
    const syncCond = () => {
      const isTarget = $('evm-cond').value === 'target_student';
      $('evm-target-wrap').hidden = !isTarget;
      $('evm-condv').closest('.field').style.display = isTarget || $('evm-cond').value === 'none' ? 'none' : '';
    };
    $('evm-cond').onchange = syncCond;
    syncCond();
    $('evm-cancel').onclick = UI().closeModal;
    $('evm-go').onclick = () => act($('evm-go'), '저장 중…', async () => {
      const title = $('evm-title').value.trim();
      const note = $('evm-note');
      const fail = (m) => { note.textContent = m; note.className = 'form-note err'; throw new Error(m); };
      if (!title) fail('이벤트 제목을 입력해 주세요.');
      const starts = fromLocalInput($('evm-starts').value);
      const ends = fromLocalInput($('evm-ends').value);
      if (ends && starts && Date.parse(ends) <= Date.parse(starts)) fail('종료 시각은 시작 시각보다 뒤여야 합니다.');

      const statBonus = {};
      ['stamina', 'mental', 'drill', 'knowledge', 'leadership'].forEach(k => {
        const v = Number($('evm-b-' + k).value || 0);
        if (v > 0) statBonus[k] = v;
      });
      const wasClosed = false;
      const payload = {
        title,
        description: $('evm-desc').value.trim(),
        event_type: $('evm-type').value,
        reward_xp: Number($('evm-xp').value || 0),
        reward_credits: Number($('evm-credits').value || 0),
        stat_bonus: statBonus,
        starts_at: starts,
        ends_at: ends || '',
        condition_type: $('evm-cond').value,
        condition_value: $('evm-cond').value === 'none' ? '' : String($('evm-condv').value || ''),
        is_coop: $('evm-coop').value === '1',
        goal_type: $('evm-goaltype').value,
        goal_target: Number($('evm-goal').value || 0),
        xp_multiplier: Number($('evm-mult').value || 1),
        status: $('evm-status').value,
        is_active: $('evm-status').value !== 'ended',
      };
      if (payload.condition_type === 'target_student') {
        payload.target = $('evm-target').value;
        if (!payload.target) fail('대상 학생을 선택해 주세요.');
      }
      if (editing) {
        payload.event_id = ev.id;
        if (!payload.ends_at) payload.ends_at = '';   // 비우면 종료 시각 해제
        await AF.admin('update-event', payload, A.token);
        UI().toast('이벤트를 수정했습니다.', 'gold');
      } else {
        await AF.admin('create-event', payload, A.token);
        UI().toast('이벤트를 만들었습니다.', 'gold');
      }
      UI().closeModal();
      await loadDashboard(true);
    }).catch(() => { });
  }

  /* ── 이벤트 종료·우승자 ─────────────────────────── */
  function openEndEvent(ev) {
    const students = A.data.students || [];
    const parts = ev.participants || [];
    UI().openModal({
      title: '이벤트 종료 · 우승자',
      sub: ev.title,
      size: 'narrow',
      body: `<p class="tiny" style="line-height:1.6">종료하면 우승자에게 보상이 지급되고, 참여자에게도 이벤트 보상이 정산됩니다.
        이미 종료된 이벤트는 다시 보상을 주지 않습니다.</p>
        <div class="hr"></div>
        <label class="field"><span>우승자 정하는 방법</span>
          <select id="ee-mode">
            <option value="auto">기여도 1위 자동</option>
            <option value="pick">직접 지정</option>
          </select></label>
        <label class="field" id="ee-pick-wrap" style="margin-top:6px" hidden><span>우승자</span>
          <select id="ee-winner">${students.map(s => `<option value="${esc(s.username)}">${esc(s.nickname)} (${esc(s.username)})</option>`).join('') || '<option value="">학생 없음</option>'}</select></label>
        <div class="field-row" style="margin-top:6px">
          <label class="field"><span>우승 보너스 XP <em>비우면 이벤트 보상</em></span><input id="ee-xp" type="number" min="0" value="" inputmode="numeric"></label>
          <label class="field"><span>우승 보너스 자금</span><input id="ee-credits" type="number" min="0" value="" inputmode="numeric"></label>
        </div>
        <div class="hr"></div>
        <div class="tiny">참여자 ${parts.length}명 ${parts.length ? '· ' + parts.slice(0, 4).map(p => `${esc(p.nickname)} ${fmt(p.contribution)}`).join(', ') : ''}</div>
        <p class="form-note" id="ee-note"></p>`,
      foot: `<button class="btn ghost" id="ee-cancel">취소</button>
        <button class="btn red" id="ee-go">종료하고 보상 지급</button>`,
    });
    $('ee-mode').onchange = () => { $('ee-pick-wrap').hidden = $('ee-mode').value !== 'pick'; };
    $('ee-cancel').onclick = UI().closeModal;
    $('ee-go').onclick = () => act($('ee-go'), '처리 중…', async () => {
      const payload = { event_id: ev.id };
      if ($('ee-mode').value === 'auto') payload.auto_winner = true;
      else {
        payload.winner = $('ee-winner').value;
        if (!payload.winner) { $('ee-note').textContent = '우승자를 선택해 주세요.'; $('ee-note').className = 'form-note err'; throw new Error('우승자 없음'); }
      }
      const xp = $('ee-xp').value, cr = $('ee-credits').value;
      if (xp !== '') payload.winner_xp = Number(xp);
      if (cr !== '') payload.winner_credits = Number(cr);
      const r = await AF.admin('end-event', payload, A.token);
      UI().toast(r.already_ended ? '이미 종료된 이벤트입니다.' : '이벤트를 종료하고 보상을 지급했습니다.', r.already_ended ? 'red' : 'gold', 3200);
      UI().closeModal();
      await loadDashboard(true);
    }).catch(() => { });
  }

  function openParticipants(ev) {
    const parts = ev.participants || [];
    UI().openModal({
      title: `참여 현황 · ${ev.title}`,
      sub: `${fmt(ev.participants_count || 0)}명 참여 · ${(STATUS_LABEL())[ev.status] || ev.status}`,
      size: 'narrow',
      body: `<div class="kv"><span>참여 인원</span><b>${fmt(ev.participants_count || 0)}명</b></div>
        <div class="kv"><span>보상 수령</span><b>${fmt(ev.claim_count || 0)}명</b></div>
        ${ev.goal_target ? `<div class="kv"><span>공동 목표</span><b>${fmt(ev.goal_progress)} / ${fmt(ev.goal_target)}</b></div>` : ''}
        ${ev.winner_nickname ? `<div class="kv"><span>우승자</span><b>🏆 ${esc(ev.winner_nickname)}</b></div>` : ''}
        <div class="hr"></div>
        <div class="list">${parts.map((p, i) => `<div class="row">
          <div class="rank-badge" style="width:26px;height:26px;font-size:10px">${i + 1}</div>
          <div class="r-main"><div class="r-name">${esc(p.nickname)}</div>
          <div class="r-sub">${esc(p.rank_name)} · 기여도 ${fmt(p.contribution)} · ${UI().timeAgo(p.joined_at)}</div></div>
          <div class="r-right">${p.rewarded ? '<span class="tag-pill">보상 지급</span>' : '<span class="tiny">미지급</span>'}</div>
        </div>`).join('') || '<p class="tiny">아직 참여자가 없습니다.</p>'}</div>`,
      foot: '<button class="btn ghost" id="ep-close">닫기</button>',
    });
    $('ep-close').onclick = UI().closeModal;
  }

  /* ── 8종 랭킹 · 주간 초기화 ─────────────────────── */
  function renderRankings(host) {
    const d = A.data;
    const cats = C.RANK_CATS || [];
    const cat = cats.find(c => c.key === A.rankCat) || cats[0];
    const rows = ((d.rankings || {})[cat.key]) || [];
    const week = (d.kst && d.kst.week_key) || '';
    host.innerHTML = `
      <div class="cmd-sec" style="margin-bottom:10px">
        <div class="cmd-toolbar">
          <div><b style="color:#fff">8종 랭킹</b> <span class="tiny">주차 ${esc(week)} · 상위 20명</span></div>
          <button class="btn small red" id="rk-reset">주간 랭킹 초기화</button>
        </div>
        <div class="chips rank-cats" style="margin:8px 0">
          ${cats.map(c => `<button data-rk="${c.key}" class="${c.key === cat.key ? 'on' : ''}">${esc(c.name)}</button>`).join('')}
        </div>
        <p class="tiny" style="margin-bottom:6px">${esc(cat.hint)}</p>
        <div style="overflow:auto">
          <table class="cmd-table">
            <thead><tr><th>#</th><th>부대원</th><th>계급</th><th>LV</th><th>${esc(cat.name)}</th></tr></thead>
            <tbody>${rows.map(r => `<tr><td>${r.position}</td><td class="nm">${esc(r.nickname)}</td>
              <td>${esc(r.rank_name)}</td><td>${r.level}</td>
              <td><b style="color:#e8c766">${cat.key === 'rank' ? esc(r.rank_name) : fmt(r.value)}${cat.unit && cat.key !== 'rank' ? ' ' + esc(cat.unit) : ''}</b></td></tr>`).join('') ||
              '<tr><td colspan="5" class="tiny">아직 순위가 없습니다.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
      <div class="cmd-sec">
        <h3>주간 초기화 안내</h3>
        <p class="tiny" style="line-height:1.6">주간 초기화는 8종 랭킹의 이번 주 기록을 보관함에 저장한 뒤 주간 카운터만 0으로 되돌립니다.
          <b style="color:#ffeeb8">캐릭터 레벨·계급·경험치·자산·능력치·아이템·개인 공간은 그대로 유지됩니다.</b>
          주가 바뀌면 자동으로도 초기화됩니다.</p>
      </div>`;
    host.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { A.rankCat = b.dataset.rk; renderRankings(host); });
    $('rk-reset').onclick = () => openResetRankings(week);
  }

  function openResetRankings(week) {
    UI().openModal({
      title: '주간 랭킹 초기화',
      sub: '실행 전 확인해 주세요',
      size: 'narrow',
      body: `<div class="card" style="border-color:#5b4a22;background:#131f2c">
          <p style="font-size:12.5px;line-height:1.65;color:#ffeeb8">
            <b>캐릭터 레벨·계급·자산은 유지되고 주간 랭킹만 초기화·보관됩니다.</b></p>
          <p class="tiny" style="margin-top:6px">주간 성장·체력 성장·훈련 참여·이벤트 점수가 0이 되며, 8종 랭킹 스냅샷은 보관함에 남습니다.</p>
        </div>
        <label class="field" style="margin-top:10px"><span>보관 기간 라벨</span>
          <input id="rr-label" maxlength="40" value="${esc(week || '')}" placeholder="예: 2026-W49"></label>
        <p class="form-note" id="rr-note"></p>`,
      foot: '<button class="btn ghost" id="rr-cancel">취소</button><button class="btn red" id="rr-go">초기화 실행</button>',
    });
    $('rr-cancel').onclick = UI().closeModal;
    $('rr-go').onclick = () => act($('rr-go'), '초기화 중…', async () => {
      const r = await AF.admin('reset-rankings', { period_label: $('rr-label').value.trim() || undefined }, A.token);
      UI().toast(`주간 랭킹 초기화 완료 · ${r.archived || 8}종 보관`, 'gold', 3400);
      UI().closeModal();
      await loadDashboard(true);
    });
  }

  /* ══════════════ BOOT ══════════════ */
  function boot() {
    $('cmd-logout').onclick = cmdLogout;
    $('cmd-refresh').onclick = () => loadDashboard();
    document.querySelectorAll('#cmd-tabs .tab').forEach(t => {
      t.onclick = () => { A.tab = t.dataset.cmdtab; renderDashboard(); };
    });
    if (A.token) {
      AF.admin('dashboard', undefined, A.token).then((d) => {
        A.data = d;
        showCommander();
      }).catch(() => { A.token = null; sessionStorage.removeItem('af_cmd_token'); });
    }
  }

  window.AFAdmin = { openLogin, boot, showCommander };
})();
