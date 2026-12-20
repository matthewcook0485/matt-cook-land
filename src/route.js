// Deterministic simulation only. The caller sets the initial pose and decides
// when to render, delay a tile request, or measure a frame.
const hz = 60
const walkingSpeed = 2.35

export function* walk(p, points, phase = 'walk') {
  for (const [x, y] of points) {
    p.yaw = Math.atan2(x - p.x, y - p.y)
    // Smoothly accelerate and stop at each waypoint using only Player inputs.
    // Seven ticks reach walking speed within the 22 m/s² acceleration limit.
    const ramp = 7
    const distance = Math.hypot(p.x - x, p.y - y)
    const cruise = Math.max(ramp, Math.ceil((distance * hz) / walkingSpeed))
    const top = (distance * hz) / (cruise * walkingSpeed)
    for (let i = 1; i <= cruise + ramp; i++) {
      const move = top * Math.min(1, i / ramp, (cruise + ramp - i) / ramp)
      p.tick(1 / hz, { move })
      yield phase
    }
    if (Math.hypot(p.x - x, p.y - y) > 0.001) throw Error('Walk blocked near ' + [x, y])
  }
}

export function* replay(p, route) {
  const [x, y] = route.start
  if (p.room || p.driving || p.speed || Math.hypot(p.x - x, p.y - y) > 0.001)
    throw Error('Expected an outdoor start at ' + [x, y])
  yield* walk(p, route.approach, 'approach')
  if (!p.drive()) throw Error('Cannot enter car')
  let tick = 0
  for (const [ticks, input] of route.phases) {
    for (let i = 0; i < ticks; i++) {
      p.tick(1 / hz, input)
      tick++
      if (!input.brake && p.speed <= 0) throw Error('Drive blocked at tick ' + tick)
      yield 'drive'
    }
  }
  if (p.speed !== 0 || !p.drive()) throw Error('Could not stop and exit car')
  yield* walk(p, route.finish, 'finish')
  const [east, north, yaw] = route.end
  if (p.room || p.driving || Math.hypot(p.x - east, p.y - north) > 0.001)
    throw Error('Sidewalk destination missed')
  p.yaw = yaw
}
