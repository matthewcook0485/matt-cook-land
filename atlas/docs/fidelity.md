# What can we verify about Canton?

The target is a recognizable whole city. A completed export can still be wrong. This protocol fixes the sample and criteria before inspecting the new export. See [the audit results](fidelity-results.md), [the pinned observations](fidelity-survey.csv) and [the audit program](../tests/fidelity.py). This is a reconstruction support score. It cannot measure artistic quality, current occupancy or how many people would recognize a street.

## Inventory and sampling

The baseline is [v22 at 4536354](https://github.com/matthewcook0485/matt-cook-land/tree/45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4). Keep both 2026 Census place components, all seven holes and all 1,598 modeled links. Separate the 1,365 links with a vertex inside the municipal polygon (including four in the Lake Breeze component) from the rest. A link can straddle the edge. Classify primary rings by area centroid. There are 6,801 municipal outlines and 1,114 in the buffer. An outline can be a garage, a wing, several shops or none of these today. The detached component contains no registered centroid. It still gets terrain and road checks.

* Split out the downtown core within 250 m of Jones Park. Stratify the rest by nearest design district seed in the local metric frame. These 13 districts describe authoring regions. They have no governmental standing. Break distance ties by ID. This partition also covers supplemental outlines and can differ from legacy labels.
* Within each stratum, order on SHA-256 of UTF-8 `canton/audit/1/<outline>` and take the first 24 or all if smaller. Keep failures, empty returns and conflicts. No hand substitution. Use the first three per stratum for a separate 2025 aerial check. Report tiny strata as counts. A separate landmark panel covers IDs 1946, 1614, 3537, 1979, 1002, 4109, 2678 and 3227. It has no extra weight.
* For each sampled building draw up to 40 deterministic 1.5 m lattice positions within its registered footprint, selected by hash of ID and grid coordinates. Use only [USGS 3DEP 2022](../../docs/v16/flight-surface.md) building-class returns ≥1.8 m over the DTM as positive height evidence. These data were also available to the earlier artists. This is an independent implementation of the check, with shared input evidence. It is **not** a blind field survey. Keep [NAIP 2025](../../docs/v16/NAIP.md) disagreements visible.

## Five equal questions

1. **Scene coverage.** Average the fraction of distinct primary IDs with a referenced visual tile, the fraction of municipal road IDs present with matching centerlines, and the fraction of 40 m municipal grid samples with rendered ground at the registered grade (within 0.3 m). Use a 10 m lattice for the detached component and combine by area. Check the buffer and lake separately. This measures digital completeness against our inventory.
2. **Placement.** Require ≥4 positive laser returns, at least half of sampled positions supported as buildings and a rendered elevated surface ≥1.8 m above terrain on ≥80% of positive points. Small and poorly sampled roofs can fail despite being real. This coarse overlap test says nothing about property lines.
3. **Massing.** Among all sampled outlines, require the placement test plus a median absolute vertical error ≤1.5 m across supported positions and ≥75% within 2.5 m. Use the top solid surface over the terrain at each point. Missing surfaces count against the result. Tolerances are roughly half a storey and one storey respectively, suitable for detecting gross errors in a street scene. They are not construction tolerances.
4. **Frontage detail.** Require an outline-specific coded photo layout, at least two documented lower opening positions and aligned glass on the exported front for ≥75% of positions. Compare the wall station of each opening, within 0.45 m, on the outward side within 1 m of the wall and below 3.5 m above ground. Location-only, guessed, untestable and missing designs earn zero. This tests retention of a specific recorded detail. It cannot verify the original photo, the rear wall or contemporary appearance. The separate civic checks cover landmarks whose details cannot be represented by this test.
5. **Environment.** Test center paving and points 0.5 m inside both registered road edges at the midpoint of each municipal link. Award credit only for all three points on a link with an [aerial width fit](../../docs/v16/street-sections.md). Widths on all other links remain estimates. This test measures a streetscape feature with citywide evidence. Gardens, inferred walks, fences, vegetation, signs, lights, furnishings, water levels and the fictional habitat add no credit.

Take the mean of the five percentages. For the three sampled dimensions, weight stratum means by municipal outline counts. Include an equal-stratum sensitivity check so the influence of the central districts is explicit. Estimate a 95% sampling margin by combining stratified variances with the without-replacement adjustment, using the combined building score per outline to preserve within-outline correlation. Complete strata contribute zero sampling variance. The interval measures sampling variation only. Stale inventories, uneven sensor coverage, occlusion, correlated sources and unmatched architecture can dominate that uncertainty. A zero can mean missing evidence or a mismatch. Even reaching 75 on this rubric would require further independent recognition testing before making a citywide accuracy claim.

## Source and publication record

* [Machine-readable sources and changes](../../cities/canton/) include buildings, land and street evidence. © [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived geographic records here and in the audit tables are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Extract citations](../../docs/v16/vector-sources.md) identify the Microsoft upload on 23 February 2026 and OSM edits through 18 December 2026. The upload date does not date the underlying imagery.
* The [Microsoft distribution host](https://minedbuildings.z5.web.core.windows.net/) identifies the releases as ODbL, consistent with the pinned source record. The [current Global ML repository](https://github.com/microsoft/GlobalMLBuildingFootprints#license) also identifies [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/). The [published agreement text](fidelity-cdla.txt) accompanies this audit. The existing ODbL offer for the combined geographic database remains in effect.
* [TIGER/Line 2026, place 1711007](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html), [USGS Illinois Mid-North Block 2 in 2022](https://www.fisheries.noaa.gov/inport/item/79888) and [USDA NAIP, July to September 2025](../../docs/v16/NAIP.md) are federal public-domain inputs. Local coordinates use the Jones Park azimuthal equidistant WGS84 grid, east and north in metres, height NAVD88 minus 200 m. [Land notes](../../cities/canton/land.md) describe resampling, adjustments and caveats. The design archive digest is in the [source register](../../SOURCES.md). The project district seed record was read from the 20 December 2026 archive copy, SHA-256 `73b15a570d517a3996633df6254cda905aa46deda0ca637d6fca0e2d21973802`.
* The independent 20 December 2026 review concerns **v16**. Its 348 mismatch rows use different matching operations. Adding them would not give a missing-building count. [Suppressed outlines](../../cities/canton/adjudication.md), [additional roofs](../../cities/canton/spot-checks.md) and [alternate-extract candidates](../../cities/canton/alternate-extract.md) have separate dispositions. Ten alternate candidates still require review. The two Microsoft extracts share ancestry. Neither is a census.
* The frontage archive has 100 studies. [Nine assignments were held](../../docs/v21/registration.md). The [91 adapted studies occupy 88 outlines](../../docs/v22/frontages.md). The last 50 are interpretive and cannot be treated as 50 newly verified fronts. Use the [per-outline evidence register](../../cities/canton/buildings-coverage.json) and [square references](../../cities/canton/square-evidence.json) for original dates, evidence gaps and rights. Unknown capture dates remain unknown. [Redcrest](../../cities/canton/redcrest.md) has a historic south elevation from 2000. [The school](../../cities/canton/school.md) has partial elevation support. The current library is outline 3227. The historic one is 1642.
* No private property interiors, sensitive sites opened for visits, personal photographs, county parcel records, parcel-derived slabs, third-party listing photographs, street imagery or misregistered 2019 aerial tiles enter this audit. No award for a fictional tenant, invented door or guessed fixture. The derived score does not amend any production ledger or approve a property for entry.

## Reproduce the checks

Use Python 3.10 or later with its standard library. From the repository root after a full build, run the following commands. The mesh check consumes the release files, the registered source data and the compact panel of archival laser observations. No connection is needed.

```sh
python3 atlas/tests/fidelity.py --sources-only
python3 atlas/tests/fidelity.py
```

The second command rejects a pilot, digest mismatch, registration changes and stale tables. It checks the actual static triangles with vertical rays in the local frame, including the separately anchored textured landmark. It includes all three additive tiers without billboard trees or interactive content. A glass match is the projected center of a glass triangle bounding box, allowing 2 mm of rounding at the wall. The game can space openings evenly when an explicit fraction is missing. The audit excludes those inferred positions. That distinction affects sample IDs 2869, 3600 and 6518. A visual ID in a populated tile establishes inclusion only. [The mesh tests](../tests/geometry.mjs) cover export integrity separately.

To reproduce the public-domain observation panel from the Git history, extract **only** the earlier height and aerial directories into an empty scratch folder. The 2025 mosaic is for the optional viewer only. If working in a shallow checkout, obtain the archived commit before running `git archive`.

```sh
study=$(mktemp -d)
git archive d2145707429c3a996506f121613af8501ac2f875 dist/elevation dist/air | tar -x -C "$study"
python3 atlas/tests/fidelity.py --archive "$study/dist" --viewer --sources-only
python3 -m http.server --directory "$study/dist" --bind 127.0.0.1 8091
```

Open [the overlay viewer](http://127.0.0.1:8091/audit.html) locally. The source archive pages are untouched. The optional command creates `audit.html` in the scratch copy.

The survey CSV stores ordered class-6 laser heights as 20 cm integer steps. Zero denotes no positive building reading and −1 a missing tile. Reconstruct the sample by taking X = −4825 + 1.5 × column and Y = 6075 − 1.5 × row. Sort in-ring positions on SHA-256 of UTF-8 `canton/audit/1/<outline>/<column>/<row>`. In [the checks](fidelity-checks.csv), district 00 denotes downtown. Only `sample=1` contributes to the three building measures. Civic cases that also belong to the sample count once. A blank median indicates no finite comparison.

The pavement test uses the widths carried by navigation, asphalt in the main lanes and concrete in the four [narrowed access lanes](../../cities/canton/frontage-ground.json). Two fitted-square road edges miss the nominal asphalt cross-section. Links 15573198-0-0 and 15573921-0-0 have asphalt centers but one outside probe each lands on concrete. Their custom curb geometry supersedes the nominal graph edge. Both are outside the width-fit score.

[The block table](fidelity-blocks.csv) uses v22's nearest-street assignments, adding the six IL records by nearest centerline to the centroid. A road's area and its adjacent outlines' municipal status are independent. Each row distinguishes registered and exported outlines, available front evidence and the tested subset. `tested` includes the extra civic comparisons. Untested buildings have no new verification. Coverage of accepted whole properties, lot grounds, street doors and interiors cannot be established here. The legacy evidence table includes historical game interactions. It grants no current permission to enter.

For an intentional revision, inspect the discrepancies before regenerating tables with `python3 atlas/tests/fidelity.py --refresh`. Keep the sample and observation file fixed for comparisons. Review every changed value. A superseding source inventory requires a separately dated protocol.

## Second footprint comparison

A separate check uses the [Illinois DNR statewide building service](https://geoservices3.dnr.illinois.gov/arcgis/rest/services/statewide_building_footprints/MapServer/0) extract in the 20 December 2026 project archive. This run tests the **active v22 source inventory** inherited by Atlas. The [older review](../../cities/canton/adjudication.md) used different comparison populations. Microsoft is the underlying source family on both sides, so this check carries zero additional score. For each municipal centroid, compare the original polygon with every candidate opposite it, including nearby buffer outlines. Retain the greatest overlap divided by union area. The comparison uses the Jones Park local projection and excludes decorative geometry and accessories.

| Query population | Count | ≥0.50 overlap | ≥0.80 | ≥0.95 |
|---|---:|---:|---:|---:|
| Registered municipal rings | 6,801 | 6,570 | 6,399 | 6,325 |
| Fixed sample of those rings | 285 | 269 | 256 | 251 |
| Municipal rings in the alternate extract | 6,689 | 6,570 | 6,399 | 6,325 |

All 6,570 matches from the registered set at the 0.50 threshold select distinct alternate records. The 231 below threshold include 163 added roof studies and 68 primary records. The reverse check leaves 119 alternate records below threshold. Of these, 88 lie within 3 m of a retired or suppressed centroid. Proximity alone cannot establish identity. The [alternate review](../../cities/canton/alternate-extract.md) documents another five covered by dedicated airport geometry and ten held for evidence. The remaining 16 overlap registered rings by 0.234–0.499 and need shape review. Their best matches are 1371, 7305, 6150, 7653, 3239, 7633, 1091, 6801, 681, 2764, 7452, 951, 7819, 2655, 472 and 6801 again. The repeated match illustrates how splitting one roof into two can affect counts. The discrepancy counts therefore cannot establish how many structures are missing.

This additional check is optional. It needs the archived [Microsoft US Building Footprints](https://github.com/microsoft/USBuildingFootprints) extract from Illinois DNR, SHA-256 `896a56d631341e4a08f3220c2138d69649d50e171997db74a915c47f421aad3e`, and Python with GDAL, OGR and GEOS (checked with GDAL 3.10.3). The original archive stays outside the public build. The script prints IDs and scores so a reviewer can repeat the comparison without access to any property or household records.

```sh
python3 atlas/tests/fidelity_reference.py /path/to/ms-footprints-canton.geojson
```
