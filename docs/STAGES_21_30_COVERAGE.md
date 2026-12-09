# Stage21–30 refinement and coverage — 2026-12-09

Intent: learn a trap, then beat it through deliberate launch, braking, jump and landing choices. Core interaction remains the original side-view movement/jump in a finite150-stage campaign. This delivery is the next ten-room batch.

| Stage | Existing identity retained | Kept refinement | Clean win ticks before → after |
|---|---|---|---|
|21|First two spring launches|Pop spike(26,5) guards final approach; launch/air steering can bypass it|194→194|
|22|Midair key and second launch|Quick landing hatch(27,8), empty cell below; commit to the exit instead of stopping|203→208|
|23|Summit key, lower catch exit|Pop spike(24,13) on the descent-side approach encourages controlled inward landing|298→310|
|24|Key then high leftward U-turn|Crumbling takeoff lip(14,4); preserve adjacent stable stones|300→300|
|25|Upper/lower keys then return to spawn-side exit|Slow hatch(10,15) interrupts the lower return; the existing lower catch remains|468→468|
|26|Alternating belt directions and mid-route key|Pop spike(24,13) demands a dismount from the last rightward belt|216→230|
|27|Left key under counterflow, then upper-right key|Tethered overhead rock(26,6) pressures the upper traverse/return|290→290|
|28|Low belt route to raised finish|Pop spike(27,10) guards the final ledge|208→208|
|29|Spring ascent, top key, return onto moving ridge|Key(27,6) starts crumble at(24,7),(25,7) after24ticks; solid summit banks remain|355→355|
|30|Cross right, collect key, reverse belt and return left through gate|Slow hatch(23,15) weakens the outbound landing/return bank|346→339|

Coordinates are zero-based. Existing14-tick hidden-spike arming, trap delays and20-tick crumble lifetime remain. Shorter or identical solver time is not a difficulty verdict: an airborne or decisive route can deliberately bypass a trap. Existing prior-stage mechanics and IDs are unchanged. No core-rule edit in this batch; core hash70a52c823b68e79e44a9ef17f7f2bcf3241f827d12e9d2423c9741f0ae04d893.

## Evidence

- All150definitions validate. Unit suite41passes, including fresh21–30witnesses with renderer world-immutability, source launch/reset, source belt reversal/keying, lock masks, source-supported mineral sites, quiet/pause/reset and exact summit crumble threshold. Original01and prior01–20witnesses remain covered.
- New ten-room search/replay uses real core rules and minimum5-tick jump holds. Each solution is replayed fresh twice. Before/after tapes retained; no shell-dependent proof.
- GPU browser captures/replays pass all21–30: initial devices/locks, source-event action frames, clean wins, reset and no browser/shader errors. New21/26/30initial/action frames can be compared with before captures at the same viewport. Before data and before runnable dist snapshot are in artifacts/chapter-three.
- Real CDP touch input on844x390browser emulation passes simultaneous movement/jump and clean release.30key-induced belt reversal, quiet/off static arrows, portrait rotation guide and31original-renderer boundary pass. This is not physical iPhone performance testing.
- Matched deterministic1200-tick before/after policies: idle, always-right and fixed48-tick jump rhythm each0/10wins; fresh solver witnesses10/10in both versions. Counts/gaps for source jump/spring/key/pop/fall/trap/crumble and belt occupancy in policy-report.json. These policies establish basic gates/reachability, not human fun or a calibrated difficulty curve. No score economy; a score ratio is inapplicable.

## Scheduled review / limits

Required motifs appear in source-event/action captures; UI still uses original title/count/buttons and no new panels. Source sound/haptics continue at existing events. New VFX remain in existing bounded pools, respect reduced/effects-off/ambient settings and existing flash limits. No new scoring/stall reward exists; idle cannot complete. Hazards remain source rectangles at original per-tick speeds. New falling-rock top is above the upper traverse, rather than appearing at the player's feet. Replays/targeted tests cover pause and fresh reset. Rule cues remain static when optional effects are disabled.

No independent blind reader or human session was available in this pass, and audio mix/listening/performance was not re-certified; those checks are recorded as not run, not deferred or passed. No new soundtrack/sample/mix change. Human timing/fun remains uncalibrated. Useful next play observation: in30, after taking the right-hand key, does the amber belt reversal make the return choice clear before the first jump? In23, does the lower catch remain readable while avoiding the new spike?

This extends procedural preview art, not production rights, controller/executable/store or physical-device acceptance. No commit, push or publication.
