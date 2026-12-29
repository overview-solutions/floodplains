# Floodplains

This repository holds the Short’s Family Farm atlas, the regional watershed viewer and a separate farm design concept. Read [README.md](README.md) for the map sources, scenario assumptions and known limits.

## Run and check

Run commands from the repository root.

- Preview the atlas and concept with `./Start-Floodplains.command --no-browser` (Python 3.9+). Open the printed `127.0.0.1` URLs. If port 8794 is busy the launcher picks a free port automatically.
- After changes to the atlas, reuse a running preview of this checkout or start it directly. Check for the current feature before reporting that it is running. A dashboard or the older farm concept can point to a different checkout.
- If the environment denies loopback binding (`EPERM` or `EACCES`), rebuild the offline atlas with `node scripts/standalone.cjs Chimacum-LiDAR.html` and provide the generated file. Report any browser checks you could not perform. To preview the clocks on a running server, open `/?clocks#farm`.
- Run `node --test tests/*.test.cjs` with Node.js 20+ and `git diff --check`. No package install is needed for the atlas.
- For map changes, check `#farm` and `#watersheds/chimacum` in the browser. Switch between relief and 3D and confirm that selections and overlays line up. For changes to asset loading, also open a fresh offline export.

## Where to edit

- `docs/` is the GitHub Pages site. Keep asset paths relative so the site works under `/floodplains/`. Preserve `docs/.nojekyll` and the legacy redirect at `docs/Chimacum-LiDAR.html`.
- `docs/atlas.js` handles map interaction and rendering. Use `planning.js` for lot selection, `pricing.js` for calculations, `watersheds.js` for drainage views and `cycling.js` for bike layers. Keep the vendored Three.js license with the library.
- `docs/loader.js` reads both hosted and embedded data. The offline exporter inlines every non-hidden file in `docs/data/`. Keep raw surveys, private notes and intermediate files outside `docs/`.
- Edit the sources under `concept/` and rebuild `concept/Shorts-Farm.html` using the [README instructions](README.md#rebuild-the-farm-concept). Keep the concept and its local integration out of the Pages site.

## Data and calculations

- Record the source, date, coordinate system, units and processing steps for changed layers. Distinguish observations, traced boundaries and modeled scenarios in the interface.
- Keep projected calculations in NAD83 / UTM zone 10N (meters). Convert feet at the boundary. Calculate areas before simplifying geometry for display.
- Match field order in `farm.json` and `tributaries.json`. Check both channel scenarios across all 13 buffer widths. Subtract the shared area once when combining flood and buffer footprints.
- Keep full-lot and affected-area estimates separate. Round only for display. Add a regression test for changes to calculations, geometry joins or binary layouts.
