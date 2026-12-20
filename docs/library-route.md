# Jones Park to the public library

Run **Controls → Route check** in the game. The library portion starts at the Jones Park spawn, walks west to North Main, drives north, turns west on Chestnut and turns around beyond the library. It stops the car, switches back to walking and ends on the north sidewalk facing **Parlin-Ingersoll Public Library, 205 W Chestnut St**. The historic Parlin Library on East Chestnut is a separate stop. The route is a simulation fixture, with no navigation advice or claim about on-site access.

The current library is outline `3227`, frontage `F-3227-01`. The adjacent sidewalk and building load from different tiles. The check waits for both. The game offers outdoor information at the sidewalk. There is no route into the building.

## Reproduce the checks

Run from the repo root with the [project dependencies](../README.md) installed.

```sh
node --test tests/library-route.test.js tests/drive.test.js tests/square.test.js
npm run build
npm run browser
npm run browser -- --mobile
```

The first command reads the complete movement data without loading any rendered tiles. It checks that each of the car’s three collision discs stays on pavement, that the driver reverses direction and that an injected crossing obstruction stops the replay. The extra pedestrian test follows the north sidewalk across the tile boundary, both modeled curb cuts and the walkway connection. It checks the clear points in [the street handoff](../cities/canton/library-seam.json). These tests establish digital alignment only.

The browser checks use the built app, including its real tile loader. **Cold** evicts the first adjacent visual tile and defers its reload until the player crosses into it. Other assets may be cached. **Warm** repeats the same inputs with that tile resident. Both runs verify the cache state at the crossing and the tile sequence. The load counter records simulation ticks waiting for visible geometry. The timing lines count sampled animation frames per wall-clock second. Multiple simulation ticks are deliberately advanced per sample, so this rate cannot establish sustained real-time gameplay performance. The mobile run uses an emulated viewport and touch input in Chromium.

## Edit or repeat the route

[The fixture](../cities/canton/library-route.json) uses metres east and north and headings in radians clockwise from north. `start` and `end` are poses. `approach` and `finish` are walking waypoints. Each drive phase contains an integer tick count and a normal player input. The separate `sidewalk` path is for the curb-cut test. [The replay generator](../src/route.js) calls the same movement and vehicle controls as gameplay, yielding once per 1/60-second tick. The browser controls render cadence independently.

| Segment | Simulation ticks | Expected result |
| --- | ---: | --- |
| Walk to North Main | 932 | Reach the car from the park |
| Drive and brake | 2,197 | Cross `0_0 → -1_0 → -2_0 → -1_0` and stop |
| Walk north | 272 | Reach (−324.13, 88.298048) facing tile `-1_1` |

If a map or vehicle change breaks the fixture, inspect the first failing tick and collision obstacle. Update steering or waypoints against the street and sidewalk data. Keep the stop on public pavement. A measured property revision should pass the same route before its release.
