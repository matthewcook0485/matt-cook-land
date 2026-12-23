import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  type Scene,
  Vector3,
  BackSide,
} from 'three'
import {ORIGIN} from './geo.ts'

const DEG = Math.PI / 180

// Unit vector towards the sun in the game frame (x east, y up, z south) for an equinox-like
// declination at Canton's latitude. `hour` is local solar time.
export function sunDirection(hour: number, target = new Vector3(), declinationDeg = 12): Vector3 {
  const lat = ORIGIN.lat * DEG
  const dec = declinationDeg * DEG
  const h = (hour - 12) * 15 * DEG
  const east = -Math.cos(dec) * Math.sin(h)
  const north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(h) * Math.sin(lat)
  const up = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(h) * Math.cos(lat)
  return target.set(east, up, -north)
}

interface Palette {
  zenith: Color
  horizon: Color
  sun: Color
  light: number
  ambient: number
}

const DAY = {zenith: new Color(0x2f6fd0), horizon: new Color(0xbcd7f2), sun: new Color(0xfff3d6)}
const DUSK = {zenith: new Color(0x3a4f8c), horizon: new Color(0xf2a672), sun: new Color(0xff9b4d)}
const NIGHT = {zenith: new Color(0x03060f), horizon: new Color(0x111a33), sun: new Color(0x6f86c9)}

export function paletteFor(elevation: number, target: Palette): Palette {
  const e = Math.max(-0.35, Math.min(1, elevation))
  const dusk = smooth(-0.12, 0.12, e)
  const day = smooth(0.08, 0.4, e)
  target.zenith.copy(NIGHT.zenith).lerp(DUSK.zenith, dusk).lerp(DAY.zenith, day)
  target.horizon.copy(NIGHT.horizon).lerp(DUSK.horizon, dusk).lerp(DAY.horizon, day)
  target.sun.copy(NIGHT.sun).lerp(DUSK.sun, dusk).lerp(DAY.sun, day)
  target.light = 3.2 * smooth(-0.04, 0.3, e)
  target.ambient = 0.25 + 1.15 * smooth(-0.15, 0.35, e)
  return target
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const vertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w * 0.99999;
}`

const fragment = /* glsl */ `
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sunColor;
uniform vec3 sunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float up = clamp(d.y, -0.2, 1.0);
  float t = pow(max(up, 0.0), 0.55);
  vec3 color = mix(horizon, zenith, t);
  color = mix(color, horizon * 0.82, smoothstep(0.0, -0.2, d.y));
  float s = max(dot(d, sunDir), 0.0);
  color += sunColor * (pow(s, 900.0) * 3.0 + pow(s, 14.0) * 0.28 + pow(s, 3.0) * 0.07);
  gl_FragColor = vec4(color, 1.0);
}`

export class Atmosphere {
  readonly sun = new DirectionalLight(0xffffff, 3)
  readonly hemi = new HemisphereLight(0xcfe3ff, 0x6b6a55, 1)
  readonly fog = new Fog(0xbcd7f2, 9000, 38000)
  private readonly dome: Mesh
  private readonly material: ShaderMaterial
  private readonly palette: Palette = {zenith: new Color(), horizon: new Color(), sun: new Color(), light: 1, ambient: 1}
  private readonly dir = new Vector3()

  constructor(scene: Scene) {
    this.material = new ShaderMaterial({
      uniforms: {
        zenith: {value: new Color()},
        horizon: {value: new Color()},
        sunColor: {value: new Color()},
        sunDir: {value: new Vector3(0, 1, 0)},
      },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
    this.dome = new Mesh(new SphereGeometry(1000, 32, 16), this.material)
    this.dome.frustumCulled = false
    this.dome.renderOrder = -1000
    scene.add(this.dome, this.sun, this.sun.target, this.hemi)
    scene.fog = this.fog
  }

  // `lit` is false for photogrammetry tiles, which carry baked daylight and ignore scene lights.
  setHour(hour: number, lit: boolean): Vector3 {
    sunDirection(hour, this.dir)
    const p = paletteFor(this.dir.y, this.palette)
    const u = this.material.uniforms
    u.zenith.value.copy(p.zenith)
    u.horizon.value.copy(p.horizon)
    u.sunColor.value.copy(p.sun)
    u.sunDir.value.copy(this.dir)
    this.fog.color.copy(p.horizon)
    this.sun.color.copy(p.sun)
    this.sun.intensity = lit ? p.light : 0
    this.hemi.intensity = lit ? p.ambient : 0
    this.sun.position.copy(this.dir).multiplyScalar(1000)
    return this.dir
  }

  follow(camera: {position: Vector3}): void {
    this.dome.position.copy(camera.position)
    this.sun.target.position.copy(camera.position)
    this.sun.position.copy(camera.position).addScaledVector(this.dir, 1000)
  }

  get horizon(): Color {
    return this.palette.horizon
  }
}
