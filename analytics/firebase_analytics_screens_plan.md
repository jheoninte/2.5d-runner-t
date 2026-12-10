# Trap Zero measurement

Firebase project `trapzero`; GA4 property `568958619`; iOS stream `16520148337`.
Owner explicitly authorized Analytics on 2026-12-10, superseding the historical preview's no-analytics scope.

## Screens

| TaskID | Completed | Title | Description | File Path |
|---|---|---|---|---|
| 1 | [x] | Loading | Title cover | src/neon/scenes/TitleScene.ts |
| 2 | [x] | Menu | Level selection | src/neon/scenes/MenuScene.ts |
| 3 | [x] | Gameplay | Stage entry and resume | src/neon/scenes/GameScene.ts |
| 4 | [x] | Pause | Paused gameplay overlay | src/neon/scenes/GameScene.ts |
| 5 | [x] | Complete | Stage completion overlay | src/neon/scenes/GameScene.ts |
| 6 | [x] | Settings | Settings dialog | src/neon/settings.ts |
| 7 | [x] | Language | Language dialog | src/neon/settings.ts |
| 8 | [x] | Records | Local completion records | src/neon/settings.ts |

The native app has one WebView controller, so automatic UIViewController reporting is disabled.
Settings and language dialogs are tracked at the shared HTML modal boundary, after the duplicate-dialog guard.

## Events

`level_start`: first play input of an attempt, with stable `level_name` and numeric `level`.
`level_end`: success 1 for completion, 0 for death/retry/navigation; duration_seconds, cumulative stage deaths and allowlisted end_reason.
Pause/resume retains the attempt. Death closes it; a retry starts a new attempt. Leaving a paused attempt closes it as exit.

The adapter forwards only native iOS events. Browser development does not transmit Analytics.
It sends no user-provided text, email, account ID, replay, coordinates, advertising identifier or custom user ID.
Firebase still collects its documented automatic app-instance/device/usage information; App Store privacy responses and the privacy policy must reflect the final SDK configuration.

No `purchase` event is fabricated from an app launch. The US$3.99 paid download and proceeds are measured in App Store Connect.

## Reproduction

- `npm run test:analytics` against the dev server: actual scene pause/replay preserves outgoing attempt counters.
- `npm test`: lifecycle, deduplication, rejected stage IDs, normalized measurements and source death vocabulary.
- `npm run ios:sync`: production resources copied into the iOS package.
- Build/run Debug with `-FIRAnalyticsDebugEnabled`; inspect native Firebase logs and [DebugView](https://console.firebase.google.com/u/1/project/trapzero/analytics/debugview).
- Before public submission, review consent requirements, collection disclosures and support/privacy URLs for the chosen countries.

Native verification: signed Simulator build initialized Firebase 13.3.0, logged the temporary gaac_app_open event and screen_view, and received successful HTTP 204 uploads. Firebase DebugView showed first_open, session_start, screen_view and user_engagement. Temporary gaac_app_open code was removed before the Release archive. IS_ANALYTICS_ENABLED=false in the downloaded plist does not prevent this verified native collection; configuration was not hand-edited.
