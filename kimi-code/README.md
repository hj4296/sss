# 키미 코드 — 나만 쓰는 코딩 작업실

주소: https://kimi-code.gimboltz.workers.dev (클라우드플레어 워커 하나로 돌아가요)

## 할 수 있는 것
- 키미 K3.1 프로와 대화 (안 되면 무료 모델로 바로 바꿀 수 있음)
- 인공지능이 직접 파일을 만들고 고치기, 파이썬·자바스크립트 실행으로 확인하기
- 웹 페이지·게임 미리보기와 오류 점검, 압축(ZIP)으로 내려받기
- 파일·압축·그림 올리기, 웹 읽기·검색
- 깃허브 액션으로 진짜 빌드 (마인크래프트 모드 jar 등) — 설정에서 토큰을 넣어야 함

## 키미 쓰는 법 (둘 중 하나)
1. 문샷(platform.moonshot.ai)에서 충전하고 열쇠를 만들어 설정 → 키미 연결에 넣기
2. 클라우드플레어 대시보드 → 인공지능 관문(AI Gateway) → 크레딧 충전

## 고치고 다시 올리기
```
npm install
npm test
npm run deploy      # node build.mjs && wrangler deploy
```
- `build.mjs` 가 화면 코드(src/client)를 묶고, public/ 의 파일을 워커 안(src/worker/static/)에 넣어요.
- 비밀값: `ACCESS_PASSWORD`(처음 비밀번호), `SESSION_SECRET` — `wrangler secret put` 으로 넣어요.
- 저장소: KV `kimi-code-data` (대화, 설정, 열쇠)
