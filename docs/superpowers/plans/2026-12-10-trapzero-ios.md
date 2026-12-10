# Trap Zero iOS and Analytics Implementation Plan

> Execute inline using superpowers:executing-plans. Owner delegated project generation, integration, verification and TestFlight delivery; do not ask for manual Xcode scaffolding again.

**Goal:** Package the existing game as com.interest.trapzero, measure gameplay with Firebase, and upload a verified build to the new app's TestFlight.

**Architecture:** Capacitor 9 / SPM hosts bundled Vite output. A local Capacitor plugin forwards an allowlisted gameplay event contract to FirebaseAnalyticsCore without IDFA. Existing simulation and renderer behavior remain authoritative.

**Tech Stack:** TypeScript, Phaser, Three.js, Capacitor, Swift, Firebase Apple SDK 13.3.0, Xcode 27.2.

**Spec:** Owner instructions in this chat and ../../APP_STORE_READINESS.md.

## Constraints and decisions

- Trap Zero, US$3.99, com.interest.trapzero, INTEREST LLC. / 79978S7426, ASC 6845420287.
- Dedicated Firebase project trapzero; GA4 property 568958619 in Default Account for Firebase.
- No old app credentials, advertising SDK, purchases or copied users. Owner now explicitly authorizes Firebase Analytics, superseding historical no-analytics scope.
- All generation/build work stays in this checkout on codex/trapzero-ios. No source commit or push requested.
- Select iPhone landscape, iOS minimum supported by Capacitor, persistent local save, safe areas and background pause.
- No false revenue events: the paid app transaction occurs outside gameplay. Measure downloads/revenue in App Store Connect.

## Review Focus

Pause/resume must not duplicate level starts; retry must create a new attempt; navigation must close an unfinished attempt; analytics errors must never interrupt play; packaged resources must load offline.

## Task 1: Native shell

- [x] Generate SPM iOS project and local build/sync commands.
- [x] Configure app identity, version, landscape, safe areas, bundled resource loading and background lifecycle.
- [x] Build and launch on iPhone Simulator; inspect actual menu frames.
- [ ] Native gameplay touch verification: Device Hub coordinate input was unavailable; browser simultaneous-touch flow passed. Owner physical-device testing remains required.

## Task 2: Firebase and event contract

- [x] Create isolated Firebase project and register iOS bundle; link dedicated GA4 property.
- [x] Download plist via Firebase CLI and keep generated configuration out of Git.
- [x] Write failing behavior tests for attempt lifecycle and payload allowlist, implement analytics adapter, verify green.
- [x] Add native plugin and FirebaseAnalyticsCore using SPM setup tool; initialize once.
- [x] Hook title/menu/game start, finish, death/retry, pause/resume and exit without touching simulation.
- [x] Verify local native debug logs and DebugView; remove temporary verification event.

## Task 3: Distribution

- [x] Run typecheck, unit tests, solver, production build and browser checks.
- [x] Review complete changes, ensure no secrets or generated build outputs enter Git.
- [ ] Archive succeeded; distribution validation/upload to ASC app 6845420287 is running using the owner's existing Xcode account.
- [ ] Wait for processing; verify build in TestFlight and owner access. No public App Store submission.

## Progress ledger

Initial state: 65 tests and production build passed before native changes. Firebase CLI 15.39.0 authenticated. Only development signing identity present; distribution signing may require Xcode-managed provisioning.

Verification update: 70/70 unit tests, title desktop+phone UI checks, actual scene analytics retry check, typecheck, solver and production build passed. Metal GPU browser suite: 13/13 passed, zero reported console/page/crash errors. Owner title/icon follow-up is included in the current signed archive. Independent review found no important remaining defects; modal-close screen attribution is documented as a minor follow-up. No commits or pushes.
