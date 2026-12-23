// Offline stand-ins for the remote tile services, so the full browser pipeline can be exercised
// without network access or API keys: Google Photorealistic 3D Tiles, AWS Terrarium terrain and
// USGS aerial imagery. Geometry is authored in the game frame (x east, y up, z south).
import {deflateSync, crc32} from 'node:zlib'
import {Matrix4} from 'three'
import {WGS84_ELLIPSOID} from '3d-tiles-renderer'

export const ORIGIN = {lat: 40.556415, lon: -90.034846}
export const SESSION = 'mock-session'
export const VALID_KEY = 'TEST_KEY'
export const MOCK_ELLIPSOID_HEIGHT = 170

// Smooth ground: a 2% slope rising east plus a gentle swell running north-south.
export function groundHeight(x, z) {
  return 0.02 * x + 0.6 * Math.sin(z / 30)
}

export const BUILDING = {minX: -5, maxX: 5, minZ: -25, maxZ: -15, height: 8}

function glb({positions, colors, indices}) {
  const pos = Buffer.from(new Float32Array(positions).buffer)
  const col = Buffer.from(new Float32Array(colors).buffer)
  const idx = Buffer.from(new Uint32Array(indices).buffer)
  const bin = Buffer.concat([pos, col, idx])
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], positions[i + k])
      max[k] = Math.max(max[k], positions[i + k])
    }
  }
  const json = {
    asset: {version: '2.0'},
    extensionsUsed: ['KHR_materials_unlit'],
    scene: 0,
    scenes: [{nodes: [0]}],
    nodes: [{mesh: 0}],
    meshes: [{primitives: [{attributes: {POSITION: 0, COLOR_0: 1}, indices: 2, material: 0}]}],
    materials: [{doubleSided: true, pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, 1], metallicFactor: 0}, extensions: {KHR_materials_unlit: {}}}],
    buffers: [{byteLength: bin.length}],
    bufferViews: [
      {buffer: 0, byteOffset: 0, byteLength: pos.length, target: 34962},
      {buffer: 0, byteOffset: pos.length, byteLength: col.length, target: 34962},
      {buffer: 0, byteOffset: pos.length + col.length, byteLength: idx.length, target: 34963},
    ],
    accessors: [
      {bufferView: 0, componentType: 5126, count: positions.length / 3, type: 'VEC3', min, max},
      {bufferView: 1, componentType: 5126, count: colors.length / 3, type: 'VEC3'},
      {bufferView: 2, componentType: 5125, count: indices.length, type: 'SCALAR'},
    ],
  }
  let jsonBytes = Buffer.from(JSON.stringify(json))
  jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)])
  const padded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)])
  const header = Buffer.alloc(12)
  header.write('glTF', 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + jsonBytes.length + 8 + padded.length, 8)
  const chunk = (type, data) => {
    const head = Buffer.alloc(8)
    head.writeUInt32LE(data.length, 0)
    head.write(type, 4)
    return Buffer.concat([head, data])
  }
  return Buffer.concat([header, chunk('JSON', jsonBytes), chunk('BIN\0', padded)])
}

function terrainTile(x0, x1, z0, z1, step, withBuilding) {
  const nx = Math.max(1, Math.round((x1 - x0) / step))
  const nz = Math.max(1, Math.round((z1 - z0) / step))
  const positions = []
  const colors = []
  const indices = []
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx
      const z = z0 + ((z1 - z0) * j) / nz
      positions.push(x, groundHeight(x, z), z)
      const check = (Math.floor(x / 25) + Math.floor(z / 25)) & 1
      colors.push(check ? 0.32 : 0.38, check ? 0.5 : 0.56, check ? 0.28 : 0.32)
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i
      const b = a + 1
      const c = a + nx + 1
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }
  if (withBuilding) {
    const {minX, maxX, minZ, maxZ, height} = BUILDING
    const base = positions.length / 3
    const corners = [[minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ]]
    for (const [x, z] of corners) positions.push(x, groundHeight(x, z) - 1, z), colors.push(0.7, 0.35, 0.3)
    for (const [x, z] of corners) positions.push(x, height, z), colors.push(0.85, 0.5, 0.4)
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4
      indices.push(base + k, base + n, base + 4 + n, base + k, base + 4 + n, base + 4 + k)
    }
    indices.push(base + 4, base + 5, base + 6, base + 4, base + 6, base + 7)
  }
  return glb({positions, colors, indices})
}

const ENU = new Matrix4()
WGS84_ELLIPSOID.getEastNorthUpFrame((ORIGIN.lat * Math.PI) / 180, (ORIGIN.lon * Math.PI) / 180, MOCK_ELLIPSOID_HEIGHT, ENU)

function box(cx, cz, half, top) {
  // Tile-local 3D Tiles space is z-up: (east, north, up) = (x, -z, y).
  return [cx, -cz, top / 2, half, 0, 0, 0, half, 0, 0, 0, top / 2 + 5]
}

// Three levels: 4 km root, 2 km quadrants, 1 km leaves, centred so a leaf is centred on the origin.
function tileset(session) {
  const uri = name => `/v1/3dtiles/datasets/mock/files/${name}.glb?session=${session}`
  const quadrants = []
  const C = 500
  for (const qx of [-1, 1]) {
    for (const qz of [-1, 1]) {
      const cx = C + qx * 1000
      const cz = C + qz * 1000
      const children = []
      for (const lx of [-1, 1]) {
        for (const lz of [-1, 1]) {
          const lcx = cx + lx * 500
          const lcz = cz + lz * 500
          children.push({
            boundingVolume: {box: box(lcx, lcz, 500, 40)},
            geometricError: 0,
            content: {uri: uri(`leaf_${lcx}_${lcz}`)},
          })
        }
      }
      quadrants.push({
        boundingVolume: {box: box(cx, cz, 1000, 40)},
        geometricError: 40,
        refine: 'REPLACE',
        content: {uri: uri(`quad_${cx}_${cz}`)},
        children,
      })
    }
  }
  return {
    asset: {version: '1.0'},
    geometricError: 600,
    root: {
      transform: ENU.elements,
      boundingVolume: {box: box(C, C, 2000, 40)},
      geometricError: 300,
      refine: 'REPLACE',
      content: {uri: uri('root')},
      children: quadrants,
    },
  }
}

function contentFor(name) {
  const [kind, a, b] = name.split('_')
  if (kind === 'root') return terrainTile(-1500, 2500, -1500, 2500, 250, false)
  const cx = Number(a)
  const cz = Number(b)
  if (kind === 'quad') return terrainTile(cx - 1000, cx + 1000, cz - 1000, cz + 1000, 50, false)
  const half = 500
  const hasBuilding = BUILDING.minX >= cx - half && BUILDING.maxX <= cx + half && BUILDING.minZ >= cz - half && BUILDING.maxZ <= cz + half
  return terrainTile(cx - half, cx + half, cz - half, cz + half, 10, hasBuilding)
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
}

function json(status, body) {
  return {status, headers: {...CORS, 'content-type': 'application/json'}, body: Buffer.from(JSON.stringify(body))}
}

function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x, y)
      raw.set([r, g, b, a], row + 1 + x * 4)
    }
  }
  const chunk = (type, data) => {
    const head = Buffer.alloc(8)
    head.writeUInt32BE(data.length, 0)
    head.write(type, 4)
    const tail = Buffer.alloc(4)
    tail.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])) >>> 0, 0)
    return Buffer.concat([head, data, tail])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

function tileToLonLat(z, x, y, fx, fy) {
  const n = 2 ** z
  const lon = ((x + fx) / n) * 360 - 180
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + fy)) / n))) * 180) / Math.PI
  return {lat, lon}
}

const M_LAT = 111132.9
const M_LON = 111319.5 * Math.cos((ORIGIN.lat * Math.PI) / 180)

function localOf(lat, lon) {
  return {x: (lon - ORIGIN.lon) * M_LON, z: -(lat - ORIGIN.lat) * M_LAT}
}

function terrarium(z, x, y) {
  return png(256, 256, (px, py) => {
    const {lat, lon} = tileToLonLat(z, x, y, (px + 0.5) / 256, (py + 0.5) / 256)
    const local = localOf(lat, lon)
    const h = 201 + groundHeight(local.x, local.z)
    const v = h + 32768
    return [Math.floor(v / 256), Math.floor(v) % 256, Math.floor((v - Math.floor(v)) * 256), 255]
  })
}

function imagery(z, x, y) {
  return png(256, 256, (px, py) => {
    const grid = px % 32 === 0 || py % 32 === 0
    const base = (x + y) & 1 ? [92, 128, 78] : [112, 146, 92]
    return grid ? [60, 84, 60, 255] : [...base, 255]
  })
}

// Returns a response description for a request to a mocked remote host, or null if not mocked.
export function mockResponse(urlString, method) {
  const url = new URL(urlString)
  if (method === 'OPTIONS') return {status: 204, headers: CORS, body: Buffer.alloc(0)}

  if (url.host === 'tile.googleapis.com') {
    const key = url.searchParams.get('key')
    if (key !== VALID_KEY) return json(403, {error: {code: 403, message: 'The provided API key is invalid.'}})
    if (url.pathname === '/v1/3dtiles/root.json') return json(200, tileset(SESSION))
    const match = /files\/([^.]+)\.glb$/.exec(url.pathname)
    if (match) {
      return {status: 200, headers: {...CORS, 'content-type': 'model/gltf-binary'}, body: contentFor(match[1])}
    }
    return json(404, {error: 'not found'})
  }

  if (url.host === 's3.amazonaws.com' && url.pathname.includes('/terrarium/')) {
    const [z, x, y] = url.pathname.split('/terrarium/')[1].replace('.png', '').split('/').map(Number)
    return {status: 200, headers: {...CORS, 'content-type': 'image/png'}, body: terrarium(z, x, y)}
  }

  if (url.host === 'basemap.nationalmap.gov') {
    const [z, y, x] = url.pathname.split('/tile/')[1].split('/').map(Number)
    return {status: 200, headers: {...CORS, 'content-type': 'image/png'}, body: imagery(z, x, y)}
  }
  return null
}
