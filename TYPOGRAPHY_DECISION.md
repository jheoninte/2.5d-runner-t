# Typography decisions

## Exit key counter — 2026-12-10

Use the existing emphasis/heading stack and800weight for numeric exit counts, matching the supplied PAUSED reference. The Latin digits/slash resolve to bundled Neon Display (Lilita One), already licensed under OFL at public/fonts/lilita-OFL.txt with source/hash in public/fonts/SOURCES.json. No new external font, weight or asset is adopted. Other localized text retains its existing regional fallbacks.

Counter size24px(previously30), centred, with2pxdark outline for legibility on metal. Locked yellow and unlocked mint colors remain source-driven. Fix its world-space centre20pxbelow the source doorway's floor plane. Never switch it around HUD panels, screen edges or camera zoom. Door hops follow the same source pose with a constant offset, without idle wobble.

Evidence: artifacts/key-label native/mobile captures and report.json; tools/key-label-check.mjs. Reference crops are comparison-only, not runtime assets.
