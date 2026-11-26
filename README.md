# 픽셀포지 스튜디오 (PixelForge Studio)

브라우저 안에서만 동작하는 **마인크래프트(자바 에디션) 리소스팩 & 쉐이더팩 제작 웹사이트**입니다.
백엔드 서버 없이 정적 파일만으로 동작하므로 Cloudflare Pages 무료 요금제에 그대로 배포할 수 있습니다.

- **리소스팩 제작**: 36종 내장 텍스처(무기/도구 · 블록 · 식량 · GUI/아이콘)를 한글·영어·초성으로 검색 → 16×16(또는 32×32 HD) 도트 에디터에서 수정 → `pack.mcmeta` · `pack.png` · 텍스처 PNG를 올바른 폴더 구조로 담은 `.zip` 다운로드
- **쉐이더 제작**: 하늘·태양광·안개·물결·반사·흔들림·밝기/감마/채도를 슬라이더로 조절 → WebGL 실시간 미리보기 → Iris / OptiFine용 GLSL 쉐이더팩 `.zip` 다운로드
- **버전 대응**: 1.20 ~ 26.3 (24개 정식 버전). 버전만 고르면 `pack_format` 또는 `min_format`/`max_format`이 자동으로 들어갑니다.

## 기술 스택

| 구분 | 사용 |
|---|---|
| 프레임워크 | React 19 + Vite 8 + TypeScript 7 |
| 스타일 | Tailwind CSS 4 (`@tailwindcss/vite`), 다크 모드 중심 |
| 아이콘 | lucide-react |
| 라우팅 | react-router-dom 7 (`/`, `/studio`, `/guides`, `/pricing`) |
| 압축 | jszip (브라우저에서 즉시 .zip 생성) |
| 미리보기 | WebGL1 복셀 레이캐스팅 (외부 3D 라이브러리 없음) |

Node.js 전용 모듈(`fs` 등)은 쓰지 않으며, PNG 인코딩도 직접 구현(`src/lib/png.ts`)해서 도트 색을 1:1로 보존합니다.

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
│  │  ├─ pixelMaps.ts         # 자체 제작 스타터 도트 (글자 픽셀맵)
│  │  ├─ textureCatalog.ts    # 검색용 이름/키워드 + 실제 경로 + 도트 연결
│  │  ├─ shaderPresets.ts     # 쉐이더 기본값·프리셋·슬라이더 범위
│  │  └─ palettes.ts
│  ├─ lib/
│  │  ├─ packFormat.ts        # pack.mcmeta 생성, 버전 비교
│  │  ├─ resourcePackBuilder.ts  # JSZip 리소스팩 빌더
│  │  ├─ shaderTemplates.ts   # OptiFine/Iris GLSL 템플릿 + 매크로 주입
│  │  ├─ shaderPackBuilder.ts # JSZip 쉐이더팩 빌더
│  │  ├─ previewShader.ts     # WebGL 미리보기 셰이더
│  │  ├─ png.ts, pixels.ts, packIcon.ts, canvasDraw.ts, search.ts, download.ts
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

## Cloudflare Pages 배포

1. Cloudflare 대시보드 → Workers & Pages → 만들기 → Pages → 이 저장소 연결
2. 빌드 설정
   - 프레임워크 프리셋: `Vite` (또는 없음)
   - 빌드 명령: `npm run build`
   - 빌드 출력 디렉터리: `dist`
   - 환경 변수(필요 시): `NODE_VERSION = 22`
3. 배포 후 `src/config/site.ts`의 `url`, `public/robots.txt`, `public/sitemap.xml`의 주소를 실제 도메인으로 바꿔 다시 배포

`dist/`에 최상위 `404.html`이 없으므로 Cloudflare Pages가 자동으로 SPA 방식(모든 경로 → `index.html`)으로 서비스합니다. 그래서 `/studio`, `/guides` 같은 주소로 바로 들어가도 동작하며, 별도 `_redirects` 파일이 필요 없습니다.

## 데이터 확장 방법

- **새 마인크래프트 버전**: `src/data/versions.ts` 배열 맨 앞에 한 줄 추가. 포맷 값은 클라이언트 jar 안 `version.json`의 `pack_version` 값입니다.
- **새 텍스처**: `src/data/pixelMaps.ts`에 글자 픽셀맵을 추가하고 `src/data/textureCatalog.ts`의 `ENTRIES`에 이름·카테고리·경로를 추가합니다.
- **새 쉐이더 프리셋**: `src/data/shaderPresets.ts`의 `SHADER_PRESETS`에 추가합니다.

## 생성되는 파일

**리소스팩 .zip**
```
pack.mcmeta      # 1.21.8 이하: {"pack":{"pack_format":N,...}}
                 # 1.21.9 이상: {"pack":{"min_format":N 또는 [N,minor],"max_format":N,...}}
pack.png         # 128×128, 수정한 텍스처로 자동 생성
README.txt
assets/minecraft/textures/item/*.png
assets/minecraft/textures/block/*.png
assets/minecraft/textures/gui/sprites/hud/*.png   # 1.20.2 이상에서만 포함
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

## 저작권 / 상표

스타터 도트는 모두 이 프로젝트에서 직접 그린 것이며 마인크래프트 원본 텍스처를 포함하지 않습니다.
Minecraft는 Mojang Studios의 상표이며, 이 프로젝트는 Mojang Studios 또는 Microsoft와 관련이 없습니다.
