# Canopy, street parking and local sound

## Observation and uncertainty

The three binary landscape inputs retain the [v16 canopy study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/canopy-fit.md) under new filenames. The study compared a 2022 USGS 3DEP upper surface with 2025 USDA NAIP colour and screened candidate locations against other map layers. Its 132,322 retained positions include 108,498 with height evidence. The remaining 23,824 heights are estimates. A point marks the approximate stem under a crown, and some crowns can overlap or represent a group of trees. The study covers the habitat beyond the city limit too.

| Authoring input | v16 filename | Binary layout, little endian |
| --- | --- | --- |
| life-stems.bin | trees.bin | 167,355 signed 16-bit east/north pairs in 20 cm units |
| life-heights.bin | canopy.bin | Two bytes per original candidate. The first stores height in sixths of a metre. Zero indicates missing height evidence. |
| life-crowns.bin | canopy-fit.bin | CFIT header, original count n and supplemental count m as unsigned 32-bit integers, then n+m unsigned 32-bit records, m signed coordinate pairs in the original format, and m height bytes. |

Of the original candidates, 38,906 have a zero record and are omitted. The study added 3,873 supplemental records. East, west, north and south reach take five bits each, in 37.5 cm steps. The next seven bits store luminance and warmth. The top five encode a half-metre height estimate for unmeasured trees. Height-supported trees retain the study's 4.3 to 29 m display range. The artist's four citywide tree forms use the fitted scale, extent, and broad leaning direction. Their species and branches are invented.

The [Jones Park study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/park-layout.js) supplies 15 additional estimated locations. The four trees at Opera House Plaza are decorative additions. The model layers these 19 specimens separately from the canopy samples. Together they bring the Blender total to 132,341 tree placements.

The parking input uses mapped lot rings and fitted stall measurements in land.json. Occupancy, vehicle models and paint are invented. The six parked variants include a coupe, hatchback, long-roof estate, short-bed pickup and taller crossover. A deterministic swap pass varies neighboring silhouettes and paint while preserving district totals for each body and all stall positions. The 246 parked cars and 19 garden specimens have persistent obstacle polygons. Outside those gardens, canopy anchors are approximate and there is no stem collision.

## Release 22

Seven shared trees supply the district and garden crowns. The larger park models have hanging side shoots, fluted roots and a three-part range of shapes. Other streets use a six-limb spiral with a tapered leader, grass around the root collar and broadleaf sprays. Each crown uses one generated 768 × 768 cutout. The 19 park and plaza specimens also receive small flowering beds in the existing mulch circles. Six estimated stems have moved, two from inside outlines 7955 and 7940 and four from paved road edges. See the explicit `PLANTING` table in [life.py](../../author/life.py). The CFIT measurements are unchanged.

[Shore planting](../../author/life_planting.py) adds 2,996 rush tufts and 557 low rocks at Lake Canton and the Lakeland ponds. The drift pattern and species are illustrative. Dry bank patches follow the terrain triangles. The planting adds no new navigable paths. Stand at (4657.8, 1954.7) facing northwest to see a section of shoreline.

The parked fleet adds alloy rims, arch liners, side mirrors, grille and lamp details and a pickup with a ribbed bed. The wheel centres use the lowest of the four measured terrain contacts and the existing pavement lift. These rigid models remain level, so uphill tires can sink slightly. Occupancy and obstacle polygons are unchanged. The playable fastback adds rear valance fins, deck vents, brightwork, a window seal and a centre brake lamp. The cockpit has stitched leather, a revised gauge face and radio detail. The HUD remains the speed readout.

### Geometry checks

Run the saved-scene audit without regenerating art.

```sh
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P tests/life_scene.py
```

It reads the compiled triangles from the nursery, both player models and all 44 life districts. It verifies finite transforms, stem placement against mapped building and road centreline widths, parked wheel height and model clearance. Crown card area is total textured surface before alpha rejection and projection. It is useful for spotting excess overlap, but does not measure browser frame rate.

| Source | v21 triangles per model | v22 triangles per model | v21 → v22 leaf surface, m² |
| --- | ---: | ---: | ---: |
| Street trees | 86 | 192 | 560 → 501–509 |
| Park and plaza trees | 1,184 | 1,208 | 1,544–1,559 → 982–1,008 |
| Parked fleet | 702–846 | 1,090–1,294 | — |
| Chase vehicle | 3,006 | 3,390 | — |
| Cockpit | 3,360 | 4,384 | — |

These are source costs per shared prototype. The district files still store one point per placement. The 3,620 garden and 44,440 shoreline triangles are static tile geometry across all districts combined.

## Editing

To inspect an entire planting district in Blender with live Geometry Nodes, run the following command from the repository root. Use Material Preview to see the transparent cutouts.

```sh
blender -Y cities/canton/scenes/life_+0_+0.blend --python author/life_view.py
```

The helper appends a working copy of the nursery assets to memory and applies a viewport modifier to each placement mesh. Edit the placement vertices and attributes to change positions. Keep permanent model edits in the nursery. The browser export reads the base meshes and their source attributes directly.

- Edit the trunk or foliage prototypes and the vehicle variants in scenes/nursery.blend. Each leaf spray is a four-corner face, ordered bottom left, bottom right, top right, top left. The exporter maps this order to the complete cutout in life.webp. The texture is original artwork generated by author/life_texture.py with Python 3.12 and Pillow 13.0.0. It is already checked in.
- Each district's life scene holds an editable point mesh per tile and model. Each vertex records the stem or vehicle origin in metres, with point attributes sx, sy, sz and turn (counterclockwise radians from its authored orientation). The object property prototype identifies the shared mesh in nursery.blend. The browser instantiates these during tile loading.
- For persistent changes to park or plaza plantings, adjust life-gardens.json, then regenerate this layer from the repository root. Run `blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton life`. This replaces the life scenes, nursery and life-obstacles.json. Preserve any hand edits first. Rebuild the browser output after editing.
- The sound field in life-sound.json lists estimated east and north positions, a radius in metres, and a category for each zone. Views near the square, rail, parks and lake blend synthesised layers with heading-relative stereo. Birds, rolling noise, motor harmonics and footsteps are original procedural sound design. None are recordings of Canton. The game creates its Web Audio context on user input.

## Attribution

USGS 3DEP and USDA NAIP are public domain inputs. Derived canopy and parking databases include © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and © [Microsoft](https://minedbuildings.z5.web.core.windows.net/) data, provided under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). This repository supplies the machine-readable source data and transformations. Census road records retain their separate public domain status.
