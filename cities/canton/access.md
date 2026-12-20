# Driveway aprons, walks and parking

Open `scenes/access.blend` to edit the 174 tile meshes. Each object named `Approaches i j` belongs to the 240 m tile centered at (240 i, 240 j). The saved layer contains 23,287 triangles. It adds scenery. Vehicle routing, collision and the road surfaces remain independent.

## What the evidence supports

| Feature | Source | Modeled coverage |
| --- | --- | --- |
| Broad apron | 176 positive strip fits from 2025 USDA NAIP imagery | 146 accepted approaches, 149 paved sections |
| Narrow walk | 105 positive strip fits from the same imagery | 79 accepted approaches, 87 paved sections |
| Side-drive joints | 463 side strips already paved in the land scenes | 361 clear concrete runs received modeled joints |
| Wheel stops | Row spines with aerial paint evidence in the parking study | 267 inferred fixtures in 12 lots |

The new front approaches touch 145 road edges. Some have a separate verge section because a sidewalk crosses the approach. The original [driveway study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/driveway-fit.md) measured neutral strips and brightness peaks in yards. It checked continuity between the curb and building halves of the yard. A 0.75 m pixel can miss a narrow path or include an adjacent shadow. The reported counts describe accepted game geometry. They cannot establish which door a strip serves, the material under a vehicle, ownership, property boundaries, parking capacity or access rights.

The [parking analysis](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/parking-fit.md) records painted rows separately from rows suggested by parked vehicles. Wheel stops are modeled only near the backs of painted rows with clearance inside their lot. Placement, chamfers, bolts and expansion joints are artistic estimates. No individual wheel stop has a survey or photographic identification here. The existing parking surfaces and divider paint are in the land scenes.

## How to correct or regenerate

Each record in `access.json` uses a stable building ID, a zero-based exterior edge, the distance `at` in metres from the first point of that edge, a width `w` in metres and an aerial brightness class `tone`. A correction should retain the measurement source and date in these notes. Update the record and rerun the access authoring pass before the yard layer, which uses the generated `access-coverage.json` to avoid new paving. Keep direct Blender edits in version control. Reauthoring replaces the saved access scene.

The authoring pass projects a wall station onto the nearest sufficiently aligned named street. It rejects changed frontage assignments, independently documented facades and near-intersection candidates. It leaves a gap to the front wall because an aerial strip does not establish a garage threshold. The geometry is split around existing sidewalks and clipped to the same terrain facets as street paving. Bounds are checked against building outlines, other access strips, road surfaces, water, paths, railway buffers, parked vehicles, landmark obstacles and tree stems. The square has its own treatment.

Run these commands from the repository root with Blender 4.3.2 and Node 24.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton access
node --test tests/access.test.js
```

The inputs are committed. For a fresh migration of the original measurements only, run `python author/access.py /path/to/v16` against [d2145707](https://github.com/matthewcook0485/matt-cook-land/tree/d2145707429c3a996506f121613af8501ac2f875). This replaces the local fitted records and coverage report. It reads numeric tables from `drive-fits.js` and `houses.json` without invoking the previous renderer. The normal game build exports the saved Blender meshes.

## Rights

The brightness and width estimates use public-domain USDA NAIP 2025 data. The location and placement tables incorporate © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and © [Microsoft](https://minedbuildings.z5.web.core.windows.net/) data under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The machine-readable tables and change logic are available in this repository. The [land notes](land.md) cover the underlying U.S. Census Bureau and USGS data. No street photographs or image tiles are bundled with this layer.
