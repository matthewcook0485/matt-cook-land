# Mature canopy

The [nursery override](../packs/canton/overrides/nursery.blend) has seven original mature broadleaf tree designs plus the six existing parked vehicles. Trees 0 through 3 serve streets, residential blocks and larger groves. Trees 4 through 6 are more detailed park specimens. Their species names identify design references. They do not constitute an inventory of actual species, dimensions or condition.

All placements retain their existing root positions, scale factors, heading and independent navigation radii. The park clearance edits in [the placement register](../packs/canton/stem-edits.json) remain separate. The trunks taper and curve through irregular rings. Branches have unequal forks and raised or drooping tips. Larger specimens add root buttresses, turning ridges, tertiary shoots and hanging branchlets. The original nominal tree remains about 12 m high. Projecting foliage can overhang the estimated canopy envelope. No parcel data informed the crowns.

The [cutout](../packs/canton/crown.webp) is a new 1,536 × 1,536 RGBA WebP. It contains overlapping twigs and five-lobed blades with veins, two differently lit halves and warmer tips. The colors modulate a model-specific ramp from shaded lower limbs to the outer crown. No photographs or generated concept pixels are included. A seed fixes the silhouette, including holes for sky and cast light. About 44% of texels survive a 0.4 alpha cutoff before mip filtering. Nonplanar leaf quads pitch, twist, and fold around the ends of the branches. The [sun bake](geometry.md) samples the same cutout as the renderer.

| Mesh family | Models | Triangles per mesh | Leaf fans per mesh |
|---|---:|---:|---:|
| General | 4 | 450 | 49 |
| Park | 3 | 1,954 | 203 |

These are high-detail mesh counts. The renderer can reduce woody geometry at distance. Far groves share a clustered representation. Repeated profiles can still be visible, particularly along planted rows. [The bounds register](../packs/canton/nursery.json) records exact local mesh bounds before instance scaling and leaf transparency.

## Reproduction

Use a new working directory, the pinned Blender release and Python 3.12 with Pillow 13 for optional texture authoring. The checked-in texture and Blender file suffice for normal offline packaging.

```sh
mkdir -p .cache/canopy-study
python3 atlas/author/crown.py .cache/canopy-study/crown.webp
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/orchard.py -- .cache/canopy-study
```

The authoring scripts refuse to replace a previous study. Inspect the new library with auto-execution disabled. Review and merge any manual mesh edits before promoting the study into the override. Rebuild both geometry and sunlight after changing a profile or alpha mask. The broadleaf cutout also supplies planted beds and accent foliage that share this material.
