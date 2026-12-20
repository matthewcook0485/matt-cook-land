# Walking the square

Open [square.blend](scenes/square.blend) in Blender 4.3.2. The ten selectable objects in **Footprints** carry the same outline numbers as [buildings.json](buildings.json). In **Model**, the gazebo, paths and seating, clock and memorial, plaza and tea sign are separate meshes. The surrounding terrain, roads, trees and interiors each have their own source scenes.

## Editing a shared building

For the three shared outlines below, expand **Model** in Blender's Outliner and search by street number. Choose a **Front** object for the individual shop or **Door** for just the threshold, frame, glazing and handle. For example, `Front 2678 | 52 E Elm` carries the pale facade, display, lettering and canopy. `Door 2678 | 52 E Elm` is an independent mesh. The tilted drink is a third object, `52 Elm • tilted tea`. The roof, party walls and alley return remain on `Outline 2678`.

| Shared mass | Individually editable frontages | Entrance objects |
| --- | --- | --- |
| 3537 | 35, 29, 25, 21, 17, 15, 3 and 1 East Side Square | Nine, including a secondary door at 15 |
| 2678 | 68 and 52 East Elm, plus three unlettered bays labeled by position | Five |
| 1979 | 46, 48, 54, 62, 70, 74 and 82 North Main | Seven |

The two **Band** objects preserve the common cladding at 25 and 29 and the shared upper facade at 1 and 3. Each component stores its original `outline_id` and label. Each entrance also records the matching `frontage` object name. The frontage divisions are estimates, including those in groups with known street addresses. Individual door objects do not imply additional playable interiors. If an interactive entrance moves, update its landing in the room inputs and retest the approach.

## Batch 01 storefront review

The [per-bay register](square-evidence.json) compares Sebastian’s December 20, 2026 review with the 20 editable shopfronts and 21 entrance objects. Its ratings describe the cited observations. They do not certify an exact door position or a business’s continued operation. The source dates include publication dates and the date of an address archive. Undated photographs remain undated. The reference links are for visual study only. The supplement includes no photographs, parcel identifiers, owner records or private delivery links.

- **East Elm, outline 2678.** Measure west from the eastern end of the row. The [Chamber listing](https://members.cantonillinois.org/list/member/official-time-out-131) places Official Time Out at 68. Batch 01 proposes the easternmost 0–12.4 m bay for 68. In Blender, the unlettered bay occupies that span and the **OFFICIAL / TIME OUT** sign sits one bay farther west, at 12.4–21.2 m. The [January 2022 photograph](https://www.cantonillinois.org/wp-content/uploads/January-2022-Chamber-Courier.pdf#page=5) leaves the entrance orientation uncertain. The roof step cannot locate a sign. The two modeled bays between the easternmost front and Cup cannot be assigned one-to-one to 56, 60 and 64. Those three addresses remain unassigned. The west end is a possible match for 44. Cup remains at 52 with its modeled threshold at 34.44 m.
- **North Main and West Chestnut, outline 1979.** Batch 01 associates 42 N Main and 42 and 46 W Chestnut with the shared roof. It describes a south-facing Chestnut frontage. The [mapped outline](square-outlines.json) ends at north 68.29–68.40 m and the [street centerline](land.json) runs at north 75.96–77.51 m alongside it. That places the street north of this roof. The corner and separate doors remain unresolved. The [theater history](https://cinematreasures.org/theaters/4305) suggests an explanation for the missing 64 N Main shopfront. Neither the corner nor 64 gets an extra door based on an address alone.
- **East Side Square, outline 3537.** The older study suggests three doors across the shared frontage at 29 and 25. This model has two. Recesses, numbers and exact divisions still need a clear street view. At 21 the older salon lettering sits above a church awning. At 15 the game-store name reflects 2022. The high rating for 1 and 3 concerns the Randolph building. The [gym reference](https://mtz.fitness/) supports the business at 1. The matching awning at 3 is an interpretation.

The review preserved all geometry and entrance links. The three remaining Batch 01 records concern suppressed outlines 4906, 1682 and 1108, covered in the [outline decisions](adjudication.md). Five source CSV records contained an extra comma. We checked the affected values at 48, 54 and 62 N Main, 35 East Side Square and the combined 1 and 3 Randolph entry against the text of each record.

## The walk

Start at Jones Park. Face the octagonal red roof and climb the three steps. Walk around the left of the center pier. Descend the north ramp and turn right onto the crosswalk through the lawn. Pass north of the bin. Follow the eastern path south to the red arch. The five curved ribs lead to the covered stage at Opera House Plaza.

Return to the street. Follow the storefronts south past the tree emblem to the burgundy awnings of the Randolph Block. Turn east on Elm. Across Elm, the tea shop is the pale frontage just east of a dark green sign band. Look for the tilted straw above the black canopy. Approach the left-hand door and use the entry control. The interior evokes the 2022 opening season.

The [walking test](../../tests/square.test.js) uses the [route coordinates](square-walk.json), persistent obstacles, surface heights, movement code and entry action. It steers at each corner with no map, renderer or walk-through-walls mode. The test checks passage and door alignment. Visual recognition requires a separate browser review.

## Source evidence and modeled decisions

The original city studies record the surveys and source photographs. The links below are reference material. No photographs are embedded in these meshes. Business names represent a mix of dates.

| Object | Evidence | Interpretation |
| --- | --- | --- |
| East Elm 2678 | The [East Elm study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/elm-front.md) links the [opening photograph](https://www.cantonillinois.org/wp-content/uploads/August-2022-Chamber-Courier.pdf#page=4), a [view inside](https://www.cantonillinois.org/wp-content/uploads/June-2022-Chamber-Courier-2.pdf#page=3), the address and roof observations. The shared northern edge measures 51.322 m in the source grid. | Five storefronts share the outline. The roof step is about 12.4 m from the east end. The tea shop occupies stations 31.5–42 m. Its doorway at 34.44 m preserves the previous modeled entry. The large drink, pale upper wall and blue-edged lettering reflect the opening photo. The relief display and the arrangement of neighboring fronts are estimates. Three fronts have no tenant label. |
| East Elm 3179 and 6557 | The [city panorama](https://www.cantonillinois.org/wp-content/uploads/Jones-Park-Header.jpg) shows the corner brickwork, paired windows and green awning. The [facade study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/square-detail-notes.md) identifies the Odds & Ends and Thrivent addresses. | The two groups of upper arches and red panels follow visual evidence. The office sign, blank upper panels, glazing and entrance positions on 6557 have weaker support. |
| East Side Square 3537 and 1613 | The [street study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/square-detail-notes.md), [park view](https://www.cantonillinois.org/wp-content/uploads/Gazebo-1.jpg) and [Randolph restoration gallery](https://www.cfcproperties.com/gallery/the-randolph/) establish the order and architectural cues. | The Randolph has eight tall upper windows, twin rounded ornaments among six pointed hoods, an 1883 crest and two awnings. N Style Studio and the church lettering occupy one facade. The game shop name reflects an archival use. The clinic occupies the south end of 1613. Display contents, tenant limits and colors are artistic choices. |
| North Main 1843 and 1979 | [City Hall](https://www.cantonillinois.org/wp-content/uploads/City-Hall-1.jpg), [Majestic Theatre](https://www.cantonillinois.org/wp-content/uploads/Majestic-Theatre-Photo.jpg) and the [North Main study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/west-detail-notes.md) support the arched offices, dark rounded marquee, red brick and nearby businesses. | The poster art is original and First Light is fictional. A lane under the western end of 1979 remains open. Roof equipment and secondary elevations are estimates. |
| Fulton Square 4032 and 5413 | The [shopping center gallery](https://www.cfcproperties.com/gallery/fulton-square/) and [north elevation study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/north-detail-notes.md) show the pink Goodwill wall, covered passage and buff backdrop. [The owners](https://www.cfcproperties.com/ice-cream-social-honors-artists-and-their-murals/) describe the murals by Scott and Tracy Snowman and collaborators. | Four original relief skylines fit the documented 16 by 12 foot frame sizes. They depict imagined streetscapes. The west arcade recess is decorative. |
| Canton Harvester Inn 4109 | [Hotel photograph](https://www.cantonillinois.org/wp-content/uploads/HarvesterInn2-provided-by-CFC-Properties-scaled.jpg) and [hotel description](https://cantonharvesterinn.com/) support the brick, pale trim, projecting center and four floors. | The roof outline includes a canopy. Its four piers and the hotel body have individual collision rings, leaving the driveway open. The stonework, windows on less visible elevations and balustrade are reconstructed. |
| Jones Park | [City park record](https://www.cantonillinois.org/city-of-canton/jones-park/), [gazebo study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/park-center-notes.md), [furnishings](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/park-props-notes.md) and [monument study](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/jones-park-models.md) identify the features. [Landmarks Illinois](https://www.landmarks.org/monument_type/fulton-county-dead-jones-park/) records Pompeo Coppini's 1922 memorial. | The model uses the earlier orthophoto estimates for paths and furnishings. The clock hands are static. The memorial relief is simplified and lines stand in for unreadable names. The gallery illustrations and banners are original. |
| Opera House Plaza | The [city description](https://www.cantonillinois.org/city-of-canton/opera-house-plaza/) locates the arch and stage at 45 East Side Square. The [vision book](https://www.cantonillinois.org/wp-content/uploads/Canton-Opera-House-PRESENTATION_Final.pdf#page=8) is a design reference. | The arch masonry, seat walls, five ribs and stage use estimated dimensions. The stage is scenery. |

## Editing and exporting

The source grid is in metres east, north and up. [square-outlines.json](square-outlines.json) preserves the ten mapped rings in their original winding and order. These are detections and merged roofs. They do not establish surveyed property lines.

1. Run the following command from the repository root to reconstruct this layer from [square.py](../../author/square.py). This replaces local scene edits and refreshes [square.json](square.json).

   ```sh
   blender -b -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton square
   ```

2. The authoring pass saves and reopens the base scene, then [sign.py](../../author/sign.py) adds one editable mesh named `52 Elm • tilted tea` at station 40.82 m. To test an independent change, move a straw vertex in that object and save the Blender scene.
3. Run `npm run build` to export the saved scenes. The compiler records the sign bounds, triangle count and geometry digest in the chunk index. A subsequent full authoring pass will replace manual changes, so retain the edited scene or translate lasting changes into author inputs.
4. Keep walking geometry aligned when changing large objects. In `square.json`, obstacle rings use horizontal east and north points. The gazebo uses octagon apothem `r`, deck rise `h` and absolute elevation `z`. A step stores west, east, south, north and absolute tread elevation in that order. The ramp stores the same bounds followed by south and north elevations. The source footprint file and collision parts for the two covered drives reside in `buildings.json`.
5. Run `node --test tests/square.test.js` after changing stationing, approaches, obstacles or steps. After a complete build, the Blender audit below checks the actual threshold, roof joins and bent straw, then verifies the geometry digest and a single exact copy of each component and the sign bytes in the exported tile.

   ```sh
   blender -b -t 1 --factory-startup --python-exit-code 1 -P tests/square_scene.py -- dist/chunks
   ```

Footprint source data © Microsoft and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The corresponding machine-readable inputs are in this folder. USGS 3DEP and USDA NAIP are public-domain inputs to the terrain and visual studies. No endorsement is implied.
