/* AF · config — 공개 값만. 비밀 키(지휘관 코드·service_role)는 절대 넣지 않는다. */
window.AFCONF = {
  SUPABASE: 'https://fkhibjkbzwjrrtdtxhqs.supabase.co',
  GAME_API: 'https://fkhibjkbzwjrrtdtxhqs.supabase.co/functions/v1/af-game-api',
  ADMIN_API: 'https://fkhibjkbzwjrrtdtxhqs.supabase.co/functions/v1/af-admin-api',
  ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZraGliamtiendqcnJ0ZHR4aHFzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMTAyMDMsImV4cCI6MjExMTY4NjIwM30.H4CCrK8zOQp-GpvWYU7yUckAeDmRG5bgaJG5Kz5eLtg',
  BUILD: '2026-12-03',

  ZONES: [
    { id: 'barracks',  name: '생활관',        icon: '🛏', desc: '2층 침대·사물함·취침', outdoor: false },
    { id: 'parade',    name: '연병장',        icon: '🚩', desc: '활주로·태극기·제식',   outdoor: true  },
    { id: 'training',  name: '훈련장',        icon: '🏃', desc: '장애물·비행 시뮬레이터', outdoor: true },
    { id: 'mess',      name: '식당',          icon: '🍚', desc: '배식대·식탁',          outdoor: false },
    { id: 'hq',        name: '본부 건물',     icon: '📡', desc: '레이더·통신 콘솔',      outdoor: false },
    { id: 'lounge',    name: '휴게실',        icon: '☕', desc: '소파·자판기·TV',        outdoor: false },
    { id: 'personal',  name: '내 공간',       icon: '⌂',  desc: '내 침대·책상·꾸미기',   outdoor: false },
    { id: 'commander_office', name: '지휘관실', icon: '★', desc: '지휘관 책상·현황판',   outdoor: false },
  ],

  ACTIONS: [
    { type: 'train', name: '체력 훈련', icon: '💪', zone: 'training', desc: 'XP 28 · 12원 · 훈련 숙련도 +1' },
    { type: 'study', name: '전술 공부', icon: '📖', zone: 'lounge',   desc: 'XP 24 · 6원 · 군사 지식 +1' },
    { type: 'work',  name: '정비 업무', icon: '🔧', zone: 'hq',       desc: 'XP 22 · 25원 · 리더십 +1' },
    { type: 'rest',  name: '휴식',      icon: '😴', zone: 'barracks', desc: 'XP 10 · 정신력 +1 · 체력 +1' },
  ],

  POSES: {
    parade: '제식 중', training: '훈련 중', hq: '업무 중', barracks: '휴식 중',
    eat: '식사 중', sleep: '취침 중', study: '공부 중', work: '업무 중', rest: '휴식 중', idle: '이동 중',
  },

  UNIFORMS: ['기본 훈련복', '근무복', '정복 군복', '비행복', '명예 근무복', '스카이 블루', '올리브 야전복',
             '네이비 세일러', '카키 정비복', '그레이 근무복', '레드 스쿼드론', '민트 의무복',
             '샌드 사막복', '퍼플 통신병', '화이트 퍼레이드', '블랙 스페셜'],
  HAIR_NAMES: ['스포츠머리', '삭발', '단발', '가르마', '뾰족머리', '바가지', '긴머리', '포니테일',
               '곱슬머리', '모히칸', '언더컷', '물결머리', '양갈래', '앞머리', '아프로', '올백'],
  FACE_NAMES: ['기본', '미소', '진지', '졸림', '동그란 눈', '치켜뜬 눈', '웃는 눈', '무표정',
               '장난기', '결의', '피곤', '놀람', '윙크', '찡그림', '부드러움', '훈련병'],
  BODY_NAMES: ['마른 체형', '슬림', '보통', '균형', '탄탄', '다부진', '장신', '광배'],

  GADGET_NAMES: ['없음', '고글', '베레모', '헤드셋', '훈장', '야시경', '안경', '마스크', '귀마개', '선글라스',
                 '모자', '비니', '헤드밴드', '배지', '숄더백', '깃발'],

  SLOT_LABEL: { bed: '침대', locker: '사물함', desk: '책상', pc: '컴퓨터', deco: '장식',
                uniform: '군복', gear: '장비', accessory: '액세서리' },
  CAT_LABEL: { room: '내 공간', uniform: '군복', gear: '장비', accessory: '액세서리' },
  EVENT_LABEL: { training: '훈련', special_training: '특별 훈련', unit_mission: '부대 임무',
                 weekly: '주간 이벤트', promotion_exam: '진급 시험', custom: '특별 이벤트' },
  PHASE_LABEL: { dawn: '새벽', day: '낮', dusk: '노을', night: '밤' },

  /* ── v3 ─────────────────────────────────────────── */
  // 8종 랭킹: 키 · 이름 · 값 표기 · 한 줄 안내
  RANK_CATS: [
    { key: 'level',          name: '레벨',      unit: 'Lv',  hint: '캐릭터 레벨이 높은 순서' },
    { key: 'rank',           name: '계급',      unit: '',    hint: '계급이 높은 순서' },
    { key: 'power',          name: '능력치',    unit: '합',  hint: '5개 능력치 합계' },
    { key: 'weekly_xp',      name: '주간 성장',  unit: 'XP',  hint: '이번 주에 얻은 경험치' },
    { key: 'weekly_stamina', name: '체력 성장',  unit: '',    hint: '이번 주에 오른 체력' },
    { key: 'weekly_actions', name: '훈련 참여',  unit: '회',  hint: '이번 주 수동 활동 횟수' },
    { key: 'credits',        name: '게임 머니',  unit: '원',  hint: '보유 자금' },
    { key: 'weekly_events',  name: '이벤트',    unit: 'pt',  hint: '이번 주 이벤트 참여·기여 점수' },
  ],

  STATUS_LABEL: { active: '진행 중', scheduled: '예정', ended: '종료', completed: '달성' },
  GOAL_LABEL: { actions: '부대원 활동', xp: '부대 경험치', stamina: '체력 성장', event_participants: '참여 인원', none: '공동 목표' },
  COND_LABEL: { none: '조건 없음', min_level: '레벨 이상', min_rank: '계급 이상', min_actions: '활동 횟수 이상', target_student: '지정 부대원' },
  IMPORTANCE_LABEL: { normal: '일반', important: '중요', urgent: '긴급' },
  STAT_LABEL: { stamina: '체력', mental: '정신력', drill: '훈련 숙련도', knowledge: '군사지식', leadership: '리더십' },
};
