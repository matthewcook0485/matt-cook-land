import {CITY_CENTER, CITY_EXTENT, cardinal, formatLatLon, headingDegrees, localToLatLon} from './geo.ts'

export interface TourPose {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
}

// Yaw (CCW about +y) for a camera looking along the ground direction (dx, dz).
export function yawToward(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz)
}

// High oblique view from the south that frames the whole municipality.
export function overviewPose(): TourPose {
  const distance = 7000
  const pitch = -0.55
  return {
    x: CITY_CENTER.x,
    y: distance * Math.sin(-pitch),
    z: CITY_CENTER.z + distance * Math.cos(-pitch),
    yaw: 0,
    pitch,
  }
}

// A loop that descends to downtown, then circles the city limits at low altitude.
export function tourPoses(): TourPose[] {
  const inset = 700
  const corners = [
    {x: CITY_EXTENT.minX + inset, z: CITY_EXTENT.maxZ - inset},
    {x: CITY_EXTENT.minX + inset, z: CITY_EXTENT.minZ + inset},
    {x: CITY_EXTENT.maxX - inset, z: CITY_EXTENT.minZ + inset},
    {x: CITY_EXTENT.maxX - inset, z: CITY_EXTENT.maxZ - inset},
  ]
  const poses: TourPose[] = [overviewPose(), {x: 0, y: 230, z: 420, yaw: 0, pitch: -0.28}, {x: 0, y: 140, z: -420, yaw: 0, pitch: -0.2}]
  corners.forEach((c, i) => {
    const next = corners[(i + 1) % corners.length]
    poses.push({x: c.x, y: 420, z: c.z, yaw: yawToward(next.x - c.x, next.z - c.z), pitch: -0.3})
  })
  return poses
}

export interface PlaceLabel {
  title: string
  coords: string
  heading: string
  degrees: number
}

export function describePlace(street: string | null, x: number, z: number, yaw: number): PlaceLabel {
  const {lat, lon} = localToLatLon(x, z)
  const degrees = headingDegrees(yaw)
  return {title: street ?? 'Canton, IL', coords: formatLatLon(lat, lon), heading: cardinal(degrees), degrees}
}
