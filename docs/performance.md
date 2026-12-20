# Canton rendering measurements

On 20 December 2026 we tested the [v19 distribution](https://github.com/matthewcook0485/matt-cook-land/tree/ffb56ebd83c91cfd08e27202541fd86907e8b210) and a local v20 release candidate. Each profile started a separate Chromium 156.0.8078.79 process with local responses verified against its own release manifest. WebGL 2 reported ANGLE Vulkan SwiftShader on four shared virtual CPUs. With software rasterization disabled and major performance caveats disallowed, a WebGL 2 context was unavailable. No hardware GPU or physical iPhone result is available. The 30 fps goal remains unproven.

## Actual game input

The first walk holds W or the touch stick north from the same Jones Park camera for about 3.5 seconds after initial assets settle. The second uses the same North Main camera across builds, after a map visit, for about 6.5 seconds. Cold ready measures from navigation to the callback observing a ready scene. Walk timing counts elapsed time between animation callbacks with actual WebGL submissions. These runs measure browser cadence, without a display presentation trace. The movement cap on long frames means the distances traversed vary. A single short run is sensitive to shader compilation and host contention.

| Viewport and route | v19 fps | Candidate fps | Median ms before → after | 95th percentile ms before → after | Mean triangles before → after |
|---|---:|---:|---:|---:|---:|
| Desktop, Jones Park | 3.66 | 4.04 | 230 → 147 | 591 → 987 | 167,504 → 46,141 |
| Desktop, North Main | 3.40 | 11.52 | 229 → 64 | 528 → 308 | 131,927 → 32,394 |
| Touch emulation, Jones Park | 2.97 | 6.82 | 286 → 121 | 647 → 285 | 154,336 → 37,376 |
| Touch emulation, North Main | 4.26 | 14.52 | 212 → 57 | 439 → 162 | 121,719 → 21,924 |

Desktop cold ready was 4.57 → 4.65 seconds at 1140 × 690. Phone-sized emulation was 6.91 → 5.24 seconds at 390 × 844. Both builds used DPR 1 and the same reduced motion buffers, 489 × 296 and 258 × 560 respectively. Desktop Jones Park had a worse long frame and slightly slower cold start. The candidate's 16 desktop park intervals are too few to estimate the tail reliably. Stalls are still visible. The route checks in the game deliberately advance multiple ticks per frame. Keep their forced-cold and resident-tile timing separate from these walking rates.

The worker splits geometry into 14 m and 46 m groups and computes actual bounds and six area thresholds. ThinEngine submits visible ranges of shared buffers. Instances use individual frustum tests and grouped transforms. Opaque, cutout and shell effects are separate. A depth-only sunlight target is reused while moving. The changes reduced submitted triangles but increased draw calls. Reduced detail can omit thin trim during movement. The browser restores full resolution at rest. The hardware path can reduce resolution after repeated slow frames and still needs device testing.

- [Desktop baseline](measurements/v19-desktop.json) and [candidate](measurements/candidate-desktop.json)
- [Touch baseline](measurements/v19-phone.json) and [candidate](measurements/candidate-phone.json)
- [Jones Park v19](playtest/park-v19.png), [candidate](playtest/start.png) and [phone-sized candidate](playtest/phone.png)

## Repeat

Install dependencies as described in the [README](../README.md). Run the two profiles in sequence on an otherwise idle host. Set MCL_DIST to an existing build to test a different revision. MCL_PERF_OUT sets a separate report directory. Keep each generated report, frame log and three camera captures together.

```sh
node tests/gpu-check.mjs
MCL_DIST=dist MCL_PERF_OUT=.cache/profile node tests/performance.mjs
MCL_DIST=dist MCL_PERF_OUT=.cache/profile node tests/performance.mjs --mobile
```
