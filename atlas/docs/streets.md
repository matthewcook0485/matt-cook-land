# Street details and editable exterior layers

This pass fits new Blender meshes to saved Canton geometry. It preserves the original building outline IDs, street alignments, heights, porches, water, terrain and frontage studies. The household decorations, theatre fittings, merchant graphics, planting and road repairs are invented scenery. They add **zero documented property matches** to the fidelity score. They say nothing about a property's occupants, income, ownership or access.

## Walks to review

| Route | Look for | Authorship |
| --- | --- | --- |
| Jones Park, east toward the square | Bronze sunrise and Canton lettering above the first storefront, lights between the Opera House arch ribs, musical reliefs on both piers | Mounted to the existing arch and station lengths of the saved square |
| North Main, looking northwest from the street | Two-sided enamel film blade, lobby trim, brass stars, ticket wicket and grille | Complements the existing illuminated Majestic marquee, without an interior |
| West Elm, heading west from the square | Motor shop spandrels with hubcaps, alternate fabric and masonry detailing on two fishing shop returns, small serviceberries in timber-clad planters | Original signs and planting. The shops inherit fictional identities from the earlier trade scene |
| West Chestnut, West Pine, South First, West Elm, North Third and West Spruce | Measured sash proportions, under-eave ornament, chair placements on solid porches and varied planting | Thirteen accent selections in the [home recipe](../author/streets_homes.py) take priority over automatic combinations |
| South Fourth and the working east side | A sawtooth monitor and enamel graphics at Orbit Tool, separate rooftop blower groups at Midway Machine and Terra Freight, projecting pier lights | Fictional equipment and business identities |
| Beyond the center, including the lake | Window boxes, calibrated awnings, secondary return trim, utility boxes, painted downspouts, patch seams and windblown leaves | The lake and older center favor sheltered porches. The scene does not classify households |

## Scope and reuse

[The home scene](../packs/canton/scenes/streets_homes.blend) reads from the original authoring geometry at **authoring time only**. It measures rectangular glass, wall tops, eave undersides, porch slabs, doors and posts directly in each wall's coordinate system. The raw aerial imagery, reference images, parcels and source links are unnecessary for the browser. Generated placements remain editable as Blender point attributes. The renderer loads those saved points and shared meshes in the close tier.

Of 7,469 eligible residential, lake and shed meshes inspected, 7,419 accepted at least one fitting. This includes return-only treatments and 78 parents from the separate frontage scene. The unchanged source scenes retain the other exteriors. The [generation report](../packs/canton/streets_homes.json) records 636 combinations of recipe inputs across district, window style, porch preference, side finish and accent palette. Some candidates lack suitable attachment surfaces for all selections. This number measures recipe variety and cannot establish the number of visually distinct buildings. The original principal elevations and the newly fitted details contribute independently to the result.

The twelve shared prototypes serve 9,707 placements. There are 2,027 window boxes, 759 hanging baskets, 601 fabric hoods, 2,657 pendants, 247 chairs and 3,416 meter boxes. Sashes and return trim follow local widths and are individual meshes grouped by tile. Several small parts simplify or disappear in motion. The wall treatments use a limited palette, and adjacent buildings can share a combination. The artist can modify an individual saved placement or extend the per-outline overrides.

[The town scene](../packs/canton/scenes/streets_town.blend) adds 124 window graphics, 13 perpendicular shop signs, 212 workshop lights and hand-set landmark details. Its eight West Elm planters have independent [collision footprints](../packs/canton/street-obstacles.json). The older street scene supplies the existing crossings, traffic controls and gutters. The new surface pass cuts across the same terrain facets as the original road meshes. A saved generation [summary](../packs/canton/streets_town.json) counts the illustrative surface features. Their locations are artistic estimates.

## Repetition check

The [layout check](../tests/street_diversity.py) measures retained principal meshes before the added trim. It excludes 726 sheds and two elevations without qualifying rectangular lights. It compares the remaining 6,741 home meshes without using color, IDs or precise coordinates to make them appear distinct.

The test forms 4,546 pairs of nearby, similarly oriented front walls. Their midpoints are over 3 m and at most 42 m apart. The directions have dot product at least 0.96, with no more than 6.5 m separation normal to either facade. These are pairs by proximity, so a home may be counted more than once. The matching does not verify actual addresses.

| Comparison | Distinct patterns | Largest repeated group | Matching nearby pairs |
| --- | ---: | ---: | ---: |
| Ordered lower and upper lights, glazed doors, grouping and porch-cover class | 449 | 318 homes | 162 of 4,546 (3.56%) |
| Also include opening centers to 5% of frontage, dimensions to 25 cm and selected side window count | 2,447 | 92 homes | 26 of 4,546 (0.57%) |

[Saved results](streets-diversity.json) quantify visible layout repetition. The method can miss doors without rectangular glass and narrow or irregular windows. It groups spans over 1.55 m as wide windows and covers over 71% of wall width as full porches. The width threshold does not identify the actual window type. Similar silhouettes, color schemes, repeated trim or shared plants can make nearby buildings look alike even with different measurements. The comparisons describe the city model only.

## Editing and verification

Use [the pinned Blender toolchain](geometry.md). Open scenes with scripts disabled. Always preserve manual edits to the saved scenes and compare before replacing any file. Running the application build reads these scenes directly. It never runs the street generators. To regenerate a separate study, run these commands from the repository root.

```sh
study=$(mktemp -d)
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/streets.py -- --output "$study"
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/streets.py -- --verify --output "$study"
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/tests/street_assets.py
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/tests/street_diversity.py
```

The script accepts `--layer town` or `--layer homes` for an isolated pass. A home layer reads the original exterior scenes in [the archive](../../cities/canton/scenes) or the corresponding pack override. To register a reviewed study, keep the two Blender scenes in `atlas/packs/canton/scenes/` and their three JSON records one directory above. Replace the town scene and its obstacles together. Moving a chair off a protected porch or a fixture out into a path requires another collision review.

The [asset check](../tests/street_assets.py) reopens the registered scenes, verifies instance pivots against wall or porch geometry, checks that chairs have clearance inside an existing navigation obstacle, tests planter clearance and compiles both layers through the actual exporter in a temporary directory. It found 3.49 m minimum between the eight planters' corners and the nearest modeled road edge. It cannot establish every possible sightline, hidden overlap or real-world traffic condition.

| Standalone check | Result |
| --- | ---: |
| Saved static triangles | 734,804 |
| Shared prototype triangles | 2,129 |
| Full placement count | 9,707 |
| Occupied 240 m cells in the two added layers | 712 |
| Compressed GEO1 bytes in isolation, without manifests or lighting | 8,069,638 |

The standalone size uses the 40 m middle and 15 m near groups and is a diagnostic. Compression, lighting and batch boundaries change when these layers join the rest of the city.

## Porches, pediments and shop displays

The separate [joinery scene](../packs/canton/scenes/joinery.blend) takes its measurements from the saved exterior meshes. The [survey](../author/joinery_scan.py) inspected 7,876 mesh parents. Of these, 7,129 had a suitable wall, gable, porch or window for at least one new fitting. That count excludes the separate hand-set [retail and workshop ornament](../author/joinery_square.py). The same parent can also appear in the earlier street pass. These figures cannot be added together as a building count.

* West Chestnut receives individually chosen porch and window treatments. For a close walk, approach from the west near local east −580 m, north 78 m. Across the city, 3,886 porches receive details. The [model library](../author/joinery_models.py) includes paired sawn brackets, fluted columns with a brick or painted base, ironwork, spindle rails and lattice skirts. The 1,025 new entry pediments fit over selected shed-roof porches. Stair rails stay within the authored step strip.
* Window returns now have depth. 4,563 new shutter pairs have modeled slats and hinges. 128 upper windows have short projecting balconies. The gable treatment follows 5,844 triangular faces. On a subset of rectangular ridge roofs, a chimney sits between two measured opposing gables. The new crowns change the decorative skyline slightly. The original wall heights remain unchanged.
* Look east from Jones Park, then cross to North Main for the reverse view. Twelve bays receive new casting courses, keyed window hoods, medallions or shop displays, with selected striped awnings. Small shelf arrangements in 246 additional district shop windows sit in the shallow display space in front of the original opaque glass. Scenic lamps suggest warm light. The scene contains no accessible rooms, source photographs or private property information.

The [generation record](../packs/canton/joinery.json) tracks 247,898 static triangles, 2,165 shared triangles and 105,152 placements across 16 shared models. The [check](../tests/check_joinery.py) reopens the scene, checks for duplicate same-model anchors and distance to the authored walls or porches, verifies near-only instance export and compiles through the normal exporter. Its isolated compressed streams total 3,465,378 bytes before manifests and lighting. These tests cannot detect all intersections between small fittings. Lower detail settings simplify or hide some decorations.

To regenerate in a new directory and compare with the registered copy, use the pinned Blender installation from the earlier section.

```sh
study=$(mktemp -d)
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/joinery.py -- --output "$study"
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/tests/check_joinery.py -- "$study/joinery.blend"
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/tests/check_joinery.py
```

Preserve edited copies. After review, register the Blender file under `atlas/packs/canton/scenes/` and the associated report at `atlas/packs/canton/joinery.json`. Rendering uses the saved scene.

## Foundation gardens and side elevations

Start at **Chestnut utility lines** and look west. On the left, the brick bungalow on outline 2315 has a layered planting of roses, white flowers, yew and golden daisies. Farther along, the end wall of 6087 has dark shutters, a projecting belt course and warm eave blocks. The detached garage on 7884 gains wooden panel relief, iron fittings and a row of amber panes. The modeled ornament and flower palettes are original scenic choices. They do not verify a species, fence, wall finish or occupancy at a real address.

The [dooryard scene](../packs/canton/scenes/dooryard.blend) uses five [planting studies](../author/dooryard_art.py). Each combines an opaque core with overlapping sprays, folded hosta leaves and, on flowering varieties, individually modeled heads. The ground pass clips mulch and low edging against the terrain. The [placement recipe](../author/dooryard.py) excludes saved driveway and walk surfaces, road envelopes, step footprints, shade trees and scene obstacles, with extra space for the six new driveway approaches on Chestnut. Uneven ground or a tight lot can rule out a bed.

| Saved feature | Scope |
| --- | ---: |
| Yew, smoke bush, rose, snowball and daisy beds | 8,002 across 5,223 parent meshes |
| Decorative stones below ankle height | 24,831 |
| Post caps, iron straps and diagonal bracing | 674 existing fence runs |
| Side window shutter pairs | 17,209 |
| Side window weather hoods | 4,052 |
| Garage enhancements | 2,166 |
| Chestnut end walls with fitted trim | 82 |
| Saw cuts on saved concrete approaches | 82,985 segments |

Only the original screen runs carry fence collision. The new straps and finials remain on those screens. The soft foliage can be walked through. Decorative joint strips sit 4 mm above the saved concrete, follow its individual triangle slopes and add no raised slab. Their count refers to pieces after clipping. All 13 shared models occupy the near stream. Distance limits and graphics profiles affect which details are visible.

The [record](../packs/canton/dooryard.json) lists 31,429 placements and 526,650 static triangles. The [asset check](../tests/check_dooryard.py) compares transformed garden bounds to the reservations, measures the wall anchors, checks duplicates and invokes the shipping geometry compiler. A separate line-of-sight check uses the west-facing 16:9 chase camera and intervening building outlines within 60 m. This estimates geometric visibility only. View clipping, foreground trees, lighting and other render details need review in the game.

To rebuild a study from the saved exterior scenes and test both copies, run the following commands from the repository root.

```sh
study=$(mktemp -d)
"$BLENDER" -b --factory-startup --disable-autoexec -t 1 --python-exit-code 1 \
  -P atlas/author/dooryard.py -- --output "$study"
"$BLENDER" -b --factory-startup --disable-autoexec -t 1 --python-exit-code 1 \
  -P atlas/tests/check_dooryard.py -- "$study/dooryard.blend"
"$BLENDER" -b --factory-startup --disable-autoexec -t 1 --python-exit-code 1 \
  -P atlas/tests/check_dooryard.py
```

Before replacing a scene, compare manual edits in Blender. Register the reviewed scene under `atlas/packs/canton/scenes/` and save its JSON record under `atlas/packs/canton/`.

## Source limits

The West Chestnut sidewalk reaches the current Parlin-Ingersoll Library, outline 3227. Its ledger lists a 6.9 m height and a location reference. The [landmark check](fidelity-results.md) found a median absolute roof-height error of 2.81 m over 38 positive laser samples. These street layers preserve that unresolved civic massing. They do not confirm the library facade or open the building. The historic library is a different outline.

This pass adds [original exterior art](../author/streets_square.py). Lettering uses Blender's built-in font converted to mesh. Source geometry is the project's [v22 exterior archive](https://github.com/matthewcook0485/matt-cook-land/tree/45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4/cities/canton) and its documented [source register](../../SOURCES.md). Terrain uses USGS 3DEP. Street and outline data include US Census TIGER/Line, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and © [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints). The derived geographic database is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [source review](fidelity.md) for distribution terms. The repository preserves normalized inputs and transformations. No private reference photographs were read for this pass.
