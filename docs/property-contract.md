# Property intake v1

Use this receiver profile for new whole-property packages. It preserves the current Redcrest, Canton High School and Batch 01 agreements. The exterior pilot is **3227, Parlin-Ingersoll Public Library, 205 W Chestnut St**. The historical Parlin Library on East Chestnut has a different ID. The present library's reading room remains a separate evidence decision.

The validator reads an unpacked, single-building delivery and two independent city inputs. It never imports code from the delivery, changes the active registry, places a property, grants access, or publishes anything. Keep the last accepted replacement intact throughout review.

## Pilot receiver

[Starter JSON](../cities/canton/library-starter.json) · [Current street controls](../cities/canton/library-seam.json) · [Approach diagram](library-seam.png) · [Walk and drive replay](library-route.md)

The starter follows control revision 2. The property edge has seven grade points. The adjoining two western drives and path are street checks only. The current building is an earlier location-based estimate. Check sign clearance at its south canopy and the apparent tree overlap with the paving when replacing it. Keep the reading room blocked until current public layout and rights can be substantiated. A property intake file cannot go directly into the production scenes directory. The compiler rejects unsplit tagged deliveries. Integration must reconcile collision, the outgoing outline and its visual LODs separately after approval.

## Get the frozen assignment

Use Python 3.11 or later and Blender 4.3.2 with bundled Python. No Python dependencies need installing. Set the paths below to a current private CSV export and an empty working directory outside the checkout.

```sh
python3 tools/validate_property.py --registry "$REGISTRY" \
  --site cities/canton/library-seam.json --starter 3227 > "$WORK/manifest.json"
```

This creates an intentionally incomplete starter. Keep the site controls and the CSV outside the delivery. The output includes the frozen IDs, assigned frontages, footprint hash when present, projection, anchors, sidewalk and terrain control points. Fill every missing measurement or review field from actual work. Keep unknowns explicit. The starter alone cannot pass inspection.

The UTF-8 CSV needs `city_id,district,tile,property_id,building_id,frontage_id,outline_id,footprint_version,owner,scope,status,accepted_revision`. Additional ledger columns are allowed. When present, `footprint_sha256` binds the geometry version. IDs are strings. Use one row per distinct frontage. A shared building keeps one owner, property, outline and revision. All its frontage IDs must appear in the sorted manifest list. One property may have several buildings. Do not use street addresses as keys. Superseded rows are excluded. Submission states are `reserved`, `modeling`, `asset QA` and `integration QA`. A blocked or disputed assignment must be resolved by the ledger owner. Supply a stable `asset_id`, a new `revision` and the previous accepted revision in `supersedes`, or null for the first delivery.

## Prepare a delivery

Keep only these regular files directly inside the package directory. Use short ASCII identifiers beginning with a letter or digit, followed by letters, digits, dots, underscores or hyphens. Leave optional scripts, private notes and reference-only images outside the package. The receiving profile rejects sidecar directories, links and undeclared files.

| File | Required contents |
| --- | --- |
| `manifest.json` | UTF-8 JSON generated from the starter, contract `mcl-property-1`. No duplicate keys. |
| `source.blend` | Editable, packed Blender 4.3.2 source. One static scene. Enable metric units at scale 1. Keep only deliverable meshes and two named anchor empties. |
| `exchange.glb` | One binary glTF 2.0 scene, embedded buffers and PNG/JPEG images, Y up. Include custom properties and apply modifiers for export. Use triangles, no compression, extensions, animations, sidecar resources or linked files. |
| Two or more PNG or JPEG previews | Measured renders from distinct comparison cameras. Reference material stays at its approved source. Review the matching cameras independently. |

For each file except the manifest, list `path`, actual `bytes` and lowercase SHA-256 `sha256` in `files`. Use `dependencies: []` for this self-contained interchange profile. The receiver hashes the exact manifest bytes separately. Preserve the saved Blender source. The GLB verifies interchange and never substitutes for the release geometry.

### Placement and geometry

1. Keep the generated `crs`, `orientation`, `scale`, `origin` and two labeled `anchors`. The local WGS84 azimuthal equidistant center is 40.556415° N, 90.034846° W. Game points are metres east, north and up, with Z equal to NAVD88 metres minus 200. The assignment tile is the archive tile. The stream tile is a separate city field.
2. Use relative transforms. For a point with game coordinates `[e,n,u]`, subtract `origin` componentwise to obtain Blender coordinates `[x,y,z]`. Native GLB stores `[x,z,-y]`. Each named anchor is an unparented plain empty with only translation. Preserve both names in the GLB. The validator checks the geographic projection, the raw GLB translations and both Blender reads independently. Do not rotate an already oriented file a second time.
3. Record the combined world-space visible `bounds` as minimum and maximum XYZ, including all visible levels of detail. Set `measured_size_m` to their difference. Use `source_estimate_m` for an independent earlier estimate or null if absent. Report evaluated `counts` across all exported meshes including proxies. Count triangles, distinct used material names and packed image textures. Triangulate before export if tessellation would otherwise change. Apply or bake unsupported modifiers into an editable delivery copy. The checked subset includes Bevel, Solidify, Mirror, Array, Subdivision, Triangulate and Weighted Normal with matching viewport and render enablement.
4. Every mesh has a unique object name equal to the manifest element `id`. Set Blender string custom property `mcl_tag` to `exterior`, `grounds`, `approved interior`, `trigger` or `collision`. Set `mcl_lod` to `near` or `far` for visible meshes. Omit the property for proxies and triggers and set their manifest `lod` to null. Keep every deliverable object visible for inspection. The city compiler must separate visual LODs, triggers and collision before activation. Each exterior LOD includes grounds and exterior geometry. Report visible triangle counts per level and reduce the far count. Actual destination budgets belong to the receiver.
5. In `seams` and `ground`, keep receiver coordinates and assign each `element` to the matching near mesh name. Include a vertex at each marked control point. The nine pilot seams belong to grounds. The ten grade samples describe digital alignment to city terrain. These are registration checks, with no implication of survey accuracy.
6. Each `collision` row names one separate axis-aligned, closed twelve-triangle box mesh by `id` with absolute game-space `bounds`. Combine multiple boxes as necessary. The validator tests all receiver-supplied solid and clear probes against the boxes with the receiver's clearance radius. Visually review the entire site for offsets, gaps and overlaps.

### Evidence, rights and access

Each `sources` record includes a stable ID, source title or citation, ISO date YYYY-MM-DD, license, `embedded` and `release_eligible` booleans. Distinguish historical evidence, contemporary observations and fictional elements in the citation. An observation-only source can be flagged false for both booleans. Embedding any part requires documented redistribution clearance. Every mesh record needs `source_ids`, its license, an affirmative release flag and one evidence value from `observed`, `measured`, `inferred`, `unknown`. Split elements when the evidence differs. Human review must check the actual content and ownership of geometry, materials, textures and previews.

The scopes `private exterior` and `public exterior` require an empty `doorways` list and exclude interior meshes and triggers. Never send a private floor plan, private layout, staff space or speculative room. A public room requires a separately reserved `eligible public interior` assignment, explicit receiver approval, accessible and documented public space, and suitable release rights. Set its interior element `access` to `public` and use observed or measured evidence. Each doorway names a distinct `id`, a trigger mesh in `trigger`, and game points `outside`, `inside`, `exit` and `camera`. The approach must lie inside the trigger bounds and every probe must clear collision. Actual entry, camera fit, recovery and streaming still require integration tests. Never activate access on a metadata check alone.

Provide a map and in-game `route` of named waypoints with `game` XYZ and clockwise `yaw` in radians from north. Each `comparisons` row names a view ID, `source_id`, render filename, game-space `eye` and `target`, positive `lens_mm` and a positive `measured_span_m`. Set `weakest_angle` to a comparison ID. Explain uncertainties in the evidence notes. The receiving reviewer compares the render to the authorized reference at matched framing, checks scale and the weakest view, then records the reviewed IDs. File signatures and camera metadata cannot establish visual accuracy.

## Receiver checks

```sh
python3 tools/validate_property.py "$PACKAGE" --registry "$REGISTRY" \
  --site "$TRUSTED_SITE" --report "$WORK/review-01.json"
python3 tests/test_property.py -v
```

Use `--blender` to specify a trusted 4.3.2 executable. The report must be a new path outside the package. Run the command from the trusted repository in a disposable restricted environment. The tool stages allowlisted data in a temporary directory, starts Blender offline with factory settings and auto-execution disabled, rejects linked content, text blocks and drivers, then reimports the GLB after clearing the scene. It compares object membership, tags, measured bounds, counts and oriented triangle coordinates rounded to 0.1 mm. That comparison precision is a numerical interchange check. It does not define acceptable field error. Blender records a saved file's 4.3 series. The exact 4.3.2 pin is checked on the inspecting executable. Disabling auto-execution is only one safeguard when parsing untrusted native files.

The [pilot controls](../cities/canton/library-seam.json) intentionally leave the final envelope and approvals pending. The receiver sets `bounds` and `bounds_tolerance_m` from independently reviewed placement. Review terrain contacts and all seams between probes. Retain the parallel source evidence and verify actual access, material rights, and the comparison imagery. When cleared, record `approved_sources` and `reviewed_comparisons` as ID arrays and bind `reviewed_manifest_sha256` to the exact reviewed bytes in a separate trusted control copy. For an eligible public room the city must also supply `approved_public_interior` and `approved_doorways`. Only the designated reviewer can set these independent controls. If provided, `budgets` specifies ceilings for `triangles`, `materials` and `textures`. Null leaves destination budgeting open pending pilot measurements.

The CLI returns exit 1 for blocked deliveries and reports the first structural failure or pending human reviews. A zero exit with `ready-for-integration-qa` only queues integration. Keep a record of the manifest, site and registry hashes. Before acceptance check one replacement per stable ID, roads, terrain, footprint seams, opening and sightlines, collision, a cold tile crossing, close and far views, lighting, audio and the phone-sized route against the accepted baseline. Record emulation separately from physical-device results. A passing package cannot approve itself or trigger a release.
