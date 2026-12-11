# Trap Zero Game Center 업적

독립 앱 `com.interest.trapzero`의 App Store Connect Game Center에 아래 ID로 12개를 등록한다. 전부 한 번 달성하는 업적이며 총 350점이다. 다음 한국어·영어 문구를 업적 이름과 설명의 기준으로 사용한다.

| ID | 한국어 / English | 달성 조건 / Requirement | 점수 | 숨김 |
| --- | --- | --- | ---: | --- |
| clear_5 | 첫 장의 끝 / First Chapter | 서로 다른 5개 스테이지를 클리어하세요. / Clear 5 different stages. | 5 | 아니요 |
| clear_50 | 깊은 곳으로 / Into the Depths | 서로 다른 50개 스테이지를 클리어하세요. / Clear 50 different stages. | 15 | 아니요 |
| clear_100 | 백 번째 출구 / The Hundredth Exit | 서로 다른 100개 스테이지를 클리어하세요. / Clear 100 different stages. | 25 | 아니요 |
| clear_150 | 마지막 출구 / The Final Exit | 150개 스테이지를 모두 클리어하세요. / Clear all 150 stages. | 50 | 아니요 |
| spring_escape | 한 번 더 높이 / Spring to Safety | 스프링을 타고 같은 시도에서 탈출하세요. / Use a spring and escape on the same attempt. | 10 | 아니요 |
| key_escape | 열쇠를 손에 / Key in Hand | 열쇠를 얻고 같은 시도에서 탈출하세요. / Collect a key and escape on the same attempt. | 10 | 아니요 |
| gravity_escape | 뒤집힌 세계 / Upside Down | 중력이 뒤집힌 뒤 같은 시도에서 탈출하세요. / Reverse gravity and escape on the same attempt. | 15 | 예 |
| portal_escape | 지름길 / The Shortcut | 포털을 통과하고 같은 시도에서 탈출하세요. / Use a portal and escape on the same attempt. | 15 | 예 |
| catch_exit | 잡았다! / Caught You! | 도망가는 출구를 따라잡아 탈출하세요. / Catch a fleeing exit and escape. | 20 | 예 |
| see_through_exit | 간파 / See Through the Trick | 가짜 출구가 있는 방에서 사망 0회로 진짜 출구를 찾으세요. / Clear a room with a fake exit with zero deaths. | 25 | 예 |
| clean_25 | 빈틈없이 / Clean Getaway | 서로 다른 25개 스테이지의 최저 사망 기록을 0으로 만드세요. / Record a zero-death clear in 25 different stages. | 60 | 아니요 |
| clean_150 | 완벽한 탈출 / Perfect Escape | 150개 스테이지 모두에서 최저 사망 기록 0을 달성하세요. / Record a zero-death clear in all 150 stages. | 100 | 아니요 |

기존 저장의 스테이지별 최저 사망 기록에서 진행 및 무사망 업적을 복원한다. 기믹 업적은 업데이트 후 플레이에서 획득한다. 무사망 두 업적은 각 스테이지의 최고 기록을 모아서 판정하므로 전체 캠페인을 연속으로 플레이할 필요가 없다. 게임은 잠금 해제를 기기에 저장하고, 인증된 계정에서는 메뉴 진입·클리어·Game Center 열기 때 보고를 재시도한다.

App Store Connect에서 독립 앱의 Game Center를 활성화하고 위 ID, 표시 언어, 점수, 숨김 상태를 등록한다. 출시 자산에서 업적 이미지가 준비되면 연결한다. 새 서명 프로필을 사용하는 iPhone 빌드에서 설정 → Game Center로 로그인, 숨김 업적, 오프라인 획득 후 재접속, 중복 보고, 기존 저장 복원을 확인한다.

## 맥북에서 재개

```sh
git fetch origin
git switch --track origin/codex/trapzero-game-center
npm ci
node --import tsx --test tools/achievements.test.ts
npm run ios:sync
npm run ios:open
```

기존 로컬 브랜치가 있으면 `git switch codex/trapzero-game-center` 후 `git pull --ff-only`를 실행한다. 처음 Xcode에서 빌드할 때 Firebase 설정 파일이 필요하면 [Windows 인수인계 문서](WINDOWS_HANDOFF.md#ios와-firebase)의 독립 앱용 복원 절차를 따른다.

1. Apple Developer의 `com.interest.trapzero` App ID에서 Game Center를 활성화한다. Xcode의 **App → Signing & Capabilities**에서 해당 팀과 Bundle ID를 확인하고 Game Center 및 자동 서명으로 프로비저닝 프로파일을 갱신한다.
2. [Trap Zero App Store Connect](https://appstoreconnect.apple.com/apps/6845420287)에서 Game Center 업적 12개를 위 표대로 등록한다. 숨김 4개, 점수 합계 350점, 한국어와 영어 현지화, 업적 이미지를 확인한다. 첫 출시 버전의 Game Center 심사 항목에 업적을 포함한다.
3. Xcode에서 실제 iPhone을 선택해 실행한다. **설정 → Game Center**에서 로그인 취소 후 다시 열기, 로그인 후 업적 목록 표시, 클리어 5개 달성 후 서버 표시를 확인한다.
4. 기기에서 오프라인으로 미획득 업적을 달성한 뒤 앱을 종료한다. 연결을 복구하고 앱을 다시 실행해 메뉴로 돌아간 뒤 Game Center 목록을 열고 달성 반영을 확인한다. 메뉴 재진입과 동일 스테이지 재클리어로 중복 반영 여부를 확인한다. 숨김 업적은 새 테스트 계정에서 해금 전후를 확인한다.
5. 위 케이스와 서명된 Archive가 통과하면 현재 App Store Connect의 최대 업로드 빌드 번호보다 높은 번호로 올려 이 앱의 TestFlight에서 확인한다. 기기·iOS·빌드 번호와 결과를 출시 준비 문서에 기록한다.

### 업적 이미지

App Store Connect에서 각 업적 ID와 파일명이 같은 [PNG](../art/game-center/)를 해당 업적에 연결한다. 12개 모두 1024 × 1024 RGB다. 이 저장소에서 새로 만든 기하 도형으로, Trap Zero의 어두운 동굴 바탕과 발광 장치 색을 사용했다. 진행은 민트색 숫자, 무사망은 금색 숫자와 체크, 기믹은 각 장치를 나타내는 도형으로 구분했다. 업적 설명은 이미지 밖에서 현지화한다.
