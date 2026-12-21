# WebGL 2 route measurements

Both releases ran from verified local distributions in Chromium 156.0.8078.79 using ANGLE SwiftShader on Linux. The two profiles use 1140 × 690 keyboard and mouse or 390 × 844 simulated touch, both at device pixel ratio 1. These runs cannot establish performance on a physical phone, hardware GPU or Safari. The browser runs were sequential. A short Blender export overlapped part of the first v22 park run. CPU scheduling and shader compilation also affect these single passages.

The [procedure and limitations](bench.md) describe the timing boundaries. Each row is one passage using actual input. “First” includes travel into a newly loaded tile. “Repeat” runs in the same page with its natural cache. All timing columns are milliseconds except FPS. The frame count is the number of intervals between animation callbacks that observed WebGL draws. This includes long stalls and excludes idle frames.

| Test | Release | Metres | Intervals | FPS | p50 | p95 | p99 | Worst | Over 100 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Run south · first | [v22](bench/v22/route/report.json) | 59.7 | 165 | 14.6 | 66.1 | 137.9 | 171.8 | 181.5 | 22 |
| Run south · first | [Atlas](bench/atlas/route/report.json) | 60.0 | 167 | 15.1 | 63.9 | 107.7 | 138.9 | 178.5 | 12 |
| West through downtown · first | [v22](bench/v22/route/report.json) | 417.4 | 405 | 14.38 | 65 | 139.5 | 194.1 | 396.6 | 51 |
| West through downtown · first | [Atlas](bench/atlas/route/report.json) | 419.3 | 376 | 13.67 | 68.9 | 114.8 | 312.5 | 357.9 | 39 |
| Run south · repeat | [v22](bench/v22/route/report.json) | 60.0 | 169 | 15.25 | 66.6 | 105.5 | 139.7 | 178.1 | 12 |
| Run south · repeat | [Atlas](bench/atlas/route/report.json) | 59.7 | 166 | 15.06 | 62.5 | 122.9 | 160.8 | 197.8 | 12 |
| West through downtown · repeat | [v22](bench/v22/route/report.json) | 417.1 | 423 | 15.53 | 62 | 109.9 | 158.2 | 215.3 | 32 |
| West through downtown · repeat | [Atlas](bench/atlas/route/report.json) | 418.3 | 372 | 13.5 | 68.6 | 118.5 | 309 | 410.2 | 32 |
| Touch · Jones Park | [v22](bench/v22/touch/report.json) | 7.4 | 35 | 10.34 | 95.3 | 157.6 | 234.3 | 234.3 | 15 |
| Touch · Jones Park | [Atlas](bench/atlas/touch/report.json) | 7.8 | 40 | 12.09 | 82.5 | 101.9 | 138.3 | 138.3 | 4 |
| Touch · East Side Square | [v22](bench/v22/touch/report.json) | 7.8 | 64 | 19.17 | 50.4 | 75.5 | 114.6 | 114.6 | 2 |
| Touch · East Side Square | [Atlas](bench/atlas/touch/report.json) | 7.8 | 60 | 17.9 | 58.9 | 96.5 | 140.2 | 140.2 | 3 |
| Touch · Jones Park repeat | [v22](bench/v22/touch/report.json) | 7.4 | 43 | 12.53 | 82.2 | 123.2 | 231.8 | 231.8 | 6 |
| Touch · Jones Park repeat | [Atlas](bench/atlas/touch/report.json) | 7.8 | 42 | 12.28 | 82.8 | 102.9 | 107.2 | 107.2 | 3 |
| Touch · West Chestnut | [v22](bench/v22/touch/report.json) | 7.6 | 65 | 19.6 | 49.9 | 68.9 | 79.8 | 79.8 | 0 |
| Touch · West Chestnut | [Atlas](bench/atlas/touch/report.json) | 7.7 | 54 | 16.17 | 63.7 | 82.9 | 128.4 | 128.4 | 1 |
| Touch · West Pine | [v22](bench/v22/touch/report.json) | 7.8 | 48 | 13.89 | 72.8 | 126.9 | 135.4 | 135.4 | 5 |
| Touch · West Pine | [Atlas](bench/atlas/touch/report.json) | 7.7 | 44 | 13.01 | 73.7 | 130.4 | 146.9 | 146.9 | 7 |

* v22 averaged ≥30 FPS on 0 of 9 inputs. The 95th percentile fit the 33.3 ms budget on 0 inputs.
* Atlas averaged ≥30 FPS on 0 of 9 inputs. The 95th percentile fit the 33.3 ms budget on 0 inputs.

## Internal resolution on the default profiles

Each cell lists the canvas backing dimensions in pixels and the number of draw-bearing callbacks at that size in parentheses, most frequent first. A passage includes both ends of each interval, so the total count exceeds the interval count by one. The two builds can choose different resolutions and detail levels, even when using identical viewports. Interpret timing alongside image quality and buffer size.

| Passage | v22 | Atlas |
|---|---|---|
| Run south · first | 489 × 296 (166) | 489 × 296 (168) |
| West through downtown · first | 489 × 296 (406) | 489 × 296 (377) |
| Run south · repeat | 489 × 296 (170) | 489 × 296 (167) |
| West through downtown · repeat | 489 × 296 (424) | 489 × 296 (373) |
| Touch · Jones Park | 258 × 560 (36) | 258 × 560 (41) |
| Touch · East Side Square | 258 × 560 (65) | 258 × 560 (61) |
| Touch · Jones Park repeat | 258 × 560 (44) | 258 × 560 (43) |
| Touch · West Chestnut | 258 × 560 (66) | 258 × 560 (55) |
| Touch · West Pine | 258 × 560 (49) | 258 × 560 (45) |

## Geometry submitted during motion

Median calls and triangles per draw-bearing callback. The two builds use different geometry, instance groups, shade passes and culling. This is a comparison of complete builds on a shared route. It cannot isolate the effect of a single renderer change.

| Passage | v22 calls | Atlas calls | v22 triangles | Atlas triangles |
|---|---:|---:|---:|---:|
| Run south · first | 66 | 28 | 16474 | 19046 |
| West through downtown · first | 65 | 33 | 14797 | 33909 |
| Run south · repeat | 65 | 28 | 16463 | 19056 |
| West through downtown · repeat | 65 | 32 | 14863 | 33891 |

## Cold start and sampled memory

Ready is navigation to the first observed ready draw. Peaks can occur at different times. The RSS columns are sample maxima across browser processes and two subsets. They include browser overhead and shared pages. Treat them as process telemetry. JS heap is reported separately. Resolution is the set of observed draw buffer sizes during input, including scale transitions.

| Profile | Release | Ready ms | JS MiB | Renderer RSS MiB | GPU process RSS MiB | All RSS MiB | Buffer pixels |
|---|---|---:|---:|---:|---:|---:|---|
| Keyboard | v22 | 2636 | 72.56 | 385.74 | 265.89 | 868.46 | 489x296 |
| Keyboard | Atlas | 7233 | 194.3 | 521.52 | 353.02 | 1120.72 | 489x296 |
| Touch | v22 | 4229 | 74.5 | 395.54 | 216.19 | 819.84 | 258x560 |
| Touch | Atlas | 6082 | 133.11 | 470.32 | 341.93 | 1067.34 | 258x560 |

## Cold crossing and in-motion frames

* [v22](bench/v22/route/report.json) requested tile `-2_0` during the trip. The worker returned decoded geometry 8483.0 ms before entry. The sampled route stayed ready in both passes.
* [Atlas](bench/atlas/route/report.json) requested tile `-2_0` during the trip. The near tier became ready 5894.4 ms before entry. The sampled route stayed ready in both passes.

Motion captures ran separately. Identical input thresholds do not imply the same screenshot position. The capture reports record coordinates immediately before and after each screenshot. Sizes below the frames are the internal buffer dimensions immediately before capture. The final walk on the library sidewalk starts from its own restored position.

| Stage | [v22](bench/v22/motion/report.json) | [Atlas](bench/atlas/motion/report.json) |
|---|---|---|
| Leaving Jones Park | ![v22 Leaving Jones Park](bench/v22/motion/park.jpg)<br>489 × 296 | ![Atlas Leaving Jones Park](bench/atlas/motion/park.jpg)<br>489 × 296 |
| Commercial block | ![v22 Commercial block](bench/v22/motion/square.jpg)<br>489 × 296 | ![Atlas Commercial block](bench/atlas/motion/square.jpg)<br>489 × 296 |
| West Elm crossing | ![v22 West Elm crossing](bench/v22/motion/elm.jpg)<br>489 × 296 | ![Atlas West Elm crossing](bench/atlas/motion/elm.jpg)<br>489 × 296 |
| Residential block | ![v22 Residential block](bench/v22/motion/neighborhood.jpg)<br>489 × 296 | ![Atlas Residential block](bench/atlas/motion/neighborhood.jpg)<br>489 × 296 |
| Library sidewalk | ![v22 Library sidewalk](bench/v22/motion/sidewalk.jpg)<br>489 × 296 | ![Atlas Library sidewalk](bench/atlas/motion/sidewalk.jpg)<br>489 × 296 |

## Field views with the HUD

These eight frames use a 1600 × 900 viewport, the high graphics profile and the fictional dome enabled. For each scene the [input script](../tests/bench-scenes.mjs) visits a saved starting position, waits for scene detail and then holds W. The [156.0.8078.79 capture log](bench/atlas/field/report.json) records camera position, vertical field of view and movement on both sides of each screenshot. Each linked image is an unedited browser capture. Dimensions below give the WebGL buffer size immediately before capture.

| Location | At rest | Moving |
|---|---|---|
| Jones Park facing East Side Square | ![Jones Park facing East Side Square](bench/atlas/field/park.jpg)<br>1664 × 936 | ![Jones Park facing East Side Square](bench/atlas/field/park-moving.jpg)<br>1247 × 701 |
| Westbound on West Chestnut Street | ![Westbound on West Chestnut Street](bench/atlas/field/road.jpg)<br>1664 × 936 | ![Westbound on West Chestnut Street](bench/atlas/field/road-moving.jpg)<br>1247 × 701 |
| Canton Lake shoreline | ![Canton Lake shoreline](bench/atlas/field/lake.jpg)<br>1664 × 936 | ![Canton Lake shoreline](bench/atlas/field/lake-moving.jpg)<br>1247 × 701 |
| Canton Lake Marina | ![Canton Lake Marina](bench/atlas/field/marina.jpg)<br>1664 × 936 | ![Canton Lake Marina](bench/atlas/field/marina-moving.jpg)<br>1247 × 701 |

## Matched stills and evening checks

Daytime stills match starting position and heading. The [source poses](../tests/bench.mjs) are in metres east, metres north and heading in radians. A second light setting is available only in Atlas.

| Scene | [v22](bench/v22/stills/report.json) | [Atlas](bench/atlas/stills/report.json) | Atlas dusk |
|---|---|---|---|
| Jones Park | [Day](bench/v22/stills/jones.jpg) | [Day](bench/atlas/stills/jones.jpg) | [Dusk](bench/atlas/stills/jones-dusk.jpg) |
| East Side Square | [Day](bench/v22/stills/square.jpg) | [Day](bench/atlas/stills/square.jpg) | [Dusk](bench/atlas/stills/square-dusk.jpg) |
| West Chestnut | [Day](bench/v22/stills/chestnut.jpg) | [Day](bench/atlas/stills/chestnut.jpg) | — |
| West Pine | [Day](bench/v22/stills/pine.jpg) | [Day](bench/atlas/stills/pine.jpg) | [Dusk](bench/atlas/stills/pine-dusk.jpg) |
| West Elm | [Day](bench/v22/stills/elm.jpg) | [Day](bench/atlas/stills/elm.jpg) | — |
| South First | [Day](bench/v22/stills/first.jpg) | [Day](bench/atlas/stills/first.jpg) | — |
| North Third | [Day](bench/v22/stills/third.jpg) | [Day](bench/atlas/stills/third.jpg) | — |
| West Spruce | [Day](bench/v22/stills/spruce.jpg) | [Day](bench/atlas/stills/spruce.jpg) | — |
| Sunspur Drive-In | [Day](bench/v22/stills/retail.jpg) | [Day](bench/atlas/stills/retail.jpg) | — |
| Fourth Avenue works | [Day](bench/v22/stills/industry.jpg) | [Day](bench/atlas/stills/industry.jpg) | — |
| High school exterior | [Day](bench/v22/stills/civic.jpg) | [Day](bench/atlas/stills/civic.jpg) | — |
| Wallace Park | [Day](bench/v22/stills/wallace.jpg) | [Day](bench/atlas/stills/wallace.jpg) | — |
| Lakeland Park | [Day](bench/v22/stills/lakeland.jpg) | [Day](bench/atlas/stills/lakeland.jpg) | — |
| Marina | [Day](bench/v22/stills/marina.jpg) | [Day](bench/atlas/stills/marina.jpg) | — |
| Lake Breeze Drive | [Day](bench/v22/stills/breeze.jpg) | [Day](bench/atlas/stills/breeze.jpg) | [Dusk](bench/atlas/stills/breeze-dusk.jpg) |
| Lake Canton shore | [Day](bench/v22/stills/shore.jpg) | [Day](bench/atlas/stills/shore.jpg) | — |

Additional Atlas views cover [the Majestic](bench/atlas/stills/marquee.jpg), [Opera House Plaza](bench/atlas/stills/plaza.jpg), [East Elm](bench/atlas/stills/tea.jpg), [Redcrest](bench/atlas/stills/redcrest.jpg), [the library](bench/atlas/stills/library.jpg), [the inn](bench/atlas/stills/inn.jpg), [the depot](bench/atlas/stills/depot.jpg), [the lakeside overlook](bench/atlas/stills/lookout.jpg).

The independent panel faces the first sampled centroid in each [fidelity stratum](fidelity.md) from the nearest named road. Trees, intervening buildings or distance can obscure the intended outline. These views audit scene continuity without assigning a recognition score. The [luminance table](bench/luminance.json) checks for flat output.

| Area | Target ID | v22 | Atlas |
|---|---|---|---|
| Downtown | 4109 | [View](bench/v22/stills/d00.jpg) | [View](bench/atlas/stills/d00.jpg) |
| Square & Depot outer | 2436 | [View](bench/v22/stills/d01.jpg) | [View](bench/atlas/stills/d01.jpg) |
| Wallace & west grid | 1581 | [View](bench/v22/stills/d02.jpg) | [View](bench/atlas/stills/d02.jpg) |
| Locust works | 6020 | [View](bench/v22/stills/d03.jpg) | [View](bench/atlas/stills/d03.jpg) |
| Ingersoll field | IL2072006 | [View](bench/v22/stills/d04.jpg) | [View](bench/atlas/stills/d04.jpg) |
| Lakeland | 6292 | [View](bench/v22/stills/d05.jpg) | [View](bench/atlas/stills/d05.jpg) |
| Big Creek | 4179 | [View](bench/v22/stills/d06.jpg) | [View](bench/atlas/stills/d06.jpg) |
| North Main | 2445 | [View](bench/v22/stills/d07.jpg) | [View](bench/atlas/stills/d07.jpg) |
| Northeast grid | 6198 | [View](bench/v22/stills/d08.jpg) | [View](bench/atlas/stills/d08.jpg) |
| East Chestnut | 1229 | [View](bench/v22/stills/d09.jpg) | [View](bench/atlas/stills/d09.jpg) |
| Canton Lake district | 7643 | [View](bench/v22/stills/d10.jpg) | [View](bench/atlas/stills/d10.jpg) |
| Southeast grid | 1525 | [View](bench/v22/stills/d11.jpg) | [View](bench/atlas/stills/d11.jpg) |
| South Fifth | 4177 | [View](bench/v22/stills/d12.jpg) | [View](bench/atlas/stills/d12.jpg) |
| Graham & south grid | 5200 | [View](bench/v22/stills/d13.jpg) | [View](bench/atlas/stills/d13.jpg) |

Touch controls at West Pine are visible in the [v22](bench/v22/touch/pine.jpg) and [Atlas](bench/atlas/touch/pine.jpg) captures.

The supplemental [Playwright Linux WebKit 26.5 run](bench/atlas/webkit/report.json) verified touch controls in [portrait](bench/atlas/webkit/portrait.jpg) and [landscape](bench/atlas/webkit/landscape.jpg) layouts. This used software rendering and Playwright touch emulation. The Web Audio master measured 0.0122 RMS on a normalized scale.

Release content hashes

* v22 `2ee78cf5ceb369a4743edb3b19253ebc1af1c9c13af6fda208b4d1ebd72fc586`
* Atlas `3044ef3abb268bface3beb22f77cfb0b2ae78a021f62d766382bfd774ac171ad`
