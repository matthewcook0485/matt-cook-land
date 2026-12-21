# Street signs and shopfronts

[Trade scene](scenes/trade.blend) adds 392 editable sets of outward-facing details to the existing square and district meshes. An object such as `Trade 966` has a `trade_outline` property linking it to its only shell. Its owner, `Outline 966`, still supplies the roof and walls. The model has no rooms. For the drive-in, a separate `Sunspur 5157` forecourt mesh and three vehicle instance points share the scene.

## What is invented

The [treatment register](trade.json) names every affected outline and separates the fictional signage from the normalized historical study. The 248 names in `names` describe scenery in the game. They include the drive-in and the lettered shops and workshops. Another seven names fill previously blank boards on shared buildings and have no independent location record. They are listed in `elmFascias` and `fultonFascias`. No name or display identifies a current occupant, opening time, price or business address in the real town.

| Area | Anchors kept | Art direction |
| --- | --- | --- |
| East Elm, Fulton Square | Existing shared shells, the tilted cup, bar, theater and mural panels | Three signs, graphic window displays and shallow canvas shades on East Elm. Four new signs on the arcade. Glazing, deliveries and service entrances on the returns at the mural gallery. |
| East Side Square | The 3537 block’s architectural details, doors and signs | Flower boxes, copper light fittings, mounted baskets, banners and printed display art. |
| Main and the commercial strips | Existing street-facing edges, heights and roof envelopes | Among formerly anonymous shops, 34 striped and 32 solid canvas awnings, 38 flat canopies and 31 corniced fronts. Exterior doors sit between divided display windows. Upper windows appear on taller downtown buildings. |
| North Main near East Sycamore | The mapped restaurant footprint at #5157 and its raised parapet | Sunspur is a fictional burger stand with a sun emblem, projecting porch, glazed entry, service hatch and illustrated menu. Its sloped forecourt includes parking, planters, tables, three vehicles and a signed northbound pickup lane. The apron is original art draped onto the terrain. |
| Fourth Avenue and industry | Street network and existing massing | 112 signed works and 94 numbered depots. Roll-up doors, glazing, protective trim, light fittings and divided office entries borrow the proportions of local shops. Orbit Tool at #966 and Midway Machine at #1868 are invented. |
| Other existing businesses and civic buildings | Authored entrance locations and signs | 37 sets of fascia, sill and glazing details, plus 9 civic portico treatments. |

The procedural shop and works assignments use [the same visual classification](../../author/architecture.py) as the shell and grounds layers. Some large anonymous footprints may stand in for a different use. Covered passages, specialist structures, dedicated replacements and the neighborhood batches remain the responsibility of their own scenes. The [square study](square.md) describes the original observations before the fictional signs were added.

At #4716 in the buffer near North Cypress Road, the inherited pond mask covers the east face of the depot. Keep that face as waterside scenery. The dry approach is on the opposite side at the loading door on edge 7. The collision check below samples five offsets from 0.68 to 3 metres in front of the 341 other newly designed shop and works entrances and at that one alternate approach. It does not establish a continuous path from the street at all sites.

## Regeneration and checks

The [shop and industrial kit](../../author/trade.py) and [Sunspur model](../../author/sunspur.py) use only local inputs and Blender's built-in lettering. After changing a footprint or entrance, rebuild its base district and the trade layer together. The renderer loads the same tile streams as the rest of the city. Small hardware and lettering use the common area-based detail thresholds. The 18 ground obstacles at Sunspur load with city navigation and do not depend on a mesh request.

```sh
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton trade
npm run build
node --test tests/trade.test.js
blender -b -Y -t 2 --factory-startup --python-exit-code 1 -P tests/trade_scene.py -- dist/chunks
```

The scene check matches the expected footprint set, verifies placement heights and checks for one copy of every saved trade mesh in the compiled tiles. The navigation test samples a car-sized corridor from North Main through the order lane to East Sycamore. It also checks pedestrian access to the exterior and permanent obstacles. This is a clearance test. Driving feel and readable signage require game review at the [locked viewpoints](../../tests/districts.mjs).
