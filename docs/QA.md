# Canton v30 verification

## World and appearance

A clean install uses the lockfile, expands the public bundles and runs 15 tests. The renderer walks 8,043 study-area buildings through both detail paths in the geometry test. It checks finite coordinates, stable keys, surface triangles, override validation, road continuity, collision bins, fitted ridge parameters, opening changes, isolation of the register, all forty fitted house styles and preservation of common geometry while shells switch. The release audit compares public asset hashes to the built copies and checks for excluded data. The production output totals 33,681,016 bytes before transport compression. See [the evidence and licensing audit](DATA.md) and [attributions](../SOURCES.md).

The local authoring scene was built in Blender 4.3.2. The studio includes the fitted building bodies and individual editable fronts. Browser captures show the actual streamed architecture. A census of the near dispatcher gives 6,493 assigned candidates. Some small or mixed buildings may be misclassified. These are inferred exterior designs, not verified household or tenant counts.

| Kit | Count | Kit | Count |
|---|---:|---|---:|
| court | 139 | coach | 150 |
| gablewing | 258 | eyebrow | 53 |
| awning | 201 | sunroom | 159 |
| longdeck | 224 | hood | 213 |
| prairie | 133 | oriel | 61 |
| cottage | 190 | folk | 83 |
| duplex | 186 | eyrie | 102 |
| butterfly | 191 | split | 155 |
| dutch | 64 | lattice | 93 |
| patio | 159 | gallery | 73 |
| carport | 189 | victorian | 74 |
| cross | 215 | square | 123 |
| stoop | 793 | colonial | 41 |
| dogtrot | 169 | lancet | 96 |
| veranda | 290 | shed | 100 |
| bay | 239 | cape | 39 |
| bilevel | 128 | portico | 62 |
| screen | 223 | tudor | 54 |
| bungalow | 306 | craftsman | 116 |
| ranch | 302 | saltbox | 47 |

## Camera checks

The private QA build uses the recovered 42 camera poses and 17 route waypoints in tools/qa. The v29 reference came from e6bee28. The paired image set uses e01f1e1 for v30. The visual check included downtown, industrial and rail sites, parks, hospital, retail, schools, residential areas and the airport. The recovered viewpoints are retained verbatim for comparison. A few aim at an adjacent wall, landscaping or water, including the depot and Lakeland Park. The 28 arrival views on d688f7b give an additional check from better approaches. Use /walk.html?views&arrivals in the private build. The forty model samples were captured separately on ae1fbf5 and checked against active model names. Later changes include driveway and planting adjustments, shell batching, additional signs and dedicated arrivals. A tree or pole can obscure part of an elevation. The source contains the camera schedules, not the private reference photographs.

High night mode at Jones Park and City Hall selected WebGL2 automatically and showed lit windows. High detail and shadow refresh were very slow on the cloud browser. Native WebGPU and physical mobile Safari remain unverified. The phone test embeds the game at 390 × 844 in desktop Chromium and uses the same simulated walking inputs. It does not emulate a mobile GPU or real touchscreen.

## West Elm round trip

Use Node 24, npm ci, npm test, node tools/route.mjs and serve qa-local/dist at the origin root. Download the route log after the return and run python tools/qa/summary.py on the JSON. The timer starts after the first cells are ready. No screenshots during the timed run. Gameplay movement and collision run from Jones Park down West Elm to First Christian Church and back, approximately 809 metres. The return reuses cached data. Browser caches were not flushed. The view uses Low with WebGL2 forced at 704 × 480 CSS pixels, finishing at 475 × 324 after normal adaptive scaling.

Chrome reported eight threads, ANGLE, AMD Radeon RX 9070 XT, radeonsi gfx1201, Mesa 25.2.1 and WebGL 2.0. GPU queries are asynchronous. Frame time includes scheduling and browser overhead. Timings vary on the shared host. The earlier published v29 reading of 13.19 FPS was on a different adapter. The fresh v29 run is the closer comparison.

| Pass | FPS | p95 ms | Worst ms | Mean GPU ms | Mean draws | Mean triangles | Frames >250 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| v29 replay | 12.92 | 122.1 | 284.4 | 62.02 | 29.00 | 54,172 | 1 |
| First cluster pass | 9.70 | 180.5 | 439.2 | 78.68 | 27.73 | 24,103 | 10 |
| Billboards and far batches | 8.63 | 217.6 | 545.3 | 92.28 | 26.76 | 30,961 | 30 |
| Cell shells and native array | 14.35 | 118.8 | 311.1 | 51.46 | 18.36 | 34,883 | 2 |
| Garage and lighting pass | 11.56 | 155.3 | 319.2 | 64.39 | 18.40 | 34,395 | 8 |
| Low visibility cache test | 11.12 | 167.9 | 307.1 | 67.09 | 18.59 | 35,630 | 9 |

Cutting triangles alone was insufficient. The later renderer shares the distant terrain batch, rotates cutouts on the GPU, merges shell spans into the cell, repacks their indices only at LOD changes and uses native WebGL2 texture array sampling with an atlas fallback. Collision remains separate. The last experiment with cached culling and ordered draws was left out. The higher tiers retain richer material sampling and High has local shadows. The window lighting model is approximate, and the ground contact masks do not track the sun. Some trees are camera-facing cards. Strip mall parking, park details, rail corridors, side elevations and storefronts remain stylized. There are no missions, vehicles or private interiors.

| Release metric | Min | Mean | p95 | Max |
| --- | ---: | ---: | ---: | ---: |
| ms | 31.200 | 86.505 | 155.300 | 319.200 |
| sim | 0.000 | 1.659 | 2.600 | 205.100 |
| render | 0.800 | 4.836 | 14.100 | 150.400 |
| collision | 0.000 | 0.173 | 0.100 | 172.400 |
| gpu | 23.216 | 64.395 | 115.709 | 235.174 |
| draws | 13.000 | 18.404 | 23.000 | 25.000 |
| shadowDraws | 0.000 | 0.000 | 0.000 | 0.000 |
| visible | 2.000 | 3.873 | 4.000 | 5.000 |
| loaded | 6.000 | 7.572 | 9.000 | 9.000 |
| disposed | 0.000 | 10.146 | 23.000 | 25.000 |
| cache | 6.000 | 10.297 | 12.000 | 12.000 |
| meshes | 13.000 | 25.765 | 39.000 | 49.000 |
| vertices | 60,863.000 | 86,458.567 | 117,389.000 | 142,886.000 |
| triangles | 20,193.000 | 34,394.907 | 51,320.000 | 62,829.000 |
| heap | 102,194,073.000 | 124,099,730.482 | 142,159,345.000 | 158,146,647.000 |

**Desktop** completed 1,415 frames in 122.40 seconds (11.56 FPS, p95 155.3 ms, worst 319.2 ms). Final canvas 475 × 324. There were 0 city load errors and 0 HTTP errors recorded. Estimated end geometry was 12.8 MiB, textures 89.0 MiB.

**Phone viewport** completed 1,867 frames in 122.03 seconds (15.30 FPS, p95 111.7 ms, worst 431.8 ms). Final canvas 263 × 570. There were 0 city load errors and 0 HTTP errors recorded. Estimated end geometry was 12.8 MiB, textures 89.0 MiB.

Heap is the browser's JS estimate in bytes. Geometry sums buffer data and inferred index sizes. Texture estimates assume RGBA8 with mip overhead, including array depth in the release run. Neither estimate is a hardware memory reading. Mesh and triangle totals describe active meshes and index ranges before clipping. Draw breakdown uses Babylon material names. Visible cells count active Ground meshes. HTTP checks count reported resource statuses of 400 or higher, alongside city fetch failures.

Mean desktop draws by material group

* Baked district averaged 7.33
* Baked ground averaged 2.21
* Canopy cutout averaged 3.35
* Enamel averaged 2.81
* Paint and stone | vertex pigments averaged 1.71
* Prairie sky averaged 1.00

## Release cross-check

The unpacked e6bee28 and e01f1e1 snapshots have identical cell keys and the same first eight tuple fields for every one of the 8,043 building keys. The NAD address index and crosswalk, elevation grid, override manifest, road index and road cell list compared byte for byte. Only documented public data and original game assets belong in a release. Regenerating the public data from the original sources requires separate research inputs. A normal game build uses the included snapshot.

The release desktop timing pass used e01f1e1. The phone run used e01f1e1. The phone frame exposed the aggregate report in the game console. The embedded download did not return a separate phone frame log. The earlier texture estimate on the first array run did not include layer count. The final report does. The release desktop run reported its first rendered view at 4.881 seconds with 9,879,907 encoded resource bytes. Neither FPS result reaches the 30 FPS target. Avoid inferring performance on a specific local device from these tests.
