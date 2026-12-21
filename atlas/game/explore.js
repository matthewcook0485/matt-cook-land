import { instruments } from './instruments.js'
import { Navigation, Traveler, clamp } from './navigation.js'
import { Landscape } from './sound.js'
import { createChart } from './chart.js'

const $ = id => document.getElementById(id)
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const write = (el, str) => { if (el.textContent !== str) el.textContent = str }
const modal = () => document.querySelector('dialog[open]')

export function createGame({ cities, switchCity, graphics, time, bubble }) {
  const scene = $('scene'), keys = new Set(), controller = new AbortController()
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: controller.signal })
  const click = (id, fn) => on($(id), 'click', fn)
  const storage = suffix => 'atlas:' + world.data.id + ':' + suffix
  let world, player, mix = new Landscape(), drag, stick, fast, toast, hint, lock = true
  let side = 0, move = 0, lastLabel = -Infinity, currentPlace
  const dials = instruments(controller.signal)
  const chart = createChart(visit, controller.signal)
  for (const { id, title } of cities) $('city').append(new Option(title, id))
  $('city').disabled = cities.length <= 1

  function reset() {
    keys.clear()
    drag = stick = fast = undefined
    move = side = 0
    $('stick').firstElementChild.style.transform = ''
    $('run').classList.remove('active')
  }
  function close() {
    modal()?.close()
    reset()
    scene.focus({ preventScroll: true })
  }
  function notice(message, ms = 3100) {
    clearTimeout(toast)
    $('toast').textContent = message
    $('toast').hidden = !message
    if (message) toast = setTimeout(() => { $('toast').hidden = true }, ms)
  }
  function loading(message) {
    lock = message != null
    $('loading').hidden = !lock
    $('loading').classList.remove('failed')
    $('retry').hidden = true
    $('progress').textContent = message ?? ''
    if (lock) {
      close()
      notice('')
    } else scene.focus({ preventScroll: true })
  }
  function failed(message) {
    loading(message || 'This level could not be opened.')
    $('loading').classList.add('failed')
    $('retry').hidden = false
  }
  function updateMode() {
    const car = player.driving
    write($('mode'), car ? 'Walk' : 'Drive')
    write($('move'), car ? 'Drive' : 'Walk')
    write($('run'), car ? 'Brake' : 'Run')
    write($('modifier'), car ? 'Brake' : 'Run')
    $('speed').hidden = !car
    $('hint').classList.remove('dismiss')
    clearTimeout(hint)
    hint = setTimeout(() => $('hint').classList.add('dismiss'), 7500)
    lastLabel = -Infinity
    refresh()
  }
  function refresh() {
    const p = player, a = p.yaw + p.look
    dials.show(world, p)
    scene.dataset.x = String(p.x)
    scene.dataset.y = String(p.y)
    scene.dataset.yaw = String(p.yaw)
    scene.dataset.mode = p.driving ? 'car' : 'foot'
    scene.dataset.camera = p.driving ? p.cockpit ? 'cockpit' : 'car' : p.follow ? 'follow' : 'foot'
    $('needle').setAttribute('transform', 'rotate(' + a * 180 / Math.PI + ' 22 22)')
    write($('azimuth'), compass[Math.round(a * 4 / Math.PI) & 7])
    if (p.driving) write($('speed').firstElementChild, String(Math.round(Math.abs(p.speed) * 2.23694)))
    const now = performance.now()
    if (now - lastLabel < 170) return
    lastLabel = now
    currentPlace = world.nearby(p.x, p.y, p.driving ? 6 : 12)
    const lane = world.road(p.x, p.y, false, true)
    write($('location'), currentPlace?.name || (lane && lane.d < 65 ? lane.road.name : 'Open country'))
    $('interact').hidden = p.driving || !currentPlace
    if (currentPlace) write($('action'), 'Read place notes')
  }
  function go(pose) {
    if (!player?.goto(pose)) return false
    close()
    notice('')
    updateMode()
    return true
  }
  function visit(stop) {
    if (!go(stop.pose)) {
      close()
      notice('Choose a spot on dry land inside the level.')
    } else if (stop.description) notice(stop.description, 5400)
  }
  function center() {
    player.look = 0
    player.pitch = player.driving ? 0 : .075
    player.zoom = 1
  }
  function zoom(factor) {
    if (lock || !(player.driving ? !player.cockpit : player.follow)) return
    player.zoom = clamp((player.zoom ?? 1) * factor, .8, 1.42)
  }
  function drive() {
    const heading = player.yaw + player.look
    if (!player.driving) align()
    if (!player.drive()) return notice('No clear road nearby.')
    if (player.driving && !player.cockpit)
      player.look = Math.atan2(Math.sin(heading - player.yaw), Math.cos(heading - player.yaw))
    if (!player.driving) player.yaw = heading
    mix.cue('gear')
    updateMode()
  }
  function align() {
    player.yaw += player.look
    player.look = 0
  }
  function camera() {
    if (!player.driving) align()
    player.pitch = player.driving ? 0 : .075
    player.look = 0
    if (player.driving) {
      player.cockpit = !player.cockpit
      notice(player.cockpit ? 'Driver view' : 'Chase view', 1200)
    } else {
      player.follow = !player.follow
      notice(player.follow ? 'Follow view' : 'First person', 1200)
    }
    refresh()
  }
  function read() {
    const place = world.nearby(player.x, player.y, 12)
    if (!place || player.driving) return
    notice([place.name, place.address, place.description].filter(Boolean).join(' · '), 7200)
    mix.cue('note')
  }
  function map() {
    reset()
    chart.open(world, player)
  }
  function guide() {
    reset()
    $('distance').value = player.zoom ?? 1
    $('controls').showModal()
  }
  function audioIcon() {
    $('audio').setAttribute('aria-pressed', String(mix.enabled))
    $('audio').setAttribute('aria-label', mix.enabled ? 'Mute sound' : 'Play sound')
  }
  async function audio() {
    try {
      await mix.toggle()
      audioIcon()
      notice(mix.enabled ? 'Sound on' : 'Sound off', 1350)
      if (mix.enabled) mix.cue('note')
    } catch {
      mix.dispose()
      mix = new Landscape()
      audioIcon()
      notice('Sound is unavailable in this browser.')
    }
  }
  function enter(nav, heights) {
    const nextWorld = new Navigation(nav, heights), nextPlayer = new Traveler(nextWorld)
    close()
    dials.reset()
    chart.reset()
    mix.dispose()
    mix = new Landscape()
    audioIcon()
    world = nextWorld
    player = nextPlayer
    currentPlace = null
    $('city').value = nav.id
    $('cityName').textContent = $('opening').textContent = nav.title
    document.title = nav.title + ' · Matt Cook Land'
    $('fiction').hidden = !nav.habitat
    $('bubble').checked = false
    $('time').value = 'day'
    let quality = 'auto'
    try { quality = localStorage.getItem(storage('graphics')) } catch {}
    $('profile').value = ['auto','eco','high'].includes(quality) ? quality : 'auto'
    graphics?.($('profile').value)
    time?.(false)
    bubble?.(false)
    updateMode()
  }
  function tick(dt, canMove = true) {
    if (!player || lock || modal() || document.hidden) return player
    const key = (...names) => Number(names.some(name => keys.has(name)))
    if (!drag && player.driving && player.look) {
      player.look *= Math.exp(-4.8 * Math.min(dt, .1))
      if (Math.abs(player.look) < .001) player.look = 0
    }
    if (canMove) {
      // Orbit a stationary walker freely. On departure, move along the
      // current view without rotating the camera a second time.
      if (!player.driving && player.look && (side || move || key('KeyW', 'KeyS', 'KeyA', 'KeyD',
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'))) align()
      player.step(dt, {
        move: clamp(move + key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'), -1, 1),
        side: clamp(side + key('KeyD') - key('KeyA'), -1, 1),
        turn: key('ArrowRight') - key('ArrowLeft'),
        fast: fast !== undefined || key('ShiftLeft', 'ShiftRight', 'Space') > 0,
      })
    } else player.stride = 0
    $('hud').classList.toggle('moving', player.stride > .12 || !!drag)
    mix.tick(player, world.data.sound, Math.min(.2, dt))
    refresh()
    return player
  }

  on(window, 'blur', reset)
  on(document, 'visibilitychange', reset)
  on(window, 'keydown', e => {
    if (lock || !player || e.ctrlKey || e.altKey || e.metaKey) return
    if (modal()) {
      if (e.code === 'KeyM' && !e.target.closest?.('input,select,textarea')) close()
      return
    }
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    keys.add(e.code)
    const actions = {
      KeyR: center, KeyF: drive, KeyM: map, KeyB: () => { if (player.driving) mix.cue('horn') },
      KeyE: read, KeyV: audio, KeyC: camera, Slash: guide, KeyH: () => { $('hud').hidden = !$('hud').hidden },
    }
    if (actions[e.code]) {
      e.preventDefault()
      actions[e.code]()
    }
  })
  on(window, 'keyup', e => keys.delete(e.code))
  on(scene, 'wheel', e => {
    e.preventDefault()
    zoom(Math.exp(clamp(e.deltaY * .001, -.2, .2)))
  })
  on(scene, 'dblclick', () => { if (!lock) center() })
  click('centerView', () => { center(); close() })
  on($('distance'), 'input', e => { player.zoom = Number(e.target.value) })
  on(scene, 'pointerdown', e => {
    if (lock || drag) return
    scene.setPointerCapture(e.pointerId)
    drag = e
  })
  on(scene, 'pointermove', e => {
    if (drag?.pointerId !== e.pointerId) return
    const delta = .005 * (e.clientX - drag.clientX)
    if (player.driving) player.look = clamp(player.look - delta, -Math.PI, Math.PI)
    else if (player.follow) player.look -= delta
    else player.yaw -= delta
    const chase = player.driving ? !player.cockpit : player.follow
    player.pitch = clamp(player.pitch + .0035 * (e.clientY - drag.clientY),
      chase ? -.52 : -1.15, chase ? .32 : 1.28)
    drag = e
  })
  function hold(button, down, motion, release) {
    on(button, 'pointerdown', e => {
      if (lock || !down(e)) return
      button.setPointerCapture(e.pointerId)
      motion?.(e)
    })
    if (motion) on(button, 'pointermove', motion)
    for (const event of ['pointerup','pointercancel','lostpointercapture']) on(button, event, release)
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    on(scene, event, e => { if (drag?.pointerId === e.pointerId) drag = undefined })
  }
  hold($('stick'), e => {
    if (stick !== undefined) return false
    stick = e.pointerId
    return true
  }, e => {
    if (e.pointerId !== stick) return
    const r = $('stick').getBoundingClientRect(), radius = (r.width - 44) / 2
    const dx = e.clientX - r.x - r.width / 2, dy = r.y + r.height / 2 - e.clientY
    const length = Math.max(radius, Math.hypot(dx, dy))
    side = Math.abs(dx) < 4 ? 0 : dx / length
    move = Math.abs(dy) < 4 ? 0 : dy / length
    $('stick').firstElementChild.style.transform = 'translate(' + side * radius + 'px,' + -move * radius + 'px)'
  }, e => {
    if (e.pointerId !== stick) return
    stick = undefined
    move = side = 0
    $('stick').firstElementChild.style.transform = ''
  })
  hold($('run'), e => {
    if (fast !== undefined) return false
    fast = e.pointerId
    $('run').classList.add('active')
    return true
  }, null, e => {
    if (e.pointerId !== fast) return
    fast = undefined
    $('run').classList.remove('active')
  })
  click('localMap', map)
  click('where', map)
  click('open', map)
  click('help', guide)
  click('cam', camera)
  click('drive', drive)
  click('audio', audio)
  click('interact', read)
  click('retry', () => location.reload())
  for (const button of document.querySelectorAll('.close')) on(button, 'click', close)
  on($('map'), 'close', () => { if (!$('map').open) chart.reset() })
  click('save', () => {
    close()
    try {
      localStorage.setItem(storage('pin'), JSON.stringify([player.x, player.y, player.yaw + player.look]))
      notice('Saved this view on your device')
    } catch { notice('Local storage is unavailable.') }
  })
  click('restore', () => {
    close()
    try {
      const pose = JSON.parse(localStorage.getItem(storage('pin')))
      if (!pose || !go(pose)) notice('No saved view is available for this level.')
    } catch { notice('Could not read the saved view.') }
  })
  on($('profile'), 'change', () => {
    const profile = $('profile').value
    graphics?.(profile)
    try { localStorage.setItem(storage('graphics'), profile) } catch {}
  })
  on($('time'), 'change', () => time?.($('time').value === 'dusk'))
  on($('bubble'), 'change', () => bubble?.($('bubble').checked))
  on($('city'), 'change', async () => {
    const id = $('city').value
    if (id === world.data.id) return
    close()
    $('opening').textContent = cities.find(c => c.id === id)?.title ?? 'City atlas'
    loading('Opening the level…')
    try { await switchCity(id) }
    catch (e) { failed(e.message) }
  })

  return {
    enter, tick, loading, failed, notice, goto: go,
    get player() { return player },
    get world() { return world },
    stats({ fps, scale, draws, triangles, tiles }) {
      if (!$('controls').open) return
      const fields = [
        Number.isFinite(fps) && fps.toFixed(1) + ' fps',
        Number.isFinite(scale) && Math.round(scale * 100) + '% scale',
        Number.isFinite(draws) && draws + ' draws',
        Number.isFinite(triangles) && Math.round(triangles / 1000) + 'k triangles',
        Number.isFinite(tiles) && tiles + ' tiles',
      ]
      write($('stats'), fields.filter(Boolean).join(' · '))
    },
    dispose() {
      controller.abort()
      mix.dispose()
      close()
      dials.reset()
      chart.reset()
      clearTimeout(toast)
      clearTimeout(hint)
      world = player = null
      $('city').replaceChildren()
    },
  }
}
