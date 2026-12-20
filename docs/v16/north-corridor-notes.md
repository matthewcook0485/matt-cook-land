# North Main from Cypress Road to Alder Road

This pass identifies nine addresses and models eleven roof outlines on the northern approach to Canton. The existing Walmart remains at 2071 N Main. The western shoulder of the road is modeled through the Casey’s gas station, and the eastern shoulder through Davis Ford. Other properties remain outside this study.

## Placement

The street and roof numbers below use the site’s local grid, centred at Jones Park. Roof IDs are zero-based indices into the Microsoft footprint table. Buildings retain their original shell, roof and collision. The exception is the fuel canopy at 3782. Its four corners represent the cover over the lanes. I used a custom open underside with two fuel islands so the forecourt stays accessible.

I compared the projected 2025 USDA NAIP mosaic with the roof outlines and street graph. A [marked real estate aerial at 2051 N Main](https://www.zillow.com/homedetails/2051-N-Main-St-Canton-IL-61520/350381399_zpid/) labels State Farm, Casey’s, Davis Auto Center, Slaight’s and Walmart on the same frame. These relative positions resolve nearby similar-sized roofs. The [listing image](https://photos.zillowstatic.com/fp/9a14ea0d8301e01ba6740ee2496c13dc-cc_ft_960.jpg) supplied placement evidence only.

| Street number, N Main | Roof | Observations and model choices |
| --- | --- | --- |
| [2000 · Art Hossler Auto Plaza](https://www.arthossler.com/) | 5164, 6854 | The dealer lists this address and vehicle makes. The NAIP aerial shows the stepped northeast showroom, three dark roof strips interpreted as solar panels, the long service wing and parked inventory. Sign placement, window divisions and roof equipment are estimates. |
| [2010 · State Farm](https://www.statefarm.com/agent/us/il/canton/dee-clark-n2c9k1ys000) | 4409 | The agency lists the address. The marked 2051 property aerial identifies the small office at the Cypress fork. Its brick finish, hipped roof, office windows and sign design are estimates. |
| [2020 · Casey’s](https://www.caseys.com/general-store/il-canton/2020-n-main-st/2076) | 6559, 3782 | The store page confirms fuel service. The marked aerial identifies separate store and canopy roofs. The roof angles and forecourt follow the terrain. Pump numbers, dispenser arrangement, brick and lettering are inferred. |
| [2051 · Davis Auto Center site](https://www.loopnet.com/Listing/2051-N-Main-St-Canton-IL/38691035/) | 4031 | The listing aerial confirms the west-projecting showroom. The indexed listing photo describes DAVIS lettering beside a service area. Bay count, lettering and trim are inferred. The model preserves the former dealership and does not claim it is trading here today. |
| [2061 · Slaight’s Yamaha Polaris Cub Cadet](https://www.slaights.com/locations) | 5082 | The dealer identifies all three brands. The marked 2051 listing aerial labels the turquoise T-shaped roof immediately north, corroborating the location. Display mowers, showroom glass, entrance and garage doors are illustrative. |
| [2075 · Lakeland Community Church](https://lakelandcanton.org/) | 2189 | The church photograph shows a curved pale fascia, two round red tile piers, black glazing, a blue stripe, yellow crossing, thin supports and a bench. Entry proportions follow the image. The west-facing position is estimated from the parking lot. |
| [2081 · The Loft of Canton](https://seniorcarefinder.com/providers/19351/il/canton/the-loft-rehab-nursing-of-canton) | 2478 | The entrance photo shows a dark gable, brick piers, a row of chairs and glass doors. Four roof wings follow the star-shaped footprint. Window counts, landscaping and exact gable height are inferred. |
| [2091 · Farm King](https://www.loc8nearme.com/illinois/canton/farm-king/2921254/) | 5340 | Local photography shows raised red capitals, heavy red trim on a pale field, four slim posts, black-framed entry, outdoor bins and yellow stripes. The projected west bay is 18 m wide. Service doors, signpost and yard stock are estimates. |
| [2111 · Davis Ford](https://www.davisford.net/) | 865 | The dealer lists 2111 N Main. The long east-west roof and inventory rows beside Alder follow the aerial. Architectural trim, signboard, showroom glazing and service bays are inferred. |

## Entrance details

- The [church’s entrance photograph](https://lakelandcanton.org/_next/static/media/AFP_LakelandChurch-3.458e346c.jpg) shows the curved canopy about twice as wide as the bank of five glass panels. I scaled the five panels to approximately 4.8 m, matched the 9.7 m canopy to that ratio and modeled its rounded ends as separate facets.
- The [Loft entrance](https://seniorcarefindercdn.azureedge.net/photos/8a88e966-9cc6-44e5-b051-6192a1fff02c.jpg?preset=fullsize) and [Chamber address](https://members.cantonillinois.org/members/member/the-loft-of-canton-rehabilitation-nursing-180) informed the sheltered entrance on the central west-facing section of the four-wing plan.
- The [Farm King entrance](https://s1.localdatacdn.com/il/canton/2921254/original/C6MtJRUSQn.jpg) and [retailer address](https://www.husqvarna.com/us/locations/farm-king-supply/?id=USF16074-3) informed the canopy geometry, four posts and automatic entry. Door widths and projection are estimates.
- [CEFCU’s Canton locator](https://www.cefcu.com/locations/member-center/canton) identifies a parking lot ATM at 2073 Main. The kiosk is on the small island between Walmart and Lakeland. The machine finish and exact placement are inferred.

These photos are visual references. The model uses locally generated artwork. Vehicle colors, number of parked cars, ground markings and local sign designs are interpretations. The evidence does not establish every detail or current occupancy.

## Checks

Both quality modes passed finite-value, UV-range and triangle checks using the local Babylon runtime. Thirteen independently culled meshes share one atlas. I viewed these meshes and the atlas at eighteen positions with offscreen OpenGL ES. The clearance test sampled the road network at roughly 22 cm intervals at the centerline and 3 m and 6 m either side. None of the 95,800 checks with a 1.55 m radius encountered the new collision volumes. Three straight lanes through the pump canopy cleared a separate 1.02 m test radius. These tests cover the new assets alone. They do not establish in-game frame rate.
