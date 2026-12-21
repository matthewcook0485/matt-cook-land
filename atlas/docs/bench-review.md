# Reading the Canton comparison

[Passage tables and captures](bench-results.md) · [Procedure](bench.md) · [Evidence audit](fidelity-results.md)

The [release](bench/atlas/route/report.json) is identified by content hash `3044ef3abb268bface3beb22f77cfb0b2ae78a021f62d766382bfd774ac171ad` from source `6c155cd614e91d7b05f5743af332acfc6109770e`.

The default profiles used the same internal resolution on both builds during these inputs. At 1140 × 690 the WebGL canvas submitted 489 × 296 pixels. At 390 × 844 it submitted 258 × 560. The operating environment was a four-core CPU quota on Linux with software WebGL 2. It did not include a hardware graphics card or an iPhone.

| Input | Build | Intervals | Seconds | FPS | p95 ms | Maximum ms | Over 100 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| Keyboard | v22 | 1,162 | 77.789 | 14.94 | 130.5 | 396.6 | 117 |
| Keyboard | Atlas | 1,081 | 77.132 | 14.01 | 114.6 | 410.2 | 95 |
| Simulated touch | v22 | 255 | 16.925 | 15.07 | 120.7 | 234.3 | 28 |
| Simulated touch | Atlas | 240 | 16.799 | 14.29 | 104.2 | 146.9 | 18 |

These totals pool adjacent submission intervals inside the four keyboard and five touch passages. Each interval contributes its elapsed time once. The gaps for repositioning, camera changes and setup are excluded. To reproduce, read each `trace.json.gz` and the corresponding `report.json`. For each passage take the last frame before the first input and the first frame after the second input as inclusive endpoints, keep frames with draw calls and append successive timestamp differences. Divide the count by their summed seconds for FPS. Sort those differences and use nearest rank for the percentile.

**The 30 fps goal remains unverified.** Neither build reached it on this profile. Atlas had fewer median draw calls in the first downtown passage, 33 versus 65, while submitting more median triangles, 33,909 versus 14,797. It had fewer intervals over 100 ms and a lower p95 in both profiles. Overall throughput was lower and the worst keyboard stall was longer. Simulated touch slowed most on West Chestnut. These observations describe one run of each build with different art and shading. A Blender export used part of a CPU core during part of the first v22 park passage. The two measured browsers ran separately.

Atlas also used more memory. The desktop browser processes reached a sampled 1,121 MiB combined RSS compared with 868 MiB for v22. Under touch emulation the respective peaks were 1,067 and 820 MiB. RSS includes shared pages and SwiftShader. Local navigation to first observed ready draw took 7.23 seconds for Atlas on desktop and 6.08 seconds with simulated touch. The v22 times were 2.64 and 4.23 seconds.

Both builds crossed the west route with ready tiles at every measured sample. Atlas received the near geometry for the two new westbound cells 5.27 and 5.89 seconds before entry from the local server. A physical phone, public network and sustained driving test are still needed to establish the corresponding frame pacing, network margin and memory budget on device.

## Visual inspection

These notes describe what the shipped scene presents. The [stratified audit](fidelity.md) handles source agreement separately.

* [The Majestic](bench/atlas/stills/marquee.jpg) has a projecting sign, film motifs and a ticket window beside striped shop awnings. The framing crops part of the lettering. [Opera House Plaza](bench/atlas/stills/plaza.jpg) has a legible brick arch, iron gates and bulbs along the central walk.
* [East Elm](bench/atlas/stills/tea.jpg) separates a bookstore, drink shop and bakery with different signs and display items. Several windows have the same dark striped appearance. Some business identities are scenic inventions.
* [Redcrest](bench/atlas/stills/redcrest.jpg) has twin triangular gables. [The inn](bench/atlas/stills/inn.jpg) has a lit entry canopy and a large bare paved forecourt. The [depot](bench/atlas/stills/depot.jpg) shows a deep bracketed eave and green window trim. The [library entrance](bench/atlas/stills/library.jpg) is visible behind a tree that obscures the start of the sign and emerges through the paving.
* [Jones Park in v22](bench/v22/stills/jones.jpg) and [the same angle in Atlas](bench/atlas/stills/jones.jpg) retain the gazebo, pavement compass and surrounding tree line. The new view has a park board, a small book cabinet and fuller planting. [East Side Square](bench/atlas/stills/square.jpg) shows individual cornices, signs and shop displays. Parked cars have simpler, squared shapes.
* The matching [v22](bench/v22/stills/chestnut.jpg) and [Atlas](bench/atlas/stills/chestnut.jpg) views on West Chestnut show similar main volumes, now with shutters, porch brackets, planting and more detailed entrances. The [West Pine](bench/atlas/stills/pine.jpg) porch has a railing and lattice. Neighboring walls still repeat window proportions, and some lawns have little visible detail.
* At the [shoreline overlook](bench/atlas/stills/lookout.jpg), the opposite tree line extends down to the water. The near path has a bench, wetland plants, a split-rail fence and irregular shadows. This angle cannot establish shore continuity through the entire lake district.

The WebKit landscape capture in the table is a follow-up frame. Read the [rotation test](quality.md#level-changes-and-screen-rotation) for the earlier black canvas and subsequent recovery.
