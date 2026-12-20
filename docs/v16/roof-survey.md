> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/roof-survey.md).

# Canton roof survey

This update combines the [2025 USDA NAIP aerial](NAIP.md) with sampled 2022 USGS 3DEP laser returns from [Illinois Mid-North, block 2](https://usgs-lidar-public.s3.amazonaws.com/IL_MidNorth_2_D22/ept.json). The [federal project description](https://www.fisheries.noaa.gov/inport/item/79888) identifies this block as covering part of Fulton County. Building outlines derive from Microsoft footprints. See [the source register](SOURCES.md) for credits and reuse terms.

## How the shapes were measured

The build inspected 26,848,096 returns across 914 public EPT files at hierarchy depths 7, 8 and 9, selected around building centers. These levels sample the 2022 collection. The build converted coordinates from Web Mercator to the local grid centered at Jones Park. It retained 918,948 building-class returns and used nearby ground-class returns to estimate local height above ground. To check the vertical scale, 2,922,482 ground samples were compared with the game’s triangular terrain surface. The median absolute difference was 6.6 cm and the 90th percentile was 35.4 cm. These figures describe ground agreement only. They do not measure roof accuracy.

For each outline with sufficient support, the fitter compared two ridge directions, five ridge positions and a hip candidate. It rejected fits with weak coverage or large residuals. Where a full profile was unresolved, the distribution of measured heights informed the eave and approximate roof rise. The build caps extreme values to fit the modeled walls. Photo-based architectural studies and dedicated commercial or landmark models retain their authored forms.

The runtime file roof-planes.js stores five bytes per input outline. Eaves use 5 cm units and rise uses 2.5 cm units. The third byte identifies the one-based wall edge parallel to the ridge. The fourth byte indicates no result, height envelope, flat, pitched or hip in that order. The final byte expresses ridge position in half-percent increments across the span. The fitted ridges represent the dominant plane pair. Dormers, additional wings, unseen details and later alterations may differ.

## How the material was chosen

| Patch code | Source and treatment |
| --- | --- |
| 1 | Original 75 cm aerial crop with shadow and tree rejection |
| 2 | Partially exposed roof. Interpolate within acceptable same-roof observations on a 1.5 m grid. Require stronger photo coverage when no laser returns confirm the outline. |
| 3 | Laser return intensity on the same building at 1.5 m spacing. Use aerial median color where available and an estimated neutral color otherwise. Intensity is not a color photograph. |
| 0 | No supported texture. Use an available aerial tone or an estimated finish. Canopy, small structures and possible outdated footprints account for many gaps. |

A single 2048 × 2048 atlas carries all three spatial sources. Two signed 16-bit offsets locate each projected patch. The fifth byte records the source code and the final byte retains an optional aerial brightness classification. Each crop has a guard texel for bilinear filtering. The original materials still supply fine-scale surface detail. Only the sloped and horizontal roof faces use these projections.

The distance split uses the center of each outline’s bounding box and a 1,609.344 m radius around Jones Park. Counts can change as newer evidence supersedes earlier building records. Run test-roof-patches.mjs for the active release totals, roof coverage, geometry checks and UV round trips.
