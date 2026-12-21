# Canton through the playable camera

[All camera pairs and route timings](measurements.md) · [Capture positions](../../tests/districts.mjs) · [Return to game notes](../../README.md)

Both runs load the game through its root page in Chromium. The test restores a saved outdoor viewpoint, waits for the expected tiles to decode and the stationary detail level to return, hides the HUD with H, then saves the pose again to check position and heading. The camera stays fixed while the game clock, streaming and water animation run normally. Pixel differences establish that output changed. The street views below show what changed.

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
| ![Lake Canton shore before](before/walk/lake-edge.jpg) | ![Lake Canton shore after](after/walk/lake-edge.jpg) |

The baseline shows earlier in-game labels. The redesigned drive-in is fictional. The new residential blocks interpret building outlines and street orientation. All views are game renders and cannot establish present-day occupants or building details. Each residential check verifies the package entries for ten new exteriors and the triangle count of each containing tile received from the worker. Buildings outside a camera's field of view still count toward that decode check. The screenshots show a sample of those exteriors.

## Motion and controls

| Walking on West Pine | Driving on West Pine |
| --- | --- |
| ![Desktop movement](after/walk/moving-walk.jpg) | ![Desktop driving](after/walk/moving-car.jpg) |
| ![Touch movement](after/touch/moving-walk.jpg) | ![Touch driving](after/touch/moving-car.jpg) |

These four captures keep the controls visible and input active. The software renderer lowers detail during motion. The separate timing test excludes screenshot and menu operations from each input interval.

## Reading the measurements

- Each motion profile launches a fresh Chromium 156 process on the same shared four-vCPU environment. ANGLE reports Vulkan SwiftShader. Both viewports use device scale factor 1. Desktop is 1140 × 690 with keyboard input. Portrait is 390 × 844 with emulated touch on the game's virtual stick. Neither profile establishes physical phone or hardware GPU performance.
- Playwright answers file requests from the specified build and checks delivered bytes against its release manifest. Cold ready starts at navigation and ends at the first animation callback observing a ready scene. It excludes public network delay. Jones Park uses the first walk after startup and a second approach to the same view after visiting the square.
- Cadence counts elapsed intervals between animation callbacks observing actual WebGL submissions during held input. It includes stalls but cannot measure physical display timing. A 30 fps target allows 33.3 ms per frame. The smaller samples and varying load on this shared machine make individual rates noisy.
- Movement uses a minimum of eight callbacks. The nominal hold is 3.5 seconds for Jones Park and West Chestnut, 6.5 seconds for North Main on foot, 2 seconds at other walks and 4.5 seconds for the northbound drive. The simulation caps long deltas. The endpoint is saved after motion settles, so driving distance includes coasting.
- The separate in-game replay forces block eviction on the cold crossing and reuses the block on the warm crossing. Its accelerated simulation advances multiple ticks per sample. The replay checks the square walk, storefront, U-turns and library stop. Movement checks also sample the final Web Audio output and test muting. An analyser can verify signal presence but cannot judge audible quality.

## Reproduce

Build the [v21 source](https://github.com/matthewcook0485/matt-cook-land/tree/f58abf4d879c3e27a3c39c6ad17818a0cb34b30d) in a separate checkout at `../v21`. Use the current checkout for the candidate and the test scripts. Run `npm ci` and `npm run build` in each checkout. Set `CHROMIUM` if your binary is outside `/usr/bin/chromium`. Run the following from the candidate checkout, one profile at a time. The results stay in `.cache`.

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
    export MCL_DIST=dist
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
