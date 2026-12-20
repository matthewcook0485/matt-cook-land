# Canton building register

The game renders meshes exported from Blender. This register supplies the authoring measurements and the separate always-loaded collision shapes. It also records what evidence remains missing at street level.

## Coverage

The original design archive has 7,783 Microsoft outlines. The [v16 reconciliation](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reconcile.js) suppressed 98. This rebuild retired one more, [4023](buildings-retired.json), after [aerial and elevation checks](adjudication.md). It retained 7,684 Microsoft records, added 222 roof studies from airborne imagery and laser data, then included [three additional Locust studies](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/locust-new.json). The primary register has 7,909 numeric IDs. The [alternate-extract review](alternate-extract.md) adds six more with IL-prefixed IDs in [additions.json](additions.json), for **7,915 registered outlines**. Five further candidates match dedicated airport geometry and ten remain unresolved. A roof can cover several businesses or units. The two older Cook Polymer records are modeled as adjoining sections of one corrected roof.

Of the 7,909 primary outline centroids, 6,795 fall inside the main Census component. None fall in the detached Lake Breeze Drive polygon. The roads and land there are included, and four road edges have vertices inside that polygon. Another 1,114 centroids are outside Canton, including the surrounding habitat and any holes. Centroid classification uses the original ring and respects all seven holes. These totals describe source coverage. A roof can be outdated, a lighter structure may be missing, or a mapped outline may cross a boundary. There is no independently verified count of current occupied buildings.

The table and block report describe the primary register. All six alternate-extract additions fall in the main component and have inferred facades. Together the registers include 6,801 municipal and 1,114 buffer centroids.

| Evidence available | Outline IDs | How to read it |
|---|---:|---|
| Photo-informed facade layout | 1,601 | A public reference was associated with a particular outline and coded into architectural parameters. The identity and dimensions can still be wrong. |
| Photo-informed cues | 28 | A specific photograph informed the design or site context. Some views show only a portion. |
| Location evidence | 52 | A listing, map or overhead study supports identification. The street elevation remains interpretive. |
| Measured elevation | 1 | Redcrest has a historical south elevation from [HABS IL-1209](https://www.loc.gov/pictures/item/il0896/). Its present appearance remains unverified. |
| Inferred frontage | 6,227 | The model estimates elevation and openings using the outline, available laser or aerial observations and neighboring palettes. |
| Roof shape evidence | 4,194 | The source table contains 3,714 ridge fits, 283 hips and 197 flat fits. Another 2,761 records have height envelopes only. |

Material colors and facade positions are estimates. The nine modeled door links in v19 served six places. All six visits are [closed in the current revision](interior-audit.md). An entry on a residential facade is decorative. A mapped address, a roof match and a recognizable current elevation are separate claims. No façade has been certified in the field or by a blind recognition test.

## Redcrest

[Redcrest at 345 W Elm St](redcrest.md) has a dedicated Blender scene for outline 1946. Its south-facing edge is index 9. The [Library of Congress item il0896](https://www.loc.gov/pictures/item/il0896/) identifies survey HABS IL-1209. The measured drawings (2000) support the historic elevation. The modeled 13.08 m height, material colors and registration to local terrain remain interpretations. The Microsoft source ID 023111111-19467, its 4.76 m estimate and the original collision polygon remain in the primary register. To reproduce the scoped migration from the earlier district, use `--external 1946` in the patch tool. The current district already excludes the generic building.

## Canton High School

[The school](school.md) uses a dedicated scene for **1614**. The [district reference](https://www.cantonusd.org/contact-information.html) supports the location. Openings, wall finishes and the ground-level entrance remain inferred. Memorial Stadium belongs to the [public grounds layer](landmarks.md).

The original 31 vertices of Microsoft feature 023111111-16036 remain in `p` and the first collision polygon. The original height estimate of 5.51 m remains in `origin`. The [2022 USGS 3DEP grid](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/flight-surface.md) gives 4,553 positive building nodes among 4,798 inside that polygon, with a median of 7.4 m and a maximum of 12.2 m. The median supplies `h`. The `roofStudy` record lists separate sampled heights around the campus.

The second collision polygon follows a roughly 909 m² roof-like area northeast of the school in [2025 NAIP](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) tile 65. Only 46 of 405 earlier grid nodes show positive building heights there, with none among the 160 strictly inside the central test area. The modeled enclosure and 4.4 m height are estimates. The report marks the roof as partially supported and retains the evidence gap. To reproduce the migration from a district that still includes the generic school, run the patch tool with `--external 1614` after activating the dedicated scene.

## Corrections from the aerial review

[The supplement](adjudication.md) links the 98 older exclusions to the original source IDs. The [additional roof checks](spot-checks.md) cover the 222 v16 additions. Two decisions change the active model.

- The aerial shows lawn across **4023**, and only 2 of 72 interior samples have building heights. The inactive source record remains verbatim in [buildings-retired.json](buildings-retired.json). To restore it if later evidence warrants, move its record into the active ledger in ID order, keeping the archive as an empty list if no retired records remain. Refresh the report and regenerate the district scenes, accounting for manual edits. The optional importer checks retired inputs against the archive before omitting them. The staging script also accepts `--retire 4023` to reproduce the scoped removal from an earlier district file that still contains this ID.
- **7894** keeps the original rectangle and survey fit. The [roof study](spot-checks.md) supports an attached north wing and the 2025 aerial shows a dark center strip with pale projections. In `parts`, the second rectangle meets the first at north −563.6 m and extends to −554.5 m between east −338.5 and −328.8 m. The selected perimeter, enclosed walls and facade are inferences. Measurements along the processed 2022 grid suggest eaves near 4.65 m and a north–south ridge near 6.2 m. The `roofStudy` object preserves those estimates, the inferred height of the rim and the bounds of the modeled equipment recess. The well and vents are interpretations. The original `fit` remains available for comparison.

## Finding gaps and correcting one block

[buildings-coverage.json](buildings-coverage.json) groups every feature by the closest connected road segment to the selected facade midpoint or first linked approach. The method preserves every segment from [land.json](land.json), including those with no associated feature. A segment is a practical editing group. It need not be a postal address, a legal block or a driveway. The nearest segment can be an alley or a different road at a corner. The road field `boundaryParts` lists the component of each vertex, with 0 for the detached area, 1 for the main area and −1 for outside. A feature's `part` uses its polygon centroid.

Each feature identifies the data supporting its facade, entrance, roof, and colors. Each block supplies streetscape evidence shared by its features. A gap means more input is needed for that category. For example, an aerial tone by itself leaves a materials gap. A fitted street section describes pavement evidence only. Signs, trees, curb positions and other details can still differ. A linked entrance identifies a play interaction. Its real dimensions remain estimates. Confidence comes directly from the matching study and refers to choosing the right outline. Unrated entries have no assigned confidence. A null capture date preserves uncertainty. Linked references remain with their publishers.

1. Find the stable numeric ID in [buildings.json](buildings.json) or the relevant road in [the report](buildings-coverage.json). Confirm alignment with surrounding corners. Record a public evidence URL, the date if known, rights, confidence and what changed. Leave ambiguous matches inferred. Do not add private links, unpublished photographs or credentials.
2. Edit the appropriate record or landmark method. Keep `p` as the reference footprint. For a real correction, update the physical ring or `parts` as appropriate and any door, obstacle or street affected. If an artist manually changed that outline in Blender, preserve those edits before replacing the object. Direct Blender edits can also be exported without regenerating a layer.
3. To rebuild just a selected outline from the current authoring recipe, run the following from the repository root. It stages only the affected district file and retains the other objects. A change to the scene should be reviewed in Blender before copying the staged file back to `cities/canton/scenes/`. Restrict the output to an otherwise empty staging directory.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P author/buildings_patch.py -- --ids 1642 --stage /tmp/parlin-review
```

The flag `--road 15554295-0-0` selects the current East Chestnut group instead of a list of IDs. Check the feature list before using a group. The tool targets existing non-square objects. Edit the civic square in [square.py](../../author/square.py) or its Blender file and stand 791 in [landmarks.py](../../author/landmarks.py). When moving a building across districts or adding or removing an outline, regenerate the building layer and review collision and neighboring scenery. New outlines also need a unique ID and the inventory tests must reflect the changed dataset.

4. Recompute the report, rebuild the game and run tests. Test the facade from its actual approach as well as from each side. Inspect overlap with pavement, parked cars and vegetation. Compare the results with documented evidence and record remaining uncertainties.

```sh
python author/buildings_report.py
npm run check
```

## Data and generation

The [normalized ledger](buildings.json) contains all ordinary authoring inputs. Each `id` is the stable index used by [the prior design](https://github.com/matthewcook0485/matt-cook-land/tree/d2145707429c3a996506f121613af8501ac2f875/dist). The new Locust roof records occupy 8005–8007 and preserve their old aliases. The array has gaps in its IDs. Look records up by the value of `id`, never their array offset.

| Fields | Meaning |
|---|---|
| `origin` | Microsoft feature ID, archive district, archive tile, input height basis and original height. Of the retained records, 5,031 carry model heights and 2,653 had placeholder values. |
| `p`, `front` | Counterclockwise ring of east and north metres, plus zero-based index of the selected starting vertex. Dedicated elevations can address several edges and tenants. |
| `parts`, `clearance` | Optional replacement ground collision rings and opening height in metres. Examples include the three road passages, smaller roadside setbacks, station wings, the car wash, pumps, library steps and hotel columns. |
| `h` | Authoring height in metres, generally the eaves or parapet. Taller towers, ridge crests and steps use their own dimensions. |
| `fit` | Five original fields. Eaves in 5 cm steps, rise in 2.5 cm steps, one-based edge parallel to the ridge, class 1–4 for envelope, flat, pitched and hip, then ridge offset in half-percent steps. |
| `profile`, `deck`, `tone` | Optional hip end offsets or cross-ridge percentages, detected roof projections and edge sections, and sampled 2025 aerial RGB. |
| `status`, `name`, `source`, `note` | Photo, drawing, location or inferred status, plus any identifying reference and annotations. These describe the starting evidence. |
| `facade` | Optional elevation parameters. Opening codes are w, ww, www, p, bay, d, g and a dash for single through triple windows, picture windows, bays, doors, garages and blank positions. Fractional centers run from left to right as viewed outside. |

[buildings.py](../../author/buildings.py) writes one editable mesh per ordinary record. Its geometry includes source-guided ridges and hips, irregular roof intersections, shutter and porch variants, station lamps and ticket projection, towers, arches, fuel islands and other modeled detail. The more complex sites use dedicated geometry and can supersede a fitted outline or roof. Regional palettes, secondary elevations, roof seams, opening sizes, fixtures and materials include artistic estimates. Some details present in the original observations remain unmodeled. A fit in the evidence report describes the available evidence independently of whether the final artist used that exact fit.

The normal build uses saved Blender libraries. To regenerate all ordinary buildings from recipes, use the command below. This replaces the 37 existing building district scenes. It will overwrite manual edits to those scenes. The ten central square footprints, stadium stand, Redcrest and Canton High School live in other layers.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton buildings
python author/buildings_report.py --check
node --test tests/buildings.test.js
```

After a full browser build, the independent Blender audit below reopens the district libraries and checks each ordinary building's mesh against its declared browser chunk. It also stages an in-memory paint change to #6892 in a temporary directory and checks that each neighboring object retains its exported bytes.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P tests/buildings_scene.py -- dist/chunks
```

For migration audits only, the optional command below reconstructs the original normalized table from trusted source materials. It reads v16's houses, reconciliation, district heights, exteriors, roof planes, roof profiles, equipment, tones and Locust records, and the design archive's `build/massing.json`. It also applies documented site exceptions and the new square heights. Use a separate output to protect later corrections. No legacy browser drawing code runs in the new game.

```sh
node author/buildings_import.mjs /path/to/v16 /path/to/Canton /tmp/reimport.json
```

## Attribution and limitations

- © [Microsoft Global ML Building Footprints](https://minedbuildings.z5.web.core.windows.net/) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived database is supplied in machine-readable form under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The Microsoft archive records a 23 February 2026 upload. The upload date does not establish when a roof was photographed.
- The [2022 USGS 3DEP study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/roof-survey.md), [2025 USDA NAIP imagery](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) and 2026 U.S. Census TIGER/Line inputs retain their public-domain status. The City of Canton statistical geometry is GEOID 1711007. Heights, positions and colors are fitted or interpreted. No agency endorsement is implied.
- Relevant [Depot and Cook Medical notes](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/east-corridor.md), [Chestnut landmarks](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/landmark-pass.md) and [the full source register](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/SOURCES.md) explain the use of published exterior observations and local history. The model uses original geometry, colors and labels. Third-party images remain reference-only. No current tenant, access right or ownership is certified.
