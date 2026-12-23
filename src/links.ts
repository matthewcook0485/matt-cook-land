export interface View {
  lat: number
  lon: number
  heading: number
  pitch?: number
  fov?: number
}

const clampFov = (fov: number) => Math.max(10, Math.min(100, Math.round(fov)))

export function mapsUrl({lat, lon}: View, zoom = 19): string {
  return `https://www.google.com/maps/@?api=1&map_action=map&center=${lat.toFixed(6)},${lon.toFixed(6)}&zoom=${zoom}&basemap=satellite`
}

// Opens Google's own Street View at the player's position. No key is required for this link.
export function streetViewUrl({lat, lon, heading, pitch = 0, fov = 90}: View): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}&heading=${Math.round(heading)}&pitch=${Math.round(pitch)}&fov=${clampFov(fov)}`
}

// Maps Embed API (free, unlimited) for an in-page Street View panel; needs a key with that API enabled.
export function streetViewEmbedUrl(key: string, {lat, lon, heading, pitch = 0, fov = 90}: View): string {
  const params = new URLSearchParams({
    key,
    location: `${lat.toFixed(6)},${lon.toFixed(6)}`,
    heading: String(Math.round(heading)),
    pitch: String(Math.round(pitch)),
    fov: String(clampFov(fov)),
  })
  return `https://www.google.com/maps/embed/v1/streetview?${params}`
}
