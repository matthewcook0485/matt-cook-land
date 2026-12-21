# Canton reconstruction audit

**66.8 / 100** on the [declared evidence rubric](fidelity.md). The approximate sampling interval is 64.3–69.2 points. Weighting each of the 14 areas equally instead gives 63.6. The target of 75 remains unproven. This estimate measures agreement with available sources. It excludes uncertainty about source accuracy and age, artistry and recognition by local residents.

| Measure | Observed checks | Weighted points out of 100 |
|---|---|---:|
| Scene coverage | 6801/6801 ID references, 1365/1365 road matches, 14470/14470 ground probes | 100.0 |
| Placement | 233/285 outlines sampled | 82.4 ± 5.7 |
| Massing | 203/285 outlines sampled | 72.0 ± 6.5 |
| Coded front openings | 46/285 outlines sampled | 21.2 ± 5.7 |
| Environment | 795/1365 links with supporting aerial width and paving across section | 58.2 |

Sample fractions above are unweighted. The last column corrects for different sampling rates. Each row contributes one fifth of the score. A single number cannot resolve the missing evidence.

## Geography

The main part has 14414/14414 grade probes. The 5,666 m² detached Lake Breeze part has 56/56 and 4/4 paved road sections. Together they cover 23.0605 km² of Census land and water after holes. 1363/1365 municipal sections have visible pavement at all three positions. 795 have a fitted width. Unfitted links get no environment credit.

The buffer has 1114/1114 outline references. Across both areas, 1598/1598 link IDs match centerlines and graph endpoints. 1596 have all three paving hits. See [every road and block](fidelity-blocks.csv).

## District sample

| Region | Outlines | Sampled | Placement | Massing | Coded front openings |
|---|---:|---:|---:|---:|---:|
| Downtown | 52 | 24 | 22 | 12 | 1 |
| Square & Depot (outer) | 1465 | 24 | 18 | 13 | 8 |
| Wallace & west grid | 640 | 24 | 22 | 19 | 7 |
| Locust works | 119 | 24 | 19 | 17 | 0 |
| Ingersoll field | 3 | 3 | 0 | 0 | 0 |
| Lakeland | 1 | 1 | 1 | 1 | 0 |
| Big Creek | 743 | 24 | 19 | 17 | 10 |
| North Main | 325 | 24 | 20 | 18 | 6 |
| Northeast grid | 1135 | 24 | 18 | 15 | 1 |
| East Chestnut | 670 | 24 | 22 | 21 | 8 |
| Canton Lake district | 17 | 17 | 11 | 10 | 0 |
| Southeast grid | 745 | 24 | 21 | 20 | 2 |
| South Fifth | 141 | 24 | 18 | 18 | 2 |
| Graham & south grid | 745 | 24 | 22 | 22 | 1 |

[Individual checks](fidelity-checks.csv) use 10,494 lattice positions, including 7,371 positive building returns. 52 sampled rings lack the minimum laser support for placement. A later roof or data gap can produce the same outcome as a misplaced model.

173/173 coded openings in the sample align with a glass panel. The test cannot certify the identity or use of a door, its trim, or a full elevation. Across municipal outlines the source register has 1601 photo-informed entries, 1 historical drawing, 52 location-only and 5147 inferred. No complete properties, grounds, entrances or interiors are certified by these checks.

## Eight civic checks

The threshold here concerns massing. The historic and commercial evidence is more specific than the regular opening test, so these details need their own visual review. No additional points are awarded.

| Site | ID | Positive returns | Median absolute height error (m) | Massing |
|---|---|---:|---:|---|
| Redcrest | 1946 | 30/40 | 2.26 | review |
| Canton High School | 1614 | 39/40 | 0.13 | within thresholds |
| Randolph Building & East Side Square | 3537 | 32/40 | 1.84 | review |
| Majestic Theatre & Orendorff Emporium | 1979 | 27/40 | 1.64 | review |
| Historic Depot | 1002 | 34/40 | 0.54 | within thresholds |
| Canton Harvester Inn | 4109 | 24/40 | 2.0 | review |
| Cup of Canton & Official Time Out | 2678 | 36/40 | 0.73 | review |
| Parlin-Ingersoll Library | 3227 | 38/40 | 2.81 | review |

The current library at 205 W Chestnut is a priority for review. Its registered design height is 6.9 m. The 38 positive returns have a median of 4.0 m over local grade. The exterior design is inferred. See [the evidence limits](../../cities/canton/library-seam.md).

The height test also requires at least three quarters of supported points within 2.5 m. Multiple roof levels, overhangs and large equipment can affect the median and the tail differently. See [the separate 2025 aerial review](fidelity-aerial.md) for conflicting and obscured outlines.

This is an offline mesh audit of the full additive geometry, including the textured landmark, without instanced trees, player, vehicles or moving objects. It does not test draw visibility, browser speed or control behavior. Reproduce from the matching build using the [audit instructions](fidelity.md).
