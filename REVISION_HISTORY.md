# Campaign refinement log

## 2026-12-09 — stage21–30 batch

Intent: the player learns a devious but repeatable trap and wins through deliberate launch, braking, jump and landing. Core interaction is the established movement/jump; run structure is the existing finite150-stage campaign. Owner's latest request extends tricky composition and visual polish to remaining rooms. This reviewable batch covers21–30; prior accepted01–20and original source project remain.

Baseline evidence was captured before edits: artifacts/chapter-three/before-build, before-levels, before-witnesses.json, before21/26/30initial/action PNGs. Existing source physics, spring/belt/key contracts and old menu were the starting rules. The core simulator hash remains70a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893.

### Room-specific pressure, not one repeated last-door trick

- Stage/questions:1–2, do variations change what the player does and are failures preventable?
- Source: owner asks for more coherent mischievous layouts; baseline ten maps already teach springs then belt momentum/reversal.
- Options: add the same exit spike everywhere; add random/projectile timing rules; reuse different existing traps at each room's landing/return decision.
- Decision/change: third option. Isolate changes by room: pop approach21/23/26/28, landing hatch22, turning lip24, lower return hatch25, upper rock27, triggered summit lip29, weakened return bank30. Preserve the teaching sequence and safe banks rather than globally change movement.
- Before→after: same deterministic1200-tick policies, idle/right/rhythm0/10wins in both, fresh oracle witnesses10/10in both. Fresh replay ticks and per-family use/gaps recorded in policy-report.json and docs/STAGES_21_30_COVERAGE.md. Human difficulty/fun is unknown; no numeric difficulty verdict.
- Status: kept as a playable candidate; hands-on feedback remains uncalibrated.

### Existing launch and conveyor rules had no matching2.5D device art

- Stage/question:3, does the screen report the real rule and can the variants be seen?
- Source: renderer21was disabled; StageView vocabulary rejected B/< />. Before21/26/30captures are source2D.
- Options: recolor generic tiles; build readable coil/piston/roller/tread art in the accepted code-native style; import new raster assets.
- Decision/change: coil/piston cap and cyan up marker, amber moving ribs/static direction chevrons, distinct gold key and locked-exit bars. Read source state/events, retain0/Ntext and source sounds. New chapter profiles adjust background composition without changing the camera.
- Before→after: ten native initial frames and28actual action frames, source wins/locks/device direction/reset all pass with no GPU/browser errors.844x390real touch/release plus quiet reversal and portrait/boundary pass. Native21/22/26/30frames inspected for actor, key, floor and direction contrast. Optional animation/VFX use existing settings and bounded pools.
- Status: kept. Before/after scanner heuristically detects inactive Godot and does not certify Three.js shader channels; actual browser checks are authoritative here.

### Validation findings corrected

- Source compiler rejected a draft29binding at(26,6); the actual key is(27,6). Corrected the binding to source data, then recompiled/searched/replayed. No compiler bypass.
- Direct spring test initially supplied live coyote+jump-buffer state, which correctly caused an ordinary buffered jump before landing. Changed the probe to a true airborne landing with no coyote; the real auto-launch clears both timers at-1000px/s.
- Crumble probe initially expected disappearance one tick before its24-tick queued activation plus20-tick lifetime. Asserted the exact solid-before/gone-after boundary instead.
- JavaScript strict assertion distinguished-0from0on a disabled visual offset; use numeric zero equivalence. No production rule was changed to satisfy a probe.

### Handover checks and scope limits

41unit tests, final typecheck/build, original01solver and fresh01–30witness coverage pass. New ten GPU source wins/reset, actual touch/release, required cues with effects off/reduced, no per-frame mesh creation, bounded feedback and stage31fallback are verified. Final30idle3s/input6s browser smoke passes. No score economy or farming reward; fixed-policy stalling cannot complete. Source rectangles/tick speeds remain; no untested new collision integration. Device optional motion never changes solidity and the launch cap compresses down from the walk plane.

Not run: independent blind reader (no separate reader/player session in this pass), audio listening/mix recertification (no new sound/mix), physical iPhone/controller/executable tests. These are not passed or deferred. No new reference game borrowed, enemy spawn rule, scoring source or music feature. General fun/difficulty remains unknown without human play. No commit/push/publish.

Specific next play observations:23after the summit key, can the player read the lower catch while avoiding the new right-side spike?30after taking the right key, is the belt reversal clear before the return jump? No general play verdict is inferred from an oracle replay.


## 2026-12-09 — Sparse cosmic vistas

Owner proposes ringed planets/moon craters and rare distant meteors/stars. Chose eight authored room vistas over a planet in every room or a wholesale space-background replacement, preserving the accepted cavern and opening stage. Added original shader scenery only; references are comparison-only. No rule/core/key/replay ownership. First native21frame showed excessive jagged-roof occlusion: brought the vista ahead of distant strata, kept it behind near ruins and lowered the centre. Next native review softened fine gas/ring patterns and lowered the shooting-star path into visible sky. Final ringed/moon native and both moving-cycle frames inspected;43unit checks, build and GPU settings/pause/immutability checks pass. First-pass captures retained. A second-cycle capture missed its window because the harness advanced past it; switched to observing the active phase without changing production timing. Human atmosphere preference and physical-device performance remain unmeasured. No source project/asset pixel import, commit/push/publish.


## 2026-12-09 — Ring contact clarified and rebuilt

Owner clarified the pictured discontinuity is the ring crossing the globe, not the near cave-roof silhouette. Corrected that diagnosis. Options: blur the old screen mask, use higher ring polygon counts, or replace the approximate front/shadow decisions with analytic tilted-plane geometry. Chose analytic geometry: exact ring/sphere relative depth, premultiplied layering, radial optical depth and ray/sphere/plane mutual shadows. No added meshes, shadow maps or textures. Before/after native contact comparison and isolated2.3xrender show the hard angular patch removed and feathered arcs continuing around the globe. Balanced/still and phone viewport pass with no shader errors;43tests, build and final21input smoke pass. Physical iPhone and human preference remain unverified. Existing roof silhouette and moon/lifecycle unchanged. No source-project edit or publication.


## 2026-12-10 — Chapter-four presentation,31–40

Intent remains deliberate discovery/jump/landing/return in the finite150-stage campaign. Owner approves ring quality and asks to continue. Baseline build/data/native31/36/39and ten clean source witnesses captured before edits. Chose to retain these authored portal/key/hidden/ghost puzzles instead of adding repetitive last-door spikes or new random timing. All ten source JSON hashes are unchanged.

Presentation finding: existing36–40portal vocabulary was outside the2.5Drenderer, and Lwas only a primitive beam. Options: reuse exit doors, draw generic glowing circles/lines, or distinguish source pairs/cooldown/warning in the accepted mechanical language. Chose circular steel/lens/iris collars with cyan/amber colors and1/2notches, source-clock .48slocal pulses, and exact laser warning/core geometry. Retain source input/teleport/laser timing, key masks and retry memory. No new rule or solver state.

Frame findings: central point lamp touched the divider and made a white flare. Moving it only sideways transferred a flare onto40's platform; placing the chapter-specific light at x14.2/z-3.5moves it behind the front surfaces and removes both contacts. Bright planets initially bled through the upper portal and altered perceived pair color; an opaque recessed lens fixes that. Native36–40and laser phase frames rechecked after corrections. Before evidence retained.

Validation:47tests, source01–40witness coverage, fresh31–40double replay, production build, ten GPU clean wins/reset with30action frames, phone-emulated real CDP input/release, genuine far-key bank laser phase cycle, quiet cues/portrait/41boundary and final40smoke pass. Portal/laser/reset/collision probes pass without World mutation. A reveal probe initially assumed retry clears learned hidden cells; corrected it to source persistence and separate cold-start behavior. Vite refresh interrupted the first capture pass after33during editing; continued at34. Policy audit idle/right/rhythm0/10, oracle10/10; no human fun/difficulty verdict. Source core hash unchanged.

Scheduled blind-spot limits: no independent blind reader/player session, physical iPhone/controller/executable or audio listening/mix recertification in this pass. No sound/mix change. UI/localized texts are unchanged, required static notch/rim/warning cues survive quiet settings, source collision rectangles/tick integration remain. No score economy/farming reward, new enemy spawning, or external reference-game asset. See docs/STAGES_31_40_COVERAGE.md and artifacts/chapter-four. No original-project edit, commit/push/publication.

Specific next play observation:38has two portal pairs—do the one/two notches and cyan/amber rims make the lower return choice clear?39's warned laser and missing floor should ask for a deliberate return jump rather than look like an unavoidable hit. These remain human-play questions.

## 2026-12-10 — stage41–50 presentation batch

Kept source layouts/rules and extended approved art to50. Repeated column hardware obscured laser continuity: group only same-source contiguous caps, retain exact per-cell cores/gaps, show source green safe bars/guide, amber warning and pink live. Ten profiles and hazard/pickup mineral clearances keep scenery distinct. No new timing, audio or physics. Native/action/phone review kept this presentation.51tests/build, ten clean browser wins/reset, phase/key-transfer/touch/quiet checks and final50smoke pass. Fixed policies0/10, oracle10/10; no human-balance claim. Stage50return authored with ordinary inputs after search exhaustion,610tick fresh replay twice. Details and evidence: docs/STAGES_41_50_COVERAGE.md.

## 2026-12-10 — ordered remaining campaign51–150

Owner requests all remaining stages in order. Preserve maps/core/menu/input/camera. New source-clock phase-floor hardware and gravity-relative actor/cloth/contact presentation fill the two remaining vocabulary gaps. Ten authored chapter compositions and20sparse vistas carry accepted art to150. Native79review found a top-only ceiling belt; switched only its art to the lower exposed face and added a full-route regression. Complete ordinary-input witnesses100/100fresh twice;84return authored after search budgets exhausted,382ticks. First probe corrections concerned an overstrict title rule and float operation ordering, not game rules. Per-stage inventory and final evidence: docs/STAGES_51_150_COVERAGE.md and docs/STATUS.md.

Ceiling-particle review: existing jump/landing motes had normal-world spray even at a ceiling. Store each slot's emission gravity, mirror only those existing bursts, keep original counts/timings/settings, and verify36live inverted slots after a real76touch jump. No rules/audio change. Final build/typecheck and phone checks pass. Finale QA corrected an expectation from panel to the source win state; source150completion/replay/menu and inverted97transport pass.
