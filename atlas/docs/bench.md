# Testing Canton through the game

[Comparison and screenshots](bench-results.md) · [Fidelity audit](fidelity.md) · [Browser harness](../tests/bench.mjs) · [Report generator](../tests/bench-report.mjs)

## Reproduction

Run from `atlas` on Linux with Node 24, Chromium, Playwright Core and two clean, isolated builds. The old build must be checked out at `45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4` with its locked dependencies and Blender 4.3.2. Use its own `npm run build` before collecting measurements. Keep the two distributions unchanged throughout. The paired browser harness serves one build on a temporary loopback port with verified SHA-256 hashes. The field and compatibility tests use intercepted requests for the same local files. The tests use the production entry point with a readout enabled. They use in-game controls for quality changes and preserve the shipped assets, clocks and simulation steps.

```sh
# V22_DIST is the absolute path to the clean v22 dist folder.
export CHROMIUM=/usr/bin/chromium
for profile in route touch motion stills
do
  node tests/bench.mjs v22 "$profile" "$V22_DIST"
  node tests/bench.mjs atlas "$profile" dist
done
node tests/bench-scenes.mjs dist .cache/bench/atlas/field --high
# See the separate Linux WebKit prerequisites below.
node tests/bench-webkit.mjs dist
node tests/bench-report.mjs .cache/bench dist docs
```

Keep measurement processes sequential. The `route` and `touch` profiles each use a fresh Chromium process and context, ANGLE SwiftShader, a 1× pixel ratio and the default adaptive profile. If the game starts in follow view, the harness selects first person through the camera button before the paired route. Input runs at the resolution the game chooses. A high frame rate at a lower resolution can trade away legibility. Review both the submitted buffer dimensions and the images. Pilot captures stay outside the comparison.

## What is measured

* **Cold start** runs from page navigation to the first animation callback observing a ready WebGL draw. Local disk serves assets without a public network round trip. A loaded nearby cell can still be receiving finer material or prop detail.
* **On foot and driving** start with one saved-view restore at −11.5 m east, −13.5 m north, facing south. Hold Shift and W through Jones Park, release W near −72.7 m north and drag 314 pixels left to look west. Press W, release Shift and tap F near −63 m east. Keep W down through the commercial block to the homes west of the second boundary. The second trip in the same page keeps the existing cache. A warm repeat may still request evicted tiers.
* **Streaming** requires ready scenery at each crossing and at least one newly requested car crossing with geometry available before entry. In v22 the observer reads the submitted player position uniform and records decoded worker replies. Atlas exposes per-tier request and upload events and the fully resident current tile. The availability timestamps mark different pipeline stages. A crossing that reports ready does not rule out every visible seam or pop-in.
* **Intervals** run from the animation callback immediately before trusted movement begins to the first callback after release. Both callback cadence and submission cadence are recorded. The latter retains callbacks with WebGL draw calls and measures elapsed time between them, including stalls. Totals include offscreen passes and instanced triangles. FPS is the reciprocal of the mean interval. Percentiles use nearest rank. Reported metres measure endpoint displacement. Neither a browser callback nor a submission timestamp proves physical display presentation.
* **Touch** uses a 390 × 844 mobile viewport and a real Chromium touch event sequence from the middle of the virtual stick to 39 CSS pixels above it. Each input lasts at least 3.2 seconds and ten callbacks. The repeat at Jones Park follows a visit to East Side Square. The final screenshot is taken after the inputs end.
* **Memory** samples Chromium process IDs via DevTools and resident size via Linux `/proc` approximately every 300 ms. Short spikes can be missed. Totals double-count some shared pages and include browser costs. The GPU process runs software rasterization here. Main-page JavaScript heap samples use Chromium's precise memory flag. These measurements cannot isolate device VRAM, worker heaps or peak memory on a real phone.
* **Image evidence** comes from separate input runs. Screenshots can cause stalls, so capture times stay out of the frame tables. The motion pass repeats the first trip with the HUD. A separate 50 m eastbound walk along the library sidewalk uses ordinary W input. The 30 paired daytime stills match first-person position and heading. Only those paired stills toggle the HUD off with H. The old build uses saved views through the menu. Atlas uses the game's same go-to operation for stills and verifies the actual player pose after capture. The independent panel covers every stratum using a frozen road-facing camera. Read each frame alongside its source evidence.
* **Raw data** accompanies each timing report in a sibling `trace.json.gz`. The trace includes every sampled frame, trusted input boundary, tile event and process-memory sample. Pixel luminance variation can detect a blank surface. It cannot grade art, correctness or source fidelity.

## Four field views

[In-game captures](../tests/bench-scenes.mjs) use a 1600 × 900 desktop viewport. They are independent of the timing profiles. The test selects High, enables the fictional habitat in Graphics and keeps normal controls visible. It visits the pedestrian path on the west of Jones Park, West Chestnut Street looking west, the shoreline overlook and the marina path on Canton Lake. The overlook looks along the tree-lined path with water to the left. The marina puts the docks to the right. The game resolves any collision clearance and snaps a car to the nearest drivable road. Each motion screenshot is taken while holding W, with positive speed and measurable displacement. Reported draw buffer dimensions reveal scene resolution at rest and in motion. No reference illustrations are packaged.

## Additional WebKit check

Run `node tests/bench-webkit.mjs dist` with the Playwright 1.62.1 WebKit build and its Linux libraries installed. The test opens the same release via hash-checked local responses. It verifies WebGL 2, taps the camera, tests audible output at the Web Audio master, opens Graphics, changes to Economy, visits West Pine through the map and toggles driving. It checks portrait and landscape touch controls separately. This is a compatibility run on Linux. Only physical-device checks can address actual iOS GPU, safe-area, thermal, memory and frame-pacing behavior.
