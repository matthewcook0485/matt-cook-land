# Yards, approaches and gardens

The yard layer is an interpretation of visible ground features. Its outline IDs identify game geometry. They carry no ownership or household information.

| Feature | Saved geometry | Placement support |
| --- | ---: | --- |
| Yard basins | 88 round, 16 oval, 14 rectangular | 2025 USDA NAIP detections, checked against obstacles and terrain |
| Picket fences | 13 stretches at 8 outlines | Exterior notes describe yard fencing. Offset, spans, gaps and picket profiles are estimated. |
| Hedge, evergreen and flower planting | 664 clusters at 82 outlines | The exterior studies report garden features. Individual plants, colors and locations are modeled. |
| Lawn detail | 3,284 patches | Green samples on 2025 aerial imagery support low planting. Grass, shrub and clump shapes are illustrative. |

The 3,948 plant clusters occupy 1,604 distinct frontages. The current clearance pass omits 102 clusters near revised porch geometry. Several frontages have both aerial samples and garden observations. The plant layers are visual scenery. The pools and fences add 131 persistent navigation obstacles.

## Art-directed grounds

The separate [streetscape pass](../../author/streetscape.py) works from the game outlines, front edges, modeled entrances, porch obstacles and street sections. It uses a seed per outline. The colors, arrangements and uses are invented for the game. They imply no actual lot lines, businesses, household details or points of access. This pass uses no parcel files.

The `streetscape.outlines` array in [yards.json](yards.json) stores one row per outline, with the game ID, design family and list of treatments. Repeated tags count separate pieces. Among 7,915 outlines, 7,713 receive geometry from this pass. Of these, 22 also carry the `dedicated` tag. The other 202 retain their underlying surfaces. Those comprise 81 with dedicated art, 18 canopies and 103 constrained sites. The constraints include existing paving, adjacent structures, paths, water and reserved areas. A constrained site retains its exterior model. The supplementary yard generator leaves the ground alone where even a narrow border would collide.

| Tags | Pieces | Decision |
| --- | ---: | --- |
| `walk` | 4,612 | Link a door or outer step to a facing sidewalk or road edge. |
| `drive`, `side` | 793 and 1,634 | Use the garage axis or a clear strip beside the house. |
| `cut` | 130 | Add a flared apron through a grass verge between a detached walk and roadway. |
| `landing`, `pad` | 1,902 and 951 | Provide a shorter stoop landing or vehicle pad where a continuous link would conflict. |
| `court`, `dock`, `dispatch` | 86, 128 and 1 | Add broader shop or civic courts, industrial aprons and one fitted machine-shop loading strip. |
| `stalls`, `caution` | 35 and 56 | Paint the larger courts and loading aprons on the same grade as their paving. |
| `lawn`, `bed`, `sideBed`, `dripline` | 5,630, 6,221, 1,306 and 171 | Vary turf, flowering borders, low side planting at loading bays and narrow wall margins. |
| `screen` | 674 | Build short picket or open rail fences with independent navigation obstacles. |

The generator places hard surfaces first and reserves existing access, the square, landmark grounds, tree stems, frontage studies, roads and spawning points. Existing 3D porch solids set the starting edge of a new approach. Graded walks meet the sidewalk at its rendered height, with vertical sides split at the same terrain boundaries. The 50 later frontage studies have a separate [ground recipe](frontage-ground.json). Their walks and drives are excluded from this table.

The supplementary layers occupy 529 tiles, with 144,129 approach triangles, 171,177 planting triangles and 120,597 screen triangles. This is citywide geometry streamed in sections. A camera sees only a subset.

## Evidence

The [v16 pool review](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/pools.md) considered 168 candidate water surfaces. Its review excluded eight obscured candidates and distinguished elongated ovals from rectangles. The 160 retained records in `yards-input.json` give east and north positions in metres, two half-spans, counterclockwise rotation from east in radians, and basin type. This build accepted 118 of those records. Scene-specific clearance and slope rules explain why this differs from the earlier game count. Ground level changes may also change the result after edits. Every rim, liner, panel, water depth and construction style is a modeled estimate. Seasonal covers, temporary pools and changes since aerial capture limit coverage.

The [near-square homes study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/near-square-homes.md) describes clipped evergreens at outline 3574, hedges at 23 and 5421 and foundation planting at 7191. Additional exterior observations use the per-outline `note` and `source` fields of [buildings.json](buildings.json). The garden fence pass uses outlines 598, 939, 1873, 2527, 2949, 3463, 4209 and 5421. Porch railings, deck screens and wire fencing do not imply wooden yard fences. No mailbox placements were documented in these records. Source photos remain with their publishers.

The aerial sampling pass reads [the 2025 NAIP mosaic](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) at 0.75 m pixel spacing. It tests 3 × 3 neighborhoods in front of residential-scale outlines, avoiding known door and garage axes. A candidate requires at least five pixels with a green color excess. The 3,604 samples in `yards-input.json` store outline ID, east, north, count passing the green screen and count of those darker than the shade threshold. The color screen cannot determine species or separate lawn, trees and garden vegetation reliably. This pass reserves no property boundaries.

## Rebuilding and editing

The standard browser export reads `scenes/yards.blend`. Opening the file in Blender exposes separate pools, fencing, greenery, approach, planting and screen meshes by 240 m tile. Browser foliage uses the shared [nursery cutout](life.md). If an edit moves a fence or pool, update its corresponding polygon in `yards.json` as well. The obstacles follow pool records, picket runs and then the new screens in outline processing order. Keep the same origin, orientation and metre scale.

The committed `yards-input.json` is sufficient for reauthoring with Blender 4.3.2. The clearance pass reads completed terrain, building, canopy, landmark, entrance, square, parked vehicle and [access](access.md) records. Regenerate changed access, building, life and frontage layers before yards. Reauthoring replaces the saved yard scene and its collision and coverage records. Preserve hand edits first.

```sh
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton yards
node --test tests/yards.test.js
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P tests/yards_scene.py
```

After a full browser export, append `-- --chunks` to the scene check to verify each supplementary mesh occurs exactly once in its expected packet. The scene check also samples grade at every approach triangle centroid. To confirm deterministic reauthoring from the current inputs, use `-- --regenerate` to recreate the plant records, obstacle polygons and ground decisions in memory.

For an independent resample, run `python author/yards_import.py /path/to/v16 /tmp/yards-input.json` with Python 3.12, Pillow 13.0.0 and a trusted checkout of [the baseline commit](https://github.com/matthewcook0485/matt-cook-land/tree/d2145707429c3a996506f121613af8501ac2f875). This samples the original USDA tiles and reads the review decisions as data. Review differences before replacing the committed inputs.

## Rights

USDA NAIP, USGS 3DEP and Census TIGER/Line inputs are public domain. The derived data incorporate © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and © [Microsoft](https://minedbuildings.z5.web.core.windows.net/) footprint and map information, available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The repository includes the machine-readable inputs, derived data and transformations.
