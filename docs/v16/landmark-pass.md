> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/landmark-pass.md).

# Chestnut Street landmarks

The **Chestnut landmarks** trip crosses the square from west to east. These three sites share the block origin at Jones Park, with X east and Z north in metres. Each replaces a generic building in the street scene. The original footprint stays in the collision index. Separate entrance stairs and building wings also block movement. Enter [Wesley’s sanctuary](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) and [the historic Parlin reading rooms](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) through the modeled doors. Trinity remains an exterior study.

## Wesley United Methodist Church

[View from West Chestnut near Avenue A](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) · Outline 2201

The [congregation's history](https://cantonwesley.org/our-story) identifies the 1895 sanctuary and the 1975 education and fellowship building. The [Illinois Great Rivers Conference](https://www.igrc.org/churchdetail/196290) gives 120 N Avenue A. The congregation's [exterior photograph](https://storage1.snappages.site/VNRWDQ/assets/images/13188760_3815x2374_500.jpeg) shows the unequal gables, large arched windows, light stone bands, corner belfry, louver openings and steep cap. The adjoining building has a much lower roof.

The steep roof rises to about 21 m at the crossing near (−187, 113). The northern wing reaches about 9 m. Sparse returns miss much of the tower, so the cap, small pinnacles and its overall height follow photographic proportions. Tracery, masonry, railings, western walls and wing fenestration are estimates.

## Historic Parlin Library

[View from East Chestnut near Second Avenue](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) · Outline 1642

The [National Register listing](https://npgallery.nps.gov/AssetDetail/NRIS/94000434) places the 1894 Romanesque building at 210 E Chestnut. This is a separate site from today's Parlin-Ingersoll Public Library on West Chestnut. The [library history](https://www.parliningersoll.org/library-information/history/), [entrance photograph by Stolehome](https://commons.wikimedia.org/wiki/File:Parlin_Library,_Canton,_Illinois.JPG) and [side view by Boscophotos](https://upload.wikimedia.org/wikipedia/commons/archive/0/0b/20150907161120!Parlin_Library,_Canton,_Illinois.JPG) informed the stone arch, front steps, three upper openings, sign band, pitched tile roof and distinct rear sections.

The tower projects north toward Chestnut around (271.5, 54). The main ridge runs east–west near Z 46. The southernmost section has a lower roof around 6.2 m. The tower and finial extend beyond the sampled height surface. Stone joints, window openings, glazing, unobserved faces and the exact dimensions of the different wings are estimates.

## Trinity Lutheran Church

[View along East Chestnut near Third Avenue](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/index.html) · Outline 4775

The church [lists its address](https://www.mytrinitylutheran.org/contact.html) as 301 E Chestnut. Its [history](https://www.mytrinitylutheran.org/about-us.html) dates occupancy of the current building to 1927. The 2025 aerial and 2022 elevation grid place the nave crest near Z 99 at roughly 11 m and the higher rectangular projection near (426, 92) around 13 m. The two lower wings surround an open court. The model treats the projection as a tower. Exterior materials, doors, arches, lettering, railings and trim are inferred. The field register records location evidence only.

## Geometric checks

The models use the [2025 USDA NAIP aerial](NAIP.md), Microsoft building outlines and the [2022 USGS 3DEP lidar surface](flight-surface.md). All three locations fall on page 77. Each mesh shares the district texture atlas. No exterior reference photographs are bundled.

Run `node test-chestnut.mjs` in the source checkout with Node 24 and the same canvas dependency as the city tests. The check projects the highest modeled triangle onto each building-class grid sample inside the corresponding original footprint, subtracts the game's ground height and compares that result with the grid. The figures below measure agreement with the source used for fitting. They do not establish independent accuracy, capture features outside the original footprint or verify individual windows and doors. Narrow steeples, cornices and roof edges account for some of the largest differences.

| Site | Grid samples covered | Median absolute height difference | 90th percentile | Economy triangles | High triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Wesley | 606 of 606 | 0.45 m | 1.20 m | 7,544 | 10,534 |
| Parlin | 144 of 144 | 0.34 m | 2.00 m | 2,940 | 3,940 |
| Trinity | 291 of 291 | 0.32 m | 1.23 m | 3,592 | 5,052 |

Both detail settings passed the vertex, triangle, texture coordinate, view, distance-culling and 486 nearby vehicle-clearance checks. Each site uses one draw batch. The clearance test checks only district geometry. Use the full city tests for the remaining scenery and routes.
