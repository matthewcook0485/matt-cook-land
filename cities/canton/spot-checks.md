# Roof checks for the 222 v16 additions

All 222 added rectangles (IDs 7783–8004) have at least seven elevated building-class grid nodes inside them in the processed 2022 survey. We compared 57 of these sites visually with 2025 aerial imagery. Every inspected site showed a roof-like surface at the mapped location. No sampled addition warranted removal. The rebuild adds a north wing to 7894. Counts and fit ratings below refer to the original v16 rectangles.

| Area | Additions | Visually checked | Clear | Partial | No separate visual check |
| --- | ---: | ---: | ---: | ---: | ---: |
| D01, Square and Depot district | 30 | 30 | 16 | 14 | 0 |
| Other city districts combined | 130 | 20 | 10 | 10 | 110 |
| All city sites | 160 | 50 | 26 | 24 | 110 |
| B00, outside city limits | 62 | 7 | 5 | 2 | 55 |
| Entire game area | 222 | 57 | 31 | 26 | 165 |

The visual sample includes all D01 additions, both in D10 and at least 10% in each other district with additions, including the surrounding area. It mixes small roofs, large spans, angled buildings, woodland and sites near bright pavement. This was a purposive check. Its proportions cannot establish an error rate for Canton.

**Clear** means the main roof and the direction and approximate extent of its edges are recognizable. **Partial** means a roof is discernible but the fitted perimeter has an ambiguous edge, an omitted feature or an area obscured by shade or trees. Neither rating verifies the ground-level wall line, occupancy, use, entrance or current condition.

## Perimeter decisions

- **7894, D13. High confidence in a northern roof projection.** The aerial shows a narrower wing north of the main deck. The earlier [v16 fit notes](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/structures-notes.json) also flag this omission. Strictly inside a test window spanning east −339 to −328 m and north −563.6 to −554 m, 39 of 42 grid nodes carry nonzero building heights. The median of those heights is 5.6 m. The main deck has 292 of 300 and a 5.4 m median.
- **7894, modeled correction.** The [building record](buildings.json) retains the v16 rectangle in `p`. The second polygon in `parts` adds a 9.7 × 9.1 m wing to both the Blender model and collision. It extends from east −338.5 to −328.8 m and north −563.6 to −554.5 m. Within those limits 34 of 36 interior nodes support a roof, with a median of 5.8 m. Heights rise toward a north–south ridge. The modeled eaves at 4.65 m, ridge at 6.2 m, roof transitions, equipment, wall positions and enclosure are estimates.
- **7999, D10. Low confidence in an extension.** A bright surface appears to continue east-northeast. The main rectangle contains 26 elevated building nodes out of 27. A 3 m outward strip along the edge from (4821.66, 1240.09) to (4817.95, 1247.70) contains just 1 out of 11. A bright adjacent surface, overhang, changed structure or gap in the earlier survey could explain the mismatch. Keep this edge under review.
- **Neither feature is covered by a neighboring outline.** The bounding boxes of all other raw v16 and current building rings clear the first test window by at least 42 m and the second by at least 66 m. These are conservative distances to box edges. The test windows locate the evidence and should not be used as replacement footprints.
- **7940, B00. Unresolved southeast corner.** The blue span narrows toward the south in the aerial. Check the shape under vegetation before extending or trimming it.

## Separate review of an older outline

**4023, D11** comes from the original Microsoft set and falls outside the 222 additions. In NAIP tile 101 an open grass-colored field surrounds the center at (458.4, −1223.1) m. There is no visible roof edge, approach or corresponding shadow. Nearby mapped roofs align with the same image. Of the 72 nodes inside the v16 outline, only (467.0, −1219.5) and (465.5, −1221.0) carry building heights. Both are near the northeast corner. The two surveys give little support for a building at this location in the modeled period. The rebuild [retires this outline](buildings-retired.json) and preserves the source record for review. The evidence does not establish when the site changed or its present use.

## Repeating the check

The source snapshot is [v16 at d214570](https://github.com/matthewcook0485/matt-cook-land/tree/d2145707429c3a996506f121613af8501ac2f875/dist). Coordinates below are metres east and north of Jones Park, rounded to 0.1 m. They locate the center of each original rectangle. All 222 four-corner plans match the `p` field of the corresponding building records. Check `parts` and the Blender source for adjustments.

1. Read the row indexed by ID in `dist/houses.json`. Skip the first two values, then divide each east and north coordinate by 100. Compare the polygon and the uncovered aerial at the same scale with north up. For tile number k, the northwest corner is (−4825 + 900 × (k mod 12), 6075 − 900 × floor(k / 12)). Each `dist/air/k.webp` covers 900 m square at 0.75 m per pixel. Use both tiles when the check crosses a seam.
2. Use the corresponding gzip-compressed `dist/elevation/k.dat`. The first 601 × 601 bytes give height above terrain in steps of 0.2 m. The following bit plane marks building cells, most significant bit first. The grid begins at the same northwest corner with 1.5 m spacing. Count unique nodes strictly inside the convex ring, excluding the edge. A node supports a roof if it has a set building bit and positive height. Each fraction below is supporting nodes divided by all interior nodes. Across 222 rings, 14,997 of 16,302 interior nodes met the test. Duplicated tile seams were counted once per ring.
3. These are processed [USGS 3DEP surface data](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/flight-surface.md). Some cells were filled in earlier processing. The earlier [100-roof study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/added-structures.md) reports individual laser returns. The [122-roof study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/structures-2025.md) uses fitted grid samples with a boundary tolerance. Those counts use different rules. This check re-examines the same underlying imagery and elevation sources used for modeling. It provides no new field observations.

The [2025 USDA NAIP imagery](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) and USGS elevation products are public-domain data. See the city source register for other geographic layers and database terms.

## D01 · Square and Depot district

| ID | District | East, north (m) | NAIP tiles | Building nodes | Fit | Aerial observation |
| ---: | --- | ---: | --- | ---: | --- | --- |
| 7783 | D01 | -201.2, -151.5 | 77 | 576/578 | Partial | Broad pale roof above a parking court. The rectangle captures the main span. A westward projection and stepped north edge extend beyond it. |
| 7784 | D01 | -370.2, 173.0 | 76 | 36/36 | Clear | Blue-gray square with a dark north edge and grass to the south and east. |
| 7785 | D01 | -458.9, 29.4 | 76 | 42/44 | Clear | Tan north–south rectangle at a pale east-side apron. A dark line separates the roof to its north. |
| 7786 | D01 | -202.4, 421.0 | 77 | 24/24 | Clear | Pale east–west rectangle immediately south of a dark fence or shadow line. |
| 7787 | D01 | 282.5, 383.1 | 77 | 35/35 | Partial | Light north–south roof. The south end blends into the similarly colored drive. |
| 7791 | D01 | 438.6, 491.1 | 77 | 38/40 | Clear | Gray north–south rectangle with a darker western strip and grass to the east. |
| 7792 | D01 | -593.8, 302.8 | 76 | 45/45 | Partial | Bright north–south span with a narrow west-side light patch beyond the ring. Its attachment is unclear. |
| 7793 | D01 | 448.8, 549.9 | 77 | 29/42 | Partial | Gray horizontal span. Northern tree cover and the similarly colored drive obscure the northwest corner. |
| 7797 | D01 | -122.0, 792.0 | 65 | 21/25 | Partial | Tan square adjoining a light strip on the east. Shadow crosses the southwest corner. |
| 7799 | D01 | 803.5, 158.7 | 78 | 35/36 | Clear | Light square within grass, dark north edge and narrow pale drive approaching from the south. |
| 7801 | D01 | 97.0, 907.5 | 65 | 28/42 | Clear | Warm gray square at the end of an east-side drive. A separate south roof is visible across a grass strip. |
| 7802 | D01 | 183.6, 910.1 | 65 | 42/48 | Partial | Gray roof south of paving. A dark tree canopy masks part of its eastern margin. |
| 7805 | D01 | 934.7, 281.3 | 78 | 70/72 | Clear | Long gray rectangle west of a broad light yard. A straight shadow crosses its north end. |
| 7811 | D01 | 1160.5, 165.2 | 78 | 23/25 | Partial | Light gray rectangle within a longer pale band. The eastern bright section could be paving or an extension. |
| 7883 | D01 | -424.5, 164.0 | 76 | 15/15 | Partial | Narrow light span on open grass with eastern tree cover reaching the edge. |
| 7884 | D01 | -493.8, 57.4 | 76 | 19/20 | Clear | North–south rectangle just east of a separate roof. Its straight east edge meets grass. |
| 7885 | D01 | -500.5, -2.8 | 76 | 12/15 | Partial | Small east–west gray patch. Its southeast and west edges merge with nearby hard surfaces. |
| 7886 | D01 | -422.2, 290.0 | 76 | 19/25 | Partial | Square gray span beneath a narrow northern shadow. Deep shade interrupts its south edge. |
| 7887 | D01 | 474.0, 248.0 | 77 | 15/15 | Clear | Two contrasting horizontal bands form a small rectangular roof with grass on three sides. |
| 7888 | D01 | -453.9, 289.4 | 76 | 17/25 | Clear | Compact light gray square with a pale approach from the north and a dark north eave. |
| 7889 | D01 | -481.6, 265.8 | 76 | 12/16 | Partial | Short gray span at the north end of a drive. Shadow obscures its east edge. |
| 7891 | D01 | -576.6, 284.1 | 76 | 25/25 | Clear | Reddish square with a darker northern border and light paving to the east. |
| 7892 | D01 | 568.8, 318.9 | 77, 78 | 13/16 | Partial | Light square on grass. A tree obscures part of its southern edge. |
| 7893 | D01 | 609.4, 254.4 | 78 | 23/24 | Clear | East–west two-tone rectangle between an apron on the west and grass to the south. |
| 7895 | D01 | -473.4, 559.5 | 76 | 15/15 | Clear | Narrow greenish-gray rectangle aligned with the drive from the south. Grass and shadow flank it. |
| 7898 | D01 | -375.3, 687.4 | 64, 76 | 17/20 | Clear | Gray square on the south edge of a light hardstand, with a separate dark northern eave. |
| 7899 | D01 | 604.2, 529.5 | 78 | 11/12 | Partial | Small horizontal gray span southeast of a circular blue pool. The lighter east edge blends into pavement. |
| 7900 | D01 | 680.2, 440.1 | 78 | 21/24 | Clear | Tan north–south rectangle bounded by grass on both sides, with dark bands at its ends. |
| 7904 | D01 | -166.5, 898.1 | 65 | 14/18 | Partial | Narrow gray patch between a tree and paving. The west edge is in dense shade. |
| 7907 | D01 | 930.5, -15.5 | 78 | 20/20 | Clear | Two horizontal bands with a darker north edge. A broad pale drive joins the east end. |

## Other city districts

| ID | District | East, north (m) | NAIP tiles | Building nodes | Fit | Aerial observation |
| ---: | --- | ---: | --- | ---: | --- | --- |
| 7790 | D02 | -587.1, 24.1 | 76 | 36/42 | Partial | Gray rectangle immediately west of a red object on a drive. The western edge is partly under trees. |
| 7953 | D02 | -1799.0, 477.9 | 75 | 27/36 | Partial | Muted blue-gray patch surrounded by grass. The ring extends across a narrow, lighter eastern strip. |
| 7969 | D03 | -2905.0, -128.9 | 74 | 39/195 | Clear | Broad slate-blue rectangle with two distinct slopes. The aerial supports the full span even though the height grid resolves only the southwest. |
| 7803 | D06 | -270.3, 895.4 | 65 | 29/30 | Clear | Short east–west gray rectangle set in grass, with light paving connecting from the east. |
| 7852 | D06 | -530.8, 2008.4 | 52 | 25/25 | Clear | Nearly square pale roof at the north end of a drive, with a dark northern border. |
| 7961 | D06 | -512.0, 2010.0 | 52 | 10/15 | Clear | Narrow tan roof with a shadow at its north end. A grass strip separates the house to its east. |
| 7853 | D07 | 292.2, 2455.5 | 53 | 40/40 | Partial | East–west rectangle with an unusually dark southern band. The pale northern section blends into paving. |
| 7974 | D07 | -163.9, 2977.7 | 41 | 216/228 | Clear | Large diagonal roof between water and a curved drive. Its long edges and northeast gable match the ring. |
| 7800 | D08 | 533.7, 733.3 | 65 | 19/24 | Partial | Gray north–south patch. A tree crosses the southwest corner next to the lane. |
| 7845 | D08 | 1575.2, 1041.4 | 67 | 71/75 | Clear | Wide, two-tone roof at the east end of a bright drive, abutting a dark tree line. |
| 7941 | D08 | 1086.6, 1223.1 | 66 | 28/28 | Partial | Horizontal blue roof. The eastern part is beneath tree shadow, leaving its length less certain. |
| 7825 | D09 | 1520.8, -4.8 | 79 | 36/36 | Clear | Nearly square gray span with dark borders to the north and west beside a much lighter roof. |
| 7954 | D09 | 1884.9, 141.8 | 79 | 27/42 | Partial | Pale detached patch surrounded by grass. Tree cover obscures its northwest corner. |
| 7881 | D10 | 5375.7, 1039.9 | 71 | 32/39 | Partial | Small oblique tan span. The dark west edge and a pale strip to the east make the exact width uncertain. |
| 7999 | D10 | 4816.8, 1242.4 | 70 | 26/27 | Partial | Bright diagonal roof in woodland. A contiguous bright section extends northeast beyond the ring. Check the roof width before redrawing. |
| 7810 | D11 | 955.2, -668.0 | 90 | 36/36 | Clear | Distinct white north–south rectangle with shadow along its north edge in open grass. |
| 7929 | D11 | 1215.5, -281.0 | 90 | 15/15 | Clear | Narrow lavender-gray rectangle with a pale approach from the south and a dark north edge. |
| 7840 | D12 | -10.9, -1758.6 | 101 | 29/32 | Clear | Long tan rectangle in an open lot. A dark band separates the roof from a lighter northern patch. |
| 7789 | D13 | -108.2, -570.9 | 89 | 57/60 | Partial | Rose-colored nearly square roof. Trees reach its southwest corner and obscure part of the edge. |
| 7894 | D13 | -326.0, -574.6 | 88, 89 | 292/300 | Partial | Broad roof with a dark central strip. The v16 rectangle excludes the narrower northern wing. See the modeled correction above. |

## Surrounding area

| ID | District | East, north (m) | NAIP tiles | Building nodes | Fit | Aerial observation |
| ---: | --- | ---: | --- | ---: | --- | --- |
| 7818 | B00 | 1063.6, -909.7 | 90 | 237/251 | Clear | Clear two-tone blue-gray roof on pale open ground. Long sides run east–west. |
| 7863 | B00 | -124.2, -3156.0 | 125 | 44/44 | Clear | Diagonal light rectangle just east of a circular blue pool, with shade along its northwest edge. |
| 7882 | B00 | -1156.8, 5494.6 | 4 | 95/97 | Clear | Tall bright rectangle west of a smaller light patch, with a dark north border and trees to the west. |
| 7940 | B00 | -1191.0, -1095.8 | 87, 88, 99, 100 | 199/219 | Partial | Blue oblique roof in woodland. The southern section appears narrower or partly obscured. Check the southeast corner before treating it as a full rectangle. |
| 7979 | B00 | -2436.9, 1999.7 | 50 | 153/182 | Partial | Oblique tan span with a dark stepped margin toward the northeast drive. The straight edge simplifies its plan. |
| 7994 | B00 | 1724.2, -3959.3 | 139 | 159/175 | Clear | Bright diagonal rectangle within a curve in the road. Repeated transverse roof bands distinguish it from the adjacent apron. |
| 8004 | B00 | 138.2, 5844.7 | 5 | 133/146 | Clear | Long pale roof with a dark north end, connected on its west side to a wide light drive. |
