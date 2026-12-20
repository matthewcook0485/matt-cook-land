# Alternate Microsoft footprint review

The December 2026 audit identified 21 Illinois DNR features without overlap in the original outline table. All 21 were located by OBJECTID in the 7,642-feature Canton extract. Their centroids lie in the main municipal component. None falls in the detached Lake Breeze Drive component. The eight D04 records contradict the audit summary’s statement that both Microsoft extracts contain zero airfield buildings.

Five candidates already have dedicated Blender geometry in [landmarks.blend](scenes/landmarks.blend). Six additional roofs appear in [additions.blend](scenes/additions.blend) and [additions.json](additions.json). Ten candidates remain on hold. An unresolved candidate is neither a confirmed missing building nor proof of an empty site.

## Evidence and method

- The independent extract comes from the Illinois DNR Statewide Building Footprints service. The review used only the building layer. It shares a Microsoft source family with the principal footprint table. The upload date does not establish the date of photography.
- Longitude and latitude were projected onto the local WGS84 azimuthal equidistant grid centered at 40.556415° N, 90.034846° W. Candidate polygons were checked against every ring or component in [buildings.json](buildings.json). No candidate intersected those footprints. Five overlap dedicated airport models. The percentage is the share of candidate area intersecting the corresponding rectangle in [landmarks.json](landmarks.json), numbered in file order.
- The table gives approximate east and north positions in metres using the mean of each candidate’s unique ring vertices. Tile numbers reference the 2025 [USDA NAIP mosaic](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) sampled at 0.75 m per pixel and distributed in 900 m tiles. Each comparison used a registered candidate overlay.
- The support column counts [2022 USGS 3DEP building-class samples](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/flight-surface.md) at least 1.8 m above terrain inside the candidate, divided by all 1.5 m grid points inside it. Height is the median of supported samples. Sparse support limits confidence in dimensions, especially at the airport. The two survey dates can disagree.
- New models require a recognizable roof in the aerial view and independent height support. Their rectangular walls, trim, roof profile, entrances, windows and uses are inferred. No business or residential identification is implied. The six fitted footprints clear existing footprints, dedicated landmark collision geometry, named spawns and road edges. The smallest clearance beyond the stored road half-width is 2.86 m.

| OBJECTID | District | East, north (m) | Tile | Support | Height (m) | Decision | Observation |
|---|---|---|---|---|---|---|---|
| 2057329 | D04 | -3652.8, 1288.7 | 61 | 18/120 | 5.4 | existing | Dark rectangular roof. Dedicated airport building 5 covers 98%. |
| 2058379 | D10 | 4358.2, 1282 | 70 | 0/21 | — | held | Canopy beside the campground. No distinct roof edge or building-class support. |
| 2059277 | D04 | -3633.6, 1360.6 | 61 | 17/403 | 4 | existing | Long pale roof. Dedicated airport building 4 covers 82%. |
| 2059347 | D09 | 2209.8, -114.4 | 79 | 7/14 | 3.4 | held | Partial light patch under trees. Irregular visible edges and mixed surface heights. |
| 2061885 | D09 | 2710.1, -2.3 | 80 | 42/42 | 3.6 | added | Dark rectangular roof and consistent building returns. |
| 2063561 | D09 | 2231.7, -65.1 | 79 | 27/33 | 3.4 | added | Distinct long pale roof. The model makes no assumption about occupancy or permanence. |
| 2064023 | D04 | -3668.2, 1361.1 | 61 | 13/395 | 4.2 | existing | Long pale roof. Dedicated airport building 3 covers 95%. |
| 2064215 | D10 | 4725.3, 1805.3 | 58 | 0/12 | — | held | Grass beside trees. No matching roof or building returns. |
| 2065585 | D10 | 5051.3, 690.3 | 70 | 27/30 | 3.6 | held | Earlier height support, but the 2025 view shows continuous light paving. Dates disagree. |
| 2066302 | D09 | 2231.1, -30 | 79 | 0/16 | — | held | Tree cover without a distinct roof edge or building returns. |
| 2068989 | D04 | -3640.4, 1225.7 | 61 | 2/72 | 3.6 | added | Clear diagonal light roof and shadow. Height has only two supporting samples. |
| 2069056 | D09 | 2230.5, -49.4 | 79 | 7/23 | 3.2 | held | Patchy canopy and a narrow light patch at one end. Insufficient visible roof. |
| 2072006 | D04 | -3530.8, 1128.3 | 61 | 1/36 | 4 | added | Square roof clearly separated by shadow. Height has only one supporting sample. |
| 2073422 | D09 | 2230.1, -9.8 | 79 | 21/29 | 3 | held | A partial light area and earlier support. The entire L shape is not legible through the trees. |
| 2073424 | D09 | 2204.6, 24.2 | 79 | 0/32 | — | held | Canopy without a clear roof or building returns. |
| 2076032 | D04 | -3617.4, 1284.4 | 61 | 13/98 | 4.4 | added | Narrow blue roof with darker edge. Sparse height support. |
| 2079435 | D10 | 4964.9, 1894 | 58 | 14/19 | 3.2 | added | Isolated pitched roof and a distinct shadow on open ground. |
| 2080974 | D09 | 2736.1, -16.7 | 80 | 0/42 | — | held | Lawn and road surface without a matching roof or building returns. |
| 2081158 | D04 | -3648.9, 1126.2 | 61 | 57/400 | 4 | existing | Diagonal light roof. Dedicated airport building 2 covers 87%. |
| 2081989 | D04 | -3649.6, 1173.8 | 61 | 43/398 | 4.4 | existing | Diagonal light roof. Dedicated airport building 1 covers 78%. |
| 2085297 | D09 | 2232.9, -83 | 79 | 4/40 | 3.2 | held | Tree cover with few building returns and no continuous visible roof. |

## Reuse and editing

The alternate building data and fitted footprints are © Microsoft under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The modified geometry is available in [additions.json](additions.json). USDA NAIP, USGS 3DEP and Census TIGER/Line remain U.S. public-domain sources. These design decisions do not imply agency endorsement.

The [authoring recipe](../../author/additions.py) creates one editable mesh per new record. A mesh name begins with `Outline IL` followed by its OBJECTID. Keep collision footprints synchronized when revising the models. Rerunning the recipe replaces direct edits to this layer.

