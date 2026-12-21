# West Chestnut and the street edges

Start at **−432 east, 78.5 north**, facing west (−1.57 radians). A timber pole and curved street lamp sit to the right. Walk west past the north driveway at −437.1 and the storm inlet at −444.28. The south edge has a pedestrian cut at −439.3 and a poured driveway at −447.5. Farther west the north side changes from an asphalt drive to a twin-strip run with a grass center. Elsewhere, inspect West Elm, West Pine, North Third and South Fourth. Detail density varies with street width, support for walks and the available width of the verge.

[Editable Blender scene](../packs/canton/scenes/verges.blend) · [Authoring recipe](../author/verges.py) · [Collision polygons](../packs/canton/verge-obstacles.json) · [Export test](../author/verges_check.py)

## What is modeled

* **Road edges.** The profile follows the existing offset polylines. A sloped gutter, aggregate face, chamfer, cap and back meet the terrain. A dark contact line sits at the toe. The upper edge drops near modeled approaches. Narrow gaps in detached verges receive a lower rolled lip. Fourteen rounded transitions extend the pavement into the inside corner between compatible detached walks. The castings use a darker recess and 11 bars across the opening. Existing attached-walk drains, custom square edges, fitted frontage edges and the dedicated library seam keep their own treatments.
* **West Chestnut.** On this block the new north curb runs from −525.6 to −384.0 east, where the existing library street scene begins. The south run extends to −303.6. Thirteen flared mouths descend from 151 to 68 mm above terrain. Three join existing access strips. Four short spur paths and six residential drives are inferred. Poured panels, parallel wheel strips, a bituminous finish, worn tire paths, soil margins and narrow control joints differentiate the entries. The detached walks keep their original grade. Nine iron throats add recessed openings, fasteners, cap plates and leaf drifts.
* **Overhead service.** Three editable mast prototypes share a tapered nine-sided timber shaft and braced crossarm. Variants add a transformer, bushings, metal bands, a curved lamp arm and a warm lens. Four paired strips per span approximate sagging cables from multiple viewing angles. Screen thickness is exaggerated. Clearances and construction are fictional. They are unsuitable for planning real utilities.
* **Small details.** Short bunches of mixed green and gold blades break up detached grass strips. Two arrangements of curled leaves vary in scale and placement near the gutter. These use near-field instances. Masts use the middle tier. The shared sun bake reads both.
* **Protection.** The author reads the existing Blender approach polygons, parking surfaces, access strips, walking paths, buildings, collision solids, edited tree stems and spawn points. Conservative exclusions leave some runs incomplete. Only masts become new collision solids. Curb changes are shallow visual offsets on top of the existing movement surface. Roads and driveway access retain the original gameplay grades.

## Extent and cost

The recipe considers 254 graph links, prioritizing named approaches and ordinary streets near the center. It uses existing captured street widths and the 20 m terrain surface. Its **33.22 km** of linear curb pieces count the sides separately, excluding the corner arcs. It does not establish the length of surveyed curbs or the number of real lamps.

| Saved detail | Count |
|---|---:|
| Curb pieces including arcs | 11,284 |
| Lowered runs away from the fitted West Chestnut block | 117 |
| Fitted West Chestnut openings | 13 |
| Added grates | 192 |
| Pole placements | 424 |
| Four-wire spans | 299 |
| Leaf clusters | 2,712 |
| Tufts | 2,190 |

The Blender 5.3.1 re-open check counted 137 meshes excluding placement lists and 170,493 static triangles. GEO1 dropped three triangles with zero area on the millimetre grid. The standalone compile wrote 170,490 static triangles and 5,326 placements in 69 occupied cells. Six prototypes use another 2,155 triangles once. Compressed GEO1 streams and shared prototypes totaled 2,013,265 bytes before combination with other layers, lighting or manifests. Use the final build for transfer and timing data.

The standalone export test takes 1,412 height samples, at 27 cm intervals with extra checks inside each cut and on both shoulders. Straight castings span the terrain mesh. Measured cap elevations range from 59 to 176 mm above terrain, including up to 25 mm of local difference at changes of slope. It checks a 17 cm allowance around the straight portions of all six inferred drives against mapped building outlines, stoop solids, utility masts and added shade trees. This test uses conservative rectangular bounds. It does not test the turn into a drive or certify private access.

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
