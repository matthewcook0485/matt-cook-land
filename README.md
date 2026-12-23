# Matt Cook Land | Canton, Illinois

A browser driving game and GIS compiler for Canton, Illinois. See verification notes for measured performance and remaining limitations.

## Run the included build

The downloadable archive contains the compiled game. For a Git checkout with release/SHA256SUMS run python3 scripts/artifact.py to restore dist from the checksummed release parts. You can also rebuild from source below. Use Python 3 and serve the contents of dist at the root of a local HTTP server.

    python3 -m http.server 8181 --bind 127.0.0.1 --directory dist

Open http://127.0.0.1:8181/ in a modern desktop browser with WebGPU or WebGL2. The car starts on North Main Street, west of Jones Park, facing south along the one-way street. WASD or arrows drive, Space is the handbrake, T changes lighting, C changes distance, R resets and dragging the view orbits. Stats opens the telemetry overlay. Photo followed by Save photo exports a frame. Use ?seamtest to run the browser crossing test. Reload without the query to drive normally.

## Rebuild the downtown slice, then the city

Use Linux x86-64, Python 3.12, Node 24 and curl. The npm Basis compressor includes a native Linux executable. Install only from trusted registries.

    python3 -m venv .venv
    .venv/bin/pip install -r requirements.txt
    npm ci
    npm run fetch:gis
    npm run build:textures
    npm run build:city -- --slice=downtown
    npm run build
    npm test

For the expanded full build, run these after the downtown checks.

    npm run fetch:gis -- --full
    npm run build:city -- --slice=full
    npm run build
    npm test
    python3 scripts/audit.py

Production code, build scripts and regression tests are in this directory. The standalone ZIP includes the generated dist folder and cached public vector inputs. The GitHub source checkout fetches its own inputs. Place the four archived public vector files in data/raw before fetching for the recorded data vintage. Public feeds change. Without the optional DNR copy, the statewide Microsoft layer supplies the fallback. To force a clean build, use an empty output and cache directory. Per-cell resume metadata is stored under data/cache. Keep the output and cache paired.

The GIS snapshots are public source extracts. SHA-256 values are in evidence/sources.txt. USGS n41w091 is fetched separately, roughly 454 MB. The full build also requires n41w090, about 441 MB. The upstream current elevation URL is mutable. Recheck its hash when reproducing. With no cache, fetch tries Overture Maps first. If unavailable, it uses Microsoft US Building Footprints from the Illinois archive. For the recorded run the Microsoft clip from Illinois DNR had priority over the statewide archive. OSM has priority for shared footprints. For a different city update the ENU origin in gis.py, fetch bounds, elevation tiles and city-specific landmark positions before running. Geometry uses metres and negative Z points north.

The packer emits meshopt GLBs with shared KTX2 references in material extras. The tailored worker reads this non-indexed layout only. Generic viewers can show vertex colors without the runtime material assignments. The collision format starts with MCL1, signed chunk coordinates, unsigned grid dimension and hull count, followed by row-major float32 grid heights. Each hull stores float32 bottom and top, uint32 vertex count and float32 XZ pairs. All fields are little endian.

## Data and licensing

- © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright . Overpass JSON snapshot retrieved via overpass.private.coffee. The cached downtown data reports 2026-06-01.
- Microsoft US Building Footprints under ODbL 1.0. https://github.com/microsoft/USBuildingFootprints . Includes the 2021 Illinois archive extract and the public Illinois DNR statewide building footprint service extract, recorded in the Canton archive on 2026-12-20. No assessor or personal ownership records are used.
- The merged database, including road graph and derived spatial data, is available under ODbL 1.0. https://opendatacommons.org/licenses/odbl/1-0/
- USGS 3D Elevation Program, 1/3 arc-second DEM, n41w091 and n41w090, public domain. Native CRS NAD83 geographic. The sample lookup treats WGS84 as NAD83 at DEM resolution. Absolute sampled elevation at the gazebo is 201.3564 m. Graded terrain is rebased at that point.
- US Census Bureau TIGER/Line 2025 Illinois places, public domain. Canton bounds are west -90.085797, south 40.531437, east -89.969763, north 40.600745. The requested rectangle misses part of the municipality. The expanded input envelope runs from -90.10 to -89.955 and 40.50 to 40.615. The 63 by 53 compiled cells include the municipality and the requested rectangle. OSM placed the airport as far west as -90.0854271 and Lakeland Park as far north as 40.596914. See the coverage notes below.
- Original code and generated trim sheets are MIT licensed. Third party software retains its own license. Three.js and Vite use MIT. Rapier and Basis Universal use Apache 2.0. meshoptimizer and glTF Transform use MIT.

## Verification and limitations

All 6,678 GLBs in the full build passed glTF Validator and meshopt round-trip checks. The compiler emits up to seven material groups. The full grid contains 677 field cells. See evidence/full-stats.txt and evidence/full-checks.txt for counts, bytes and automated results. The archived first downtown proof used 256 footprints and 644 road or path segments. The final downtown slice occupies 6,375,588 detail GLB bytes, 346,908 HLOD bytes and 84,640 collider bytes. The full city uses 195,892,457 bytes including metadata and shared textures.

The Overture CLI reached the release catalog but failed on S3 DNS. The full merge used 543 OSM footprints, 7,205 additions from the DNR-hosted Microsoft clip and 43 more from the state archive. Only one height was present. The others are inferred. These counts include structures intersecting a tile boundary, deduplicated across tiles. The input OSM export covers nodes and ways. Relation holes and grade-separated intersections need further work. Neighborhood names outside downtown are directional estimates.

Jones Park has an approximate gazebo, paths and lamps. Big Creek Park and Wallace Park are present in the input. The expanded area includes Lakeland Park, the airport runways and rail corridor. Athletic Park is not named in the downloaded OSM ways. The park district lists 900 North First Avenue at https://cantonpark.org/athletic-park/ and the local OSM extract has several baseball pitches near that street. The individual park boundary is unverified. No unlicensed parcel or imagery data is bundled.

Three downtown return trips registered 12, 24 and 36 evictions. Each return had 57 live streamed geometries and 12,025,260 attribute bytes. The full-city test loaded 49 cells including nine collider sets. The cloud browser selected WebGL2 and reported 60 to 70 draws at spawn and about 1 to 3 FPS at 1363 by 936. This misses the performance target. Tracked GPU assets measured 31.5 MiB. The streamer restricts geometry allocations to 64 MiB, which does not bound all browser memory. The 390 by 844 test verified touch layout and Gas input in an iframe. Physical mobile devices, iOS Safari, WebGPU, full memory and long-session timing remain unverified.

The 36 traffic cars follow directed segments with basic stop logic. Within 30 metres, moving vehicles use Rapier dynamic bodies with velocity control. Parked cars use kinematic bodies. Traffic can jump at lane transitions and only mapped control nodes have rules. Rooflines, sidewalks, porches, trim, parking, the theatre and City Hall are approximations. Some details can intersect. The airport has marked strips and the generic industrial generator applies to mapped hangars. A surveyed hangar inventory is unavailable. Traffic signs and lamps use simplified models. The TSL window shader approximates room walls, curtains and blinds. The wet road uses roughness variation with no screen-space reflection pass. WebGPU uses a tinted neutral PMREM and bloom, with a cheaper WebGL2 lighting path. Height-dependent fog and the sky tint blend continuously. Full-quality reflections, complete prop coverage and 30–60 FPS on target hardware are outstanding.

Run the full validation from a clean source build. For release reproduction, python3 scripts/artifact.py pack 480000 creates ZIP volumes from dist. Use python3 scripts/artifact.py player to refresh the browser bundle without repacking city data. The restore script uses only dist/city from the volumes when player.zip is present. The ZIP download already contains dist directly.
