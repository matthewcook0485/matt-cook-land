# Blender production notes

[Artist handoff and working sample](artist.md) · [Editable city and compiler](geometry.md) · [Migration measurements](blender-comparison.json) · [Greenway inventory](../packs/canton/greenway.json)

## Verified toolchain

On 21 December 2026 the [release index](https://www.blender.org/download/releases/) identified Blender 5.3 as stable. The direct download host returned HTTP 403 in the build environment. Two [official mirrors](https://projects.blender.org/infrastructure/mirror/wiki) listed 5.3.1 and served identical SHA-256 files. The Linux x86-64 archive downloaded from [Berkeley OCF](https://mirrors.ocf.berkeley.edu/blender/release/Blender5.3/) matched the [Clarkson checksum](https://mirror.clarkson.edu/blender/release/Blender5.3/blender-5.3.1.sha256). The installed executable reported **5.3.1**, cycle `release`, branch `blender-v5.3-release`, build `6dba84d904e6` dated 8 December 2026. [The installer](../author/blender-install.sh) pins the Linux archive digest below. Other platforms require their corresponding official build.

```text
32949925325bb85ee4273ea4c05841aa7abad81c5549c1543409f6824bc182fe  blender-5.3.1-linux-x64.tar.xz
```

Run from the repository root with a writable user cache. After installation the authoring and export commands below work offline. Automatic execution is disabled on every load.

```sh
sh atlas/author/blender-install.sh .cache
export BLENDER="$PWD/.cache/blender-5.3.1-linux-x64/blender"
# Only needed to reproduce the migration comparison
export BASELINE=/usr/bin/blender  # 4.3.2 on the comparison host
work=$(mktemp -d)
for app in "$BASELINE" "$BLENDER"; do
  "$app" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
    -P atlas/author/blender-migration.py -- "$work"
done
cat "$work/comparison.json"
```

## Preserving the authored artwork

The [migration check](../author/blender-migration.py) pins the v22 Redcrest and Matt input hashes, writes new files under an empty staging directory and reopens the migrated copies. The v22 repository and authoring tools remain the rollback for these inputs. The comparison uses the v22 exporter in 4.3.2 and the Atlas exporter in 5.3.1. It compares geometry and materials without depending on native Blender save-file byte order.

| Check | 4.3.2 and 5.3.1 result |
|---|---|
| Redcrest position | Southwest anchor (−689.51984, −42.16538, −3.07084) m. Door (−670.11981, −38.61538, −1.22084) m. World bounds and origin digests matched. |
| Redcrest scene | 368 meshes, 8,929 vertices, 4,465 triangles, six packed images. Per-face slot assignments and material names matched. No modifiers or animation. |
| Runtime Redcrest | 4,465 triangles, 12 materials, six embedded images. Removing the exporter name from GLB JSON produced identical canonical JSON and binary payload hashes. The original files differed only in two bytes of that version string. |
| [Editable Matt](../author/character/matt.blend) | 11 meshes and armature modifiers, 23 joints, seven packed images and 32,356 triangles. Every origin, slot assignment, action range and modifier digest matched. Five samples per Idle, Run and Walk action gave a maximum joint matrix difference of zero. This is a sampled comparison. |
| Runtime Matt | The production pack keeps the approved [animated GLB](../../src/matt.glb) byte-for-byte. The editable scene derives from that public export. It contains a rig helper excluded from rendering. No private photographs or new likeness sources entered the pipeline. |

The editable scene uses the original **30 fps** timeline. At Blender’s 24 fps default, a test export rounded the Walk ending to 1.0833 seconds. The [staging exporter](../author/blender-actor.py) now matches the approved clip boundaries exactly. Every track begins at frame 1. Idle ends at 91, Run at 21 and Walk at 33. The stage check compares joint names, timing, skinning, material triangle counts and image count. It does not assert identical sampled motion after GLB re-export. The production build retains the approved animation data.

```sh
stage=$(mktemp -d)
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/blender-actor.py -- atlas/author/character/matt.blend "$stage/matt-preview.glb"
```

For future character edits, save a separate working file and increment its asset revision. Preserve the named actions and root transform. Run the exporter against the working file and a new staging target. Verify it in Babylon, review animation and materials, then change the pinned input and comparison evidence together. Regenerating the source scene is unnecessary for a release build.

## Parks, walkways and collision

[Greenway](../packs/canton/scenes/greenway.blend) extends the original parks with original scenic details. The copper [weathervane](../packs/canton/scenes/jones-finial.blend) sits on the Jones Park gazebo. Festoon lights hang inside the eight arches. Three park tables have checkerboards. A diagrammatic map and book box face the walk. The 17 existing approaches receive fixtures chosen for their use, including painted lending boxes, two-height drinking fountains, flip scoreboards or cedar boating racks with floats. These are fictional amenities. They provide no evidence of actual park services or safety equipment.

[Collision rings](../packs/canton/park-obstacles.json) are separate from the meshes. Nineteen fixtures block movement. The overhead and tabletop work adds no duplicate ground obstacles. The placement study excludes roads, buildings, water, trees, walking lines, spawn points and known obstacles, then probes existing park geometry around each proposed fixture. The South playground fountain was moved along the path to leave standing room beside a bench. Three [estimated tree positions](../packs/canton/stem-edits.json) overlapped the Wallace walking loop after adding trunk collision. The [placement override](../packs/canton/overrides/life_-1_+0.blend) moves each about 2.5 m east and slightly south. The original 7,834 stems in this placement file retain their count, scales and rotations. The game reads the same edits into its independent navigation data.

Generate optional source studies only to an empty staging folder. The [park recipe](../author/blender-parks.py) and [tree recipe](../author/blender-stems.py) do not replace any checked-in artwork. Review diffs by asset ID. Preserve approved manual changes in the saved scenes. The standard build uses only approved sources.

```sh
stage=$(mktemp -d)
for study in parks stems; do
  "$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
    -P "atlas/author/blender-$study.py" -- "$stage/$study"
done
# After a full city build
node --test atlas/tests/parks.test.js
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/tests/blender-scenes.py -- atlas/.cache/geometry
```

The [walking test](../tests/parks.test.js) checks 12,747 positions on 22 lines, approach clearance and stops against the 19 fixtures. The [saved-scene check](../tests/blender-scenes.py) compares the additional park triangles by full millimetre coordinates, color and material against their exported cells, accounts for multiplicity and checks the revised stem placements, character and landmark. Millimetre rounding collapses 14 small triangles out of 33,996 across 22 new park meshes. The additive streams retain 33,982 in 17 cells.

## Jones gardens and Canton lakefront

The additional [gardens scene](../packs/canton/scenes/gardens.blend) adds new design work at walking height. It follows the concepts’ use of layered plant silhouettes, warm wood and ironwork. The artwork is modeled from scratch. The gazebo retains its geometry and registration, with new corbels, post collars and an open spindle band. Twelve existing benches gain scrollwork and fasteners. Staggered hydrangeas, coneflowers and folded leaves occupy the planted edges. No second bench replaces a Jones Park seat.

At the north shore viewpoint the water edge and road locations follow the city data. A fictional gravel lookout has three hardwood seats, three additional ornamental trees, a slatted litter bin and timber rails. These use [14 separate collision polygons](../packs/canton/lake-obstacles.json). A 23.9 m promenade check probes three lines across the walking surface every 10 cm. The lookout does not imply a real facility, right of way or new lakeside road.

The original dock geometry at Sebree and the marina determines the plank endpoints and the height of each section. Existing pile positions receive timber sleeves, wrapped line and mooring cleats. The Lakeland pier receives slats, rail infill and caps. These details do not change the old water limits or confer access across the water. Wet margins, stones, lilies, sedges and yellow flowers follow selected bank segments. Grade still comes from the city grid, including the approximate water level.

The [inventory](../packs/canton/gardens.json) separates 100,235 added static triangles from six shared prototypes and 923 garden placements. The three ornamental trees share the established tree library. The [authoring recipe](../author/blender-gardens.py) can be run with the same staging command as the park recipe above, using `gardens` as the study name. The [saved-scene test](../tests/blender-scenes.py) checks the scene digest, shared models, placement counts per cell and ornamental tree locations.

## Player sedan and original fastback

The [sedan](../packs/canton/overrides/rooms_car.blend) is a fictional, unbranded four-door vehicle. A continuous panel mesh follows the wheel cutouts and rounded shoulder stations. Separate objects carry the alloy wheels, curved glazing, doors, lighting and trim. The [driver view](../packs/canton/overrides/rooms_cockpit.blend) uses the original geometry with the hood, pillars and mirrors painted to match. The nose points along local +Y, +X is right and +Z is up. The ground origin and the axles at −1.34 and +1.36 m preserve the existing rig. Wheels and lamp strips are static geometry. Speed remains in the HUD.

Both vehicles use the established single exterior stream and separate cockpit stream. The alternate is selected at build time. The [original fastback](../../cities/canton/scenes/rooms_car.blend) and [original cockpit](../../cities/canton/scenes/rooms_cockpit.blend) remain unchanged. To prepare either a new study or a separate original-car build, use the commands below from the repository root. The normal build takes the checked-in sedan overrides.

| Vehicle stream | Compiled triangles | Compressed bytes | SHA-256 prefix |
|---|---:|---:|---|
| Sedan exterior | 19,372 | 193,657 | `1a701e630054de02e8e04462` |
| Repainted cockpit | 4,381 | 37,124 | `6823ae0bdf9d393c10d46d52` |

```sh
stage=$(mktemp -d)
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/blender-sedan.py -- "$stage/study"
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/tests/blender-vehicles.py -- --stage "$stage/study"
# Compare the current production build against both editable variants
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/tests/blender-vehicles.py -- atlas/.cache/geometry
# Optional alternate city export with the original fastback and cockpit
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/export.py -- --classic-car --dest "$stage/classic"
```

The [vehicle check](../tests/blender-vehicles.py) runs the production mesh compiler for each choice in a temporary folder. It compares bounds, origin, light direction, artist metadata and every cockpit vertex. With a build folder it also verifies the selected scene hashes and exact runtime asset bytes.
