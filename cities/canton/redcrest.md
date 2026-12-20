# Redcrest, 345 W Elm Street

Sebastian contributed the U.G. Orendorff House as an original exterior study. The Blender source for this release is [redcrest.blend](scenes/redcrest.blend). The [exchange file](inputs/redcrest.glb) is the regeneration input. The web build reopens the saved Blender scene and creates a new single-mesh GLB. The ordinary district no longer contains an extra copy of outline **1946**. The mapped collision polygon stays in memory even before the textured mesh arrives. There is no playable interior at this address.

## Evidence and uncertainty

The contributor used the 13 HABS measured sheets for the plans, gables, sunroom, tower, porte-cochère, two chimneys, dormers, raised terrace, bay windows and entrance. The [Library of Congress catalog](https://www.loc.gov/pictures/item/il0896/) uses identifier il0896. The [drawing gallery](https://www.loc.gov/resource/hhh.il0896.sheet?st=gallery) and [Illinois recordation register](https://dnrhistoric.illinois.gov/preserve/recordation/fulton_county.html) identify survey HABS IL-1209. The project treats the drawing set as reference material. The modeled appearance combines the study of the 2000 drawings with later aerial evidence. There is no color street photograph in this handoff.

The scene has a reddish shingle roof, brick, buff stucco, wood trim, light stone and leaded glass. The contributor reports using 2019 USDA imagery for roof color. Our 2025 NAIP check of tile 76 supports an east–west ridge and muted red tone. A 2022 USGS 3DEP check found building heights at 161 of 191 interior sample locations, with a 10 m median and 12.2 m maximum. Older airborne observations and a roof silhouette cannot certify present wall positions, paint colors or current height. Secondary window spacing, leaded pattern, valleys, porch glazing and texture scale were simplified. The earlier 4.76 m height estimate is retained in the source ledger for comparison. Outbuildings have separate records.

Visual QA exposed reversed pitches on the two front gables, both north dormers and the stair tower. Opposed panels rose away from each other. The integration recipe reverses those local pitches, aligns the four braces with the facade and brings glazing and muntins 25 mm forward past the solid backing. The check now tests every paired slope in the saved scene. Street-facing colors include a modeled allowance for indirect daylight.

All six embedded texture images and the mesh are original work supplied for this project. No archival photos, drawings, private parcel data or contributor scripts are packaged. The linked mapping evidence retains the [city data terms](../../SOURCES.md). The Microsoft identifier is 023111111-19467, also found in the alternate extract as 2082846.

## Alignment

The WGS84 azimuthal equidistant grid has origin 40.556415 N, 90.034846 W. The supplied southwest anchor at 40.556035 N, 90.042987 W projects to (−689.51984, −42.16538) m. This agrees with the local mapped bounding box minimum (−689.52, −42.17) to a centimetre. The independent centroid anchor at 40.556131 N, 90.042796 W projects to (−673.34172, −31.50650) m. The [recipe](../../author/redcrest.py) sets the building datum to the terrain elevation there, −3.071 m relative to the city height reference. These projections supersede the approximate distances in the handoff.

The door at (−670.120, −38.615) m faces south toward W Elm, whose centerline is near north −77.74 m. The stair tower is behind it to the north. We measured local bounds in Blender of X −0.30 to 31.55, Y 0.65 to 19.60, Z −0.30 to 13.0755 m. The lower Y bound differs from the contributor's 0.51 m. We retained the actual mesh. Roof eaves and porch edges do not define the collision boundary. The merged map polygon conservatively closes the covered drive.

## Validated contributor workflow

The integration machine uses Blender **4.3.2** with its bundled glTF add-on, Python and NumPy. The supplied 5.3.1 Blender file could not be opened directly here. The supplied self-contained GLB imported with 368 editable objects. The integration process used the standard importer without an extra axis flip or a scale correction. The contributor's script was not executed. Keep your original editable source and supply a self-contained GLB when your native format is newer than the integration environment.

- Use metres. In Blender orient X east, Y north and Z up. In the Y-up GLB, X is east, Y up and Z south. Record a ground anchor, another check point, the facade direction and the source of the measurements.
- Export glTF 2.0 binary with Y Up, UVs and normals enabled and materials exported. Embed images. Disable animations and Draco. The integration test uses automatic image format and no external URIs. No mesh compression decoder is required.
- The exporter accepts retained node transforms. Apply or convert desired modifiers to actual mesh geometry before delivery. The tested static export uses Apply Modifiers off. It multiplies the evaluated world matrix into each mesh once, subtracts the local anchor, resets transforms in the temporary export scene, then joins the selected meshes. The saved production scene remains editable.
- A round trip through Blender confirmed one mesh, 4,465 triangles, 12 material slots and six packed texture images. Repeated names have distinct material settings. The production export preserves those distinctions. Two exports from the same source had identical bytes. Run the check after building with `blender -b -Y --factory-startup --python-exit-code 1 -P tests/detail_scene.py`.

An artist supplying assets needs a modeling program with compatible glTF export. The tested game build additionally uses Node 24.22.3, npm 11.19.1, Three.js 0.180.0 and esbuild 0.25.10. Only the browser tests require Playwright Core 1.62.1 and Chromium 156.0.8078.79. The GLB input’s SHA-256 is `48d9e1f78c485d459d771a3da4080d41093daaf93fe29d2bc53edb8c0b842a84`.

## Separate 4.3.2 handoff

The subsequent native 4.3.2 copy and its GLB were checked separately in clean sessions with script auto-execution disabled. They describe a different model from the six-image contribution used in this release. Both have 505 meshes, 6,172 triangles, four packed or embedded images, a center origin and approximate dimensions of 35.95 × 20.84 × 11.85 m. The named southwest and northeast anchors are (−15.75, −5.80, 0) and (+15.75, +5.80, 0) m, with the front door at (1.20, −6.75, 1.85). Its GLB SHA-256 is `2d25c895a1c76c2c4d841ee422403725380b9b0816a01b647fafa23d3285fd17`. Reusing the southwest offset on this centered geometry would displace the house. The release retains the verified southwest-anchored model and its local roof and window corrections. No second model is drawn.
