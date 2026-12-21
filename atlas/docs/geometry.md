# Editable scenes and static geometry

The source of truth is the **saved mesh**. For Canton the compiler opens all curated scenes in [the original source directory](../../cities/canton/scenes), then the additions under [the city pack](../packs/canton/scenes). The file at `atlas/packs/canton/overrides/<same name>.blend`, if present, replaces that entire source scene. Its neighbors must survive the edit. Never edit a shared 4.3.2 original in place or put an unreviewed delivery in a production directory. See [the handoff profile](artist.md) for a new prop or building.

## Build and edit

Use the pinned Linux x86-64 Blender 5.3.1, its bundled NumPy and a local C++17 compiler (`g++`). The build has no remote geometry or texture dependency. Run these commands from the repository root.

```sh
# One-time installation if needed
sh atlas/author/blender-install.sh .cache
export BLENDER="$PWD/.cache/blender-5.3.1-linux-x64/blender"

# Export the entire city and also create editable 5.3.1 work copies
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/export.py -- --city canton --editable
node atlas/tests/geometry.mjs

# Separate small level with a single detail tier
"$BLENDER" -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 \
  -P atlas/author/export.py -- --city harbor --dest atlas/.cache/harbor --flat
node atlas/tests/geometry.mjs atlas/.cache/harbor
```

After the application build, append `--release` to each validation command to compare the packaged geometry and sunlight against the cache, level metadata and release digests. This check rejects a pilot build.

The normal application build exports directly. `--editable` is optional and refuses to overwrite any file under `atlas/.cache/editable/<city>/`. Open a copy with scripts disabled. Keep external edits in version control in the pack's overrides folder before cleaning a cache. The work copy contains an upstream source path and SHA-256. The exporter reopens the registered sources on every build and does not regenerate them from GIS. A mesh moved in Blender also needs a matching navigation review. The exporter cannot infer rights, roads or colliders from appearance.

`--pilot` writes only the 5 × 5 central test region. Use a separate `--dest` when keeping a full build. `--no-shadows` makes geometry diagnostics faster. Neither option is meant for a finished release. The default manifest path is `atlas/.cache/geometry/geometry.json`. Only referenced assets ship. Stale cache files never enter the package.

Typical work copies include `land_+0_+0.blend` for the actual terrain, streets and water around Jones Park, `square.blend` for the square, `buildings_+0_+0.blend` and `frontages.blend` for individual exteriors, `parks.blend` and `greenway.blend` for parks, `nursery.blend` and `life_+0_+0.blend` for prototypes and point placements. `habitat.blend` remains a separate fictional layer. A new city needs its own saved scenes and navigation inputs. The compiler includes no pre-existing Canton meshes when the city ID changes.

## Scene interpretation

Every scene renders in metres. Source XYZ is east, north, up. World and object transforms are applied before conversion to right-handed Babylon XYZ, east, up, south. The core exporter reads a single scene at the saved frame and skips hidden render objects. It rejects linked libraries, text blocks, raw intake tags, room inputs and duplicate primary IDs. The complete Canton build also checks both outline registers by ID.

A static opaque mesh uses named material kinds from [the palette](../author/geometry.py). Viewport linear swatches become sRGB bytes. Glass on rectangular upright panels gets local pane coordinates. Cutouts use the four Blender loop corners of a leaf quad. The separately anchored Redcrest scene uses its authored packed textures and a dedicated GLB. Player car, cockpit and envelope meshes remain independent. The avatar has its own rigged pipeline.

For instancing, a mesh whose object property `model` is a name defines a shared prototype. The original nursery uses object names. A placement point mesh uses `prototype` and four float point attributes `sx, sy, sz, turn`. Apply rotation and scale to the attributes. Turn is in radians about up. Each prototype needs a nonnumeric name. `Street ` names are close details. Other placements arrive at medium range. `Tree ` names generate a distant canopy of crossed cutout cards, fitted to clusters of transformed crowns in 16 m squares. That substitute disappears when the actual trees arrive.

## GEO1

A 240 m tile has integral index `floor(coordinate / 240 + 0.5)` per horizontal axis. Tile bounds describe the nominal grid. Triangles belong to the cell of their centroid. Projecting parts and terrain seams can extend across the edge. Each batch has exact world-space bounds for culling. Millimetre rounding is shared by all cells. Zero-area triangles after rounding are counted and discarded.

Tiers are **additive**. Far keeps terrain and water plus polygons of at least 8 m², or roofs of at least 2.5 m². Mid adds polygons of at least 0.155 m², including glazing down to 0.042 m². Near completes the mesh. Thresholds use the whole source polygon area to prevent diagonal cuts across long panels. Cells are grouped down to 40 m at middle range and 15 m up close. Cutouts get separate batches. Within a batch triangles descend by area. Coverage audits must sum far, mid and near, omit the canopy substitute and account separately for GLBs and placements.

Files use a SHA-256 prefix as a name and a full digest and length in the manifest. A `.geo` file holds one gzip member. All numbers are little-endian.

| Record | Bytes | Fields |
|---|---:|---|
| Header | 16 | ASCII GEO1, uint32 triangle count, group count and total placement count |
| Each group | 32 | uint32 triangle count and cutout bit, six float32 bounds min XYZ then max XYZ |
| Each triangle | 40 | Three int32 XYZ triplets in mm, uint8 sRGB, uint8 surface flag |
| Each placement | 28 | float32 XYZ, scale XYZ and rotation, in descriptor key order |

An ordinary paint flag is the material index. Values 64–127 encode glazing and 128–191 encode foliage. The low six bits contain three two-bit corners from least to most significant. After decoding, foliage vertices use 12–15 and pane vertices 16–19. [The validator](../tests/geometry.mjs) uses the shipping decoder, verifies every referenced file and input digest and checks every vertex against its batch, every placement against its tile, all primary IDs and all authored spawn cells.

## Sun bake

[The offline rasterizer](../author/geometry_sun.cpp) projects triangles from exported buffers through a fixed sun vector (−0.76, 0.59, 0.32). It includes the textured landmark, shared models, parked cars and foliage with alpha-tested leaf cards. It skips asphalt, concrete, grass and water to limit self-shadowing on paving. This omits cast shadows from some concrete details. The bake captures a single sun direction. It cannot capture vehicle or character motion, wind or changing solar angle.

The receiver coordinates are `east + 0.76 / 0.59 × up` and `north + 0.32 / 0.59 × up`. Neighboring casters write across map edges. A `.sun` gzip member contains a row-major square of uint16 samples from south to north, west to east. The high bit marks tree casters. The low 15 bits store centimetres plus 10,000, with zero for empty space. Trees are rounded to 10 cm. The descriptor gives the sample count per side. Empty maps are omitted. Near-field filtering and distance falloff happen in the renderer.

The central 25 cells, city and landmark arrivals and the small harbor fixture receive 1,024 samples per side, approximately 23 cm between samples. Other cells with at least four outline anchors receive 512. The remainder receive 256, approximately 94 cm between samples. Quantization is most visible on small distant props and sparse rural sites.
