# Canton terrain • 10 m vertex grid

Use `terrain.f32` for terrain vertices and `terrain.json` for georeferencing, statistics and validation. The grid spans an 11,520 m square, with both endpoints included on each axis. It contains the whole incorporated place plus a buffer on every side. It retains all elevations, including those outside the fictional enclosure.

## Import

Read 1,153 rows of 1,153 little-endian IEEE 754 Float32 values without a header. Rows run north to south. Columns run west to east. Each value is the local height in metres with the 200 m NAVD88 offset already removed. Negative heights are valid.

```text
byte offset = 4 × (1153 × row + column)
X east      = -5120 + 10 × column
Z north     =  6400 - 10 × row
Y up        = value at byte offset
NAVD88 m    = Y + 200
```

The local projection is azimuthal equidistant on the WGS84 ellipsoid, centred at longitude −90.034846°, latitude 40.556415°. At that point read row 640, column 512. The local ground height should be +1.356659 m. Importing the first sample as a cell corner shifts a raster by half a grid step. Use the pixel-centre affine in the JSON if a GIS reader requires cell extents.

## Mesh sampling

There are 45 chunks of 256 m on each side of this square. Each chunk spans 25.6 sample intervals. Compute each shared edge in world coordinates and interpolate from the same grid on both sides. A 32 × 32 quad mesh per chunk gives 8 m spacing for rendering, with 33 × 33 vertices including the edges. This changes the mesh spacing only.

The following function accepts an ArrayBuffer from the binary file. Call it with coordinates in metres.

```js
function makeTerrainSampler(buffer) {
  if (buffer.byteLength !== 5317636) throw new RangeError("Unexpected height grid size")
  const data = new DataView(buffer)
  const read = (r, c) => data.getFloat32(4 * (1153 * r + c), true)
  return function height(x, z) {
    const u = (x + 5120) / 10
    const v = (6400 - z) / 10
    if (!(u >= 0 && u <= 1152 && v >= 0 && v <= 1152)) return NaN
    const c = Math.min(1151, Math.floor(u))
    const r = Math.min(1151, Math.floor(v))
    const a = u - c
    const b = v - r
    const north = (1 - a) * read(r, c) + a * read(r, c + 1)
    const south = (1 - a) * read(r + 1, c) + a * read(r + 1, c + 1)
    return (1 - b) * north + b * south
  }
}
```

## Coverage and verification

| Scope | Nodes | Local Y range, m | NAVD88 range, m |
| --- | ---: | ---: | ---: |
| Full square | 1,329,409 | −42.26 to +34.98 | 157.74 to 234.98 |
| Inside Canton | 230,540 | −37.46 to +14.98 | 162.54 to 214.98 |

The city subset uses sample points strictly inside the [2026 Census TIGER/Line Illinois PLACE polygon](https://www2.census.gov/geo/tiger/TIGER2026/PLACE/tl_2026_17_place.zip) for GEOID 1711007. All components were included and polygon holes were excluded. The subset is for statistics only. Sampled extrema may miss features between nodes.

Every saved value matched the generated array on readback and was finite. A separate double-precision bilinear calculation differed by less than 0.000008 m at every grid node. The maximum numerical projection round-trip error was under 0.000001 m. These checks measure implementation consistency. Actual landscape accuracy depends on the source data, their dates, grid spacing and datum approximation.

## Source and processing

The U.S. Geological Survey publishes the [3DEP seamless 1/3 arc-second bare-earth elevation model](https://data.usgs.gov/datacatalog/data/USGS%3A3a81321b-c153-416f-98b7-cc8e5f0e17c3) as public-domain data. The two source tiles were published on 2 September 2026 and retrieved on 19 December 2026. The date ranges in the metadata describe each full source tile. Individual locations can have different acquisition dates.

| USGS tile | Metadata time range | Official sources |
| --- | --- | --- |
| n41w091 | 7 Dec 2019 – 28 Jun 2022 | [Dated raster](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/historical/n41w091/USGS_13_n41w091_20260902.tif) · [Current XML](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w091/USGS_13_n41w091.xml) |
| n41w090 | 6 Mar 2021 – 29 Mar 2024 | [Dated raster](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/historical/n41w090/USGS_13_n41w090_20260902.tif) · [Current XML](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w090/USGS_13_n41w090.xml) |

The source tiles were cropped at native spacing to the longitude range −90.150° to −89.930° and latitude range 40.475° to 40.650°, then mosaicked on their nominal grid. All 22,680 overlap values matched. Each game vertex was inverse-projected and bilinearly sampled from the source cell centres. The build treats NAD83 and WGS84 longitude and latitude as coincident for game placement, with no epoch correction. It preserves NAVD88 orthometric heights and subtracts 200 m for the world origin.

Allow for metre-scale placement uncertainty. Resolve road grades, bridge decks, water surfaces and building pads separately. The grid cannot establish construction elevations, curbs or water depths. USGS has not endorsed the modifications, fictional habitat or game design.
