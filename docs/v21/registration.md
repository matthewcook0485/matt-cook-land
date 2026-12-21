# Canton exterior registration

Of 50 assigned frontages, **41 have a supported placement for an exterior adaptation**. These occupy **38 mapped outlines**. The other nine keep their earlier state. A supported placement establishes neither the full property nor every facade feature. The [per-ID register](../../cities/canton/frontage-review.json) records the proposed outline, the street-facing candidate where identified, the visual observation, and the reason for each decision.

## Read the aerials

[West Chestnut and Avenue B](views/chestnut.jpg) · [West Locust and the Main corner](views/locust.jpg) · [North Main](views/main.jpg) · [East Chestnut](views/east.jpg) · [North Fourth](views/4th.jpg) · [East Ash](views/ash.jpg)

The views show north up. Labels identify stable outline IDs. Turquoise marks proposed adaptations, coral marks withheld assignments and gold identifies other relevant outlines. The [2025 USDA NAIP mosaic](../v16/NAIP.md) uses 0.75 m pixels. Its upper left corner lies 4,825 m west and 6,075 m north of Jones Park. Each outline was checked on that grid. The 2019 tiles played no role in registration. The check used the Microsoft ID in each submission to find the archived ring and match it to the game register, including historical exclusions.

The first and last points of each facade edge come from the counterclockwise ring in [buildings.json](../../cities/canton/buildings.json). The edge field gives the index of the first point, starting at zero. The index wraps on the last segment. Centers are in metres east and north of Jones Park. No parcel boundaries, county slabs or address database are included.

## Shared outlines

| Outline | Frontages | Registration |
| --- | --- | --- |
| 6992 | NE-02-07 and 08 | Two distinct roof masses face south. Increasing numbers run west, so 07 uses the eastern street edge 14 and 08 uses the western edge 10. The submitted halves had these reversed. The rear connection remains uncertain. |
| 4251 | NE-04-01, 02 and 03 | The row runs west to east along the northern edge 0. The older surface suggests descending roof zones near 10, 8.3 and 5.6 m. Their transitions give an approximate silhouette. They do not identify internal divisions. |

These five frontages are grouped under two game objects. A mapped ring may enclose adjoining roofs or overstate a connection. Existing outbuildings remain separate from the main frontage. In particular, the secondary volume at NE-01-03 already exists as 6212.

## Why nine submissions stayed out

| Assignment | Evidence and response |
| --- | --- |
| NE-01-05 | The proposed site and 5576 disagree. The small patch near parking has no positive building sample above 4 m. The supplied 10.4 m house was withheld. |
| NE-02-01 | The 2025 image shows parking across 2275. There are no positive 2022 building samples there. Keep the old exclusion and separate 8005. |
| NE-02-02 | A small pad on grass at 1083 has no positive building samples. Keep the dedicated location at 8006. Flag the older generic footprint for a separate removal review. |
| NE-02-05 | At 127 W Locust, 1139 is the lower rear roof. The home at 7191 fronts the street and retains its [photo-supported enclosed porch and dormer](../v16/up-locust.md). |
| NE-03-01 | The older grid indicates a roof at 1220, but bare ground occupies the site in 2025. Keep it excluded. |
| NE-03-08 and 09 | The 2025 view shows lawn or pavement where the earlier grid suggests buildings at 3918 and 665. Leave both old models unchanged pending separate review. |
| NE-05-06 and 08 | At 2234 and 415 the older grid peaks at 4 m. The supplied tall forms fall behind the street roofs at 4624 and 6142. Preserve both pairs of existing outlines. |

The visual assessment uses [earlier facade studies](../v16/near-square-homes.md) where there is an exact match. An aerial roof check cannot establish a door, room, sign, current occupancy, or permission to enter. Public reference images remain with their publishers.

## Reproduce the checks

From the repository root, run the following with Python 3.10 or later and Blender 4.3.2.

```sh
python3 tools/check_registration.py cities/canton/buildings.json docs/v21/77.dat
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P tools/check_frontage_scene.py -- cities/canton --save /tmp/roof-check.json
```

The first command checks the digest of the [processed 2022 USGS 3DEP grid](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/elevation/77.dat) and recalculates each laser summary. The tile starts at east −325 m, north 675 m, with 601 rows and columns at 1.5 m spacing. Counts cover only nodes strictly inside each polygon and on tile 77. This leaves about 2 m at the western edge of 3574 outside the sample. Heights above ground occur in 20 cm steps. Positive nodes require a building classification and a nonzero elevation. The [flight study](../v16/flight-surface.md) explains how processing can fill gaps. These processed samples describe an earlier survey than the aerial imagery.

The Blender command reopens the saved library with scripts disabled and checks the outline and frontage tags. It casts straight down onto each object at 5,969 interior grid nodes and measures height above game terrain. The reported model median uses all sampled nodes. The laser median uses positive building nodes only. Where cover is partial the two populations differ. The [test windows](../../cities/canton/frontage-zones.json) sample changes in roof height. The checker flags differences of 0.85 m or more at windows with a laser median as a regression check. The rear window on 6992 has no positive building samples, leaving its model height unconfirmed. Whole-outline differences over 1 m are reported separately for review.

To regenerate the six annotated views with Pillow and Matplotlib, repeat the first command with `--naip /path/to/Canton_NAIP.tif --output /tmp/canton-views`. The script checks the original mosaic digest before rendering. No archive is needed to run the numeric and Blender checks.

The U.S. Department of Agriculture NAIP imagery and USGS 3DEP source data are public domain. The outline data and derivative records are © [Microsoft Global ML Building Footprints](https://minedbuildings.z5.web.core.windows.net/) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [source register](../../SOURCES.md) for additional credits.
