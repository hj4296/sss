# 픽셀포지 스튜디오 (PixelForge Studio)

브라우저 안에서만 동작하는 **마인크래프트(자바 에디션) 리소스팩 & 쉐이더팩 제작 웹사이트**입니다.
백엔드 서버 없이 정적 파일만으로 동작하므로 Cloudflare Pages 무료 요금제에 그대로 배포할 수 있습니다.

- **리소스팩 제작**: 고른 버전의 **게임 원본 텍스처 전체**(1.21.11 기준 아이템 792 · 블록 1,111 · HUD 아이콘 84 = 1,987개)를 한글·영어·초성으로 검색 → 원본 크기(또는 2배 HD) 도트 에디터에서 수정 → `pack.mcmeta` · `pack.png` · 텍스처 PNG(애니메이션이면 `.png.mcmeta`까지)를 올바른 폴더 구조로 담은 `.zip` 다운로드
- **쉐이더 제작**: 하늘·태양광·안개·물결·반사·흔들림·밝기/감마/채도를 슬라이더로 조절 → WebGL 실시간 미리보기 → Iris / OptiFine용 GLSL 쉐이더팩 `.zip` 다운로드
- **버전 대응**: 1.20 ~ 26.3 (24개 정식 버전). 버전만 고르면 `pack_format` 또는 `min_format`/`max_format`이 자동으로 들어갑니다.

## 기술 스택

| 구분 | 사용 |
|---|---|
| 프레임워크 | React 19 + Vite 8 + TypeScript 7 |
| 스타일 | Tailwind CSS 4 (`@tailwindcss/vite`), 다크 모드 중심 |
| 아이콘 | lucide-react |
| 라우팅 | react-router-dom 7 (`/`, `/studio`, `/guides`, `/pricing`) |
| 압축 | jszip (브라우저에서 즉시 .zip 생성), fflate (게임 파일 압축 해제·PNG 해석) |
| 미리보기 | WebGL1 복셀 레이캐스팅 (외부 3D 라이브러리 없음) |

Node.js 전용 모듈(`fs` 등)은 쓰지 않으며, PNG 읽기·쓰기도 직접 구현(`src/lib/pngDecode.ts`, `src/lib/png.ts`)해서 도트 색을 1:1로 보존합니다.

## 게임 원본 텍스처를 불러오는 방식

이 사이트에는 마인크래프트 파일이 **한 장도 들어 있지 않습니다.** 사용자가 버전을 고르면 브라우저가 직접:

1. `piston-meta.mojang.com` 에서 버전 정보를 받고
2. `piston-data.mojang.com` 의 해당 버전 클라이언트 jar 에서 **HTTP Range 요청으로 목록(중앙 디렉터리)과 텍스처 영역만** 받습니다 (1.21.11 기준 약 3.1MB, 전체 jar 는 30MB)
3. `resources.download.minecraft.net` 에서 한국어 이름(`ko_kr.json`)을 받습니다. 못 받으면 jar 안 영어 이름 + 내장 한국어 검색어 사전(`KO_SEARCH_TERMS`)으로 대체합니다.
4. 받은 텍스처는 IndexedDB 에 버전별로 보관(최근 3개)해서 다음부터는 바로 열립니다.

모장 서버들은 다른 사이트에서의 요청을 허용(CORS `*`)하고, 단일 구간 Range 헤더는 사전 요청 없이 보낼 수 있습니다. Range 가 막힌 환경이면 jar 전체를 진행률과 함께 받고, 인터넷이 막힌 환경이면 사용자가 `.minecraft/versions/<버전>/<버전>.jar` 를 직접 고를 수 있습니다.

## 폴더 구조

```
├─ index.html                 # 메타 태그, 폰트
├─ public/
│  ├─ _headers                # Cloudflare Pages 캐시/보안 헤더
│  ├─ favicon.svg
│  ├─ robots.txt, sitemap.xml # 배포 후 도메인만 바꿔 주세요
├─ src/
│  ├─ main.tsx, App.tsx       # 진입점, 라우터 (스튜디오는 지연 로딩)
│  ├─ index.css               # Tailwind 테마 토큰, 공용 유틸리티
│  ├─ config/site.ts          # 사이트 이름·문구·주소
│  ├─ types/index.ts          # 핵심 타입
│  ├─ data/
│  │  ├─ versions.ts          # 버전 → 리소스팩 포맷 매핑
│  │  ├─ textureRules.ts      # 분류(무기·식량·블록…), 바이옴 틴트, 이름 꼬리말, 한국어 검색어 사전
│  │  ├─ shaderPresets.ts     # 쉐이더 기본값·프리셋·슬라이더 범위
│  │  └─ palettes.ts
│  ├─ lib/
│  │  ├─ packFormat.ts        # pack.mcmeta 생성, 버전 비교
│  │  ├─ resourcePackBuilder.ts  # JSZip 리소스팩 빌더
│  │  ├─ shaderTemplates.ts   # OptiFine/Iris GLSL 템플릿 + 매크로 주입
│  │  ├─ shaderPackBuilder.ts # JSZip 쉐이더팩 빌더
│  │  ├─ previewShader.ts     # WebGL 미리보기 셰이더
│  │  ├─ vanilla/             # 모장 서버 접근, Range 읽기, zip 목록·압축 해제, 캐시, 텍스처 목록 생성
│  │  ├─ png.ts, pngDecode.ts, pixels.ts, packIcon.ts, canvasDraw.ts, search.ts, download.ts
│  ├─ hooks/                  # 스튜디오 상태(실행 취소/다시 실행 포함), 로컬 저장
│  ├─ components/
│  │  ├─ layout/              # 헤더, 푸터, 레이아웃
│  │  ├─ ui/                  # 슬라이더, 토글, 색 입력, 알림 등
│  │  └─ studio/
│  │     ├─ VersionSelect.tsx
│  │     ├─ resource/         # 텍스처 검색, 픽셀 캔버스, 도구 막대, 팔레트, 미리보기, 다운로드
│  │     └─ shader/           # WebGL 미리보기, 옵션 패널, 쉐이더 탭
│  └─ pages/                  # 홈, 스튜디오, 가이드, 멤버십, 404
```

## 로컬 실행

```bash
npm install
npm run dev       # 개발 서버
npm run build     # 타입 검사 + 정적 빌드 (dist/)
npm run preview   # 빌드 결과 미리보기
```

Node.js 22.12 이상이 필요합니다 (`.nvmrc`).

## 배포 전 설정 (애드센스 심사 대비)

`src/config/site.ts` 한 곳만 채우면 됩니다.

| 항목 | 설명 |
|---|---|
| `url` | 실제 도메인 (끝에 `/` 없이). 정규 주소·`sitemap.xml`·`robots.txt`에 쓰입니다. |
| `contactEmail` | 문의 페이지·개인정보처리방침에 표시할 이메일 |
| `operator` | 운영자 표시 이름 |
| `adsenseClient` | 애드센스 게시자 ID(`ca-pub-…`). 넣으면 모든 페이지 `<head>`에 애드센스 코드, 사이트 최상위에 `ads.txt`가 자동 생성됩니다. |
| `showMembership` | 멤버십(준비 중) 페이지 노출 여부. 심사 중에는 `false` 권장 |

`npm run build` 는 마지막에 `scripts/prerender.mjs` 로 모든 주소(홈, 스튜디오, 가이드 목록·글 16편, 소개, 문의, 개인정보처리방침, 이용약관)를 **내용이 채워진 HTML**로 미리 만들고, 진짜 404 응답용 `404.html`, `sitemap.xml`, `robots.txt`(+`ads.txt`)를 생성합니다. 설정이 비어 있으면 빌드 끝에 경고가 표시됩니다.

가이드 글은 `src/data/articles.ts` 에 있습니다. 글을 추가하면 목록·정적 페이지·sitemap 에 자동으로 반영됩니다.

## Cloudflare Pages 배포

1. Cloudflare 대시보드 → Workers & Pages → 만들기 → Pages → 이 저장소 연결
2. 빌드 설정
   - 프레임워크 프리셋: `Vite` (또는 없음)
   - 빌드 명령: `npm run build`
   - 빌드 출력 디렉터리: `dist`
   - 환경 변수(필요 시): `NODE_VERSION = 22`
3. 배포 후 `src/config/site.ts`의 `url`, `public/robots.txt`, `public/sitemap.xml`의 주소를 실제 도메인으로 바꿔 다시 배포

모든 주소가 `studio.html`, `guides/<글>.html` 같은 정적 파일로 만들어지므로 Cloudflare Pages가 `/studio`, `/guides/<글>` 주소에 해당 파일을 그대로 보냅니다. 없는 주소에는 `404.html`이 404 상태 코드와 함께 나갑니다. 새 페이지(경로)를 추가할 때는 `src/seo/pages.ts` 의 `allRoutes()`에도 넣어 주세요.

## 데이터 확장 방법

- **새 마인크래프트 버전**: `src/data/versions.ts` 배열 맨 앞에 한 줄 추가. 포맷 값은 클라이언트 jar 안 `version.json`의 `pack_version` 값입니다.
- **텍스처 목록**: 게임 파일에서 자동으로 만들어지므로 손댈 필요가 없습니다. 분류나 한국어 검색어를 바꾸려면 `src/data/textureRules.ts` 를 고칩니다.
- **새 쉐이더 프리셋**: `src/data/shaderPresets.ts`의 `SHADER_PRESETS`에 추가합니다.

## 생성되는 파일

**리소스팩 .zip**
```
pack.mcmeta      # 1.21.8 이하: {"pack":{"pack_format":N,...}}
                 # 1.21.9 이상: {"pack":{"min_format":N 또는 [N,minor],"max_format":N,...}}
pack.png         # 128×128, 수정한 텍스처로 자동 생성
README.txt
assets/minecraft/textures/item/*.png
assets/minecraft/textures/block/*.png (+ 애니메이션이면 원본 .png.mcmeta)
assets/minecraft/textures/gui/sprites/hud/*.png   # 1.20.2 이상 (1.20.1 이하는 gui/icons.png 한 장)
```

**쉐이더팩 .zip** (`shaders/` 폴더가 zip 바로 아래)
```
shaders/lib/settings.glsl     # 사용자 값이 #define 매크로로 주입됨 (게임 안 옵션 화면에서도 조절 가능)
shaders/lib/common.glsl
shaders/gbuffers_terrain.vsh/.fsh   # 풀·나뭇잎 흔들림, 햇빛 색감
shaders/gbuffers_water.vsh/.fsh     # 물결, 반사, 물 색
shaders/gbuffers_skybasic.vsh/.fsh  # 낮/밤 하늘
shaders/composite.vsh/.fsh          # 거리 안개 (world-1, world1 은 네더/엔드용)
shaders/final.vsh/.fsh              # 밝기·감마·채도
shaders/block.properties, shaders.properties, lang/ko_kr.lang, lang/en_us.lang
```

## 알려진 한계

- 쉐이더팩 GLSL은 `#version 120` 호환 프로필로 작성했지만, 실제 게임(Iris/OptiFine)에서의 동작 확인은 아직 하지 않았습니다. 배포 전에 실제 게임에서 한 번 켜 보는 것을 권장합니다.
- 미리보기는 근사치이며 실제 게임 화면과 조금 다를 수 있습니다.
- 작업 내용은 브라우저 로컬 저장소에만 저장됩니다.
- 한국어 이름 파일 서버(`resources.download.minecraft.net`)의 브라우저 접근 허용 여부는 개발 환경에서 확인하지 못했습니다. 못 받으면 영어 이름으로 표시되고 한국어 검색은 내장 사전으로 동작합니다.

## 저작권 / 상표

이 저장소와 배포되는 사이트에는 마인크래프트 원본 텍스처가 포함되어 있지 않으며, 사용자의 브라우저가 모장 공식 서버에서 직접 받습니다. 원본 텍스처를 고친 리소스팩을 공개 배포할 때는 Minecraft 이용 약관을 확인하세요.
Minecraft는 Mojang Studios의 상표이며, 이 프로젝트는 Mojang Studios 또는 Microsoft와 관련이 없습니다.
