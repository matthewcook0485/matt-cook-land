# Matt Cook Land • Illinois survey build

Unreleased staging work on branch atlas. The playable survey covers Canton and a smaller Cuba, Illinois fixture. It has not passed independent resemblance or performance review. Leave the public release in place.

## Run

Use Node 24, npm ci, npm test, npm run build, then python -m http.server 8181 --bind 127.0.0.1 -d dist. Open http://127.0.0.1:8181/ with WebGL2. The optional ?pilot URL loads the smaller Jones Park district. No credentials, network tile services or runtime API keys. Static files must be served at the origin root.

Walk with WASD or the left thumb pad. Shift runs. Drag to orbit, C centers, E changes vehicle mode, M opens the map and F logs a nearby place. Sound toggles synthesized filtered noise. Saves and visits use separate level keys in localStorage. Drive aligns to a nearby street within 8 m. Farther away it preserves position. Map → Visit places you on a nearby major street. It may leave a long walk to large destinations.

## Provenance

The local atlas branch starts with an empty index and working directory over parent 34d1ac344e9bf22ca80ca708ef51636ad169c8f1. Only src/matt.glb was extracted from that commit via git show, as public/matt.glb. SHA-256 20efb438be1026029613fee88b188c096b7a89321ae32601ae1384c4611a9b11. The embedded skin, eleven meshes and materials and Idle, Run and Walk clips are retained. No rights to the character are granted by the database license. All integration, vehicle, generated environment and kit geometry are fresh. Three.js is a new npm dependency under MIT. Vite bundles the static app.

## Offline rebuild

Run from a directory named city next to writable ../inputs. Install Python 3.12 packages from requirements.txt in an isolated environment. Run bash tools/download.sh. The script fetches public source data, extracts the two survey regions and samples USGS EPT hierarchies. Budget several GB of space. Check (cd ../inputs && sha256sum -c ../city/inputs.sha256). Latest URLs are mutable. A mismatch means a changed vintage. Exact regeneration requires matching snapshots. No raw imagery or county database is shipped.

Run in this order

    python tools/compile.py pilot
    python tests/registration.py pilot
    python tools/compile.py
    python tools/trees.py
    python tools/bounds.py
    blender -b -t 3 -P tools/properties.py
    python tests/registration.py canton
    python tests/registration.py cuba
    blender -b -t 2 -P tools/studio.py
    npm test
    npm run build

Blender 4.3.2 creates editable art/*.blend and corresponding public GLBs. Save edits separately before regenerating. Editable sources include pavilion, sash, streetlight and three property-specific shells. Building shells, gables, fenestration, storefronts, benches, parking surfaces, roads and trees are authored in district.js. The input data and generated packages are checked separately. Blender binary metadata may vary. The static build uses the checked in exports.

To test the local static build install Playwright Python 1.62 and Chromium. Set BROWSER to the executable path if necessary. Run python tests/browser.py pilot, python tests/browser.py, python tests/browser.py mobile individually with port 8181 free. Screenshots go to the parent directory. Mobile emulates a portrait viewport with touch input.

## Package format and extension

The engine loads /{id}/index.json and ground.bin and nearby tile files. Origin is [longitude, latitude]. Positions are [east,south] in local azimuthal equidistant meters. Height is up. Grid stores northwest coordinates of the first sample (minimum x and z), width, rows, and base meters. ground.bin is row-major little-endian signed centimeter offsets every eight meters. The map array stores source way ID, label, width and path. Negative width denotes water (-1), parking (-2) or vegetation/park (-3). Marks are label, x, z. Boundary is the municipal polygon in game coordinates. The manifest lists populated 192 m tiles by signed floor indices. A b row stores source ID, closed outline, estimated height or null, use, label and closest main street point. IDs use OSM way numbers or m plus a truncated geometry digest, stable for identical inputs. An r row stores width and two endpoints. A t row stores inferred canopy center and height. Rendering uses GPU instance batches, procedural triangles and GLB kits, capped at 25 loaded tile positions plus four pending requests, committing at most one tile per frame. An 8 m grid patch follows the player. The ground color mask is 2048² and shop signs are 512×80. There is no measured GPU memory cap.

For a new city change the extraction bounds in tools/subset.py, select matching Census and elevation tiles, provide a local origin and independent lowercase ID, and add a build call and map option. Configure matching LiDAR and canopy bounds if available. Update tests for the new package. This example shares a county and DEM region. The compiler still has Illinois-specific input filenames and Canton landmark logic. Extending it to another country requires adapting the input schema and coordinate registration.

## Data notice

The distributed derived geographic databases in public/canton, public/cuba and public/pilot are offered under the Open Database License 1.0 https://opendatacommons.org/licenses/odbl/ . Preserve attribution and share adapted databases under ODbL when required. Each manifest enumerates tile filenames. Raw tile files and elevation grids are accessible alongside the manifest.

* © OpenStreetMap contributors, https://www.openstreetmap.org/copyright via https://download.geofabrik.de/north-america/us/illinois.html . Illinois PBF header reports 2026-12-21T21:22:51Z. WGS84 ways supply roads, selected footprints, uses, names, water, parks and parking. Nodes as POIs and multipolygon relations are incomplete. Long ways starting outside extraction bounds may be missing. Road widths and sidewalks are inferred. The Will Scarlet Court bend preserves OSM endpoints but routes around conflicting Microsoft footprints. It requires field verification.
* Microsoft US Building Footprints https://github.com/microsoft/USBuildingFootprints under ODbL, legacy usbuildings-v2 Illinois, WGS84. All local records have release field 1. Capture dates are uncertain. Overlap filtering favors OSM. Roof outlines may include sheds, stale data or mistakes. Land use comes from OSM first and district, area and proximity heuristics otherwise.
* US Census Bureau TIGER/Line 2025 Illinois places, NAD83, public domain https://www2.census.gov/geo/tiger/TIGER2025/ . Place polygons plus 120 m context. Fulton roads are a held-out cross-check. Area water is held out for validation. NAD83 and WGS84 treated as coincident at survey resolution.
* USGS public domain 3DEP https://www.usgs.gov/3d-elevation-program . National Map 1/3 arc-second current n41w090 and n41w091 GeoTIFFs, NAD83, presumed NAVD88 meters. Nearest grid samples smoothed by Gaussian sigma 8 m. USGS IL_MidNorth_2_D22 EPT https://s3-us-west-2.amazonaws.com/usgs-lidar-public/IL_MidNorth_2_D22/ept.json . EPSG:3857 XY with meter heights, vertical datum alignment assumed, not independently surveyed. Dates beyond project name and snapshot hashes are unverified. Median of 3 or more elevated returns inside a 0.6 m inset where over 45% clear the height filters. Unclassified points can include trees and chimneys. Roof form is inferred. Canopy maxima outside mapped obstacles are proxies, not identified species or verified tree counts. Cuba has no LiDAR heights.
* City park description https://www.cantonillinois.org/city-of-canton/jones-park/ and county assessment https://fultoncountyil.gov/wp-content/uploads/2022/11/Fulton-County-Economic-Opportunity-Assessment.pdf inform the gazebo, trees and clock. Dimensions, colors and placement are interpretations. No extracted photos, private interiors or copied models.

## Property overrides and navigation

Each generated extent.json contains the working boundary including the 120 m buffer. The full package also permits walking on empty land tiles. Open Map, select West open ground and choose Visit to test a location hundreds of meters from a street. Water and building outlines use a local collision index. Seven named review positions in public/canton/routes.json have a fourth field giving heading in radians. They are camera and traversal starts, not new claims about businesses.

Property overrides are keyed by the original outline ID in public/canton/properties.json. The runtime verifies the closed coordinate ring before substitution. For an altered source outline, review and register the new anchor explicitly. The origin is the midpoint of the footprint bounds at the highest sampled ground under its vertices. Author in meters with Blender X east, Y north and Z up. Leave the origin fixed, assign base colors and save to art/ID.blend. Export the full scene as public/canton/properties/ID.glb with Y up. The renderer flattens each opaque GLB into a colored batch and keeps its collision polygon. It adds signage from the manifest. The loader supports flat colors, not embedded texture effects, for these overrides. The avatar uses the standard GLTF loader separately. Keep edits to the generation script in sync before rebuilding the authored properties. The generated GLBs are checked in so ordinary runtime builds need no Blender install.

| ID | Artwork | Evidence used for authoring |
|---|---|---|
| 737430690 | Majestic Theatre | [City photo](https://www.cantonillinois.org/wp-content/uploads/Majestic-Theatre-1-768x768.jpg) and [second angle](https://www.cantonillinois.org/wp-content/uploads/Majestic-Theatre-Photo-768x618.jpg). Dark projecting curved marquee, brick upper story, curtains, storefront surround and star paving. |
| 1084554284 | Canton City Hall | [City photo](https://www.cantonillinois.org/wp-content/uploads/City-Hall-1-768x576.jpg). Tall arched reveals, masonry fins, canopy, flagpole and shrubs. |
| 1278681714 | Railroad depot | [City photo](https://www.cantonillinois.org/wp-content/uploads/Historic-Depot-1-768x576.jpg). Hipped roof, chimney, dark sash, masonry belt and platform. |

The city's images were visually consulted and are not distributed. Their capture dates were unavailable. The rear elevations, exact dimensions, side openings, finishes, street details and unobserved angles are inferred. East Walnut Street has individually selected colors, porch widths and trim for four footprint IDs plus reusable variations. Bungalow massing along that street is consistent with public property descriptions at [548](https://www.homes.com/property/548-e-walnut-st-canton-il/fzqp7p1emlhk8/) and [1010](https://www.homes.com/property/1010-e-walnut-st-canton-il/zflyb60kw0eyq/). No listing imagery, private records or interiors were used. Those descriptions establish local typology only. No address-to-footprint correspondence is claimed. The eastern warehouse is a modeled inference from a large outline. Its loading bays are not verified.

Run python tests/pace.py review for a fresh instrumented walk and drive, python tests/routes.py for the seven review areas, and python tests/touch.py for emulated touch movement and orbit. The tests use a private loopback server and expect a built dist. Set BROWSER to a Chromium executable. Test runs write screenshots in qa.
