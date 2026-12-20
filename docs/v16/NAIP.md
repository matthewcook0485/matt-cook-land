# Aerial imagery  /  Canton, Illinois

USDA Farm Service Agency, [National Agriculture Imagery Program](https://naip-usdaonline.hub.arcgis.com/), Illinois 2025. Public-domain orthoimagery, as documented by [the U.S. Geological Survey](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/). Source imagery and acquisition metadata accessed 19 December 2026 through the Microsoft Planetary Computer's NAIP catalog. Each tile link below opens the source STAC record.

| Tile | Acquisition | Source CRS |
| --- | --- | --- |
| [il_m_4008925_nw_16_060_20250701](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/il_m_4008925_nw_16_060_20250701) | 2025-07-01 | EPSG:26916 |
| [il_m_4008925_sw_16_060_20250701](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/il_m_4008925_sw_16_060_20250701) | 2025-07-01 | EPSG:26916 |
| [il_m_4009032_ne_15_060_20250808](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/il_m_4009032_ne_15_060_20250808) | 2025-08-08 | EPSG:26915 |
| [il_m_4009032_nw_15_060_20250808](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/il_m_4009032_nw_15_060_20250808) | 2025-08-08 | EPSG:26915 |
| [il_m_4009032_se_15_060_20250808](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/il_m_4009032_se_15_060_20250808) | 2025-08-08 | EPSG:26915 |
| [il_m_4009032_sw_15_060_20250916](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/il_m_4009032_sw_15_060_20250916) | 2025-09-16 | EPSG:26915 |

## Image registration

Source ground sample distance is 0.60 m. Source CRS codes denote NAD83 / UTM zones 15N and 16N. The working mosaic uses the red, green and blue channels. The near-infrared channel is omitted. GDAL reprojects each image into the local azimuthal equidistant grid with cubic resampling. Overlaps are resolved in ascending filename order, with later valid pixels replacing earlier ones. The working GeoTIFF uses JPEG compression at quality 95. Any fictional artwork, labels and boundaries are added separately.

```text
+proj=aeqd +lat_0=40.556415 +lon_0=-90.034846 +ellps=WGS84 +units=m +no_defs +type=crs
```

The 14,400 × 14,400 working mosaic spans 10,800 m on each side at 0.75 m per pixel. Its centre is X = 575 m east and Z = 675 m north of the projection origin. In the working mosaic, before any plate crop or resizing, use the following zero-based fractional pixel-centre coordinates.

```text
column = (X + 4825) / 0.75 - 0.5
row    = (6075 - Z) / 0.75 - 0.5
```

The photographs span several dates. Seasonal changes, seamlines and differences in shadows can appear within this composite. Tree crowns and roofs can conceal streets. Pixel spacing does not establish survey accuracy. Use the boundary and street vectors to determine gameplay geometry. No government agency endorses the fictional adaptation.
