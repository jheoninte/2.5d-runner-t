# Stage 01 atmosphere settings — Godot 4.7.2

The subsequent owner-selected mathematical god rays and head-light residue are implemented in separate batched shaders; see BEACON_VFX.md. They use no texture/depth-texture reads and intentionally opt out of double fog attenuation. The Environment fog, AO and calibrated camera profile below remain active.

Applied from the owner's five-step Forward+ proposal using the existing assets. These values are constructed in `godot/render/stage.gd:build_lighting`; they are visible on the running scene's Environment/Camera resources. Stage 01 selects this profile; other stages retain their previous camera/grade.

| Setting | Current value |
| --- | --- |
| Ambient | Color #0d1b2a, energy .25 |
| Tonemap | ACES, exposure .95 |
| Volumetric fog | Density .03, albedo #1a3a4a, emission #081826, emission energy .2, length84 |
| Clear foreground volume | Negative density -.03, 80x50x38, centre (16,7.35,18.5); keeps air between camera and playable plane clear |
| Glow | Screen, HDR threshold1.0, bloom .20, intensity .85 |
| SSAO | Radius1.0, intensity2.0 |
| Directional lights | Sun .6 with shadows; blue rim .3 |
| Native portal | Emissive stone rune material3.8, energy-field power3.6, mint Omni4.2 |
| Painted core/crystals | Core field3.4, violet Omni4.2; material-masked crystal emission3.5 with weak teal Omnis |
| Camera | Perspective35 degrees; distance derived from the original source view height |

Perspective is fitted, rather than freely pulling the camera back: distance = 21.3 / (zoom * 2 * tan(35°/2)). The authoritative z=0 board still projects at exactly40 pixels/unit for normal framing. The existing source camera follow and1.22 compact zoom remain. Background planes at z=-7.5 through-29 and their energy/light anchors are enlarged/repositioned by (distance-z)/distance, preserving the authored composition and alignment. This exposes perspective depth in the real floor/portal without moving collisions.

`painted_plate.gdshader` no longer disables fog. Its internal stone relief remains baked image shading: SSAO cannot invent 3D brick recesses inside that image. Real SSAO/shadows apply to native geometry. The existing painted contact shadows remain on the Mobile path; a dedicated production AO bake for native 3D meshes is still a future asset task.

Forward+ high quality uses volumetric fog. Mobile and balanced quality use Environment Depth Fog with begin=camera distance+2, end=camera distance+37, curve1.4, teal light colour. Effects-off disables the added fog and bloom. Godot4.7.2 Environment/FogMaterial/Camera properties were introspected before implementation, including support for negative FogMaterial density and Depth Fog. No unsupported old-API assumption was needed.

Validation: native atmosphere tests check seven profile/projection/fallback contracts, including full-board collision alignment and decorative/core alignment at both compact camera bounds. Existing polish/hybrid/runtime suites and source parity remain independent checks. Real GPU review ran Forward+ and Forward Mobile on the desktop GTX1650; Mobile PC capture is not an iPhone performance or appearance certification. Evidence: ignored artifacts/godot/atmosphere-*.json, polished-stage/arrival.png, -compact and -mobile-pc variants. No new visual assets, rules or external integration were added.
