# Terrain  /  Canton, Illinois

**U.S. Geological Survey** · [3D Elevation Program, seamless 1/3 arc-second digital elevation models](https://data.usgs.gov/datacatalog/data/USGS%3A3a81321b-c153-416f-98b7-cc8e5f0e17c3). Both tile records give a publication date of 2 September 2026. Retrieved 19 December 2026. The dates below describe each complete source tile's metadata time range. Acquisition dates at individual points may vary.

| Tile | Metadata time range | Download and provenance |
| --- | --- | --- |
| n41w091 | 7 Dec 2019 – 28 Jun 2022 | [Current raster](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w091/USGS_13_n41w091.tif) · [XML](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w091/USGS_13_n41w091.xml) · [Dated reference from XML](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/historical/n41w091/USGS_13_n41w091_20260902.tif) |
| n41w090 | 6 Mar 2021 – 29 Mar 2024 | [Current raster](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w090/USGS_13_n41w090.tif) · [XML](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w090/USGS_13_n41w090.xml) · [Dated reference from XML](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/historical/n41w090/USGS_13_n41w090_20260902.tif) |

## Source mosaic

The source mosaic covers the region from 90.150° W to 89.930° W and 40.475° N to 40.650° N. Coordinates use NAD83 (EPSG:4269) with longitude first in the formulas below. Heights are bare-earth elevations in metres relative to NAVD88. Each cell spans 1/10,800 degree on both axes, approximately 7.8 m east–west by 10.3 m north–south near Canton. The 2,376 × 1,890 array uses single-precision floating-point values in north-to-south rows.

The build cropped both tiles to the same rectangle and merged them at native resolution, retaining the western tile in the overlap. All 22,680 overlapping values matched exactly. The output transform was aligned to the nominal cell grid, correcting submillimetre header rounding. No source heights were interpolated during the mosaic. All cells passed a finite-value check, with a regional range of 134.50 to 242.07 m. Those extrema include land beyond the city.

For fractional zero-based indices into the source mosaic, use cell centres.

```text
column = (longitude + 90.15) * 10800 - 0.5
row    = (40.65 - latitude) * 10800 - 0.5
```

Treat this model as a terrain baseline. It cannot establish curb heights, individual structures, bridge decks, water depths or contemporary drainage conditions. USGS 3DEP data are public domain. USGS provides no warranty of accuracy and has not endorsed the modifications, fictional structures or game design in this package.
