# Capture and timing tables

[Method and selected images](browser.md)

**BEFORE** used revision `f58abf4d879c3e27a3c39c6ad17818a0cb34b30d` with distribution digest `b72cec16b2c3b79ffa1d6411e96d2eae3fa1efdec6aec44442ccbacfc75e044f`.

Keyboard recorded 2/5 supplementary walk, drive and audio checks on the candidate. The capture stopped before the replay and pixel comparison finished.

Portrait touch emulation recorded 5/5 supplementary walk, drive and audio checks on the candidate. The capture stopped before the replay and pixel comparison finished.

**AFTER** used revision `73f903488d48afc4416bb5a62191f3f5ae73faed` with distribution digest `283291f6596ff519bbb0b673094de446eb5a9710ddc32e752b4e4cb5a12700c7`.

## Keyboard

Cold ready took 1982 ms before and 3040 ms after. Values below list the baseline first. The interval counts, rates and percentiles use real elapsed time between frames with WebGL submissions. Each input gets one vote regardless of duration. The slowest frame is the longest measured draw interval across those inputs.

| Build | Inputs averaging ≥30 fps | Inputs at ≤33.3 ms p95 | Slowest frame (ms) |
| --- | --- | --- | --- |
| Before | 6/15 | 2/15 | 378.5 |
| After | 7/15 | 1/15 | 177.2 |

| Route | Intervals | FPS | Median ms | p95 ms | Travel in metres |
| --- | --- | --- | --- | --- | --- |
| Jones Park, first approach | 56 → 53 | 16.09 → 15.5 | 61.2 → 61.5 | 97.3 → 86.4 | 8.26 → 8.04 |
| North Main | 151 → 215 | 23.49 → 33.27 | 41.5 → 28.2 | 73.4 → 46.7 | 15.16 → 15.2 |
| Jones Park, repeat | 17 → 51 | 5.23 → 14.44 | 141.4 → 71.3 | 378.5 → 89.8 | 4.8 → 8.3 |
| West Chestnut | 95 → 101 | 27.01 → 28.98 | 31.7 → 30.5 | 61.8 → 47.9 | 8.19 → 8.15 |
| West Pine | 40 → 34 | 20.1 → 17.11 | 46.8 → 60.8 | 63.8 → 70.2 | 4.66 → 4.66 |
| South First | 51 → 54 | 26.19 → 26.83 | 35 → 31.7 | 57.5 → 50.3 | 4.62 → 4.7 |
| West Elm | 31 → 31 | 15.66 → 15.6 | 66 → 63.8 | 85.2 → 89.6 | 4.62 → 4.62 |
| North Third | 96 → 62 | 48.21 → 31.91 | 16.9 → 27.6 | 36.9 → 43.7 | 4.7 → 4.66 |
| West Spruce | 54 → 45 | 27.51 → 22.93 | 31.6 → 40.7 | 55.3 → 57.8 | 4.66 → 4.62 |
| Restaurant entrance | 93 → 72 | 46.81 → 35.79 | 18.6 → 24.5 | 36.6 → 40.6 | 4.74 → 4.7 |
| South Fourth | 73 → 88 | 36.58 → 44.36 | 22.8 → 19.9 | 46.8 → 35.3 | 4.74 → 4.66 |
| Wallace Park | 53 → 42 | 26.83 → 21.41 | 33.6 → 43.8 | 56.8 → 61.8 | 4.62 → 4.62 |
| Lakeland Park | 116 → 104 | 58.49 → 52.29 | 16.6 → 16.8 | 24.6 → 30.2 | 4.7 → 4.66 |
| Lake Canton marina | 82 → 94 | 41.15 → 46.51 | 21 → 19.1 | 40.4 → 33.6 | 4.7 → 4.7 |
| North Main, driving | 235 → 155 | 52.35 → 34.77 | 16.8 → 26.1 | 31.4 → 41.6 | 135.39 → 134.6 |

[Baseline measurements](before/desktop.json) and [candidate measurements](after/desktop.json) include buffer sizes, submission counts, timing tails, camera starts and endpoints.

## Portrait touch emulation

Cold ready took 1316 ms before and 1776 ms after. Values below list the baseline first. The interval counts, rates and percentiles use real elapsed time between frames with WebGL submissions. Each input gets one vote regardless of duration. The slowest frame is the longest measured draw interval across those inputs.

| Build | Inputs averaging ≥30 fps | Inputs at ≤33.3 ms p95 | Slowest frame (ms) |
| --- | --- | --- | --- |
| Before | 10/15 | 5/15 | 291.2 |
| After | 11/15 | 4/15 | 72.9 |

| Route | Intervals | FPS | Median ms | p95 ms | Travel in metres |
| --- | --- | --- | --- | --- | --- |
| Jones Park, first approach | 82 → 75 | 22.92 → 21.48 | 41.2 → 45.9 | 62.9 → 65.5 | 8.46 → 8.43 |
| North Main | 355 → 334 | 54.46 → 51.22 | 16.7 → 17.3 | 31.6 → 31.7 | 15.35 → 15.35 |
| Jones Park, repeat | 35 → 78 | 9.83 → 21.79 | 82.7 → 44.1 | 220.5 → 62.4 | 7.3 → 8.38 |
| West Chestnut | 108 → 134 | 30.7 → 37.78 | 28.2 → 23.5 | 54 → 41.2 | 8.3 → 8.34 |
| West Pine | 71 → 47 | 34.92 → 22.75 | 25.6 → 43.2 | 39.6 → 55.2 | 4.78 → 4.86 |
| South First | 118 → 77 | 58.4 → 37.3 | 16.7 → 23.7 | 21.6 → 43.5 | 4.78 → 4.82 |
| West Elm | 69 → 57 | 33.81 → 27.55 | 25.3 → 33.8 | 44.9 → 55 | 4.82 → 4.82 |
| North Third | 111 → 87 | 55.01 → 42.95 | 16.6 → 21.3 | 30 → 37.3 | 4.78 → 4.78 |
| West Spruce | 76 → 64 | 36.62 → 30.95 | 23.8 → 29.7 | 42 → 47.8 | 4.86 → 4.86 |
| Restaurant entrance | 110 → 99 | 53.92 → 48.92 | 16.7 → 17.8 | 32.8 → 33.7 | 4.82 → 4.78 |
| South Fourth | 107 → 113 | 52.93 → 56.06 | 16.7 → 16.7 | 33.1 → 30.1 | 4.78 → 4.78 |
| Wallace Park | 43 → 67 | 21.41 → 32.95 | 42.4 → 26.6 | 62.5 → 45.8 | 4.82 → 4.82 |
| Lakeland Park | 88 → 109 | 43.38 → 53.84 | 18.7 → 16.7 | 38.4 → 29.5 | 4.74 → 4.78 |
| Lake Canton marina | 42 → 121 | 20.94 → 60 | 43.3 → 16.7 | 75.5 → 16.9 | 4.82 → 4.78 |
| North Main, driving | 129 → 205 | 28.3 → 45.3 | 30.1 → 19.7 | 56 → 34.6 | 136.2 → 135.79 |

[Baseline measurements](before/phone.json) and [candidate measurements](after/phone.json) include buffer sizes, submission counts, timing tails, camera starts and endpoints.

## Matched cameras

| View | Desktop | Portrait |
| --- | --- | --- |
| East Side Square | [before](before/walk/square.jpg) · [after](after/walk/square.jpg) | [before](before/touch/square.jpg) · [after](after/touch/square.jpg) |
| Jones Park | [before](before/walk/jones.jpg) · [after](after/walk/jones.jpg) | [before](before/touch/jones.jpg) · [after](after/touch/jones.jpg) |
| West Chestnut | [before](before/walk/chestnut.jpg) · [after](after/walk/chestnut.jpg) | [before](before/touch/chestnut.jpg) · [after](after/touch/chestnut.jpg) |
| North Main | [before](before/walk/main.jpg) · [after](after/walk/main.jpg) | — |
| West Pine | [before](before/walk/06-pine.jpg) · [after](after/walk/06-pine.jpg) | [before](before/touch/06-pine.jpg) · [after](after/touch/06-pine.jpg) |
| South First | [before](before/walk/07-first.jpg) · [after](after/walk/07-first.jpg) | [before](before/touch/07-first.jpg) · [after](after/touch/07-first.jpg) |
| West Elm | [before](before/walk/08-elm.jpg) · [after](after/walk/08-elm.jpg) | [before](before/touch/08-elm.jpg) · [after](after/touch/08-elm.jpg) |
| North Third | [before](before/walk/09-third.jpg) · [after](after/walk/09-third.jpg) | [before](before/touch/09-third.jpg) · [after](after/touch/09-third.jpg) |
| West Spruce | [before](before/walk/10-spruce.jpg) · [after](after/walk/10-spruce.jpg) | [before](before/touch/10-spruce.jpg) · [after](after/touch/10-spruce.jpg) |
| Pine streetscape | [before](before/walk/pine-street.jpg) · [after](after/walk/pine-street.jpg) | — |
| East Elm | [before](before/walk/east-elm.jpg) · [after](after/walk/east-elm.jpg) | — |
| Restaurant entrance | [before](before/walk/retail.jpg) · [after](after/walk/retail.jpg) | [before](before/touch/retail.jpg) · [after](after/touch/retail.jpg) |
| Order lane | [before](before/walk/drive-through.jpg) · [after](after/walk/drive-through.jpg) | — |
| South Fourth | [before](before/walk/industry.jpg) · [after](after/walk/industry.jpg) | [before](before/touch/industry.jpg) · [after](after/touch/industry.jpg) |
| Warehouse | [before](before/walk/warehouse.jpg) · [after](after/walk/warehouse.jpg) | — |
| Canton High School | [before](before/walk/civic.jpg) · [after](after/walk/civic.jpg) | — |
| Wallace Park | [before](before/walk/wallace.jpg) · [after](after/walk/wallace.jpg) | [before](before/touch/wallace.jpg) · [after](after/touch/wallace.jpg) |
| Lakeland Park | [before](before/walk/lakeland.jpg) · [after](after/walk/lakeland.jpg) | — |
| Lake Canton marina | [before](before/walk/marina.jpg) · [after](after/walk/marina.jpg) | [before](before/touch/marina.jpg) · [after](after/touch/marina.jpg) |
| Lake Breeze Drive | [before](before/walk/lake-breeze.jpg) · [after](after/walk/lake-breeze.jpg) | — |
| Lake Canton across the water | [before](before/walk/shoreline.jpg) · [after](after/walk/shoreline.jpg) | — |
| Lake Canton shore | [before](before/walk/lake-edge.jpg) · [after](after/walk/lake-edge.jpg) | — |

The [keyboard log](after/walk/corridors.json) and [touch log](after/touch/corridors.json) record pose checks, image digests, tile triangles, audio samples, and completed outdoor movement checks.
