import {
  type Intersection,
  Matrix4,
  Mesh,
  type PerspectiveCamera,
  Raycaster,
  type Scene,
  Vector3,
  type WebGLRenderer,
} from 'three'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {TilesRenderer} from '3d-tiles-renderer'
import * as plugins from '3d-tiles-renderer/plugins'
import {acceleratedRaycast, computeBoundsTree, disposeBoundsTree} from 'three-mesh-bvh'
import {ORIGIN, ORIGIN_HEIGHT_GUESS} from './geo.ts'
import type {Capabilities, QualityLevel, SourceKind} from './quality.ts'

const {
  CesiumIonAuthPlugin,
  GLTFExtensionsPlugin,
  GoogleCloudAuthPlugin,
  TileCompressionPlugin,
  TilesFadePlugin,
  UnloadTilesPlugin,
  XYZTilesOverlay,
} = plugins

// The terrain plugins ship without type declarations in 3d-tiles-renderer 0.5.5.
interface TerrainPlugin {
  heightScale: number
}
const TerrariumMeshPlugin = (plugins as unknown as {
  TerrariumMeshPlugin: new (options: {
    url: string
    maxZoom: number
    overlay: unknown
    applyOverlayTexture: boolean
    projection: string
  }) => TerrainPlugin
}).TerrariumMeshPlugin

export const SOURCES = {
  googleAsset: '2275207',
  terrain: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  imagery: 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',
  imageryLevels: 18,
  terrainMaxZoom: 15,
} as const

const DEG = Math.PI / 180
const ENU_TO_GAME = new Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1)
const DOWN = new Vector3(0, -1, 0)

export interface WorldOptions {
  kind: SourceKind
  credential: string
  renderer: WebGLRenderer
  camera: PerspectiveCamera
  scene: Scene
  level: QualityLevel
  caps: Capabilities
  base: string
  onError: (message: string) => void
}

export interface GroundSample {
  y: number
  normal: Vector3
}

export interface WallSample {
  distance: number
  normal: Vector3
}

interface Traversable {
  traverse(callback: (object: unknown) => void): void
}

export class World {
  readonly tiles: InstanceType<typeof TilesRenderer>
  readonly kind: SourceKind
  private readonly camera: PerspectiveCamera
  private readonly renderer: WebGLRenderer
  private readonly scene: Scene
  private readonly raycaster = new Raycaster()
  private readonly hits: Intersection[] = []
  private readonly ground: GroundSample = {y: 0, normal: new Vector3(0, 1, 0)}
  private readonly wall: WallSample = {distance: 0, normal: new Vector3()}
  private readonly origin = new Vector3()
  private baseError: number
  private originHeight: number
  private errors = 0

  constructor(options: WorldOptions) {
    const {kind, credential, renderer, camera, scene, level, caps, base, onError} = options
    this.kind = kind
    this.camera = camera
    this.renderer = renderer
    this.scene = scene
    this.raycaster.firstHitOnly = true
    this.originHeight = kind === 'open' ? ORIGIN_HEIGHT_GUESS.open : ORIGIN_HEIGHT_GUESS.photoreal

    const tiles = new TilesRenderer()
    this.tiles = tiles

    if (kind === 'google') {
      tiles.registerPlugin(new GoogleCloudAuthPlugin({apiToken: credential, autoRefreshToken: true}))
    } else if (kind === 'ion') {
      tiles.registerPlugin(new CesiumIonAuthPlugin({apiToken: credential, assetId: SOURCES.googleAsset, autoRefreshToken: true}))
    } else {
      const overlay = new XYZTilesOverlay({url: SOURCES.imagery, levels: SOURCES.imageryLevels})
      tiles.registerPlugin(new TerrariumMeshPlugin({
        url: SOURCES.terrain,
        maxZoom: SOURCES.terrainMaxZoom,
        overlay,
        applyOverlayTexture: true,
        projection: 'ellipsoid',
      }))
    }

    const draco = new DRACOLoader().setDecoderPath(`${base}decoders/draco/`)
    const ktx = new KTX2Loader().setTranscoderPath(`${base}decoders/basis/`).detectSupport(renderer)
    tiles.registerPlugin(new TileCompressionPlugin({disableMipmaps: caps.mobile}))
    tiles.registerPlugin(new TilesFadePlugin({fadeDuration: 250, maximumFadeOutTiles: caps.mobile ? 20 : 50}))
    tiles.registerPlugin(new GLTFExtensionsPlugin({dracoLoader: draco, ktxLoader: ktx}))
    if (caps.mobile || level.name === 'low') {
      tiles.registerPlugin(new UnloadTilesPlugin({delay: 1500, bytesTarget: level.cacheMinMB * 1e6}))
    }

    this.baseError = kind === 'open' ? Math.max(2, level.errorTarget * 0.3) : level.errorTarget
    this.applyLevel(level)
    this.applyFrame()
    tiles.setCamera(camera)
    scene.add(tiles.group)

    if (kind !== 'open') {
      tiles.addEventListener('load-model', ({scene: model}: {scene: Traversable}) => {
        model.traverse(object => {
          const mesh = object as Mesh
          if (!mesh.isMesh) return
          mesh.raycast = function (this: Mesh, raycaster, intersects) {
            // The first probe through a tile builds its BVH; every later probe is logarithmic.
            if (!this.geometry.boundsTree) this.geometry.boundsTree = computeBoundsTree.call(this.geometry, {indirect: true})
            acceleratedRaycast.call(this, raycaster, intersects)
          }
        })
      })
      tiles.addEventListener('dispose-model', ({scene: model}: {scene: Traversable}) => {
        model.traverse(object => {
          const mesh = object as Mesh
          if (mesh.isMesh && mesh.geometry.boundsTree) disposeBoundsTree.call(mesh.geometry)
        })
      })
    }

    tiles.addEventListener('load-error', (event: {error?: Error; url?: string | URL}) => {
      this.errors++
      onError(describeFailure(kind, event.error, String(event.url ?? '')))
    })
  }

  get errorCount(): number {
    return this.errors
  }

  // True while tiles are still downloading or parsing, so measured heights may yet change.
  get busy(): boolean {
    const stats = (this.tiles as unknown as {stats: {downloading?: number; parsing?: number}}).stats
    return (stats.downloading ?? 0) + (stats.parsing ?? 0) > 0
  }

  applyLevel(level: QualityLevel): void {
    const {tiles} = this
    this.baseError = this.kind === 'open' ? Math.max(2, level.errorTarget * 0.3) : level.errorTarget
    tiles.lruCache.maxBytesSize = level.cacheMaxMB * 1e6
    tiles.lruCache.minBytesSize = level.cacheMinMB * 1e6
    tiles.downloadQueue.maxJobsPerOrigin = level.downloadJobs
    tiles.parseQueue.maxJobs = level.parseJobs
  }

  // Places the tileset so the local frame is x east, y up, z south at ORIGIN.
  private applyFrame(): void {
    const {group, ellipsoid} = this.tiles
    const frame = new Matrix4()
    ellipsoid.getEastNorthUpFrame(ORIGIN.lat * DEG, ORIGIN.lon * DEG, this.originHeight, frame)
    frame.invert()
    // The ENU frame is x east, y north, z up; remap it to x east, y up, z south.
    frame.premultiply(ENU_TO_GAME)
    frame.decompose(group.position, group.quaternion, group.scale)
    group.updateMatrixWorld(true)
  }

  // Lowers the whole world by `deltaY` metres so measured ground sits at y = 0; returns the shift
  // the caller must subtract from every position it holds.
  recenterHeight(deltaY: number): number {
    this.originHeight += deltaY
    this.applyFrame()
    return deltaY
  }

  update(errorBoost: number): void {
    const {tiles, camera, renderer} = this
    tiles.errorTarget = this.baseError + errorBoost
    camera.updateMatrixWorld()
    tiles.setResolutionFromRenderer(camera, renderer)
    tiles.update()
  }

  get loadProgress(): number {
    return this.tiles.loadProgress
  }

  attributions(): string[] {
    const out: string[] = []
    for (const item of this.tiles.getAttributions() as {type: string; value: unknown}[]) {
      if (item.type === 'string' && item.value) out.push(String(item.value))
    }
    return out
  }

  private cast(origin: Vector3, direction: Vector3, far: number): Intersection | null {
    const {raycaster, hits} = this
    raycaster.ray.origin.copy(origin)
    raycaster.ray.direction.copy(direction)
    raycaster.near = 0
    raycaster.far = far
    hits.length = 0
    ;(this.tiles as unknown as {raycast(r: Raycaster, out: Intersection[]): void}).raycast(raycaster, hits)
    let best: Intersection | null = null
    for (const hit of hits) if (!best || hit.distance < best.distance) best = hit
    return best
  }

  private normalOf(hit: Intersection, target: Vector3, fallback: Vector3): Vector3 {
    if (hit.face) return target.copy(hit.face.normal).transformDirection(hit.object.matrixWorld)
    return target.copy(fallback)
  }

  // Highest surface at (x, z) between `fromY` and `fromY - maxDrop`.
  groundAt(x: number, z: number, fromY: number, maxDrop: number): GroundSample | null {
    const hit = this.cast(this.origin.set(x, fromY, z), DOWN, maxDrop)
    if (!hit) return null
    this.ground.y = hit.point.y
    this.normalOf(hit, this.ground.normal, new Vector3(0, 1, 0))
    if (this.ground.normal.y < 0) this.ground.normal.negate()
    return this.ground
  }

  wallAhead(from: Vector3, direction: Vector3, far: number): WallSample | null {
    if (this.kind === 'open') return null
    const hit = this.cast(from, direction, far)
    if (!hit) return null
    this.wall.distance = hit.distance
    this.normalOf(hit, this.wall.normal, direction.clone().negate())
    if (this.wall.normal.dot(direction) > 0) this.wall.normal.negate()
    return this.wall
  }

  dispose(): void {
    this.scene.remove(this.tiles.group)
    this.tiles.dispose()
  }
}

export function describeFailure(kind: SourceKind, error: Error | undefined, url: string): string {
  const text = `${error?.message ?? ''} ${url}`
  const status = /\b(400|401|403|404|429)\b/.exec(text)?.[1]
  if (kind === 'google') {
    if (status === '403' || status === '401' || status === '400') {
      return `Google rejected the API key (HTTP ${status}). Enable the Map Tiles API and billing on the key, and allow this site in its referrer restrictions.`
    }
    if (status === '429') return 'Google Map Tiles API quota exceeded (HTTP 429). Try again later or raise the quota.'
  }
  if (kind === 'ion' && (status === '401' || status === '403')) {
    return `Cesium ion rejected the access token (HTTP ${status}). Use a token with access to asset 2275207.`
  }
  if (kind === 'open' && /arcgis|nationalmap/.test(url)) return 'USGS imagery tiles are unavailable right now; terrain keeps working.'
  return `Tile request failed${status ? ` (HTTP ${status})` : ''}: ${error?.message ?? url}`
}
