# Canton Atlas · release review

[Build lock](release-lock.json) · [Paired captures, traces and timings](bench-results.md) · [Performance and art notes](bench-review.md) · [Evidence audit](fidelity-results.md)

Atlas is a playable first release of the two-level explorer. It falls short of the requested photographic finish and the 75-point reconstruction target. The files linked here are browser captures of the full distribution. The three supplied illustrations were reviewed privately for composition, scale and material quality. They provide no information about real addresses or businesses.

## Eye-height comparisons

These pairs use High, daytime, the optional habitat and a 1600 × 900 viewport. The WebGL buffer changed from 1664 × 936 at rest to 1247 × 701 in motion. The harness placed the player at each viewpoint and held the normal forward key for the second image. See [positions, settings and frame hashes](bench/atlas/field/report.json). These are different settings from the timed route. The moving images are individual frames.

| Location | Actual still | During movement | What to look for |
|---|---|---|---|
| Jones Park | [Park walk](bench/atlas/field/park.jpg) | [Walking](bench/atlas/field/park-moving.jpg) | Follow view, gazebo on the left, shaded sidewalk, flowers, benches, square beyond. The red and white park structure, railings and noticeboard occupy more of this view than in the illustration. Planter geometry is conspicuously angular. The glazing and leaf shadows lack the reference's depth. |
| West Chestnut | [Street](bench/atlas/field/road.jpg) | [Driving](bench/atlas/field/road-moving.jpg) | The closest framing match. Compare the sedan, wires, porch posts, flared crossings and canopy shadows. The pavement has a dashed marking here. The car body, regular lawns, crowns and repeated window sizes still look synthetic. |
| Canton Lake | [Overlook](bench/atlas/field/lake.jpg) · [Marina](bench/atlas/field/marina.jpg) | [Walking the shore](bench/atlas/field/lake-moving.jpg) · [Approaching docks](bench/atlas/field/marina-moving.jpg) | The path, bench, reeds and reflections share one view, with docks and lamps at a separate stop. Water lies on the left at this viewpoint. The illustration's road, path and dock composition is not established here. The opposite shore, bank rocks and near branch forks have a simplified silhouette. |

![West Chestnut from behind the vehicle](bench/atlas/field/road.jpg)

## Away from those views

The [Northeast grid](bench/atlas/stills/d08.jpg) shows posts, trim and foundation planting at the porch. Compare the simpler elevations in [Square and Depot](bench/atlas/stills/d01.jpg), the [southeast grid](bench/atlas/stills/d11.jpg) and [Graham and south grid](bench/atlas/stills/d13.jpg). Similar walls, spacing and yards recur across those streets. [West Elm in motion](bench/atlas/motion/neighborhood.jpg) shows the tradeoff between texture detail and the lower moving resolution.

The [Lake Breeze fork](bench/atlas/stills/breeze.jpg) still has a grass gap between left sidewalk ends. The roadway continues through it. Some canopy planes and sharp branch joints remain visible in the [lake district](bench/atlas/stills/d10.jpg). [East Side Square](bench/atlas/stills/square.jpg) has distinctive shop signs and simplified parked vehicles. Compare [the dusk view](bench/atlas/stills/square-dusk.jpg) for loss of contrast around the vehicles. The next art pass should prioritize ordinary side elevations, street-edge joins and crown structure alongside hero details.

## Evidence and playability

The sample covers 285 outlines in 14 regions. The rubric assigns 20% each to scene coverage, placement, massing, coded front openings and environment. The result is 66.8 points, with a sampling interval of 64.3–69.2. Source age and missing detail add uncertainty outside that interval. In particular, only 46 sampled outlines passed the openings check. Inferred porches or invented shops do not earn credit for documented likeness.

The test machine used software rendering. At the same moving buffer as v22 the new renderer reduced the 95th percentile frame time but had lower overall throughput, longer initial loads and higher browser memory use. Nine timed passages had ready tiles throughout. A physical phone, mobile Safari and hardware GPU measurements remain outstanding. The [graphics settings](exploration.md) let a player reduce the workload.

## Level changes and screen rotation

The [Chromium smoke test](../tests/smoke.mjs) completed on desktop and at 390 × 844 with simulated touch. Each switched from Canton to the separate eight-cell Port Aurora pack and back. At each checkpoint the current cell was active and Babylon reported one scene. The test switched cameras, opened a Jones Park note, enabled audio, set dusk, checked the second level's initial audio and daylight, and entered the vehicle and cockpit on return. These observations cover one round trip per run. They do not establish long-session memory stability.

Linux WebKit 26.5 with simulated touch showed a [black scene with live controls](rotation/first-rotation.jpg) in the first screenshot taken after rotating to landscape at West Pine. The [initial control test](rotation/first-report.json) passed. A screenshot-wide variance check alone missed the blank canvas because the controls remained visible.

In the [repeat test](bench/atlas/webkit/report.json) the [first rotated frame](bench/atlas/webkit/switch.jpg) again had a black scene after a 500 ms wait. The [next capture](bench/atlas/webkit/landscape.jpg) showed the street after six more rendered frames, and the [later view](bench/atlas/webkit/settled.jpg) remained visible. The player returned to walking without reloading. The [probe log](rotation/probe.txt) records the two frame counters. This transient is unresolved. The test cannot distinguish behavior of the software compositor from what a physical device displays.

To reproduce those extra observations, run the following in the atlas directory with the [WebKit prerequisites](bench.md). The additional waits and captures are confined to the test process.

```sh
mkdir -p .cache
patch -o .cache/webkit-probe.mjs tests/bench-webkit.mjs < docs/rotation/capture.diff
node .cache/webkit-probe.mjs dist .cache/rotation
```
