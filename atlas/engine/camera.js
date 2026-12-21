// A radial boom keeps the eye on the current sight line even on fast turns.
// Ease the requested length and height, but never ease through solid geometry.
const damp = (a, b, rate, dt) =>
  Math.abs(a - b) < .001 ? b : b + (a - b) * Math.exp(-rate * Math.min(dt, .1))

export function followCamera(state, p, world, floor, dt) {
  const car = p.driving
  const chase = car ? !p.cockpit : p.follow
  const yaw = p.yaw + p.look
  const s = Math.sin(yaw), c = Math.cos(yaw)
  const jump = !state.chase || Math.hypot(p.x - state.x, p.y - state.y) > 12
  Object.assign(state, { x: p.x, y: p.y, chase })
  if (!chase) return { back: 0, height: floor + 1.64, tilt: p.pitch - (car ? .07 : 0) }
  const distance = (car ? 8.1 : 4.15) * (p.zoom ?? 1)
  const elevation = Math.max(-.08, Math.min(.88, (car ? .25 : .36) - p.pitch))
  const target = distance * Math.cos(elevation)
  const wanted = jump ? target : damp(state.back, target, 6, dt)
  let back = wanted
  for (let r = .2; ; r += .2) {
    const d = Math.min(r, wanted)
    if (!world.clear(p.x - s * d, p.y - c * d, .21)) {
      back = Math.max(0, d - .22)
      break
    }
    if (d === wanted) break
  }
  state.back = back
  state.floor = jump ? floor : damp(state.floor, floor, 17, dt)
  const blend = Math.min(1, back / (car ? 4 : 2.6))
  const focus = car ? 1.32 : 1.22
  const lift = back * Math.tan(elevation)
  const height = Math.max(world.floor(p.x - s * back, p.y - c * back) + .42,
    state.floor + (1 - blend) * 1.64 + blend * focus + lift)
  const tilt = (1 - blend) * (p.pitch - (car ? .07 : 0)) -
    blend * Math.atan2(height - floor - focus, Math.max(.1, back))
  return { back, height, tilt }
}
