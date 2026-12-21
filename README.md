# Matt Cook Land

[Play on Sites](https://matt-cook-land.matthewcook0485.chatgpt.site) · [Browser comparison](docs/v22/browser.md) · [City package format](docs/city-package.md) · [Evidence and limitations](SOURCES.md)

Walk out from Jones Park in Canton, Illinois. Navigate at metre scale using a reconstruction of the mapped town and its surroundings. The glass habitat is fictional. Press **C** to see the animated Matt avatar. Use **WASD** to move, drag to look, **Shift** to run or brake, **F** for a car, **B** for the horn and **E** to interact. While driving, **C** changes between chase and driver's views. **M** opens the aerial map. Tap the speaker for audio. Use the left stick and drag the view on touchscreens.

Visit [Redcrest](cities/canton/redcrest.md) on West Elm for a detailed exterior based on measured drawings. Visit the south entrance of [Canton High School](cities/canton/school.md) to see the wing reconstruction. The map also includes the separate Lake Breeze Drive area. You can search roads, selected addresses or outline IDs such as `#2678`, choose a destination or touch the map. Visit Cup of Canton, the Majestic Theatre, the Historic Depot, the Historic Parlin Library, Wesley or the Canton Harvester Inn. The in-game help panel can save a viewpoint in your browser. All seven place visits are outdoor information points. At the current Parlin-Ingersoll Public Library, 205 W Chestnut, the south sidewalk belongs to the new street layer. The building is still an estimate. The historic library on East Chestnut is a different stop.

## Canton release 22

Start at the Jones Park gazebo, then open the map for **West Pine Street**, **South First Avenue**, **West Elm Street**, **North Third Avenue** and **West Spruce Street**. Each has ten new exterior designs. Try **Sunspur Drive-In**, **Fourth Avenue works** and **Lake Canton shoreline** for the commercial, industrial and water treatments. Canton in this game mixes mapped anchors with invented architecture, names and grounds. There is no claim of present-day occupancy or private access.

The [art direction and exceptions](docs/v22/art-direction.md) cover the models, streets, parks, habitat and browser renderer. All 7,915 registered outlines have one primary exterior. See [every decision](docs/v22/outlines.csv), [the 50 adaptations](docs/v22/frontages.md), [matched street views](docs/v22/browser.md), [a continuous trip](docs/v22/motion.md) and [software frame measurements](docs/v22/measurements.md). The building totals describe game coverage. Historical evidence and whole-property acceptance have separate criteria.

## Earlier Canton release 21

In **Map**, choose **West Chestnut porches** for the first revised block. Street-level views also cover Avenue B, West Locust, North Main storefronts, East Chestnut, North Fourth and East Ash. The [50-entry review](docs/frontages.md) accounts for 41 adapted frontages on 38 outlines and nine held submissions. The [registration study](docs/v21/registration.md) records roof measurements and uncertainty. New ground includes 10 driveway traces, 4 walks, 13 paved areas and 11 lawn areas. The authoring sources are [frontages.blend](cities/canton/scenes/frontages.blend) and [frontage_ground.blend](cities/canton/scenes/frontage_ground.blend).

The older city inventory below is the frozen baseline for whole-property acceptance. Exterior revisions leave those reservations open.

The [coverage inventory](docs/registry.md) separates 6,801 municipal outlines, 1,114 buffer outlines and 7,938 frontage records. There are 1,365 mapped road segments touching the two municipal components by vertex, including four in the detached lake area, plus 233 buffer segments. These are game inventories. The [field evidence](cities/canton/buildings-coverage.json) and [six-visit review](cities/canton/interior-audit.md) identify limits on recognition and public access. Redcrest and Canton High School keep their accepted exterior exceptions. No whole property has completed the new review.

Use the [intake contract](docs/property-contract.md), [current pilot controls](cities/canton/library-seam.json), [starter manifest](cities/canton/library-starter.json), [street diagram](docs/library-seam.png) and [route](docs/library-route.md) for the first handoff. The starter is deliberately incomplete. Keep the present shell, independent collision and neighboring lot during review. Private properties have no playable entrances, floor plans or interiors.

Babylon.js 9.40.0 ThinEngine draws the full streamed city, animated avatar and vehicles in WebGL 2. Three.js 0.180.0 supplies CPU camera and matrix math, glTF decoding and animation sampling. Only the Babylon engine owns the GPU draw calls. A worker partitions Blender triangles by size and position. The renderer culls batches and instance placements against the camera, uses lower detail at distance, and switches to a smaller moving target on software or after repeated long frames on hardware. See [measurement conditions](docs/performance.md).

## Build from the saved art

Use Blender 4.3.2 with its bundled Python and NumPy, Node 24.22.3 and npm 11.19.1. Install the exact JavaScript dependencies with `npm ci`. Set `BLENDER` if the executable is outside PATH. Then run one command from the root.

```sh
npm run build
```

The compiler opens the tracked [Blender scenes](cities/canton/scenes), reads face paint, transforms, topology and instance points, and writes a compressed stream for each occupied tile. It also builds an offline-ready static directory with the game and separate navigation data. No GIS service, private archives or API keys are needed. Serve `dist/` over HTTP or HTTPS with no extra content encoding on the gzip payloads inside .mcl files. For local development use `python3 -m http.server 8080 --directory dist`. Open the root page. WebGL 2, modules, workers, Web Audio and DecompressionStream are the targeted browser features.

## Work in Blender

The district sources are the production art. Changes to mesh vertices, object transforms and material diffuse colors in these files reach the browser on the next build. Save a copy before regenerating a layer. Apply modifiers before export. Keep the existing object and material type conventions in the [format guide](docs/city-package.md).

For a single inspection copy of the entire exterior, including live Geometry Nodes tree and parking instances, run the following command. It writes `.cache/canton-all.blend`. Use `center` instead of `all` for a lighter district assembly. The car and cockpit use separate local scenes.

```sh
blender -b -Y --factory-startup --python-exit-code 1 -P author/assemble.py -- canton all
blender -b -Y .cache/canton-all.blend --python-exit-code 1 -P tests/assembly.py
```

Regeneration is optional. `npm run author` replaces the generated source layers from the committed normalized Canton input and the Python modeling modules. Choose a particular layer with `blender -b -Y --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton square`. The other layer names are land, buildings, additions, life, access, yards, rooms (vehicles only), library_street, redcrest, school, schoolyard, landmarks, habitat, frontages, frontage_ground, trade and parks. [Update one building or block](cities/canton/buildings.md) to preserve unrelated art. Blender file headers and editor state may differ on regeneration. The runtime build reads the committed scenes, with stable ordering and deterministic gzip header times.

## Verify

```sh
npm run check
npm run browser
npm run browser -- --mobile --quick
python3 tests/test_property.py -v
blender -b -Y --factory-startup --python-exit-code 1 -P tests/library_street_scene.py -- --chunks
blender -b -Y --factory-startup --python-exit-code 1 -P tests/detail_scene.py
blender -b -Y --factory-startup --python-exit-code 1 -P tests/school_scene.py
blender -b -Y --factory-startup --python-exit-code 1 -P tests/square_scene.py -- dist/chunks
blender -b -Y --factory-startup --python-exit-code 1 -P tests/buildings_scene.py -- dist/chunks
blender -b -Y --factory-startup --python-exit-code 1 -P tests/land_scene.py -- --chunks
blender -b -Y --factory-startup --python-exit-code 1 -P tests/architecture_scene.py
blender -b -Y --factory-startup --python-exit-code 1 -P tests/life_scene.py
blender -b -Y --factory-startup --python-exit-code 1 -P tests/yards_scene.py -- --chunks
blender -b -Y --factory-startup --python-exit-code 1 -P tests/trade_scene.py -- dist/chunks
blender -b -Y --factory-startup --python-exit-code 1 -P tests/parks_scene.py -- dist/chunks
node tests/continuous.mjs
```

The browser test uses Playwright Core with a local Chromium binary, tested with 156.0.8078.79. Set `CHROMIUM` to the executable if it differs from /usr/bin/chromium. It opens the real index.html in an isolated browser, fulfills requests from the distribution without an HTTP server and uses software WebGL. Screenshots and a replay log default to `.cache/screens/`. The mobile flag emulates a touch viewport. It cannot establish physical device performance. The in-game route check is under **?**.

After publication, run `npm run browser -- --live` and `npm run browser -- --live --mobile --quick` with a build of the deployed GitHub revision. These opt-in checks load the public URL directly, confirm the city archive digest against the local release and perform the same route checks. The live test uses HTTPS_PROXY when set.

To reproduce the narrow edit proof, run `blender -b -Y --factory-startup --python-exit-code 1 -P author/main.py -- proof`, `node build.mjs --proof`, then `npm run browser`. The proof saves and reopens the Elm frontage before adding the tilted drink as an independent Blender edit. Run `npm run build` again before using the full game. The release tests verify the source sign and all district mesh records against the compressed tile bytes.

## Release and rollback

GitHub main is the source of truth. Tracked content includes source scenes, normalized data, authoring scripts, rigged avatar export, tests and evidence. Generated dist, editor backups, node_modules and working assemblies stay out of GitHub. Check remote revisions before releasing. From a clean commit run the full build, verify `dist/release.json`, test, then transfer that source and its matching dist to the existing Sites project. Keep the current audience. See [release checks](docs/release.md).

The [previous GitHub source](https://github.com/matthewcook0485/matt-cook-land/tree/f58abf4d879c3e27a3c39c6ad17818a0cb34b30d) and Sites version 21 remain the rollback pair. Prior engine files and generated blocks are in that history. The renderer loads the Blender stream, detailed models exported from their saved Blender scenes and the existing rigged avatar.
