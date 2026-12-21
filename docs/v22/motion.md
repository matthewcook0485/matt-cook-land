# From the park to West Elm

[District stills](browser.md) · [Timing without screenshots](measurements.md) · [v21 telemetry](trip-before/trip.json) · [v22 telemetry](trip-after/trip.json) · [Input script](../../tests/continuous.mjs)

Start in the southwest portion of Jones Park. Run south with Shift and W to the shops, release W for a right-hand turn with the mouse, then head west. Switch to the chase camera with F on West Elm Street while keeping W down. Drive through two tile boundaries and continue beyond the residential block. The trip uses the same starting view in each release. No map jump, reload, route replay, forced quality setting or second restore occurs en route.

| Player input and stage | v21 | v22 |
| --- | --- | --- |
| Running out of Jones Park | ![Park before](trip-before/park.jpg) | ![Park after](trip-after/park.jpg) |
| West past the commercial block | ![Commercial block before](trip-before/square.jpg) | ![Commercial block after](trip-after/square.jpg) |
| Driving through the first tile crossing | ![Elm before](trip-before/elm.jpg) | ![Elm after](trip-after/elm.jpg) |
| West Elm homes after the second crossing | ![Residential before](trip-before/neighborhood.jpg) | ![Residential after](trip-after/neighborhood.jpg) |

This is headless Chromium 156 using ANGLE SwiftShader on Linux with an 1140 × 690 window and a device pixel ratio of 1. The moving game surface was **489 × 296**, compared with 1653 × 1000 at rest. In motion, shadows and planting remain visible but the window and paving details are softer, and lines in the distance can break up. The game renders the HUD separately. The capture keeps the on-screen controls visible. The time to acquire a screenshot varies, so these are the same route and input thresholds, with small differences in location between frames. Use the stationary comparison for strict camera matches.

The test reads the position uniform sent to the GPU and the public canvas state. It records a tile request when the renderer dispatches it to the worker and records receipt of decoded geometry separately. The new browser context uses an empty cache, with requests fulfilled from the verified local build. This tests streaming while in motion. It cannot establish public network latency. Several checks were running during these captures. Use the separate, sequential timing passes to assess the frame budget.

## Tile log

On v22 the worker received its first request for tile `-2_0` 152,461 ms after navigation. It delivered the decoded geometry 248 ms later with the car at x = −165.91 m. The player crossed into that tile at x = −360.22 m with the scene ready and continued to x = −426.29 m. The HUD remained in driving mode. No script or console errors were recorded.

The preliminary start timestamp can still show the initial Jones Park spawn at x = −0.65 m while the renderer processes the saved view at x = −11.5 m. The first moving capture and all four positions follow the restored view. The reproduction script now waits for both coordinates to agree before starting input.

## Reproduce

From a checkout with dependencies installed, point the inputs to two clean distributions. Run the checks separately.

```sh
MCL_DIST=../v21/dist MCL_SHOTS=.cache/trip-before node tests/continuous.mjs
MCL_DIST=dist MCL_SHOTS=.cache/trip-after node tests/continuous.mjs
```
