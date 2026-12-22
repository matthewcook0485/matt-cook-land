# Review candidate • release withheld

This report supersedes the initial QA.md findings about the 115 m traversal restriction, landmarks and browser performance. The original registration audit still applies. All changed geometry is runtime-authored or a registered substitute on an existing footprint. No boundary, outline, height, tree or road tile was replaced.

## Repeated input benchmark

The comparison uses a cold Chromium session on SwiftShader at 900 × 540 CSS pixels. After 30 scene submissions the browser holds W for 48 rendered frames, drags the camera, recenters with C, switches to driving via the button and holds W for another 48. The renderer caps the internal framebuffer at 275,000 pixels versus 486,000 at baseline. Reducing render resolution contributes to the speedup and softens edges. This is an end-to-end comparison with the same route and input sequence, not attribution of all gains to one technique. Frame-based sampling means distance and elapsed time vary slightly. See qa/before.txt and qa/final.txt.

| Mode | Median frame ms | p95 frame ms | Median calls | Median submitted triangles | Median callback ms |
|---|---:|---:|---:|---:|---:|
| Before walk | 108.5 | 250 | 82 | 127090 | 7.7 |
| Revised walk | 67 | 117 | 69 | 76079 | 1.9 |
| Before drive | 83 | 233 | 75 | 88356 | 10.95 |
| Revised drive | 50 | 100 | 67 | 37736 | 1.5 |

First submitted scene took 955 ms versus 988 ms previously. This is not full streaming completion. The initial frame callbacks were much shorter than frame intervals. CPU and software raster work were both reduced. Specific changes include collision bins, cheaper road joins, terrain cropped beyond fog, smaller instance visibility range, front-face rendering for detail batches, fewer waste triangles, combined static property meshes and a one-tile scene construction budget per frame. Nearby objects have inexpensive projected shadow patches with common directional and hemisphere lights. Distant geometry is fogged. There is no dynamic sun shadow pass or claim of smooth hardware performance. Individual tile construction can still cause stalls. The large Vite bundle warning remains.

## Coverage and fidelity

The level boundary now replaces the 115 m road-distance gate. An approximately 90 m grid produced 2,838 in-city samples, of which 597 were on non-water ground farther than 115 m from the mapped network. All in-city samples were admitted by the extent. This verifies the extent logic, not that every square meter can be reached from the spawn without crossing water or barriers. Buildings, loaded tree trunks, some poles and water are collidable. Empty terrain can stream even when no feature tiles are present. The west test starts about 683 m from the nearest mapped path. Seven normal map destinations test East Walnut twice, an industrial parcel, open ground, the Majestic, City Hall and the depot. See qa/routes.txt and qa/route-0.jpg through qa/route-6.jpg.

The override test changes only the Majestic record among 24 building records in its tile, retains all 23 neighboring records and rejects a mismatched outline. The browser then exercises wall collision and a camera sweep. These tests do not establish fidelity by themselves. The independent [National Register entry 93000842](https://npgallery.nps.gov/AssetDetail/NRIS/93000842) places the depot along Fourth Avenue between East Elm and East Chestnut. Its model anchor is 18.5 m from the mapped street centerline and lies between the two cross streets. This checks one location. The nomination PDF links returned non-digitized placeholders, so dimensions and architectural accuracy remain ungraded. The city reference views used for drawing were excluded from independent scoring.

The 25-point geography category still has imperfect water and terrain evidence. The 20-point massing category lacks independently surveyed height samples. For the 30-point façade and 15-point streetscape categories there is no balanced blind set spanning residential, commercial, industrial, park and civic routes. The 10-point landmark category has improved models but no blind identification results. No panel or physical phone test took place. The total is unscored. Publish only after an independent reference set supports the requested 80 points, unverified art and route gaps are addressed and the build is checked on a hardware GPU including portrait input. The next concrete dependencies are dated, reusable, geolocated street-level evidence for ordinary addresses across those strata and access to representative physical hardware.

## Final verification

All ten unit and data checks passed. The seven-position browser run moved 7.52 m on East Walnut, 5.47 m at the eastern works and 4.45 m in the off-road test. At the theater the player stopped at x = −41.20 m. An orbit that previously exposed the inside of the avatar now moves around the obstruction. See qa/occlusion.jpg. The depot window alignment was then adjusted, re-exported and checked again with the same Fourth Avenue viewpoint. The final repeat of the 48-frame input test recorded a 779 ms first submission, walk median/p95 50/133 ms and drive 50/117 ms. Both runs are retained to show timing variability. Further tests require actual hardware before making frame-rate claims.

The portrait touch run at 390 × 844 moved the character 2.52 m with the thumb pad, orbited, recentered and changed modes. The map and visit log also responded. The switch test returned from Cuba on foot to the previous Canton vehicle pose. Review logs and screenshots are in qa. The final depot-only re-export postdates those switching and touch tests. The GLBs are local assets and the static build works without a third-party tile server. The original avatar SHA-256 is in README.md. No authenticated preview, public update or main push was made.
