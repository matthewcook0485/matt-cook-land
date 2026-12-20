# Walking and driving in the Blender build

Chromium 156 opened the game at 1140 × 690 through Playwright with software WebGL. The park and square are captured during the v20 candidate benchmark. The other street views come from the earlier Babylon integration pass. Redcrest and the narrow proof are historical exterior references. The [profile comparison](performance.md) gives timings and phone-sized captures.

## West Chestnut

![The current library from the south sidewalk with the exterior action](playtest/library-info.png)

The [new drive](library-route.md) covers 3,401 simulation ticks from Jones Park to the sidewalk at 205 W Chestnut. The public street is integrated. The earlier library shell is an estimate and the canopy hides some of the sign. The new property and any public entrance still require evidence and independent review.

## From the park to East Elm

![Jones Park from the walk to the gazebo](playtest/start.png)

Press **C** for the [follow camera and animated Matt model](playtest/avatar.png). Start on the central path. Walk through the gazebo, leave by the ramp, head toward the plaza and go south along East Side Square. The shared outline behind the shops has independent entrance and facade objects. Parked car positions and colors are artistic choices.

![The East Side Square row as seen across the street](playtest/square.png)

Turn east on Elm. Look for the raised drink and bent straw above the black canopy. The three unlettered storefronts toward 68 East Elm are estimates. [The modeling notes](../cities/canton/square.md) separate photographic cues from inferred work.

![East Elm and the tilted drink at the tea shop](playtest/elm.png)

The exterior stop aligns with the shop doorway, 34.44 metres from the eastern end of the mapped edge on building 2678. See the [access review](../cities/canton/interior-audit.md).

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

- In the [narrow proof](playtest/proof.png), the authoring pass saved and reopened the base storefront, then added the asymmetric drink as a separate Blender mesh. Its 136 triangles have SHA-256 `5fc873b1aeb1a1c096aeabe108dfe6afed3f0eb910a0eaddd60abbb9ac920e20`. The Blender audit found one identical copy and checked the neighboring joints and landing. The worker counted whole geometry records in the loaded tile before culling. Both the proof and the complete game reported one copy. The current visit ends at the exterior stop.
- The browser steered the actual player along the 274 m [route](../cities/canton/square-walk.json) with movement and collision enabled and no map. The route ended within reach of the door. This demonstrates traversal. There has been no separate blind recognition study.
- The [North Main replay](../cities/canton/drive-check.json) used 624 simulation steps at 60 Hz per pass. The first pass evicted and deferred the next visual block until the crossing, then requested a reload. The second kept it resident. Both went from 0_0 to 0_1 and back to 0_0. The independent centerline audit sampled the vehicle envelope at intervals of at most three metres across the connected network.
- The v19 school release contained 145 Blender sources, 1,591 exterior tiles, 22 other binary streams, one dedicated textured GLB and over 2.02 million triangles before instancing, and 132,587 tree and vehicle placements. The packaging checks cover every tile digest, scene name, registered outline and named arrival point.

## Current coverage

The candidate has 140 saved Blender scenes, 1,591 exterior tiles, 16 other MCL streams, 1,913,978 triangles before instancing in those streams and the separate 4,465-triangle Redcrest GLB. The 132,587 tree and parked vehicle placements remain. The [access audit](../cities/canton/interior-audit.md) removes the six rooms and their nine links. The [inventory](registry.md) separates mapped geography from verified coverage.
