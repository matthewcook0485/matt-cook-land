import { clusters } from "./clusters.ts";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { Point } from "./geo.ts";
import type { Scene } from "@babylonjs/core/scene";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
export function atlas(scene: Scene, shared?: Texture) {
  const mat = new StandardMaterial("Canton finishes", scene);
  mat.diffuseTexture =
    shared || new Texture("/art/surfaces.jpg", scene, false, false);
  mat.specularColor = new Color3(0.045, 0.043, 0.041);
  mat.backFaceCulling = false;
  class Tiles extends MaterialPluginBase {
    constructor() {
      super(mat, "Tiles", 180, {}, true, true);
    }
    isCompatible() {
      return true;
    }
    getCustomCode(stage: string, lang = 0) {
      if (stage !== "fragment") return null;
      return {
        CUSTOM_FRAGMENT_BEFORE_FOG:
          lang === 1
            ? `
#ifdef FOG
#ifdef DIFFUSE
if(idx==10.){
 let warmth=1.-smoothstep(.115,.64,uniforms.vFogColor.g);
 color=vec4f(color.rgb+warmth*baseColor.rgb*vec3f(2.3,1.19,.49),color.a);
}
#endif
#endif`
            : `
#ifdef FOG
#ifdef DIFFUSE
if(idx==10.)color.rgb+=(1.-smoothstep(.115,.64,vFogColor.g))*baseColor.rgb*vec3(2.3,1.19,.49);
#endif
#endif`,
        CUSTOM_FRAGMENT_UPDATE_ALPHA:
          lang === 1
            ? `let uvTile=fragmentInputs.vDiffuseUV;
 let idx=floor(uvTile.x/512.);
 let suv=uvTile-vec2f(idx*512.,0.);
 let offsetTile=vec2f(idx-floor(idx/4.)*4.,floor(idx/4.));
 baseColor=textureSampleGrad(diffuseSampler,diffuseSamplerSampler,(offsetTile+fract(suv)*.99+vec2f(.005))*.25,dpdx(suv)*.25,dpdy(suv)*.25);
 let grit=textureSampleGrad(diffuseSampler,diffuseSamplerSampler,(vec2f(.005,1.005)+fract(suv*5.)*.99)*.25,dpdx(suv)*1.25,dpdy(suv)*1.25).r;
 let detail=select(.24,.59,idx==3.||idx==4.||idx==5.);
 let fres=.04+.96*pow(clamp(1.-abs(dot(viewDirectionW,normalW)),0.,1.),5.);
 var surfaceColor=baseColor.rgb*(1.+(grit-.3)*detail);
 if(idx==10. || idx==12.){surfaceColor=mix(surfaceColor,vec3f(.58,.71,.83),fres*.6);}
 baseColor=vec4f(surfaceColor,baseColor.a);`
            : `vec2 uvTile=vDiffuseUV;
 float idx=floor(uvTile.x/512.);
 vec2 suv=uvTile-vec2(idx*512.,0.);
 vec2 offsetTile=vec2(mod(idx,4.),floor(idx/4.));
 baseColor=textureGrad(diffuseSampler,(offsetTile+fract(suv)*.99+.005)*.25,dFdx(suv)*.25,dFdy(suv)*.25);
 float grit=textureGrad(diffuseSampler,(vec2(.005,1.005)+fract(suv*5.)*.99)*.25,dFdx(suv)*1.25,dFdy(suv)*1.25).r;
 float detail=(idx==3.||idx==4.||idx==5.)?.59:.24;
 float fres=.04+.96*pow(clamp(1.-abs(dot(viewDirectionW,normalW)),0.,1.),5.);
 baseColor.rgb*=1.+(grit-.3)*detail;
 if(idx==10.||idx==12.)baseColor.rgb=mix(baseColor.rgb,vec3(.58,.71,.83),fres*.6);`,
      };
    }
  }
  new Tiles();
  return mat;
}
const scales = [
  2, 2.4, 2.4, 4, 5, 4, 1.4, 1.6, 3.2, 3.2, 1.6, 1.6, 6, 2.4, 2.8, 2,
];
export class Batch {
  p: number[] = [];
  uv: number[] = [];
  n: number[] = [];
  c: number[] = [];
  ix: number[] = [];
  vert(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number,
    color: number,
    k = 1,
  ) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.uv.push(u, v);
    this.c.push(
      (((color >> 16) & 255) / 255) * k,
      (((color >> 8) & 255) / 255) * k,
      ((color & 255) / 255) * k,
      1,
    );
  }
  face(
    v: Point[],
    m: number,
    color = 0xffffff,
    reverse = false,
    shade = 1,
    reflectionSpan?: number,
    horizon = 0,
  ) {
    const [a, b, c] = v,
      A = b[0] - a[0],
      B = b[1] - a[1],
      C = b[2] - a[2],
      D = c[0] - a[0],
      E = c[1] - a[1],
      F = c[2] - a[2];
    let x = B * F - C * E,
      y = C * D - A * F,
      z = A * E - B * D,
      l = Math.hypot(x, y, z) * (reverse ? -1 : 1) || 1;
    x /= l;
    y /= l;
    z /= l;
    const start = this.p.length / 3,
      scale = reflectionSpan || scales[m] || 1;
    for (let i = 0; i < v.length; i++) {
      let [u, h, w] = v[i],
        s = Math.abs(y) > 0.5 || Math.abs(z) > Math.abs(x) ? u : w,
        t = Math.abs(y) > 0.5 ? w : -h;
      this.vert(
        u,
        h,
        w,
        x,
        y,
        z,
        m === -1
          ? +(i === 1 || i === 2)
          : m * 512 +
              256 +
              (s / scale -
                Math.floor(
                  (Math.abs(y) > 0.5 || Math.abs(z) > Math.abs(x)
                    ? a[0]
                    : a[2]) / scale,
                )),
        m === -1
          ? +(i >= 2)
          : reflectionSpan
            ? 0.5 + (horizon - h) / reflectionSpan
            : t / scale,
        color,
        i < 2 ? shade : 1,
      );
    }
    this.ix.push(start, start + 1, start + 2);
    if (v.length === 4) this.ix.push(start, start + 2, start + 3);
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle: number,
    m: number,
    c = 0xffffff,
  ) {
    const ux = Math.cos(angle) * w * 0.5,
      uz = Math.sin(angle) * w * 0.5,
      vx = -Math.sin(angle) * d * 0.5,
      vz = Math.cos(angle) * d * 0.5;
    const a: Point[] = [];
    for (let k of [-1, 1])
      for (let [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        a.push([x + u * ux + v * vx, y + (k * h) / 2, z + u * uz + v * vz]);
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4;
      this.face([a[i], a[i + 4], a[j + 4], a[j]], m, c);
    }
    this.face([a[4], a[7], a[6], a[5]], m, c);
    this.face(a.slice(0, 4), m, c);
  }
  ground(
    p: number[],
    idx: number[],
    m: number,
    color: number,
    h: (x: number, z: number) => number,
    up = 0,
  ) {
    const start = this.p.length / 3,
      s = scales[m];
    const u0 = Math.floor((p[0] || 0) / s),
      v0 = Math.floor((p[1] || 0) / s);
    for (let i = 0; i < p.length; i += 2) {
      let x = p[i],
        z = p[i + 1];
      this.vert(
        x,
        h(x, z) + up,
        z,
        0,
        1,
        0,
        m * 512 + 256 + x / s - u0,
        z / s - v0,
        color,
      );
    }
    for (let i of idx) this.ix.push(start + i);
  }
  finish(name: string, mat: StandardMaterial) {
    if (!this.p.length) return null;
    let mesh = new Mesh(name, mat.getScene()),
      data = new VertexData();
    data.positions = new Float32Array(this.p);
    data.normals = new Float32Array(this.n);
    data.indices =
      this.p.length > 196605
        ? new Uint32Array(this.ix)
        : new Uint16Array(this.ix);
    data.uvs = new Float32Array(this.uv);
    data.colors = new Float32Array(this.c);
    data.applyToMesh(mesh);
    if (
      this.ix.length > 6000 &&
      name === "Ground" &&
      !mat.getScene().getEngine().isWebGPU
    ) {
      const scene = mat.getScene(),
        parts = clusters(data.positions, data.indices, 32),
        packed = data.indices.slice();
      mesh.setIndices(data.indices, null, true);
      const watch = scene.onBeforeActiveMeshesEvaluationObservable.add(() => {
        if (!mesh.isEnabled() || !scene.frustumPlanes) return;
        const camera = scene.activeCamera!.position;
        const radius = scene.fogDensity > 0.005 ? 222 : 363;
        let dirty = false;
        for (const part of parts) {
          const { x0, x1, y0, y1, z0, z1 } = part;
          const dx = Math.max(x0 - camera.x, camera.x - x1, 0),
            dz = Math.max(z0 - camera.z, camera.z - z1, 0);
          let show =
            scene.shadowsEnabled || dx * dx + dz * dz < radius * radius;
          if (show && !scene.shadowsEnabled)
            for (const {
              normal: { x, y, z },
              d,
            } of scene.frustumPlanes) {
              if (
                x * (x > 0 ? x1 : x0) +
                  y * (y > 0 ? y1 : y0) +
                  z * (z > 0 ? z1 : z0) +
                  d <
                -2
              ) {
                show = false;
                break;
              }
            }
          if (part.visible !== show) {
            dirty = true;
            part.visible = show;
          }
        }
        if (!dirty) return;
        let cursor = 0;
        for (const part of parts)
          if (part.visible) {
            packed.set(part.indices, cursor);
            cursor += part.indices.length;
          }
        // Keep allocation fixed and restore the complete batch for shadow views.
        if (cursor) mesh.updateIndices(packed, 0, true);
        mesh.subMeshes[0].indexCount = cursor;
        mesh.isVisible = cursor > 0;
      });
      mesh.onDisposeObservable.addOnce(() => watch.remove());
    }
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    mesh.freezeWorldMatrix();
    return mesh;
  }
}
