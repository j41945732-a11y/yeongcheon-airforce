/* AF · 지휘관(선생님) 모드 — 키 + 계정 인증, 대시보드, 보상·공지·이벤트·부대활동 */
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
  };

  const fmt = (n) => Number(n || 0).toLocaleString('ko-KR');
  const esc = (s) => String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const MODES = [
    { id: 'normal', name: '정상 (일과표)' },
    { id: 'training', name: '전 부대 훈련' },
    { id: 'ceremony', name: '전 부대 행사/제식' },
    { id: 'recall', name: '전 부대 소집' },
    { id: 'holiday', name: '부대 휴식' },
  ];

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
      if (A.tab !== 'students') return;           // 입력 중인 폼을 지우지 않는다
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
    else renderNotice(host);
  }

  function renderStudents(host) {
    const d = A.data;
    const students = d.students || [];
    host.innerHTML = `
      <div class="cmd-sec" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div><b style="color:#fff">부대원 ${students.length}명</b> <span class="tiny">접속 ${fmt(d.stats.online)}명 · 평균 계급 ${fmt(d.stats.avg_rank)}</span></div>
          <div class="tiny">행을 누르면 상세 능력치·개별 로그가 열립니다</div>
        </div>
      </div>
      <div class="cmd-sec" style="overflow:auto;margin-bottom:10px">
        <table class="cmd-table">
          <thead><tr><th>닉네임</th><th>아이디</th><th>계급</th><th>LV</th><th>능력치</th><th>자금</th><th>구역</th><th>접속</th><th>활동</th></tr></thead>
          <tbody>${students.map(s => `<tr data-user="${esc(s.username)}">
            <td class="nm">${esc(s.nickname)}</td><td class="tiny">${esc(s.username)}</td><td>${esc(s.rank_name)}</td><td>${s.level}</td>
            <td>${s.stat_sum}</td><td>${fmt(s.credits)}원</td><td>${esc(s.zone_label)}</td>
            <td>${s.online ? '<span class="dot"></span>' : '<span class="dot off"></span>'}</td><td>${fmt(s.total_actions)}</td></tr>`).join('') ||
            '<tr><td colspan="9" class="tiny">아직 가입한 학생이 없습니다.</td></tr>'}</tbody>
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
          <div class="kv"><span>가입</span><b>${UI().timeAgo(s.created_at)}</b></div>
        </div>
        <div>
          <h4 style="font-size:12px;color:#e8c766;margin-bottom:4px">소지품 (${owned.length})</h4>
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
    $('gr-go').onclick = async () => {
      const target = $('gr-target').value;
      if (!target || !students.length) { UI().toast('보상할 학생이 없습니다.', 'red'); return; }
      try {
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
      } catch (e) { UI().toastErr(e); }
    };
    $('ua-go').onclick = async () => {
      try {
        await AF.admin('set-unit-activity', {
          mode: $('ua-mode').value,
          minutes: Number($('ua-min').value || 30),
          message: $('ua-msg').value.trim() || undefined,
        }, A.token);
        UI().toast('부대 활동 상태를 전환했습니다.', 'gold');
        await loadDashboard(true);
      } catch (e) { UI().toastErr(e); }
    };
  }

  function renderNotice(host) {
    const d = A.data;
    const evs = d.events || [];
    const anns = d.announcements || [];
    host.innerHTML = `
      <div class="two-col" style="margin-bottom:10px">
        <div class="cmd-sec">
          <h3>📢 공지 작성</h3>
          <label class="field"><span>제목</span><input id="an-title" maxlength="60" placeholder="예: 금요일 점호 안내"></label>
          <label class="field" style="margin-top:6px"><span>내용</span><textarea id="an-body" rows="4" maxlength="500" placeholder="학생들에게 전할 내용"></textarea></label>
          <label class="field" style="flex-direction:row;align-items:center;gap:8px;margin-top:6px">
            <input id="an-pin" type="checkbox" style="width:18px;height:18px"><span style="font-size:12px;color:#dbe7f3">상단 고정</span></label>
          <button class="btn primary" id="an-go" style="margin-top:8px">공지 올리기</button>
        </div>
        <div class="cmd-sec">
          <h3>🎯 특별 훈련 / 이벤트 생성</h3>
          <div class="cmd-form">
            <label class="field full"><span>제목</span><input id="ev-title" maxlength="60" placeholder="예: 생존 훈련"></label>
            <label class="field full"><span>설명</span><input id="ev-desc" maxlength="200" placeholder="어떤 훈련인지"></label>
            <label class="field"><span>종류</span><select id="ev-type">
              <option value="training">훈련</option><option value="special_training">특별 훈련</option>
              <option value="unit_mission">부대 임무</option><option value="weekly">주간</option>
              <option value="promotion_exam">진급 시험</option><option value="custom">특별</option></select></label>
            <label class="field"><span>경험치 보상</span><input id="ev-xp" type="number" min="0" value="250" inputmode="numeric"></label>
            <label class="field"><span>자금 보상</span><input id="ev-credits" type="number" min="0" value="300" inputmode="numeric"></label>
            <label class="field"><span>체력 보너스</span><input id="ev-stamina" type="number" min="0" value="0" inputmode="numeric"></label>
            <label class="field"><span>숙련 보너스</span><input id="ev-drill" type="number" min="0" value="2" inputmode="numeric"></label>
          </div>
          <button class="btn gold" id="ev-go" style="margin-top:8px">이벤트 만들기</button>
        </div>
      </div>
      <div class="two-col">
        <div class="cmd-sec">
          <h3>최근 공지 ${anns.length}건</h3>
          <div class="list">${anns.slice(0, 8).map(a => `<div class="ann ${a.is_pinned ? 'pinned' : ''}">
            <h4>${a.is_pinned ? '📌 ' : ''}${esc(a.title)}</h4>
            <div class="ann-meta">${esc(a.author_name)} · ${UI().timeAgo(a.created_at)}</div>
            <p class="tiny">${esc((a.body || '').slice(0, 120))}</p></div>`).join('') || '<p class="tiny">없음</p>'}</div>
        </div>
        <div class="cmd-sec">
          <h3>진행 중 이벤트 ${evs.length}건</h3>
          <div class="list">${evs.slice(0, 8).map(e => `<div class="event-card">
            <div class="ev-type">${esc(C.EVENT_LABEL[e.event_type] || e.event_type)} · ${esc(e.created_by)}</div>
            <h4>${esc(e.title)}</h4>
            <p class="tiny">${esc(e.description || '')}</p>
            <div class="reward-line"><span>+${fmt(e.reward_xp)} XP</span><span>+${fmt(e.reward_credits)}원</span></div></div>`).join('') || '<p class="tiny">없음</p>'}</div>
        </div>
      </div>`;

    $('an-go').onclick = async () => {
      const title = $('an-title').value.trim();
      if (!title) { UI().toast('공지 제목을 입력해 주세요.', 'red'); return; }
      try {
        await AF.admin('create-announcement', { title, body: $('an-body').value.trim(), is_pinned: $('an-pin').checked }, A.token);
        UI().toast('공지를 올렸습니다.', 'gold');
        await loadDashboard(true);
      } catch (e) { UI().toastErr(e); }
    };
    $('ev-go').onclick = async () => {
      const title = $('ev-title').value.trim();
      if (!title) { UI().toast('이벤트 제목을 입력해 주세요.', 'red'); return; }
      const bonus = {};
      if (Number($('ev-stamina').value)) bonus.stamina = Number($('ev-stamina').value);
      if (Number($('ev-drill').value)) bonus.drill = Number($('ev-drill').value);
      try {
        await AF.admin('create-event', {
          title, description: $('ev-desc').value.trim(), event_type: $('ev-type').value,
          reward_xp: Number($('ev-xp').value || 0), reward_credits: Number($('ev-credits').value || 0),
          stat_bonus: bonus, is_active: true,
        }, A.token);
        UI().toast('이벤트를 만들었습니다.', 'gold');
        await loadDashboard(true);
      } catch (e) { UI().toastErr(e); }
    };
  }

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
