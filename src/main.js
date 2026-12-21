import { World, Player, clamp, heading } from './world.js'
import { View } from './render.js'
import { Sound } from './sound.js'
import { replay, walk } from './route.js'
const $ = (id) => document.getElementById(id)
let timeout
function note(msg, duration = 4200) {
  $('toast').textContent = msg
  $('toast').hidden = false
  clearTimeout(timeout)
  timeout = setTimeout(() => ($('toast').hidden = true), duration)
}
function fail(msg) {
  if (!$('loading').hidden) $('progress').textContent = msg
  else note(msg, 9000)
}
window.addEventListener('error', (e) => fail(e.message))
window.addEventListener('unhandledrejection', (e) => fail(e.reason?.message || 'Please reload to retry.'))
const openDialog = () => document.querySelector('dialog[open]')
const keys = new Set()
const pressed = (...list) => +list.some((k) => keys.has(k))
const direction = (a) =>
  ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][((Math.round((a * 4) / Math.PI) % 8) + 8) % 8]
function init(pkg, heights) {
  if (pkg.format !== 1) throw Error('Unsupported city format')
  const world = new World(pkg, heights),
    p = new Player(world)
  const scene = $('scene'),
    view = new View(scene, world, fail),
    sound = new Sound(pkg.sound)
  let walkingHint = $('hint').innerHTML,
    started = false,
    enabled = false,
    locked = false,
    first = 0,
    notice = 0
  let drag = null,
    stick = null,
    joyX = 0,
    joyY = 0,
    sprint = false
  let frames = [],
    ready = false
  const storageKey = 'mcl:' + pkg.id
  const save = () => [p.x, p.y, p.yaw]
  function restore([x, y, yaw, legacyId]) {
    // An older save can contain local coordinates. Use its outdoor stop instead.
    const pose = legacyId ? pkg.stops?.find((s) => s.id === legacyId)?.pose || pkg.start : [x, y, yaw]
    if (!pose.every(Number.isFinite) || !p.go(pose)) note('This saved view is unavailable.')
  }
  function audio() {
    enabled = !enabled
    if (!started) {
      sound.start()
      started = true
    }
    sound.mute(!enabled)
    $('wave').setAttribute('d', enabled ? 'M15 8q4 4 0 8m3-11q7 7 0 14' : 'm16 9 6 6m0-6-6 6')
    $('audio').setAttribute('aria-label', enabled ? 'Mute sound' : 'Turn sound on')
    note(enabled ? 'Sound on' : 'Sound off', 1200)
  }
  function camera() {
    if (p.driving) {
      p.cockpit = !p.cockpit
      note(p.cockpit ? 'Driver view' : 'Chase camera', 1100)
    } else {
      p.follow = !p.follow
      note(p.follow ? 'Following Matt' : 'First person', 1100)
    }
  }
  function drive() {
    if (!p.drive()) {
      note('No clear road nearby.')
      return
    }
    sound.play('car')
    $('hint').innerHTML = p.driving
      ? '<kbd>W S</kbd> Speed <b></b><kbd>A D</kbd> Steer <b></b><kbd>Shift</kbd> Brake'
      : walkingHint
    notice = performance.now() + 5200
  }
  function use() {
    const stop = p.action()?.stop
    if (!stop) return
    note([stop.name, stop.address, stop.description].filter(Boolean).join(' · '), 6500)
    sound.play('find')
  }
  function close() {
    openDialog()?.close()
    keys.clear()
    scene.focus({ preventScroll: true })
  }
  document.querySelectorAll('.close').forEach((b) => (b.onclick = close))
  function go(pose, description) {
    if (!p.go(pose)) {
      note('Select a point on dry land near a road.')
      return
    }
    close()
    if (description) note(description, 4700)
  }
  function settings() {
    keys.clear()
    $('controls').showModal()
    $('stats').textContent =
      pkg.version.slice(0, 8) +
      ' · ' +
      (pkg.proof ? 'Proof' : 'Blender') +
      ' · ' +
      view.loaded.size +
      ' chunks · ' +
      (
        (1000 * frames.length) /
        Math.max(
          1,
          frames.reduce((a, b) => a + b, 0),
        )
      ).toFixed(1) +
      ' fps · ' +
      scene.width +
      ' × ' +
      scene.height
  }
  const projection = pkg.map
  $('atlas').querySelector('img').src = projection.image
  const tx = (x) => (x - projection.west) / projection.span,
    ty = (y) => (projection.north - y) / projection.span
  const ctx = $('bounds').getContext('2d')
  ctx.strokeStyle = '#ffd87b'
  ctx.lineWidth = 3
  for (const part of pkg.city)
    for (const ring of part) {
      ctx.beginPath()
      for (const [x, y] of ring) ctx.lineTo(tx(x) * 1600, ty(y) * 1600)
      ctx.closePath()
      ctx.stroke()
    }
  $('attribution').textContent = pkg.credit
  function matches() {
    const text = $('search').value.toLowerCase().trim()
    const roads = new Map()
    if (text)
      for (const r of pkg.roads) {
        if (!r.name || !r.name.toLowerCase().includes(text) || roads.has(r.name)) continue
        const j = Math.floor(r.p.length / 2) - 1,
          a = r.p[j],
          b = r.p[j + 1]
        roads.set(r.name, { name: r.name, pose: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, heading(a, b)] })
      }
    $('places').replaceChildren()
    const items = pkg.spawns
      .filter((s) => (s.name + ' ' + s.description).toLowerCase().includes(text))
      .concat([...roads.values()])
    if (text.length >= 2) {
      for (const b of pkg.buildings) {
        if (!(b.name?.toLowerCase().includes(text) || '#' + String(b.id).toLowerCase() === text)) continue
        const label = b.name || 'Outline #' + b.id
        if (items.some((s) => s.name === label)) continue
        const a = b.p[b.front || 0],
          z = b.p[((b.front || 0) + 1) % b.p.length]
        const target = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2]
        const street = world.road(...target) || world.road(...target, true)
        if (!street) continue
        const source =
          b.fictional ? 'Fictional business' : b.status === 'photo'
            ? 'Photo-informed facade'
            : b.status === 'drawing'
              ? 'Measured drawing reference'
            : b.status === 'location'
              ? 'Location evidence only'
              : 'Inferred facade'
        items.push({
          name: label,
          description: source + ' · Outline ' + b.id + ' · Estimated viewpoint',
          pose: [...street.p, heading(street.p, target)],
        })
        if (items.length >= 80) break
      }
    }
    if (!items.length) $('places').textContent = 'No matching place. Try another street name.'
    for (const s of items) {
      const b = document.createElement('button')
      b.textContent = s.name
      b.onclick = () => go(s.pose, s.description)
      $('places').append(b)
    }
  }
  function map() {
    if (openDialog()) return close()
    keys.clear()
    $('pin').style.left = 100 * tx(p.x) + '%'
    $('pin').style.top = 100 * ty(p.y) + '%'
    $('search').value = ''
    matches()
    $('map').showModal()
  }
  $('atlas').onclick = (e) => {
    const r = $('atlas').getBoundingClientRect(),
      x = projection.west + ((e.clientX - r.x) / r.width) * projection.span,
      y = projection.north - ((e.clientY - r.y) / r.height) * projection.span
    const s = world.road(x, y, true)
    if (world.safe(x, y)) go([x, y, s.yaw])
    else go([...s.p, s.yaw], 'Moved to the closest street')
  }
  $('search').oninput = matches
  $('open').onclick = map
  $('help').onclick = settings
  $('cam').onclick = camera
  $('drive').onclick = drive
  $('interact').onclick = use
  $('audio').onclick = audio
  $('save').onclick = () => {
    localStorage.setItem(storageKey, JSON.stringify(save()))
    close()
    note('View saved on this device')
  }
  $('restore').onclick = () => {
    const pos = JSON.parse(localStorage.getItem(storageKey))
    close()
    if (pos) restore(pos)
    else note('No saved view yet.')
  }
  window.onblur = () => {
    keys.clear()
    joyX = joyY = 0
    sprint = false
    drag = null
  }
  window.onkeydown = (e) => {
    if (locked || e.ctrlKey || e.altKey || e.metaKey) return
    if (openDialog()) {
      if (e.code === 'KeyM' && e.target !== $('search')) close()
      return
    }
    keys.add(e.code)
    if (e.repeat) return
    const fn = {
      KeyF: drive,
      KeyC: camera,
      KeyM: map,
      KeyE: use,
      KeyH: () => {
        $('hud').hidden = !$('hud').hidden
      },
      Slash: settings,
      KeyB: () => sound.play('horn'),
    }[e.code]
    if (fn) {
      e.preventDefault()
      fn()
    }
  }
  window.onkeyup = (e) => keys.delete(e.code)
  scene.onpointerdown = (e) => {
    scene.setPointerCapture(e.pointerId)
    drag = e
  }
  scene.onpointermove = (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return
    const delta = (e.clientX - drag.clientX) * 0.005
    if (p.driving) p.look -= delta
    else p.yaw -= delta
    p.pitch = clamp(p.pitch + (e.clientY - drag.clientY) * 0.0035, -1.15, 1.28)
    drag = e
  }
  scene.onlostpointercapture = () => {
    drag = null
  }
  $('stick').onpointerdown = (e) => {
    $('stick').setPointerCapture(e.pointerId)
    stick = e.pointerId
    pad(e)
  }
  function pad(e) {
    if (e.pointerId !== stick) return
    const r = $('stick').getBoundingClientRect()
    joyX = clamp((e.clientX - r.x - r.width / 2) / 37, -1, 1)
    joyY = clamp((r.y + r.height / 2 - e.clientY) / 37, -1, 1)
    $('stick').firstChild.style.transform = 'translate(' + joyX * 31 + 'px,' + -joyY * 31 + 'px)'
  }
  $('stick').onpointermove = pad
  $('stick').onlostpointercapture = () => {
    stick = null
    joyX = joyY = 0
    $('stick').firstChild.style.transform = 'none'
  }
  $('run').onpointerdown = (e) => {
    $('run').setPointerCapture(e.pointerId)
    sprint = true
  }
  $('run').onlostpointercapture = () => (sprint = false)
  function controls() {
    const fast = sprint || pressed('ShiftLeft', 'ShiftRight', 'Space')
    return {
      move: clamp(pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown') + joyY, -1, 1),
      side: clamp(pressed('KeyD') - pressed('KeyA') + joyX, -1, 1),
      turn: pressed('ArrowRight') - pressed('ArrowLeft'),
      run: fast,
      brake: fast,
    }
  }
  let prev = performance.now()
  const tick = (now) => {
    const delta = now - prev,
      dt = Math.min(0.12, Math.max(0.001, delta / 1000))
    prev = now
    if (
      ready &&
      delta > 0 &&
      !openDialog() &&
      (!view.software || !view.lastMove || now - view.lastMove < 300)
    ) {
      frames.push(delta)
      if (frames.length > 100) frames.shift()
    }
    if (!openDialog() && !locked) {
      if (!drag && p.driving) p.look *= Math.exp(-dt * 4)
      const input = controls()
      for (let t = 0; t < dt; t += 1 / 60) p.tick(Math.min(1 / 60, dt - t), input)
    }

    if (openDialog() && ready) {
      requestAnimationFrame(tick)
      return
    }
    ready = view.draw(p, dt)
    scene.dataset.state = ready ? 'ready' : 'streaming'
    scene.dataset.camera = p.driving
      ? p.cockpit
        ? view.cockpit ? 'cockpit' : 'pending'
        : view.car ? 'car' : 'pending'
      : p.follow
        ? view.rig ? 'follow' : 'pending'
        : 'walk'
    scene.dataset.tile = view.current
    scene.dataset.art = [...(view.attached(view.current) || [])].join(',')
    scene.dataset.detail = view.interactive ? 'moving' : 'full'
    if (ready && !first) {
      first = performance.now()
      $('loading').hidden = true
      notice = first + 11500
    }
    $('hint').style.opacity = !ready || p.driving || now < notice ? 1 : 0
    if (!p.driving && $('hint').childElementCount === 0) $('hint').innerHTML = walkingHint
    if (ready && p.driving && now > notice)
      $('hint').textContent = Math.round(Math.abs(p.speed) * 2.237) + ' mph'
    const street = world.road(p.x, p.y)
    const info = p.action(), action = info?.stop ? info : null
    scene.dataset.stop = action?.stop?.id || ''
    const buildingTile = action && pkg.outlines[action.stop.outlineId]
    scene.dataset.buildingTile = buildingTile && view.loaded.has(buildingTile) ? buildingTile : ''
    const loc =
      action?.stop?.name ||
      pkg.places?.find((s) => Math.abs(p.x - s.x) < s.w / 2 && Math.abs(p.y - s.y) < s.d / 2)?.name ||
      (street?.d < 38 && street.road.name) ||
      pkg.title
    $('location').textContent = loc
    $('azimuth').textContent = direction(p.yaw + p.look)
    $('mode').textContent = p.driving ? 'Walk' : 'Drive'
    $('run').textContent = p.driving ? 'Brake' : 'Run'
    if (started && enabled)
      sound.update(dt, {
        x: p.x,
        y: p.y,
        yaw: p.yaw,
        speed: p.speed,
        driving: p.driving,
        surface: street && street.d <= street.road.w + 1 ? 'asphalt' : 'grass',
        water: world.wet(p.x, p.y),
      })
    $('interact').hidden = !action
    if (action)
      $('interact').textContent = action.label + (matchMedia('(pointer: coarse)').matches ? '' : '  ·  E')
    requestAnimationFrame(tick)
  }
  $('bench').onclick = async () => {
    const original = { ...p }
    close()
    locked = true
    $('hud').inert = true
    scene.inert = true
    p.follow = false
    p.cockpit = false
    try {
      const results = await check({ p, pkg, view, scene, first, show: (msg) => note(msg, 12000) })
      $('results').textContent = results.join('\n')
    } catch (e) {
      $('results').textContent = 'Check failed. ' + e.message
    } finally {
      view.deferKey = view.reloadKey = null
      locked = false
      Object.assign(p, original)
      $('hud').inert = false
      scene.inert = false
      $('toast').hidden = true
      $('report').showModal()
    }
  }
  requestAnimationFrame(tick)
}
async function check({ p, pkg, view, scene, first, show }) {
  const out = [
    pkg.version.substring(0, 10) + ' · ' + scene.width + ' × ' + scene.height,
    'Initial frame ' + Math.round(first) + ' ms',
  ]
  const frame = () => new Promise((r) => requestAnimationFrame(r))
  async function waitFor(ready, label) {
    const deadline = performance.now() + 25000
    while (!ready()) {
      if (performance.now() > deadline) throw Error('Timeout waiting for ' + label)
      await frame()
    }
  }
  async function settle() {
    const tile = view.tile(p.x, p.y)
    await frame()
    await frame()
    await waitFor(() => view.current === tile && view.loaded.has(tile), tile)
  }
  function start(pose) {
    if (!p.go(pose)) throw Error('Blocked start at ' + pose.slice(0, 2))
  }
  show('Checking the Blender sign…')
  const edit = pkg.edits[0]
  if (!edit || !pkg.checkStart) return [...out, 'This city has no reference route.']
  start(pkg.checkStart)
  await settle()
  const count = view.visibleEditCopies(edit.tile)
  if (count !== 1) throw Error('Expected one visible copy of the shop sign. Found ' + count)
  out.push('Sign copies ' + count + ' · ' + edit.triangles + ' triangles')
  for (let i = 0; i < 236; i++) p.tick(1 / 60, { move: 1 })
  const stop = p.action()?.stop
  if (!stop || pkg.outlines[stop.outlineId] !== edit.tile) throw Error('Missing storefront stop')
  await settle()
  out.push('Walked to ' + stop.name + ' · exterior')
  if (pkg.proof) return out

  const { walk: points, drive, library } = pkg.check
  if (points) {
    show('Walking through the square…')
    start([...points[0], 0])
    await settle()
    let distance = 0, ticks = 0
    for (const _ of walk(p, points.slice(1))) {
      distance += p.speed / 60
      if (++ticks % (view.software ? 480 : 120) === 0) await frame()
    }
    if (p.action()?.stop !== stop) throw Error('Square walk missed the storefront')
    out.push('Square walk ' + Math.round(distance) + ' m · ' + stop.address)
  }

  // Use the original drive inputs for comparisons with earlier builds.
  function* driveOnly() {
    for (const [seconds, input] of drive.phases) {
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        p.tick(1 / 60, input)
        if (!input.brake && p.speed <= 0) throw Error('Unexpected stop')
        yield 'drive'
      }
    }
  }

  async function crossing(label, route, expected) {
    const target = expected[1]
    const stride = view.software ? (route ? 96 : 48) : 3
    out.push(label + ' · ' + stride + ' ticks per sample')
    for (const cold of [true, false]) {
      start(route ? route.start : drive.pose)
      if (!route && !p.drive()) throw Error('No car space')
      await settle()
      if (cold) {
        // This simulates a cold visual block. Navigation is never removed.
        await waitFor(() => !view.pending.has(target), target)
        view.evict(target)
        view.reloadKey = view.deferKey = target
      } else {
        await waitFor(() => view.loaded.has(target), target)
      }

      show(cold ? label + ' · cold crossing and U-turn…' : label + ' · repeating with cached blocks…')
      const keys = [view.tile(p.x, p.y)], headings = []
      let ticks = 0, miss = 0, peak = 0, samples = 0
      const begin = performance.now()
      let previous = begin
      for (const phase of route ? replay(p, route) : driveOnly()) {
        ticks++
        const block = view.tile(p.x, p.y)
        if (block !== keys.at(-1)) {
          if (phase !== 'drive') throw Error('Unexpected crossing on foot')
          if (keys.length === 1 && view.loaded.has(block) === cold) throw Error('Wrong tile cache state')
          keys.push(block)
          headings.push(p.yaw)
          view.deferKey = null
        }
        if (!view.loaded.has(block)) miss++
        if (ticks % stride === 0) {
          await frame()
          const now = performance.now()
          peak = Math.max(peak, now - previous)
          previous = now
          samples++
        }
      }
      if (keys.join(' ') !== expected.join(' ') || p.speed !== 0 ||
          Math.cos(headings.at(-1) - headings.at(-2)) > -0.995) throw Error('U-turn incomplete')
      await settle()
      await waitFor(() => view.loaded.has(target), target)
      if (route) {
        if (p.action()?.stop?.outlineId !== route.outline) throw Error('Sidewalk stop missing')
        // An adjacent tile can own the building even at the closest sidewalk point.
        const building = pkg.outlines[route.outline]
        if (!building) throw Error('Missing destination building')
        await waitFor(() => view.loaded.has(building), building)
      }
      const rate = (samples * 1000) / (previous - begin)
      out.push(
        (cold ? 'Cold' : 'Warm') + ' ' + keys.join(' / ') + ' · ' + ticks + ' ticks',
        rate.toFixed(1) + ' samples/s, max ' + Math.round(peak) + ' ms, ' + miss + ' ticks awaiting mesh',
      )
    }
  }
  if (drive) {
    const [origin, next] = pkg.checkTiles
    const street = p.world.road(drive.pose[0], drive.pose[1])
    await crossing((street?.road.name || 'Street') + ' U-turn', null, [origin, next, origin])
  }
  if (library) {
    await crossing(library.name, library, library.tiles)
    out.push(library.address + ' · public sidewalk')
  }
  out.push(view.software ? 'Software WebGL' : 'WebGL', 'Fixed simulation at 60 ticks/s')
  return out
}
async function main() {
  const [city, height] = await Promise.all([fetch('city.mcl'), fetch('land.bin')])
  if (!city.ok || !height.ok) throw Error('City download failed. Reload to retry.')
  const pkg = await new Response(city.body.pipeThrough(new DecompressionStream('gzip'))).json()
  $('progress').textContent = 'Bringing the streets into view…'
  init(pkg, new Int16Array(await height.arrayBuffer()))
}
main().catch((e) => fail(e.message))
