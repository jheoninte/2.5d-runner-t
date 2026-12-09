# Stage 01 visual feedback review — 2026-12-09

## Current ray/beacon pass

Owner selected mathematical additive god rays and specifically requested residue from the head light during movement. R-01: replace the existing shaft drawing in painted_sanctuary.gd with shared god_rays.gd/god_ray.gdshader, using stage.gd:update_art for the clock/settings. R-02: add head_beacon.gd/beacon_vfx.gdshader after robot posing, bound to the actual imported bulb, with fixed segments/motes and explicit reset/menu hiding. Parameters and direct GPU checks are in docs/BEACON_VFX.md. No new mechanic, shake, hit-stop or audio was added.

Scanner before/after:104→106 files and541→548 functions; movement10→11, camera15→16; legacy web timescale_zero advisory unchanged. The heuristic does not infer full MultiMesh feedback. Actual Forward+/Mobile GPU assertions and frame/video review provide that evidence. The first dummy-headless inspection returned unusable MultiMesh reads, so the dedicated rays test explicitly runs a real renderer. Overdue evergreen metadata remains recorded; no unavailable refresh is claimed.

## Current hybrid pass

User explicitly requested the three visual/feel/UI skills and screenshot self-review, then authorized changing stronger-looking parts to 2D. Active implementation and the actual critique loop are in docs/VISUAL_REVIEW.md. FEEL_TUNING.md maps event budgets and SOUND_DESIGN.md records synthesis, buses and measured audio. No mechanic or new game concept was introduced.

Applied findings: S-H01, overly geometric repeated native scenery → four relief depth plates with live 3D interaction; S-H02, generic contact spark identity → capped soft dust and arrival glints; S-H03, one overwritten chirp per event → 20 cached material takes/ten voices, source-distance steps and pause/mute/retry handling; S-H04, clipped title/oversized icons found in actual screenshots → expand-mode ordering and explicit layout assertions. These were observed in stage.gd, main.gd and presentation.gd; implementation modules are named in the referenced docs.

Scanner snapshots with audio: 98 → 103 files, 506 → 537 functions; jump moments 23 → 24 and movement 9 → 10. The old legacy-web timescale_zero advisory remains unchanged. Native shader composition and material timbre are not inferred by that heuristic; live captures, source parity and dedicated native assertions supply the relevant evidence. Prior evergreen maintenance/tooling limitations remain; no host skill refresh is claimed. Existing uncommitted work was retained and no commit was made.

Owner finding: identical ring machinery and repeated mineral pedestals looked synthetic; thin emissive outlines did not give the reference's integrated light/material response.

Applied priority: restructure scenery around one active instrument, support minerals with uneven rock/masonry masses, give light real stone/metal receivers, retain a clear pale collision plane, and replace uniform spirals with a small nucleus and uneven slow filaments. No new gameplay mechanic, screen shake, hit-stop or input timing was introduced.

Direct checks: native source parity, play/pause/retry/clear and multi-touch, exact projection, six embedded roots, different broken monument counts, bounded radiance/light budget, repeated on/off without intensity drift, pause/reduced-motion clocks, static mesh bounds excluding the trap, and real GPU stage/menu/arrival captures. `docs/STATUS.md` records executed results.

Heuristic scanner before/after: 96 → 98 source files, 490 → 506 functions; moment counts and the pre-existing legacy-web `timescale_zero` advisory are unchanged. It does not recognize the complete native shader/receiver relationship. Its counts are not aesthetic validation and are not a newly discovered native time-scale bug. Raw snapshots: ignored `artifacts/godot/natural-before.json`, `natural-after.json`.

The host skill's overdue maintenance status and unavailable evergreen tooling are recorded in `juice-changes.md`; no refresh is claimed. Final commercial art judgment, real iPhone frame time/thermal behavior and physical controller checks remain outside this local evidence.
