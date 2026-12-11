# 신규 유료 iPhone 앱 출시 준비 — 2026-12-10

## 확정 상품 정보 및 등록 결과

- 앱 이름: **Trap Zero**
- Bundle ID: **com.interest.trapzero**
- 미국 기준 가격: **US$3.99**
- Apple Developer Team: **INTEREST LLC. / 79978S7426** (개발자 포털에서 확인)
- App Store Connect Apple ID: **6845420287**
- SKU: `trapzero-ios` (이번 신규 등록에 사용)
- 기본 언어: 영어(미국) (이번 등록 시 선택; 추가 현지화는 후속 작업)
- 유료 계약: 소유자가 완료했다고 확인. 계약·은행·세금 화면은 별도 재검토하지 않음.
- 신규 Explicit App ID 등록 및 신규 iOS 앱 1.0 생성 완료. 상태는 제출 준비 중.
- App Store Connect 가격을 저장한 뒤 현재 가격 화면에서 미국 $3.99 확인.
- 다른 지역은 Apple 자동 환산 가격 사용. 이번 표시값: 한국 ₩6,600, 일본 ¥600.
- 판매 국가 선택은 아직 수행하지 않음. 가격 등록은 앱 출시 또는 심사 제출이 아니다.
- 기존 앱, 기존 TestFlight 그룹, 기존 앱의 인증·서비스 설정은 변경하지 않음.

[신규 앱](https://appstoreconnect.apple.com/apps/6845420287/distribution/ios/version/inflight) ·
[가격 설정](https://appstoreconnect.apple.com/apps/6845420287/distribution/pricing)

## 소스 기준

- 원격: https://github.com/jheoninte/2.5d-runner-t
- 기본 브랜치: `codex/foundation`
- 동기화 커밋: `3c1c14f8a92977dfad685a79a5ed683ca9836914`
- 활성 구현: Phaser + Three.js / TypeScript / Vite, 150 스테이지.
- Godot는 보관된 실험이며 현재 출시 기준이 아니다.
- 기존 앱의 Bundle ID, 서비스 설정, 사용자 데이터, TestFlight 그룹을 재사용하지 않는다.

## 확인한 개발 환경

- Xcode 27.2 (27B52), iOS 및 Simulator SDK 27.2 설치됨.
- Node 26.13.1 / npm 11.20.0에서 이번 로컬 점검 진행. 저장소 권장 환경은 Node 22 LTS이다.
- `npm ci` 성공, 설치 시 npm audit 취약점 0건. 이는 제품 전체의 보안 인증을 의미하지 않는다.
- Capacitor 9.1.1 / SPM iOS 프로젝트와 서명된 iPhone Archive를 생성했다. 실제 iPhone 검증은 아직 없다.

## 이번 소스 검증 결과

- `npm run typecheck`: 성공.
- `npm test`: 65개 통과, 실패 0개.
- `npm run solve`: 첫 스테이지 초기 상태 재생 성공, 214 ticks / 43 actions.
- `npm run build`: 성공. JS 2,757.11 kB / gzip 687.10 kB,
  기존 500 kB 초과 청크 경고가 남아 있다.
- Node 26 실행 시 localStorage 관련 ExperimentalWarning이 출력되었다.
- 브라우저 실행, iOS Simulator 및 실제 iPhone 테스트는 이번 점검에서 수행하지 않았다.
- 원격 대비 커밋 차이 0/0. 이 준비 문서만 로컬 추가했으며 커밋·푸시는 하지 않았다.

## 권장 진행 방향 — 구현 전 제안

현재 승인된 웹 게임을 유지하고 로컬 번들 기반 iOS 호스트로 패키징하는 경로를 권장한다.
호스트 기술은 아직 선택·구현하지 않았다. Capacitor 또는 직접 작성한 WKWebView 호스트를
검토할 수 있다. 엔진 재작성은 현재 승인된 외형과 동작의 재검증 범위를 크게 늘린다.

앱에는 게임 리소스를 포함하고 서버 없이 실행되도록 한다. 가로 화면, 안전 영역,
멀티터치, 오디오 시작/중단/복귀, 백그라운드 정지, 저장 유지 및 WebGL 컨텍스트 복구를
iPhone에서 검증해야 한다. 단순 웹 호스트라는 이유만으로 심사 승인이 보장되지 않는다.

## 출시 전 필수 작업

- [x] 신규 상품명, 독립 Bundle ID, Apple Developer Team 확정.
- [x] 미국 기준 US$3.99 가격 설정. 과거 약 30,000원 목표는 이번 지시로 대체.
- [ ] 판매 국가 확정 및 사용 가능 여부 설정.
- [x] Capacitor SPM iOS 프로젝트 작성.
- [x] 독립 저장 키 trapzero.save.v1, Release 1.0 / 2026121001 구성.
- [x] 소유자 제공 타이틀·로고·iOS 아이콘과 Launch 화면 적용. 타이틀 플레이·설정·로컬 기록 버튼 검증.
- [ ] 접근성 및 라이선스 고지 최종 출시 검수.
- [ ] 개인정보 처리방침 URL, 지원 URL, 개인정보 응답 및 필요한 privacy manifest 검토.
- [ ] 음악·폰트·아트의 상업적 배포 권리와 최종 아트 승인 확인.
- [ ] 실기기에서 150개 스테이지, 터치, 화면 비율, 저장, 복귀, 오디오 검증.
- [ ] 최저 지원 iPhone에서 프레임 시간, 메모리, 발열, 장시간 플레이 측정.
- [x] 신규 App Store Connect 앱 생성.
- [ ] 계약·세금·은행 정보 최종 제출 가능 상태 확인 (유료 계약은 소유자 완료 확인).
- [ ] 연령 등급, 수출 규정 응답, 설명, 키워드, 스크린샷, 심사 메모 준비.
- [ ] 서명된 Archive 검증 및 새 앱으로 TestFlight 배포 후 사용자 검수.
- [ ] 검증 결과와 최종 상품 정보를 확인한 뒤 심사 제출.

이번 후속 작업에서는 App ID·앱 생성 및 가격 설정을 수행했다.
업로드, 계약 수락, 심사 제출 및 실제 출시는 수행하지 않았다.

## 다음 iOS 작업의 시작점

현재 `.xcodeproj` / `.xcworkspace`가 없다. Swift 6.4.2 사용 가능.
`xcode-project-setup` 스킬은 빈 디렉터리에서 Xcode 프로젝트를 소유자가 먼저 만들도록 요구한다.
프로젝트 생성값은 다음과 같다.

- iOS → App, Product Name `TrapZero`, Swift / SwiftUI, Storage None.
- Team `INTEREST LLC.`, Organization Identifier `com.interest`.
- 결과 Bundle ID `com.interest.trapzero` 확인.
- 저장 위치: 이 저장소의 `ios/` 디렉터리. 별도 Git 저장소 생성 해제.

프로젝트가 준비되면 앱 표시 이름 `Trap Zero`, 로컬 게임 리소스 로딩,
가로 화면·안전 영역·멀티터치·앱 생명주기·독립 저장을 구성하고
Simulator 빌드 및 실행을 확인한다. 호스트 방식은 직접 WKWebView 또는 Capacitor를
검토하며, 현재 단계에서 새 런타임 의존성을 설치하거나 게임 동작을 변경하지 않았다.

## Apple 공식 기준

- [SDK 제출 요건](https://developer.apple.com/news/?id=ueeok6yw): 2026-04-28부터 iOS 26 SDK 이상.
- [앱 제출 안내](https://developer.apple.com/app-store/submitting/): 2027년 4월부터 iOS 27 SDK 이상 요구 예정. 실제 제출 시 다시 확인.
- [App Store Connect 절차](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-workflow): 유료 판매에는 Paid Apps Agreement 필요.
- [심사 지침](https://developer.apple.com/app-store/review/guidelines/): 완성도, 최소 기능, 개인정보 등 제출 전 검토.

웹 테스트 통과는 iOS 패키지, 실제 기기 성능 또는 App Review 통과의 증거가 아니다.

## 2026-12-10 iOS/Firebase 진행 결과

- 소유자가 Xcode 직접 생성과 TestFlight 전달까지 위임해 수동 생성 요구를 해제했다.
- Xcode 프로젝트: `ios/App/App.xcodeproj`; 설정: `ios/TrapZero.xcconfig`.
- Firebase 프로젝트 `trapzero`, iOS 앱 `1:929642174113:ios:a141f30cc5387695c802e0`.
- GA4 속성 `568958619`, iOS 스트림 `16520148337` 연결 확인.
- FirebaseAnalyticsCore 13.3.0, IDFA 지원 미연결. native Debug 로그의 수집 활성화·HTTP 204 업로드 및 콘솔 DebugView 이벤트 수신 확인. 임시 검증 이벤트 코드는 Release 전에 제거.
- 70개 단위 테스트 통과. 타입 검사·solver·프로덕션 빌드 통과.
- 실제 씬의 pause→replay 지표 보존 테스트, 데스크톱/휴대폰 타이틀 버튼·카피라이트 테스트 통과.
- 소프트웨어 SwiftShader 기반 브라우저 검사에서는 렌더가 매우 느려 클리어 패널 대기가 초과됐다. Mac Metal GPU를 사용한 전체 회귀 검사를 별도 수행한다. native iPhone 성능의 증거로 해석하지 않는다.
- 검토 결과 두 측정 오류(재시도 전 카운터 보존, saw/fake 사망 원인)를 수정했다. 녹화 종료 콜백 누락 시 게임 진행이 무한정 대기하지 않도록 1.5초 완료 fallback과 회귀 테스트 추가.
- 타이틀 이미지와 앱 아이콘은 소유자가 제공한 원본을 사용한다. 기록 버튼은 로컬 기록이며 기존 앱 Game Center와 연결하지 않는다.
- App Store Connect 신규 Owner 내부 그룹 생성, 소유자 계정 한 명만 추가. 자동 미래 빌드 배포는 해제.
- 실기기 성능, 컨트롤러, 공개 배포용 개인정보처리방침·스토어 개인정보 응답, 최종 에셋 권리는 출시 전 확인이 필요하다.
- 남은 작은 측정 개선: 설정/기록 모달을 닫은 직후 원래 화면의 screen_view를 다시 보내지 않으므로 다음 화면 이동 전 체류시간은 해당 모달에 귀속될 수 있다. 스테이지 시도 지표에는 영향이 없다.

最終ブラウザ検証 / 최종 브라우저 검증: Mac Metal GPU에서 기존 UI·키보드·클리어·메뉴 복귀·동시 터치·회전 안내를 포함한 13개 검사 통과, 브라우저/셰이더 관련 보고 오류 0건. Vite가 iOS 복사 산출물 변경으로 검사 중 페이지를 다시 로드하던 문제도 ios/.build watcher 제외로 수정했다.

TestFlight 업로드 결과: 1.0 (2026121001), Upload succeeded / EXPORT SUCCEEDED. Apple 처리 시작 확인. Owner 그룹에 빌드를 연결하기 전 Windows 작업 인수인계·소스 푸시 요청을 받았다. FirebaseAnalytics 및 GoogleAppMeasurement dSYM 누락 경고가 남아 있다.

## 가로 전체화면 출시 후보 — 2026-12-11

- iOS 프로젝트 버전은 `1.0 (2026121101)`이다. 이미 같은 번호 이상의 빌드를 업로드했다면 Xcode Archive 전에 빌드 번호를 높인다.
- 스마트폰 가로 화면은 전폭 카메라와 안전 영역 기준 터치 배치를 사용한다. 세 번째 지면 단은 고정 발판 아래의 렌더링이며 충돌이나 낙하 판정에 참여하지 않는다. 상단 구간은 캐릭터 높이에 맞춰 카메라가 따라간다.
- 프로덕션 빌드는 `stage`, `reviewLevel`, `preview`, `thumb` 쿼리로 개발 검수 화면을 열 수 없다. iOS용 번들은 맥에서 `npm ci` 후 `npm run ios:sync`로 브랜치의 최신 소스에서 다시 생성한다.
- 프로덕션 빌드와 자동 테스트 71개를 통과했다. Chromium에서 736×414, 844×390, 932×430 전폭 배치, 모의 안전 영역, 동시 터치, 상단 카메라 이동, 화면 회전 복귀와 3스테이지 클리어창을 검증했다.
- Xcode 서명 Archive와 실제 iPhone의 노치, 홈 인디케이터, 멀티터치, 복귀 및 성능은 이 후보로 확인한다.

## 발열 및 화면 자동 잠금 조정 — 2026-12-11

- 인게임 동영상 캡처·인코딩과 클립 저장 기능을 제거했다.
- iOS에서는 플레이 중에만 시스템 유휴 잠금을 막고, 일시정지·결과·메뉴·비활성 전환 때 해제한다. 밝기 값은 앱에서 설정하지 않는다.
- iOS 열 상태가 `serious` 또는 `critical`이면 Three.js 화면과 텍스처 업로드를 초당 약 30회로 제한한다. 일시정지 화면과 재도전 패널은 약 12회로 줄이며, 게임 시뮬레이션과 터치 입력의 갱신은 그대로다.
- 최저 지원 iPhone에서 지속 플레이 중 온도, 프레임 시간, 자동 잠금 및 열 보호 디밍을 다시 확인한다.

## App Store 심사 접수 — 2026-12-11

- 기존 2026121001~2026121103은 `testFlightInternalTestingOnly=true`로 업로드되어 App Store 빌드 선택에서 비활성화됐다. `ios/ExportOptions.plist`를 false로 수정했다. 이후 출시 후보는 내부 전용 제한 없이 업로드한다.
- 재검증: 타입 검사, 일반 테스트 69개 + 업적 테스트 2개, original-01 solver, 프로덕션 빌드, Capacitor sync, iOS 서명 Archive 및 업로드 성공.
- 출시용 1.0 (2026121104)은 선택 가능한 빌드로 확인하고 버전 1.0에 연결했다. 미국 가격 $3.99와 175개 판매 지역 설정을 확인했다.
- App Store 개인정보 라벨의 수집 없음 선언을 Firebase Analytics에 맞게 수정: 기기 ID, 제품 상호작용, 대략적인 위치; 분석 목적, 사용자 연결, 추적 없음. 기존 소유자 지정 개인정보처리방침 URL은 유지했다.
- 서버에서 업로드 미완료로 판정된 업적 현지화 이미지를 다시 연결한 후 검증을 통과했다.
- 앱 버전 1개 + Game Center 업적 12개가 모두 심사 대기 중임을 확인했다. 제출 시각: 2026-12-11 22:31 JST. 제출 ID: 37a2e51b-edf0-4d39-9e2d-1e1447937381.
- 승인 후 자동 출시 설정. 현재 심사 접수 완료이며 공개 판매 시작 또는 심사 승인을 의미하지 않는다.
- 업로드는 성공했으나 기존 FirebaseAnalytics/GoogleAppMeasurement dSYM 경고는 남아 있다.
