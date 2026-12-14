# Asset manifest

Every file that ships in `public/` (and so in the build) must have a row here. A test (`test/seed_log_and_registries.test.js`) fails if a
file in `public/` is missing from this list or a row points at a file that is not there. No new asset ships without an
entry. Rule from Sego: graphics are generated in code; the exception is a model whose licence is clearly permissive.

| File | What it is | Source | Licence status | Used by |
|---|---|---|---|---|
| _(none)_ | No third-party file ships. The Mixamo "X Bot" model (`Xbot.glb`, licence unconfirmed) was removed in v8.6 together with its loader. | | | |

## Bundled libraries

Three.js (MIT) is bundled into the JavaScript. The build writes its notice to `dist/third-party-notices.md` (`build.license` in `vite.config.js`).

## Not assets (generated at runtime, nothing to license)

Stadium, crowd, sky, pitch, kit, flags (`flagDataURL`), all sounds (`src/audio.js` synthesises them), splash and UI are
produced by code in `src/`.

## Candidate under evaluation (not shipped)

Quaternius "Universal Base Characters", CC0. See the v7.0 character spike report in `docs/archive/ROADMAP_shipped_phases.md`. It is listed here
only when a file is actually added to `public/`, with the download date and URL.
