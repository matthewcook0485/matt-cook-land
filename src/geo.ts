// Canton, Illinois geography. The game frame is a local East-North-Up tangent plane at ORIGIN:
// +x east, +y up, +z south (so -z is north and a camera with yaw 0 looks north).

export const ORIGIN = {lat: 40.556415, lon: -90.034846} as const

// US Census TIGER/Line 2025 municipal bounds for Canton, IL.
export const CITY_BOUNDS = {west: -90.085797, south: 40.531437, east: -89.969763, north: 40.600745} as const

// Ground height of the origin above the WGS84 ellipsoid, used only as the first guess before the
// tiles under the player are loaded. Google tiles use ellipsoid heights (NAVD88 minus a geoid
// separation of roughly -33 m in Illinois); the open terrain provider reports heights above sea level.
export const ORIGIN_HEIGHT_GUESS = {photoreal: 168, open: 201} as const

const A = 6378137
const E2 = 0.0066943799901413165
const DEG = Math.PI / 180

export interface LatLon {lat: number; lon: number}
export interface Local {x: number; z: number}

function radii(latDeg: number) {
  const s = Math.sin(latDeg * DEG)
  const w = Math.sqrt(1 - E2 * s * s)
  return {meridian: A * (1 - E2) / (w * w * w), prime: A / w}
}

const R = radii(ORIGIN.lat)
export const METERS_PER_DEG_LAT = R.meridian * DEG
export const METERS_PER_DEG_LON = R.prime * Math.cos(ORIGIN.lat * DEG) * DEG

export function latLonToLocal(lat: number, lon: number): Local {
  return {x: (lon - ORIGIN.lon) * METERS_PER_DEG_LON, z: -(lat - ORIGIN.lat) * METERS_PER_DEG_LAT}
}

export function localToLatLon(x: number, z: number): LatLon {
  return {lat: ORIGIN.lat - z / METERS_PER_DEG_LAT, lon: ORIGIN.lon + x / METERS_PER_DEG_LON}
}

const corners = [
  latLonToLocal(CITY_BOUNDS.south, CITY_BOUNDS.west),
  latLonToLocal(CITY_BOUNDS.north, CITY_BOUNDS.east),
]
export const CITY_EXTENT = {
  minX: corners[0].x,
  maxX: corners[1].x,
  minZ: corners[1].z,
  maxZ: corners[0].z,
}
export const CITY_CENTER: Local = {
  x: (CITY_EXTENT.minX + CITY_EXTENT.maxX) / 2,
  z: (CITY_EXTENT.minZ + CITY_EXTENT.maxZ) / 2,
}

// Compass heading in degrees clockwise from north for a camera yaw (radians, CCW about +y).
export function headingDegrees(yaw: number): number {
  return (((-yaw / DEG) % 360) + 360) % 360
}

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
export function cardinal(heading: number): string {
  return CARDINALS[Math.round(heading / 45) % 8]
}

export function wrapAngle(a: number): number {
  return a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2))
}

export function formatLatLon(lat: number, lon: number): string {
  return `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(5)}°${lon >= 0 ? 'E' : 'W'}`
}
