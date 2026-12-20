# Jones Park rendering checks

These figures cover the clock, entrance sign, memorial, flagpole and flower beds. Each location uses 36 equally spaced headings in Performance mode with the site's camera, ground elevations, Babylon frustum tests and mesh detail selection. This counts submitted geometry in isolation. It does not measure frame time or GPU fill rate.

| Position | Original mean triangles | New mean triangles | Reduction | Original mean batches | New mean batches |
|---|---:|---:|---:|---:|---:|
| spawn | 6889 | 1801 | 73.9% | 5.4 | 6.3 |
| sign | 6392 | 797 | 87.5% | 5.7 | 5.4 |
| tower | 8810 | 4546 | 48.4% | 5.9 | 6.8 |
| gazebo | 4995 | 1530 | 69.4% | 4.9 | 6.1 |
| stage | 4643 | 1141 | 75.4% | 4.9 | 5.9 |
| north | 3419 | 592 | 82.7% | 4.4 | 4.7 |
| east | 6042 | 616 | 89.8% | 5.2 | 4.9 |
| approach | 3174 | 289 | 90.9% | 4.3 | 3.4 |

The six planting groups produced fewer batches than the eight-group trial. Four groups retained more hidden triangles. The immediate view still includes every near plant. The individual clock, flagstaff, sign and memorial now have their own bounds, while the paired and four-sided signs share their texture within one draw per material.

Tests also covered Economy and High. At full detail, the landmark geometry matched to a millimeter, all plant location, UV and color tuples matched, and the canopy signatures remained unchanged. I also tested flag deformation and the two prior collision boundaries.
