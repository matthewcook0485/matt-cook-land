import { stalls, vehicleHull, islands } from "./forecourt.ts";
import { packShells } from "./clusters.ts";
import { commons, edges } from "./outdoors.ts";
import { daylight, leaves, layers } from "./lighting.ts";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import "@babylonjs/core/Meshes/instancedMesh";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import "@babylonjs/loaders/glTF";
import earcut from "earcut";
import { Batch, atlas } from "./batch.ts";
import { building, type Sign, type Prop } from "./architecture.ts";
import {
  colliderIndex,
  elevation,
  inside,
  key,
  roadLookup,
  seed,
  validOverride,
  type Road,
  type Cell,
  type Surface,
  type Override,
} from "./geo.ts";
export const get = async (path: string) => {
  let r = await fetch(path);
  if (!r.ok) throw Error(path + " " + r.status);
  return r.json();
};
type Drop = () => void;
type Tile = {
  dispose: Drop;
  near: boolean;
  blocks: ReturnType<typeof colliderIndex>;
};
export async function world(scene: Scene, shadows: ShadowGenerator) {
  const [heights, roads, coverage, rc, overrides, tiles] = await Promise.all([
    fetch("/canton/height.bin").then((r) => r.arrayBuffer()),
    get("/roads/index.json"),
    get("/canton/coverage.json"),
    get("/roads/cells.json"),
    get("/overrides.json"),
    layers(scene),
  ]);
  const dem = new Int16Array(heights),
    road = roadLookup(roads as Road[]),
    cells = new Set(coverage.cells),
    street = new Set(rc);
  function H(x: number, z: number) {
    const a = Math.floor(x / 5) * 5,
      b = Math.floor(z / 5) * 5,
      u = (x - a) / 5,
      v = (z - b) / 5;
    return (
      elevation(dem, a, b) * (1 - Math.max(u, v)) +
      elevation(dem, a + 5, b + 5) * Math.min(u, v) +
      elevation(dem, a + 5, b) * Math.max(0, u - v) +
      elevation(dem, a, b + 5) * Math.max(0, v - u)
    );
  }
  let daylightFactor = 1;
  const fixtures = new Set<StandardMaterial>();
  function time(day: number) {
    daylightFactor = day;
    oak.emissiveColor.set(
      0.04 + 0.13 * day,
      0.06 + 0.13 * day,
      0.08 + 0.11 * day,
    );
    for (const m of fixtures)
      m.emissiveColor.set(
        0.98 - day * 0.67,
        0.76 - day * 0.48,
        0.5 - day * 0.28,
      );
  }
  const mat = atlas(scene),
    oak = new StandardMaterial("Summer oak", scene);
  oak.diffuseTexture = new Texture("/art/oak.webp", scene, false, false);
  oak.diffuseTexture.hasAlpha = true;
  oak.diffuseTexture.anisotropicFilteringLevel = 1;
  oak.alphaCutOff = 0.44;
  oak.specularColor = Color3.Black();
  oak.backFaceCulling = false;
  oak.emissiveColor = new Color3(0.18, 0.19, 0.19);
  const fast = daylight(mat, tiles),
    foliage = leaves(oak);
  type Block = {
    x: number;
    z: number;
    radius: number;
    proxy: { setEnabled: (v: boolean) => void } | null;
    parts: AbstractMesh[];
    active: boolean;
    make: () => void;
  };
  const blocksLOD = new Set<Block>();
  const tiny = new Set<AbstractMesh>();
  // Store lettering is applied to one opaque elevation. Cull reverse
  // views and sub-pixel service labels without deactivating the building.
  const enamel = new Map<Mesh, { nx: number; nz: number; range2: number }>();

  let level = 1;
  scene.onBeforeRenderObservable.add(() => {
    const c = scene.activeCamera!.position;
    for (const [plane, side] of enamel) {
      const dx = c.x - plane.position.x,
        dz = c.z - plane.position.z;
      plane.isVisible =
        dx * side.nx + dz * side.nz > 0 && dx * dx + dz * dz < side.range2;
    }
    for (const lamp of tiny) {
      const dx = lamp.position.x - c.x,
        dz = lamp.position.z - c.z;
      const major =
        lamp.name === "arch" || lamp.name === "stage" || lamp.name === "gazebo";
      lamp.isVisible =
        dx * dx + dz * dz <
        (major ? [120, 205, 315] : [54, 110, 190])[level] ** 2;
    }
    let candidate: Block | undefined,
      distance = Infinity;
    for (let group of blocksLOD) {
      const d = Math.hypot(c.x - group.x, c.z - group.z) - group.radius;
      const close = d < [39, 82, 144][level] + (group.active ? 9 : 0);
      if (close && !group.parts.length) {
        if (d < distance) {
          distance = d;
          candidate = group;
        }
      } else if (group.active !== close) {
        group.active = close;
        group.proxy?.setEnabled(!close);
        for (const m of group.parts) m.setEnabled(close);
      }
    }
    if (candidate) {
      candidate.active = true;
      candidate.make();
      candidate.proxy?.setEnabled(false);
      shadows.getShadowMap()?.resetRefreshCounter();
    }
  });
  const kit = new Map<string, Promise<Mesh>>();
  function template(name: string) {
    if (!kit.has(name))
      kit.set(
        name,
        ImportMeshAsync(
          name.startsWith("/") ? name : "/art/" + name + ".glb",
          scene,
        ).then((result) => {
          const mesh = result.meshes.find(
            (m) => m.getTotalVertices() > 0,
          ) as Mesh;
          if (!mesh) throw Error(name);
          mesh.setParent(null);
          mesh.isVisible = false;
          mesh.receiveShadows = true;
          mesh.isPickable = false;
          return mesh;
        }),
      );
    return kit.get(name)!;
  }
  const gazebo = template("gazebo");
  const live = new Map<string, Tile>(),
    pending = new Set<string>(),
    failed = new Set<string>(),
    cache = new Map<string, [Cell, Surface[]]>();
  let wanted = new Map<string, boolean>(),
    reclaimed = 0;
  function build(
    id: string,
    near: boolean,
    [cell, surfaces]: [Cell, Surface[]],
    cx: number,
    cz: number,
  ): Tile {
    const [x0, z0] = id.split("_").map((n) => Number(n) * 200),
      disposers: Drop[] = [],
      blocks: number[][] = [];
    let alive = true;
    const bind = (mesh: Mesh | null, standard = mat, lit = fast) => {
      if (!mesh || standard === lit) return;
      const select = () => {
        const material = scene.shadowsEnabled ? standard : lit;
        if (mesh.material !== material) mesh.material = material;
      };
      select();
      const observer = scene.onBeforeRenderObservable.add(select);
      disposers.push(() => observer.remove());
    };
    let group: Block | undefined;
    const ground = new Batch(),
      g = new Batch(),
      trees = new Batch();
    const own = (m: any, cast = false) => {
      if (m) {
        if (cast) shadows.addShadowCaster(m, false);
        disposers.push(() => {
          if (cast) shadows.removeShadowCaster(m, false);
          m.dispose();
        });
      }
    };
    const prop: Prop = (name, x, y, z, yaw = 0, scale = 1, fit = 1) => {
      const holder = group;
      template(name)
        .then((m) => {
          if (!alive) return;
          const ins = m.createInstance(name);
          ins.position.set(x, y, z);
          ins.rotationQuaternion = null;
          ins.rotation.set(0, yaw, 0);
          ins.scaling.set(scale * fit, scale, scale);
          ins.freezeWorldMatrix();
          if (holder) {
            holder.parts.push(ins);
            ins.setEnabled(holder.active);
          }
          if (
            name.startsWith("front-") ||
            name === "lamp" ||
            name === "bench" ||
            name === "arch" ||
            name === "stage" ||
            name === "clock" ||
            name === "gazebo"
          ) {
            tiny.add(ins);
            disposers.push(() => tiny.delete(ins));
          }
          own(ins, near && !name.startsWith("front-"));
        })
        .catch((e) => {
          failed.add(name);
          console.warn(e);
        });
    };
    const sign: Sign = (text, x, y, z, a, w, h, ink, backing) => {
      const mesh = CreatePlane(
        text,
        { width: w, height: h, sideOrientation: Mesh.DOUBLESIDE },
        scene,
      );
      const store = ink !== undefined && !!group;
      const width = store
        ? Math.min(
            1024,
            Math.max(
              256,
              Math.ceil(Math.max(w * 68, text.length * 39) / 128) * 128,
            ),
          )
        : 1024;
      const m = new StandardMaterial("Enamel", scene),
        tex = new DynamicTexture("Type", { width, height: 96 }, scene, false);
      const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
      if (store) {
        ctx.scale(width / 1024, 1);
        enamel.set(mesh, {
          nx: -Math.sin(a),
          nz: Math.cos(a),
          range2: Math.max(41, Math.min(186, h * 142)) ** 2,
        });
        disposers.push(() => enamel.delete(mesh));
      }
      const street = / (St|Ave|Rd|Dr|Blvd|Ln|Ct|Pl)$/i.test(text);
      const paint =
        /walgreens|farm king|autoZone|high school|hy-vee|hardee|casey|dairy queen/i.test(
          text,
        )
          ? "#992d20"
          : /walmart|goodwill|medical|hospital|sherwin/i.test(text)
            ? "#184674"
            : /majestic/i.test(text)
              ? "#191c20"
              : street
                ? "#17634f"
                : "#263b3d";
      if (ink === undefined) {
        ctx.fillStyle = paint;
        ctx.fillRect(0, 0, 1024, 96);
        ctx.fillStyle = "#fff2ce";
        ctx.strokeStyle = "#efdaac";
        ctx.lineWidth = 3;
        ctx.strokeRect(6, 5, 1012, 86);
        ctx.font =
          !street &&
          /majestic|church|inn|hall|cafe|library|heritage/i.test(text)
            ? "bold 68px Georgia"
            : "bold 68px Arial";
        ctx.textAlign = "center";
        ctx.fillText(text.toUpperCase(), 512, 73, 954);
      } else {
        const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");
        if (backing) {
          ctx.fillStyle = hex(backing);
          ctx.fillRect(0, 0, 1024, 96);
        } else {
          tex.hasAlpha = true;
          m.useAlphaFromDiffuseTexture = true;
        }
        const italic =
          /Walgreens|Arby|Hardee|Pizza|AutoZone|Tim[e]|Jimmy|Hannam/i.test(
            text,
          );
        const serif = /Cafe|Inn|Bank|Salon|Jewel|Grille|Bistro/i.test(text);
        ctx.font =
          (italic ? "italic " : "") +
          "900 85px " +
          (serif ? "Georgia" : "Arial");
        ctx.scale(953 / Math.max(1, ctx.measureText(text).width), 1);
        ctx.textAlign = "left";
        const start = ctx.measureText(text).width * 0.036;
        ctx.fillStyle = "#251810";
        ctx.fillText(text, start + 1, 81);
        ctx.fillStyle = hex(ink);
        ctx.fillText(text, start, 77);
      }
      tex.update();
      m.diffuseTexture = tex;
      m.emissiveColor = new Color3(0.34, 0.3, 0.25);
      mesh.position.set(x, y, z);
      fixtures.add(m);
      m.emissiveColor.set(
        0.98 - daylightFactor * 0.67,
        0.76 - daylightFactor * 0.48,
        0.5 - daylightFactor * 0.28,
      );
      disposers.push(() => fixtures.delete(m));
      mesh.rotation.y = -a;
      mesh.material = m;
      group?.parts.push(mesh);
      disposers.push(() => mesh.dispose(false, true));
    };
    const rng = seed(id);
    const contact = near
      ? new DynamicTexture(
          "Sun and ambient occlusion",
          { width: 512, height: 512 },
          scene,
          true,
        )
      : null;
    const ink = contact?.getContext() as unknown as CanvasRenderingContext2D;
    if (ink) {
      ink.fillStyle = "white";
      ink.fillRect(0, 0, 512, 512);
      ink.setTransform(2.56, 0, 0, 2.56, -x0 * 2.56, -z0 * 2.56);
      const shade = (
        x: number,
        z: number,
        w: number,
        h: number,
        alpha = 0.38,
      ) => {
        const grad = ink.createRadialGradient(x, z, 0, x, z, w);
        grad.addColorStop(0, "rgba(18,28,45," + alpha + ")");
        grad.addColorStop(0.74, "rgba(26,38,53," + alpha * 0.78 + ")");
        grad.addColorStop(1, "rgba(20,33,55,0)");
        ink.save();
        ink.translate(x, z);
        ink.scale(1, h / w);
        ink.translate(-x, -z);
        ink.fillStyle = grad;
        ink.fillRect(x - w, z - w, 2 * w, 2 * w);
        ink.restore();
      };
      for (let i = 0; i < cell.t.length; i += 3) {
        const [x, z, h] = cell.t.slice(i, i + 3);
        shade(x - h * 0.29, z - h * 0.23, h * 0.49, h * 0.39, 0.55);
        shade(x, z, 2, 1.35, 0.56);
        if (h > 6)
          for (let j = 0; j < 5; j++)
            shade(
              x - h * 0.3 + h * 0.23 * Math.sin(j * 2.4),
              z - h * 0.23 + h * 0.18 * Math.cos(j * 2.4),
              h * 0.205,
              h * 0.17,
              0.23,
            );
      }
      if (Math.abs(x0) <= 200 && Math.abs(z0) <= 200) {
        shade(-2.6, -1.8, 8.4, 7.8, 0.82);
        shade(0, 0, 5.6, 5.6, 0.45);
        for (let s of [-1, 1])
          for (let z of [-31, -14, 10, 28]) {
            shade(s * 8.5 - 4, z - 3, 7.8, 6, 0.64);
            shade(s * 8.5, z, 2, 2);
            shade(s * 3, z, 1.2, 1.65, 0.45);
          }
      }
      for (const [bid, x, z, h, , p] of cell.b) {
        if (bid === "BM2066550") continue;
        const path = new Path2D();
        for (let i = 0; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]);
        path.closePath();
        ink.lineJoin = "round";
        ink.lineWidth = 6.7;
        ink.strokeStyle = "#19243422";
        ink.stroke(path);
        ink.lineWidth = 3.4;
        ink.strokeStyle = "#27364d58";
        ink.stroke(path);
        for (let step = 1; step <= 4; step++) {
          ink.translate(-Math.max(h, 4) * 0.175, -Math.max(h, 4) * 0.136);
          ink.fillStyle = "#16253b2b";
          ink.fill(path);
        }
        ink.translate(Math.max(h, 4) * 0.7, Math.max(h, 4) * 0.544);
        shade(x, z, 3.4, 2.1, 0.51);
        if (h < 11) {
          const r = road(x, z, true);
          if (r.d > 7 && r.d < 47) {
            const s = Math.min(
              Math.sqrt(Math.abs((p[0] - x) ** 2 + (p[1] - z) ** 2)) * 0.8,
              r.d - 4,
            );
            shade(
              x + ((r.x - x) * s) / r.d,
              z + ((r.z - z) * s) / r.d,
              5.1,
              3.5,
              0.52,
            );
          }
        }
      }
      ink.resetTransform();
      contact!.update(false);
      contact!.coordinatesIndex = 1;
    }

    const shared = new Map<number, number>();
    for (let j = 0; j < 40; j++)
      for (let i = 0; i < 40; i++) {
        let a = x0 + i * 5,
          b = z0 + j * 5,
          t = cell.p[j * 40 + i];
        if (Math.abs(a) < 17 && Math.abs(b) < 43) t = "0";
        const pavement = t === "2" && cell.b.length > 0,
          shade = t === "1" ? 0xc0c9bd : t === "3" ? 0xffd597 : 0xf2f4df;
        const m = pavement ? 3 : 5,
          color = pavement ? 0xbab6ae : shade;
        const corner = (px: number, pz: number) => {
          const key = px - x0 + 256 * (pz - z0) + 65536 * (color * 6 + m);
          let ref = shared.get(key);
          if (ref === undefined) {
            ref = ground.p.length / 3;
            shared.set(key, ref);
            ground.vert(
              px,
              H(px, pz),
              pz,
              0,
              1,
              0,
              m * 512 + 256 + (px - x0) / 4,
              (pz - z0) / 4,
              color,
            );
          }
          return ref;
        };
        let A = corner(a, b),
          B = corner(a + 5, b),
          C = corner(a + 5, b + 5),
          D = corner(a, b + 5);
        ground.ix.push(A, C, B, A, D, C);
      }
    for (let w of cell.w) {
      ground.ground(w, earcut(w), 12, 0xcce5ef, H, 0.12);
      blocks.push(w);
    }
    for (let [m, color, up, p, idx] of surfaces)
      ground.ground(p, idx, m, parseInt(color.slice(1), 16), H, up);
    if (near) {
      for (const surface of surfaces) edges(ground, surface, H);
      commons(id, g, H, prop, sign);
    }
    const nh = cell.b
      .map((b) => b[3])
      .filter((v) => v > 3 && v < 12)
      .sort((a, b) => a - b);
    const neighbors = nh[nh.length >> 1] || 5;
    const sections = new Map<number, typeof cell.b>();
    for (let b of cell.b) {
      if (b[0] === "BM2066550")
        b = [
          ...b.slice(0, 5),
          [
            36.15, -27.87, 36.15, -18.4, 65.97, -18.4, 65.97, -20.88, 95.7,
            -20.88, 95.7, -27.87,
          ],
          b[6],
          b[7],
          b[8],
        ] as unknown as typeof b;
      const o: Override = overrides[b[0]];
      if (o && validOverride(o)) {
        prop(
          o.file,
          b[1],
          H(b[1], b[2]) + o.up,
          b[2],
          (-o.yaw * Math.PI) / 180,
          o.scale,
        );
        blocks.push(o.collider);
      } else {
        if (near) {
          const k =
            Math.floor((b[1] - x0) / 50) * 4 + Math.floor((b[2] - z0) / 50);
          if (!sections.has(k)) sections.set(k, []);
          sections.get(k)!.push(b);
        } else building(b, { g, neighbors, near: false, road, H, prop, sign });
        if (near) for (const car of stalls(b[0])) blocks.push(vehicleHull(car));
        // Leave the approach lanes and the space between the islands open.
        if (islands[b[0]]) {
          const [, theta, centers] = islands[b[0]];
          for (const offset of centers) {
            const x = b[1] + offset * Math.cos(theta),
              z = b[2] + offset * Math.sin(theta);
            blocks.push([
              x - 1.69,
              z - 0.44,
              x + 1.69,
              z - 0.44,
              x + 1.69,
              z + 0.44,
              x - 1.69,
              z + 0.44,
            ]);
          }
          continue;
        }
        const parts = b[8] && b[8].P;
        if (b[8] && /canopy/i.test(b[8].n || "") && !parts) continue;
        if (parts && parts.length) blocks.push(...parts);
        else blocks.push(b[5]);
      }
    }
    const spans: { start: number; end: number; on: boolean }[] = [];
    let lodDirty = false;
    for (const [k, rows] of sections) {
      const shell = new Batch();
      const bx = x0 + Math.floor(k / 4) * 50 + 25,
        bz = z0 + (k % 4) * 50 + 25;
      let radius = 0;
      for (let row of rows) {
        building(row, {
          g: shell,
          neighbors,
          near: false,
          road,
          H,
          prop,
          sign,
        });
        const p = row[5];
        for (let i = 0; i < p.length; i += 2)
          radius = Math.max(radius, Math.hypot(p[i] - bx, p[i + 1] - bz));
      }
      const offset = g.p.length / 3,
        span = {
          start: g.ix.length,
          end: g.ix.length + shell.ix.length,
          on: true,
        };
      for (const k of shell.ix) g.ix.push(k + offset);
      for (const k of ["p", "uv", "n", "c"] as const)
        for (const value of shell[k]) g[k].push(value);
      spans.push(span);
      const proxy = {
        setEnabled(on: boolean) {
          if (span.on !== on) {
            span.on = on;
            lodDirty = true;
          }
        },
      };
      const block: Block = {
        x: bx,
        z: bz,
        radius,
        proxy,
        parts: [],
        active: false,
        make: () => {
          const detail = new Batch();
          group = block;
          for (let row of rows)
            building(row, {
              g: detail,
              neighbors,
              near: true,
              road,
              H,
              prop,
              sign,
            });
          const front = detail.finish("Street", mat);
          if (front) {
            bind(front);
            own(front, true);
            block.parts.push(front);
          }
          group = undefined;
        },
      };
      blocksLOD.add(block);
      disposers.push(() => blocksLOD.delete(block));
    }
    const billboards: number[][] = [];
    const tree = (x: number, z: number, h: number) => {
      const y = H(x, z),
        rot = rng() * Math.PI,
        w = h * (0.34 + rng() * 0.22),
        color = [0xc6dfc1, 0xe8edbd, 0xffdf9b, 0xc4e0e5, 0xffffff][
          Math.floor(rng() * 5)
        ];
      billboards.push([x, z, w]);
      for (let j = 0; j < 1; j++) {
        const a = 0,
          u = Math.cos(a) * w,
          v = Math.sin(a) * w;
        trees.face(
          [
            [x - u, y + h, z - v],
            [x + u, y + h, z + v],
            [x + u, y - 0.18, z + v],
            [x - u, y - 0.18, z - v],
          ],
          -1,
          color,
        );
      }
      if (near && h > 6 && Math.hypot(x - cx, z - cz) < 55)
        g.box(x, y + h * 0.115, z, h * 0.024, h * 0.27, h * 0.024, rot, 6);
    };
    for (let i = 0; i < cell.t.length; i += 3) {
      let x = cell.t[i],
        z = cell.t[i + 1],
        h = cell.t[i + 2];
      if (!near && (h < 8 || (i % 6 === 3 && cell.t.length > 240))) continue;
      let r = road(x, z);
      if (r.d < r.width / 2 + 1 || (x > 30 && x < 83 && Math.abs(z + 6) < 12))
        continue;
      tree(x, z, h);
    }
    if (id === "0_0") {
      for (let j = 0; j < 19; j++) {
        const a = (j * Math.PI * 2) / 19;
        g.box(
          Math.cos(a) * 2.18,
          H(0, 19) + 0.34,
          19 + Math.sin(a) * 1.38,
          0.77,
          0.59,
          0.73,
          -a,
          14,
          0x95ad7d,
        );
      }
      prop("gazebo", 0, H(0, 0) + 0.15, 0);
      prop("clock", 0, H(0, 19) + 0.15, 19);
      prop("arch", 39.5, H(39.5, -6) + 0.13, -6, -Math.PI / 2);
      prop("stage", 70, H(39.5, -6) + 0.13, -6, -Math.PI / 2);
      blocks.push([-1, -1, 1, -1, 1, 1, -1, 1]);
      for (let s of [-1, 1])
        for (let z of [-31, -14, 10, 28]) {
          tree(s * 8.5, z, 12 + rng() * 7);
          prop("lamp", s * 12, H(s * 12, z) + 0.15, z);
          prop("bench", s * 3, H(s * 3, z) + 0.06, z, -s * Math.PI * 0.5);
        }
    }
    if (near) {
      for (let i = 20; i < 200; i += 43)
        for (let j = 20; j < 200; j += 43) {
          let r = road(x0 + i, z0 + j, true);
          if (
            r.d > 19 ||
            !r.width ||
            (Math.abs(r.x) < 42 && Math.abs(r.z) < 58)
          )
            continue;
          let x = r.x + Math.cos(r.heading) * (r.width / 2 + 1.1),
            z = r.z + Math.sin(r.heading) * (r.width / 2 + 1.1);
          if (blocks.some((p) => inside(p, x, z, 0.4))) continue;
          let y = H(x, z);
          if ((Math.abs(x) < 220 && Math.abs(z) < 250) || r.width > 10) {
            prop("lamp", x, y + 0.14, z);
            if (Math.abs(x) < 300 && Math.abs(z) < 180) {
              g.box(x, y + 0.34, z, 0.76, 0.48, 0.74, 8, 0xd7ccaa);
              g.box(x, y + 0.67, z, 0.81, 0.26, 0.81, 14, 0x92a970);
              for (let k = 0; k < 8; k++)
                g.box(
                  x + 0.32 * Math.cos(k * 0.785),
                  y + 0.83,
                  z + 0.32 * Math.sin(k * 0.785),
                  0.13,
                  0.12,
                  0.15,
                  0,
                  15,
                  k % 2 ? 0xf9b656 : 0xd96d71,
                );
            }
          } else {
            g.box(x, y + 4.6, z, 0.22, 9.5, 0.22, 0, 6);
            g.box(x, y + 8.5, z, 2.45, 0.14, 0.14, r.heading, 11);
            for (const t of [-1, -0.53, 0.53, 1])
              g.box(
                x + Math.cos(r.heading) * t,
                y + 8.68,
                z + Math.sin(r.heading) * t,
                0.12,
                0.25,
                0.12,
                r.heading,
                9,
                0x597675,
              );
            if (rng() < 0.33)
              g.box(
                x + 0.28,
                y + 6.98,
                z,
                0.59,
                0.95,
                0.56,
                r.heading,
                9,
                0x8e967c,
              );
          }
          if (rng() < 0.18) {
            g.box(x, y + 2.5, z, 0.08, 5, 0.08, 0, 9);
            sign(r.name, x, y + 2.68, z, r.heading, 2.22, 0.28);
          }
        }
    }
    const groundMat = contact
      ? atlas(scene, mat.diffuseTexture as Texture)
      : mat;
    if (contact) {
      groundMat.ambientTexture = contact;
      scene.ambientColor = Color3.White();
      groundMat.ambientColor = new Color3(0.01, 0.01, 0.01);
      disposers.push(() => {
        contact.dispose();
        groundMat.dispose();
      });
    }
    // Distant walls and pavements have identical shader state.
    if (!near && g.p.length) {
      const offset = ground.p.length / 3;
      for (const k of g.ix) ground.ix.push(k + offset);
      for (const k of ["p", "uv", "n", "c"] as const)
        ground[k] = ground[k].concat(g[k]);
    }
    const land = ground.finish("Ground", groundMat);
    if (contact && land) {
      const uv2: number[] = [];
      for (let i = 0; i < ground.p.length; i += 3)
        uv2.push((ground.p[i] - x0) / 200, (ground.p[i + 2] - z0) / 200);
      land.setVerticesData("uv2", uv2);
    }
    own(land);
    const simple = contact ? daylight(groundMat, tiles) : fast;
    bind(land, groundMat, simple);
    if (contact && simple !== groundMat) disposers.push(() => simple.dispose());
    const cityMesh = near ? g.finish("Architecture", mat) : null;
    if (cityMesh && spans.length) {
      const all = cityMesh.getIndices()!,
        packed =
          cityMesh.getTotalVertices() > 65535
            ? new Uint32Array(all)
            : new Uint16Array(all);
      const source = packed.slice();
      cityMesh.setIndices(source, null, true);
      const sync = scene.onBeforeRenderObservable.add(() => {
        if (!lodDirty) return;
        lodDirty = false;
        const end = packShells(source, packed, spans);
        if (end) cityMesh.updateIndices(packed, 0, true);
        cityMesh.subMeshes[0].indexCount = end;
        cityMesh.isVisible = end > 0;
      });
      disposers.push(() => sync.remove());
    }
    bind(cityMesh);
    own(cityMesh, near);
    if (foliage !== oak)
      billboards.forEach(([x, z, w], i) => {
        for (let j = 0; j < 4; j++) {
          const offset = i * 12 + 3 * j;
          trees.n[offset] = x;
          trees.n[offset + 1] = z;
          trees.n[offset + 2] = j === 0 || j === 3 ? -w : w;
        }
      });
    const flora = trees.finish("Canopy", oak);
    own(flora, false);
    if (flora && foliage !== oak) flora.material = foliage;
    if (flora && foliage === oak) {
      let lx = -1e6,
        lz = -1e6;
      flora.setVerticesData("position", trees.p, true);
      const adjust = scene.onBeforeRenderObservable.add(() => {
        const { x, z } = scene.activeCamera!.position;
        if (Math.abs(lx - x) + Math.abs(lz - z) < (near ? 0.66 : 15)) return;
        lx = x;
        lz = z;
        billboards.forEach(([cx, cz, w], i) => {
          const dx = cx - x,
            dz = cz - z,
            d = Math.max(1, Math.hypot(dx, dz));
          for (let k = 0; k < 4; k++) {
            const f = ((k === 0 || k === 3 ? -1 : 1) * w) / d;
            trees.p[12 * i + 3 * k] = cx - dz * f;
            trees.p[12 * i + 3 * k + 2] = cz + dx * f;
          }
        });
        flora.updateVerticesData("position", trees.p, false);
      });
      disposers.push(() => adjust.remove());
    }
    shadows.getShadowMap()?.resetRefreshCounter();

    return {
      near,
      blocks: colliderIndex(blocks),
      dispose() {
        alive = false;
        disposers.forEach((fn) => fn());
        reclaimed++;
      },
    };
  }
  let next = "",
    tick = 0;
  function update(x: number, z: number, quality: number) {
    if (level !== quality || !tick)
      mat.diffuseTexture!.anisotropicFilteringLevel = [1, 2, 4][quality];
    level = quality;
    const r = [182, 305, 490][quality];
    if (next !== [Math.floor(x / 30), Math.floor(z / 30), quality].join()) {
      next = [Math.floor(x / 30), Math.floor(z / 30), quality].join();
      let sorted: [string, number][] = [];
      for (let i = -4; i <= 4; i++)
        for (let j = -4; j <= 4; j++) {
          const a = Math.floor(x / 200) + i,
            b = Math.floor(z / 200) + j,
            d = Math.hypot(x - a * 200 - 100, z - b * 200 - 100);
          if (d < r + 125) sorted.push([a + "_" + b, d]);
        }
      wanted = new Map(
        sorted
          .sort((a, b) => a[1] - b[1])
          .map(([id, d]) => [id, d < [214, 250, 294][quality]]),
      );
      for (let [id, tile] of live)
        if (!wanted.has(id)) {
          tile.dispose();
          live.delete(id);
        }
    }
    for (let [id, near] of wanted) {
      if (live.get(id)?.near === near || pending.has(id) || failed.has(id))
        continue;
      const data = cache.get(id);
      if (data) {
        const tile = build(id, near, data, x, z);
        live.get(id)?.dispose();
        live.set(id, tile);
        tick++;
        break;
      }
      if (pending.size >= 5) continue;
      pending.add(id);
      Promise.all([
        cells.has(id)
          ? get("/canton/" + id + ".json")
          : { b: [], t: [], w: [], p: "" },
        street.has(id) ? get("/roads/" + id + ".json") : [],
      ])
        .then((data) => {
          if (wanted.has(id)) cache.set(id, data as [Cell, Surface[]]);
          if (cache.size > 72)
            for (const old of cache.keys())
              if (!wanted.has(old)) {
                cache.delete(old);
                break;
              }
        })
        .catch((e) => {
          failed.add(id);
          console.warn(e);
        })
        .finally(() => pending.delete(id));
    }
  }
  function blocked(x: number, z: number) {
    if (!live.has(key(x, z))) return true;
    for (const tile of live.values()) if (tile.blocks(x, z)) return true;
    return false;
  }
  await gazebo;
  return {
    H,
    road,
    update,
    blocked,
    live,
    pending,
    failed,
    time,
    stats: () => [live.size, wanted.size, reclaimed, cache.size, tick],
    ready: (x: number, z: number) => live.has(key(x, z)),
  };
}
