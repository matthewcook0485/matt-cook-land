> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/roof-fit.md).

# Canton street roofs

The street renderer now uses a second fit on **1,567 roofs**. The centers of 703 of those bounding boxes lie more than one mile from Jones Park. The same footprint IDs and ground coordinates remain in place. An updated roof may still have estimated siding, windows and doors.

| Visible shape | Updated outlines |
| --- | ---: |
| Main gable | 1,239 |
| Main gable with a transverse ridge and valleys | 40 |
| Hip at both ends | 133 |
| Hip at one end and a gable at the other | 93 |
| Flat | 62 |

These include 89 larger outlines outside the core that used generic heights. The code leaves dedicated landmarks, registered house elevations, clearance openings and separately added structures to their own builders. The dimensional changes affect the Babylon street meshes. The optional flight view retains the source surface.

## Evidence and method

The [2022 USGS Illinois Mid-North block 2 survey](https://www.fisheries.noaa.gov/inport/item/79888) underlies both the [earlier roof study](roof-survey.md) and the [expanded elevation grids](flight-surface.md). The latter preserve upper surfaces at 1.5 m spacing with an associated building mask. Only cells marked as buildings inside the footprint and at least 1.8 m above terrain enter this comparison. Interpolating the same triangular terrain as the game converts above-ground measurements to the street model's vertical datum.

One quarter of grid positions are reserved using a fixed lattice. The fitter estimates eave and rise from the other positions, tries both principal ridge directions and nine offsets, and penalizes complex shapes. On near-rectangular footprints it can fit each end separately or fit a second, shorter ridge. The renderer cuts both valleys into the main plane and locates gable trim relative to the shifted peak. Samples with sparse coverage, inconsistent heights or too little improvement leave the prior model in place. The model limits height and pitch so entrances, windows and parked vehicles still fit.

The [plane table](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/roof-planes.js) keeps its original five-byte layout. In the [supplementary table](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/roof-profiles.js) two values give the left and right ridge setbacks as percentages of the long span. Three values give a secondary gable's center, half-width and peak height as percentages of the eave length and main rise. The game needs no extra elevation downloads to construct these roofs.

## Checks and limitations

The comparison samples the actual roof triangles before and after the change at 27,678 reserved building cells. Of those, 15,439 lie on buildings beyond the central mile. Absolute differences from the 2022 grid decreased on average for 1,541 individual roofs and increased for 26.

| Absolute height difference | Previous meshes | Revised meshes |
| --- | ---: | ---: |
| Mean per cell | 0.847 m | 0.338 m |
| Median per cell | 0.686 m | 0.250 m |
| 90th percentile | 1.665 m | 0.734 m |
| Mean with each roof weighted equally | 0.737 m | 0.361 m |

The test measures interpolation against the same collection. Neighboring cells may share measurements or smoothing, and the previous roof models used some returns from that survey. Field accuracy requires an independent survey. Seven additional fits are retained as raw evidence only because new exterior studies supersede them in the street game.

The existing [2025 USDA NAIP](NAIP.md) brightness classifier offered a separate ridge-direction cue on 173 revised quadrilaterals. The fitted ridge ran along the same pair of opposite edges on 157. Review the 16 disagreements at IDs 76, 1125, 1190, 1362, 2577, 3046, 3508, 3707, 3917, 5635, 6482, 7299, 7374, 7499, 7564 and 7740. Lighting, foliage, later changes or a complex footprint can make either interpretation wrong. Aerial color and shadow provide no proof of ridge height.

From the source root, run `python roof-rebuild/grid-fit.py` for the geometry comparison using NumPy and Node.js. Add `--verify-build` to refit and compare the generated files without writing them. Use `--rebuild` to update them after an intentional source change. The baseline file stores only replaced records, so later additions keep their IDs. Run `node test-roof-patches.mjs` to check the three street detail layers, atlas bounds, projected areas and degenerate triangles.
