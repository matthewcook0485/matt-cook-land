# City package version 1

The app loads one package. Add a sibling of `cities/canton`, set `CITY` to that folder name and run `npm run build`. The browser has no runtime dependency on the source archive, a mapping service or a previous renderer. Keep IDs stable between revisions, and preserve the city's own licenses in its source register. The modeling scripts for Canton are the example implementation. A second city supplies its own scenes and evidence.

## Coordinates and files

All lengths are metres. In Blender, +X points east, +Y points north and +Z points up. Runtime arrays store east, north, elevation. The worker maps these to Three.js X, −Z, Y respectively. View headings are clockwise radians from north. Instance turns are conventional counterclockwise Blender rotations. Heights in Canton use NAVD88 minus 200 m. At Jones Park the projection origin is 40.556415° N, 90.034846° W.

| Input | Required structure |
| --- | --- |
| city.json | format 1, stable id, title, avatar filename, map image filename, source label and square bounds west/north/span, credit, start pose and spawns. A spawn has name, pose [east, north, yaw] and description. Optional places label boxes near landmarks. |
| land.json | terrain metadata west, north, step, width and scale. The grid is square. roads have id, endpoints a/b, name, centreline p and half-width w. city and water are arrays of polygons with the outer ring first, then any exclusion rings. |
| land.bin | Signed little-endian 16-bit elevations, row-major from NW. Barycentric interpolation follows the same SW–NE diagonal as the Blender surface. |
| buildings.json | List of numeric IDs, rings p, envelope heights h, evidence status and optional names. When supplied, parts overrides the collision solids for multi-part buildings, gates or clearances. Optional additions.json uses the same shape and distinct alphanumeric IDs. The evidence ledger is separate from the small game table. |
| habitat.json | hull.center [east, up, north] and deck_radius define the playable disk. The size of the visible spherical envelope comes from its Blender art. |
| rooms.json | List of interiors. Each has id, name, address and doors. A door supplies outside and inside poses and a local exit [x,y]. Collision boxes use [minX,minY,maxX,maxY]. Spots supply x, y, label, text and sound. Use an empty list for no interiors. |
| square.json, life-obstacles.json, landmarks.json, yards.json, access.json | Optional obstacle polygons. The square file can include raised octagonal decks with absolute heights, step boxes and ramps. Landmarks can add spawns. |
| life-sound.json | Optional [east, north, radius, kind] zones. Supported environments are park, rail, water and road. Other procedural cues cover rooms, doors, footfalls, the engine and the horn. |
| Map image, life.webp | North-up map image and RGBA foliage card for leaf materials. Use cleared imagery. Provide the map as a single local JPEG, PNG or WebP. The avatar defaults to matt.glb. A replacement GLB must have Idle, Walk and Run clips. Supply the new city’s credits.html and update the source register. The package test stages a second city configuration with a different map, avatar name, obstacle, room, spawn and interaction. |
| scenes/*.blend | Production mesh libraries. The compiler opens each source in turn with script auto-execution disabled. One active scene per file. Apply modifiers and convert curves to meshes before saving. |
| square-walk.json, drive-check.json | Optional replay path and fixed-time driving phases. The sample city's checkStart faces its QA landmark and checkTiles holds the crossing IDs. Omit these for a new city without a recorded route. |

## Art conventions

Use Blender's material diffuse color for paint. Prefix the material name before a colon with flat, asphalt, concrete, grass, water, brick, roof, siding, glass, wood, metal, light or leaves. Unlabelled materials use flat paint. Leaves use standalone quads ordered lower left, lower right, upper right, upper left. Mesh object transforms are applied during export. Geometry with render visibility disabled is omitted.

Use one `Outline 1234` object per building record. Other ordinary meshes join the exterior tile containing the object's bounding-box center, unless an explicit tile property [i,j] overrides that. Keep large surfaces partitioned. The 240 m tile index is floor(metres/240 + 0.5) on each axis. For downtown buildings sharing a roof, author multiple frontages within the single outline. Store room objects as `Room id` and use `Car`, `Cockpit` and `Shell` prefixes for persistent specialty objects. Prototype meshes named Tree or Parked plus a variant number live in nursery.blend. Placement meshes use a prototype name property and point attributes sx, sy, sz and turn. [The foliage guide](../cities/canton/life.md) covers inspection in Blender.

Each .mcl file holds gzip-compressed records. Each triangle occupies 40 bytes with nine little-endian float32 coordinates followed by red, green, blue and a surface byte. Foliage packs its quad corner indices in that last byte. Instance records follow in manifest order with seven float32 values for translation, scale and turn. A Web Worker expands these, converts axes and partitions large tiles into culling groups. No building construction code runs on the client. The browser loads collision, roads, water and height data separately at startup.

Keep collision and entrances in sync after moving walls. Test the updated data before deployment. The block audit can be regenerated with `python3 author/buildings_report.py`. It reports known limitations separately for facades, entrances, roof evidence, materials and streetscape.

## Artist-supplied replacements

Redcrest is reserved for an exterior contribution. The current city has no custom Redcrest replacement. Keep ordinary footprint coverage until the new source arrives. A historical HABS photograph can establish a feature at the photograph date. It cannot confirm that feature is still present.

For a handoff, match the supplied anchor to a stable outline and check at least two neighboring corners, elevation, frontage direction and metre scale. Check permissions and capture dates. Preserve the editable source, convert the reviewed asset to this Blender material convention and replace the corresponding object once. A GLB can help in the comparison. Only the saved Blender source feeds the city stream. Keep a shared roof intact when updating one shop. See [frontage editing](../cities/canton/square.md) and [per-building staging](../cities/canton/buildings.md). Update the evidence, collision and approach tests alongside the scene, then compare unaffected tile digests.
