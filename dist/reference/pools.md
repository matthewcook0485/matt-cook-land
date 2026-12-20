# Yard pools in Canton

The [2025 USDA NAIP mosaic](NAIP.md) shows numerous small blue water surfaces. They are especially clear in tile 41. The game uses their ground coordinates without labels, occupant information or street addresses.

## Detection and review

The extractor checks aerial tiles within reach of residential-scale building outlines. It groups adjoining turquoise pixels, then filters the groups by size, length-to-width ratio, compactness and separation from buildings. It estimates the center, area-equivalent radius for circular basins, or two half-spans and a principal axis for elongated basins. The input imagery has 0.75 m pixels. The compact table uses decimetres to limit further rounding.

A contact sheet of 168 candidates was checked visually. Eight obscured shapes were excluded. Rounded elongated basins were marked individually as oval approximations. At game startup, further checks reject conflicting buildings, trees, road surfaces, front walks, slopes, nearby viewpoints and overlaps with other accepted basins. The December 19 check retained 116 pools, including 86 circles, 15 ovals and 15 rounded rectangles. Changes to ground cover, footprints or collision can affect that count.

## What is modeled

Round and oval pools have paneled sides and a raised rim. Rectangular basins have lower coping. The water is level and uses view-dependent sky color, small variations in the surface normals and highlights. The game batches the shell and water separately in each nearby 96 m cell. Collision remains active when a cell is outside the draw range.

Heights, finish, water depth and the choice between raised and inset construction are visual estimates. A partially covered basin can look smaller or rounder in the aerial image. Removable pools may have changed since acquisition. The study excludes small, dark, covered and ambiguous shapes. It makes no claim of complete coverage.

## Reproduction

Run `python3 fit-pools.py` with Python 3, NumPy, SciPy and Pillow from the checkout to regenerate `dist/pool-sites.js`. The review decisions in `dist/pools.js` use the detection coordinates. Recheck those decisions if the source images change.

Run `node test-pools.mjs` with Node 24 and `@napi-rs/canvas`. The test exercises both detail settings, checks the active pool sites against the house and tree collision systems, verifies camera clearance and samples streets at intervals up to one metre. It also verifies finite geometry, valid triangle indices and mesh disposal. It does not measure browser frame rate.
