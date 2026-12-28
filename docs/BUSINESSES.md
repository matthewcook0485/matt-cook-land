# Canton business exteriors · v31

## Finding a site

Open the map with M. Search for Hy-Vee, McDonald’s or Burger King. Selecting the business or the street number opens a view from the customer side. The original address records, structure keys, road graph, housing library and override lookup are unchanged. The city remains a mission-free walking environment.

| Site | Stable key | Basis for the exterior |
| --- | --- | --- |
| [Hy-Vee, 825 N Main](https://www.hy-vee.com/stores/1047) | Badef619c-1151-4a79-a5b8-69bc2286d825 | The [Canton construction photograph](https://www.hy-veeconstruction.com/webres/image/portfolio/rolling-remodels/canton/canton1-25.jpg) shows the plaza, recessed bays, Canton panel and offset vestibule. The [local exterior reference](https://www.loc8nearme.com/illinois/canton/hy-vee/408822/) shows a different sign, green hood, yellow curb, plant racks and red tent. The model uses that lettering style. The photo dates are unknown. The seasonal display and pharmacy window position are interpretations. |
| [McDonald’s, 10 E Sycamore](https://www.mcdonalds.com/us/en-us/location/il/canton/10-e-sycamore/4791.html) | B2839d143-b564-4de9-9862-a48f549255b6 | Long north-south footprint, elevated corner, order islands, east service wing and dark resurfaced apron from the aerial and building evidence. The cladding, arch placement, screens and glass divisions are estimates. |
| [Burger King, 210 N First](https://www.bk.com/store-locator/store/11922) | Bfd2e50df-1623-4ab2-87ca-0b3abd998d5c | The aerial shows the long restaurant, south parking, north bypass and east loop. The red and orange canopies, timber screens, round signs and pickup positions are inferred. |

The graphics are original models. Neither restaurant has a confirmed current street photograph in the evidence used. The state imagery is Illinois 911 Block 2 West, 2025 service label, with no confirmed capture day. See [terms](../SOURCES.md). These scenes are unsuitable for navigation or checking whether a shop is open.

## What is counted

The register contains **100 structure keys** across the study area, covering 99 primary business buildings and a separate pump canopy. It uses 48 design categories. These include shared families, signage and individual site layouts, not 100 independent surveyed replicas. At the Fifth Avenue canopy, four pump islands replace the solid-roof obstacle. All other walking collisions retain the normal footprint or existing override. Decorative fixtures do not have individual colliders.

The separate inventory includes all 346 place candidates. They include parks, services, shared units, duplicates and historical labels. Of the 330 municipal records, 19 selected location matches have an operator or local chamber link in the audit. Another 70 have interpreted assignments, including secondary signage. The remaining 241 comprise 7 marked closed by the source, 3 conflicting records, 46 shared or contested sites, 52 further unknown-status records and 133 without a new assignment. Existing sites from the game directory also received work and are counted by structure, separately from this place audit. Outside the city there are two interpreted matches, one conflict and thirteen other candidates. This inventory is not a current business census.

Other treatments include Farm King’s framed sign, the Walgreens corner, Hardee’s pitched eaves, the paired Dunkin’ and Baskin-Robbins frontage, Hannam’s roadside panels, Billy’s Tap, Monical’s gable and the Taco Bell and Goodwill elevations. The material, storefront bay and landscaping choices are artistic estimates where evidence is incomplete. Some bays are shared, parked cars are omitted and pavement edges remain approximate. The operator references support [Subway at 445 E Linn](https://restaurants.subway.com/united-states/il/canton/445-e-linn-st) across the street from its nearest feed match and [Econo Lodge at 2110 N Main](https://www.choicehotels.com/illinois/canton/econo-lodge-hotels/il543).

## Authoring and verification

Run `blender -b --factory-startup --python-exit-code 1 --python tools/shops.py -- ../research` using Blender 4.3.2 and Debian DejaVu Sans Bold. This writes nine embedded single-primitive GLBs under public/art and an editable Canton-businesses.blend outside the repository. Blender components include the sculpted channel letters, dimensional restaurant signs, entrance hood, nursery and drive-through kiosks. The architectural shells, separate elevations, site paving, window systems and tenant treatments are parametric in src/shops.ts. The register in src/register.ts maps each building UUID to display title, treatment, pigment, quarter-turn frontage direction from south toward west, and optional public building pivot for search. The normal world override takes precedence. Distant shells omit all detailed props and dynamic signs. The existing cell and section lifecycle owns each mesh and sign.

Run `npm test`, `npm run build` and `node tools/release-audit.mjs`. For local QA only, generate a clean copy using `node tools/route.mjs` and preview qa-local/dist. Use `/walk.html?views&shops` for the camera set. Use `/walk.html?views&shops&sample&to=6&tier=1` for timing without captures. Use the same harness with the v30 source to compare. Keep QA output out of production.

The six matched static poses used 15 settling frames followed by 40 measured frames per pose. Observed on cloud Chromium with WebGL2, ANGLE AMD Radeon Graphics gfx1035 Mesa 25.2.1, 1363 × 936 viewport, 920 × 632 drawing buffer, medium detail. No failed asset requests were recorded by the timing harness.

| Build | Average fps | p95 ms | Worst ms | Mean draws | Mean active triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| v30 | 16.10 | 103.5 | 268.2 | 26 | 34,812 |
| v31 first timing | 13.69 | 118.7 | 169.5 | 29 | 51,761 |
| v31 optimized | 14.51 | 91.3 | 195.8 | 29 | 42,250 |

The final geometry reduction cuts hidden letter backs, decimates flower and hedge meshes, uses flush faces for fine joinery and reduces pavement subdivision. Average performance remains below v30 in this run. These short measurements exclude loading, movement and screenshots. They are sensitive to cloud load. The 45 low-detail views and six high-detail views are separate captures. Automatic selection used WebGL2 here. WebGPU and physical phones remain unverified.
