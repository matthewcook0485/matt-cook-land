# Exploring a level

Drag to look around. Use **C** to switch between first person and follow view. The compass follows the camera. The round local map turns with you, keeping its N marker toward north. Tap it to open the north-up street atlas. Press **M** or tap the map icon. Search by street, landmark, business or an outline number such as `#3227`. Use the zoom controls or mouse wheel, drag to pan and tap a clear point to visit. Gold dashes show municipal boundaries. Water, trees, walls and the outer edge of the level constrain movement. A tap inside an obstacle may move the visitor up to 20 m to find a safe landing. All visits are outdoors.

Open the field guide with **?** or the sliders icon. The graphics profile and saved position are local to the current browser and level. A saved position records east, north and heading. Returning puts you on foot. The optional fictional habitat is off by default. Dusk, the habitat layer and the sound switch reset when a new level opens.

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Walk or steer | W A S D | Left stick |
| Change heading or look around | Arrow keys to turn, drag to look | Drag the scene |
| Run or brake | Hold Shift | Hold Run or Brake |
| Get a car or step out | F | Drive or Walk |
| First person or follow, chase or cockpit | C | Camera |
| Nearby place notes | E | Read place notes |
| Sound | V | Speaker |
| Horn with sound on | B | Keyboard only |
| Map and level picker | M | Map |
| Hide or restore the HUD | H | Keyboard only |

## Navigation pack v1

The offline compiler in [nav-build.mjs](../game/nav-build.mjs) assembles Canton from its reviewed city inputs and explicit scene overrides. [Port Aurora](../author/harbor.py) is an original, local-coordinate level with its own road graph, plots, piles and waterline. To add another level, supply a matching manifest and the following two streams through [the pack builder](../build.mjs). The renderer and game do not need city-specific code.

* The navigation JSON contains a unique level ID, title, start pose, labeled spawns, roads, buildings, other obstacle rings, elevated decks, audio zones, water, parks, city limits and a circular extent. Coordinates are metres east and north. Poses append radians clockwise from north. Roads retain node IDs, polyline vertices, name and half-width. Buildings use stable IDs, outline rings and optional collision parts. Water, parks and limits use polygon arrays with an outer ring followed by any holes. Sound zones carry ID, position, radius in metres and type. The available types are park, water, rail and road. All sounds are synthesized on the device.
* The separate ground file contains square, row-major little-endian signed 16-bit samples starting at the northwest corner. The grid supplies west, north, width, scale in metres per increment and spacing in metres. The sampled southwest to northeast diagonal must match the authored terrain triangles. The elevation source hash in Canton’s grid metadata identifies the import source. The level’s ground descriptor identifies the packed binary itself.

Canton adds 132,322 stem disks to the authored polygons. Each five-byte record contains signed little-endian east and north values in 20 cm increments followed by a flag byte. Bits 0 and 1 add 10 cm to east and north respectively. Bits 2–7 hold radius in centimetres. The compiler applies the six historical placement edits and [three Wallace path adjustments](../packs/canton/stem-edits.json). Editing a visual tree position also requires updating its collision anchor. The inferred trunk radii do not model branches, foliage or actual tree dimensions.

The 518 additional [street shade trees](../packs/canton/shade-obstacles.json) are inferred landscaping. Each ten-sided trunk footprint enters the obstacle list once. The optional `canopies` field pairs its obstacle index with an illustrative crown radius in metres, estimated at twelve times the trunk radius. The local map and the zoomed street atlas use the same trunk center, so changing a placement updates both charts and collision in a single build. The 19 existing plantings at Jones Park and Opera House Plaza use their original collision footprints and the nominal species sizes in [orchard.py](../author/orchard.py). The 132,322 stems above exclude both sets of plantings.

[Navigation](../game/navigation.js) builds its own spatial indexes independently of visual tile residency. Walking uses a 28 cm radius and slides on blocked steps. Five overlapping disks approximate the moving car. Maximum speed is 24 m/s and integration intervals are at most 1/120 second behind the wheel. The road network permits crossing modeled water only within the road width and between segment endpoints. This is a simplified surface simulation. It does not model full bridge structures, suspension travel, railings, every decorative fixture or public access rights.

Run the offline checks from the atlas directory.

```sh
node --test tests/navigation.test.js tests/parks.test.js tests/instruments.test.js
```

The checks include matched tree markers and obstacles, the central square, West Chestnut drive, library approach, park paths, downtown-to-neighborhood trip, a thin collision barrier at speed, rejected malformed levels and heading-relative audio. [Browser checks](../tests/smoke.mjs) exercise the application separately.

### Camera controls
Drag to orbit a stationary walker. Start moving to face the view. In the car,
release the drag to ease back behind the vehicle. Scroll to change follow
distance or use the slider in the field guide. Press R, double-click the
scene or choose Reset camera in the guide to restore framing. The camera
pulls forward near walls and eases back when the view clears.
