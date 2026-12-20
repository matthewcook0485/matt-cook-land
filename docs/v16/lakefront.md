# Lake Canton field notes

Six land-based viewpoints lead from the trailhead and north launches to the campground, pavilion and boat slips. The original interactive P12 sonar buoy, reed beds and glints remain in place. The module adds 11 static mesh groups with one shared texture. The docks are scenery. The game still treats the water as a movement boundary.

## Evidence and model choices

- The [City of Canton lake page](https://www.cantonillinois.org/city-of-canton/lake-canton/) confirms the seasonal campground, kayak launches, boat slips and observation deck. Its current count is 60 RV sites and 15 primitive sites. The older [city campground plan](https://www.cantonillinois.org/wp-content/uploads/Lake-Canton-Campground-Map-scaled.jpg) shows the host site A, numbered C2–C55 plots and T1–T14. This pass follows the mapped labels only. The model does not claim a current capacity count.
- The street layout is from the existing Census graph. The two parking aisles, concrete ramp, pier spurs, trailhead, campground loops and roof alignments were checked against the game's 2025 USDA NAIP mosaic in local metres. The [city trail map](https://www.cantonillinois.org/wp-content/uploads/Lake-Canton-Nature-Trail-Map.jpg) locates The Docks trailhead near the west parking aisle. The [trailhead photograph](https://www.cantonillinois.org/wp-content/uploads/Lake-Canton-Trailhead-1-768x576.jpg) supports a timber bench, sign, picnic table and timber barrier.
- The [kayak launch](https://www.cantonillinois.org/wp-content/uploads/Lake-Canton-Kayak-Launch-768x576.jpg) and [boat launch](https://www.cantonillinois.org/wp-content/uploads/Lake-Canton-Kayak-and-Boat-Launch-1-768x576.jpg) show cream molded floats, dark rollers, a metal-railed gangway and a ribbed ramp. The model adapts the photographed fittings to the north cove. The [local guide](https://www.cantonillinois.org/wp-content/uploads/Canton-Community-Guide.pdf#page=43) describes the old and new dock areas. The south ramp appears as a wayfinding destination only.
- The campground [slips photograph](https://www.cantonillinois.org/wp-content/uploads/Canton_Lake-Boat-Slips-768x576.jpg) and site plan establish a linear dock, six fingers and two access gangways. Ten pontoon boats with different finishes and awnings represent a summer occupancy scenario. The dock spine sits several metres lakeward of the orthophoto position to match the existing [OpenStreetMap](https://www.openstreetmap.org/copyright) shoreline and USGS 3DEP terrain.
- The [pavilion photograph](https://www.cantonillinois.org/wp-content/uploads/Lake-Canton-Pavilion-768x576.jpg) supports the open-sided blue roof, steel framing, concrete slab and table row. The [picnic photograph](https://www.cantonillinois.org/wp-content/uploads/Canton_Lake_Picnic-Table-768x576.jpg) shows the four-sided table design. The [observation platform](https://www.cantonillinois.org/wp-content/uploads/Lake-Canton-Overlook-1-768x576.jpg) has dark railings, wood decking and central steps. Its exact location is unconfirmed. The model places it near a small square feature on the east cove.
- The [campground photograph](https://www.cantonillinois.org/wp-content/uploads/Canton_Lake-Campground-768x576.jpg) and aerial roof axes inform 25 trailer models. Their trims, occupancy, tent colors and sign designs are illustrative. Models vary in length and orientation and allow small sideways adjustments for tree clearance. Remove overlapping building shells 7203 and 7673 while keeping bathhouse 7759.

The original canvas textures and geometry contain no downloaded imagery. Source photographs were consulted as visual references only. Existing land and map licensing is described in SOURCES.md.

## Checks

The Babylon 8.56.2 NullEngine harness used the game elevation grid and tree positions. All six land viewpoints cleared module collision geometry. All mesh coordinates were finite, indices remained in bounds and no zero-area triangles were found. Full group totals are 27,250 triangles in High and 22,730 in Fast. At Jones Park zero groups were active.

| View | Active meshes | High triangles | Fast triangles |
| --- | ---: | ---: | ---: |
| The Docks | 1 | 1,032 | 1,032 |
| North launch | 2 | 3,026 | 2,610 |
| Kayak launch | 2 | 3,026 | 2,610 |
| Campground | 5 | 12,560 | 10,580 |
| Pavilion | 2 | 6,968 | 6,168 |
| Slips | 5 | 11,002 | 10,202 |

Counts refer to this module within the sampled camera frustums. They do not measure GPU performance or whole-game frame rate. The separate GLES render is a geometry check outside the complete game.
