# Canton through the playable camera

[All camera pairs and route timings](measurements.md) · [Capture positions](../../tests/districts.mjs) · [Return to game notes](../../README.md)

The paired views and frame measurements use [candidate 73f9034](https://github.com/matthewcook0485/matt-cook-land/tree/73f903488d48afc4416bb5a62191f3f5ae73faed). The [Wallace Park clearance correction](art-direction.md#public-routes) removed one lamp and moved a bed 33 cm after measurement. See the [corrected approach](clearance/walk/wallace.jpg) and the [continuous trip](motion.md) on revision 8e856f6.

Both runs load the game through its root page in Chromium. The test restores a saved outdoor viewpoint, waits for the expected tiles to decode and the stationary detail level to return, hides the HUD with H, then saves the pose again to check position and heading. The camera stays fixed while the game clock, streaming and water animation run normally. The report checks camera positions and image digests. The street views below show what changed.

Jones Park keeps the gazebo, paths and shaded benches. Look for the compass in the paving, hanging baskets and planted brick borders. At East Side Square, compare the light on the upper brickwork, shop windows, baskets and parking surface. The parked cars still have visibly angular bodies. Some leaf clusters also show the flat planes used to draw them.

On West Chestnut, the porch connects to the sidewalk and the road catches the low sun. On West Pine, the new trim and path sit in a broad lawn. Sunspur adds a marked crossing from parking to the entrance, sheltered seating, a canopy and an order lane. Orbit Tool adds an entrance, numbered bays and a striped apron. At the marina, reeds mark the bank and denser woods close the far shoreline. The boats remain simple at this distance, and the left sidewalk at the Lake Breeze fork still breaks across the junction.

| v21 | Candidate |
| --- | --- |
| ![Jones Park before](before/walk/jones.jpg) | ![Jones Park after](after/walk/jones.jpg) |
| ![East Side Square before](before/walk/square.jpg) | ![East Side Square after](after/walk/square.jpg) |
| ![West Pine before](before/walk/06-pine.jpg) | ![West Pine after](after/walk/06-pine.jpg) |
| ![West Pine looking down the street before](before/walk/pine-street.jpg) | ![West Pine looking down the street after](after/walk/pine-street.jpg) |
| ![West Chestnut before](before/walk/chestnut.jpg) | ![West Chestnut after](after/walk/chestnut.jpg) |
| ![South First before](before/walk/07-first.jpg) | ![South First after](after/walk/07-first.jpg) |
| ![West Elm before](before/walk/08-elm.jpg) | ![West Elm after](after/walk/08-elm.jpg) |
| ![North Third before](before/walk/09-third.jpg) | ![North Third after](after/walk/09-third.jpg) |
| ![West Spruce before](before/walk/10-spruce.jpg) | ![West Spruce after](after/walk/10-spruce.jpg) |
| ![Restaurant entrance before](before/walk/retail.jpg) | ![Restaurant entrance after](after/walk/retail.jpg) |
| ![Service side before](before/walk/drive-through.jpg) | ![Service side after](after/walk/drive-through.jpg) |
| ![South Fourth before](before/walk/industry.jpg) | ![South Fourth after](after/walk/industry.jpg) |
| ![Wallace Park before](before/walk/wallace.jpg) | ![Wallace Park after](after/walk/wallace.jpg) |
| ![Lakeland Park before](before/walk/lakeland.jpg) | ![Lakeland Park after](after/walk/lakeland.jpg) |
| ![Lake Canton marina before](before/walk/marina.jpg) | ![Lake Canton marina after](after/walk/marina.jpg) |
| ![Across Lake Canton before](before/walk/shoreline.jpg) | ![Across Lake Canton after](after/walk/shoreline.jpg) |
| ![Lake Canton shore before](before/walk/lake-edge.jpg) | ![Lake Canton shore after](after/walk/lake-edge.jpg) |

The baseline shows earlier in-game labels. The redesigned drive-in is fictional. The new residential blocks interpret building outlines and street orientation. All views are game renders and cannot establish present-day occupants or building details. Each residential check verifies the package entries for ten new exteriors and the triangle count of each containing tile received from the worker. Buildings outside a camera's field of view still count toward that decode check. The screenshots show a sample of those exteriors.

## Motion and controls

| Walking on West Pine | Driving on West Pine |
| --- | --- |
| ![Desktop movement](after/walk/moving-walk.jpg) | ![Desktop driving](after/walk/moving-car.jpg) |
| ![Touch movement](after/touch/moving-walk.jpg) | ![Touch driving](after/touch/moving-car.jpg) |

These four captures keep the controls visible and input active. Saving the car's starting position shows a temporary confirmation across the car. The software renderer lowers detail during motion. Look for the simpler windows and softer grass compared with the stationary images. The separate timing test excludes screenshot and menu operations from each input interval.

## Reading the measurements

The candidate averaged at least 30 fps during 7 of 15 keyboard inputs and 11 of 15 emulated touch inputs. Only 1 keyboard input and 4 touch inputs also kept the 95th percentile within 33.3 ms. Both Jones Park approaches fell below 30 fps. The northbound drive crossed a streaming boundary under held input on both profiles. Navigation to ready took longer on the candidate in both runs. Files came from local storage throughout.

- Each motion profile launches a fresh Chromium 156 process on the same shared four-vCPU environment. ANGLE reports Vulkan SwiftShader. Both viewports use device scale factor 1. Desktop is 1140 × 690 with keyboard input. Portrait is 390 × 844 with emulated touch on the game's virtual stick. Neither profile establishes physical phone or hardware GPU performance.
- Playwright answers file requests from the specified build and checks delivered bytes against its release manifest. Cold ready starts at navigation and ends at the first animation callback observing a ready scene. It excludes public network delay. Jones Park uses the first walk after startup and a second approach to the same view after visiting the square.
- Cadence counts elapsed intervals between animation callbacks observing actual WebGL submissions during held input. It includes stalls but cannot measure physical display timing. A 30 fps target allows 33.3 ms per frame. The smaller samples and varying load on this shared machine make individual rates noisy.
- Movement uses a minimum of eight callbacks. The nominal hold is 3.5 seconds for Jones Park and West Chestnut, 6.5 seconds for North Main on foot, 2 seconds at other walks and 4.5 seconds for the northbound drive. The simulation caps long deltas. The endpoint is saved after motion settles, so driving distance includes coasting.
- All 15 timed segments ran on each build and profile. The additional walk, drive and Web Audio checks finished on all five streets with touch and on West Pine and South First with the keyboard. These capture processes stopped at wrap-up before the remaining keyboard checks, final replay results and automatic pixel comparison. Audio samples establish signal presence only.

## Reproduce

Build the [v21 source](https://github.com/matthewcook0485/matt-cook-land/tree/f58abf4d879c3e27a3c39c6ad17818a0cb34b30d) in a separate checkout at `../v21`. Use `../candidate` for the candidate revision linked above. Run `npm ci` and `npm run build` in each clean checkout. Set `CHROMIUM` if your binary is outside `/usr/bin/chromium`. Run the following from the checkout containing these notes and the test scripts with its dependencies installed, one profile at a time. The results stay in `.cache`. The full command runs the supplementary checks through replay. To verify the saved evidence as captured, run `node tests/district-report.mjs --partial-movement` without setting MCL_REPORT.

```sh
set -e
export MCL_REPORT=.cache/districts
for state in before after
do
  export MCL_SHOTS="$MCL_REPORT/$state"
  export MCL_PERF_OUT="$MCL_SHOTS/motion"
  if [ "$state" = before ]
  then
    export MCL_DIST=../v21/dist
    unset MCL_COMPARE
    mode=--views-only
  else
    export MCL_DIST=../candidate/dist
    export MCL_COMPARE="$MCL_REPORT/before"
    mode=
  fi
  node tests/corridors.mjs --districts $mode
  node tests/corridors.mjs --districts $mode --mobile
  node tests/performance.mjs --districts
  node tests/performance.mjs --districts --mobile
  cp "$MCL_PERF_OUT/desktop/report.json" "$MCL_SHOTS/desktop.json"
  cp "$MCL_PERF_OUT/phone/report.json" "$MCL_SHOTS/phone.json"
done
node tests/district-report.mjs
```
