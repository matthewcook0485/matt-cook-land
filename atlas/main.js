import { Engine } from '@babylonjs/core/Engines/engine.js'
import { View } from './engine/view.js'
import { fetchAsset, requireThat, expand, level, navigation, cell } from './engine/contract.js'
import { createGame } from './game/explore.js'

const canvas = document.querySelector('#scene')
const params = new URLSearchParams(location.search)
const settings = { profile: 'auto', dusk: false, shell: false }
let levels,
  ui,
  engine,
  view,
  abort,
  ready = false,
  failed = false,
  last = 0,
  meter = 0,
  count = 0
function report(text, stop = false) {
  if (stop) {
    failed = true
    ready = false
    canvas.dataset.state = 'error'
    if (ui) ui.failed(text)
    else {
      document.querySelector('#progress').textContent = text
      document.querySelector('#retry').hidden = false
      document.querySelector('#retry').onclick = () => location.reload()
    }
  } else ui?.notice(text)
}
async function readJSON(record, signal) {
  return JSON.parse(new TextDecoder().decode(await expand(await fetchAsset(record, signal), 36e6)))
}
async function switchCity(id) {
  abort?.abort()
  abort = new AbortController()
  const { signal } = abort
  ready = failed = false
  ui.loading('Opening the level…')
  canvas.dataset.state = 'opening'
  view?.dispose()
  view = null
  try {
    const record = levels.find((m) => m.id === id)
    requireThat(record, 'Unknown level')
    const m = level(await readJSON(record, signal), id)
    const [nav, grid] = await Promise.all([readJSON(m.nav, signal), fetchAsset(m.ground, signal)])
    if (signal.aborted) return
    const ground = new Int16Array(grid)
    ui.enter(navigation(nav, ground, m), ground)
    view = new View(engine, m, report)
    last = performance.now()
    meter = last
    count = 0
    ui.loading('Preparing the streets…')
  } catch (e) {
    if (!signal.aborted) report(e.message, true)
  }
}
function frame() {
  if (!view || failed || document.hidden) return
  try {
    const t = performance.now(),
      dt = (t - last) / 1000
    last = t
    const p = ui.tick(dt, ready)
    const target = cell(view.pack, p.x, p.y)
    if (!view.pack.tiles[target]) throw Error('This level has no scenery for cell ' + target)
    const wasReady = ready
    const before = view.rendered
    ready = view.present(p, ui.world, dt, settings)
    canvas.dataset.tile = target
    if (!wasReady && ready) {
      canvas.dataset.state = 'ready'
      ui.loading(null)
    } else if (wasReady && !ready) {
      canvas.dataset.state = 'streaming'
      ui.loading('Opening the next block…')
    }
    if (before !== view.rendered) count++
    if (t - meter > 850) {
      ui.stats({
        fps: (count * 1000) / (t - meter),
        scale: view.scale,
        draws: view.draws,
        triangles: view.triangles,
        tiles: snapshot().active.length,
      })
      count = 0
      meter = t
    }
  } catch (e) {
    console.error(e)
    report(e.message, true)
  }
}
function snapshot() {
  const s = view?.stream
  const active = new Set()
  if (s) for (const { tile } of s.live.values()) if (s.complete(tile)) active.add(tile)
  return {
    id: view?.pack.id,
    ready,
    failed,
    tile: s?.tile,
    active: [...active],
    draws: view?.draws,
    triangles: view?.triangles,
    bytes: s?.bytes,
    width: canvas.width,
    height: canvas.height,
    rendered: view?.rendered,
    software: view?.software,
    pending: s?.jobs.size + s?.pending.length,
    meshes: view?.scene.meshes.length,
    scenes: engine.scenes.length,
    actor: view?.cast.active.get(view.pack.avatar)?.clip,
    details: view ? [...view.cast.active.keys()].map((a) => a.id).filter(Boolean) : [],
  }
}
async function start() {
  levels = await (await fetch('levels.json', { cache: 'no-cache' })).json()
  requireThat(levels.length && new Set(levels.map((m) => m.id)).size === levels.length, 'Invalid catalog')
  ui = createGame({
    cities: levels,
    switchCity,
    graphics: (q) => (settings.profile = q),
    time: (d) => (settings.dusk = d),
    bubble: (b) => (settings.shell = b),
  })
  const context = canvas.getContext('webgl2', {
    alpha: false,
    powerPreference: 'high-performance',
    antialias: false,
  })
  requireThat(
    context && globalThis.DecompressionStream,
    'Enable WebGL 2 and use a browser with gzip streaming.',
  )
  engine = new Engine(context, false, { preserveDrawingBuffer: false, stencil: false }, false)
  engine.onContextLostObservable.add(() => report('Graphics interrupted. Reopen to continue.', true))
  if (params.has('qa'))
    window.atlas = {
      ui,
      snapshot,
      switchCity,
      settings,
      get view() {
        return view
      },
      goto: async (pose) => {
        if (!ui.goto(pose)) throw Error('Obstructed pose')
        await new Promise(requestAnimationFrame)
        while (!failed && !ready) await new Promise(requestAnimationFrame)
        return snapshot()
      },
    }
  engine.runRenderLoop(frame)
  await switchCity(params.get('level') || levels[0].id)
}
start().catch((e) => {
  console.error(e)
  report(e.message, true)
})
