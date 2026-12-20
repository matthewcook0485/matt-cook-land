> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/roof-equipment.md).

# Exterior roof details

The street renderer now places **104 features on 46 roofs**. The inspection covered 240 commercial, civic and other large flat building shells. The game no longer places generic rooftop boxes at fixed fractions of the roof width and depth. On a roof without usable evidence this pass adds nothing.

| Added feature | Count | Evidence and uncertainty |
| --- | ---: | --- |
| Raised enclosures | 34 | A compact rise on a locally level deck in the [2022 building grid](flight-surface.md) coincides with a change in brightness on the [2025 aerial](NAIP.md). Twelve have only a single elevated grid cell. The remaining 22 have multiple cells. The game depicts these as metal enclosures. Their purpose, ventilation details, materials and precise dimensions are estimates. |
| Low curbs on light roofs | 22 | Nineteen features at Walmart and three on the west deck of Hy-Vee have repeated compact signatures in the 2025 photo. The grid supports a roof surface, with no reliable equipment height. The model uses a shallow 18 cm curb. These marks might represent skylights, patchwork or equipment. |
| Raised edge sections | 48 | The laser surface rises near the roof perimeter compared with the adjacent inset. The later photo shows a contrast edge. The resulting parapet sections cover 499.2 m. Exact coping thickness, endpoint locations and appearance are inferred. |

## How the locations were selected

The generator reads the [USGS Illinois Mid-North block 2](https://www.fisheries.noaa.gov/inport/item/79888) building mask, the local terrain and the [USDA NAIP mosaic](NAIP.md). It searches for compact peaks on each roof relative to a 9 by 9 cell median. An accepted peak must rise at least 0.5 m above its neighbors. The group must be at least 3 m from the outline and show an aerial contrast of at least 21 brightness levels, with stronger contrast required on mottled surfaces. The fitted rectangle follows a principal building axis. Nearby trees, slopes and merged structures can still confound these tests.

An edge section requires at least four elevated cells along the perimeter. The detector compares heights within 2.54 m of that edge with points 3.8 to 7.75 m inside the same roof. It requires a sustained change of brightness across the corresponding edge and discards isolated short spans. A high return could belong to a higher adjoining roof. The detector omits the helipad, complex custom roof models and clearance openings. The absence of a modeled object means that it was outside this study or did not pass these checks.

## Runtime and checks

The [feature records](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/roof-units.js) use the same footprint IDs as the [building table](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/houses.json). Each row contains the rotation in milliradians, rectangular projections and edge runs. A projection records local X and Z, width, depth, height, brightness, elevated cell count and contrast diagnostics. For a photo-only feature the cell count is zero and the final two fields give the dark pixel count and tile ID. An edge run records wall index, start and end distances along that edge, height, supporting cell count and contrast.

The [renderer](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/roof-equipment.js) adds the shells to existing window batches and the caps and louvers to the trim batches. Low detail omits the trim. Across the full city this adds 1,040 shell triangles and up to 1,408 trim triangles before subtracting the removed generic boxes. Each area streams with its buildings. The optional aerial renderer keeps the original surface.

Run `node test-roof-equipment.mjs` to verify the active roof IDs, horizontal containment, elevated positions, non-overlapping equipment boxes, finite geometry and both detail settings. Run `python roof-rebuild/roof-equipment.py --check` with NumPy, SciPy, Pillow and Node.js to repeat the measurements. Omit `--check` to regenerate the table.
