// Offline assembly only. No scenery is built by this module or by the game.
import { readFileSync } from 'node:fs'

function canton(file) {
  return readFileSync(new URL('../../cities/canton/' + file, import.meta.url))
}
const source = (name) => JSON.parse(canton(name + '.json'))

// The Blender canopy study records every stem in 20 cm units except six
// replantings. Store decimetre anchors and a conservative trunk radius, so
// walking collision works even while the visual stream is cold.
function stems() {
  const roots = canton('life-stems.bin'), fit = canton('life-crowns.bin')
  const n = fit.readUInt32LE(4), m = fit.readUInt32LE(8), anchor = 12 + 4 * (n + m)
  if (fit.toString('ascii', 0, 4) !== 'CFIT' || roots.length !== 4 * n || fit.length !== anchor + 5 * m) {
    throw Error('Unmatched canopy sources')
  }
  // Artist overrides in author/life.py, expressed in integer decimetres.
  const edits = new Map([
    ['-4758,18470', [-4807, 18470]], ['-11922,-11044', [-11947, -11144]],
    ['47490,17358', [47436, 17406]], ['1228,-19496', [1256, -19454]],
    ['4946,6582', [4952, 6627]], ['29482,-3188', [29500, -3162]],
  ])
  const trail = JSON.parse(readFileSync(new URL('../packs/canton/stem-edits.json', import.meta.url)))
  for (const row of trail) {
    const [x, y, u, v] = row.map(a => Math.round(a * 10))
    edits.set(x + ',' + y, [u, v])
  }
  const buffer = Buffer.alloc((n + m) * 5)
  let count = 0
  for (let i = 0; i < n + m; i++) {
    const shape = fit.readUInt32LE(12 + 4 * i)
    if (!shape) continue
    const data = i < n ? roots : fit, offset = i < n ? 4 * i : anchor + 4 * (i - n)
    let x = data.readInt16LE(offset) * 2, y = data.readInt16LE(offset + 2) * 2
    const key = x + ',' + y
    if (edits.has(key)) {
      const dst = edits.get(key)
      edits.delete(key)
      x = dst[0]
      y = dst[1]
    }
    const diameter = (shape & 31) + ((shape >> 5) & 31) + ((shape >> 10) & 31) + ((shape >> 15) & 31)
    // Anchors normally use 20 cm. A low bit in each radius byte
    // retains the decimetre resolution of the edits.
    buffer.writeInt16LE(Math.floor(x / 2), count)
    buffer.writeInt16LE(Math.floor(y / 2), count + 2)
    buffer[count + 4] = (Math.min(46, Math.max(8, Math.round(diameter * 0.35))) << 2) | (x & 1) | ((y & 1) << 1)
    count += 5
  }
  if (edits.size) throw Error('Unmatched stem edits ' + [...edits.keys()].join(' '))
  return buffer.subarray(0, count).toString('base64')
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function cantonNav() {
  const game = source('city'), land = source('land'), { hull } = source('habitat')
  const square = source('square'), landmarks = source('landmarks'), trade = source('trade')
  const edges = new Map(), omitName = new Set()
  for (const entry of source('frontage-review')) {
    if (entry.primary === entry.id && ['replace', 'combine'].includes(entry.decision)) {
      edges.set(entry.outline, entry.edge)
    }
    if (entry.suppressLabel) omitName.add(entry.outline)
  }
  const buildings = [...source('buildings'), ...source('additions')].map(({ id, p, parts, name, front }) => ({
    id, p, parts, front: edges.get(id) ?? front ?? 0,
    // Retain destinations, not address labels attached to inferred houses.
    name: trade.names[id] ?? (!omitName.has(id) && name && !/^\d/.test(name) ? name : undefined),
    fictional: trade.names[id] ? true : undefined,
  }))
  const widths = source('frontage-ground').alleyHalfWidth
  widths['15574469-0-0'] = 1.68 // Match the authored narrow lane off Main Street.
  const roads = land.roads.map(({ id, name, p, w, a, b, class: kind }) => ({
    id, name, p, w: widths[id] ?? w, a, b, kind,
  }))
  const parkObjects = JSON.parse(readFileSync(new URL('../packs/canton/park-obstacles.json', import.meta.url)))
  const fleet = source('life-obstacles')
  const obstacles = [
    ...[square, landmarks, trade, fleet, ...['parks', 'stoops', 'yards', 'access'].map(source),
      ...source('replacements').active].flatMap(layer => layer.obstacles ?? []),
    ...source('frontage-collision').map(item => item.p), ...parkObjects,
    ...JSON.parse(readFileSync(new URL('../packs/canton/street-obstacles.json', import.meta.url))),
    ...JSON.parse(readFileSync(new URL('../packs/canton/lake-obstacles.json', import.meta.url))),
    ...JSON.parse(readFileSync(new URL('../packs/canton/verge-obstacles.json', import.meta.url))),
  ]
  // Park and plaza tree colliders already follow the parked cars in the fleet
  // layer. Nominal crown radii use species 4, 5 and 6 from author/orchard.py.
  const gardens = Object.values(source('life-gardens')).flatMap(group =>
    group.trees.map(([x, y, size], i) => [x, y, size * [5.18, 4.62, 4.97][i % 3]]))
  if (gardens.length !== fleet.garden) throw Error('Garden obstacle count mismatch')
  const canopies = gardens.map(([x, y, radius], i) => {
    const ring = fleet.obstacles[fleet.parked + i]
    if (!ring || Math.hypot((ring[0][0] + ring[2][0])/2 - x, (ring[0][1] + ring[2][1])/2 - y) > .002)
      throw Error('Garden obstacle alignment mismatch')
    return [obstacles.indexOf(ring), Math.round(radius * 100) / 100]
  })
  // Keep each exact shade-tree footprint once. The map only needs a pointer
  // to that collider and the illustrative crown radius supplied by the artist.
  const shade = JSON.parse(readFileSync(new URL('../packs/canton/shade-obstacles.json', import.meta.url)))
  for (const p of shade) {
    if (p.length !== 10) throw Error('Expected a ten-sided shade-tree footprint')
    const diameter = Math.hypot(p[0][0] - p[5][0], p[0][1] - p[5][1])
    const index = obstacles.push(p) - 1
    canopies.push([index, Math.round(diameter * 6 * 100) / 100])
  }
  const viewpoints = [
    ...game.spawns,
    ...landmarks.spawns,
    { name: 'Majestic marquee', pose: [-33, 15, -.73], description: 'Look up the west edge of Main Street toward the theatre.' },
    { name: 'Opera House Plaza', pose: [26, 10.5, 1.57], description: 'Cross the square toward the planted plaza.' },
    { name: 'Chestnut utility lines', pose: [-432, 78.5, -1.57], description: 'Look west along the curb and overhead wires. Pole positions and service details are inferred.' },
    ...source('stops'),
  ]
  const spawns = viewpoints.map(({ id, name, description, pose, address, outlineId }) => ({
    id: id || slug(name), name, description, pose, address, outlineId,
  }))
  const sound = source('life-sound').map(([x, y, r, type]) => ({ id: type + '-' + x + '-' + y, x, y, r, type }))
  const nav = {
    version: 1, habitat: true, id: game.id, title: game.title, start: game.start,
    spawns, roads, buildings, obstacles, canopies, decks: square.decks, sound, stems: stems(),
    grid: land.terrain, water: land.water, city: land.city, park: land.park,
    extent: [hull.center[0], hull.center[2], hull.deck_radius - 2],
    credit: game.credit, attribution: [
      ['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'],
      ['© Microsoft Global ML Building Footprints', 'https://github.com/microsoft/GlobalMLBuildingFootprints'],
      ['ODbL 1.0', 'https://opendatacommons.org/licenses/odbl/1-0/'],
      ['Data and edits', 'https://github.com/matthewcook0485/matt-cook-land/tree/main/cities/canton'],
      ['USDA NAIP · USGS 3DEP · US Census Bureau'],
    ],
  }
  return { nav, heights: canton('land.bin') }
}

export function fixtureNav(id = 'harbor', title = 'Port Aurora') {
  const box = (w, s, e, n) => [[w, s], [e, s], [e, n], [w, n]]
  const plots = [[-40, -34, -13, -15], [-28, 12, -14, 27], [15, 16, 25, 26], [16, -40, 30, -19], [-69, 15, -50, 40]]
  const start = [0, -20, 0]
  const nav = {
    version: 1, id, title, start,
    spawns: [
      { id: 'cross', name: 'Beacon Way', pose: start, description: 'Head north to the crossroads of this fictional harbor town.' },
      { id: 'bay', name: 'Breakwater', pose: [33, -3, 1.57], description: 'Basin Street ends at the waterfront.' },
      { id: 'park', name: 'Aurora Green', pose: [-8, 53, -.2], description: 'A strip of grass marks the north end of town.' },
    ],
    roads: [
      { id: 'beacon-s', name: 'Beacon Way', a: 's', b: 'o', w: 4, p: [[0, -95], [0, 0]] },
      { id: 'beacon-n', name: 'Beacon Way', a: 'o', b: 'n', w: 4, p: [[0, 0], [0, 95]] },
      { id: 'basin-w', name: 'Basin Street', a: 'w', b: 'o', w: 4, p: [[-95, 0], [0, 0]] },
      { id: 'basin-e', name: 'Basin Street', a: 'o', b: 'e', w: 4, p: [[0, 0], [38, 0]] },
    ],
    buildings: plots.map((rect, i) => ({
      id: 'plot-' + i, p: box(...rect), front: [2, 0, 0, 2, 0][i], fictional: true,
      name: ['Aurora Ice Co.', 'Chandlery', 'Tide Table', 'Ferry Hall', 'The Loft'][i],
    })),
    sound: [{ id: 'bay', x: 47, y: 0, r: 61, type: 'water' }, { id: 'park', x: -11, y: 68, r: 53, type: 'park' }],
    grid: { width: 11, west: -100, north: 100, step: 20, scale: .01 },
    water: [[box(40, -100, 100, 100)]], park: [[box(-55, 53, 32, 78)]], city: [[box(-69, -55, 40, 78)]],
    // Timber piles on the eastern quay, then the five projecting entryways.
    obstacles: [
      ...Array.from({ length: 30 }, (_, i) => box(39.25, i * 6 - 90.3, 39.85, i * 6 - 89.7)),
      ...plots.map(([w, s, e, n]) => {
        const x = (w + e) / 2
        return box(x - 1.73, s < 0 ? n : s - .44, x + 1.73, s < 0 ? n + .44 : s)
      }),
    ],
    decks: [], extent: [0, 0, 98], credit: 'Original fictional level',
  }
  return { nav, heights: Buffer.alloc(11 * 11 * 2) }
}
