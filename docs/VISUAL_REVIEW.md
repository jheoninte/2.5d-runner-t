# Screenshot review loop — 2026-12-09

Latest ray/beacon review: compared actual run/jump/idle crops and a120-frame native replay. The trail stays above the visor, curves with jump/turn motion and dissolves back to a small source. Broad shafts focus the central instrument without adding another UI or game cue. Forward Mobile and compact native captures retain the same shader shapes; environment post-processing remains renderer-dependent. A sustained balanced-mode GPU check was added to prevent periodic gaps when the ring buffer wraps. Budget/settings/technical limitations are in BEACON_VFX.md.

Requested skills: directing-game-visuals, maximizing-game-feel, frontend-design. The generic Wave/turret/card example was mapped to this platformer's real states. The browser reference stayed Phaser/Three.js and Godot remained the active app.

Evidence collection:

- `node tools/compare-art.mjs`: real Playwright menu, stage, jump and original clean arrival captures under ignored `artifacts/visual-review/html-*.png`; source witness wins at tick 214 and no browser errors were reported.
- `node tools/godot.mjs review`: real native title, menu, stage, jump, arrival, clear, modal, quality/off/reduced captures. No still-image gallery is represented as a live HTML5 game. Compact/wide requests also exercise original camera framing.
- `artifacts/godot/hybrid-before.png` preserves the rejected previous native art. `artifacts/visual-review/stage-comparison.png` places HTML5 / previous Godot / hybrid native at the same display size.

Critique → revision:

1. Previous native: equally prominent hard-edged masonry/rings and uniform pedestal framing overwhelmed the small character. Changed stage 01 to four illustrated relief planes, quieter distant vaults, an intact carved instrument, broken side remains and rooted crystal/cliff silhouettes. The actor, playable plane, hazards and portal remain live 3D.
2. First hybrid capture: bright outlines, separate flat rocks and empty wire-like rings still looked diagrammatic. Joined rock masses to continuous cliffs, added carved radial backing/engraving and material variation, reduced distant exposure and softened the far plane.
3. Second hybrid capture: rough cliff noise was too prominent and light did not belong to the plate. Darkened the near plate, added material-masked crystal emission and localized violet/mint light response. Fixed the vertically inverted portal field so the luminous top follows the stone arch; slow wisps replace the repeated vertical barcode.
4. Title capture revealed a clipped logo and oversized SVG icons. TextureRect's original minimum image size clamped dimensions because expand mode was assigned too late. Set it before image/size assignment for title, mascot, locks and HUD icons. Added layout assertions and recaptured the actual title/HUD.
5. Event captures: switched ordinary contact from generic luminous sparks to soft dust, retained arrival-specific glints/rings, and verified caps, pause, reduced motion and exact retry cleanup. UI topology and touch targets did not move.

Remaining visual gap: these are locally authored procedural relief paintings and meshes, not commissioned final production assets. Repeated architectural motifs and the simple original robot are still visible. Do not label this work “twice as good”, identical to the supplied reference, or accepted for a KRW30,000 release. This pass establishes a different hybrid implementation and concrete comparison evidence; the owner judges the art result. On-device sustained performance, physical controller and final asset acceptance remain separate.
