# Walking and driving in the Blender build

Except for the later Redcrest and school additions, these are browser captures from [the tested game source](https://github.com/matthewcook0485/matt-cook-land/commit/cbb86ef6d1a4d50fb73d7acc111ee757c66ce008), before adding this report, the release verifier and configurable filenames for other cities. Chromium 156.0.8078.79 opened the actual distribution at 1140 × 690 with software WebGL. The automated browser supplied local files as network responses. This checks the entry point, worker, asset loading, rendering and controls. It does not model a public network or the performance of an iPhone.

## From the park to East Elm

![Jones Park from the walk to the gazebo](playtest/start.png)

Press **C** for the [follow camera and animated Matt model](playtest/avatar.png). Start on the central path. Walk through the gazebo, leave by the ramp, head toward the plaza and go south along East Side Square. The shared outline behind the shops has independent entrance and facade objects. Parked car positions and colors are artistic choices.

![The East Side Square row as seen across the street](playtest/square.png)

Turn east on Elm. Look for the raised drink and bent straw above the black canopy. The three unlettered storefronts toward 68 East Elm are estimates. [The modeling notes](../cities/canton/square.md) separate photographic cues from inferred work.

![East Elm and the tilted drink at the tea shop](playtest/elm.png)

From the street, use the left-hand door of the shop. It is 34.44 metres from the eastern end of the mapped edge on building 2678. The interior draws on the opening period. The layout, fixtures and interactions are interpretations.

![Inside the playable tea shop](playtest/interior.png)

## North Main and the separate lake area

![The fastback facing north near the Majestic Theatre](playtest/drive.png)

The driving test starts farther up North Main. The route crosses the 120 m tile seam, turns around in the roadway and brakes back in its starting tile. The game keeps collision and terrain heights resident throughout.

![Lake Breeze Drive on the detached Census component](playtest/detached.png)

The detached part includes road, terrain and a portion of the lake area. No source outline centroid lies there. Buildings visible in the distance can lie outside this small municipal component.

## West Elm addition

![Redcrest with its corrected cross-gables and windows, seen from West Elm](playtest/redcrest.png)

The subsequent [Redcrest handoff](../cities/canton/redcrest.md) replaced the inferred mesh on outline 1946. This capture is from the browser integration check after correcting the paired pitched roofs. The transfer retains the six original embedded texture images. We checked the rendered south-facing walls from the street and the 4,465 triangles on reimport. The house is scenery.

## North Main campus

The [school](../cities/canton/school.md) uses its own Blender file and four ground tiles. The [school arrival](playtest/school.png) was captured during integration, before the final ground detail. The entrance is an interpretation. Run `npm run browser -- --quick --detail` to capture that doorway and Redcrest and run the downtown replay. The school test checks all four canopy piers, the route to the glass doors and the northeast extension. The Blender audit checks the roof area and one exported copy of every saved school object.

## What the tests establish

- In the [narrow proof](playtest/proof.png), the authoring pass saved and reopened the base storefront, then added the asymmetric drink as a separate Blender mesh. Its 136 triangles have SHA-256 `5fc873b1aeb1a1c096aeabe108dfe6afed3f0eb910a0eaddd60abbb9ac920e20`. The Blender audit found one identical copy and checked the neighboring joints and landing. The worker counted whole geometry records in the loaded tile before culling. Both the proof and the complete game reported one copy, a working entry and an exit.
- The browser steered the actual player along the 274 m [route](../cities/canton/square-walk.json) with movement and collision enabled and no map. The route ended within reach of the door. This demonstrates traversal. There has been no separate blind recognition study.
- The [North Main replay](../cities/canton/drive-check.json) used 624 simulation steps at 60 Hz per pass. The first pass evicted and deferred the next visual block until the crossing, then requested a reload. The second kept it resident. Both went from 0_0 to 0_1 and back to 0_0. The independent centerline audit sampled the vehicle envelope at intervals of at most three metres across the connected network.
- The school release contains 145 Blender sources, 1,591 exterior tiles, 22 other binary streams, one dedicated textured GLB and over 2.02 million triangles before instancing, and 132,587 tree and vehicle placements. The packaging checks cover every tile digest, scene name, registered outline and named arrival point. The room tests check nine transitions serving six locations and reachability of 26 interactions.

## Performance conditions

Use the **?** panel to repeat the test. On software WebGL the renderer reduces resolution while moving. The replay takes 48 simulation steps per sampled animation frame, or 13 intervals per traverse. Timing includes drawing, loading, scheduling and replay work. These short runs cannot establish a sustained frame rate or isolate the effect of caching.

The capture run shared four virtual CPUs with the Blender assembly process. It reported 7.8 s to the initial scene submission, 4.1 fps on the forced reload and 1.9 fps on the cached pass at 489 × 296. The longest sampled intervals were 419 ms and 1,633 ms. The first pass advanced 135 simulation ticks awaiting the requested mesh and the second advanced zero waiting. On an earlier build with several Blender processes running, the longest interval reached 3,335 ms. Software rendering can visibly stutter even with a cached block. Neither of these measurements is a phone or hardware GPU benchmark.

Run `npm run check`, then `npm run browser` or `npm run browser -- --mobile --quick`. Captures and reports go to `.cache/screens/`. The [setup guide](../README.md) includes the independent Blender checks.
