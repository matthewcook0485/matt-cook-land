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

Use [Redcrest](../cities/canton/redcrest.md) as the tested textured building example. The [replacement manifest](../cities/canton/replacements.json) separates active models from reservations and pending study areas. Only active entries suppress ordinary district geometry. The build checks each active scene against its recorded outline and tile. Overlapping names, multiple features sharing a footprint or an unresolved address require review before activation. A pending area or reservation supplies no evidence of an asset's physical features.

1. Inspect the contributor's source with script execution disabled. Check redistribution rights for every image and mesh. Preserve a documented source, date, confidence, anchor coordinates and display orientation. Reject unknown external dependencies. Do not run an unreviewed build script.
2. Project two anchors into the city grid. Check the street side and at least two adjacent corners. Use [the exchange procedure](../cities/canton/redcrest.md) to bring a measured model into Blender. Partition large complexes by verified outline. Keep [shared shopfronts](../cities/canton/square.md) together under one roof. Avoid counting the same roof again.
3. Store a separate editable scene in scenes/. Give its principal object the name `Outline ID`. For an ordinary material-based tile, follow [Canton High School](../cities/canton/school.md), set the manifest entry’s format to `mcl` and tag the separate mesh objects with the same tile. Add small collision rings such as canopy piers to the entry’s optional `obstacles` array. For a dedicated textured GLB, in the scene's custom properties set stream_outline to the stable ID and anchor to [east, north, up] in metres. The compiler emits a self-contained Y-up GLB and a tile reference. Full source transforms, names, nodes and editable pieces remain in the Blender source. The optional authoring recipe can be registered in author/main.py. A hand-edited saved scene works without a recipe.
4. Stage the manifest change locally, remove the old district object, and check nearby exports using the [scoped editing method](../cities/canton/buildings.md). Update building and collision records, local test coverage and approach coordinates. Moving a row into active requires actual geometry and provenance. Verify the browser view, correct orientation, distance, signs and materials. Run the full build and compare unaffected tiles before releasing.
5. For a previously generated inspection assembly, the optional refresh script replaces just one reviewed model in a new copy. Run `blender -b -Y old.blend --python-exit-code 1 -P author/refresh_detail.py -- cities/canton/scenes/redcrest.blend 1946 updated.blend`. Keep the original district and detailed .blend sources as the production inputs.

### Canton assignments

The reservation list records the remaining hospital and YMCA assignments and 50 neighborhood frontage IDs. These are work assignments only. No restricted parcel rows or images are included. The five groups retain their present models until accepted replacements arrive. The 50 suggested links cover 47 distinct original outlines, including two previously excluded ones. Do not infer building count from frontage count.

- Preserve [photo-derived facade evidence](v16/near-square-homes.md), including 33 and 60 North Avenue B, 120, 128 and 166 West Chestnut, and 111, 121, 127 and 135 West Locust. A missing crowdsourced panorama does not invalidate other references.
- Check NE-02-01 and NE-03-01 against the [exclusion review](../cities/canton/adjudication.md). The proposed IDs 2275 and 1220 were classified as open ground. Neither has been restored.
- NE-02-05 suggests 1139 at 127 West Locust. The street-facing study is attached to 7191. A second outline sits farther back. Preserve both structures and the existing photo link pending clarification.
- NE-02-07 and NE-02-08 share 6992. NE-04-01 through NE-04-03 share 4251. Inspect divisions before accepting new entrances.
