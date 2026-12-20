# Canton High School at 1001 N Main Street

The supplied exterior model at its nominal location would span Linden Street. The three large blocks of the supplied model cover just 5 positive building nodes among 1,938 interior nodes. Of those 1,938, only 11 fall in the source polygon. The model retains the registered wings and adapts the contributed openings to them.

## Position and records

- The city uses east and north in metres on the WGS84 azimuthal equidistant projection centered at 40.556415°N, 90.034846°W. WGS84 geodesic inverse distance times the sine and cosine of the forward azimuth gives the local coordinates.
- The supplied southwest anchor at 40.56937°N, 90.03533°W maps to (−40.9853, 1438.5942), beside the northwest tip of the school. The supplied center at 40.56957°N, 90.03463°W maps to (18.2909, 1460.8032).
- Outline 1614 matches original Microsoft Global ML record 023111111-16036 in D06, tile t20_25. Its 31 vertices enclose 10,795.245 m², with centroid (39.0030, 1371.2907). The extents are E −44.37 to +128.04 and N 1305.23 to 1445.03.
- [Illinois DNR OIDs 2073661 and 2067066](https://geoservices3.dnr.illinois.gov/arcgis/rest/services/statewide_building_footprints/MapServer/0/query?objectIds=2067066%2C2073661&outFields=OBJECTID&returnGeometry=true&outSR=4326&f=json) correspond to 1614 school and 5670 retail respectively. These come from the same Microsoft source family. Both are within 2 cm per vertex of the local outlines.
- [OpenStreetMap way 821386468](https://www.openstreetmap.org/way/821386468), [API geometry](https://api.openstreetmap.org/api/0.6/way/821386468/full.json) v3 dated 2024-08-23, traces the school roof. Bounds are E −43.85 to 130.53 and N 1304.90 to 1444.36. The geometric intersection over union of its ring with 1614 is about 0.908 when estimated on the 1.5 m grid. Of its 4,731 interior nodes, 4,674 carry building heights.
- [OpenStreetMap way 975490100](https://www.openstreetmap.org/way/975490100) covers the school grounds. The athletics oval near (311.8, 1255.65) and home stand 791 lie separately to the southeast.
- The public records contain rights information. In particular, credit Microsoft Global ML Building Footprints and © OpenStreetMap contributors, ODbL 1.0, for the applicable geographic data. USDA NAIP and USGS elevation products are public-domain data.

## Elevation evidence

The 2025 USDA NAIP and 2022 USGS 3DEP data use the v16 tile 65 origin at (−325, 1575). NAIP has 0.75 m pixels. Processed heights are in 0.2 m steps at 1.5 m nodes. Every count here excludes boundary nodes. A positive node has a building-class bit and height above zero. These processed returns and the model terrain provide estimates and do not resolve precise wall dimensions or occupancy. See the [probe table](school-heights.json) for the exact polygons, counts and quantiles. The current game terrain rises from about local +1.13 m at the southwest perimeter to +2.82 m at the north tip.

| Probe | Positive / interior | Median height AGL | Median top local Z |
|---|---:|---:|---:|
| 1614 original | 4553 / 4798 | 7.4 | 9.72 |
| NW wing | 339 / 340 | 7.4 | 9.83 |
| SW fan | 212 / 213 | 11.0 | 12.92 |
| South link | 88 / 88 | 7.8 | 10.02 |
| North narrow | 152 / 152 | 3.8 | 6.43 |
| North broad | 378 / 378 | 3.8 | 6.65 |
| Center | 193 / 193 | 9.4 | 11.90 |
| East wing | 302 / 302 | 4.4 | 6.75 |
| Eastern extension | 160 / 160 | 5.2 | 7.58 |
| SE hall south | 111 / 112 | 9.6 | 11.26 |
| SE hall middle | 98 / 98 | 8.4 | 10.29 |
| SE hall north | 76 / 77 | 7.4 | 9.45 |
| SE east strip | 77 / 77 | 4.2 | 5.86 |

## Northeast recess

The 2025 aerial shows a gray continuous roof-like surface with high-contrast small projections, a dark northern edge and a change in tone against the neighboring roof. The 2022 surface and 2024 OSM ring leave this recess open. In the modeled 909.42 m² extension, 46/405 nodes carry 2022 heights, with 0/160 in an interior core probe. The aerial supports an inferred modeled connection. Its date, exact roof and wall lines, enclosure, fixtures and height remain uncertain. An illustrative 4.4 m height matches the adjoining east wing and has no direct height measurement.

The added ring starts at source vertices 27, 26, 25, 24 and 23 in that order (zero-based). Continue with (96.4, 1404.8), (76.9, 1412.5), (72.9, 1404.1) and (67.31709484, 1404.1). The final point lies on segment 27 to 28. Close back to 27. For the exterior perimeter, keep vertices 0 through 23, append the four new points, then 28 through 30. The junction near 23 is less certain.


## What reached the game

[The district](https://www.cantonusd.org/contact-information.html) supplies the school identity. The 2019 aerial interpretation in Sebastian’s December 2026 handoff has a different outline and anchor. We opened his native Blender file in 4.3.2 with script execution disabled, then imported the Y-up GLB into a separate clean scene. Each had 66 matching meshes and 792 triangles. In Blender they span X −1.00 to +108.60, Y −3.40 to +45.40, Z −0.30 to +11.60 metres. The front canopy projects south along negative Y. In the GLB positive Z points south and positive Y is up. No additional axis flip is required. No contributor scripts ran.

- Native file SHA-256 `ecde8e674d763802922090380cfdfacddbda3328d50297c76102418b496eeab3`. The [exchange input](inputs/school.glb) has SHA-256 `5242b7d1a92791550accfaf1f646326f01d8abe7e8b891706ab2034241fa6f87`. It contains original solid-color artwork and no reference photographs.
- The [Blender recipe](../../author/school.py) adapts seven mesh modules from the exchange input. They include the glass, canopy, pier, two window types, gym clerestory and roof unit. The facade frames, glass and detailing use the city materials. Each window, sign, entrance, trim color and interior use of a wing is an inference. No school interior is playable.
- The saved [school scene](scenes/school.blend) contains ten separately editable roof zones, window and entrance assemblies and mechanical equipment. Four column footprints in [replacements.json](replacements.json) and the two polygons for 1614 stay loaded independently of tile 0_6. The [grounds](schoolyard.md) are a separate scene. The stadium and shopping center retain their existing assets.
- The [Blender audit](../../tests/school_scene.py) checks the import, roof plan area, projected pier locations and one exact copy of every compiled school object. Ground-level address evidence, roof-height probes and the inferred changes are recorded separately. No restricted parcel data or source photographs are required for the build.
