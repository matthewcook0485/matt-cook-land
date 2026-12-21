# Canton street exteriors · release 21

Open **Map** and choose **West Chestnut porches**. Compare the paired windows and the low canopy with the pediment and darker siding next door. Head west along the sidewalk toward Avenue B and the library. The map also jumps to the shared East Chestnut façade, West Locust dormers, North Main storefronts, North Fourth and East Ash.

**41 of 50 submitted frontages changed on 38 mapped outlines.** Thirty-six received individual revisions. Five share two outlines. Three retained earlier geometry because the submitted main roof was to the rear, and six were blocked by evidence conflicts. No whole property, survey-verified entrance or new room is certified by this pass. The city inventory remains 6,801 municipal and 1,114 buffer outlines.

| Route | Changed frontages | Revised outlines | Frontages with new ground |
|---|---:|---:|---:|
| W Chestnut and Avenue B | 9/10 | 9 | 9 |
| W Locust | 7/10 | 6 | 5 |
| N Main | 7/10 | 7 | 7 |
| E Chestnut and N Fourth | 10/10 | 8 | 8 |
| E Ash | 8/10 | 8 | 5 |
| **Total** | **41/50** | **38** | **34** |

The [decision records](../cities/canton/frontage-review.json) include frontage edge anchors, supporting observations, evidence limits and unresolved ground. The [registration notes](v21/registration.md) link six marked aerials, the [roof comparison](v21/roof-comparison.json) and the 2022 height test. Read the reported medians with care. The earlier survey has partial coverage and the 2025 roof image cannot verify a street elevation. The largest remaining differences are on 23, 5879 and 6427 at 1.06–1.40 m. The rear join of 6992 is uncertain. Individual frontages on 4251 use one outer edge and a stepped profile. Tenant limits are inferred.

## What changed

The five supplied Blender files were opened with scripting disabled. Clean imports of the 50 interchange models matched the source mesh sets and triangle counts by material. The [intake checksums and diagnostics](../cities/canton/frontage-intake.csv) describe incoming geometry, including discarded pieces. The opening probe flagged 84 possible offsets over 20 cm in 16 submissions. Three wall spans differed from inventory by 6–7 cm. Those diagnostics guided refitting and do not establish accuracy.

The [Blender authoring tool](../author/frontages.py) extracts only approved exterior loops and detail profiles. It rebinds vertices to the Canton rings, combines shared outlines, refits openings to real wall edges and uses earlier evidence for supported features. Eleven of the revised frontages have exact prior photographic studies, including partial views. Three have location references only. Twenty-seven are inferred. Returns, rear faces, canopy shapes, finishes and shop openings remain estimates. The original higher-confidence exterior at 127 W Locust stays in the district library.

The [editable exterior scene](../cities/canton/scenes/frontages.blend) contains 38 selectable objects and 48,819 triangles. Their Blender coordinates are east, north and up in metres. The city origin is 40.556415° N, 90.034846° W, local WGS84 azimuthal equidistant, height in NAVD88 minus 200 m. In-game axes are east, up and south. Each active outline replaces its ordinary district mesh. The original body rings remain solid during streaming, with 40 [additional step and porch regions](../cities/canton/frontage-collision.json). The [reservations](../cities/canton/replacements.json) stay open for full property review.

The [ground layer](../cities/canton/scenes/frontage_ground.blend) traces ten driveways, four walks, thirteen paved areas and eleven lawns from public evidence. The [ground register](../cities/canton/frontage-ground.json) identifies each feature and 16 unchanged frontage entries. It also narrows three lanes and refines five curb and sidewalk segments. No county lot slabs, supplied ground surfaces, unapproved accessory buildings, raw reference archives or listing images enter the release. Photo links are for reference only. Microsoft and OpenStreetMap derivatives are under ODbL 1.0. See [credits](../SOURCES.md).

Daylight uses a common northwest direction, filtered sun shadows, a local contact field, a linear-light surface model and sky-dependent glazing. The contact field samples existing collision, terrain and vegetation near the viewer. Surface variation comes from original procedural materials. Subpixel trim drops out in successive area bands with distance. Software WebGL uses a reduced moving buffer and supersamples stationary views within a 2.1 megapixel limit. Neither a launch nor an accelerated replay establishes physical-device performance.

## Check the release

Build from the saved art with the pinned dependencies and Blender 4.3.2. The normalized [exterior recipe](../cities/canton/frontages.json) allows offline regeneration. Run these from the repository root. Save a copy of edited scenes before regenerating them.

```sh
npm ci
npm run check
python3 tests/test_property.py -v
python3 author/frontage_ground.py
python3 tools/check_registration.py cities/canton/buildings.json docs/v21/77.dat
blender -b -Y --factory-startup --python-exit-code 1 -P tools/check_frontage_scene.py -- cities/canton
MCL_SHOTS=.cache/v21 node tests/corridors.mjs
MCL_SHOTS=.cache/v21 node tests/corridors.mjs --mobile
MCL_PERF_OUT=.cache/v21 node tests/performance.mjs
MCL_PERF_OUT=.cache/v21 node tests/performance.mjs --mobile
```

To rebuild only these editable sources, run `blender -b -Y --factory-startup --python-exit-code 1 -P author/frontages.py` and `blender -b -Y --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton frontage_ground`. Regenerate the land layer too if alley widths change. Keep ordinary district objects and revised meshes mutually exclusive. The compiler rejects duplicate IDs. The tests check the exact packets, outline corners and camera approaches.

For an independent comparison, run both corridor tests first with `MCL_DIST` pointing to a build of [v20](https://github.com/matthewcook0485/matt-cook-land/tree/4ae10d5adfcda23602b419f33102c1150da6174d) and `MCL_SHOTS=.cache/v20`. Repeat on this build with `MCL_COMPARE=.cache/v20` and `MCL_SHOTS=.cache/v21`. Use `python3 tools/compare_views.py .cache/v20 .cache/v21 review.html` for the paired desktop views. Inspect the seams, shadow direction and retained features directly. A nonzero pixel difference only establishes a change.

## W Chestnut and Avenue B

| ID | Outcome | Submitted outline | Street evidence | Ground features | Decision |
|---|---|---:|---|---|---|
| NE-01-01 | Replaced | 26 | [Photo study](https://www.realtor.com/realestateandhomes-detail/33-N-Avenue-B_Canton_IL_61520_M82844-72605) | AveB.pediment | Match the west elevation. Preserve the raised pediment, brick base and green shutters. |
| NE-01-02 | Replaced | 2242 | Inferred | AveB.green | Use the west street side. Limit the model to the existing outline pending an eastern extension study. |
| NE-01-03 | Replaced | 4753 | Inferred | AveB.walk, AveB.green, AveB.greenNorth | Use the low eave fit. A two-storey interpretation exceeds the elevation samples. Keep existing 6212 as the only rear volume. |
| NE-01-04 | Replaced | 3574 | [Photo study](https://www.realtor.com/realestateandhomes-detail/60-N-Avenue-B_Canton_IL_61520_M82802-61554) | AveB.garage | Preserve the recessed garage, offset east door and broad picture window. |
| NE-01-05 | Blocked | 5576 | Prior inferred | Unchanged | The supplied address does not align with this candidate. Laser heights peak at 4 m, far below the proposed 10.4 m. Leave the previous low outline unchanged. |
| NE-01-06 | Replaced | 2869 | [Photo study](https://www.realtor.com/realestateandhomes-detail/120-W-Chestnut-St_Canton_IL_61520_M88504-65661) | Chestnut.east, Chestnut.lawn | Keep paired windows, scalloped hood and rails on the east return. The north porch remains approximate. |
| NE-01-07 | Replaced | 23 | [Photo study](https://www.realtor.com/realestateandhomes-detail/128-W-Chestnut-St_Canton_IL_61520_M85450-93978) | Chestnut.lawn | The 9.6 m median contradicts the low single-storey delivery. Preserve the two levels, brick base and columned right entry. |
| NE-01-08 | Replaced | 4146 | Inferred | Chestnut.north | Treat the return and long wing as one mapped exterior. |
| NE-01-09 | Replaced | 5879 | Inferred | Chestnut.side | Use the north edge and retain the steep existing roof fit. |
| NE-01-10 | Replaced | 5421 | [Photo study](https://www.realtor.com/realestateandhomes-detail/166-W-Chestnut-St_Canton_IL_61520_M86945-99344) | Chestnut.pickets, Chestnut.side, Chestnut.return, Chestnut.lawnWest, Chestnut.lawnEast | Keep the low ranch profile, shutter treatment, pickets and gabled return. |

## W Locust

| ID | Outcome | Submitted outline | Street evidence | Ground features | Decision |
|---|---|---:|---|---|---|
| NE-02-01 | Blocked | 2275 | [Location only](https://locations.jimmyjohns.com/il/canton/sandwiches-4034.html) | Unchanged | Keep 2275 suppressed. The 9 m proxy has no measured support. Existing 8005 represents the intended address. |
| NE-02-02 | Blocked | 1083 | [Photo study](https://www.dunkindonuts.com/locations/us/il/canton/59-w-locust-st/store-356396/) | Unchanged | No positive building grid nodes lie inside 1083. Hold the proposed shell and retain the existing address treatment at 8006. Review the older generic outline separately. |
| NE-02-03 | Replaced | 6319 | [Photo study](https://www.realtor.com/realestateandhomes-detail/111-W-Locust-St_Canton_IL_61520_M79395-62644) | Locust.tudor, Locust.lawn | Retain brick, stone arch, asymmetrical upper gable and side wing. |
| NE-02-04 | Replaced | 6427 | [Photo study](https://www.realtor.com/realestateandhomes-detail/121-W-Locust-St_Canton_IL_61520_M82837-64552) | Locust.west, Locust.lawn | Keep the four-sash dormer, slate blue cladding and oval-light door. |
| NE-02-05 | Retained | 1139 | [Photo study](https://www.realtor.com/realestateandhomes-detail/127-W-Locust-St_Canton_IL_61520_M82837-27286) | Unchanged | The delivered main outline 1139 is behind 7191. Their median roof samples are 3.4 and 7.2 m respectively. Preserve the photo-supported dormer and glazed porch on 7191. |
| NE-02-06 | Replaced | 351 | [Photo study](https://www.realtor.com/rentals/details/135-W-Locust-St_Canton_IL_61520_M82836-90020) | Locust.bungalow, Locust.verge | Keep the clapboards, dormer and full porch. The historical photo attribution has medium confidence. |
| NE-02-07 | Combined | 6992 | Inferred | Locust.bungalow, Locust.shared, Locust.westGreen | Use the eastern street bay of 6992. The two addresses run westward with increasing numbers, reversing the supplied half assignments. |
| NE-02-08 | Combined | 6992 | Inferred | Locust.bungalow, Locust.shared, Locust.westGreen | Use the west street bay of 6992. Avoid a second full footprint or a claim that the rear connection has been confirmed. |
| NE-02-09 | Replaced | 5455 | Inferred | Unchanged | Use the north edge and existing height envelope. The rear extent is approximate. |
| NE-02-10 | Replaced | 5966 | Inferred | Unchanged | Use the north edge. Only part of the older elevation grid resolves this roof. |

## N Main

| ID | Outcome | Submitted outline | Street evidence | Ground features | Decision |
|---|---|---:|---|---|---|
| NE-03-01 | Blocked | 1220 | Prior unresolved | Unchanged | Keep 1220 suppressed. Earlier positive laser samples do not establish continued presence. |
| NE-03-02 | Replaced | 3995 | [Photo study](https://locations.rentacenter.com/illinois/canton/230-n-main-st/) | Main.north | Preserve the existing photo-informed north service wall and burgundy end. Keep display windows inferred. |
| NE-03-03 | Replaced | 3076 | Inferred | Main.link | Use the long west edge facing Main and keep the narrower north projection. |
| NE-03-04 | Replaced | 2937 | Inferred | Spruce.lot, Spruce.forecourt | The flat 2022 fit supports the existing parapet height. |
| NE-03-05 | Replaced | 668 | [Location only](https://www.autozone.com/locations/il/canton/316-n-main.html) | Spruce.south | Preserve the existing retail frontage study. Signage and openings remain estimates. |
| NE-03-06 | Replaced | 1773 | Inferred | Spruce.forecourt | The west edge faces Main. Retain the low existing envelope. |
| NE-03-07 | Replaced | 4708 | [Location only](https://findadentist.ada.org/dentists-by-state/Illinois/Fulton/Canton) | Main.angled | Retain the existing office treatment and red roof edge. Tenant boundaries remain inferred. |
| NE-03-08 | Blocked | 3918 | Prior inferred | Unchanged | Older laser samples show partial support only. Keep the new exterior on hold and review the pre-existing outline separately. |
| NE-03-09 | Blocked | 665 | Prior inferred | Unchanged | The 2022 roof signal conflicts with newer photography. Hold the new exterior for a separate review of the old outline. |
| NE-03-10 | Replaced | 5300 | [Location only](https://www.rockvalleypt.com/locations/canton-illinois) | Main.angled | Retain the existing corner study. Commercial openings remain inferred. |

## E Chestnut and N Fourth

| ID | Outcome | Submitted outline | Street evidence | Ground features | Decision |
|---|---|---:|---|---|---|
| NE-04-01 | Combined | 4251 | Inferred | Chestnut.shared | Use the west frontage of one mapped row. Roof samples near the street give a median of 10 m. |
| NE-04-02 | Combined | 4251 | Inferred | Chestnut.shared | Use the middle frontage of 4251. The 8.3 m roof median does not locate a tenant boundary. |
| NE-04-03 | Combined | 4251 | Inferred | Chestnut.shared | Use the east frontage of 4251. The eastern roof sample median is 5.6 m. |
| NE-04-04 | Replaced | 4905 | Inferred | Chestnut.retail, Chestnut.corner | Model as one outline. The supplied frontage does not establish sole use of the building. |
| NE-04-05 | Replaced | 5748 | Inferred | Unchanged | Use only the northern street edge for this frontage. The higher northern zone is distinct from the lower southern arm. |
| NE-04-06 | Replaced | 3884 | [Photo study](https://www.realtor.com/realestateandhomes-detail/153-N-4th-Ave_Canton_IL_61520_M82548-08915) | Unchanged | Preserve upper left gable shutters and the white enclosed porch. |
| NE-04-07 | Replaced | 2143 | Inferred | Fourth.bend | Use the west-facing edge. The function of the set-back building is uncertain. |
| NE-04-08 | Replaced | 826 | [Photo study](https://www.realtor.com/realestateandhomes-detail/223-N-4th-Ave_Canton_IL_61520_M76785-74208) | Fourth.green | Keep the brick, tall left chimney, pale garage and broad glazing. The exact entrance is uncertain. |
| NE-04-09 | Replaced | 5838 | Inferred | Fourth.verge, Fourth.green | Retain the fitted hip and avoid duplicating rear outline 7892. |
| NE-04-10 | Replaced | 5292 | Inferred | Fourth.verge | Use the west face and the existing measured height fit. |

## E Ash

| ID | Outcome | Submitted outline | Street evidence | Ground features | Decision |
|---|---|---:|---|---|---|
| NE-05-01 | Replaced | 5011 | Inferred | Unchanged | Use the north edge and keep 6424 as a separate existing rear volume. |
| NE-05-02 | Replaced | 5114 | Inferred | Ash.court | Keep the two roof sections together and retain the existing higher eaves. |
| NE-05-03 | Replaced | 5956 | Inferred | Ash.corner | Retain the taller 7.05 m envelope. Sampled roof heights center on 7.4 m. |
| NE-05-04 | Replaced | 6950 | Inferred | Unchanged | Use the short north edge and existing height fit. |
| NE-05-05 | Replaced | 4477 | Inferred | Ash.north, Ash.walk | Keep the existing rear volume 5669 distinct. |
| NE-05-06 | Retained | 2234 | Prior inferred | Unchanged | The delivered main outline 2234 peaks at 4 m on the older grid. Reject the 11.01 m design. Keep the low rear structure and existing 4624 intact. |
| NE-05-07 | Replaced | 5198 | Inferred | Unchanged | Use the south frontage, independently of 4477. |
| NE-05-08 | Retained | 415 | Prior inferred | Unchanged | Only eight positive samples occur at 415 and none exceed 4 m. Reject the 15.32 m design and leave both outlines unchanged. |
| NE-05-09 | Replaced | 4552 | Inferred | Ash.east, Ash.west | Use the north frontage and retain the existing height fit. |
| NE-05-10 | Replaced | 3953 | Inferred | Ash.east | Use the northern street edge. Keep rear roof 5951 distinct. |
