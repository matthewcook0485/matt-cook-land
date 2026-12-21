# Mature canopy

The [nursery override](../packs/canton/overrides/nursery.blend) has seven original mature broadleaf tree designs plus the six existing parked vehicles. Trees 0 through 3 serve streets, residential blocks and larger groves. Trees 4 through 6 are more detailed park specimens. Their species names identify design references. They do not constitute an inventory of actual species, dimensions or condition.

The original placement layer retains its root positions, scale factors, heading and independent navigation radii. The park clearance edits in [the placement register](../packs/canton/stem-edits.json) remain separate. The trunks taper and curve through irregular rings. Branches have unequal forks and raised or drooping tips. Larger specimens add root buttresses, turning ridges, tertiary shoots and hanging branchlets. The original nominal tree remains about 12 m high. Projecting foliage can overhang the estimated canopy envelope. No parcel data informed the crowns.

The [cutout](../packs/canton/crown.webp) is a new 1,536 × 1,536 RGBA WebP. It contains overlapping twigs and five-lobed blades with veins, two differently lit halves and warmer tips. The colors modulate a model-specific ramp from shaded lower limbs to the outer crown. No photographs or generated concept pixels are included. A seed fixes the silhouette, including holes for sky and cast light. About 44% of texels survive a 0.4 alpha cutoff before mip filtering. Nonplanar leaf quads pitch, twist, and fold around the ends of the branches. The [sun bake](geometry.md) samples the same cutout as the renderer.

| Mesh family | Models | Triangles per mesh | Leaf fans per mesh |
|---|---:|---:|---:|
| General | 4 | 450 | 49 |
| Park | 3 | 1,954 | 203 |

These are high-detail mesh counts. The renderer can reduce woody geometry at distance. Far groves share a clustered representation. Repeated profiles can still be visible, particularly along planted rows. [The bounds register](../packs/canton/nursery.json) records exact local mesh bounds before instance scaling and leaf transparency.

## Inferred residential shade

The separate [shade scene](../packs/canton/scenes/shade.blend) adds 518 inferred trees across 154 cells. Twenty-seven follow irregular intervals on both sides of West Chestnut. The upright elm on its southern verge frames the westbound route. Most trees on the utility side sit behind the sidewalk. These placements are artistic choices and contribute no evidence of real-world tree coverage.

[The authoring script](../author/shade.py) checks the road and walk edges, paved approaches, existing stems, building footprints, registered obstacles and spawns. It projects a conservative disk around the outermost leaf vertex against the plan of the utility spans and mast arms. The closest such disk sits 0.44 m clear of the modeled utility geometry. This is a graphical check and carries no engineering or field safety meaning. The script also tests low branches and leaf edges against road and pedestrian headroom. Each tree has one [ten-sided trunk collider](../packs/canton/shade-obstacles.json) shared by navigation and the map.

At longer distances [the horizon](../engine/horizon.js) uses terrain elevation, the saved water triangles and approximate tree crowns sampled in 10 m cells. The sky and water use the same angular profile. Reflections include the distant wooded banks and sky. This approximation omits individual nearby buildings, boats and moving objects.

## Reproduction

Use a new working directory, the pinned Blender release and Python 3.12 with Pillow 13 for optional texture authoring. The checked-in texture and Blender file suffice for normal offline packaging.

```sh
mkdir -p .cache/canopy-study
python3 atlas/author/crown.py .cache/canopy-study/crown.webp
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/orchard.py -- .cache/canopy-study
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/shade.py -- --output .cache/canopy-study
```

The authoring scripts refuse to replace a previous study. Inspect the new library with auto-execution disabled. Review and merge any manual mesh edits before promoting the study into the override. Rebuild both geometry and sunlight after changing a profile or alpha mask. The broadleaf cutout also supplies planted beds and accent foliage that share this material.

The shade layout uses the committed nursery and verge scenes. After a full city export, verify every saved trunk anchor, collision ring, rotation and scale against the compiled placements.

```sh
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/shade.py -- --verify --geometry atlas/.cache/geometry
```
