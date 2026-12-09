# AFTERLIGHT development

This is a separate premium 2.5D game, repository `jheoninte/2.5d-runner-t`. Read `docs/CREATIVE_BRIEF.md`, `docs/ARCHITECTURE.md`, `docs/PROVENANCE.md` and `docs/STATUS.md` before substantive work.

- Preserve the source Neon Trickster project. Do not copy its app/service IDs, secrets, monetization, user information or store automation.
- Physics belongs in `src/core`; renderer must never own rules. Every new rendered mechanic needs a sim rule and a solver key/replay audit.
- After level/physics changes run `npm run typecheck`, `npm test`, `npm run solve`; after runtime changes also run build and browser verification.
- Procedural study geometry is not final production art. Maintain asset rights and capture evidence. Package release requires final assets, performance, controller and executable testing.
- Do not commit, push or publish unless the user requests it. Never commit secrets, generated test artifacts or node_modules.
- This repository has no association with the old App Store Connect app or its TestFlight group. Any future new-app TestFlight setup needs the new app's actual identifiers and the owner's tester instructions.
