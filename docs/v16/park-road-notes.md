# Jones Park street survey

The [city’s park definition](https://codelibrary.amlegal.com/codes/cantonil/latest/canton_il/0-0-0-6639) places Jones Park between North Main, East Chestnut, East Side Square and East Elm. The reconstruction uses the local 2025 USDA NAIP orthophoto at 0.75 metres per pixel, the Census road network, the [city’s park photographs](https://www.cantonillinois.org/city-of-canton/jones-park/) and the public [parking description](https://codelibrary.amlegal.com/codes/cantonil/latest/canton_il/0-0-0-7590).

## The route correction

The imported East Chestnut segment crossed the shopping center diagonally. The aerial shows two staggered junctions with North Main. West Chestnut joins at approximately 76 metres north of the game origin. East Chestnut runs along the north edge of the park about 47 metres north of the origin. The game splits North Main at the second junction, realigns the eastern elbow into the northeast approach and restores the missing ground floor along the former diagonal. The original Census geometry remains available in street_graph.json. Both game navigation and traffic use the corrected coordinates.

## What the imagery shows

Local coordinates are metres east and north of the origin. For inspection, the orthophoto was viewed with a five-metre grid. Subtracting a local brightness average made faded paint easier to distinguish from the pavement. No processed imagery is pasted onto the street.

| Area | Evidence | Modeled interpretation |
| --- | --- | --- |
| Main Street | Opposing diagonal rows, a gap at the theater, and a taper around City Hall | Angled bays and a curb extension near the Majestic. The western approach follows the broad bend past City Hall. |
| North of the stage | Rounded ends, pale paving and a dark vehicle parallel to the curb | Curved walks, a parallel space and a narrow paved border along East Chestnut |
| East Side Square | Diagonal vehicles on both sides and a bulge near Opera House Plaza | Paired stall rows, separate openings for the plaza and a pedestrian connection |
| South of the park | Perpendicular lines on both banks of a central aisle, a broad stripe near the south end of Main and three dark circles at the Elm walk | A two-ended aisle and three circular planted bowls. The aerial does not establish the function of the circles. |
| East Elm | Diagonal stripe patterns by the White Court approach | Channelizing hatches near the southeast return |

The layout has 73 modeled parking positions shared with the parked-car system. Placement and occupancy vary from the aerial. The separate parallel box is decorative. Markings at approximately 10–20 cm wide fall below the resolution of the imagery. Crossing locations use visible landings, breaks in parking and broad bright bands. Only the [East Elm and North Main stop](https://codelibrary.amlegal.com/codes/cantonil/latest/canton_il/0-0-0-7761) has a corresponding stop entry used at the square. Other paint, ramps, curb profiles, access dimensions, drains, surface repairs, planting and materials are estimates. The game allows two-way travel for exploration. Real [one-way rules](https://codelibrary.amlegal.com/codes/cantonil/latest/canton_il/0-0-0-7939) differ.

The street paint goes into the existing terrain raster, including its background worker. Raised curb edges, castings, ramps and three planters share one static mesh and one material. This local geometry requires no additional texture downloads.
