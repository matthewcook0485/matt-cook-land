# Interior sets and fastback

Each venue occupies its own editable Blender scene. A game transition moves the visitor from the city grid to the local room frame. No photograph is embedded in these meshes. See the evidence and modeling notes for [Cup of Canton](inside-cup.md), [Majestic Theatre](inside-majestic.md), [Historic Depot](inside-depot.md), [Historic Parlin Library](inside-parlin.md), [Canton Harvester Inn](inside-harvester.md), and [Wesley United Methodist](inside-wesley.md).

The six visits span different dates. The early library and 2022 tea shop should not be read as current operating information. The title card in Cinema 2 is static. The musical instruments, model steam locomotive and café equipment trigger sound or text. Their controls are illustrative.

## Editing a room

Open `cities/canton/scenes/rooms_cup.blend` in Blender. Use Edit Mode and Select Linked to work on individual pieces of the set. Keep the mesh name `Room cup`. Additional mesh names beginning with `Room cup ` will export in the same chunk. After saving, run `npm run build` at the repository root to export the saved meshes.

The corresponding entry in [rooms.json](../rooms.json) keeps navigation available before that visual chunk loads. Positions use metres. The room runs from −width/2 to +width/2, and from zero to depth along +Y. Yaw angles are clockwise radians from +Y. Each door pairs an exterior landing and view angle with an interior landing and view angle. The exit is an interior threshold point. Each collision rectangle records minimum X, minimum Y, maximum X, maximum Y. Update these records whenever geometry changes affect clearances. A spot places an action label, descriptive text and sound cue in room coordinates.

To regenerate all six room sources and both vehicle views from the construction recipes, run the command below. It replaces the corresponding Blender files and room metadata, including any direct edits. Keep hand edits separately or translate them into [the authoring script](../../../author/rooms.py) before regeneration.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton rooms
node --test tests/rooms.test.js
```

The room authoring pass samples nearby surfaces with Blender's ray queries and darkens selected material colors. This approximate contact shading uses a fixed sample pattern and stays baked into the saved materials. It does not update when furniture moves in Edit Mode.

## Vehicle views

The two-door fastback is fictional. The outside view uses `rooms_car.blend`, and the driver view uses `rooms_cockpit.blend`. Both have the same origin, at ground level between the axles, and point along +Y. The driver’s eye is 0.35 m left, 0.23 m back and 1.21 m high. The mirrors, gauge needles, wheels and steering wheel are decorative. The parked version uses a simplified variant of the same model.
