import {PerspectiveCamera, Scene, WebGLRenderer} from 'three'
import {CITY_CENTER, CITY_EXTENT, localToLatLon, headingDegrees} from './geo.ts'
import {Input} from './input.ts'
import {streetViewEmbedUrl, streetViewUrl, mapsUrl} from './links.ts'
import {Minimap} from './minimap.ts'
import {Autopilot, type Mode, Player} from './player.ts'
import {
  QualityGovernor,
  detectCapabilities,
  resolveLevel,
  type QualityChoice,
  type QualityLevel,
  type SourceKind,
} from './quality.ts'
import {
  forgetCredentials,
  loadCredential,
  loadSettings,
  saveCredential,
  saveSettings,
  type Settings,
} from './settings.ts'
import {Atmosphere} from './sky.ts'
import {StreetIndex, loadStreets} from './streets.ts'
import {describePlace, overviewPose, tourPoses} from './tour.ts'
import {UI} from './ui.ts'
import {World} from './world.ts'
import './style.css'

const BASE = import.meta.env.BASE_URL
const DAYLIGHT_HOUR = 14
const FAR = 40000

const settings: Settings = loadSettings()
const caps = detectCapabilities()
document.body.classList.toggle('touch', caps.mobile)

const canvas = document.getElementById('view') as HTMLCanvasElement
const renderer = new WebGLRenderer({
  canvas,
  antialias: !caps.mobile,
  powerPreference: 'high-performance',
  stencil: false,
  alpha: false,
})
renderer.setClearColor(0xa9c4dc)
const scene = new Scene()
const camera = new PerspectiveCamera(settings.fov, 1, 0.3, FAR)
camera.rotation.order = 'YXZ'
const atmosphere = new Atmosphere(scene)
const ui = new UI()
const input = new Input(ui.surface, ui.stickBase, ui.stickKnob)
input.bindButton(ui.jump, 'jump')
input.bindButton(ui.down, 'down')
input.bindButton(ui.sprint, 'sprint', true)
input.invertY = settings.invertY
const player = new Player()
const autopilot = new Autopilot()
const governor = new QualityGovernor()

let level: QualityLevel = resolveLevel(settings.quality, caps)
let world: World | null = null
let streets: StreetIndex | null = null
let minimap: Minimap | null = null
let credential = ''
let calibrated = false
let calibration = {stable: 0, elapsed: 0}
let startedAt = 0
let reportedKeyFailure = false
let lastHud = 0
let lastNear = camera.near
let lastFrame = performance.now()
let fps = 60

const CALIBRATION_TOLERANCE = 0.4
const CALIBRATION_SETTLE = 1.5
const CALIBRATION_LIMIT = 40
const CALIBRATION_PROBE_FROM = 4000
const CALIBRATION_PROBE_DROP = 8000

// Terrain and photogrammetry disagree with our ellipsoid guess by tens of metres, and coarse tiles
// disagree with fine ones by far more, so keep measuring the ground at the origin until the tiles
// settle, then pin it to y = 0.
function calibrateHeight(dt: number): void {
  if (calibrated || !world || !player.groundKnown) return
  calibration.elapsed += dt
  const ground = world.groundAt(0, 0, CALIBRATION_PROBE_FROM, CALIBRATION_PROBE_DROP)
  if (ground && Math.abs(ground.y) > CALIBRATION_TOLERANCE) {
    player.shiftY(world.recenterHeight(ground.y))
    player.resnap(world)
    calibration.stable = 0
  } else if (ground) {
    calibration.stable += dt
  }
  if ((calibration.stable >= CALIBRATION_SETTLE && !world.busy) || calibration.elapsed > CALIBRATION_LIMIT) calibrated = true
}

function lit(): boolean {
  return world?.kind === 'open'
}

function applyResolution(): void {
  const ratio = Math.max(0.5, Math.min(devicePixelRatio, level.pixelRatioCap) * governor.scale)
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / Math.max(1, innerHeight)
  camera.updateProjectionMatrix()
}

function applyHour(): void {
  atmosphere.setHour(lit() ? settings.hour : DAYLIGHT_HOUR, lit())
}

function persist(): void {
  saveSettings(settings)
}

// Opens above downtown, looking north, with the whole town streaming in around the player.
function spawnDowntown(): void {
  player.teleport(0, 0, 'fly', 240)
  player.yaw = 0
  player.pitch = -0.28
}

async function chooseSource(problem?: string): Promise<void> {
  autopilot.stop()
  ui.setLoading(false)
  const choice = await ui.showWelcome(
    {kind: settings.source, google: loadCredential('google'), ion: loadCredential('ion')},
    problem,
  )
  settings.source = choice.kind
  if (choice.kind !== 'open') saveCredential(choice.kind, choice.credential, choice.remember)
  persist()
  start(choice.kind, choice.credential)
}

function start(kind: SourceKind, key: string): void {
  world?.dispose()
  credential = key
  calibrated = false
  calibration = {stable: 0, elapsed: 0}
  reportedKeyFailure = false
  startedAt = performance.now()
  governor.reset()
  world = new World({
    kind,
    credential: key,
    renderer,
    camera,
    scene,
    level,
    caps,
    base: BASE,
    onError: message => {
      ui.toast(message)
      if (/rejected/.test(message) && !reportedKeyFailure) {
        reportedKeyFailure = true
        setTimeout(() => void chooseSource(message), 1200)
      }
    },
  })
  ui.applySettings(settings, lit())
  ui.setCredits(creditsFor(kind, []))
  applyHour()
  spawnDowntown()
  ui.setLoading(true, kind === 'open' ? 'Loading aerial imagery and terrain…' : 'Streaming photorealistic Canton…', 0)
}

function creditsFor(kind: SourceKind, tileCredits: string[]): string[] {
  const streetsCredit = 'Street names © OpenStreetMap contributors'
  if (kind === 'open') {
    return ['Imagery: USGS The National Map: Orthoimagery', 'Terrain: AWS Terrain Tiles (USGS 3DEP, SRTM)', streetsCredit]
  }
  return [...(tileCredits.length ? tileCredits : [kind === 'google' ? 'Google' : 'Google via Cesium ion']), streetsCredit]
}

function currentView() {
  const {lat, lon} = localToLatLon(player.position.x, player.position.z)
  return {lat, lon, heading: headingDegrees(player.yaw), pitch: (player.pitch * 180) / Math.PI, fov: 90}
}

function setMode(mode: Mode): void {
  autopilot.stop()
  if (mode === 'walk' && !player.groundKnown) {
    ui.toast('Waiting for ground tiles to load before walking.', 'info', 3500)
    return
  }
  player.setMode(mode)
  ui.setMode(player.mode)
}

function goto(x: number, z: number): void {
  autopilot.stop()
  player.teleport(x, z, player.mode, player.mode === 'walk' ? 0 : 140)
  ui.setLoading(true, 'Travelling…', 0)
}

ui.onMode = setMode
ui.onOverview = () => autopilot.start(player, [overviewPose()], 900, false)
ui.onTour = () => autopilot.start(player, tourPoses(), 260, true)
ui.onGoto = goto
ui.onQuality = (choice: QualityChoice) => {
  settings.quality = choice
  level = resolveLevel(choice, caps)
  governor.scale = 1
  governor.errorBoost = 0
  governor.reset()
  world?.applyLevel(level)
  applyResolution()
  persist()
}
ui.onFov = fov => {
  settings.fov = fov
  camera.fov = fov
  camera.updateProjectionMatrix()
  persist()
}
ui.onHour = hour => {
  settings.hour = hour
  applyHour()
  persist()
}
ui.onInvert = value => {
  settings.invertY = value
  input.invertY = value
  persist()
}
ui.onStats = value => {
  settings.stats = value
  ui.applySettings(settings, lit())
  persist()
}
ui.onStreetView = () => {
  const view = currentView()
  const embed = world?.kind === 'google' && credential ? streetViewEmbedUrl(credential, view) : null
  ui.openStreetView(embed, streetViewUrl(view))
}
ui.onMaps = () => window.open(mapsUrl(currentView()), '_blank', 'noopener')
ui.onChangeSource = () => void chooseSource()
ui.onForget = () => {
  forgetCredentials()
  ui.toast('Saved keys removed from this browser. The running session keeps using its key until you reload.', 'info', 5000)
}

input.onAction = action => {
  if (ui.blocking) return
  switch (action) {
    case 'toggle-mode': setMode(player.mode === 'fly' ? 'walk' : 'fly'); break
    case 'overview': ui.onOverview(); break
    case 'tour': ui.onTour(); break
    case 'menu': ui.toggleMenu(); break
    case 'street-view': ui.onStreetView(); break
    case 'stats': ui.onStats(!settings.stats); break
    case 'map': minimap?.cycleZoom(); break
  }
}
addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    ui.toggleMenu(false)
    ui.closeStreetView()
  }
})
addEventListener('resize', applyResolution)
ui.minimap.addEventListener('click', () => minimap?.cycleZoom())

function updateHud(now: number): void {
  if (!world) return
  const {x, z} = player.position
  const hit = streets?.nearest(x, z, 28) ?? null
  const label = describePlace(hit?.street.name || null, x, z, player.yaw)
  ui.setPlace(label.title, label.coords, label.heading, label.degrees)
  const feet = player.mode === 'walk' ? '' : `${Math.round(player.agl)} m above ground`
  ui.setReadout(feet, `${Math.round(player.speed * 2.237)} mph`)
  minimap?.draw(x, z, player.yaw)
  ui.setCredits(creditsFor(world.kind, world.attributions()))
  if (settings.stats) {
    const info = renderer.info
    const t = world.tiles
    const stats = (t as unknown as {stats: Record<string, number>}).stats
    ui.setStats([
      `${fps.toFixed(0)} fps  ${governor.avgMs.toFixed(1)} ms`,
      `resolution ${(governor.scale * 100).toFixed(0)}%  pixel ratio ${renderer.getPixelRatio().toFixed(2)}`,
      `error target ${t.errorTarget.toFixed(0)} px  (+${governor.errorBoost})`,
      `draws ${info.render.calls}  tris ${(info.render.triangles / 1000).toFixed(0)}k`,
      `geometries ${info.memory.geometries}  textures ${info.memory.textures}`,
      `tiles visible ${t.visibleTiles.size}  active ${t.activeTiles.size}`,
      `loading ${stats.downloading ?? 0}+${stats.parsing ?? 0}  failed ${stats.failed ?? 0}`,
      `cache ${(t.lruCache.cachedBytes / 1e6).toFixed(0)} / ${(t.lruCache.maxBytesSize / 1e6).toFixed(0)} MB`,
      `level ${level.name}  ${world.kind}`,
    ].join('\n'))
  }
  lastHud = now
}

function frame(now: number): void {
  requestAnimationFrame(frame)
  const dtMs = now - lastFrame
  lastFrame = now
  const dt = dtMs / 1000
  fps += (1000 / Math.max(1, dtMs) - fps) * 0.08
  if (!world) return

  input.enabled = !ui.menuOpen && !ui.blocking
  const controls = input.enabled ? input.read() : input.controls
  if (!input.enabled) {
    controls.moveX = controls.moveZ = controls.lookX = controls.lookY = 0
    controls.jump = controls.down = controls.sprint = false
    controls.speedWheel = 0
  }
  if (autopilot.active && input.steering) autopilot.stop()
  if (autopilot.active) autopilot.update(dt, player)
  else player.update(dt, controls, world)

  calibrateHeight(dt)

  const waiting = player.waiting || (player.stalled && player.mode === 'walk')
  if (waiting) {
    ui.setLoading(true, player.waiting ? 'Streaming Canton…' : 'Loading ground…', world.loadProgress)
  } else {
    ui.setLoading(false)
  }

  camera.position.copy(player.position)
  camera.rotation.set(player.pitch, player.yaw, 0)
  const near = Math.min(25, Math.max(0.25, player.agl * 0.08))
  if (Math.abs(near - lastNear) > lastNear * 0.15) {
    camera.near = near
    camera.updateProjectionMatrix()
    lastNear = near
  }
  atmosphere.follow(camera)
  world.update(governor.errorBoost)
  renderer.render(scene, camera)

  const ready = !player.waiting && now - startedAt > 4000 && !document.hidden
  if (ready && settings.quality === 'auto' && governor.sample(dtMs)) applyResolution()
  if (now - lastHud > 100) updateHud(now)
}

interface CantonDebug {
  player: Player
  world: () => World | null
  renderer: WebGLRenderer
  goto: (x: number, z: number) => void
  snapshot: () => Record<string, unknown>
}

;(window as unknown as {canton: CantonDebug}).canton = {
  player,
  world: () => world,
  renderer,
  goto,
  snapshot: () => ({
    position: player.position.toArray(),
    yaw: player.yaw,
    mode: player.mode,
    grounded: player.grounded,
    groundKnown: player.groundKnown,
    calibrated,
    groundY: player.groundY,
    waiting: player.waiting,
    kind: world?.kind ?? null,
    visible: world?.tiles.visibleTiles.size ?? 0,
    errors: world?.errorCount ?? 0,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    pixelRatio: renderer.getPixelRatio(),
  }),
}

async function boot(): Promise<void> {
  applyResolution()
  ui.setMode(player.mode)
  ui.applySettings(settings, settings.source === 'open')
  requestAnimationFrame(frame)
  try {
    streets = await loadStreets(`${BASE}data/streets.json`)
    minimap = new Minimap(ui.minimap, streets)
    ui.attachStreets(streets, [
      {label: 'Downtown / Jones Park', x: 0, z: 0},
      {label: 'North edge', x: CITY_CENTER.x, z: CITY_EXTENT.minZ + 250},
      {label: 'South edge', x: CITY_CENTER.x, z: CITY_EXTENT.maxZ - 250},
      {label: 'East edge', x: CITY_EXTENT.maxX - 250, z: CITY_CENTER.z},
      {label: 'West edge', x: CITY_EXTENT.minX + 250, z: CITY_CENTER.z},
    ])
  } catch (error) {
    console.warn('street names unavailable', error)
  }

  const requested = new URLSearchParams(location.search).get('source') as SourceKind | null
  const preferred = requested ?? settings.source
  const key = preferred === 'open' ? '' : loadCredential(preferred)
  if (preferred === 'open' && requested === 'open') start('open', '')
  else if (preferred !== 'open' && key) start(preferred, key)
  else await chooseSource()
}

void boot()
