# West Chestnut and the street edges

Start at **−432 east, 78.5 north**, facing west (−1.57 radians). A timber pole and curved street lamp sit to the right. Look along the wire spans, then approach the sidewalk to inspect the curb profiles, gutter grates and scatter. Elsewhere, inspect West Elm, West Pine, North Third and South Fourth. Detail density varies with street width, support for walks and the available width of the verge.

[Editable Blender scene](../packs/canton/scenes/verges.blend) · [Authoring recipe](../author/verges.py) · [Collision polygons](../packs/canton/verge-obstacles.json) · [Export test](../author/verges_check.py)

## What is modeled

* **Road edges.** The profile follows the existing offset polylines. A sloped gutter, aggregate face, chamfer, cap and back meet the terrain. The upper edge drops near modeled approaches. Fourteen rounded transitions extend the pavement into the inside corner between compatible detached walks. The castings use a darker recess and 11 bars across the opening. Existing attached-walk drains, custom square edges, fitted frontage edges and the dedicated library seam keep their own treatments.
* **Overhead service.** Three editable mast prototypes share a tapered nine-sided timber shaft and braced crossarm. Variants add a transformer, bushings, metal bands, a curved lamp arm and a warm lens. Four paired strips per span approximate sagging cables from multiple viewing angles. Screen thickness is exaggerated. Clearances and construction are fictional. They are unsuitable for planning real utilities.
* **Small details.** Short bunches of mixed green and gold blades break up detached grass strips. Two arrangements of curled leaves vary in scale and placement near the gutter. These use near-field instances. Masts use the middle tier. The shared sun bake reads both.
* **Protection.** The author reads the existing Blender approach polygons, parking surfaces, access strips, walking paths, buildings, collision solids, edited tree stems and spawn points. Conservative exclusions leave some runs incomplete. Only masts become new collision solids. Curb changes are shallow visual offsets on top of the existing movement surface. Roads and driveway access retain the original gameplay grades.

## Extent and cost

The recipe considers 254 graph links, prioritizing named approaches and ordinary streets near the center. It uses existing captured street widths and the 20 m terrain surface. Its **32.45 km** of linear curb pieces count the sides separately, excluding the corner arcs. It does not establish the length of surveyed curbs or the number of real lamps.

| Saved detail | Count |
|---|---:|
| Curb pieces including arcs | 10,960 |
| Added grates | 154 |
| Pole placements | 424 |
| Four-wire spans | 299 |
| Leaf clusters | 2,620 |
| Tufts | 2,026 |

The Blender 5.3.1 re-open check counted 137 meshes excluding placement lists and 138,509 static triangles. GEO1 dropped two triangles with zero area on the millimetre grid. The standalone compile wrote 138,507 static triangles and 5,070 placements in 69 occupied cells. Six prototypes use another 2,155 triangles once. Compressed GEO1 streams and shared prototypes totaled 1,670,577 bytes before combination with other layers, lighting or manifests. Use the final build for transfer and timing data.

The check also matches every saved pole anchor against one octagonal 0.211 m collision ring within a millimetre. A separate navigation probe found no occupied or wet pole positions before integration and no unobstructed pole centers after integration. All 424 were outside the nearest road half-width plus 0.32 m. The checks do not certify every view or real-world access.

## Editing

Run from the repository root with the pinned [Blender executable](blender.md). A normal game build reads the saved scene without regenerating it.

```sh
"$BLENDER" -b -Y -t 2 --factory-startup --python-exit-code 1 -P atlas/author/verges_check.py

# Only when authoring a replacement
stage=$(mktemp -d)
"$BLENDER" -b -Y -t 2 --factory-startup --python-exit-code 1 -P atlas/author/verges.py -- --output "$stage"
```

Inspect the staged scene before replacing any saved edits. Move a mast by editing its placement point, adjusting the cable ends and updating its matching collision ring. Keep the new scene and obstacle data together. Rebuild the city, run the export check and navigation tests, then walk the affected block. The 424-pole guard detects a changed population and should be reviewed when authoring a different layout.

## Sources and limits

Street geometry comes from the [registered road data](../../cities/canton/land.md), including Census TIGER/Line 2026 links, USDA NAIP 2025 width studies, USGS 3DEP terrain and the [game's authored access paths](../../cities/canton/yards.md). [Data credits and terms](fidelity.md) include © Microsoft and © OpenStreetMap contributors under ODbL 1.0. The geometric accents and apparent utility network are original artistic interpretations. No concept image, private photograph, county boundary or private interior appears in this layer. These additions contribute no new real-world matches to the evidence score.
