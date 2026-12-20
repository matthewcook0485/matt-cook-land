# Canton from above

The optional survey view combines [USGS 3DEP Illinois Mid-North Block 2](https://www.fisheries.noaa.gov/inport/item/79888) laser measurements from 2022 with [USDA NAIP photography](NAIP.md) from 2025. The two surveys may capture different structures and vegetation. The [building survey](roof-survey.md) describes the related measurements used by the street scene.

## Reading the view

| Feature | What the view represents |
| --- | --- |
| Elevation | Height above the local terrain on a 1.5 m grid. The stored values have 20 cm steps. Sample spacing and storage precision do not establish survey accuracy. |
| Roof | An upper surface derived from building-class laser returns. A shared edge between building and nonbuilding samples is placed halfway between them. |
| Wall | A vertical connection built at that edge to keep overhead photographs on upward surfaces. The connection and its color are estimates. The renderer uses available exterior studies and specific downtown colors, then a local palette elsewhere. Window patterns, trim and directional shadows provide visual cues. |
| Tree | A continuous, filtered surface over vegetation returns. Light, color and small-scale leaf texture are modeled. Nearby trees can merge and the undersides of crowns are unresolved. |
| Gaps | With missing survey coverage the scene keeps the terrain and overhead photograph. Small holes can be interpolated. At long distances the renderer shows the aerial image alone. |

## Rendering and verification

Each survey page covers 900 m on each side. Its first 601 × 601 bytes encode heights. A following one-bit grid identifies building returns, starting at the high bit of each byte. Older pages can omit this grid and render continuous relief. Aerial and authored-building views work independently of the optional survey download.

Each 150 m patch retains the 1.5 m sample spacing along its perimeter. At longer distances the interior spacing increases to 3, 6 and 7.5 m. The renderer connects the coarse interior to the full-resolution edges and reuses cached meshes across small camera movements. A reduced shader omits the additional close-range contrast sample and fine leaf texture.

Run `node test-surface.mjs` to check source coverage and shared heights. Run `node test-flight-mesh.mjs dist` to compare the classification masks across all adjacent pages and test geometry from six local pages and synthetic edge cases at all four levels of detail. Add `--all` after `dist` to evaluate the mesh on every survey page. The tests check finite coordinates, valid indices, vertical wall faces and consistent boundaries between patches. They do not measure real-world wall accuracy or frame rate on a particular device.
