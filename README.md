# ✈️ AF — 영천전자고 공군 부사관 부대

단톡방 부대원 전용 **픽셀 군대 육성 시뮬레이션** 프론트엔드입니다.
`https://j41945732-a11y.github.io/yeongcheon-airforce/`

## 무엇인가

- 320×180 도트 아트 캔버스로 그려지는 공군 부대. 8개 구역(생활관·연병장·훈련장·식당·본부·휴게실·내 공간·지휘관실)을
  부대 지도에서 바로 이동합니다.
- KST 시각에 따라 낮 / 노을 / 밤 조명이 바뀌고, 날씨(맑음·구름·비·눈·안개)가 화면에 반영됩니다.
- 5분마다 서버가 자동으로 훈련·월급·능력치를 쌓습니다. 접속하지 않아도 부대는 돌아가고,
  다시 들어오면 **복귀 보고서**로 그동안의 성장을 보여줍니다.
- 계급 9단계(훈련병 → 원사), 상점 26종, 내 공간 꾸미기(`room_layout` 이 실제 가구로 그려짐).

## 파일 구조

```
index.html            화면 골격 (로그인 / 게임 / 지휘관 모드)
assets/style.css      픽셀 UI (한국어 픽셀 폰트 Galmuri 자체 호스팅)
assets/config.js      공개 설정 (API URL, 상점/계급 라벨)  ← 비밀 키 없음
assets/api.js         af-game-api / af-admin-api 호출 클라이언트
assets/sprites.js     16×28 도트 캐릭터 생성기 (얼굴·헤어·체형·군복·장비·계급장 + 포즈 애니메이션)
assets/scenes.js      8개 구역 픽셀 배경 + 조명·날씨·동적 요소
assets/app.js         로그인·입대, 캔버스 루프, 상태/명부/상점/임무 패널
assets/admin.js       지휘관(선생님) 로그인 + 대시보드
assets/fonts/         Galmuri11 / Galmuri14 (OFL)
```

## 보안

- 프론트엔드에는 Supabase **anon 키**와 함수 URL만 들어 있습니다.
- `AF_COMMANDER_KEY`, service_role 키, `.env.local` 은 저장소에 없습니다.
  지휘관 키는 선생님이 화면에서 직접 입력하며 브라우저에 저장되지 않습니다.
- 모든 `af_*` 테이블은 RLS로 브라우저 직접 접근이 차단되어 있고, Edge Function만 DB에 닿습니다.
- 검색엔진 비공개(`noindex`).

## 로컬 실행

```bash
python3 -m http.server 8080
```

백엔드는 `airforce-sim-backend` (Supabase `fkhibjkbzwjrrtdtxhqs`, `af_*` 프리픽스) 를 사용합니다.
