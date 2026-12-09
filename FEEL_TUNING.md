# Stage 01 presentation register

Register: a small expressive ivory robot in a quiet, mineral-lit ruin. Preserve the original precision platformer rules. No hit-stop, camera shake, input delay, coyote-time change or added game reward.

Head-light polish: one steady source at the actual antenna, a .24s cyan light tail and .40s drifting motes. A single fixed MultiMesh has32 segment and12 mote slots plus the source, limited to16/6 plus source in balanced mode. It is read-only presentation; idle settles, pause freezes, reduced motion retains only the steady source, effects-off hides it, and retry/death/menu clear residue. Mathematical environmental rays share one other batch. See docs/BEACON_VFX.md for controls and GPU checks.

| Moment | Presentation | Budget / control |
| --- | --- | --- |
| Jump / landing | Existing articulated pose and cape; new soft stone-coloured contact dust, fabric/servo lift and stone landing | 5 / 12 particles, impact-scaled landing; effects and reduced-motion gates |
| Collapse | Muted dust and granular stone/metal cue, separate from successful arrival | 18 particles, observes original collapse event |
| Arrival | Existing actor/rings plus mint glints, brighter arched portal and local spill, four-note resonant chime | 24 glints; existing .9s art / .95s clear ceremony |
| Movement | Distance-driven stone footsteps with three takes, small pitch variation | 58px travel, minimum .15s; no steps while airborne, paused, dead or won |
| Menus | Short soft click on actual menu commands | Touch movement/jump controls do not add menu chirps |
| Static dangers / enemies / projectiles | Retain source silhouettes and active intervals; no decorative scaling of hit areas | No new near-miss rewards or autonomous danger motion |

The contact pool is allocated once per scene: 64 maximum, 24 visible in balanced mode, none under reduced motion/effects off. Zero delta freezes it; retry explicitly clears it even at tick zero. Far planes parallax only when ambient motion is enabled and reduced motion is off. Instrument art and native energy share framing, avoiding compact-camera drift.

`godot/render/contact_fx.gd:TUNE`, `painted_sanctuary.gd:FX` and `godot/audio/soundscape.gd:TUNE` hold the meaningful effect budgets. Existing robot/cape curves are retained. Change presentation independently of World; source/Godot parity is mandatory after a change that could reach game state. Frame captures are aesthetic evidence, not proof of a doubled quality rating or commercial art acceptance.
