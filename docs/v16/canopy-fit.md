> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/canopy-fit.md).

# Street trees in Canton

Some of the old tree positions put tall trees in the middle of cultivated fields. Others missed wooded slopes or stretched far across an open yard. The updated street scene estimates the location of the crown, its spread, and whether the terrain beneath it should have a tree at all.

The input layers are the [2025 USDA NAIP RGB photography](NAIP.md) at 75 cm per pixel and the [2022 USGS 3DEP surface](flight-surface.md) at 1.5 m intervals. The [source register](SOURCES.md) also identifies street, water, path, rail and building layers used for clearance. The [machine-readable canopy layer](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/canopy-fit.bin) is supplied under the same [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) terms for derived data, with credit to [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and © Microsoft.

## What changed

The updated street scene includes 132,322 regular crown positions. Of these, 108,498 have height evidence. This tally excludes decorative planting and the dedicated Jones Park trees.

- Existing laser-supported positions retain all 104,625 height samples. The game still bounds them to 4.3–29 m.
- An initial candidate drops out of the street view, collision grid, autumn leaf placement and shadow mask when it has no original height estimate, its surrounding 4.5 m disc has no high vegetation return, and the air photo shows a smooth, mostly unshadowed area. This screen removed 38,906 candidates, including 807 within one mile of Jones Park. A check of 24 omitted samples, split across the inner mile and wider area, showed mostly open fields and lawn. Low planting, water or narrow strips along the edge of a field can also pass this screen.
- The 3,873 additional crowns, including 73 within the inner mile, require a distinct, smooth vegetation peak at least 7 m tall, high adjacent samples, and green, textured pixels with nearby shade in the later photography. Filters keep them away from the original sites, road lines, tracks, paths, buildings, water and the central 145 m. The dedicated Jones Park model is unchanged. New coordinates approximate the stem beneath the peak. They cannot show the exact root position.
- Each supported site uses a fan of three rays out to 12 m along each compass axis, with a threshold of one third of its height or 2.6 m, whichever is larger. The fitter bridges single gaps and limits overlap between adjacent crowns. Width and offset along the two axes guide the branch tips, the leaf panels and the projected shadow. Nearby high-detail trees have inclined leaf clusters visible from beneath.
- Of the retained sites, 23,824 lack sufficient height evidence. Their height and spread remain estimates. Relative brightness and warmth come from the aerial, with a neutral fallback. All trunks, branches, leaves, species and October colors are interpretations. Nearby crowns can merge and features may have changed between 2022 and 2025.

## Street checks

These starting views use nearby frontage stops. The cited heights come from the upper surface, with a modeled stem beneath each crown.

| Start on the road | Direction from the starting point | Approximate crown height |
| --- | --- | ---: |
| [North Sixth Avenue](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) | 15 m northwest | 18.5 m |
| [North Avenue F](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) | 17 m northeast | 17.2 m |
| [West Elm Street](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) | 18 m southeast | 18.7 m |

## Coverage check

The check represents each crown by an ellipse and takes their union on the elevation grid. It compares that plan area with non-building samples at least 3 m above terrain. The previous proxy uses the old primary tree-panel width as the diameter of a circle. Overlap is intersection area divided by union area. The check measures consistency with the input grid. It cannot establish real-world accuracy, confirm a count of individual trees or measure rendered pixels. It excludes separate park and garden artwork.

| Area | 1.5 m grid locations | Previous overlap | Fitted overlap |
| --- | ---: | ---: | ---: |
| Playable area inside the dome | 38,425,901 | 29.06% | 53.65% |
| Within 1,609.344 m of Jones Park | 3,616,292 | 34.19% | 49.18% |

Across the playable area, 4,458,194 cells agreed on overhead vegetation, 463,213 were covered only by modeled crowns and 3,387,875 only by the height grid. The latter includes unmapped trees along buildings and streets, incomplete woodland edges, and lower vegetation that may be shrubs. Close to streets and structures the placement filter favors clearance.

## Rebuild and verify

From the source repository root, run `python surface-rebuild/fit-canopy.py` with NumPy, SciPy and Pillow. Add `--check` to compare without writing. Run `python surface-rebuild/check-cover.py` to recompute overlap. Run `node test-canopy-fit.mjs` and `node test-canopy-fit.mjs --fallback` with Node 24 and @napi-rs/canvas to check normalized dimensions, geometry, the collision grid and the optional file fallback. The triangle budget per regular tree is unchanged. Distant trees use 4 triangles. A nearby tree uses 70 triangles in economy mode or 76 at high detail.

The little-endian companion file begins with CFIT, original count and supplemental count. Each count is 32 bits. One 32-bit word per candidate follows. Bits 0–19 store east, west, north and south reach in 0.375 m steps. Bits 20–26 carry brightness and warmth. Bits 27–31 carry an estimated height in half-meter steps when laser height is unavailable. An all-zero word omits the position. Supplemental signed 16-bit X and Z pairs in 20 cm units follow, then supplemental height bytes in sixths of a meter. Original files remain unchanged. A missing or mismatched companion restores the earlier layout.
