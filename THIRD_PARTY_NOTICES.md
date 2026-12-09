# Third-party notices

The proprietary game source is not granted an open-source license by this file.

## Distributed runtime components

- Three.js, copyright its contributors, MIT. Full notice: `public/licenses/three-MIT.txt`, shipped as `licenses/three-MIT.txt` in the build. This includes its bundled addon geometries, environment, geometry batching utilities and postprocessing passes used here.
- Nunito font subsets, SIL Open Font License 1.1. Full notice: `public/fonts/nunito-OFL.txt`, shipped as `fonts/nunito-OFL.txt`. Origin and subset history: `docs/PROVENANCE.md` and `docs/source-manifest.json`.

- Phaser 3 and EventEmitter3, MIT. Full notices: `public/licenses/phaser-MIT.txt` and `public/licenses/eventemitter3-MIT.txt`.
- Original localized font subsets and licenses are retained under `public/fonts/`; see `SOURCES.json` and the OFL notices there.

## Development-only tools

TypeScript (Apache-2.0), Vite (MIT), Playwright (Apache-2.0), tsx (MIT), Node/Three type declarations and their dependency licenses remain in the installed packages. Re-audit dependency and binary notices when choosing a desktop packager, adding assets or producing a distributable executable. This prototype does not ship a browser executable or a desktop shell.

The owner-supplied original soundtrack is inherited; see docs/PROVENANCE.md. No analytics or advertising SDK is bundled.
