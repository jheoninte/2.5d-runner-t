# Trap Zero — Windows 작업 인수인계

## 소스와 실행

GitHub 기본 브랜치는 `codex/foundation`이다. 이번 작업은 `codex/trapzero-ios`에서도 보관한다.
Node.js 22 LTS와 npm 10 이상을 사용한다. PowerShell에서:

```powershell
git clone --branch codex/foundation https://github.com/jheoninte/2.5d-runner-t.git
cd 2.5d-runner-t
npm ci
npm run dev -- --port 5190
```

이미 내려받은 저장소라면 로컬 변경을 보존한 뒤 `git switch codex/foundation`, `git pull --ff-only`로 동기화한다.
[로컬 실행 화면](http://127.0.0.1:5190/)을 브라우저에서 연다. `index.html`을 파일로 직접 열지 않는다.
새 타이틀에서 플레이 버튼을 누르면 기존 150개 스테이지 선택 화면으로 이동한다.

```powershell
npm run typecheck
npm test
npm run solve
npm run build
npx playwright install chromium
$env:GAME_URL = 'http://127.0.0.1:5190'
npm run test:title
npm run test:analytics
npm run test:browser
```

브라우저 검사는 dev 서버를 별도 터미널에 실행한 상태에서 수행한다. Windows 자체에서는 아직 검증하지 않았다.
Mac에서는 Metal GPU를 지정해 전체 브라우저 검사 13개가 통과했다. SwiftShader 소프트웨어 렌더링으로는 무거운 3D 씬에서 프레임·타이머가 느려져 시간 초과가 발생했다.

## 현재 구현

- 제품: Trap Zero / com.interest.trapzero / US$3.99.
- Phaser + Three.js 활성 런타임과 150개 스테이지를 유지한다. Godot는 보관된 비활성 실험이다.
- 제공된 배경·로고는 `public/art/title/trapzero-*.png`, 제공된 iOS 아이콘은 `ios/App/App/Assets.xcassets/AppIcon.appiconset/`에 있다. 원본 아이콘 ZIP과 PNG는 `art/source/`에 보관한다.
- 타이틀의 플레이·설정·기록 버튼은 실제 UI이다. 기록은 로컬 저장값을 표시하며 기존 앱 Game Center와 연결하지 않는다.
- 하단 저작권: `Interest LLC. & COMINO Inc. All Rights Reserved.`
- 저장 키: `trapzero.save.v1`. 기존 앱 및 이전 preview 저장 데이터는 가져오지 않는다.
- Firebase Analytics는 native iOS에서만 전송한다. 브라우저 미리보기는 Firebase 설정이나 API 키 없이 실행된다.
- 물리·맵은 이번 작업에서 바꾸지 않았다. `src/core`가 규칙의 유일한 기준이다.

## 최적화 시작점

1. 실제 GPU와 소프트웨어 렌더링을 구분해서 프레임 시간을 측정한다. 테스트용 SwiftShader의 낮은 FPS를 실제 iPhone 성능으로 일반화하지 않는다.
2. `src/render/neon-stage-art.ts`의 Three.js → 2D transfer canvas → Phaser 경로에서 readback/복사 비용을 측정한다.
3. `src/render/presentation.ts`의 high/balanced 설정, shadow maps, bloom, local lights와 particle pool 비용을 비교한다. 먼저 측정하고 시각 효과별 비용을 분리한다.
4. 씬 전환 후 geometry/material/texture와 renderer dispose 여부, 여러 스테이지 왕복 후 메모리 증가를 확인한다.
5. 브라우저 JS 청크는 약 2.77 MB / gzip 691 KB이며 기존 500 KB 청크 경고가 남아 있다. 동적 import와 미사용 보관 자산의 배포 제외는 별도 검토 대상이다.

게임 규칙·충돌·타이밍을 바꾸어 렌더 성능 문제를 숨기지 않는다. 변경 후 타입 검사·전체 테스트·solver·build와 실제 브라우저 검증을 수행한다.

## iOS와 Firebase

iOS 빌드·서명·업로드는 macOS와 Xcode가 필요하다. Windows에서는 웹 코드와 자산을 작업하고 Mac에서 다시 `npm ci`, `npm run ios:sync` 후 빌드한다.

- Xcode 프로젝트: `ios/App/App.xcodeproj`; 설정: `ios/TrapZero.xcconfig`.
- Firebase 프로젝트: `trapzero`; GA4 속성: `568958619`.
- Firebase iOS 앱: `1:929642174113:ios:a141f30cc5387695c802e0`.
- GoogleService-Info.plist는 Git에서 제외했다. 새 Mac에서는 아래 명령으로 내려받는다. 기존 파일이 있으면 다른 출력 경로를 사용한 뒤 교체한다.

```sh
npx -y firebase-tools@latest login
npx -y firebase-tools@latest apps:sdkconfig IOS 1:929642174113:ios:a141f30cc5387695c802e0 --project trapzero --out ios/App/App/GoogleService-Info.plist
npm run ios:sync
```

`CapApp-SPM/symlinks/capacitor-ios`는 node_modules를 가리키는 상대 심볼릭 링크다. Windows에서 일반 텍스트 링크로 체크아웃되더라도 웹 실행에는 사용하지 않는다. Mac에서 iOS 작업을 재개할 때 `cap sync ios`로 재생성한다.

## 배포 상태

- App Store Connect 신규 앱 ID: `6845420287`.
- 1.0 (2026121001) 서명 Archive 및 TestFlight 업로드 성공. 업로드 도구에서 처리 시작까지 확인했다.
- Owner 내부 그룹과 소유자 계정 한 명을 등록했다. 빌드의 처리 완료 및 그룹 연결은 업로드 이후 확인할 항목이다.
- Firebase native screen_view 및 검증 이벤트의 HTTP 204 업로드, 콘솔 DebugView 수신을 확인했다. 임시 검증 이벤트 코드는 배포 전에 제거했다.
- FirebaseAnalytics/GoogleAppMeasurement 바이너리의 dSYM 누락 경고가 있었지만 업로드는 성공했다. 해당 SDK 내부 크래시의 심볼화에는 제약이 있다.
- 실제 iPhone 성능·컨트롤러 검증, 최종 개인정보처리방침/스토어 응답과 공개 심사 제출은 완료되지 않았다.
- 작은 후속 측정 항목: 설정/기록 모달 종료 시 underlying screen_view 복원. 스테이지 시작·종료 집계에는 영향이 없다.

[App Store Connect](https://appstoreconnect.apple.com/apps/6845420287/testflight) · [Firebase DebugView](https://console.firebase.google.com/project/trapzero/analytics/debugview)

## 저장소에 넣지 않는 항목

node_modules, dist, artifacts, Archive/IPA, 실제 기기·브라우저 캡처, 인증서·프로비저닝 프로파일·개인 키, 계정 자격증명과 Firebase 로컬 설정은 제외한다. GitHub에는 재현 가능한 소스·설정·테스트·선택된 자산을 올린다.

## 푸시 직전 검증

70개 단위 테스트, 타입 검사, 프로덕션 빌드가 통과했다. Git에 넣을 파일만 별도 빈 폴더로 추출해 새 npm ci와 프로덕션 빌드를 다시 성공시켰다. 해당 폴더에는 기존 node_modules, Firebase plist 또는 로컬 산출물이 없었다. 이 검증은 macOS에서 수행했으며 Windows 실기동 확인을 대신하지 않는다.

## 최신 인수인계 — 2026-12-11

이 절은 위의 초기 배포 기록보다 우선한다. 최신 소스는 `codex/trapzero-game-center`이며 이번 인수인계에서 기본 브랜치 `codex/foundation`에도 반영한다.

- Windows 최신 작업 커밋: `3b0310b`. 애니메이션 타이틀, 새 BGM, 모바일 전폭·안전 영역·카메라, 녹화 제거, 열 상태에 따른 렌더 주기 및 유휴 잠금 제어를 포함한다.
- Game Center 명세: [GAME_CENTER_ACHIEVEMENTS.md](GAME_CENTER_ACHIEVEMENTS.md). 독립 앱의 업적 12개를 App Store Connect에 등록했다. 총 350점, 숨김 4개, 모두 단회 달성, 한국어·영어 문구 및 업적 PNG를 연결했다. 공개 출시 심사는 아직 제출하지 않았다.
- GameKit Capacitor 플러그인과 로컬 획득·재보고 코드는 소스에 포함된다. 서명된 Archive에서 `com.apple.developer.game-center=true`를 확인했다. 타이틀의 업적 기능은 이 독립 앱의 Game Center를 사용한다.
- 최신 배포: **1.0 (2026121103)**. TestFlight 처리 완료 후 **Owner** 내부 그룹(소유자 1명)에 연결했고 **테스트 중** 상태를 확인했다. 다음 업로드는 이보다 높은 빌드 번호를 사용한다. 저장된 Xcode 설정의 번호와 실제 업로드 번호가 다를 수 있으므로 Archive 시 명시한다.
- macOS 검증: 일반 테스트 69개 + 업적 전용 테스트 2개, 타입 검사·solver·프로덕션 빌드·iOS 서명 Archive·업로드 통과. 브라우저 전체 진단 재실행은 18개 통과, 타이틀은 세 화면 크기에서 통과했다. 일시정지 직후 R 입력 대기는 앞선 실행에서 간헐적으로 시간 초과했다.
- 음향 수명 주기 검사는 기본 실행에서 통과했으나 Metal 실행에서는 빠른 비활성/활성 전환 후 같은 BGM 객체 유지 검사가 실패했다. 오디오 컨텍스트는 running으로 복귀하고 효과음은 정리됐다. 실제 iPhone에서 BGM 연속성과 복귀 동작을 확인해야 한다.
- 실제 Game Center 로그인·업적 획득·오프라인 재접속·계정 전환의 종단 검증은 실기기에서 남아 있다. 자동 테스트나 서버 등록 완료를 실기기 검증으로 해석하지 않는다.
- 공개 출시 전: 장시간 실기기 성능·발열·터치 확인, 스토어 스크린샷/설명/지원 URL/개인정보처리방침/연령 등급/수집 정보, 판매 국가·가격 확인 및 Game Center 업적 포함 심사 제출이 남아 있다.

추가 업적 테스트:

```powershell
node --import tsx --test tools/achievements.test.ts
```

Windows 작업을 시작할 때:

```powershell
git fetch origin
git switch codex/foundation
git pull --ff-only
npm ci
npm run dev -- --port 5190
```

## 출시 심사 인수인계 — 2026-12-11 22:31 JST

- 최신 출시 후보는 **1.0 (2026121104)**이며, 앱과 Game Center 업적 12개를 합친 13개 항목이 App Store **심사 대기 중**으로 접수됐다. 승인 후 자동 출시 설정이다. 상세 기록은 [APP_STORE_READINESS.md](APP_STORE_READINESS.md#app-store-심사-접수--2026-12-11)를 참조한다.
- `ios/ExportOptions.plist`의 `testFlightInternalTestingOnly`를 false로 수정했다. true로 올린 과거 빌드는 App Store 제출용으로 선택할 수 없다.
- 다음 업로드는 **2026121104보다 높은 빌드 번호**를 사용한다. 저장된 프로젝트 기본 번호는 이전 값이므로 Mac에서 Archive할 때 확인한다.
- App Store 개인정보 표시는 Firebase Analytics 수집에 맞춰 기기 ID·제품 상호작용·대략적인 위치, 분석 목적, 사용자 연결, 추적 없음으로 수정했다. 수집 없음으로 되돌리지 않는다.
- 이 커밋 이후 Windows에서 추가한 코드는 이미 심사 중인 2026121104에 자동 반영되지 않는다. 변경 사항을 출시하려면 Mac에서 새 빌드를 만들어 업로드하고 제출 대상을 갱신해야 한다.
