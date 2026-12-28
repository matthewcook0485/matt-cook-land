import earcut from "earcut";
import { Batch } from "./batch.ts";
import {
  clamp,
  seed,
  type Structure,
  type Point,
  type roadLookup,
} from "./geo.ts";
export type Prop = (
  name: string,
  x: number,
  y: number,
  z: number,
  yaw?: number,
  scale?: number,
) => void;
export type Sign = (
  text: string,
  x: number,
  y: number,
  z: number,
  a: number,
  w: number,
  h: number,
) => void;
export type Context = {
  g: Batch;
  near: boolean;
  prop: Prop;
  sign: Sign;
  H: (x: number, z: number) => number;
  road: ReturnType<typeof roadLookup>;
};
const palette = [
  0xeee6d6, 0xe7e2d7, 0xb3c4ca, 0xadc0af, 0xe1c4a3, 0x9ba9b7, 0xd5cebe,
  0xf5eedc, 0xbcc6b4, 0xcba699, 0x708991,
];
const accents = [0x20454a, 0x743b39, 0x2a3b48, 0x384c40, 0x53352d, 0x4c5260];
const cream = 0xf3e7cf;
export function building(
  [id, x, z, height, kind, p, label]: Structure,
  { g, near, prop, sign, H, road }: Context,
) {
  const rand = seed(id),
    pick = (a: number[]) => a[Math.floor(rand() * a.length)],
    d = road(x, z, true);
  let area = 0,
    long = 0,
    angle = 0,
    front = 0,
    score = -1e6;
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length,
      u = p[j] - p[i],
      v = p[j + 1] - p[i + 1],
      l = Math.hypot(u, v);
    area += p[i] * p[j + 1] - p[j] * p[i + 1];
    if (l > long) {
      long = l;
      angle = Math.atan2(v, u);
    }
  }
  if (area > 0) {
    p = p.slice();
    for (let i = 0; i < p.length / 2; i += 2) {
      let j = p.length - 2 - i;
      [p[i], p[i + 1], p[j], p[j + 1]] = [p[j], p[j + 1], p[i], p[i + 1]];
    }
  }
  area = Math.abs(area) / 2;
  const central = Math.abs(x) < 170 && Math.abs(z) < 155,
    red = label === "Redcrest",
    depot = label === "Historic Depot",
    hospital = kind === "hospital",
    major = !!label || hospital;
  const commercial =
    !red &&
    !depot &&
    (central ||
      major ||
      area > 325 ||
      [
        "retail",
        "commercial",
        "hangar",
        "school",
        "church",
        "public",
        "medical",
      ].includes(kind) ||
      (/Main/.test(d.name) && z < -1700 && area > 180));
  const garage =
    !commercial && (area < 66 || kind === "garage" || kind === "shed");
  const low = garage ? 2.65 : commercial ? 4.3 : 3.45,
    full = clamp(height || low + rand() * 2, low, 31);
  const floors = garage
      ? 1
      : clamp(
          Math.round(full / (commercial ? 3.85 : 3.65)),
          1,
          commercial ? 8 : 2,
        ),
    y = H(x, z) + 0.13;
  const rise = commercial
    ? 0
    : clamp(full * 0.3, garage ? 0.85 : 1.45, red ? 4.7 : 3.1);
  const top = y + Math.max(full - rise, garage ? 2.34 : floors * 2.65 + 0.37);
  const brick = commercial || depot || rand() < 0.18,
    wall = hospital ? 8 : red ? 15 : brick ? (rand() < 0.25 ? 13 : 1) : 0,
    tint = red
      ? 0xffedd1
      : brick
        ? pick([0xfffdf8, 0xe7c4ab, 0xfbdcca, 0xd3dbda, 0xd1bfbc, 0xffffff])
        : pick(palette);
  const trim = pick(accents),
    roof =
      depot || red
        ? 0xe25432
        : pick([0xbac4cf, 0xcebead, 0xdedada, 0xf2d2bb, 0xc2c0ba]);
  // Local ridge coordinate. Split each roof triangle and exterior wall at the ridge to avoid roof gaps on concave plans.
  if (red || depot) angle = red ? 0 : Math.PI / 2;
  else if (!commercial && area < 210 && rand() < 0.23) angle += Math.PI * 0.5;
  const ux = -Math.sin(angle),
    uz = Math.cos(angle),
    cross = (a: number, b: number) => (a - x) * ux + (b - z) * uz;
  let lo = Infinity,
    hi = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length,
      a = p[i],
      b = p[i + 1],
      u = p[j] - a,
      v = p[j + 1] - b,
      l = Math.hypot(u, v),
      c = cross(a, b);
    lo = Math.min(c, lo);
    hi = Math.max(c, hi);
    const dx =
        depot || label === "City Hall"
          ? 1
          : red || hospital
            ? 0
            : central && Math.abs(x) < 100
              ? -x
              : d.x - x,
      dz = red
        ? 1
        : hospital
          ? -1
          : depot || label === "City Hall"
            ? 0
            : central && Math.abs(x) < 100
              ? -z
              : d.z - z;
    let val =
      (-v * dx + u * dz) / (l * Math.hypot(dx, dz) || 1) +
      Math.min(12, l) * 0.041;
    if (val > score) {
      score = val;
      front = i;
    }
  }
  const mid = (lo + hi) / 2,
    slope = (a: number, b: number) => cross(a, b) - mid,
    roofY = (a: number, b: number) =>
      top + rise * (1 - Math.abs(slope(a, b)) / Math.max(0.1, (hi - lo) / 2));
  const cut = (a: Point, b: Point): Point => {
    let t = slope(a[0], a[2]) / (slope(a[0], a[2]) - slope(b[0], b[2]));
    return [a[0] + (b[0] - a[0]) * t, top + rise, a[2] + (b[2] - a[2]) * t];
  };
  let idx = earcut(p);
  for (let i = 0; i < idx.length; i += 3) {
    const tri: Point[] = idx
      .slice(i, i + 3)
      .map((k) => [p[k * 2], roofY(p[k * 2], p[k * 2 + 1]), p[k * 2 + 1]]);
    for (let side of commercial ? [0] : [-1, 1]) {
      const v: Point[] = [];
      tri.forEach((a, k) => {
        let b = tri[(k + 1) % 3],
          sa = slope(a[0], a[2]) * side,
          sb = slope(b[0], b[2]) * side;
        if (sa >= 0) v.push(a);
        if (sa * sb < 0) v.push(cut(a, b));
      });
      if (v.length >= 3)
        g.face(
          v,
          commercial ? 7 : red || depot ? 15 : 2,
          commercial ? 0xacaeab : red || depot ? 0x9f4934 : roof,
          true,
        );
    }
  }
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length,
      a = p[i],
      b = p[i + 1],
      u = p[j] - a,
      v = p[j + 1] - b,
      l = Math.hypot(u, v);
    if (l < 0.04) continue;
    const A = Math.atan2(v, u),
      U = u / l,
      V = v / l,
      face = i === front;
    const at = (t: number, h: number, f = 0): Point => [
      a + U * t - V * f,
      h,
      b + V * t + U * f,
    ];
    const box = (
      t: number,
      h: number,
      f: number,
      w: number,
      o: number,
      q: number,
      m: number,
      c: number,
    ) => g.box(...at(t, h, f), w, o, q, A, m, c);
    const panel = (
      t: number,
      h: number,
      f: number,
      w: number,
      o: number,
      m: number,
      c: number,
    ) =>
      g.face(
        [
          at(t - w / 2, h - o / 2, f),
          at(t + w / 2, h - o / 2, f),
          at(t + w / 2, h + o / 2, f),
          at(t - w / 2, h + o / 2, f),
        ],
        m,
        c,
        false,
        0.84,
      );
    let va = at(0, roofY(a, b)),
      vb = at(l, roofY(a + u, b + v));
    const base = Math.min(y - 1.3, H(a, b) - 0.4, H(a + u, b + v) - 0.4);
    g.face(
      [at(0, base), at(l, base), at(l, top), at(0, top)],
      wall,
      tint,
      false,
      0.63,
    );
    if (!commercial) {
      if (slope(a, b) * slope(a + u, b + v) < 0) {
        let c = cut(va, vb);
        g.face([at(0, top), at(l, top), c], wall, tint);
        g.face([at(0, top), c, va], wall, tint);
        g.face([at(l, top), vb, c], wall, tint);
      } else g.face([at(0, top), at(l, top), vb, va], wall, tint);
    }
    if (l < 1.25) continue;
    if (near) {
      if (red) {
        panel(l * 0.5, y + 1.41, 0.028, l, 2.8, 1, 0xd6b9af);
        for (let j = 0.13; j < l; j += 1.38)
          panel(j, (y + top) / 2, 0.079, 0.145, top - y, 11, 0x59372b);
        for (let j of [y + 2.93, top - 0.26, top - 1.25])
          panel(l * 0.5, j, 0.08, l, 0.2, 11, 0x55362b);
      }
      if (depot)
        box(l * 0.5, top - 0.05, 0.45, l + 0.86, 0.27, 1.5, 15, 0x803e2c);
      panel(l * 0.5, y - 0.23, 0.018, l, 0.98, 3, 0xc1b7aa);
      if (
        commercial ||
        (Math.abs(va[1] - vb[1]) < 0.08 && Math.abs(va[1] - top) < 0.12)
      ) {
        box(
          l * 0.5,
          top - 0.09,
          0.055,
          l + 0.18,
          0.19,
          commercial ? 0.35 : 0.56,
          15,
          commercial ? cream : 0xe9e5db,
        );
        box(l * 0.5, top - 0.24, 0.086, l, 0.095, 0.19, 15, trim);
        if (!commercial && l > 5)
          box(0.18, (y + top) / 2, 0.104, 0.09, top - y, 0.105, 9, 0xe4ded1);
      }
    }
    if (l < 2.1 || (!near && !face)) continue;
    const count = clamp(Math.floor(l / (commercial ? 3.18 : 3.3)), 1, 19);
    const door = face ? Math.floor(count * 0.5) : -1;
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < count; k++) {
        const t = ((k + 0.5) * l) / count,
          entry = k === door && f === 0;
        if (garage && !entry) continue;
        const retail = commercial && f === 0 && (central || face),
          w = entry
            ? garage
              ? Math.min(l - 0.25, 3.6)
              : commercial
                ? 1.7
                : 1.03
            : Math.min(
                (l / count) * 0.78,
                retail ? 2.82 : commercial ? 1.42 : 1.19,
              );
        const o = entry ? 2.16 : retail ? 2.27 : commercial ? 1.78 : 1.29;
        let h = entry
          ? y + o / 2 + (commercial || garage ? 0 : 0.43)
          : y +
            ((top - y) / floors) * f +
            (retail ? 1.56 : commercial ? 1.88 : 1.65);
        if (h + o / 2 > top - 0.15) h = top - 0.15 - o / 2;
        if (near)
          for (let side of [-1, 1])
            panel(
              t + side * (w / 2 + 0.048),
              h,
              0.105,
              0.1,
              o + 0.1,
              15,
              commercial ? 0x403833 : cream,
            );
        panel(
          t,
          h,
          0.087,
          w,
          o,
          entry ? (garage ? 0 : 11) : 10,
          entry && garage ? 0xece7dd : entry ? 0xdac6a4 : 0xfffffe,
        );
        if (!near) continue;
        if (!entry || commercial) {
          panel(t, h, 0.14, 0.045, o, 15, cream);
          panel(t, h + 0.08, 0.14, w, 0.045, 15, cream);
          box(
            t,
            h - o / 2 - 0.069,
            0.1,
            w + 0.31,
            0.12,
            0.24,
            commercial ? 8 : 15,
            cream,
          );
          box(t, h + o / 2 + 0.09, 0.088, w + 0.28, 0.145, 0.2, 15, cream);
          if (face && !brick && !entry && l / count > 2.3)
            for (let s of [-1, 1])
              panel(t + s * (w / 2 + 0.23), h, 0.047, 0.29, o + 0.12, 15, trim);
        } else if (!garage) {
          panel(t, h + 0.37, 0.16, 0.64, 0.78, 10, 0xffffff);
          box(t + 0.36, h, 0.105, 0.08, 0.08, 0.1, 9, cream);
        }
        if (entry && !commercial && !garage && l > 3.75) {
          prop("porch", ...at(t, y), -A);
          const q = at(t, 0, 2.3),
            r = road(q[0], q[2], true);
          if (r.d < 40 && r.d > 5) {
            let dx = (r.x - q[0]) / r.d,
              dz = (r.z - q[2]) / r.d;
            let pts: number[] = [];
            for (let j = 0; j <= Math.ceil(r.d - r.width / 2); j += 2) {
              for (let side of [-0.68, 0.68])
                pts.push(q[0] + dx * j + dz * side, q[2] + dz * j - dx * side);
              if (pts.length === 8) {
                g.ground(pts, [0, 1, 2, 1, 3, 2], 3, 0xf3ede4, H, 0.058);
                pts.splice(0, 4);
              }
            }
          }
        }
      }
    if (!near || !face) continue;
    if (!commercial && !garage && l > 6 && d.d > 10) {
      const path = at(1.8, 0, 1.2);
      if (rand() > 0.36) {
        const width = 2.85;
        const v = at(-1.85, 0, -2.8),
          r = road(v[0], v[2], true);
        if (r.d > 7 && r.d < 35) {
          const dx = (r.x - v[0]) / r.d,
            dz = (r.z - v[2]) / r.d;
          for (let j = 0; j < r.d - r.width * 0.5; j += 3) {
            const pts = [];
            for (let k of [j, Math.min(j + 3, r.d - r.width * 0.5)])
              for (let side of [-width / 2, width / 2])
                pts.push(v[0] + k * dx + side * dz, v[2] + k * dz - side * dx);
            g.ground(pts, [0, 1, 2, 1, 3, 2], 3, 0xe4e0dc, H, 0.072);
          }
        }
      }
      if (rand() < 0.6) {
        box(1.7, top + 0.38, -1.8, 0.74, 2.6, 0.72, 1, 0xe2c7b4);
        box(1.7, top + 1.78, -1.8, 0.86, 0.16, 0.85, 3, cream);
      }
      for (let j = 0.74; j < l - 0.4; j += 1.12) {
        if (Math.abs(j - l / 2) < 2.1) continue;
        let [bx, , bz] = at(j, 0, 1.22),
          h = H(bx, bz),
          r = 0.44 + rand() * 0.41;
        for (let n = 0; n < 6; n++) {
          const v = (a: number, scale: number, dy: number): Point => [
            bx + Math.sin(a) * r * scale,
            h + dy * r,
            bz + Math.cos(a) * r * scale,
          ];
          const a = (Math.PI * n) / 3,
            b = (Math.PI * (n + 1)) / 3;
          g.face(
            [v(a, 0.82, 0), v(b, 0.82, 0), v(b, 1, 0.7), v(a, 1, 0.7)],
            14,
            0xb6cb8c,
            false,
            0.56,
          );
          g.face([v(a, 1, 0.7), v(b, 1, 0.7), v(a, 0, 1.31)], 14, 0xc3de9a);
        }
      }
    }
    if (commercial && area > 440)
      for (let j = 4; j < l - 2; j += 13) {
        box(j, top + 0.29, -3, 2.1, 0.63, 1.6, 9, 0xa7a69e);
        box(j, top + 0.65, -3, 1.9, 0.14, 1.35, 4, 0xadaeaf);
      }

    if (commercial && l > 3.7) {
      const theatre = label === "Majestic Theatre",
        n = label || (central ? "" : hospital ? "Graham Hospital" : "");
      let w = Math.min(13, l - 0.35),
        h = Math.min(top - 0.48, y + 3.39);
      box(l * 0.5, h, 0.5, w, 0.6, 1.2, 15, theatre ? 0x171c22 : trim);
      box(l * 0.5, h - 0.295, 0.5, w + 0.08, 0.095, 1.26, 15, cream);
      if (n)
        sign(
          theatre ? "M A J E S T I C" : n,
          ...at(l * 0.5, h, 1.115),
          A,
          w * 0.94,
          0.48,
        );
      if (theatre)
        for (let k = -10; k <= 10; k++) {
          let a = k * 0.4,
            off = Math.sqrt(Math.max(0, 16 - a * a)) * 0.43;
          box(l * 0.5 + a, h + 0.54 + off, 1, 0.46, 0.32, 0.66, 15, 0xe8bd73);
        }
      if (central)
        for (let j = 0; j < l - 0.5; j += 0.85)
          box(0.4 + j, top - 0.37, 0.11, 0.24, 0.28, 0.28, 8, cream);
      if (hospital || kind === "school") {
        box(l * 0.5, top + 0.9, -1, 4, 1.8, 2, 8, 0xeeeeee);
        box(l * 0.5, top + 1.84, -1, 4.3, 0.12, 2.4, 9, trim);
      }
    }
    if (red)
      for (let k of [-1, 1]) {
        let t = l * 0.5 + k * 3.5;
        g.face(
          [at(t - 3.47, top, 1), at(t + 3.47, top, 1), at(t, top + 4.3, 1)],
          15,
          cream,
        );
        for (let j = -3; j <= 3; j++) {
          let h = 4.3 - Math.abs(j) * 1.22;
          box(t + j, top + h / 2, 1.04, 0.15, h, 0.12, 11, 0x644637);
        }
        for (let q of [-1, 1])
          g.face(
            [
              at(t, top + 4.4, 1.3),
              at(t + q * 3.75, top - 0.04, 1.3),
              at(t + q * 3.75, top - 0.04, -6),
              at(t, top + 4.4, -6),
            ],
            9,
            0xc35a39,
            q < 0,
          );
      }
  }
}
