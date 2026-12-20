# Open map layers for Canton

The source window runs from 90.145° W to 89.945° W and 40.490° N to 40.635° N. All source coordinates are in WGS 84 longitude, latitude order. The rectangle extends outside the city. Counts in this document refer to the source window before further filtering for the game.

## OpenStreetMap

© OpenStreetMap contributors, licensed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [copyright and attribution](https://www.openstreetmap.org/copyright). The [Geofabrik Illinois extract](https://download.geofabrik.de/north-america/us/illinois/illinois-261218.osm.pbf) records updates through 18 December 2026 at 21:21:19 UTC. [Download index](https://download.geofabrik.de/north-america/us/illinois/index.html).

Selected features were extracted by tag, assembled into lines and polygons where possible, clipped to the study rectangle, and stripped of addresses and contact fields. OSM identifiers use n for node, w for way and r for relation. Points derived from polygons are interior label points, not entrances. Named nodes and overlapping features can represent the same place. Recreational polygons include smaller facilities within larger parks. A mapped track is not proof that trains run. A road line does not guarantee public access or passability. Community mapping is uneven and excludes some buildings and paths. Treat this snapshot as design reference.

## Microsoft

© Microsoft, [Global ML Building Footprints](https://minedbuildings.z5.web.core.windows.net/), licensed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Tile index](https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv). Both files have upload date 23 February 2026 in the index. This is not the acquisition date of the imagery.

- [Quadkey 023111111](https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=UnitedStates/quadkey=023111111/part-00119-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz)
- [Quadkey 032000000](https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=UnitedStates/quadkey=032000000/part-00176-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz)

The study window contains 9,708 distinct polygons. Of these, 6,044 have positive model height estimates, with a median of 3.97 m. No usable confidence scores were reported. Heights are rounded to centimetres for storage, with no claim of centimetre accuracy. Source row identifiers use quadkey and one-based file row. These are image detections, subject to omission, offset, splitting and merging. Use one massing source per structure to avoid rendering two buildings in one place.

## Reuse

The derived geodata from these two sources is provided under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Preserve source and license notices, credit each source used in maps and public outputs, and keep any publicly used derivative database available in machine-readable form under the same license. See sections 4.2–4.6 of the license for terms.
