# Chapter 91–100 trap and route revision — 2026-12-12

- The spring and summit rooms now use key-triggered cracks at takeoff points, shorter beam openings, an uneven conveyor stair with a falling rock, and a drop that requires steering sideways before reaching the spike floor. Portal approaches add a two-stage ascent and a downward jump beneath an inverted ceiling lip.
- The final rooms add a second fleeing-door retreat, a ceiling baffle guarded by two key-triggered teeth, a false runway with a catch shelf, and a false exit behind a trapped portal approach. The hundredth room ends with two timed launches and an arrival bank from which to read the last beam and jump the broken seam.
- Launch content revision 21 uses existing deterministic rules and art. All ten revised rooms have fresh zero-death input witnesses, and all ten prior witnesses fail on the new layouts. Removing the lateral correction in 93 or the waiting inputs in 100 gives a verified death at the corresponding trap. Replay inputs are in `tools/witnesses-51-150.json` and browser captures are in `artifacts/chapter-91-100-refresh/`. Human playtesting remains open.

# Chapter 81–90 trap and route revision — 2026-12-12

- The mirror rooms add a failing seam at the control boundary, false banks and a key-triggered gap on the return, a revealing bridge with a collapsing edge, a portal crossing with an armed return beam, and a rocky descent to an offset key shelf.
- The mirage rooms make the apparent upper road a decoy, lower the true route through an armed passage, break the summit approach behind the pickup, force a controlled drop on the safe side of a sealed floor, and finish with a return portal above a failing landing and a timed jump from the recovery shelf.
- Launch content revision 20 uses existing deterministic rules and existing art. The original inputs no longer win the revised ten rooms. Fresh ordinary inputs clear all ten without deaths or retained shells. Removing the timed wait in either 84 or 90 results in a collision at the active beam. Inputs are in `tools/witnesses-51-150.json` and review captures are in `artifacts/chapter-81-90-refresh/`. Human playtesting remains open.

# Chapter 71–80 puzzle revision — 2026-12-12

- The fleeing-door rooms now vary the return route through a crumbling ridge, a raised key over a timed low corridor, a lower catch shelf, a third retreat past a falling rock, and a spring ascent to a revealed roof.
- The gravity rooms add a lowered ceiling lip, a laser with both a timed ceiling route and an inverted jump below the active beam, a key-triggered conveyor reversal across a ground gap, an overhang to clear in both directions, and a two-gate finale with a collapsing landing.
- Launch content revision 19 uses the existing deterministic rules. Fresh ordinary inputs clear all ten rooms without deaths or retained shells. Level 77 also has a verified alternate input trace under the active beam. Witnesses are in `tools/witnesses-51-150.json` and review captures are in `artifacts/chapter-71-80-refresh/`. Human difficulty and enjoyment remain open for playtest.

# Chapter 61–70 puzzle revision — 2026-12-12

- The next ten launch rooms use a spring exit from a key basin, a collapsing shaft to an upper balcony, a reverse-control bridge, an inverted three-key relay, and a choice of belt and upper routes. The light towers add two terrace phases after a spring launch, a falling-rock approach and lower exit, a gap between opposite-phase curtains, a double crossing for a fleeing door, and an inverted vault followed by a spring and second portal.
- Fresh ordinary inputs clear all ten without a death or retained shell. Former clear inputs no longer finish these revisions. Fixed idle, right-only and periodic right-jump inputs win zero rooms in either version. The 68 witness descends through the curtain gap and the 69 witness waits during the live return phase before completing the double crossing.
- Launch content revision 18 uses the existing deterministic rules and solver. Witnesses are in `tools/witnesses-51-150.json`, and comparison traces and desktop/mobile captures are in `artifacts/chapter-61-70-refresh/`. Human difficulty and enjoyment remain open for playtest.

# Chapter 51–60 puzzle revision — 2026-12-12

- The next ten rooms alternate fragile spans with permanent takeoff points, add a high spring-only return, a lower bypass under a disabled beam, and a staged collapse during a two-hop door chase. The clock rooms add a deliberate drop into a recovery portal, a basin key and spring exit, an opposing belt, offset stair phases, and a gated waterfall ending in a key-triggered drop to a portal.
- Fresh inputs replay cleanly through all ten rooms. The prior 54 input remains valid and nine other prior clears fail to finish the revisions. Idle, fixed right and fixed-cadence right-and-jump win zero of ten in both versions. The campaign tests exercise the intended mechanisms, including all three wave steps in 55, the basin key and spring in 57, and the timed beam crossing and drop in 60.
- The launch content revision is 17. Simulation and solver rules retain their existing contracts. Witnesses are in `tools/witnesses-51-150.json`. Comparison traces and browser captures are in `artifacts/chapter-51-60-refresh/`. Human difficulty and enjoyment remain open for playtest.

# Chapter 41–50 puzzle revision — 2026-12-12

- The next ten launch rooms now have staggered key access, a ravine spring catch, either-order conveyor routing, a one-way bridge and portal shortcut, and asymmetric summits with an inverted key vault. The laser rooms introduce an elevated return, a transfer of danger to the basin, two opposing windows, a reversed conveyor approach, and a finale with separate outward and elevated return portal pairs.
- Fresh ordinary-input witnesses clear all ten without a death or retained shell. Stage 43 has a clean witness for each key order. The old clear inputs still work on 42 and 46 and fail to finish the other eight revisions. Idle, fixed right and fixed-cadence right-and-jump win zero of ten in either version.
- Launch content revision 16 uses existing simulation and solver rules. Witnesses are in `tools/witnesses-41-50.json`. Comparison traces and browser captures are in `artifacts/chapter-41-50-refresh/`. Human difficulty and enjoyment remain open for playtest.

# Chapter 31–40 puzzle revision — 2026-12-12

- Reworked ten launch levels with the existing deterministic stage vocabulary. Stage 30 remains the lead-in. The chapter now covers controlled drops, a periodic landing, an underpass that collapses behind the player, falling-rock bait, a three-stop door chase, portal braking, reversed controls, an inverted key shelf, a timed laser bulkhead, and a two-key portal loop.
- Fresh inputs clear all ten rooms without a death or a retained shell. Prior winning inputs stop short or fail on all ten revisions. Idle, hold-right and fixed-cadence right-and-jump policies win zero of ten in either version. The stage 39 old route dies as the beam activates at phase 32. A fresh run waits on the permanent bank and crosses after the cycle resets.
- The launch content revision is 15. Level IDs, ordinary controls, physics and solver rules carry through. Human difficulty and enjoyment are open for playtest. Witnesses are in `tools/witnesses-31-40.json`. Browser captures and comparison traces are in `artifacts/chapter-31-40-refresh/`.

# Owner-authorized GitHub source handoff — 2026-12-10

- Owner explicitly requests the complete source on GitHub for building on a MacBook. Prepared the first commit on existing codex/foundation for origin jheoninte/2.5d-runner-t; the remote had no refs at preflight. All active150stage source/data, renderer/UI, runtime art/audio/fonts/licenses, tests/fixtures and retained inactive Godot source are included. Build/dependency/cache/test-output directories, credentials and comparison-only art references are excluded. No runtime secret required.
- Added Node22selection and engine requirements, LF/binary attributes, MacBook clone/install/build/dev/preview instructions, and macos-latest GitHub Actions validation. The selected product remains HTML5; native macOS/iOS Xcode packaging/signing is not implemented by this handoff. No deployment or App Store action.
- Local65tests pass. A source-only copy with no local dependencies passed a clean npm ci and production build before upload; macOS CI is configured to verify on an actual hosted Mac runner after push. Do not interpret a configured workflow as a completed Mac test.

Earlier passes follow.

---

# Exit key counter layout — 2026-12-10

- Owner requests a smaller PAUSED-style key count fixed on the floor beneath the door. Reused existing Neon Display/Lilita One emphasis800stack, reduced30to24px, retained yellow/mint states and added a dark2pxoutline. World anchor is20pxbelow the authoritative goal floor plane, without viewport/HUD side-switching, rotated sprite bounds or idle wobble. Door hops retain a constant relative offset. Removed scene's obsolete auto-placement state; menu/camera/rules/maps unchanged.
- Typecheck/production build pass (existing bundle advisory). GPU native51/97/116and actual844x390mobile-layout51screens inspected; matching heading font/loaded font verified. Camera zoom/scroll sweeps retain identical world positions. Complete real-input116witness wins at532ticks with one door hop and0/3→3/3count updates, constant anchor and zero shader/browser errors. Probe initially chose120for a fleeing-door assertion;120is stationary and won normally, so changed the probe to actual fleeing116rather than altering the game.
- Evidence: artifacts/key-label/report.json and native/phone/collectedPNGs; tools/key-label-check.mjs. TYPOGRAPHY_DECISION.md records existing font/license and layout. No new font/asset/dependency, physics or original-project edit, commit/push/publication. Physical iPhone not tested.

Earlier passes follow.

---

# Full HTML5 campaign art through150 — 2026-12-10

- Completed the owner's ordered51–150continuation. All150active stages now use the accepted Phaser/Three.js2.5D presentation; original150IDs/names, menu/input/camera, maps and physics remain. Ten chapter compositions/palette pairs, bounded room variations,20new sparse celestial vistas and supported mineral clearances extend the approved world. Original project untouched; no ads/IAP/service/dependency/asset added.
- Filled the remaining source vocabulary: clock-driven disappearing-floor hardware, upward gravity-field arrows, gravity-relative feet/pose/cloth/beacon/pilot/foot VFX, exposed ceiling rims and underside conveyor/spring art. Inverted arrival uses the existing actor-surface dissolve. Existing jump/landing motes retain surface gravity so ceiling bursts leave into open space. No new collision, gameplay timer, opcode, solver state, particle count/rate, sound or mix.
- Passed65unit tests after ceiling-contact art correction, including all01–150fresh routes, per-tick renderer immutability, exact laser/gate/phase state and real79ceiling-conveyor traversal. Final feedback sign correction passed typecheck/production build and actual phone-size input/VFX verification. Existing bundle-size advisory remains. Original01solver and all100new full ordinary-input witnesses replay fresh twice; no injected wins/shells.
- GPU all51–150initial/native captures,111action captures, clean wins and reset twice per stage pass with zero shader/browser errors. Main runs were deliberately stopped at completed checkpoints to improve capture efficiency or apply the reviewed ceiling fixes; authoritative consolidated evidence is artifacts/campaign-completion/browser-report.json. Current settings/art were rechecked on the affected gravity rooms. All ten chapter contact sheets were visually inspected, plus native51/56/76/79, phone76and97inverted transport/150completion. Native79review found top-only ceiling belt art and caused the underside correction.
-844x390real CDP simultaneous movement/jump and release pass in genuine76ceiling and81reversed-control states;76has36live inverted-gravity sparks. Quiet phase/gravity/final-device cues and portrait guide pass. Actual source150clear invokes its original final panel, replay returns a clean ready World and menu navigation works. Its panel intentionally remains in source win state; corrected a probe expecting panel instead. Final150smoke3s idle/6s input passes. These are browser/emulation results, not physical-phone performance.
- All150serialized definitions match the pre-edit snapshot. Simulator SHA256remains70a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893. Matched1200tick idle/right/rhythm each0/100wins; ordinary-input oracle witnesses100/100. Initial40ksearch solved90;200kretry solved nine;84return authored from a valid far-key prefix with normal reversed input/safe-phase waiting/portal use,382ticks fresh twice. Existing rounded/bucketed search keys are not an exhaustive failure proof. No rules were weakened. No human fun/difficulty claim.
- Inventory/evidence: docs/STAGES_51_150_COVERAGE.md; artifacts/campaign-completion/before-build, before-definitions.json, before/, audit.json, solve-*.json, policy-report.json, browser-report.json, frames/, sheets/, phone/report.json and finale/report.json. Source fixtures/tools live in tools/witnesses-51-150.json, solve-campaign.ts, campaign.test.ts, campaign-check.mjs, campaign-phone.mjs, campaign-finale.mjs, campaign-report.ts and campaign-summary.ts. Old phone boundary probes now clamp to the actual campaign end.
- No physical iPhone/controller/executable/performance certification, independent blind-reader verdict, new audio listening/mix recertification or final production-asset acceptance. Approved procedural study art is still a browser preview. No original-project edit, commit, push or publication.

Earlier passes follow.

---

# Chapter-five polish through50 — 2026-12-10

- Accepted HTML5 2.5D art now covers01–50;51–150retain source rendering. Added ten room profiles, sparse vistas44/48and supported mineral clearance around hazards/pickups. Original menu/input/camera/IDs and all41–50JSONs preserved.
- Grouped laser columns hide interior caps only for contiguous same-group cells; every exact8x32pxdanger core remains. Green safe status/time bars/dashed guide, amber warning and pink live cores read authoritative source state. Quiet settings retain needed cues. No core/rule/audio/mix/dependency/external asset change.
- Passed51unit tests, production typecheck/build (existing bundle-size advisory), original01solver and fresh41–50replays. Prior route tests retain01–40coverage. GPU initial/action/clean win/reset across all ten pass;46phase boundaries,47key-driven danger transfer, real simultaneous touch/release at844x390, quiet cues and portrait pass with zero browser/shader errors. Final50smoke3s idle/6s input passes.
- All ten levelJSONhashes unchanged; simulator SHA25670a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893.1200tick idle/right/rhythm policies each0/10wins, ordinary-input oracle witnesses10/10. Stage50search budgets exhausted on return; authored the return using ordinary5-frame inputs and verified a fresh610tick win twice. No rule weakening or injected win.
- Evidence: docs/STAGES_41_50_COVERAGE.md; artifacts/chapter-five/browser-report.json, phases/report.json, policy-report.json, before-build/before-levels/before-witnesses and native/actionPNGcaptures. Native46safe/live,47transfer,50and phone48frames visually inspected. No calibrated human fun/difficulty verdict, independent blind reader, new audio listening/mix recertification, physical iPhone/controller/executable or final production-asset acceptance. No original-project edit, commit, push or publication.

Earlier passes follow.

---

# Chapter-four polish through40 — 2026-12-10

- Continued accepted2.5D art through40; retained all31–40source JSON files byte-identically,150IDs, original menu/control/camera and prior01–30work. New profiles preserve ghost descent, revealed bridges, selective key gates, fleeing exits and two-pair portal puzzles. Sparse existing moon/ring vistas added33/36/39; approved ring shader unchanged.41onwards retain source rendering.
- PortalField adds round steel collars, a recessed opaque lens, cyan/amber pairs with1/2static notches, source40tick cooldown dimming and .48sdeparture/arrival pulses. Event feedback reads the same source TELEPORT without rule ownership; effects-off/reduced consumes transients and still cues remain. LaserEmitter shows source-correct8x32pxcore, optional halo and mandatory warning brackets/progress. No new rule/opcode/clock/collider/solver state, audio/mix or external asset. Local36–40middle lamp uses x14.2/z-3.5to avoid white flares on divider/platforms. Bright far planets are masked by the portal lens.
- Passed47unit tests including existing01–30routes and fresh31–40routes with render immutability, portal/cooldown/pulse/pause/reset/off, source reveal/retry memory and laser warning/core collision thresholds. Final lens addition received targeted four-case suite again. Final production typecheck/build passes (existing bundle advisory), original01solver plus new31–40fresh deterministic witnesses pass;01–40clean witness coverage retained. Core unchanged, SHA25670a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893.
- GPU browser31–40native/30source-action captures, clean wins/reset and zero shader/browser errors pass. Initial run was refreshed by Vite after33during source editing; resumed34without discarding prior unaffected results. Final36–40native and39warning/active captures rechecked after lighting/lens adjustments.844x390real CDP multi-touch/release, actual far-key safe-bank idle through39phase59/60/75/89/90/120/149/0, quiet cues, portrait and41fallback pass. Final40smoke3s idle/6s input passes. These are browser/emulation checks, not physical-device performance.
- Policy/baseline audit: all ten source JSON hashes unchanged;1200tick idle/right/rhythm each0/10wins, oracle witnesses10/10. This is reachability/basic-gate evidence, not human difficulty/fun. Hidden reveal persists on retry by original design; corrected a probe that assumed it cleared. A fresh World starts unrevealed. No rule was modified to satisfy a test.
- Evidence: docs/STAGES_31_40_COVERAGE.md; artifacts/chapter-four/before-build, before-levels, before-witnesses.json, browser-report.json, first-pass-report.json, policy-report.json, lighting-report.json, phone-laser/report.json, native/action/finalPNGs and scanner before/afterJSON. Scanner still chooses inactive Godot and cannot certify Three.js. Skill freshness overdue, no refresh tool available, external skills unchanged. No independent blind-reader or audio-listening/mix recertification, physical iPhone/controller/executable or production-asset acceptance in this pass. No commit/push/publication or original-project edit.

Earlier passes follow.

---

# Ring/planet contact polish — 2026-12-09

- Corrected the owner's specific ring crop: the prior reply had attributed it to roof occlusion, but the contact artifact came from simplified screen-half front/back masking and a hard shadow branch. Replaced with tilted ring-plane depth against the front hemisphere, continuous radial optical density and ray-based mutual shadows. The angular patch is gone in the native before/after contact crop; front/back arcs, transparent dust, feathered bands and curved penumbrae now read as a coherent ring.
- Actual21native/contact, isolated2.3xdetail, balanced/still and844x390browser frames inspected; zero shader/browser errors or sim mutation. Existing43tests pass; final typecheck/production build passes with the existing bundle-size advisory. Final21smoke3s idle/6s input passes. Same procedural shader path on browser quality modes; physical iPhone remains untested.
- Evidence: artifacts/ring-polish/report.json, comparison.png, before/after-native.png, after-contact.png, after-isolated.png, after-balanced-still.png and phone.png; tools/ring-polish-check.mjs. No new drawables/lights/texture/assets/dependency, moon/lifecycle/map/core/solver change, original-project edit, commit/push/publication. Added locally authored celestial-ring.ts; updated design/provenance and revision notes.

Earlier passes follow.

---

# Occasional ringed worlds, crater moons and distant fire — 2026-12-09

- Added original procedural CelestialBackdrop behind the existing ruins. Ringed vistas04/11/21/27, cratered moons07/16/24/30; eight of30current art rooms, stage01unchanged. Slow surface rotation, restrained stars, rare cool shooting star / warm small meteor alternate after2.6–4.1s then every22s; each lasts1.35s. Existing maps/rules/menu/camera and gameplay feedback remain.
- Static planet/star scenery survives quiet settings; ambient-off/reduced freezes it and removes transients, enhanced-effects off removes moving transients, dt0pause holds time. Shader-only hemisphere/rings/18craters: no external raster/depth texture/dependency or World reference. Idle two extra drawables, up to four during a meteor; no per-frame mesh allocation. Actual phone performance remains unmeasured.
- Passed43unit tests and final typecheck/production build (existing bundle advisory). GPU21/24native, shooting-star and second-cycle meteor captures/settings/pause/world-immutability checks pass with zero browser/shader errors. First review found excessive roof occlusion; corrected depth/placement. Final review softened band/ring aliasing and moved the streak into the visible opening. A capture probe initially skipped the second meteor window; corrected it to advance until the actual active phase. No production timing was relaxed.
- Evidence: artifacts/celestial/report.json, ringed/moon native/shooting-star/meteor PNGs and first-pass captures; tools/celestial.test.ts and celestial-check.mjs. Original reference pixels are not imported or shipped. Final21browser smoke passed3s idle/6s input with no errors, exceptions or crashes. No level/physics/core/solver change, original-project edit, commit/push/publication. Core hash remains70a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893.

Earlier passes follow.

---

# Chapter-three art and devious landing pass:21–30 — 2026-12-09

- Continued the accepted art through30with ten new room profiles and faithful source spring/conveyor/key/lock presentation. Preserved150IDs, original menu/control/camera and prior01–20work.31–150retain the source renderer. StageDevices adds visible coil/piston compression, amber conveyor arrows/ribs and actual direction reversal. Keys are gold ring/stem/teeth; bars open according to actual required-key mask. Source SPRING/KEY feedback uses bounded existing pools/settings; no new sound/mix or core physics.
- All ten rooms receive different existing-rule pressure at their landing or return:21exit pop,22quick hatch,23descent-side pop,24turning crumble lip,25slow lower hatch,26belt dismount pop,27tethered overhead rock,28raised-ledge pop,29key-triggered summit crumble lip,30weakened return bank. See docs/STAGES_21_30_COVERAGE.md for coordinates and before/after route ticks. No new rule/opcode/collider/solver state. Source core hash remains70a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893.
- Passed41unit tests and production typecheck/build (existing bundle advisory). Original01solver and all01–30fresh clean witness coverage pass. Before/new21–30tapes each replay deterministically, with at least5-tick jump holds in search. Browser21–30initial and28action captures pass actual source wins, spring/belt/lock checks, world immutability and reset with zero shader/browser errors. Native21/22/26/30and phone frames inspected.844x390CDP multi-touch/release,30reversal under quiet/effects-off, portrait guide and31renderer boundary pass. Final30smoke3s idle/6s input passes.
- Matched1200-tick before/after idle/right-only/fixed48tick jump rhythm each0/10wins; oracle witnesses10/10both. Source event counts/gaps and belt occupancy recorded. These establish reachability/basic gates, not calibrated human difficulty or fun. No independent blind-reader, audio-mix/listening recertification or physical-phone/controller/executable test in this pass; no new sample/music/mix was added. Procedural preview art is not final production-asset acceptance.
- Evidence: artifacts/chapter-three/before-build, before-levels, before21/26/30PNGs, before-witnesses.json, native/actionPNGs, browser-report.json, phone/report.json, policy-report.json and juice-before/after.json. Scanner still detects inactive Godot and cannot certify Three.js channels. Skill maintenance is overdue with no refresh tool available; external skills untouched. Validation caught and corrected a draft29key binding, a spring test setup, an exact crumble threshold and a-0assertion; no rule relaxation. Revision log: REVISION_HISTORY.md. No new dependency/service/monetization, original-project edit, commit/push/publication.

Earlier passes follow.

---

# Owner-authorized campaign challenge pass — 2026-12-09

- Implemented requested stage02/05/06/12 exit-side pop spikes; stage03 extra trap hatch and real void; stage07 seven falling blocks (five found, two added); stage08 180-tick repeating sniper and trap gap; stage09 three extra overhead rocks; stage15 fourth door escape back to the right after the leftward return. Stage10 unchanged. Accepted HTML5 art/menu and all150 IDs retained; original source project untouched.
- Stage14 adds one Q replacement per accepted leftward grounded/coyote jump only after total collapse. Four-column stride, one live tile, 60-tick life, no airborne/held/spam creation or permanent bridge. Cyan lip, left chevrons, shrinking life bar and localized existing-hint instruction explain the rule. Clone/reset/expiry and exact solver-key state covered. Renderer does not own collision or timing.
- Passed final37unit tests; typecheck and production build (existing bundle advisory). npm run solve plus solve:ten and solve:next-ten pass all20clean deterministic witnesses. A separate clean delayed14witness waits until total floor loss and wins at tick758 using five temporary replacements; the faster original return still wins at384. Stage15 new clean route wins at587ticks. Core changes are authorized here; previous unchanged-core hashes below are historical. New sim SHA256:70a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893.
- Actual GPU browser replay/captures passed stages02/03/05/06/07/08/09/10/12/14/15, with clean wins and zero browser/shader errors. Six delayed14frames cover availability, spawn, shrinking timer, intermediate gap, clear and reset. Native screenshots inspected for readable actor/landing surface/hint. Separate injected-safe-height browser probe passes three authentic repeated arrow cycles, warning/head/wake reset and pause. Final stage14smoke3s idle/6s input passed. Sandbox hid the browser executable and prevented esbuild parent lookup; authorized same-command external reruns passed.
- Comparable 1200-tick policies: idle/right-only/fixed-rhythm each0/11wins, fresh solver witness11/11(oracle, not human play). Late14idle does not win or mint tiles, walking dies in void, spam does not win; precise rescue witness1/1. Synthetic visible controller with6tick observation lag/6–8tick decisions/±2px error reaches2–4replacement jumps but0/12wins. Its intact-floor counterfactual clears the corridor12/12; eleven later die on existing bank spikes. This supports a demanding rescue for that model only, not a measured human success rate or fun verdict. No real-player/physical-phone calibration yet. No score economy or meaningful exploratory score ratio.
- Evidence: artifacts/challenges/browser-report.json and action/late14 PNGs, repeat-browser-report.json, balance-report.json; tools/challenges.test.ts, challenges-check.mjs, repeat-flight-check.mjs, challenge-balance.ts, witness-late14.json and its generator. No new asset/dependency/monetization/store action, commit, push or publication. Godot is inactive and not parity-certified for the new optional rules.

Earlier passes follow.

---

# Flying neon arrow polish — 2026-12-09

- Flying-only silhouette is slightly narrower (.86), with finer bevel/outline. Added tapered violet/cyan wake, three fading hollow echoes and 36 luminous motes (16 balanced). Wake samples exact past source motion, lasts .36s and caps at 2.25 world units. Existing fixed/pop spike art, timing/collision/maps/UI remain intact.
- Passed 33 unit tests and final production typecheck/build (existing bundle-size advisory). GPU witness captures cover leftward stage08 and rightward stage10, three timed enlarged frames each, native frames and settings/pause/reset/world-immutability checks; report errors empty. Final stage10 smoke passed 3s idle/6s input with no console errors, exceptions or crashes. Browser launch initially hit sandbox-hidden executable; authorized external Chromium rerun passed.
- Visual review found first-pass point-lamp overexposure on a rightward arrow. Flying-only direct-light caps restored purple facets; final native/detail captures inspected. Evidence: artifacts/flight/report.json, left/right-native.png and left/right-0/3/6.png; first-pass comparison retained. Scanner before/after still detects inactive Godot and cannot certify Three.js shader channels. No physical iPhone performance claim.
- Core sim SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No new rule/solver key/package/external asset, commit, push or publication. Shared first-twenty-stage rendering receives the change wherever source flying traps occur.

Earlier passes follow.

---
# Larger varied square glitch dots — 2026-12-09

- Replaced tiny rectangular glitch specks with true square cores at.075/.125/.175world-unit sides (about3/5/7base pixels), mixed roughly50/36/14percent.5x5placement grid,.2density and bounded.7jitter keep larger pieces separate and unclipped. Existing brightness/cadence/source eligibility/quiet-off settings and bright wall finish retained; no new geometry, dependency, rule or solver key.
- Passed32unit tests, final production typecheck/build (existing bundle advisory), actual source11approach plus6GPU frames and pixel off/reduced/flashes/pause/reset checks. Native/enlarged frames at multiple times visually reviewed for square silhouettes and size variation. Final11smoke3s idle/6s input passed without errors/exceptions/crashes. Preview server was offline and restarted at127.0.0.1:5190.
- Evidence: artifacts/square-glitch/before.png, after.png, after-later.png and report.json; latest terrain-glitch frames and square-glitch-before/after scanner JSONs. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No commit/push/publication or sibling edit. Physical iPhone performance remains unverified.

Earlier passes follow.

---

# Stronger luminous pixels and readable interior walls — 2026-12-09

- Added bright white/cyan/violet rectangular pixel crackle to the existing local terrain overlay.24x18cell hashes vary occupancy/size at18Hz,.07density,HDR emission3,.95opacity; inter-burst pixel power.48. Broader interference now lasts.2s per.68s with.62scan opacity. Uses existing source eligibility, clock and overlay mesh; higher duty cycle draws the overlay more often. No new texture/light/particle/physics/RNG. Reduced/flashes-off removes dynamic bright pixels; effects-off disables both channels. Original rule/timing remains unchanged.
- Interior non-floor wall surfaces now use independent blue-grey body/panel/rim materials (7897aa/587c94/a4bfce) with restrained emission and clear bevel contrast. True/ghost walls share appearance. Original outer frame, warm floor, rear cavern, character/goal lighting, maps and menus preserved. Native stage13capture compared against prior capture: a selected wall-face RGB changed about11.5/18.8/45.2 to60.9/102.8/137.6; adjacent background stays about10/17/36. This is a limited screenshot sample, not a global lighting/performance claim.
- Passed typecheck/final build (existing bundle advisory),32unit tests and source-witness units for all20stages. Full GPU harness verified source11approach, native and6timed enlarged frames, bright-pixel off/reduced/flashes/pause/reset, trap02/Q14/crumble19shader compilation and bright wall13. Final idle-power tuning received another6-frame/settings pass; no captured browser/shader errors. Stage13runtime smoke passed3s idle/6s real inputs.
- Evidence: artifacts/terrain-glitch/report.json and luminous-report.json, latest frame/wall PNGs; artifacts/luminous-glitch/glitch-before/after.png, wall-before/after/compare.png, wall-samples.json and scanner before/after JSONs. Screenshot reference at art/references/wall-contrast-target.png is comparison-only. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No asset/package/service, core or sibling edit, commit/push/publication. Physical iPhone performance remains unverified.

Earlier passes follow.

---

# Local trap-ground glitch polish — 2026-12-09

- Applied the owner's false-ground glitch suggestion to active stages01–20. Ghost terrain uses short local horizontal dropout and displaced cyan/violet fragments instead of old high-frequency whole-tile alpha flicker; distant surfaces retain a solid-looking baseline. Original150px near window retained. Existing physical trap/crumble/Q floors start only after source arming/warning and disappear at source solidity thresholds. Safe ground/library materials and all rules/maps/timing remain unchanged.
- ART.terrainGlitch: period.74s, burst.11s/attack.012s,22scan bands/28Hz local noise, scan shift.085units, whole-body shift.025units(1px), overlay opacity.42, static power.1. Existing effects-off disables; reduced-motion/flashes-off and ghost ambient-off retain static detail without displacement. Pause holds uniforms. No new light, sound, particles, camera effect or framebuffer texture; no new sim state/solver key/dependency. Opaque physical floors preserve depth/transparency flags.
- Passed typecheck/final production build (existing bundle advisory), existing30unit checks plus2new proximity/settings/source-threshold inverse cases. Existing unit source witnesses cover all20clean wins. Browser replay reached stage11ghost area at tick124, captured native plus6inspection GPU frames and verified immutable world, pause/off/reduced/flashes-off/retry. Additional02trap/14Q/19crumble material compilation and source-state visibility checked; no browser/shader errors. Final11runtime smoke3s idle/6s actual input passed.
- Evidence: artifacts/terrain-glitch/report.json, native-peak.png and6frame PNGs; tools/terrain-glitch-check.mjs and terrain-glitch.test.ts; glitch-before/after.json. The scanner still detects inactive Godot and is heuristic only; actual GPU capture is the rendering evidence. Owner screenshot is comparison-only at art/references/terrain-glitch-target.png. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No commit/push/publication/sibling-source edit; no physical iPhone performance certification.

Earlier passes follow.

---

# Accepted art continued through stage20 — 2026-12-09

- Extended the accepted HTML5 Phaser/Three.js artwork to stages11–20. Stages01–20 share red cloth/head beacon, bevelled violet spikes, rooted glass minerals, warm floor, pooled stone fracture and transport. Added ten quiet light profiles and varied rear arch compositions; kept maps, names, menu/UI/control topology and source rules. Stages21–150 retain original2D art.
- Added presentation consumers for existing R/r/u/y/w goal hops, d back doors, k false finishes, Q/q trip floor and c reversed-control zones. Shared goalPose follows source24tick ease/90px arc across door/radiance/backdrop; all true-goal glows stay hidden in false-finish rooms until source tripped. Deceptive doors share appearance. Original20tick false-door fade,12tick floor warning and source reverse banner remain. Static amber field brackets/arrows do not own input or gameplay.
- Passed: typecheck/final production build (existing bundle-size advisory),30unit tests and all ten new deterministic clean source witnesses (223–439ticks,45–88actions). Existing ten witness units remain passing. Browser captures covered all ten starts,20actual source action states and all ten arrivals/resets:40native frames plus overview. Root containment, no foreground foundation over voids, goal/glow/backdrop pose, reveal/collapse/fall/hidden/projectile states and world immutability checked.
- Browser review found GLSL reserved uniform active prevented ControlField boundaries compiling in17/19/20. Renamed fieldStrength; rechecked and recaptured all three affected rooms with zero browser/shader errors. Initial failed report is retained, and final report merges unchanged non-field rooms with those corrected checks. Added earlier per-room shader-error assertions. Phone harness also corrected an initial loading-readiness race when checking stage01; no production loading change.
- Passed:844x390 browser-emulated simultaneous move+jump/release, native reverse field and original banner, effects-off/reduced motion, portrait guidance and renderer boundaries (01new art/21original). Final stage20 runtime smoke3s idle/6s input reported no errors/exceptions/crashes. These are emulated-browser results, not a physical iPhone or performance certification.
- Evidence: docs/STAGES_11_20_COVERAGE.md; tools/witnesses-11-20.json, next-ten.test.ts, next-ten-check.mjs, next-ten-phone-check.mjs; artifacts/next-ten/report.json, first-pass-report.json, targeted-report.json, stage/action/arrival PNGs, overview.png and phone/report.json. Source core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No new rule/solver key, asset/dependency/service, sibling edit, commit/push/publication. Final production assets, physical devices/controllers, executable/store packaging remain unverified.

Earlier passes follow.

---

# Rock ground fracture and dimensional neon hazards — 2026-12-09

- Replaced the FALLER's metal block artwork with chipped slate/mineral-seam stone. Actual fstate2 ground contact emits unequal tumbling chips, one low rebound and soft ground dust. Four bounded impact slots,80total instanced chips/48dust quads; balanced12/7per impact. Dust ends by.8s, all fragments by1.3s. Existing fall/thud audio/timing and source warning/tethers remain. Idle pools skip draws/matrix work; instances dispose with the art adapter.
- The owner's purple triangular spike now has a.5-unit bevelled prism rim and recessed dark facets behind its luminous outline, shared by fixed/pop/both flying directions. Screenshot review reduced bloom/core so the material's depth remains visible; detail captures preserve gameplay depth shear.
- Passed: final typecheck/production build (existing chunk-size advisory),25unit tests,ten clean unchanged-source solver witnesses and stage07 browser smoke3s idle/6s input. New rock browser check used actual clean replays in07/09/10 at landing ticks79/93/101, captured native views plus6timed detail frames and checked pause, effect/reduced switches, no delayed replay, reset and immutable world. All four final spike states passed source-replay/settings/pause/reset checks; actual native/detail frames visually reviewed. No captured browser/shader errors.
- Unit inverse checks cover off-map falling with no invented floor burst, completed-state initialization, no re-trigger on repeated render, finite fragment matrices/expiry and retry. Rules/maps/collision/arming/warnings are unchanged; no new mechanic/solver key, package, sound or external asset. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No commit/push/publication or sibling-source edit.
- Evidence: artifacts/rock-impact/report.json and age/stage frames; artifacts/spikes/report.json and four final native/detail pairs; tools/rock-impact-check.mjs, tools/spike-check.mjs and impact-before/after.json. Scanner still identifies inactive Godot and is heuristic only. Actual physical iPhone/controller/performance and final production asset acceptance remain unverified.

Earlier passes follow.

---

# Neon spike reference restoration — 2026-12-09

- Replaced metal teeth/blades with one dark-centred pink/violet neon triangle for fixed, hidden/pop and both flying directions in the active first ten stages. Fine core outline, soft local additive halo and four sparse drifting motes; no screen flash or new light. Existing effects/reduced/ambient controls and pausable clock remain authoritative.
- Source rules/maps/collision/arming/warning/projectile timing unchanged. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No new package, shipped texture or service, commit/push/publication.
- Passed typecheck,22 unit tests, solve:ten (all ten unchanged-rule witnesses) and production build (existing chunk-size advisory). Browser check captured fixed08, pop06, left-flying08 and right-flying10 at actual replay ticks0/68/135/131, asserted settings/pause/reset and no browser/shader errors. Native and enlarged captures visually reviewed against the supplied reference. Final stage08 smoke passed3s idle/6s input without errors/exceptions/crashes.
- Evidence: tools/spike-check.mjs; artifacts/spikes/report.json and four native/detail capture pairs; reference at art/references/neon-spike-target.png (comparison only). Scanner evidence is heuristic and detects the inactive Godot experiment; actual browser captures are the rendering evidence. Physical iPhone performance remains untested.

Earlier passes follow.

---

# Approved2.5D direction applied through stage10 — 2026-12-09

- GameScene now uses the accepted Three.js art adapter for original stages01–10. Red-cape robot, head beacon/trail, warm floor, rooted glass minerals, oval controls and transport at the true exit are shared. All150 original level definitions/names/rules remain;11–150 keep their prior2D rendering. No core/level edit, commit/push/publication or sibling-source change.
- Added ten subtle lighting/composition profiles. Mineral roots select uninterrupted genuine SOLID runs and compensate x/y depth shear; foreground geometry is checked against the actual solid foundation and cannot visually fill trap/ghost/pit gaps. Stage01 keeps its approved site data. Raised sixth-stage walk plates are warm/readable.
- Completed early-campaign vocabulary in StageView: ghost floor drawn though non-solid, hidden blocks faint until revealed, pop-spike growth on hspike/HS_ARM, falling weights following fstate/fy and roof tethers, matching false exits with their near twitch, Z/z lanes/projectiles on zt/Z_WARN/zX. Original source exclamation warnings remain above the3D image and retain phone-camera clamping. No renderer-owned rule, new solver key or source RNG use.
- Passed: final typecheck/build (existing bundle-size advisory),22 unit tests, original solve and ten clean deterministic zero-shell witnesses (214–253ticks,43–51actions). Actual browser sweep captured all ten start/arrival frames and verified dynamic-state correspondence, no world mutation, foreground/root support, transport and retry. Eight real-replay action captures covered pop, reveal, ascent, fall, warning, projectile and wall; latest tether variants on07/09/10 recaptured. Successful runs reported no shader/browser errors.
- Passed: actual simultaneous move+jump, oval edge/corner hit tests/release at844x390 on stage10, with phone/desktop captures. Final stage10 runtime smoke passed3s idle/6s real inputs without errors/exceptions/crashes. Existing tab navigated to stage06 and the new art visibly confirmed. This is browser-emulated phone testing, not a physical iPhone result.
- Clear/Next lifecycle: the existing panel and actual Next click recreated2.5D stage02 after advancing the Phaser scene clock. A separate unaccelerated headless diagnostic saw183ms timer accumulation after7s wall time under slow rendering, explaining the known wall-clock timeout; no production timing/UI patch was made and real-time device pacing is not certified.
- Evidence: artifacts/ten-stages/report.json, action-report.json and latest per-stage action reports, stage/arrival/action images, overview.png, mobile-10/report.json, clear-flow-diagnostic.json; tools/witnesses-01-10.json and docs/STAGES_01_10_COVERAGE.md. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No release/iPhone/controller/production-asset acceptance claim.

Earlier passes follow.

---

# Exit transport: character becomes light — 2026-12-09

- Implemented the requested transporter-like exit polish in the active HTML5 version. A .12s charge leads to upward surface dematerialization, area-weighted body grains, narrow light filaments, a scan front and a floor ring. Body, red cape and antenna disappear by .73s; added tails finish by .9s. External head corona/trail/pilot light fade too. The hidden result holds while won. Original win rule and950ms clear delay are unchanged.
- ExitTransport shares ExitRadiance.arrivalAge and wraps only actor materials, cloning shared library materials and chaining existing shader hooks.256fixed surface-sampled grains /112balanced, no texture or new package. Pause freezes; reduced motion uses a stationary fade; effects-off retains the old visible arrival; retry restores cut/alpha/transparency/shadows/actor/beacon. No simulation write or RNG use.
- Actual screenshot critique corrected overexposure from overlapping legacy arrival glow and the new beam. Lowered win-only exit spill/old ceremony energy/actor shell glow so the dissolving silhouette is visible. Permanent pre-win exit appearance remains. Arrival regression now checks bounded shell emission .7–1.1 at peak while preserving the original envelope >2.5.
- Passed: typecheck/final production build (existing chunk advisory),16 existing unit tests and clean214tick/43action source solver. New real-browser transport check replayed the real source witness, captured20timed GPU frames with an inspection camera and asserted finite bounded body samples, upward cut, disappearance/tail end, no world mutation, pause/reduced/balanced/off/retry restoration and no browser/shader errors. Existing motion/arrival/reset browser checks passed. Final3s idle/6s input smoke passed without errors/exceptions/crashes.
- Evidence: ignored artifacts/transport/frames/*.png, first-pass/*.png, first-review.png, final-review.png, transport.gif and report.json; browser arrival-report.json; scanner before/after. GIF is an enlarged rendering review, not a device FPS measurement. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No commit/push/publication, sibling project edit or franchise media asset. Previously recorded full-suite clear-panel timeout was not changed/claimed fixed. Physical iPhone/controller performance and final production art acceptance remain unverified.

Earlier passes follow.

---

# Rooted translucent minerals and foreground depth — 2026-12-09

- Removed the lower-right in-game Neon Trickster watermark. Preserved accepted red-cape robot, oval controls, metal floor, machinery, original UI/menu and150stage campaign.
- Replaced repeated equal rows/floating ceiling copies with10authored unequal mineral sites:5rear,2roof-connected,3foreground. Deterministic5–7facet shards vary size/count/lean/shoulder/tip shape; each root penetrates a physical socket on a continuous rock support with contact rubble. Fractured the support silhouettes after actual screenshot critique. Near groups remain at outer edges/front floor face and do not hide the source player/trap/exit corridor.
- Added transparent physical glass shells, smaller cloudy inner shards, restrained additive facet sheen and localized haze; one fixed72point crystal-dust buffer (28balanced). Pause/reduced/ambient/effects options apply. Original mint exit/head beacon remain stronger focal points. No external runtime asset, texture, package or source RNG dependency.
- Passed: typecheck/final production build (existing chunk advisory),16 existing unit tests, clean214tick/43action original solver; actual browser root/socket raycasts and support bounds, all foreground vertex safe projection, translucent material checks, no watermark, pause/quality/reduced/off states. Existing art suite passed real jump feedback, on/off replay equivalence, bounded effects, exact trap collapse/reset and source-grid projection. Final3s idle/6s real-input smoke passed with no console errors/exceptions/crashes. Successful GPU/browser tests reported no shader errors.
- Evidence: ignored artifacts/minerals/stage.png, final-stage.png, compact.png, report.json; artifacts/mineral-before.png; browser art-report.json and before/after scanner records. Actual frames were visually reviewed. Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No commit/push/publication or sibling-project edit. Previously documented clear-panel timeout was not changed/claimed fixed. Final art acceptance and actual iPhone performance remain unverified.

Earlier passes follow.

---

# Oval lower touch controls — 2026-12-09

- Owner accepted the character and requested rounded oval touch controls. Replaced the three rectangular pad drawings, tutorial rims and hit tests with layered oval pads and real Phaser Ellipse hit areas. Original control centres, bounding sizes, lower deck, keyboard input and simulation remain unchanged. Each visible oval is inset12units from its generous touch ellipse.
- Passed: typecheck and production build (existing chunk advisory). Real Playwright/CDP touch checks at844x390 verified centres, excluded rectangle corners, reachable oval edges, clean release and simultaneous right+jump. Actual phone rest/pressed and1280x852 desktop screenshots captured and visually reviewed; no captured browser/shader errors.
- Evidence: artifacts/touch-oval/report.json, phone-rest.png, phone-pressed.png, desktop.png. No new asset/package, core change, commit, push or publication. Physical iPhone ergonomics remain untested.

Earlier passes follow.

---

# HTML5 red-cape character and moving head light — 2026-12-09

- Applied the owner's new robot reference to the active browser version: rounded ivory helmet, dark gold-rimmed visor, cyan eyes, blue/gold ears and a red neck cape. Preserved the blue crystal world, warm metal floor, original menus/controls/150stages and exact rules.
- Added smoothed gaze/turns, alternating articulated gait and head pitch over the existing jump/landing rig; a bounded spring antenna, bright filled white/cyan bulb, soft corona and .28s tapered world-space trail. Added red 19x7 pinned cloth with fixed120Hz Verlet, diagonal fibres, lift/flutter, satin shading and split tail. Existing effects/reduced-motion settings remain authoritative; pause/off/retry/death/teleport have explicit handling.
- Actual browser review captured native-size and enlarged idle/right/rise/fall/left states. Corrected the initially overly taut/pink cloth by lowering wind/sheens and adding lift waves; changed the bulb's dim centre to a filled luminous core. Final captures/report: artifacts/character/*.png and report.json; comparative pose-review.png. The enlargement is a test-only inspection camera; the delivered game camera/layout are unchanged.
- Passed: TypeScript/build (existing bundle-size advisory),16 existing tests including cloth pinnedness/bounds/reset and60/120Hz invariance; original solver214ticks/43actions; browser character tests covering five poses, finite cloth, directional gaze/yaw, bounded trail, immutable world state, pause freeze, idle fade, reduced/static source, effects-off and retry. No browser/shader errors reported. Existing motion/arrival/reset browser checks and3s idle/6s input smoke also passed; final micro-tuning of cloth/light was followed by another build, unit and character pass.
- Core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. No physics, source sibling, commercial SDK, package, commit, push or publication change. Prior full-suite clear-panel timeout was not changed or claimed fixed. Actual iPhone/controller performance and final production art acceptance remain unverified.
- Live in-app preview was refreshed and the new character visibly confirmed. Source reference image is comparison-only outside public assets. Details: VISUAL_DESIGN.md and juice-changes.md.

Earlier passes follow for history.

---

# Active HTML5 baseline restored — 2026-12-09

- Owner rejected the Godot result and selected the earlier web pass with bright exit/arrival, elastic jump/landing and warm metal floor. Recovered actual pre-cape/pre-stone-observatory Robot, StageView, NeonCavern and NeonStageArt source from local project tool-call records, including the original floor/motion/arrival patches. No guessed replacement backdrop or new external asset. Prior web files remain under ignored artifacts/web-before-restoration.
- Active runtime is Phaser + Three.js at http://127.0.0.1:5190/?stage=1. Original menus, HUD, touch deck, stage data and simulation remain. Godot files are retained as an inactive experiment. No commit, push, publication or sibling-project edit.
- Passed: typecheck,16 existing unit tests, clean original-01 solver replay (214ticks/43actions), production build (existing chunk-size advisory), real browser motion/arrival/reset and art pipeline/effects/pool/trap/projection checks. The core SHA256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea.
- Passed: original menu/settings/layout, real keyboard move/jump, pause/resume/retry; separately exercised existing simultaneous touch move+jump, source phone zoom/viewport and rotation guide. Successful suites reported no shader/browser errors. The existing full-suite clear-panel timeout reproduced; arrival/win state and local ceremony pass, but full clear-panel transition is not certified. No gameplay fix was mixed into this art restoration.
- Evidence: artifacts/browser/readable-floor.png, motion-*.png, exit-arrival-peak.png, art-report.json, arrival-report.json, neon-report.json (contains the clear-panel timeout), restored-touch-report.json and restoration-manifest.json. Browser tab was refreshed and actual restored art visually confirmed. Native iPhone performance, production art acceptance and paid-release packaging remain unverified.

Earlier native experiments follow as history, not active direction.

---

# Godot stage 01 — batched god rays and head-light residue — 2026-12-09

- Adapted the owner's mathematical additive ray shader: defined ascending smoothstep fades, pausable ray_clock, no texture/depth-texture sampling. Four -22degree shafts at varied depths/widths/strengths now share one shadow-free MultiMesh. The central shaft is broadest/strongest. Transparent overdraw and rendering still have a cost; no zero-draw-call or identical iPhone-output claim.
- Added a small corona at the actual imported antenna bulb, a .24s detached light tail, .40s motes and a weak local light. One fixed MultiMesh contains45 slots (one corona,32 segments,12 motes); balanced permits23. The existing effects/reduced/ambient controls apply. Pause freezes, idle fades, and death/retry/menu clear old traces. Balanced emission wraps within its active budget to prevent periodic gaps. No World or source rules changed.
- Passed:16 actual GPU VFX checks on both Forward+ and Forward Mobile desktop backends, plus22 polish,7 atmosphere and14 hybrid checks;164 native runtime checks; source parity601 cases/134,299 ticks; TypeScript typecheck/16 unit tests/original214-tick solver; build with the existing chunk advisory; legacy browser smoke3s idle/6s input without reported errors.
- Actual GPU review captured stage/menu/modal/arrival plus running, jumping, idle and cropped head detail in Forward+/Mobile and compact framing. A120-frame native source-input replay produced head-beacon-motion.mp4/GIF. The dummy headless renderer could not return meaningful MultiMesh instance data, so VFX state assertions explicitly run with a real GPU. Successful GPU runs reported no shader/runtime errors.
- Evidence: docs/BEACON_VFX.md, ignored artifacts/godot/rays-report-forward_plus.json and rays-report-mobile.json, polished-beacon-*.png, head-beacon-motion.mp4/GIF, beacon-motion-contact.png, and existing native/pack reports. No new texture/model/audio asset, dependency, commit, push, publication or sibling-source change. Mobile testing is on desktop GPU; actual iPhone performance remains unverified.

Earlier pass follows for history.

---

# Godot stage 01 — Forward+ atmosphere and calibrated perspective — 2026-12-09

- Applied the owner's five-step environment proposal with existing art: navy Color ambient .25, ACES, volumetric fog density .03 with the supplied teal/emission colours and .2 emission energy, Screen glow threshold1.0/bloom .20, SSAO radius1/intensity2, sun .6 with shadows, stronger local portal/core/crystal emission and lights. A negative-density near volume keeps the playable foreground out of the background haze.
- Stage01 now uses Perspective35 degrees. Distance is calculated from the original21.3-unit view height; full-board z=0 projection remains exact. Painted planes and decorative energy/light anchors are enlarged/repositioned to maintain alignment at normal/compact camera bounds. The earlier orthographic profile remains for other stages. No rule, input timing, collision or stage data changed.
- Existing plate materials now participate in fog. Their internal relief/contact shadows remain baked image shading; SSAO only adds real geometric contact on native meshes. No new artwork was generated. Mobile/balanced switches to real Depth Fog with view-relative begin/end; a production AO bake for native meshes remains unverified/unimplemented.
- Passed: seven new atmosphere/projection/fallback checks in both Forward+ and Mobile modes;22 polish checks;14 hybrid/audio checks;164 native runtime checks; source parity601 cases/134,299 ticks; TypeScript typecheck/16 tests/clean214-tick solver witness; production build (existing chunk advisory) and legacy-browser smoke3s idle/6s input without reported errors.
- Passed: real native GPU Forward+ stage/menu/modal/jump/arrival captures and compact framing; actual Forward Mobile GPU stage/menu/modal/jump/arrival captures on the desktop GTX1650. Unsupported volumetric/SSAO were not enabled on Mobile. This is a desktop renderer comparison, not an iPhone device result. Successful captures had no reported shader/runtime errors.
- Evidence: docs/ATMOSPHERE.md, ignored artifacts/godot/atmosphere-before.png, polished-*.png, -compact and -mobile-pc variants, atmosphere-report.json / atmosphere-mobile-report.json, native suite and renderer logs. No commit, push, publishing, new commercial service or sibling source edit. Final art acceptance/device performance remain outside these technical results.

Earlier pass follows for history.

---

# Godot stage 01 — hybrid 2D/3D and material audio — 2026-12-09

- Owner rejected the previous native all-3D finish and requested selective 2D, improved light/FX/sound and a real screenshot critique loop using directing-game-visuals, maximizing-game-feel and frontend-design. Stage 01 now selects four locally authored relief PNG depth layers with distant parallax, a carved instrument and continuous cliff/mineral masses. Robot, cape, playable floor, hazards and portal remain 3D; original UI topology, 150 stage definitions and rules remain.
- Iterated on real captures: reduced bright diagram-like contours, filled the central carved structure, joined disconnected rock supports, quieted distant detail, darkened the rough near rock and added material-masked crystal emission plus violet/mint light response. Corrected the portal field's vertical orientation so its luminous arch follows the stone frame. No source reference pixels, downloaded model, image service, new font or runtime package were used.
- Replaced stage-01 generic contact sparks with soft dust and arrival glints in a fixed 64-object pool (24 visible balanced). Existing effects/reduced settings and zero-delta pause apply. Retry now explicitly clears visual/audio feedback even at tick zero. No simulation clocks, jump constants, hazard intervals, input buffers or solver keys changed.
- Added 20 cached procedural sound takes, distance-driven stone footsteps, impact-based landing level, cloth/servo lift, rubble, arrival bells and quiet ambience. Ten pooled voices and separate music/SFX/ambience buses allow tails to overlap. UI clicks skip movement controls; pause/mute/retry are explicit. Actual native Master recording is in artifacts/godot/audio/native-mix.wav; the final 6.29s sample meters -19.0 LUFS integrated / -1.5dB true peak / 3.1LU range. This is a short measured snapshot; perceptual audition and iPhone listening/performance are not certified.
- New title capture exposed a pre-existing image layout defect: assigning TextureRect size before expand mode allowed intrinsic asset dimensions to clip the logo and enlarge SVG/lock icons. Corrected assignment order without moving UI anchors or touch targets. Actual title/HUD were recaptured and layout assertions added.
- Passed: source/Godot parity 601 cases / 134,299 ticks, native runtime 164 checks including all 150 art builds and clean tick-214 win, 22 polish checks, and 14 hybrid/audio checks. Tests cover exact source projection, art-space root projection, trap mesh bounds, bounded particles, pause/reduced/off/retry, distance-driven sound, take variation, mute and PCM endpoints/headroom. Core SHA-256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea.
- Passed: typecheck, 16 unit tests, original solver and production build; existing Vite chunk advisory remains. Playwright captured actual HTML5 menu/stage/jump/arrival with no browser errors. Native Forward+ captured title/menu/stage/settings/pause/languages/jump/arrival/clear/effects-off/balanced/reduced at default and wide/compact requests. Successful runs reported no native shader/runtime errors. The legacy full browser-suite clear-panel timeout is not claimed fixed.
- Native PCK export and isolated startup were verified with the new painted assets/manifest/audio module. The pack is approximately 23.24MB; it is not a standalone executable/iOS package. No commit/push/publication, commercial integration or sibling source edits.
- Evidence and critique: docs/VISUAL_REVIEW.md, SOUND_DESIGN.md, FEEL_TUNING.md, ignored artifacts/visual-review/html-*.png and stage-comparison.png, artifacts/godot/hybrid-before.png, polished-*.png and reports/audio. This is a hybrid procedural art revision, not a verified doubling of visual quality or KRW30,000 release approval. Final owner art acceptance, production asset acceptance, physical controller/device performance and full listening checks remain open.

Earlier pass follows for history.

---

# Godot stage 01 — natural ruins and integrated light refinement — 2026-12-09

- Addressed the owner's feedback about repeated machinery/pedestals and thin neon effects. Stage 01 now uses unequal broken side monuments, a single active nested stone/metal instrument, chipped shared masonry variants, weathered material, fractured rock masses, varied embedded crystal groupings, distant architecture and soft angled light shafts. Continuous recessed cores keep chipped distant masonry supported. No downloaded/generated bitmap art or new package was added.
- Central energy uses a small nucleus, uneven slow filaments, bounded radial haze and real local lighting on physical stone/metal receivers. The mint exit has a double stone arch, soft local radiance and light spill on its threshold; original arrival rings/actor glow and clear timing remain. Existing effects/high/reduced-motion settings are retained. Light energy restores from stored base values, avoiding brightness accumulation after repeated toggles.
- Foreground stone courses now use running bond, ending at every dynamic or empty cell. Walk-plane projection remains exact; a direct static-mesh-bounds check confirms no permanent floor across the original trap. No level/physics/solver rule was changed. Source core SHA-256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea. Original menus, 5x4 pagination, ivory robot/yellow cape and controls remain.
- Passed: native parity 601 cases / 134,299 ticks; native runtime 164 checks including all 150 art builds and original 214-tick clean win; 20 polish checks including rooted minerals, unequal monument hierarchy, bounded light/haze, effects toggles, pause/reduced clocks, retry, projection and actual mesh bounds at the trap.
- Passed: real Forward+ GPU review at default, wide and compact window requests. Actual captured sizes are 1280x852, 1622x1080 and 901x600 because the root maintains aspect ratio. Stage, menu, settings, pause, language, jump, arrival, clear, effects-off, balanced and reduced-motion frames were captured; stage/light/arrival/clear and compact spawn were visually inspected. No shader or runtime errors were reported in the successful final runs. Local review is not an iPhone performance result.
- Passed: TypeScript typecheck, 16 unit tests, unchanged solver witness and production build. The first build hit sandbox parent-directory access denial; the ordinary authorized retry succeeded. Existing Vite chunk advisory remains. Legacy browser reference smoke passed 3 seconds idle / 6 seconds input with stage entry and no console errors/exceptions/crashes. The previously documented legacy full-suite clear-panel timeout was not claimed fixed.
- Passed: final native PCK export (18,538,868 bytes) and startup from an empty isolated project directory. PCK is a resource pack, not a standalone executable/iOS release. No commit, push, publishing, commercial integration or sibling source edit.
- Evidence: ignored artifacts/godot/natural-before.png, polished-stage/menu/settings/pause/arrival/clear/jump.png and -wide/-compact variants; polished-effects-off/balanced/reduced.png and variants; parity.log, runtime-report.json, polish-report.json, review.log and pack-smoke.log. Visual direction and change rationale: VISUAL_DESIGN.md, juice-report.md and juice-changes.md. Procedural materials/meshes remain subject to owner art acceptance; final commercial assets, physical controller testing, on-device performance and store packaging remain unverified.

Earlier pass follows for history.

---

# Godot stage 01 — rooted observatory and reference glass UI — 2026-12-09

- Active runtime is Godot 4.7.2; the owner selected stage 01 as the visual benchmark and explicitly authorized matching the supplied glass UI/menu style. Earlier browser-only scope below is historical. No IAA/IAP, account integration, publishing or changes to the sibling source project.
- Rebuilt the scenery composition under godot/render/sanctuary.gd: layered bonded masonry, tall openings, supported terraces and three piers beneath the ring mechanisms. Six mineral clusters now have masonry caps, .075-unit root penetration, faceted prisms, socket rubble and local contact light. No decorative mineral islands. Near lower foundations omit real void columns, so they do not imply a landing surface below a pit.
- UI now uses translucent blue-gray glass, silver edges, white custom gear/map/pause symbols and round touch controls. The stage selector remains 5x4 with the original locks/pagination. Menu/settings/pause/clear use the same theme and retained licensed localized fonts. Modals take focus and temporarily remove background widgets from focus navigation.
- The native viewport extends to 1280x852 to show foundation depth behind the touch controls. The original 1280x720 collision plane still projects at exactly 40px/unit. A native compact-window spawn crop found during render review was corrected by initializing the source camera follow target on its first update. No rules or stage layouts changed.
- Ready-state robot posing now treats tick zero as visually grounded, avoiding the airborne apex tuck before the first input; World remains untouched. Ambient particles freeze while paused and disappear under reduced motion, including in the native menu backdrop.
- Review of the previous live window exposed a pre-existing native retry animation error: resetting head_follow with an integer made generic lerp reject a float target. The reset now retains a float and uses lerpf; a real 60-tick animated run followed by retry is included in the polish checks.
- Passed: source/Godot parity, 601 cases / 134,299 ticks, comparing scalars/events and final array/scheduler state. Passed: native runtime checks (164 assertions including all 150 stage art builds, source 214-tick clean win, simultaneous touch, pause/retry/remnants and reduced cloth). Passed: targeted projection/rooted-mineral/UI/focus checks. Core TypeScript SHA-256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea.
- Passed: native Forward+ render captures for stage/menu/settings/pause/language/arrival/clear/jump at 1280x852, 1920x1080 and 1024x600. Native art, UI, roots, goal glow, costume and compact spawn were visually inspected. No final shader/runtime errors were reported. One unsupported shader output found on the first pass was removed before final capture.
- Passed: native PCK export and isolated package startup from an empty project directory. The wrapper restores .gdignore import boundaries after Vite regenerates dist, eliminating duplicate asset UID warnings. PCK is approximately 18.52 MB; it is a resource pack, not a standalone executable or iPhone package.
- Passed: TypeScript typecheck/build, 16 unit tests and unchanged solver witness. Web reference regression passed menu, settings, HUD, keyboard, jump, pause, resume/retry but timed out at the old browser clear panel on two attempts, with no console/page errors; do not report that legacy full suite as passing. Native clear-panel flow passed and is the active runtime. No web runtime source was modified by this art pass.
- Evidence: ignored artifacts/godot/polish-report.json, runtime-report.json, parity.log, pack-smoke.log and polished-stage/menu/settings/pause/languages/arrival/clear/jump.png, with -wide/-compact variants. Owner reference: art/references/stage-one-ui-target.png; visual direction: VISUAL_DESIGN.md. Current work is stage-01 art polish, not individual final art acceptance of all 150 stages. Actual iPhone performance, physical controller testing, final commercial art/rights acceptance and store packaging remain unverified. No commit/push/publication.

Earlier work follows for history.

---

# Reference robot, flowing neck cape and stone ruins — 2026-12-09

- Stage 01 robot: larger rounded ivory helmet, wide black visor, cyan eyes, gold ear fittings/antenna, smaller torso and yellow scarf collar. New deformable gold fabric neck cape follows running, jumping, falling and turning with pinned cloth, constrained lengths, overlap and wind. Existing source root, collision, controls and menu/HUD composition are preserved.
- Art: local procedural stone albedo/normal/roughness textures, beveled masonry with missing courses, terraces, three large double stone rings with gold diamond insets/glyphs, violet energy, turquoise faceted crystals, stone portal and shafts. Cool recessed blue-gray ruins contrast with pale walkable stone. Corrected depth shear shows tops and still preserves exact z=0 pixel coordinates. Captures are a procedural interpretation of the supplied reference, not a claim of identical final production quality.
- Passed: typecheck; all 16 unit tests; original clean solver replay, 214 ticks / 43 actions. Core sim SHA-256 remains d0b9025b67fc3a170f5f9eef8ecdca111ad658641ae2d299fbcb0bbc74ba47ea.
- Cloth tests exercise 3,600 ticks of running/jumping/rapid turns, pinned seam, finite bounded positions, body/ground bounds, buffer reuse, immutable input, zero-delta pause, off/reduced static pose, retry and fixed-substep agreement at 60/120Hz. A seam constraint defect found by the new test was repaired before final verification.
- Passed: all 13 source UI/input/browser checks; 9 art checks (including effects-on/off replay equivalence and exact projection); 5 arrival/motion checks; 7 cape browser checks. No reported browser/shader errors. Final native-size stage/robot and idle/run/jump/fall/turn captures inspected. In-app stage 01 refreshed and left open.
- Passed: final build, JS 2,638.95 kB / gzip 649.50 kB, with existing Vite chunk-size advisory. Final production direct-stage smoke passed, 3s idle / 6s input, no reported console errors/exceptions/crashes. A concurrent root-menu smoke attempt timed out waiting for stage entry; the separate full UI suite passed the menu path, and final production smoke explicitly opens stage 01. Temporary production preview server stopped.
- Evidence: ignored artifacts/browser/art-report.json, arrival-report.json, cape-report.json, neon-report.json; art-high.png, cape-character.png, cape-idle/run/jump/fall/turn.png, motion-*.png and exit-arrival-peak.png. User references are retained in art/references, not shipped bitmap textures. No external model/image service or new package was used. No commit/push/publication.
- Scope: 2.5D art remains stage 01 only; stages 02..150 keep their inherited 2D art. Final art acceptance, real iPhone/Safari performance, executable/controller testing and store release remain unverified.

Earlier work follows for history.

---

# Exit, character acting and floor readability — 2026-12-09

- Exit: increased persistent mint emission/light spill and added an exit-local iris, soft rays, three expanding rings, 24 bounded orbiting shards and a vertical arrival beam. Character ceramic has its own emissive material for the arrival glow. The .9s visual sequence peaks at .24s and fits before the original .95s clear-panel callback; no game or UI timing changed.
- Acting: added a visual performance group and articulated knees. A .045s anticipation, 1.19 vertical launch stretch, apex tuck/arm spread, head overlap and impact-scaled landing compression settle naturally over .43s. X/Z scale preserves volume; visual feet remain anchored to the exact source simulation root. No input delay, new jump, physics or hit-stop. Motion is gated by enhanced effects and reduced motion.
- Floor: warm #9b896b metal, #6e6557 inset panels and #e5c99b top plates separate walkable ground from the cool navy background. Walls remain cool. Trap geometry/timing remains authoritative and unchanged.
- Passed: typecheck, all 13 tests (including real-sim motion sequence, root-state immutability, bounds/volume, pause/off/win/retry) and the unchanged stage-01 solver witness, 214 ticks.
- Passed: art browser regression, 9 checks. Passed: new arrival/motion browser checks, 5 checks, including a clean witness's arrival and retry clearing the character glow. Six pose captures and a contact sheet were visually inspected, along with the floor and arrival peak. No reported shader/page errors.
- Passed: final build, JS 2,633.50 kB / gzip 647.43 kB, with the existing Vite chunk-size advisory. Passed: all 13 source UI/input browser checks and final production smoke (3s idle / 6s input), with zero reported runtime errors.
- Evidence: ignored artifacts/browser/arrival-report.json, readable-floor.png, exit-arrival-peak.png, motion-contact-sheet.png and motion-*.png. This remains first-stage procedural art; actual iPhone performance and production-art approval are not established. No commit/push/publication.

Earlier work follows for history.

---

# Stage 01 art and lighting upgrade — 2026-12-09

- Replaced repeated backdrop pillars with three depth-layered crystal/cavern phrases: blue at spawn, violet at the central resonator, turquoise near the actual mint exit. Recessed arches, faceted strata, metal collars, embedded light routes and bounded dust sit behind the unchanged collision plane.
- Added environment reflections, ceramic/metal refinements, shadow maps, emissive floor details, bloom, soft light shafts and an animated local exit-energy shader. Original world/HUD cameras, board, UI and 150 stage rules remain unchanged.
- Added pooled 3D jump/landing sparks, rings, air trails, trap-collapse fragments, death/clear bursts and local light accents through the source simulation-event bridge. No new rules, clock scaling, camera effects or random gameplay input. All effects are presentation only.
- Settings retain the original dialog and add lighting/effects on/off, high/balanced art, reduced motion, local light accents and a toggle for existing camera shake. Respect OS reduced motion and existing scenery-motion settings. High caps particles at 192; balanced at 72; local light accents are at least .35s apart. No new full-screen flashing.
- Passed: typecheck, 11 tests and original solver witness (214 ticks). Passed: build, 2,626.20 kB JS / 645.04 kB gzip, with existing Vite chunk advisory.
- Passed: all 13 original UI/input/browser checks, including new effect/quality setting persistence. Passed: 9 art-browser checks covering source jump event wiring, identical full replay state with effects on/off, pool caps, reduced-motion freeze, exact trap visibility/retry cleanup, balanced shadows and exact z=0 projection. No reported shader/console/page errors.
- Passed: final production-preview smoke, 3 seconds idle / 6 seconds input, with stage entry verified and zero reported console errors, uncaught exceptions or crashes. Captures and reports: ignored artifacts/browser/art-high.png, art-jump.png, art-trap.png, art-balanced.png, art-report.json and neon-report.json. Captures were visually inspected; they remain prototype evidence.
- Added only procedural mesh/material/shader work; no downloaded artwork or new runtime package. iPhone performance, Safari and final production-art acceptance remain unverified. The offscreen transfer and bloom/shadow costs must be measured on real devices. Stages 02..150 remain original 2D art.

Earlier restoration evidence follows for history.

---

# Neon Trickster UI restoration and first-stage 2.5D art — 2026-12-09

## Scope

The owner rejected the redesigned AFTERLIGHT menus and screen composition. The active application now reuses Neon Trickster's original presentation and game flow, with 2.5D world artwork on stage 01. Preserve original UI/layout/controls/150-stage rules; remove ads and service integration. Target an independent iPhone paid release or Apple Arcade submission.

## Implemented

- Restored original loading cover, 5x4 level cards, chapter names, pagination, language/settings dialogs, stage HUD, full board, lower touch deck, camera zoom/follow, pause/retry/clear panels and menu return using curated source code under `src/neon`.
- Imported the owner's 150 existing stage definitions. The independent local manifest activates the source's 100-stage base and 30+20 supplied packs; no stage geometry, IDs or rules changed. Existing lock/progression behavior remains. The original workspace and its release configuration were not modified.
- Stage 01 uses `NeonStageArt` to replace world sprites with a Three.js scene inside the original 1280x720 board. The original Phaser world camera, HUD camera and 1280x852 board-plus-controls composition stay intact. Stages 02..150 retain source 2D artwork.
- Removed ad-offer/shop UI and ad/analytics/native SDK imports. Source native/store IDs, account data and service configuration were excluded. Uses a separate local preview save key. Original local music/SFX, localized fonts and rights notices retained.
- Reuses the unchanged deterministic core through `src/neon/sim.ts`. Three.js receives the same World and never owns rules. Stage 01 trap meshes follow `world.solid`; the existing solver key covers trap state.
- Rejected HTML menus and the previous custom campaign/session remain archived, outside the active entry point. `src/main.ts` now starts original Boot → Title → Menu. `?stage=1` opens the first stage directly.
- Import byte hashes are recorded in `docs/neon-presentation-manifest.json`. New Phaser/EventEmitter3 license notices are included. No commit, push or publishing.

## Verification

- Passed: `npm run typecheck`.
- Passed: `npm test`, 11 tests, including all 150 source stage IDs/schema compilation, first-stage frontend/solver data identity, original three-remnant cap and inherited regression coverage.
- Passed: `npm run solve`, clean first-stage witness, 214 ticks / 43 macro actions. Reachability only.
- Passed: `npm run build`, JS 2,580.55 kB / gzip 632.37 kB. Vite's chunk-size advisory remains.
- Passed: final browser run, 13 checks: original menu/card positions and 150 count; settings; 1280x852 canvas and source HUD/touch coordinates; keyboard movement/jump; pause/freeze/resume/retry; first-stage witness and original clear panel; menu return; actual simultaneous CDP touchscreen movement/jump; source mobile world camera zoom/viewport; original portrait rotation guidance; no console/page errors or crashes.
- Passed: production-preview smoke test at port 5296, with stage entry verified and 3 seconds idle / 6 seconds input; zero reported errors, uncaught exceptions or crashes.
- Inspected captures: `artifacts/browser/neon-menu.png`, `neon-settings.png`, `neon-stage-01.png`, `neon-pause.png`, `neon-clear.png`, `neon-touch-landscape.png` and `neon-portrait.png`. Final browser report: `artifacts/browser/neon-report.json` (ignored evidence, not runtime art).

The initial canvas integration attempted to use a WebGL canvas directly as a Phaser CanvasTexture; the final adapter uses a separate 2D transfer canvas. The final browser run passed after this repair. Removing commercial calls also required preserving their asynchronous boundary so Escape retained its original resume ordering. Earlier failed harness runs are superseded by the final report.

## Remaining

Only stage 01 has 2.5D art; other stages are playable with original 2D rendering. Study meshes are not final production assets. The transfer-canvas rendering path needs measurement on real iPhones; headless Chromium proves neither Safari support nor sustained 60fps. Native packaging, production art, device/controller testing and release preparation remain. This preview uses no old native Game Center or purchase association.


## Web rendering optimization

The Three scene now uploads its canvas into a plain Phaser texture source synchronously. The intermediate Canvas 2D copy and preserved Three framebuffer were removed. Compact game launches use 1088×612 world rendering and smaller bloom targets while retaining the same logical world projection. The rotation overlay keeps a bounded Phaser buffer and suspends Three rendering. Camera filters classify new display objects before drawing instead of scanning the scene each frame. Small mesh bevels use one segment. Clip capture retains the composed Phaser canvas at 24 fps and prefers supported AVC or VP8 encoders.

Stage 5 Chromium software-GPU captures and eight-frame samples are in ignored artifacts/render-performance. Balanced desktop and landscape handset-sized viewport p95 samples changed from 833 to 750 ms and 1033 to 600 ms respectively. Treat these as local software-renderer comparisons. Stage 5 world geometry changed from 248,682 to 107,562 submitted triangles in the balanced frame. Native iPhone performance remains unmeasured.
