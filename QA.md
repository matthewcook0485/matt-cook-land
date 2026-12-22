# Release held • Canton survey

**Current review** — See [REVIEW.md](REVIEW.md) for the subsequent traversal, camera, property and performance results. This file records the first staging pass.

The development build is playable. It has no defensible 80/100 resemblance result. No real residents participated. No preview or production deployment was attempted. No physical iPhone or hardware GPU was available.

## Pilot and scaling

The Jones Park pilot includes the North Main Street bends, downtown intersections and adjacent ordinary blocks. Before scaling, 485 outlines were checked, with 354 in the ordinary stratum, 99 downtown, 24 named and eight industrial. The browser pass exercised the square and a transition from walking to driving. The pilot screenshot showed a seam on the curve. Joined strips and corner fills were added. No separate blind residential walkthrough was completed before scaling. The street comparison passed within 10 m for 96.0% of 632 samples. The subsequent height pass yielded 443 proxies.

The full municipal polygon measures about 23.06 km² in the local projection. Of 7,156 outlines including context, 6,788 centroids are inside the boundary. 6,391 of these have an elevated-return estimate. The 654 populated tile files also contain 10,818 inferred canopy maxima in the wider area. Map marks include 73 features, with duplicate names possible. The Cuba fixture has 792 outlines in 59 tiles and no measured heights.

## Fidelity rubric

| Dimension | Weight | Independent evidence and gaps |
|---|---:|---|
| Geography and terrain | 25 | 6,342 points at 30 m intervals along held-out Census S1100, S1200 and S1400 roads within the boundary. Median 0.39 m and p90 3.32 m to nearest eligible street, 92.24% within 10 m. TIGER ancestry of some OSM ways reduces independence. No street-name or route equivalence implied. Five Census water features cover 132.7 ha compared with 146.3 ha of mapped water, intersection over union 0.682. Terrain grades lack independent survey checks. |
| Massing | 20 | 6,716 height proxies across the buffered area. Zero invalid shells or street centerline crossings after an inferred Will Scarlet Court adjustment. No independent roof survey. |
| Façade and frontage | 30 | No independently matched address-level façade test set. Windows, porches, doors, side walls and setbacks to pavement are largely procedural. No credit established. |
| Streetscape | 15 | Partial trees and parking. Widths, sidewalk presence, poles and curbs are inferred. Lot grading, continuous junctions, traffic controls and street furniture are incomplete. |
| Landmarks | 10 | Jones Park received a dedicated model. The theater has a custom canopy and sign. Other named destinations are mainly proxies. No blind recognition panel. |

No overall score is computed. Even perfect results on all dimensions except unverified façades would establish only 70 points. Road agreement and height availability are not visual scores. The reference sample needed for acceptance should be frozen before the next art pass, include ordinary houses, intersections, commercial strips, factories, parks and named landmarks, and use independent, permitted, dated street-level views. For each stratum compare matched viewpoints with separate raters and record missing views. Do not validate model choices against the photos used to make them.

Registration strata, in precedence order, are 56 named (55 with heights), 58 industrial (58), 99 other outlines within 260 m of the origin (89), and 6,943 remaining (6,514). The last group includes miscellaneous structures. Industrial assignments include area-based guesses. These are development diagnostics, not random samples.

## Browser tests

The six Node tests pass. The production Vite bundle was served from dist through local HTTP. Desktop Chromium via @sparticuz/chromium 158.0.1 and Playwright, SwiftShader software WebGL2. First render marks measure navigation through submission of the first nearby scene, not completion of streaming. Pacing is a short sample of 23 requestAnimationFrame intervals after initial loading.

| Viewport | First render | 12 frames from navigation | Median interval | p95 interval |
|---|---:|---:|---:|---:|
| Desktop 900 × 540 | 666 ms | 1.00 s | 100 ms | 183 ms |
| Portrait touch 390 × 844 | 897 ms | 2.61 s | 67 ms | 117 ms |

Frame pacing is poor on this software renderer. The before-scaling pilot median was 300 ms. The two builds differ in scope, so this is not a controlled benchmark. No claim about mobile GPU performance.

Desktop input walked and drove near North Main. Opening Map switched to Cuba on foot and returned to the saved Canton driving pose with distinct storage keys. The map then loaded six locations with a short forward drive at each, including Graham Hospital, Walmart, Wallace Park, Canton Lake, Majestic Theatre and the high school. These are arrival checks, not continuous district route validation. The portrait test tapped Explore, logged Jones Park, switched to driving, opened and closed the map. The pad and extended play need more coverage. See qa/ for captures and raw timing samples.

## Art and play limitations

The low-poly art has legible shapes and an identifiable central pavilion. Repeated storefronts, blank areas, sparse foliage, floating or buried details on slopes and simplified signs are visible. Long roads can intersect the terrain. Water uses terrain coloring rather than a level reflective surface. Some labels and shop types can be stale. Buildings use footprint collision only. A vehicle can run through poles or trees and clipping can occur at tile edges. The spring-free follow camera tests nearby outlines, not all props. Movement is limited to within 115 m of the mapped network, so remote land is not fully traversable. Streaming is bounded by tile count, but reloads may stutter. No independent visual acceptance, street-by-street coverage, low-end performance acceptance or full release certification.
