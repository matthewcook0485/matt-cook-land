# North Main Street field notes

This pass covers fourteen specific retail and service properties along the road from Spruce to Sycamore. It leaves the existing McDonald’s, Hy-Vee, high school and Walmart models intact. It does not verify nearby homes or every storefront on a multi-tenant parcel.

## Placement and appearance

The table identifies the original, zero-based Microsoft footprint numbers in `houses.json`. Coordinates are the centres of the local bounding rectangles in metres, east and north of Jones Park. I matched the reference street graph against the supplied 2025 USDA NAIP orthophoto in local projection. I used the roof shapes, parking orientation, cross streets and public street numbers to choose among footprints. I then constructed façade planes using each individual ring edge, aligning the eaves to the high point of the 3DEP ground around that footprint. The original walls and collisions remain in the game.

Three listing photos or their indexed descriptions support specific exterior treatments. For the rest the evidence supports the address and overhead layout. Their eye-level details are interpretations. No Street View panoramas or third-party photographs are included in these models.

| North Main Street | Footprint | X, Z in m | Evidence and interpretation |
| --- | ---: | ---: | --- |
| [AutoZone · 316 N Main St](https://www.autozone.com/locations/il/canton/316-n-main.html) | 668 | -68.7, 387.1 | Southwest retail parcel and pale roof by Spruce. The orange fascia, entry glazing and front bays are inferred. |
| [Associates in Dentistry · 336 N Main St](https://findadentist.ada.org/dentists-by-state/Illinois/Fulton/Canton) | 4708 | -61.7, 410.8 | Red-edged roof on the long office row. The wraparound eaves follow the aerial. Tenant bay positions, windows and trim are inferred. |
| [Rock Valley Physical Therapy · 370 N Main St](https://www.rockvalleypt.com/locations/canton-illinois) | 5300 | -51.7, 452.3 | Southwest Ash corner with red roofing, white end caps and angled parking visible overhead. Entrance treatment is modeled. |
| [Sherwin-Williams · 411 N Main St](https://www.sherwin-williams.com/store-locator/paint-store/canton/il/703026) | 666 | 13.2, 492.4 | Stepped white roof and parking off Ash. The entrance, sign, and color chips are inferred. |
| [BeMobile · 490 N Main St](https://www.verizon.com/business/locations/il/canton/490-n-main-st-a00000251366/) | 6470 | -58.2, 614.7 | Dark-roofed retail frontage south of Olive. The Verizon lettering, dark frame and display bays are inferred. |
| [Beltone · 511 N Main St](https://www.beltone.com/en-us/location/il/canton/0000600002) | 4746 | 6.3, 660.3 | Pale flat roof north of Olive. The awning and storefront colors use regional Beltone references. Local windows and sign dimensions are inferred. |
| [Walgreens · 555 N Main St](https://s3.us-east-2.amazonaws.com/media.myelisting.com/listings/11/296579/walgreens---canton-il-mp---r-2On-HpZ.pdf) | 4976 | 35.6, 700.8 | Local listing photograph. The local listing shows a raised glazed corner, red lettering, tan stone, red brick, green window awnings and the pharmacy lane. Dimensions are inferred. |
| [Papa Johns · 621 N Main St](https://www.loopnet.com/Listing/621-N-Main-St-Canton-IL/39049713/) | 4324 | 6.1, 774.0 | Local listing photograph. Listing image and Vine intersection support a white exterior, two signs and green edging. Door layout and wall dimensions are inferred. |
| [High Hope$ · 631 N Main St](https://www.shisha.com/listing/illinois/canton/high-hope/) | 5674 | 21.7, 791.8 | Narrow white roof between the pizza shop and package store. The sign and window rhythm are interpretations. |
| [Hardee’s · 638 N Main St](https://images1.showcase.com/d2/PkDd7Ic_do3bnWHQbT2ZnYDN8iawwF6pCAzQ_QmXFbE/document.pdf#page=1) | 1750 | -69.8, 809.4 | Local listing photograph. The listing shows a red pitched roof, tan trim, light brick, dark doors, wall star and roadside pylon. Their dimensions are estimated. |
| [Chubb’s Package Liquors · 651 N Main St](https://chargingnear.me/station/651-n-main-st-canton-il-61520) | 1807 | 13.4, 836.2 | Location checked against the EV charging record. South parking and roof step follow the aerial. Display windows and lettering are inferred. |
| [O’Reilly Auto Parts · 790 N Main St](https://locations.oreillyauto.com/en-us/il/canton/autoparts-5656.html) | 4407 | -42.7, 977.4 | West of Main, south of W Birch. Pale industrial roof and parking lot orientation from the aerial. Fascia and windows inferred. |
| [TBK Bank · 801 N Main St](https://www.tbkbank.com/locations/bank-801-n-main-st-canton-il/) | 381 | 20.6, 985.5 | The East Birch corner and east drive-through wing follow the roof outline. The teller fixtures, masonry and signs are inferred. |
| [Dairy Queen · 806 N Main St](https://www.dairyqueen.com/en-us/locations/il/canton/806-n-main-st/41599/) | 3011 | -63.8, 1052.9 | The west-side setback and long restaurant roof follow the aerial. Stone sign tower, windows, and branding are modeled estimates. |

## Cross-checks

- Upland’s [property listing](https://s3.us-east-2.amazonaws.com/media.myelisting.com/listings/11/296579/walgreens---canton-il-mp---r-2On-HpZ.pdf), pages 1, 4 and 7, documents the 555 N Main entrance, building materials and nearby retailers. The North Main and Vine frontage forms the upper left corner of the Walgreens lot in the supplied aerial.
- The [Secure Net Lease listing](https://images1.showcase.com/d2/PkDd7Ic_do3bnWHQbT2ZnYDN8iawwF6pCAzQ_QmXFbE/document.pdf), pages 1 and 8, identifies the Hardee’s site, roof profile, east-facing sign and drive-through. The hip roof in the model spans a small northwest indentation in the mapped footprint.
- The [621 N Main listing](https://www.showcase.com/621-n-main-st-canton-il-61520/39049713/) puts Papa Johns next to the signal at East Vine. The nearby long white roof to the north is assigned to 631 N Main using street-number order.
- The [651 N Main charger record](https://chargingnear.me/station/651-n-main-st-canton-il-61520) links to coordinates 40.5638836, −90.0346378, consistent with the eastern package-store parcel. The charger cabinet is shown outside the south wall. Its precise placement is estimated.
- [Beltone Central](https://beltonecentral.com/) provides a regional comparison for the tan brick, blue lettering and brown awning at 511. I could not verify that this image shows the Canton branch.
- The local [American Dental Association listings](https://findadentist.ada.org/dentists-by-state/Illinois/Fulton/Canton) and [Canton business directory](https://members.cantonillinois.org/list/ql/health-care-36) support the 336 N Main office address. The other plaques indicate the likely suite sequence. Their exact positions are unknown.

## Checks

Both quality settings built four culled meshes with one shared atlas in Babylon.js 8.56.2 using NullEngine. The module adds 25,686 vertices and 12,812 triangles across the entire corridor. All positions, normals, colors, and texture coordinates were finite. UVs stayed in bounds and all triangles had positive area. An offscreen GLES test viewed the actual generated meshes and texture at eighteen angles. It caught short lettering compressed by the sign atlas, a roof seam and glass repetition. The final model includes corrections for those issues.

Six freestanding sign posts are at least 11.79 m from the nearest playable street centreline. Extra sign posts, projecting vestibules and drive-through fixtures are visual details without their own collision volumes. These checks do not establish a frame rate in the full game.
