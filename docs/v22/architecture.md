# Canton exterior coverage

[Per-outline ledger](outlines.csv) · [Measured totals](architecture.json) · [Original evidence register](../../cities/canton/buildings.md) · [Commercial designs](../../cities/canton/trade.md)

Canton has **7,915 registered outlines** in this release, including the six supplemental studies and the buffer beyond the municipal boundary. Each has a single visible primary model in the saved Blender sources. The ledger records the model and its companion parts under the same ID. This count cannot establish that every present-day building exists in the source maps or that every angle has been inspected.

| Modeling decision | Outlines | What changed |
| --- | ---: | --- |
| Adapt | 50 | 48 residential designs and two service workshops from the new exterior studies |
| Detail | 7,808 | 7,795 ordinary district models, six supplemental structures, two filling stations, one wash and four downtown blocks |
| Retain | 57 | The previous 38 adapted outlines and 19 existing custom designs including the depot, Redcrest, the high school and the stadium stand |

The 392 accompanying trade meshes include signs, street elevations and a fictional drive-in. They dress existing walls and do not add another footprint. Building uses describe visual design choices. A recognizable roof, outline, civic marker or street name can sit beside an invented business or entrance. This scenery makes no claim about current tenants or occupancy. Private interiors and access remain closed.

## District decisions

* **Residential grid.** The street edge determines the order of windows, entry and garage. Where a reference exists the opening rhythm informs the composition. Elsewhere nearby palette cues mix with deterministic casing, door and roof combinations. Rakes follow the intersection of the roof and each return wall. Raised sills, split panes, deep porches, railings, tapered posts, lamps and a secondary service door break up the elevation.
* **Lake and outer streets.** Spruce, weathered red, cedar and warm trim distinguish the lake palette. Small accessory structures receive separate panel doors and high windows. Angled sites keep their local axes. The grade check found six entrances over 47 cm above or below the center of the front wall. Their datum now follows the actual modeled doorway.
* **Shops and workshops.** The square, North Main and the Elm and Locust strips favor retail. Larger yards and the southeast corridor favor industry. The return walls use clerestories, loading doors, metal ribs, meters and grilles. The two pump canopies have lit soffits, meters and hoses. The wash keeps its open bays. The Fulton Square murals remain in place, with a separate return elevation.
* **Recognizable anchors.** The civic square, churches, depot, Redcrest, school, hospital, library and manufacturing landmarks keep their individual designs. Added detailing works around those silhouettes. No private reference photographs, parcel boundaries, survey slabs or room plans are included in these design rules.

## Ground, height and collision

The original horizontal coordinates remain intact. The [shared rules](../../author/architecture.py) supply the entrance and garage stations used for scenery and modeled grounds. A porch candidate is tested against neighboring walls, road and walk envelopes and mapped obstacles. Restricted sites step down to a narrow landing or a door hood. The [obstacle file](../../cities/canton/stoops.json) records separate platform and step polygons for 6,383 outlines. The 11,348 polygons are available before a tile streams in. The collision test checks their centers, all map spawns and every road centerline at intervals of at most one metre. This test isolates the stoops so other obstacles cannot hide a new blockage.

The ledger keeps the input height separate from the selected eave. Among ordinary district models the design raises 1,029 low eaves and lowers 99 unusually high eaves. Residential eaves follow a 2.86 m minimum and a 6.78 m ceiling for inferred houses. Referenced houses allow up to 8.16 m and sheds can start at 2.65 m. Pitched roofs add rise above those values. The 50 adapted designs have separate choices. Blank design eaves indicate a dedicated or previously accepted model without a single comparable value.

## Verification and editing

The [Blender audit](../../tests/architecture_scene.py) reopens the saved scenes with embedded scripts disabled, checks every primary ID and measures exported triangle and paint data. It includes linked square components, school elevations and trade companions. The separate Redcrest model uses its own glTF material names. Unlinked street props, terrain, foliage and character meshes are outside these totals. An enclosed exterior must have modeled detail, multiple paint families and glazing. Open structures 29, 791, 3782 and 4616 are exempt from the glazing check. No registered outline failed the audit. These are structural checks. They cannot establish visual quality or frame rate.

Run from the project root after a full build. The final test matches the district records to the compiled stream and stages a one-building change without replacing the saved sources.

```sh
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P tests/architecture_scene.py
node --test tests/architecture.test.js
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P tests/buildings_scene.py -- dist/chunks
```

To intentionally regenerate the district libraries and supplemental scenes, first save any manual edits. Rebuilding the building layer also refreshes the porch collision file. When changing a door or projection through a scoped edit, update its corresponding collision polygons and check the approach. For a new art revision, refresh the measured reports from the saved scenes and then repeat the release build and checks.

```sh
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton buildings additions
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P tests/architecture_scene.py -- --write
```
