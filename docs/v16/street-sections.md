> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/street-sections.md).

# Canton streets and viewing positions

[Start at Jones Park](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) or [compare the library](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/field.html).

## What the tour covers

The connected game graph contains 1,598 segments with a combined length of 231.08 km. The route starts next to Jones Park on North Main and returns to the same point. Each segment appears twice, once in each direction. This lets a viewer face right and see both sides on different passes. The 462.16 km tour includes the approaches to Canton beyond the municipal boundary.

The sequence follows the graph in one continuous loop. It uses Hierholzer’s algorithm, preferring to continue straight where possible. Reversals at dead ends and travel in both directions are camera movements in the game. They do not imply a right to drive on private property, through barriers or against traffic. The route includes the service connections in the game graph. Individual driveways and detached paths are separate surfaces.

Use **Explore** and **All streets tour**. Play moves the camera at 9 m/s. The speed button cycles between normal, double and half speed. The direction button cycles between ahead, right and left. Pause and drag to inspect either side. Arrows step between segments. The slider moves through the whole city. The position is saved locally on segment changes, pause and exit. A paused link contains the route distance in metres. **Tour this road** on the field map begins at the nearest connected road.

Street View links send a position and heading to [Google Maps](https://developers.google.com/maps/documentation/urls/get-started#street-view-action) when opened. Google chooses an available panorama. Its position, date and visibility can differ. No Google images are stored or traced into this game.

## Measuring the road surface

The game samples its [2025 USDA aerial coverage](NAIP.md) along each eligible named street at roughly 1.8 m spacing. Profiles run 14 m to either side. Samples spaced every 0.5 m reuse some source pixels because the actual pixel spacing is 0.75 m. The ends of an edge, short segments and the separately modeled downtown area are excluded. Brightness, color and contrasts across the street provide evidence for pavement and verge positions. Bright driveways, parking lanes, tree cover, overhead wires, adjacent lots and shade can distort the result.

Two interleaved groups of three-station runs are fitted separately. A disagreement over 1.25 m in half-width or 1.5 m in center offset causes rejection. A missing second fit requires stronger contrast in the first group. Only a subset of local streets receive a lateral correction, limited to 1.75 m. It tapers back to zero at both junctions. The game preserves the routing links and named intersections. The published [Canton subdivision standards](https://codelibrary.amlegal.com/codes/cantonil/latest/canton_il/0-0-0-10335) provide context for the distinction between local and collector streets. The standards cannot establish the width of a particular existing block.

- 915 segments use the fitted widths, totaling 157.51 km after the playable boundary cuts. The game shifts 554 centerlines between intersections.
- A separate bright strip supports 252 inferred detached sidewalk positions. The game omits 648 stretches of otherwise generic sidewalk, including rural edges. The remaining sides retain fallback behavior.
- On 901 accepted segments with both fits, the mean absolute difference from the second half-width estimate decreased from about 1.29 m to 0.24 m. Agreement between the groups was used for selection. This is an internal consistency check on the same image.

The visible curb, map stroke, walking surface, driving response, roadside furniture and parked vehicles use the same cross sections. Ingersoll Boulevard also has separately paved approaches traced from aerial tile 41. Cameras 968 and 3950 can stand in those lanes without creating an artificial through road. Camera 4378 uses another off-graph lane.

## Which views are usable

A line from each street camera to its selected frontage is checked for crossings with other mapped building outlines. Of 826 crossings, 514 switched to a clearer view on the same road within 37 m. The [312 remaining views](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/field.html) carry a warning. A second camera is offered at 6,970 stops. This test ignores trees, vehicles, fences, relief, and self-occlusion by the target building. It does not establish that the entire façade is visible.

The field map classifies an outline by its area centroid in the Census polygons, accounting for interior holes. The area filter uses the outline rather than its nearest roadway. Multiple storefronts or homes can share a single outline. The 6,793 active outlines inside the boundary yield 6,796 street stops, with 1,599 photo references and 6,124 second angles. The remaining 1,114 outlines are outside those limits. These figures describe the project inventory. No independent count of all current structures is available.

## Reproduction

Run `python fit-streets.py`, then `node survey.mjs` to generate the sections and street cameras. Run `node survey.mjs --check`, `node test-circuit.mjs`, `node test-city.mjs` and `node test-city.mjs --high`. The circuit test walks both directions of every segment at intervals of at most five metres, checks continuity and compares the cameras to the road surface. These geometry checks do not inspect live panoramas.
