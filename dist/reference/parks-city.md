# Canton’s outdoor sports grounds

The measured references are the game's 2025 USDA NAIP orthophoto mosaic, the local USGS 3DEP elevation grid and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) pitch outlines under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). In this map one local metre east is +X and one metre north is +Z. Reconstructed terrain detail uses the 10 m triangle grid. The park district's photos informed the model and remain on the district's servers. The game textures are original canvas artwork.

## What to look for

| Ground | New modeled details | Reference |
| --- | --- | --- |
| Athletic Park, 900 N First Avenue | Five independently oriented diamonds with a grass-centered baseball infield and four clay infields, seven covered dugouts, seating, field lights, yellow safety rail and purple outfield screen. Look toward the south fence from the middle softball field for the district lettering and 257 marking. | [Park district](https://cantonpark.org/athletic-park/) · [Windscreen and pitching circle](https://cantonpark.org/wp-content/uploads/2025/06/Diamond-2-3-scaled.jpg) · [Dugouts and lights](https://cantonpark.org/wp-content/uploads/2023/01/320368534_552017976520548_4414663040535390378_n.jpg) · [Bleachers](https://cantonpark.org/wp-content/uploads/2023/01/322129973_701963391271527_6097941600204847121_n.jpg) |
| Big Creek Park, N Park Drive | Practice diamond south of the drive. The four blue tennis courts north of it share a tilted green apron, perimeter fence and light assemblies. Two pickleball layouts overlay the third court from the west. | [Park district](https://cantonpark.org/big-creek-park/) · [District aerial of courts](https://cantonpark.org/wp-content/uploads/2023/02/IMG_3926-1.png) |
| Wallace Park, 250 S Avenue D | Northwest youth field, backstop, benches, bleachers, lights and a paved circuit traced past the Donaldson Community Center, playground, east parking and the wooded west edge. The 790 m traced loop is within 2% of the district’s stated half mile. | [Park district](https://cantonpark.org/wallace-park/) · [Oblique aerial](https://cantonpark.org/wp-content/uploads/2022/10/Wallace-Park-3-resized-575x431-1.jpg) |

The placement of small fixtures, dugout dimensions, individual light counts, net height, stripe widths, equipment colors and assignment of the purple screen to a specific field are estimates. The field design represents a marked game day. Field lighting fixtures are modeled scenery. Existing park signs, buildings, pool and playgrounds remain separate. This pass covers those three sites and does not change Lakeland or Hulit.

## Data and implementation

NAIP references were read on metre grids spanning X 100–520 and Z 920–1180 for Athletic, X −900 to −400 and Z 1560–1900 for Big Creek, and X −1100 to −780 and Z −800 to −320 for Wallace. Existing OSM pitch rings 101, 127–130 and 111 define six lawns. Rings 107–110 set the reference for the court block. The game's terrain-facing vertex positions are clipped to X, Z and X−Z grid boundaries before sampling elevation. This keeps paths and infields on the same triangles as the player through terrain worker updates.

The module batches each of eight groups into one mesh for props, ground and signs and a second nearby mesh for wire coverage. Wires use filtered transparency to avoid dotted distant fences. The group range is shorter in fast mode. Posts, bleachers, dugouts, nets and perimeter fences have a 20 m collision index.

## Integration checks

- Use the supplied integration patch to remove the earlier simple seven diamonds and four court rectangles. Keep the old place list unless the extra Wallace ballfield and Athletic Park East angles are wanted.
- Instantiate makeCityParks(scene, terrain, low) after makeDistricts. Invoke the returned function with x and z at each scenery update. Include its blocked(x, z, r) method in physical obstacle checks.
- Babylon 8.56.2 NullEngine with actual relief and field rings gave 20,732 triangles in High, 19,090 in Fast and 16 meshes in either mode. All generated coordinates and indices passed bounds checks. No zero-area triangles were found. Some pole and rail ends intentionally extend into the ground.
- At Jones Park no sports meshes were active. At the central softball field High activated 10 meshes with 14,746 triangles before frustum culling. Fast activated nine with 13,416. These counts describe this module only. They do not establish whole-game frame rate.
- The separate overhead and angled renders are geometry checks using a simple offscreen GLES shader and a flat background. They omit other game scenery, lighting and atmosphere.

### Camera checks

The Babylon NullEngine harness also rendered the scene with the actual camera frustum active. The triangle totals below count the park layer visible at each angle.

| Camera position in metres | Direction | High triangles | Fast triangles |
| --- | --- | ---: | ---: |
| 168, 1060 | Northeast | 14,472 | 10,720 |
| 388, 1137 | South | 9,399 | 8,631 |
| 145, 1091 | Northeast | 13,190 | 9,612 |
| −638, 1804 | East-northeast | 2,812 | 2,556 |
| −949, −345 | South | 3,142 | 2,942 |
| 0, 0 | North | 0 | 0 |

Tests also sampled fence, light-pole, court net and open-aisle collision responses. Both quality settings passed all seven sample points.
