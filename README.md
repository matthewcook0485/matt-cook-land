# Matt Cook Land

See [Canton business exteriors](docs/FRONTAGES.md) for the v33 shop list, placement evidence, editable detail kit and QA cameras.

See [Canton storefronts and lots](docs/STOREFRONTS.md) for v32 coverage, model authoring, measurements and known limits.

A mission-free walking and aerial exploration of Canton, Illinois. This branch replaces the old application from a clean tree. It runs locally in the browser. There is no server, login or external tile service.

## Run

Use Node.js 24 and npm. Run `npm ci`, `npm test`, then `npm run dev`. Use `npm run build` and `node tools/release-audit.mjs` before serving `dist/` at an origin root. The package lock pins Babylon.js 9.40.0. The pre-scripts expand the included, license-separated database bundles. Only the build workstation expands the entire archive. Browsers stream nearby cells and load the address register when opening the map.

Walk with WASD and hold Shift to run. Drag the view or use the arrow keys. Press F to toggle aerial exploration, M to search for public addresses or places. The map picks a street near a point. The camera button saves the actual scene as a JPEG. Phones have an on-screen stick, run and view buttons. Settings include sunlight, synthesized wind, rendering detail and performance counters. Add `?gl&stats` to force WebGL and display telemetry.

## Geography and confidence

Canton-AEQD-1 uses WGS84 and a Jones Park origin at 40.556415 N, 90.034846 W. X east, Y up relative to 201.37 metres, Z south, 1 unit per metre. Ground heights are smoothed estimates from 2022 LiDAR with void filling, sampled on a 10 m grid. The runtime tessellates to 5 m with matching triangles for road height. Cells span 200 metres per side and are keyed by floor(x / 200) and floor(z / 200), including negative coordinates.

| Records | Census municipality | Study envelope |
| --- | ---: | ---: |
| Building candidates | 6,848 | 8,043 |
| Public NAD addresses | 6,811 | 7,451 |
| LiDAR height estimates | 6,396 | see individual structure rows |

155.667 km of clipped Census centerlines in the municipality. The wider runtime network has 1,622 Census records and 635 service and track records. The 69,853 canopy peaks are vegetation samples, not a tree survey. No parcel, contact, county-only address or ownership layer is shipped. The 151 additional municipal proxy records and 127 additional outside the boundary are unresolved for public distribution. Private lot lines are not simulated.

`canton/coverage.json` lists cell IDs and aggregate counts. Each cell has structure rows `b`, vegetation triples `t`, water rings `w`, and a 5 m land material classifier `p`. Each building row is [stable ID, pivot X, pivot Z, LiDAR estimate or 0, mapped kind, exterior XZ ring, interpreted landmark label, source, exterior evidence or zero]. The zero sentinel marks inferred heights. Kind `undetermined` indicates a heuristic building type. All facade finishes, inferred front directions, lawn treatments and public realm objects are interpretive. The Majestic, depot, hospital, schools and Redcrest have landmark-specific treatment with varying amounts of detail. The projected legacy footprint BM2066550 is adjusted during rendering to leave space for the plaza. No indoor surveys or access are represented. No date-specific occupancy or tenant claims.

`canton/addresses.json` rows hold the street label, X, Z, address UUID and matching public footprint IDs. Point-in-polygon yields one match for 6,659 rows. Zero and multiple matches remain explicit. Treat all matches as candidates and never infer a verified entrance from a label. Names, access and the status of roads or crossings may differ today.

## Replacing one structure

Use a public ID from a confirmed match and retain the original pivot. Export a single joined glTF 2.0 mesh with embedded materials, applied transforms and metric coordinates. Blender X east, Y north, Z up becomes glTF X east, Y up, Z south. Keep the local origin at grade. Copy the new GLB under `public/art` and add one member to `public/overrides.json`. This example uses the city hall key and an illustrative world-coordinate collision polygon.

```json
{
  "Bbd06c419-a561-4b8d-86a6-a5397293bda6": {
    "file": "/art/city-hall.glb", "yaw": 0, "scale": 1, "up": 0,
    "rights": "cleared", "collider": [-51,35,-27,35,-27,57,-51,57]
  }
}
```

Yaw is clockwise from north in degrees and up is a relative metre adjustment. Supply an accurate collision ring in world XZ. The example is inactive. Validate rights and IDs, run tests, then publish just the two changed assets or rebuild the static distribution. No city data recompilation is needed. Current custom replacements use one mesh at all distances. Standard procedural architecture uses two levels, with near detail and a distant envelope and facade. Revert the manifest to undo a substitution.

## Reproduction

Seven original editable Blender models can be rebuilt using Blender 4.3.2 with `blender -b --factory-startup --python tools/kit.py -- ../authoring`. The editable scene goes outside the public tree. Run `tools/materials.py`, `tools/oak.py` and `tools/sky.py` with Python 3.12, Pillow, NumPy and SciPy to rebuild the texture assets. The art scripts use no photographic pixels.

Anyone can extract the adapted database with `node tools/bundles.mjs`. To regenerate it from the source research, the authoring workstation needs the independent export layers and imagery documented in SOURCES.md. With Python 3.12, NumPy, Pillow, SciPy, pyproj 3.8, rasterio 1.5 and Shapely 2.2, run the commands below in order. The initial roads pass supplies the crossing index if starting without a previously unpacked database.

```sh
node tools/bundles.mjs
python tools/canton.py ../research
python tools/roads.py ../research/export --check
node tools/bundles.mjs pack
npm test
npm run build
node tools/release-audit.mjs
```

The development walkthrough button runs 19 in-engine camera checks. Phone check embeds the game in a 390 × 844 CSS pixel frame. Both controls are development-only. For true device QA, use the public entry on actual hardware.

## House workshop

The 40 Blender assemblies are full entrance compositions with different massing, porch types, attached garages, projecting bays, dormers and upper floors. The renderer fits them to a measured street wall. Main shell, siding, eaves, window rhythm, ridge sections and garden geometry are generated from the individual footprint. The selection uses a stable ID, width, height, area, neighborhood median height and block. The [register](docs/DATA.md) supplies 1,589 exterior schedules. The building override manifest always takes precedence. An architectural classification is an estimate and does not verify a residence or tenant.

From a clean tree, use the following steps with Node 24 and Blender 4.3.2. The example assemblies in the studio file preserve the near geometry and approximate the atlas with base pigments. Ground planes, paths and scenery are drawn by the game. The display layout uses a local front-facing axis per example.

```sh
npm ci
npm test
mkdir -p ../authoring
node tools/census.mjs ../authoring/homes.json
node tools/studio.mjs ../authoring/homes.json ../authoring/studio.json
blender -b --factory-startup --python tools/houses.py -- ../authoring
```

## Performance checks

The renderer shares vertices on the ground grid. Groups of buildings in 50 m squares switch from shells to fitted street detail, with distance hysteresis and one new detailed group constructed per frame. Local collision bins and GLB instances have separate lifetimes from visual LOD. Low and Medium on WebGL2 use a vertex-lit atlas with ground contact masks. High includes a bounded shadow map. WebGPU uses Babylon materials. The shadows painted on the ground are an approximation of afternoon light.

To profile, move aside any prior qa-local directory and run `node tools/route.mjs` after the steps above. Serve only the generated qa-local/dist privately for QA. The default test walks the West Elm route and returns to Jones Park using gameplay movement and collision with no screenshots in the timing window. Its canvas is 704 × 480 CSS pixels on Low, with adaptive internal size. Use /walk.html?views for static camera captures, /walk.html?views&extra for landmarks and neighborhoods and /walk.html?views&homes for one per assigned model. /phone.html embeds the walk in a 390 × 844 viewport. Query tier=1 or tier=2 selects higher quality. Add auto to allow WebGPU. The instrumented build is excluded from both distribution and source control.

Use `/walk.html?views&tour` in the private QA build for all 42 cameras from tools/qa/views.json. Use `&night` for night, `&from=0&to=3` for a slice or `&homes` in place of `&tour` for all 40 housing samples. The walk reads tools/qa/routes.json. This preview uses in-game controls for capture and logging. The separate browser-driver scripts from the recovered branch assume a development hook and are not used for Sites previews. No remote-control hook is shipped in production.

See [v30 runtime measurements and visual checks](docs/QA.md) and the [registry and source audit](docs/DATA.md).
