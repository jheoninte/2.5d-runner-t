# Trap Zero — iPhone premium edition

Windows에서 이어서 작업하려면 [Windows 인수인계](docs/WINDOWS_HANDOFF.md)를 먼저 확인하세요.

Trap Zero is the independent paid iPhone game (`com.interest.trapzero`, US$3.99). The owner-authorized release preparation adds a Capacitor iOS shell and Firebase Analytics without IDFA. No ads or in-app purchases. Simulation and the 150-stage campaign remain authoritative in TypeScript.

```sh
npm ci
npm run ios:sync
npm run ios:open
```

The Xcode project is `ios/App/App.xcodeproj`. Use team INTEREST LLC. / 79978S7426. Build configuration is recorded in `ios/TrapZero.xcconfig`. Firebase configuration is excluded from Git; retrieve the app config for project `trapzero`, iOS app `1:929642174113:ios:a141f30cc5387695c802e0` through Firebase CLI and place it in `ios/App/App/GoogleService-Info.plist` before a clean native build. Do not import the old app's configuration.

The owner-supplied title, logo and astronaut icons are now used. Title play opens stage selection, settings opens the original settings dialog, and the trophy opens local play records. Runtime analytics forwards screen and level-attempt events to the dedicated Firebase/GA4 project; browser development does not transmit events.

See [release preparation](docs/APP_STORE_READINESS.md) and [measurement](analytics/firebase_analytics_screens_plan.md). Actual-device performance and final public-release disclosures remain separate checks. The older preview documentation below is historical and its no-analytics/no-iOS statements describe the pre-packaging baseline.

---

# Neon Trickster — 2.5D preview

The active edition is the HTML5 Phaser + Three.js preview. The owner rejected the Godot visual direction and selected the earlier blue crystal cavern, warm metal floor and compact articulated robot, with the existing bright exit and elastic jump/landing pass. Original menus, controls, rules and 150 stages are preserved. No advertising or in-app purchases.

The existing Neon Trickster menus, HUD, controls, game flow and 150 stages, with replacement 2.5D art on all150stages. No ads, ad rewards, remove-ads purchase or analytics SDK. The original project is preserved.

```sh
npm ci
npm run dev -- --port 5190
```

Open `http://127.0.0.1:5190/` for the original loading/menu flow, or `http://127.0.0.1:5190/?stage=1` for the first stage. Controls, settings, languages, full board and lower touch deck follow the source game. All150stages use the approved red-cape robot, rooted crystal cavern, oval controls and exit transport. Later rooms include source-timed floors, paired portals, lasers, inverted ceiling contact art and chapter-specific scenery. This is a browser study, not an iPhone package or final commercial art.

```sh
npm run typecheck
npm test
npm run solve
npm run build
npm run test:browser
npm run test:art
npm run test:smoke
```

Set `GAME_URL` to the running dev server when using a different browser-test port. `tools/import-neon-presentation.mjs` is the audited source import tool, not a required runtime/install step; it expects the owner's sibling source workspace and rejects native/service modules. Do not import original app settings or secrets.

See [scope](docs/CREATIVE_BRIEF.md), [architecture](docs/ARCHITECTURE.md), [provenance](docs/PROVENANCE.md) and [status](docs/STATUS.md). The target is an independent iPhone paid release or Apple Arcade submission; no publishing has occurred.

All150stages have layered 3D crystal-cavern art, reflections/shadows/bloom, local light shafts and pooled action effects. The original Settings dialog includes effect and art-quality toggles plus reduced motion and local-light controls. Art tests require the dev preview so the art inspection handle is available. This is a procedural art preview; target-iPhone performance remains unverified.

## MacBook setup and build

Use Node.js22LTS (Apple Silicon and Intel supported), npm10or newer, and Git. With nvm, run `nvm install` then `nvm use`; `.nvmrc` selects22.

```sh
git clone --branch codex/foundation https://github.com/jheoninte/2.5d-runner-t.git
cd 2.5d-runner-t
npm ci
npm run build
npm run dev -- --port 5190
```

Open http://127.0.0.1:5190/ or http://127.0.0.1:5190/?stage=51. Stop the dev server with Ctrl+C. To serve the built output:

```sh
npm run preview -- --port 5191
```

Open http://127.0.0.1:5191/. `npm run build` produces the complete HTML5 build in `dist/`; do not open its HTML directly with `file://`. No API key, original sibling workspace, Godot or Windows-only binary is required for the active game. Runtime art/audio/fonts/licenses,150levels and offline replay fixtures are included. Generated builds, browser captures, dependencies and comparison-only reference images are excluded.

```sh
npm run typecheck
npm test
npm run solve
npm run solve:campaign
```

For browser checks, install Chromium once with `npx playwright install chromium`. Most campaign capture tools expect the dev server on5190; `test:browser` accepts `GAME_URL=http://127.0.0.1:5190`. Historical capture/authoring tools may refer to local QA snapshots and are not build prerequisites.

The macOS GitHub Actions workflow runs install, typecheck, tests, replay checks and the production build on Node22. This repository currently builds the selected web game. A native macOS `.app` or iPhone Xcode/IPA package, signing and App Store submission are separate work; no original app identifiers or provisioning credentials are included.

## Retained Godot experiment

Godot files and commands remain for reference only. They are not the selected runtime or art baseline. See docs/GODOT_MIGRATION.md for the historical experiment; iPhone packaging and device performance remain unverified.
