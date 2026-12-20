# West Chestnut receiving edge · revision 2

The [current Parlin-Ingersoll Public Library](https://www.parliningersoll.org/hours-location/) at 205 W Chestnut St is outline **3227**, Microsoft feature `023111111-31823`. The [receiver controls](library-seam.json) identify district `D01`, archive tile `t18_20`, property `P-3227`, building `B-3227` and frontage `F-3227-01`. The outline streams in `-1_1`. The [approach](library-route.json) crosses street tiles `-1_0` and `-2_0` before ending on the north sidewalk facing the south elevation.

**Use only the seven library controls in the top-level `seams` array.** Revision 2 supersedes the earlier property handoff. The two western curb cuts serve the neighboring parking area. Leave that area, including cover 84, and the public street geometry unchanged. The nine named vertices for the curb cuts and short path are retained under `street.public_ties` for street testing only. They impose no requirements on the library model.

## Instructions for the property model

1. Work in metres with east, north, up in that order. Use the azimuthal equidistant CRS in the JSON. Its origin is 40.556415° N, 90.034846° W on the WGS84 ellipsoid. Up is USGS 3DEP elevation in metres NAVD88 minus 200. Negative local elevations are expected here.
2. Place the asset origin at `[-324.13, 102.335, -6.22387]`, the midpoint of v19 edge 8 at terrain grade. Edge 8 runs from vertex 8 toward 9, nearly due east. Subtract the origin from each game position to get asset-local Blender coordinates. In glTF the same vector is east, up, south.
3. Match both named anchors and all seven vertices below, in order from west to east along the north edge of the public sidewalk. Keep the two closely spaced points 03 and 04. One marks a direction change and the other aligns with the frontage midpoint. The ten `ground` samples are bare modeled terrain at the footprint corners. The sidewalk top is 0.056 m above terrain. The gameplay floor offset is separate.
4. Keep the grounds on the library side of the sidewalk. The coordinates describe a model join. They do not define a surveyed boundary or confirm an entrance.

| Library.Edge | East m | North m | Local up m | Anchor |
|---|---:|---:|---:|---|
| 01 | −340.000000 | 89.121229 | −6.461242 | Chestnut.LibraryWest |
| 02 | −330.935052 | 89.064948 | −6.494714 | |
| 03 | −324.302770 | 89.023771 | −6.532550 | |
| 04 | −324.130000 | 89.028299 | −6.533351 | |
| 05 | −320.000000 | 89.136529 | −6.552495 | |
| 06 | −315.056292 | 89.266083 | −6.681699 | |
| 07 | −310.439178 | 89.560822 | −6.796635 | Chestnut.LibraryEast |

| Named anchor | Latitude | Longitude |
|---|---:|---:|
| Chestnut.LibraryWest | 40.557217496 | −90.038860371 |
| Chestnut.LibraryEast | 40.557221467 | −90.038511348 |

The 0.01 m tolerances concern digital coordinate conversion and mesh alignment. They do not estimate surveyed accuracy. The game tests pedestrian clearance at 0.28 m. Bounds, budgets and review fields remain pending until the site is measured and its delivery reviewed. No entrance or interior is approved.

## Identity checks

After skipping the two header values and converting centimetres to metres, all ten coordinate pairs of [v16 houses.json](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/houses.json) at zero-based index 3227 match the [current register](buildings.json) in order. The proposed index 4333 is incorrect. Its outline lies more than a kilometre farther north. The historic Parlin Library on East Chestnut is a separate building, [outline 1642](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/landmark-pass.md).

The contributor supplied two approximate map labels as secondary identity checks. P06 marks the library near `[-323.78, 139.11, -6.12]`. P04 marks Harvester Inn near `[-51.46, 152.47, -1.44]`. Neither is a surveyed placement. Use the two named sidewalk anchors above for registration.

## Street evidence and limits

The [2025 USDA NAIP mosaic](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/NAIP.md) spans this block in tiles 76 and 77 at 0.75 m per pixel. The long roof west of N Avenue B, its shorter northeast portion and the west projection align with the registered outline. On tile 76 the two pale driveway strips to the west span about seven and eight pixels. The street model uses 5.25 m and 6.00 m at the sidewalk. The narrow path spans about two pixels. Flared returns, joints, curb heights, materials and exact edges are interpretations. No aerial image was embedded.

The [land scene](land.md) supplies the street cross-section, road `15554316-0-0`, 20 m terrain grid, continuous pavement and sidewalk tops. The saved street layer adds verge paving, gutter and curb, sidewalk sides and joint marks. At 4.75 m left of the eastbound centerline, a driveway meets asphalt at grade plus 0.025 m. At 8.02 m it reaches the sidewalk. Its far edge is 9.48 m from the centerline. These distances follow the existing mitered curves.

USDA NAIP, Census TIGER/Line and USGS 3DEP are public-domain sources. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and Microsoft building footprint data are used under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [land](land.md) and [buildings](buildings.md) for source distinctions.

## Reproduce and check

Revision 2 retains street geometry revision 1. The seven receiving points are existing vertices. There is no need to rebake for this control change. Use Blender 4.3.2 from the repository root to audit the saved geometry and the current browser chunks. Omit `-- --chunks` for a source-only check.

```sh
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P tests/library_street_scene.py -- --chunks
node --test tests/library-route.test.js tests/registry.test.js
```

The pilot produced 552 triangles in two editable meshes. The audit checks the projected anchors, seven library ties, nine public street labels and 41 street edge samples. It verifies each compiled mesh occurs once in the expected browser chunk. The check covers the city side only.

To review controls, compare the output of `python author/library_street.py` with the stored JSON. Preserve receiver decisions when changing revisions. Only use the following commands if deliberately regenerating street geometry.

```sh
blender -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P author/main.py -- author cities/canton library_street
npm run build
```
