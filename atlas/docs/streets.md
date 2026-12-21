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
```

The script accepts `--layer town` or `--layer homes` for an isolated pass. A home layer reads the original exterior scenes in [the archive](../../cities/canton/scenes) or the corresponding pack override. To register a reviewed study, keep the two Blender scenes in `atlas/packs/canton/scenes/` and their three JSON records one directory above. Replace the town scene and its obstacles together. Moving a chair off a protected porch or a fixture out into a path requires another collision review.

The [asset check](../tests/street_assets.py) reopens the registered scenes, verifies instance pivots against wall or porch geometry, checks that chairs have clearance inside an existing navigation obstacle, tests planter clearance and compiles both layers through the actual exporter in a temporary directory. It found 3.49 m minimum between the eight planters' corners and the nearest modeled road edge. It cannot establish every possible sightline, hidden overlap or real-world traffic condition.

| Standalone check | Result |
| --- | ---: |
| Saved static triangles | 734,804 |
| Shared prototype triangles | 2,129 |
| Full placement count | 9,707 |
| Occupied 240 m cells in the two added layers | 712 |
| Compressed GEO1 bytes in isolation, without manifests or lighting | 7,890,565 |

The standalone size is a diagnostic. Compression, lighting and batch boundaries change when these layers join the rest of the city.

## Source limits

The [art recipes](../author/streets_square.py) and signs are original. Lettering uses Blender's built-in font converted to mesh. Source geometry is the project's [v22 exterior archive](https://github.com/matthewcook0485/matt-cook-land/tree/45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4/cities/canton) and its documented [source register](../../SOURCES.md). Terrain uses USGS 3DEP. Street and outline data include US Census TIGER/Line, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and © [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The repository preserves normalized inputs and transformations. No private reference photographs were read for this pass.
