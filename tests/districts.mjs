// [view name, [east m, north m, heading radians clockwise from north], ...expected outline tiles].
// The IDs identify nearby coverage to check at decode. Only visual review can establish visibility.
export const districts = [
  ['square', [16.5, -18, 1.82]],
  ['06-pine', [-341, -201, 2.45], 3308, 1814],
  ['chestnut', [-198, 79, -2.43], 2869, 23],
  ['jones', [-0.65, -13.5, 0.14]],
  ['retail', [22, 1073, 1.38], 5157],
  ['industry', [562, -798, -1.26], 966],
  ['marina', [4566.8, 1247.4, -2.99]],
  ['07-first', [110, -411, 1.1], 901, 6703],
  ['08-elm', [-385, -73, -2.56], 5088, 1573],
  ['09-third', [390, 167, -1], 2010, 5007],
  ['10-spruce', [-393, 349, -0.7], 4115, 2160],
  ['lake-breeze', [4698.073, 2103.016, -1.9]],
  ['east-elm', [51, -66, 2.58], 2678],
  ['civic', [25.4, 1322.7, 0.42]],
  ['wallace', [-949, -345, -2.74]],
  ['lakeland', [-1497, 2312, 2.7]],
  ['drive-through', [72, 1067, -1.06], 5157],
  ['warehouse', [691, -938, -1.58], 1868],
  ['main', [-23, 5, 0]],
  ['pine-street', [-331, -197, -1.35]],
  ['shoreline', [4653.1, 1950, -2.23]],
  ['lake-edge', [4657.8, 1954.7, -1.05]],
]

// Keep a shorter portrait itinerary covering each new block and the same district types.
export const portrait = [
  'square', '06-pine', 'chestnut', 'jones', 'retail', 'industry', 'marina',
  '07-first', '08-elm', '09-third', '10-spruce', 'wallace',
]
