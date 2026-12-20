import { World, Player, clamp, heading } from './world.js'
import { View } from './render.js'
import { Sound } from './sound.js'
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
    sprint = false,
    action
  let frames = [],
    ready = false
  const storageKey = 'mcl:' + pkg.id
  const save = () => [p.x, p.y, p.yaw, p.room?.id]
  const restore = ([x, y, yaw, id]) => p.go([x, y, yaw], pkg.rooms.find((r) => r.id === id) || null)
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
    if (p.room) {
      note('Step outside for the follow camera.')
      return
    }
    if (p.driving) {
      p.cockpit = !p.cockpit
      note(p.cockpit ? 'Driver view' : 'Chase camera', 1100)
    } else {
      p.follow = !p.follow
      note(p.follow ? 'Following Matt' : 'First person', 1100)
    }
  }
  function drive() {
    if (p.room) {
      note('Step outside to drive.')
      return
    }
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
    const a = p.action()
    if (!a) return
    if (a.pose) {
      if (!p.go(a.pose, a.room)) {
        note('This entrance is blocked.')
        return
      }
      sound.play('door')
      if (p.room) note('Explore the room and approach objects to interact.', 2300)
    } else {
      note(a.text, 6500)
      sound.play(a.sound || 'find')
    }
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
          b.status === 'photo'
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
    $('pin').hidden = !!p.room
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
    scene.dataset.camera = p.room
      ? 'room'
      : p.driving
        ? p.cockpit
          ? view.cockpit
            ? 'cockpit'
            : 'pending'
          : view.car
            ? 'car'
            : 'pending'
        : p.follow
          ? view.rig
            ? 'follow'
            : 'pending'
          : 'walk'
    scene.dataset.tile = view.current
    scene.dataset.art = [...(view.loaded.get(view.current)?.userData.attached || [])].join(',')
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
    const street = p.room ? null : world.road(p.x, p.y)
    const loc =
      p.room?.name ||
      pkg.places?.find((s) => Math.abs(p.x - s.x) < s.w / 2 && Math.abs(p.y - s.y) < s.d / 2)?.name ||
      (street?.d < 38 && street.road.name) ||
      pkg.title
    $('location').textContent = loc
    $('azimuth').textContent = direction(p.yaw + p.look)
    $('mode').textContent = p.driving ? 'Walk' : 'Drive'
    $('run').textContent = p.driving ? 'Brake' : 'Run'
    $('drive').hidden = !!p.room
    if (started && enabled)
      sound.update(dt, {
        x: p.x,
        y: p.y,
        yaw: p.yaw,
        speed: p.speed,
        driving: p.driving,
        room: p.room?.id,
        surface: p.room ? 'interior' : street && street.d <= street.road.w + 1 ? 'asphalt' : 'grass',
        water: !p.room && world.wet(p.x, p.y),
      })
    action = p.action()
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
      view.deferKey = null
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
  async function wait() {
    const t = performance.now()
    await frame()
    await frame()
    while (!view.loaded.has(view.current)) {
      if (performance.now() - t > 25000) throw Error('Timeout ' + view.current)
      await frame()
    }
  }
  show('Checking the local Blender edit…')
  const edit = pkg.edits[0]
  if (!edit || !pkg.checkStart) return [...out, 'This city has no reference route.']
  p.go(pkg.checkStart)
  await wait()
  const count = view.blocks.children
    .filter((o) => o.name === edit.tile && o.visible)
    .reduce((sum, o) => sum + o.userData.editCopies, 0)
  if (count !== 1) throw Error('Expected one visible copy of the shop sign. Found ' + count)
  out.push('Sign copies ' + count + ' · ' + edit.triangles + ' triangles')
  for (let i = 0; i < 236; i++) p.tick(1 / 60, { move: 1 })
  const a = p.action()
  if (!a?.pose) throw Error('Door at ' + p.x.toFixed(2) + ' / ' + p.y.toFixed(2))
  p.go(a.pose, a.room)
  await wait()
  out.push('Walked to ' + a.room.name + ' · interior loaded')
  const exit = p.action()
  if (!exit?.pose) throw Error('Exit unavailable')
  p.go(exit.pose)
  await wait()
  out.push('Walked out · ' + view.current)
  if (pkg.proof) return out
  const walk = pkg.check.walk,
    drive = pkg.check.drive
  if (!walk || !drive) return out
  show('Walking through the square…')
  p.go([...walk[0], 0])
  await wait()
  let length = 0
  for (const [x, y] of walk.slice(1)) {
    p.yaw = Math.atan2(x - p.x, y - p.y)
    const limit = Math.ceil((Math.hypot(x - p.x, y - p.y) / 2.35) * 60) + 12
    for (let i = 0; i < limit && Math.hypot(p.x - x, p.y - y) > 0.025; i++) {
      const u = p.x,
        v = p.y
      p.tick(1 / 60, { move: 1 })
      length += Math.hypot(p.x - u, p.y - v)
      if (i % 240 === 239 && !view.software) await frame()
    }
    if (Math.hypot(p.x - x, p.y - y) > 0.026) throw Error('Route blocked')
    await frame()
  }
  if (!p.action()?.room) throw Error('Missing final entry')
  out.push('Square walk ' + Math.round(length) + ' m · reached door')
  for (const cold of [true, false]) {
    p.go(drive.pose)
    if (!p.drive()) throw Error('No car space')
    await wait()
    const [start, next] = pkg.checkTiles
    if (cold) {
      // Remove only the visual tile. Keep all collision and navigation.
      const pendingDeadline = performance.now() + 15000
      while (view.pending.has(next) && performance.now() < pendingDeadline) await frame()
      if (view.pending.has(next)) throw Error('Block request timed out')
      view.evict(next)
      view.reloadKey = next
      view.deferKey = next
    }
    const keys = [start],
      frames = []
    let steps = 0,
      previous = performance.now(),
      peak = 0,
      miss = 0
    show(cold ? 'Cold crossing and U-turn…' : 'Repeating with cached blocks…')
    for (const [seconds, input] of drive.phases) {
      for (let n = 0; n < Math.round(seconds * 60); n++) {
        p.tick(1 / 60, input)
        steps++
        const block = view.tile(p.x, p.y)
        if (block !== keys.at(-1)) {
          keys.push(block)
          view.deferKey = null
        }
        if (!view.loaded.has(block)) miss++
        if (!input.brake && p.speed <= 0) throw Error('Unexpected stop at ' + steps)
        if (steps % (view.software ? 48 : 3) === 0) {
          await frame()
          const now = performance.now()
          frames.push(now - previous)
          previous = now
          peak = Math.max(peak, frames.at(-1))
        }
      }
    }
    if (keys.join(' ') !== [start, next, start].join(' ') || p.speed !== 0) throw Error('U-turn incomplete')
    const deadline = performance.now() + 12000
    while (!view.loaded.has(next) && performance.now() < deadline) await frame()
    if (!view.loaded.has(next)) throw Error('Adjacent block did not arrive')
    const fps = (frames.length * 1000) / frames.reduce((a, b) => a + b, 0)
    out.push(
      (cold ? 'Cold' : 'Warm') + ' ' + keys.join(' / ') + ' · ' + steps + ' ticks',
      fps.toFixed(1) +
        ' fps @ ' +
        scene.width +
        '×' +
        scene.height +
        ', max ' +
        Math.round(peak) +
        ' ms, ' +
        miss +
        ' ticks awaiting mesh',
    )
  }
  out.push(view.software ? 'Software WebGL · 48 ticks per sample' : 'WebGL · 3 ticks per sample')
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
