# Canton v30 · exterior evidence audit

The game streams the same 8,043 footprint candidates in the study area as v29. The municipal count is 6,848. The address index has 7,451 NAD rows, including 6,811 municipal rows. Building and address keys retain their v29 meaning. A model override loads before the procedural dispatcher. Exterior evidence never changes an address match.

Run `node tools/bundles.mjs` for the shipped snapshot. Run `python tools/registry.py --check` with Shapely 2 and NumPy in a Git clone that contains revision 4ae10d5adfcda23602b419f33102c1150da6174d to repeat the intersection audit. Remove the check option and run `node tools/bundles.mjs pack` to reproduce the register. Only the footprint ledger from that revision is read. No historical game geometry, shaders or photographs are imported. See [the source ledger methods](https://github.com/matthewcook0485/matt-cook-land/blob/4ae10d5adfcda23602b419f33102c1150da6174d/cities/canton/buildings.md) and [database terms](../SOURCES.md).

## Coverage and quality

| Evidence | Candidates |
|---|---:|
| Best intersection over union at least 0.50 | 7,632 |
| Intersection over union at least 0.90 | 7,313 |
| No accepted match | 411 |
| USGS 3DEP pitch fit | 3,518 |
| USGS 3DEP hip fit | 271 |
| Flat estimate | 176 |
| Height envelope only | 2,731 |
| USDA NAIP roof color | 7,415 |
| Rooftop equipment or parapet evidence | 42 |
| Exterior façade schedules | 1,589 |
| Public place names in register | 67 |

A rooftop fit describes the earlier footprint. Planes are recomputed on the v29 ring, including off-center ridges. Low-overlap, tree cover, roofs on multiple levels and merged footprints can all distort results. Wall height must leave room for usable storeys. Complex measured roofs remain approximations. The HABS IL-1209 Redcrest model height takes precedence over ordinary estimates. Dedicated sites also retain entrance exceptions. Storefronts, massing and landscape furniture are artist interpretations. Nothing verifies current occupancy.

The register records 1,533 label agreements with public address candidates, nine disagreements and 91 reviewed cases with no NAD address candidate. Address links remain spatial candidates. A photo status describes historical exterior evidence and does not certify the result or imply any rights in the image. Original artwork, structured feature facts and inferred layouts are used. Source text notes, nested listing records, photographs, parcel boundaries, ownership and the mixed research store are excluded. One compound housing record previously included deep links inside a nested row field. The exporter now allowlists scalar and flat-array fields. The release audit checks for source links and the test suite inspects each façade.

## Tuple and attribution

A ninth element on each public building tuple is zero or a structured register. Bearings run clockwise from north in degrees. Lengths are in metres. Colors are RGB integers.

* `o` is the historical key. `q` records overlap percent for weaker matches. `f` is a proposed outward bearing. `e` indicates photo, location or drawing evidence by initial. `c` represents reported confidence. `n` is a place label, also indexed for search where applicable.
* `r` contains class, eaves, rise and optionally ridge azimuth and normalized cross-ridge position. Classes 1 through 4 mean envelope, flat, pitched and hip. `t` is roof tone. `hp` contains hip end fractions. `x` is retained for future secondary roof refinement. `k` contains equipment angle, units and edge runs. `P` holds alternate collision polygons. `cl` is clearance metadata.
* `F` carries exterior colors, wall material, opening types, optional positions and widths, porch type, storeys, roof hints, and optional trim, chimneys and other details. Window, grouped sash, picture, bay, garage and entry slots drive the front. Some fields remain descriptive. Inferred buildings use deterministic styles. The studio exports fitted shell examples from this same code.

The adapted database is under ODbL 1.0. Retain attribution to OpenStreetMap contributors, Microsoft and Overture as specified in SOURCES.md. Federal elevation and USDA NAIP 2025 color estimates are public domain. The visual reference guide and older reviews informed original depictions only.
