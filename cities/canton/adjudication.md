# Canton outline decisions

The [decision register](adjudication.json) covers all 98 outlines suppressed in [v16](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reconcile.js). The review compared the source polygons with the 2025 aerial mosaic. The evidence supports keeping all 98 out of the generic building layer. Open ground, roads, parking or vegetation account for 95. Three locations have dedicated models. Of the 98, **88** have centroids in the municipal boundary. Their original IDs, Microsoft IDs and districts match the 88 suppressed-only entries in the December 20, 2026 Canton Coverage Audit. The remaining 10 are in the buffer.

## Downtown

The audit counted 33 raw v16 footprints with centroids within 180 m of Jones Park in each axis. Each matched a Microsoft polygon at intersection over union of at least 0.50. The outlines share source data, so that match speaks only to retaining geometry. It gives no independent support for the appearance, current use or even continued existence of a building.

| v16 ID | What the 2025 mosaic shows | Decision for the model |
| --- | --- | --- |
| 4906 | An opening in the East Side Square row between two roofs. The large L-shaped roof is absent. | The [dedicated plaza](square.md) occupies this site. The city description supports a stage and arch. The aerial alone cannot establish their finished appearance. |
| 1682 | A paved parking and circulation area west of the N Main frontage. The laser review records 30 ground returns out of 31 and 6 cm P90 deviation. | Leave the space open. |
| 1108 | A parking edge, lawn and tree crown south of a small white roof. | Leave this footprint open. The [W Locust roof](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/locust.md) modeled as 8005 starts 8.566 m north of the former rectangle. |

## What was checked

| Register group | Count | Evidence and limits |
| --- | ---: | --- |
| obsolete | 68 | Matched every [v16 observation and 2022 laser summary](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/obsolete.md) to its polygon and visually checked the marked aerial windows. The 10 buffer records are in this group. |
| west-locust | 21 | Checked all polygons together southeast of W Locust and N Ave I. An open field follows the road east from disturbed ground and vegetation by the western drive. |
| roadside | 3 | Parked vehicles cross 4397. An open field covers 3535 and 522. The aerial supports leaving these sites open. |
| locust | 3 | Includes 1108 above. Lawn and bare ground occupy 1220. The parking area reaches across 2275. |
| lake | 2 | The blue roof at 7673 corresponds to the [picnic shelter](landmarks.md). The pale shape at 7203 aligns with neighboring camping units and the modeled camper at (4346, 1289). Actual occupancy is unknown. The bathhouse remains at 7759. |
| plaza | 1 | Opera House Plaza above. |

A decision means the evidence supports omitting a full solid outline at that scale. It cannot establish a demolition date or rule out small structures under trees. Confidence applies only to the exclusion. Medium marks greater ambiguity due to trees, disturbed ground, a small nearby object or interpretation of a camper. High marks a clear disparity with the original roof, a corroborating 2022 laser review or specific site documentation.

## Reconciling counts

| Measure | Records |
| --- | ---: |
| v16 raw, including 222 additions | 8,005 |
| v16 active after 98 suppressions | 7,907 |
| Additional Locust roof studies assigned stable IDs 8005–8007 | +3 |
| Additional outline retired here, 4023 | −1 |
| Primary [active register](buildings.md) | 7,909 |
| [Alternate-extract additions](additions.json) | +6 |
| Current registered outlines | **7,915** |

The review of 522 exposed a further mismatch immediately south. Aerial grass cover and only two building-class nodes among 72 inside 4023 support retiring it. Its [original record](buildings-retired.json) is preserved separately. The [addition checks](spot-checks.md) cover all 222 added roofs with processed laser grids and 57 visually. They support a north wing on 7894. This changes one model without increasing the ID count.

The [v16 survey](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/survey.mjs) counted 1,627 photo-linked views among 7,910 frontage views. Grouping the photo-linked views by ID gives 1,624 distinct outlines because 5123 contributes three and 5205 contributes two. All 1,624 have photo status here. Five further records carry photo cues, namely 1002, 2948, 3469, 8006 and 8007. The current total is 1,629 photo-informed IDs. All six alternate-extract additions have inferred facades. Some sources show only site context. A shared roof can shelter several estimated storefronts.

The audit CSV also lists **21** low-confidence Illinois DNR candidates from a second Microsoft extract. The [alternate-extract review](alternate-extract.md) found five covered by existing airport geometry and added six in [additions.blend](scenes/additions.blend) with collision in [additions.json](additions.json). Ten remain unresolved. The JSON preserves the initial audit rating in `auditConfidence` and the new decision in `status` as existing, added or held. The rows assign eight to D04, nine to D09 and four to D10. The D04 rows conflict with the audit narrative that every source had zero there. For the primary Microsoft extract, centroid classification places 6,721 inside and 1,062 outside. The district CSV splits the latter into 1,061 B00 plus one D02. No parcel records are included.

## Rechecking an ID

1. Use the register's numeric ID to select a row of [v16 houses.json](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/houses.json). Skip its first two values and divide coordinate pairs by 100. These are east and north metres from Jones Park. All 98 rings agree with the corresponding numbered feature in the Canton design archive's `build/massing.json` after removing the repeated closing point. The Microsoft feature ID is in `sourceId`.
2. The [2025 NAIP mosaic](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) has a northwest corner at (−4825, 6075) and 0.75 m pixels. Use `windowPx` as left, top, width, height in `gdal_translate -srcwin` against the archive's `data/Canton_NAIP.tif`. Overlay the ring using column (east + 4825) / 0.75 and row (6075 − north) / 0.75. The 21 west-site records share a single view.
3. For `returns2022`, read `ground` as class 2 points out of all `interior` lidar points. P90 is the 90th percentile of absolute departure from a local ground plane in centimeters. These values come from the v16 review. The separate `grid2022` values count processed elevation nodes strictly inside 4023 using the [grid method](spot-checks.md).
4. For dedicated replacements, open the listed library in `scenes/` and select the named object. `modelAnchorM` locates a feature of the modeled site, such as the gate or camper. Test again with `node --test tests/adjudication.test.js tests/buildings.test.js`.

© [Microsoft Global ML Building Footprints](https://minedbuildings.z5.web.core.windows.net/), including the Illinois DNR extract, under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The U.S. footprint upload date gives no acquisition date. USDA NAIP, USGS 3DEP and Census TIGER/Line are U.S. public-domain data. The JSON contains input checksums and source vintages. Linked photography stays with the original publishers. This evidence register is separate from runtime data.
