# Jones Park gazebo

The [City of Canton](https://www.cantonillinois.org/city-of-canton/jones-park/) identifies the gazebo as the centerpiece. It lists the entertainment stage, war memorial and millennium clock separately. The modern views below show no fountain at the gazebo. This module contains no fountain or spray.

## Reference views

* [City close-up of the history exhibit](https://www.cantonillinois.org/wp-content/uploads/Gazebo-History-1.jpg) shows the flared display above the center pier. Brass lettering, dark mounts and rows of photos and plaques sit beneath the red ceiling.
* [City view from the steps](https://www.cantonillinois.org/wp-content/uploads/Gazebo-1.jpg) and [view past the painted electrical box](https://www.cantonillinois.org/wp-content/uploads/Gazebo-and-Painted-Electrical-Box-1.jpg) informed the arch profiles, handrails, masonry and color of the roof ridges.
* [City header, north ramp looking south](https://www.cantonillinois.org/wp-content/uploads/Jones-Park-Header.jpg) informed the two rows of iron handrails, balusters, ogee collars, central pier and service panel, red timber soffit, arched spans and corner posts. The N Style Studio storefront on East Side Square is visible on the left, consistent with this orientation.
* [City view with the steps](https://www.localopal.org/uploads/1/2/7/7/127716414/jones-park-canton-2-from-city-nov-2021_orig.jpg) shows the shingle pitch change, ribs, cupola, louvers, cap, arched cream headers, fascia inserts and stepped entrance. Temporary patriotic bunting is omitted. [Winter side view](https://www.localopal.org/uploads/1/2/7/7/127716414/jones-park-canton-3-from-city-nov-2021_orig.jpg) shows the ramp, position of the ironwork and depth of the soffit. Both are attributed to the city by [Local Opal](https://www.localopal.org/jones-park-canton.html).
* [University of Illinois, Mythic Mississippi](https://mythicmississippi.illinois.edu/files/2024/07/Canton-Jones-park-scaled.jpg) and [the clock approach](https://imagescdn.homes.com/i2/OENCQpzn-uijvGVuhiNr4JIY6Hi5aXf-hAzyZ2Lla2I/102/jones-park-canton-il.jpg?p=1) show the gazebo beyond the clock from the south.
* The supplied orthophoto crop helped estimate scale and placement. No source photos or pages are embedded. The runtime generates a texture atlas with original procedural materials and drawings.

## Model and limits

Dimensions are estimates in meters. No construction drawings or surveyed heights were available. The octagonal base measures 10.08 across the flats. The roof measures 11.28 across the flats. The model places the deck 0.614 above the center terrain sample, with a 7.602 high cap measured from the deck. A 2.64 wide ramp extends north from Z 9.24 to 18.20. The three modeled treads south of the deck end at Z −1.89. The actual risers, materials, utilities, small metal details and hidden faces are approximated.

The legible heading “HISTORY OF JONES PARK” appears on four faces in the model. The exact arrangement of the exhibit around the pier is uncertain. Six original illustrated panel designs fill its eight faces. They evoke earlier stands and downtown buildings. Simple rules stand in for unreadable captions. The drawings, panel order and trim dimensions are interpretations.

## Integration and checks

Use `parkCenter(scene, ground, low)` from `park-center.js`. Its optional fourth argument defaults to `{x:1.7,z:4.2,rotation:0,paving:.04}`. Call `update()` each frame so the shadow fallback follows scene lighting. Use `blocked(x,z,radius,vehicle)` for collision. The optional vehicle argument defaults to true for radii of at least 0.86 meters. The walk surface query `surface(x,z)` returns an absolute walking elevation, or null outside the deck, stairs and ramp. Keep the legacy Bandstand and Fountain meshes and collision radii disabled.

Babylon NullEngine tests passed in high, economy and performance modes. All three modes passed checks for finite vertex data, texture coordinates within the atlas, 16-bit vertex limits and nondegenerate triangles. On a synthetic slope a continuous 803-sample walking path crossed the stairs, passed beside the center column and descended the ramp without obstruction. The near model has four draw batches with the sun shadow map, five with the projected fallback. In performance mode the near model uses 13,680 triangles before the fallback, down from 15,808. Two isolated CPU perspective views checked the entrance silhouette and lettering from the ramp side. These tests do not measure browser frame rates.
