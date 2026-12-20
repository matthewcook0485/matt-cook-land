# Canton traffic study

The public square's parked and moving traffic now use the same four body families. A shaded wheel well sits behind each contoured tire. High-detail models have a rim barrel and lip, inset brake rotor, raised spokes, lug marks and a separate cap. Steering and spin use the actual axle pivots. Housing trim, paired headlamp lenses, side reflectors, grille slats, a windshield border, wiper arms, door gaps, brightwork and projected sky colors provide the smaller cues. Braking and turn signals follow the simulation.

## Where detail changes

| Range from camera | High | Reduced |
|---|---|---|
| Up to 37 m | 4,366–4,546 triangles | 2,690–2,882 triangles |
| 37–64 m | 2,690–2,882 | 2,690–2,882 |
| 64–84 m | 2,690–2,882 | 594–746 |
| Farther | 594–746 | 594–746 |

The earlier model switched parked cars to a single 100-triangle silhouette featuring flat wheel discs after 35 m on reduced settings or 47 m on high. The replacement retains separate profiles and tires with depth at every distance. Its reflections approximate the sky, treeline, storefronts and road analytically. The vehicles are fictional. The color and occupancy at a particular stall are illustrative.

## Checks

A Babylon.js headless test ran for 1,900 simulation frames on each setting using the aligned street graph and real terrain. It sampled 30,400 moving car positions on high and 17,100 on reduced. No sampled center intersected the parked collision bounds at a 1.02 m radius. The test used street and terrain data with building and street furniture checks disabled to isolate point placement. Thirty-two of the 73 marked stalls contained a test vehicle. Elevation was checked at four wheel points on each vehicle. The vertical difference from the mapped ground ranged from approximately −0.9 to +6.9 mm. No invalid instance transform was detected. The OpenGL ES shader compile, link and standalone model rendering checks passed. These checks do not establish a frame rate on any device.
