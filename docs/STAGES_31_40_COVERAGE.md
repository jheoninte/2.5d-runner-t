# Stage31–40 polish — 2026-12-10

Intent: read a hidden route, learn the trick and execute a deliberate jump/landing/return. Finite150-stage campaign; this is the next ten-room art batch. Layouts, rules, names/IDs, menu and control behavior are preserved. All ten source JSON files match their before snapshots byte for byte.

| Stage | Existing trick preserved | Presentation focus | Clean replay ticks |
|---|---|---|---|
|31|Ghost summit, lower key and spring recovery|Legible upper ghost bridge/lower catch and existing interference|143|
|32|Summit key reveals return bridge|Source reveal opacity and cold-start/retry memory distinction|325|
|33|Raised key opens selective gate; second key unlocks exit|Gate/exit masks remain different, gold pickups, distant moon|371|
|34|Key starts old-route crumble|Source timed interference and stable takeoff stones|332|
|35|Two spring arcs then a fleeing exit returns left|Accepted launch/cape/beacon/hopping door/transport|340|
|36|Portal crosses divider onto fragile high rim|Paired transit collars, cooldown/pulses, ringed world, separated lamp|144|
|37|Rooftop portal, key and deliberate portal re-entry|Same pair in both directions; round devices distinct from exit|241|
|38|Upper portal trip, descend, choose second lower pair|One/two notches plus cyan/amber pair colors|241|
|39|Low key opens gate; far key arms crumble and laser|Exact warning/live core, safe bank cue, source-triggered timing|200|
|40|Fleeing high goal; lower key and second pair lead home|Four endpoints, two pair identities and revealed home bridge|334|

## Rule and replay audit

- Core src/core/sim.ts is unchanged, SHA25670a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893. Portal/laser/hidden/gate mechanisms already exist in core; no renderer owns rules. Existing solver key includes source player state, cooldown presence, keyMask and StageRuntime state/clock/queue. Existing clock bucketing is retained; all winning tapes are replayed fresh twice.
- Source31–40definitions and their before hashes are checked by chapter-four-report.ts. Matched1200-tick idle/right/rhythm policies0/10wins each; fresh oracle witnesses10/10. No score economy or human difficulty/fun verdict.
- Hidden cells remain solid before reveal according to original rules; opacity follows source reveal. Retry preserves learned revealed cells; a new World cold start clears them. A test initially assumed retry cleared that memory; corrected the probe instead of changing the game.
- Source teleport cooldown40ticks; pair pulse lasts .48s and never delays physical transit. Paused repeats do not restart it, effects-off/reduced consumes it, reset clears transient state. Pair1/2 static shapes/colors remain under quiet settings.
-39's actual far-key prefix enables the existing period150/safe90/warn30laser. Safe bank idle probes cover phase59/60/75/89/90/120/149/0. Unit collision probes survive89and die at90inside the exact core. Optional halo does not control collision.

## Validation and artifacts

-47unit tests pass, including all existing01–30fresh routes and new31–40renderer immutability/routes, pairing/cooldown/pulse, bridge reveal/retry and laser thresholds/collision. Final lens addition received the targeted four-case chapter suite again. Typecheck/build and original01/new31–40solver replay pass.
- Native GPU initial/action/clean win/reset checks across31–40produce30action frames and zero shader/browser errors. The first run was interrupted after33by Vite refreshing an edited imported module; resumed at34with prior unaffected31–33evidence retained. No production rule fix or ignored shader error.
- Final40browser smoke3s idle/6s input passes without errors, exceptions or crashes.
- Native final36–40screens and39warning/live captures follow the local lamp/lens corrections. The source-backed far-key bank lets the actor wait through the laser cycle without injected invulnerability.
-844x390browser emulation with real CDP simultaneous touch/release passes;39quiet mode retains core/portal cues and disables halo/pulses. Portrait rotation and41unconverted-renderer boundary pass. This is not physical iPhone performance/controller/executable testing.
- Evidence: artifacts/chapter-four/before-build, before-levels, before-witnesses.json, browser-report.json, first-pass-report.json, policy-report.json, lighting-report.json, phone-laser/report.json, native/action/final PNGs and scanner before/after JSONs. Scanner heuristically selects inactive Godot; it does not certify Three.js channels. Physical devices, independent blind reading and audio listening/mix recertification were not run in this pass; no audio/mix change or calibrated human fun/difficulty claim.

No external asset/dependency/commercial service, original-project edit, commit/push/publication. Art remains a procedural preview; production rights/assets and release testing remain separate.
