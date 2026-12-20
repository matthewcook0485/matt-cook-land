# Canton High School grounds

The hand-traced controls in `author/schoolyard.py` follow USDA NAIP 2025 tile 65 in the Canton package, at about 0.75 m per pixel. They locate the North Main drop-off loop, south parking rows and planted dividers, the turnaround off North First Avenue, eastern paved apron, Linden service drive and paths toward the track. Four island openings retain the underlying terrain. No aerial imagery is embedded in the Blender file.

The two entrance landings follow the modeled doors on outline 1614. Paving is fitted to the existing road and sidewalk geometry and draped over USGS 3DEP terrain. Geometry alignment uses © OpenStreetMap contributors and Microsoft building footprints under ODbL 1.0. See [land](land.md) and [buildings](buildings.md) for provenance.

Row locations follow parked vehicles in the aerial. Stall counts and spacing, curb edges, painted crossings, joint patterns, materials, entrance bands and connections obscured by trees are inferred. The unmarked eastern lot has no assigned stalls. This scene adds ground surfaces only and does not change movement or collision.

Regenerate the four editable tile meshes in `scenes/schoolyard.blend` from the repository root with Blender 4.3.2.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton schoolyard
```
