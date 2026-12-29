# Canton storefronts and lots · v32

Use **M** or tap the map to look up a street address or a shop. Try **Cup of Canton**, **MTZ Fitness**, **Canton Area Chamber**, **Hy-Vee**, **McDonald’s**, **Burger King**, **Super Wash** and **Black Maple Coffee**.

## Reading the evidence

The 2025 Illinois 911 Block 2 West imagery shows roof planes, site circulation and striping. State of Illinois and University of Illinois, planning use only. See [sources and licenses](../SOURCES.md). The imagery did not establish current wall finishes, sign colors or the exact dates of the views. Only original models and procedural materials ship. Trademarks identify establishments and imply no affiliation.

| Site | Local evidence and interpretation |
|---|---|
| [Hy-Vee](https://www.hy-vee.com/stores/1047), 825 N Main | [Local photograph](https://www.loc8nearme.com/illinois/canton/hy-vee/408822/) and [contractor aerial](https://www.hy-veeconstruction.com/webres/image/portfolio/rolling-remodels/canton/canton1-25.jpg) support the offset entrance, green hood, attached bays and service wing. v32 adds cart racks, curb breaks, aluminum tracks, pharmacy directions, coffee frontage and rear loading doors. Displays, accessory signs, vehicles and exact door positions are inferred. |
| [McDonald's #4791](https://www.mcdonalds.com/us/en-us/location/il/canton/10-e-sycamore/4791.html), 10 E Sycamore | Local north-south footprint, order islands, parking and east service volume. Estimated dark cassettes, reveal trim, service counter signs, menu cases and pickup markers. |
| [Burger King](https://www.bk.com/store-locator/store/11922), 210 N First | Local east-west footprint, parking rows, northern service lane and east loop. Inferred menu bank, bollards, door surrounds, service fittings, wood screen and fascia. Neither restaurant has a confirmed contemporary street photograph in this review. |
| [Cup of Canton](https://www.cupofcanton.com/), 52 E Elm | [Chamber Courier, June 2022 p. 3](https://www.cantonillinois.org/wp-content/uploads/June-2022-Chamber-Courier-2.pdf#page=3) shows the green boards, cup emblems and yellow script. It confirms China Inn closed in November 2021. The lettering is an original mesh drawing. The neighboring lease boundaries are estimates. |
| [Randolph Block](https://www.cfcproperties.com/gallery/the-randolph/), East Side Square | The owner's completed elevations show the contrasting cream wall, paired awnings, eight front windows, eleven side windows, stepped cornice, finials and plaque. [MTZ Fitness](https://mtz.fitness/virtual-tours/) lists 1 East Side. The two street bays remain separate. |
| 48 N Main | [Chamber](https://www.cantonillinois.org/wp-content/uploads/ChamberCourier-042020.pdf) and [local event photograph](https://www.getoutgarage.com/events/cruise-nights/IL/canton/canton-cruise-in-canton-il) inform the inset blue door, arched display, paired lights and Spoon River Partnership sign. Upper floor inferred. |
| Other routes | [Maurer-Stutz](https://www.mstutz.com/site-development) for the Canton Arby's site, [Official Time-Out](https://www.loopnet.com/Listing/68-E-Elm-St-Canton-IL/39215222/) for the exterior arch, [Champs Chicken](https://champschicken.com/locations/jd-streett-208-canton-canton-il/) for the Marathon affiliation at 510 E Linn, [Black Maple](https://blackmaplecoffee.com/locations) for Fifth Avenue and [Chamber](https://members.cantonillinois.org/list/category/automotive-15) for Super Wash and West Central Powersports. |

## Coverage

All 100 v31 structure IDs remain in the register. There are 130 structures in v32, including three open pump canopies. The additional 30 consist of 25 new primary inventory matches, Cup of Canton, MTZ Fitness, the Chamber and two pump canopies. Eleven more storefront bays have their own treatments, plus four service destinations. Some signs represent seasonal activity, announced openings or historical overlap. Physical addresses can support a placement without showing the exact lease limits or proving that two tenants operated concurrently.

The private working inventory has 346 records. Of the 330 within the municipality, 88 previous assignments were retained. The old Citgo record gave way to the Marathon evidence. The 241 previously unassigned records were reviewed as follows.

| Outcome | Count |
|---|---:|
| Primary storefront | 25 |
| Additional tenant bay | 10 |
| Service or concession | 4 |
| Fuel identity and canopy | 1 |
| Previously modeled landmark | 2 |
| Duplicate or alternate pin | 24 |
| Outside storefront scope, including civic, housing and park records | 97 |
| Source closed, plus China Inn confirmed by the Chamber | 8 |
| Uncertain shared site or service | 13 |
| Historical or conflicting evidence | 35 |
| Other unresolved | 22 |

Of the 16 records beyond the municipal boundary, two earlier assignments remain and Linn Street Liquors received a bay. The rest are outside scope (7), duplicates (1), conflicts (2) or unresolved (3). Counts describe the research inventory, not a current register of all enterprises. No tenant identity is inferred from an address alone. See the [v31 baseline](BUSINESSES.md).

## Authoring

Run `blender -b --factory-startup --python-exit-code 1 --python tools/forecourt.py -- ../research` from the checkout with Blender 4.3.2. This generates the nine lot GLBs and a private editable Canton-curbside.blend alongside the earlier kit. The script uses no photographic textures. The two sedan finishes share geometry. Static vehicles are scenery only.

`src/register.ts` retains structure keys, facing, colors and separate bay anchors. The existing building override supersedes store geometry and its parked cars. `src/forecourt.ts` shares stall transforms and pump spacing between the model and walk blockers. Detail comes from section-owned instances and batched opaque surfaces. Unloaded or distant buildings omit fixture meshes and signs. Only vehicle bodies, the main footprints and dispenser islands have walking blockers. Fine furniture remains decorative.

Run `npm ci`, `npm test`, `npm run build` and `node tools/release-audit.mjs`. For local QA only, build with `node tools/route.mjs` and serve qa-local/dist. The first 45 views in `/walk.html?views&shops&tier=0` preserve the v31 comparison set. Another 45 cover new streets and tenant details. Use `/walk.html?views&shops&tier=1&sample&to=6` to measure the same six camera positions without captures. These are fixed poses, separate from the walking route.
