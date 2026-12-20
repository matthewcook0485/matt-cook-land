# Pools and front gardens

The yard layer is an interpretation of visible ground features. Its outline IDs identify game geometry. They carry no ownership or household information.

| Feature | Saved geometry | Placement support |
| --- | ---: | --- |
| Yard basins | 88 round, 16 oval, 14 rectangular | 2025 USDA NAIP detections, checked against obstacles and terrain |
| Picket fences | 13 stretches at 8 outlines | Exterior notes describe yard fencing. Offset, spans, gaps and picket profiles are estimated. |
| Hedge, evergreen and flower planting | 766 clusters at 87 outlines | The exterior studies report garden features. Individual plants, colors and locations are modeled. |
| Lawn detail | 3,284 patches | Green samples on 2025 aerial imagery support low planting. Grass, shrub and clump shapes are illustrative. |

The 4,050 plant clusters occupy 1,609 distinct frontages. Several frontages have both aerial samples and garden observations. The plant layers are visual scenery. The pools and fences add 131 persistent navigation obstacles.

## Evidence

The [v16 pool review](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/pools.md) considered 168 candidate water surfaces. Its review excluded eight obscured candidates and distinguished elongated ovals from rectangles. The 160 retained records in `yards-input.json` give east and north positions in metres, two half-spans, counterclockwise rotation from east in radians, and basin type. This build accepted 118 of those records. Scene-specific clearance and slope rules explain why this differs from the earlier game count. Ground level changes may also change the result after edits. Every rim, liner, panel, water depth and construction style is a modeled estimate. Seasonal covers, temporary pools and changes since aerial capture limit coverage.

The [near-square homes study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/near-square-homes.md) describes clipped evergreens at outline 3574, hedges at 23 and 5421 and foundation planting at 7191. Additional exterior observations use the per-outline `note` and `source` fields of [buildings.json](buildings.json). The garden fence pass uses outlines 598, 939, 1873, 2527, 2949, 3463, 4209 and 5421. Porch railings, deck screens and wire fencing do not imply wooden yard fences. No mailbox placements were documented in these records. Source photos remain with their publishers.

The aerial sampling pass reads [the 2025 NAIP mosaic](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) at 0.75 m pixel spacing. It tests 3 × 3 neighborhoods in front of residential-scale outlines, avoiding known door and garage axes. A candidate requires at least five pixels with a green color excess. The 3,604 samples in `yards-input.json` store outline ID, east, north, count passing the green screen and count of those darker than the shade threshold. The color screen cannot determine species or separate lawn, trees and garden vegetation reliably. This pass reserves no property boundaries.

## Rebuilding and editing

The standard browser export reads `scenes/yards.blend`. Opening the file in Blender exposes separate pools, fencing and greenery meshes by 240 m tile. Browser foliage uses the shared [nursery cutout](life.md). If an edit moves a fence or pool, update its corresponding polygon in `yards.json` as well. The obstacle order follows the pool records followed by the fence runs. Keep the same origin, orientation and metre scale.

The committed `yards-input.json` is sufficient for reauthoring with Blender 4.3.2. The clearance pass reads completed terrain, building, canopy, landmark, entrance, square, parked vehicle and [access](access.md) records. Rebuild the access layer before yards if those measurements change. Reauthoring replaces the saved yard scene and its collision and coverage records. Preserve hand edits first.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton yards
node --test tests/yards.test.js
```

For an independent resample, run `python author/yards_import.py /path/to/v16 /tmp/yards-input.json` with Python 3.12, Pillow 13.0.0 and a trusted checkout of [the baseline commit](https://github.com/matthewcook0485/matt-cook-land/tree/d2145707429c3a996506f121613af8501ac2f875). This samples the original USDA tiles and reads the review decisions as data. Review differences before replacing the committed inputs.

## Rights

USDA NAIP, USGS 3DEP and Census TIGER/Line inputs are public domain. The derived data incorporate © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and © [Microsoft](https://minedbuildings.z5.web.core.windows.net/) footprint and map information, available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The repository includes the machine-readable inputs, derived data and transformations.
