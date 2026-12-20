> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/parking-fit.md).

# Canton parking courts

Forty-three mapped surfaces now use local placement and paving tones. The previous regular layout used one north–south grid across the city. The revised street scene uses the local row axis for both stripes and parked vehicles. It keeps the original footprint of each lot.

[Compare the aerial, earlier grid and reconstructed rows at four locations](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/parking-study.webp). The diagram uses the game’s ground painter with vehicles and shadows hidden.

| Treatment | Lots | What the street scene shows |
| --- | ---: | --- |
| Stripe patterns visible in the 2025 aerial | 14 | 49 reconstructed runs, including diagonal bays, opposing chevrons and rotated courts. They represent 492 modeled stall intervals before clipping. |
| Vehicle alignments visible, paint uncertain | 18 | Parked cars follow the observed bearings. No assumed divider paint. |
| Open or access surfaces | 11 | Sampled paving tone with no generated cars or painted rows. |
| Other mapped lots | 14 | Earlier treatment retained, including areas near dedicated models. |

The 874 possible car centers across fitted lots include 438 oblique placements. Each 4.76 m by 1.96 m car envelope clears the other fitted candidates in a plan-view test. The game filters out obstructed candidates and uses a subset of those remaining. Vehicle colors, occupancy, pavement wear, stripe widths and individual space counts are estimates. These figures do not measure legal parking capacity, accessibility or permission to enter.

## How the patterns were recovered

The [USDA NAIP aerial](NAIP.md) is sampled at 75 cm per pixel. Narrow stripes are often smaller than one pixel, but repeated bright bands and alignments of parked vehicles can establish the bearing of an entire row. The source imagery spans three summer and early fall acquisition dates. Faint paint, trees and vehicles obscure some rows.

A grid over the aerial supplied initial estimates of back edges, pitch and stripe direction. The fitter moves each end of the row by up to 1.2 m along the row, comparing brightness at the projected dividers with parallel strips on both sides. It limits changes in pitch and penalizes large shifts. It tests seven samples along each stripe and takes the median across the run. Of 52 initial stripe runs, 49 passed the final contrast threshold. The three remaining runs contribute vehicle bearings only. This checks agreement with the same source imagery.

The ground painter clips rows to mapped polygons. The separate Jones Park layout and dedicated three-dimensional courts remain in place. The first two polygon vertices identify each surface, distinguishing neighbors that share a corner.

## Rebuild and verify

Run `python build-parking.py --check` from the repository root with Pillow, NumPy and SciPy. Omit `--check` to regenerate [the row table](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/parking-rows.js). Regenerate the four-location diagram with `node review-parking.mjs`. Run `node test-parking.mjs` with Node 24 and @napi-rs/canvas to check lot identity, clipping, painted surfaces, vehicle headings, clearances and the low-resolution ground layer.

The [original polygons](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/landscape.json) and [derived placements](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/parking-rows.js) use [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [vector source details](vector-sources.md) and the [source register](SOURCES.md).
