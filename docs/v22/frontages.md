# Five streets around Jones Park

[Matched gameplay views](browser.md) · [First 50 decisions](../frontages.md) · [Complete decision records](../../cities/canton/frontage-review.json) · [Mesh audit](roof-check.json)

All **50 new exterior studies** are in the game on 50 distinct existing outlines. On Pine, look for the taupe house with a vented cross gable, white porch columns and dark shutters. On Third, the walks and planted beds break up the broad concrete frontage. Spruce has tight sidewalks and short approaches. The street network and building locations remain geographic. The fictional finishes, access paths and landscape design carry no claims about families, occupancy or ownership.

The set includes 48 residential designs and two smaller workshops. All 50 supplied façades were inferred. On 29 outlines, prior street studies in the game informed the window pattern, cladding or roof form. The remaining 21 use the handoff design and neighborhood cues. Every new roof, entry and garden is an interpretation. The earlier 41 adapted frontages on 38 outlines bring the combined total to **91 adaptations on 88 meshes**. The previous nine holds remain in the review record.

| Corridor | Adapted | Prior street studies | Street walks | Side drives | Lawn panels | Planted beds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| West Pine Street | 10 | 8 | 10 | 9 | 19 | 20 |
| South First Avenue | 10 | 7 | 10 | 8 | 19 | 20 |
| West Elm Street | 10 | 3 | 9 | 8 | 17 | 20 |
| North Third Avenue | 10 | 4 | 10 | 9 | 20 | 20 |
| West Spruce Street | 10 | 7 | 10 | 6 | 12 | 20 |

The rear workshop behind Elm has a separate short path into the garden. On the First Avenue block, the second workshop turns to Maple. Seven supplied detached structures already have their own city outlines. Their district models stay in place, with no additional bodies from the handoff. The design excludes supplied ground slabs, lot edges, raw source material and all interiors.

## Registration and collision

Blender 4.3.2 opened the five batches with automatic execution disabled. The importer compared the handoff inventory, specification and active Microsoft footprint IDs, then checked the named ground anchors, direction markers and wall loops. The bounding-box center corrections ranged from 0.568 to 1.301 m. The largest horizontal wall-vertex discrepancy **after** translation was 0.0347 m. These checks establish agreement with the existing game outlines only. A second intake produced identical [normalized parameters](../../cities/canton/frontages.json) and [collision rings](../../cities/canton/frontage-collision.json). Batch hashes identify the reviewed Blender files.

The new [exterior meshes](../../cities/canton/scenes/frontages.blend) contribute 79,897 triangles. The [ground layer](../../cities/canton/scenes/frontage_ground.blend) adds 25,924 triangles for the new features. Each street-facing walk joins the back of its modeled sidewalk, or the road margin where no sidewalk exists. Walks stay flush over the terrain triangles and meet the 97 additional solid porch and step regions. Two Spruce thresholds use shallow landings to leave the pedestrian way open.

The [saved-scene test](../../tools/check_frontage_scene.py) sampled the new roofs at 7,861 interior grid points, all covered. Three paired rays per entry checked the tread and paving. The 150 first-step rises ranged from 0.116 to 0.224 m across the grades. The [game test](../../tests/frontages.test.js) checks the active collision world along each approach at 10 cm intervals, verifies the blocking threshold and hashes each replacement inside its shipping tile. The original 2022 tile comparison remains specific to batches 01–05.

## Individual decisions

Eave heights are design values above the local approach datum. Ridge heights include the roof rise and exclude chimney caps. The source eave is the height read from the supplied wall loop. Heights are in metres. Each row replaces the existing district shell on that outline.

### West Pine Street

| Study | Outline | Source eave | Game eave | Game ridge | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| NE-06-01 | 3308 | 4.29 | 6.16 | 8.91 | A broad gallery and three second-floor sashes keep the rhythm on the south side of Pine. |
| NE-06-02 | 1814 | 3.43 | 6.63 | 10.09 | Retain the gray-green front, two dormers and high steps. Fit the rear stack to the new roof. |
| NE-06-03 | 5724 | 9.38 | 3.35 | 5.17 | Replace the 9.38 m eave with a low hipped bungalow and run the porch past the corner entrance. |
| NE-06-04 | 4113 | 8.21 | 4.18 | 6.81 | Cut the high prototype down to a cottage with an oxblood return and a small attic sash. |
| NE-06-05 | 6520 | 2.75 | 6.73 | 9.05 | Keep the paired windows and high blue gable. The labels conflict, so use the outline as the sole identity. |
| NE-06-06 | 5612 | 2.93 | 6.57 | 7.82 | Rebuild both front doors along one veranda beneath a low roof and retain a brick upper storey. |
| NE-06-07 | 4912 | 4.64 | 6.79 | 9.33 | A shared landing serves two entrances under a rust-colored roof. Keep the supplied dark-green shutters. |
| NE-06-08 | 1316 | 2.30 | 6.65 | 9.12 | Raise the low sample to the established two-storey brick silhouette. Stretch the porch across all three bays. |
| NE-06-09 | 244 | 11.62 | 3.85 | 7.00 | Reject the 11.62 m eave. Use a brick bungalow with a gable vent and rear chimney. |
| NE-06-10 | 601 | 2.44 | 3.20 | 5.21 | Carry the narrow gray frontage and paired shutters onto a low cottage with a sheltered entry. |

### South First Avenue

| Study | Outline | Source eave | Game eave | Game ridge | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| NE-07-01 | 6554 | 5.30 | 6.33 | 8.71 | Keep the gambrel and three upper lights above a triple window. Set the pediment off center. |
| NE-07-02 | 6703 | 3.12 | 3.50 | 4.72 | A shallow hip, picture window and tall side chimney distinguish the compact cream house. |
| NE-07-03 | 2748 | 4.26 | 6.18 | 8.64 | Run a longitudinal ridge above a sand-colored two-storey house and keep the offset landing. |
| NE-07-04 | 901 | 4.09 | 6.73 | 9.37 | Retain the projecting bay, deep steps and front gable. Omit the source yard and detached structure. |
| NE-07-05 | 2677 | 5.26 | 6.33 | 8.61 | Widen the entry shade and add matching upper sashes to the red-brick pair below. |
| NE-07-06 | 6350 | 4.28 | 6.42 | 8.99 | Preserve the mint siding, cross gable and raised railing on one continuous colonnade. |
| NE-07-07 | 3008 | 6.78 | 6.07 | 8.49 | Set the entrance under a narrow pediment beside dark shutters and cream cladding. |
| NE-07-08 | 6748 | 4.35 | 6.61 | 8.81 | Preserve the three-bay rhythm under a street-facing gable and carry the supplied stack above the ridge. |
| NE-07-09 | 204 | 6.94 | 6.59 | 9.03 | Keep a wide center landing with open balusters on pale siding and an upper double sash. |
| NE-07-10 | 3101 | 5.18 | 2.93 | 4.45 | The west approach is blocked by #3401. Turn the small yellow workshop toward Maple and lower its roof. |

### West Elm Street

| Study | Outline | Source eave | Game eave | Game ridge | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| NE-08-01 | 5539 | 2.81 | 3.68 | 5.25 | Preserve the shallow two-bay silhouette with a small porch gable and cap the end chimney. |
| NE-08-02 | 539 | 4.46 | 5.99 | 8.37 | Keep brick and green shutters. Make room for the upper sashes and align the porch to the door. |
| NE-08-03 | 1573 | 2.74 | 3.64 | 5.87 | Clip both roof planes to the L return. Retain four front lights beside a recessed-looking entrance. |
| NE-08-04 | 5088 | 3.09 | 3.54 | 5.47 | Give the long gray ranch a lower hip, teal six-pane entry and green shutters. |
| NE-08-05 | 1881 | 7.04 | 3.17 | 4.60 | #6290 already fronts Elm. Fit a white rear workshop with a low roof and short inward path. |
| NE-08-06 | 4948 | 3.30 | 3.41 | 5.76 | Fit the placeholder to the shorter front wall of the bent plan and keep the light frame finish. |
| NE-08-07 | 6392 | 6.26 | 6.16 | 8.31 | Keep the five-bay brick elevation and teal door. Clip the roof over the return and dress the window heads. |
| NE-08-08 | 2029 | 4.10 | 5.89 | 8.10 | The narrow lot gets a two-level gray house and a low projecting cap over the entry. |
| NE-08-09 | 1017 | 2.99 | 3.70 | 6.08 | Retain the long cream frontage, a chimney and three window groups under a shallow hip. |
| NE-08-10 | 1984 | 4.05 | 6.49 | 9.23 | Retain the olive cladding, projected bay and cream trim with a pitched entry canopy. |

### North Third Avenue

| Study | Outline | Source eave | Game eave | Game ridge | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| NE-09-01 | 2782 | 6.55 | 6.16 | 8.56 | Preserve the ivory clapboard and red foundation. Light the porch below the cross gable. |
| NE-09-02 | 1130 | 2.77 | 6.16 | 8.49 | Return to two storeys with a hip and central dormer over the column line. |
| NE-09-03 | 862 | 2.80 | 4.18 | 6.74 | Keep the brick base and paired sash in the dormer. Shift the porch to the mapped street edge. |
| NE-09-04 | 2010 | 3.82 | 3.65 | 5.62 | Retain blue-gray siding, three openings and a hipped single-storey form. |
| NE-09-05 | 4902 | 3.04 | 3.25 | 5.18 | Give the brick bungalow a light timber porch, pale trim and chimney cap. |
| NE-09-06 | 5007 | 2.49 | 6.70 | 9.16 | Restore two storeys above the deep setback. Follow all eight corners and preserve a low gray plinth. |
| NE-09-07 | 524 | 2.79 | 5.93 | 8.16 | Turn the pale yellow house toward Third and give the Locust return paired windows. |
| NE-09-08 | 790 | 2.81 | 6.18 | 8.58 | Turn the red-brick opening sequence toward Third and keep the lower sill clear of the side street. |
| NE-09-09 | 1279 | 3.62 | 3.83 | 6.23 | Keep the four light-gray bays and shift the porch from the side street to Third. |
| NE-09-10 | 969 | 3.30 | 3.37 | 5.59 | Rework the placeholder as a long cream ranch facing Third. Cut the roof back at both rear corners. |

### West Spruce Street

| Study | Outline | Source eave | Game eave | Game ridge | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| NE-10-01 | 801 | 2.30 | 3.68 | 6.11 | Raise the low eave to clear the porch and keep a pale yellow gable with a capped brick stack. |
| NE-10-02 | 4215 | 2.30 | 3.35 | 5.60 | Preserve the small centered pediment and three-bay cottage. Add a pale gable vent. |
| NE-10-03 | 4152 | 7.61 | 3.35 | 5.09 | Reject the 7.61 m eave. Keep a single floor and low side ridge with plain steps. |
| NE-10-04 | 5881 | 6.01 | 3.09 | 5.06 | Lower the two-level estimate to a brick cottage with a modest covered stoop. |
| NE-10-05 | 1722 | 3.48 | 4.18 | 7.11 | Complete the placeholder with an attic pair under a steep gray gable and a capped masonry chimney. |
| NE-10-06 | 5168 | 2.86 | 3.60 | 5.42 | Keep the narrow, deep cottage with the short light-colored front and an offset door. |
| NE-10-07 | 4115 | 3.56 | 3.71 | 5.58 | Resolve the placeholder with a stone-gray porch front, raised steps and white pediment. |
| NE-10-08 | 2160 | 2.61 | 6.68 | 9.12 | Retain two levels, dark shutters and contrasting door. Place the gable over the upper pair. |
| NE-10-09 | 6790 | 2.63 | 4.52 | 7.50 | Keep the triple attic light above the full-length porch and warm terracotta-colored roof. |
| NE-10-10 | 3965 | 3.30 | 6.16 | 8.81 | Complete the placeholder with a two-storey cross gable, picture window, gray-green siding and claret door. |


## Reproduce the checks

From the repository root, use Blender 4.3.2 and the pinned npm dependencies. Build the game from the saved scenes first.

```sh
npm run build
node --test tests/frontages.test.js tests/registry.test.js tests/buildings.test.js
python3 author/frontage_ground.py
python3 tools/check_registration.py cities/canton/buildings.json docs/v21/77.dat
blender -b -Y --factory-startup --python-exit-code 1 -P tools/check_frontage_scene.py -- cities/canton --save docs/v22/roof-check.json
```

To regenerate these two art layers from the normalized inputs, save any manual edits elsewhere first. Changing the assignment list also requires regenerating the district buildings so each outline has one owner. Rebuild the game after editing the scenes.

```sh
blender -b -Y --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton frontages frontage_ground
```

Sebastian supplied the exterior studies. The game uses Microsoft and OpenStreetMap-derived features under ODbL 1.0 and public USGS terrain. See [source and licensing notes](../../SOURCES.md).
