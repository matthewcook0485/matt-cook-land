# Canton street rendering checks

## Findings

The city originally revisited all building groups every six metres. The revised code tests occupied and nearby grid cells, including a margin for factories and large buildings. It computes inferred finishes on first use, shares the loaded footprint rows, and checks nearby tree trunks in 16-metre bins. Cover image decoding can proceed during spatial indexing. The high-resolution canopy, its original map coordinates and tree rendering buckets stay intact.

Performance mode now interpolates sky lighting, sun and haze across the DEM triangles. Ground grain remains enabled. On a software renderer, Jones Park uses the two texture reads for the painted plaza and its canopy shadow. On hardware, the third texture read still provides close-range grain. The summer leaf shader excludes the code used only in autumn. Switching seasons selects the appropriate shader automatically.

## CPU samples

The following data are the medians of three alternating runs per build using Babylon 8.56.2 NullEngine and local assets under Node 24. They include a serial construction pass, a Jones Park sweep in 36 directions, and 170 camera positions along Main with 85 stream updates. Timing excludes network, browser compositing, the interface and an actual device GPU. The measurements use the V11 data on both sides, before other V12 changes. Variability was substantial on this shared host.

| Metric | V11 | Revised |
|---|---:|---:|
| Serial startup to first render | 2,112.9 ms | 1,840.4 ms |
| Terrain setup | 594.68 ms | 393.86 ms |
| Building setup | 234.39 ms | 126.59 ms |
| Median building stream update | 0.805 ms | 0.277 ms |
| 95th percentile building stream update | 4.335 ms | 2.953 ms |
| Mean CPU frame on street traversal | 4.306 ms | 3.209 ms |
| First park sweep mean triangles | 26,421 | 26,421 |

The first three runs preceded moving the ground-detail texture request to the start of terrain setup. The follow-up run with that preload measured 1,632.6 ms locally. The test harness deliberately retains all corridor modules and does not model production scheduling.

## Visual and collision checks

At 107 positions per graphics profile, building meshes matched byte for byte after normalization to equivalent float buffers. Geometry checks cover coordinates, normals, texture coordinates, colors, indices and shadow-caster flags. Each build processed 711,061 triangle samples in Performance, 4,947,703 in Economy and 12,687,450 in High, including repeated views. Each profile also matched on 150,000 seeded terrain and building collision queries with radii from zero to 16 metres.

Mesa OpenGL ES compiled and linked the Performance terrain program and both plaza programs. A repeated summer, autumn, summer, autumn sequence selected the correct canopy shader at each step. The independent plaza test used the actual 3D pavement mesh, its source maps, a 524 × 360 viewport and the spawn view. It measured 97,306 covered pixels and eight alternating batches of 38 draws per variant. With one llvmpipe thread, the median process CPU time for that surface decreased from 3.953 to 2.953 ms. Covered pixels in the hardware branch matched exactly. The software branch differed by 3.04 per RGB channel on average on a scale of 255.

A separate 1,195-metre traversal exercised the Canvas2D fallback without a browser worker. Combined terrain updates and fallback uploads took at most 20.95 ms in Performance, 11.79 ms in Economy and 47.01 ms in High. High had one sample above 33 ms in 1,680 samples. All tile queues drained. These tests isolate specific costs and do not demonstrate sustained browser FPS.

## Cross-check with in-progress V12 content

With the revised Canton canopy data, building exteriors and downtown details, the same mesh checks compared the integrated build against a copy with only the four rendering files reverted. The hashes again matched across all three graphics profiles, including 714,420 Performance, 5,016,269 Economy and 13,136,043 High triangle samples. The integrated scene submitted an average of 26,745 triangles across the first park sweep. The local run had one 251 ms outlier during the first camera turn. A repeat with Node garbage collection tracing peaked at 15.5 ms during that turn. The outlier could not be attributed to a particular subsystem and remains unverified in the browser.

## Local reproduction

- Use the four-file change set in `integration.patch`. In `game.js`, pass `t.houses` as the fourth argument to `makeBuildings` to share the loaded footprint rows.
- Run `node baseline/bench.mjs --fast` and `node candidate/bench.mjs --fast`. The output columns for time samples are mean, median, 95th percentile and maximum. The initial CPU sampling profile is in `baseline/baseline.cpuprofile`.
- Run each copy of `verify.mjs` with `--fast`, `--low` and `--high` and compare the collision and geometry hashes. See `logs/verify.*.txt`.
- Run `node shader-test.cjs`, `python compile.py`, `node candidate/slab.mjs --fast`, and `LP_NUM_THREADS=1 python draw.py`. Raw pixel counts and timing batches appear in `draw.log`.
- Run `node fast-terrain.mjs --low`, `node test-terrain.mjs --low`, and `node test-terrain.mjs`. The Performance variant also checks sampler reassignment after each tile promotion.
