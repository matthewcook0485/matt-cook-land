# Canton terrain and streets

The 46 editable `land_*.blend` files hold the ground, roads, rail, water, parking, curbs and street fixtures. Each file groups up to seven by seven 240 m tiles. Each tile has separate Blender objects for its terrain, paving and water where present. At the origin, open `scenes/land_+0_+0.blend` and select `Streets 0 0` to edit the Jones Park perimeter or the first block of East Elm. The Lake Breeze Drive blade is in `Streets 20 9` in `land_+3_+1.blend`. Its sign position and hardware are inferred.

## Geometry and independent gameplay data

Coordinates are metres east, north and up. The azimuthal equidistant projection uses WGS84 and an origin at −90.034846°, 40.556415°. Elevations are relative to 200 m NAVD88. `land.bin` stores 577 rows of 577 signed little-endian 16-bit centimetre values. The northwest sample is at (−5120, 6400). Successive columns move 20 m east and rows move 20 m south. Both movement and Blender use the southwest-to-northeast diagonal. The sample at Jones Park is 1.36 m.

The USGS 3DEP terrain in the design archive has 10 m spacing. This mesh samples every second row and column, then trims the edge to a 5,250 m fictional deck radius. A 60 m neighborhood of the USDA NAIP overview informs the ground color at each cell. Aerial brightness and color cannot reliably distinguish bare soil, paving, roofs and dry grass. The renderer uses an artistic palette. The 20 m terrain does not resolve stairs, bridge decks or actual curb elevations.

`land.json` contains the city limits, water rings, roads and dimensional sources for Blender. The browser keeps the limits, water, road graph and height field available independently of the render tiles. A movement or boundary correction must update this data as well as the visible model. Rerun the affected authoring pass and export after changing the data. Plain material or surface edits can be made directly in a saved scene and exported with the ordinary build.

* The [Census TIGER/Line place](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html) is GEOID 1711007, boundary vintage January 2026. Component 0 surrounds part of Lake Breeze Drive, with an area of about 5,666 m². Component 1 is the main area with seven exclusions. The union in the local projection covers about 23.061 km². This is a municipal map. It does not resolve property lines.
* The connected game graph contains 1,598 segments between 1,187 nodes, including approaches beyond the city. Its 231.081 km include service links, the adjusted streets around the park, a corrected service alley and rim clearance. For 915 segments a [NAIP cross-section fit](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/street-sections.md) constrains pavement width. The other widths are estimates. Walk offsets are decimetres relative to the curb, right then left following the point order. Zero means attached, −1 means absent. Centerlines are in metres. A value of 1 or 2 in the controls bit field marks a stop approach at the first or last point, respectively.
* The 555 mapped water polygons retain 14 interior holes. Blender splits the shore against every crossing terrain seam, preserving the outlines while fitting the surface to local relief. These surfaces can slope near banks. There is no hydrological simulation, surveyed water level or bathymetry. Driving can cross mapped water along the street network.
* The scene includes eight active rail alignments, 17 modeled crossing areas, 57 mapped parking polygons, 43 parking studies and 463 candidate side-drive strips. The [parking study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/parking-fit.md) separates inferred stripe rows from alignments suggested by parked cars. The park uses a separate traced layout.
* Stop approaches and signal locations use the [Canton municipal code](https://codelibrary.amlegal.com/codes/cantonil/latest/canton_il/0-0-0-7761) and [IDOT District 4 inventory](https://apps.dot.illinois.gov/eplan/desenv/022726/029-68K06/PLANS/PL-68K06-029.pdf#page=6). Pole placement, street-name blades, luminaires, lane markings, traffic phase and fixture designs are game interpretations. The fixed signals are scenery. No access permissions or legal driving directions are implied.

## Street finish

Attached sidewalks outside the fitted core use a rolled concrete gutter. Detached walks have exposed side faces and connect to selected drives through the verge. The joint faces split at the same 20 m terrain edges as the top surface. The central square, measured library sidewalk and fitted frontage edges retain dedicated details. The Lake Breeze fork has a common paved throat and a continuous walk around the outer bend. On East Elm the double line continues from the fitted square pavement to the approach at White Court.

Major routes have double centerlines and either white shoulder lines or broken lane dividers according to width. Selected collectors have broken yellow paint outside the center. Signal approaches with sufficient room and sidewalks on both sides receive crossing bars. The drains, colors, paint, gutter profiles and sign hardware are artistic estimates. The [yard pass](yards.md) builds walks and parking approaches independently of property boundaries.

## Updating sources

For corrections to one block, use the stable road ID to find its normalized record in `land.json`. Keep matching endpoint coordinates on all roads sharing a node. Record the evidence, capture date and uncertainties in this file. The square uses dedicated traced outside curbs and a central island in `square` inside the same JSON. Take care that a correction to the street graph also lines up with the corresponding curb and storefront. Rebuilding the land layer replaces manual edits to the land Blender files. Keep edits in version control and preserve their source changes before regenerating.

The original import is optional. It needs a trusted checkout of [v16 at d2145707](https://github.com/matthewcook0485/matt-cook-land/tree/d2145707429c3a996506f121613af8501ac2f875) and the unpacked Canton World Design archive. The importer reads the archived terrain and municipal polygon and runs that checkout's data corrections. The resulting JSON and binary grid are checked in. Re-import only to restore that baseline, since it replaces later data corrections.

```sh
node author/land_import.mjs /path/to/v16 /path/to/Canton
```

The normal land authoring and verification commands run at the repository root and need only the checked-in source and Blender 4.3.2 with its bundled NumPy. Run the ordinary game build to export the saved changes.

```sh
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton land
blender -b -Y -t 1 --factory-startup --python-exit-code 1 -P tests/land_scene.py
blender -b -Y -t 1 --factory-startup --python-exit-code 1 -P tests/library_street_scene.py
node --test tests/land.test.js tests/drive.test.js tests/library-route.test.js
```

After export, append `-- --chunks` to the land scene audit to compare every mesh against the expected browser packet. The scene audit checks mesh structure, finiteness, tile extent, the height samples, boundary and road vertex coverage, and total projected water and terrain areas. The Node tests drive the real controller over a 10.4 s simulated North Main route with a U-turn through the first northern tile. They separately check the collision model at intervals of up to three metres along every connected centerline. They do not measure browser frame rate or guarantee every turning maneuver.

## Credits

U.S. Census Bureau TIGER/Line, USDA NAIP 2025 and USGS 3DEP are public-domain sources. They were projected, clipped, resampled or interpreted for this game. No agency endorsement is implied. The water, parks, paths, rail and relevant land-cover and parking data are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The normalized records and changes are included in this directory. See the [source register](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/SOURCES.md) for source vintages and acquisition details.
