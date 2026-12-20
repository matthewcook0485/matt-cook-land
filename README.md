# Matt Cook Land

[Play on Sites](https://matt-cook-land.matthewcook0485.chatgpt.site) · [Browser captures](docs/playtest.md) · [City package format](docs/city-package.md) · [Evidence and limitations](SOURCES.md)

Walk out from Jones Park in Canton, Illinois. Navigate at metre scale using a reconstruction of the mapped town and its surroundings. The glass habitat is fictional. Press **C** to see the animated Matt avatar. Use **WASD** to move, drag to look, **Shift** to run or brake, **F** for a car, **B** for the horn and **E** to interact. While driving, **C** changes between chase and driver's views. **M** opens the aerial map. Tap the speaker for audio. Use the left stick and drag the view on touchscreens.

Visit [Redcrest](cities/canton/redcrest.md) on West Elm for a detailed exterior based on measured drawings. Visit the south entrance of [Canton High School](cities/canton/school.md) to see the wing reconstruction. The map also includes the separate Lake Breeze Drive area. You can search roads, selected addresses or outline IDs such as `#2678`, choose a destination or touch the map. Visit Cup of Canton, the Majestic Theatre, the Historic Depot, the Historic Parlin Library, Wesley or the Canton Harvester Inn. The in-game help panel can save a viewpoint in your browser. Room plans, unobserved facades, displays and stories are interpretations.

## Build from the saved art

Use Blender 4.3.2 with its bundled Python and NumPy, Node 24.22.3 and npm 11.19.1. Install the exact JavaScript dependencies with `npm ci`. Set `BLENDER` if the executable is outside PATH. Then run one command from the root.

```sh
npm run build
```

The compiler opens the tracked [Blender scenes](cities/canton/scenes), reads face paint, transforms, topology and instance points, and writes a compressed stream for each occupied tile. It also builds an offline-ready static directory with the game and separate navigation data. No GIS service, private archives or API keys are needed. Serve `dist/` over HTTP or HTTPS with no extra content encoding on the gzip payloads inside .mcl files. For local development use `python3 -m http.server 8080 --directory dist`. Open the root page. WebGL 2, modules, workers, Web Audio and DecompressionStream are the targeted browser features.

## Work in Blender

The district sources are the production art. Changes to mesh vertices, object transforms and material diffuse colors in these files reach the browser on the next build. Save a copy before regenerating a layer. Apply modifiers before export. Keep the existing object and material type conventions in the [format guide](docs/city-package.md).

For a single inspection copy of the entire exterior, including live Geometry Nodes tree and parking instances, run the following command. It writes `.cache/canton-all.blend`. Use `center` instead of `all` for a lighter district assembly. Interiors and vehicles are separate source scenes at local origin.

```sh
blender -b --factory-startup --python-exit-code 1 -P author/assemble.py -- canton all
blender -b .cache/canton-all.blend --python-exit-code 1 -P tests/assembly.py
```

Regeneration is optional. `npm run author` replaces the generated source layers from the committed normalized Canton input and the Python modeling modules. Choose a particular layer with `blender -b --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton square`. The other layer names are land, buildings, additions, life, access, yards, rooms, redcrest, school, schoolyard, landmarks and habitat. [Update one building or block](cities/canton/buildings.md) to preserve unrelated art. Blender file headers and editor state may differ on regeneration. The runtime build reads the committed scenes, with stable ordering and deterministic gzip header times.

## Verify

```sh
npm run check
npm run browser
npm run browser -- --mobile --quick
blender -b -Y --factory-startup --python-exit-code 1 -P tests/detail_scene.py
blender -b -Y --factory-startup --python-exit-code 1 -P tests/school_scene.py
blender -b --factory-startup --python-exit-code 1 -P tests/square_scene.py -- dist/chunks
blender -b --factory-startup --python-exit-code 1 -P tests/buildings_scene.py -- dist/chunks
blender -b --factory-startup --python-exit-code 1 -P tests/land_scene.py
```

The browser test uses Playwright Core with a local Chromium binary, tested with 156.0.8078.79. Set `CHROMIUM` to the executable if it differs from /usr/bin/chromium. It opens the real index.html in an isolated browser, fulfills requests from the distribution without an HTTP server and uses software WebGL. Screenshots and a replay log default to `.cache/screens/`. The mobile flag emulates a touch viewport. It cannot establish physical device performance. The in-game route check is under **?**.

After publication, run `npm run browser -- --live` and `npm run browser -- --live --mobile --quick` with a build of the deployed GitHub revision. These opt-in checks load the public URL directly, confirm the city archive digest against the local release and perform the same route checks. The live test uses HTTPS_PROXY when set.

To reproduce the narrow edit proof, run `blender -b --factory-startup --python-exit-code 1 -P author/main.py -- proof`, `node build.mjs --proof`, then `npm run browser`. The proof saves and reopens the Elm frontage before adding the tilted drink as an independent Blender edit. Run `npm run build` again before using the full game. The release tests verify the source sign and all district mesh records against the compressed tile bytes.

## Release and rollback

GitHub main is the source of truth. Tracked content includes source scenes, normalized data, authoring scripts, rigged avatar export, tests and evidence. Generated dist, editor backups, node_modules and working assemblies stay out of GitHub. Check remote revisions before releasing. From a clean commit run the full build, verify `dist/release.json`, test, then transfer that source and its matching dist to the existing Sites project. Keep the current audience. See [release checks](docs/release.md).

The [previous GitHub source](https://github.com/matthewcook0485/matt-cook-land/tree/d2145707429c3a996506f121613af8501ac2f875) and Sites version 16 remain rollback points. Prior engine files and generated blocks are in that history. The renderer loads the Blender stream, detailed models exported from their saved Blender scenes and the existing rigged avatar.
