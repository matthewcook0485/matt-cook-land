import { shop } from "./shops.ts";
import { businesses, homeStyle, observed } from "./places.ts";
import earcut from "earcut";
import type { Batch } from "./batch.ts";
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
  fit?: number,
) => void;
export type Sign = (
  text: string,
  x: number,
  y: number,
  z: number,
  a: number,
  w: number,
  h: number,
  ink?: number,
  backing?: number,
) => void;
export type Context = {
  g: Batch;
  neighbors: number;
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
  row: Structure,
  { g, near, prop, sign, H, road, neighbors }: Context,
) {
  if (shop(row, { g, near, prop, sign, H, road, neighbors })) return;
  let [id, x, z, height, kind, p, label, , evidence] = row;
  const meta = evidence || undefined,
    facade = meta?.F,
    survey = meta?.r,
    rad = Math.PI / 180;
  label = businesses[id]?.[0] || label || meta?.n || "";
  const guided = meta && (meta.e || (meta.q ?? 100) > 86);
  const decor = seed(id + "/decor"),
    rand = seed(id),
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
    !facade &&
    !observed[id] &&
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
    !facade &&
    !observed[id] &&
    !commercial &&
    (area < 66 || kind === "garage" || kind === "shed");
  const style =
    commercial || garage || red || depot
      ? ""
      : homeStyle(id, x, z, height, area, long, neighbors, facade);
  const ridge =
    survey && survey[0] >= 3 && !red && !depot && !hospital
      ? survey
      : undefined;
  const flat =
    !red &&
    !depot &&
    (survey?.[0] === 2 || facade?.peak === "flat" || (commercial && !ridge));
  const gambrel = facade?.peak === "gambrel" || style === "dutch";
  const hip =
    !flat &&
    (ridge
      ? ridge[0] === 4
      : facade
        ? facade.peak === "hip"
        : style === "square" ||
          style === "sunroom" ||
          depot ||
          ["ranch", "prairie", "court", "gallery", "patio", "bay"].includes(
            style,
          ));
  const church = label === "First Christian Church",
    inn = label === "Canton Harvester Inn",
    store =
      (!!businesses[id] ||
        (!!meta?.n &&
          /walgreens|walmart|hardee|auto|dairy|casey|marathon|bank|dunkin|oreilly|donald|sherwin|john|grille|restaurant|car wash|motor|package|yamaha|rent-a|timber|tire/i.test(
            label,
          ))) &&
      !church,
    sanctuary =
      !!label && /wesley|st mary|trinity|st peter|historic parlin/i.test(label),
    works =
      kind === "hangar" ||
      /tire|timber|motor works|car wash|ameren/i.test(label) ||
      (!label &&
        area > 530 &&
        (x < -2080 || x > 1920 || (x > 325 && x < 600 && z > 220 && z < 880))),
    fuel = /canopy/i.test(label),
    library = label.includes("Library");
  const low = garage ? 2.65 : commercial ? 4.3 : 3.45,
    full = clamp(
      red ? 13.08 : survey ? survey[1] + survey[2] : height || low + rand() * 2,
      low,
      31,
    );
  const floors =
      works || depot || sanctuary
        ? 1
        : facade
          ? facade.levels === 2
            ? 2
            : 1
          : store && label !== "Heritage Grand Inn"
            ? 1
            : style === "cape"
              ? 1
              : ["gallery", "folk", "victorian", "dutch"].includes(style)
                ? 2
                : garage
                  ? 1
                  : clamp(
                      Math.round(full / (commercial ? 3.85 : 3.65)),
                      1,
                      commercial ? 8 : 2,
                    ),
    lot = H(x, z);
  const peak = Math.max(
      lot,
      ...p.filter((_, i) => i % 2 === 0).map((px, i) => H(px, p[2 * i + 1])),
    ),
    y = Math.min(peak, lot + (commercial ? 0.42 : 0.23)) + 0.13;
  const rise = flat
    ? 0
    : ridge
      ? clamp(ridge[2], 0.24, 8.5)
      : (facade?.rise ??
        (commercial
          ? 0
          : ["ranch", "prairie", "longdeck", "patio", "coach"].includes(style)
            ? 1.28
            : ["split", "bilevel", "court"].includes(style)
              ? 1.48
              : ["cape", "lancet", "cross"].includes(style)
                ? 2.54
                : style === "dutch"
                  ? 2.95
                  : clamp(full * 0.3, garage ? 0.85 : 1.45, red ? 4.7 : 3.1)));
  const top =
    y +
    Math.max(
      facade?.eaves ?? (ridge ? ridge[1] : full - rise),
      garage ? 2.27 : floors * 2.47 + 0.36,
    );
  const brick = facade
      ? facade.material !== "siding"
      : commercial || depot || rand() < 0.18,
    wall =
      works || label === "Walmart" || label === "Taco Bell"
        ? 0
        : depot || sanctuary || label === "Goodwill"
          ? 1
          : facade
            ? facade.material === "siding"
              ? 0
              : facade.material === "stone"
                ? 8
                : 1
            : church || library
              ? 8
              : inn || label === "Hy-Vee" || label === "Elm Street Cafe"
                ? 13
                : label === "Farm King"
                  ? 0
                  : style === "ranch"
                    ? 1
                    : hospital
                      ? 8
                      : red
                        ? 15
                        : brick
                          ? rand() < 0.25
                            ? 13
                            : 1
                          : 0,
    tint = works
      ? 0xbec8c9
      : depot
        ? 0xc78565
        : label === "Walmart"
          ? 0xc3b8a6
          : facade
            ? pigment(facade.wall, wall === 1 ? 154 : wall === 8 ? 178 : 230)
            : inn
              ? 0xffe194
              : church
                ? 0xfffdf1
                : style === "ranch"
                  ? 0xf5dfbc
                  : red
                    ? 0xffedd1
                    : brick
                      ? pick([
                          0xfffdf8, 0xe7c4ab, 0xfbdcca, 0xd3dbda, 0xd1bfbc,
                          0xffffff,
                        ])
                      : pick(palette);
  function pigment(rgb: number, base: number) {
    const channels = [16, 8, 0].map((n) =>
      clamp(Math.round((((rgb >> n) & 255) * 255) / base), 30, 255),
    );
    return channels[0] * 65536 + channels[1] * 256 + channels[2];
  }
  const trim = facade?.trim ?? pick(accents),
    roof =
      depot || red
        ? 0xe25432
        : facade
          ? pigment(facade.roof, 102)
          : meta?.t
            ? pigment(meta.t, 121)
            : pick([0xbac4cf, 0xcebead, 0xdedada, 0xf2d2bb, 0xc2c0ba]);
  // Local ridge coordinate. Split each roof triangle and exterior wall at the ridge to avoid roof gaps on concave plans.
  if (red || depot) angle = red ? 0 : Math.PI / 2;
  else if (!commercial && area < 210 && rand() < 0.23) angle += Math.PI * 0.5;
  let ux = -Math.sin(angle),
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
        depot ||
        label === "City Hall" ||
        inn ||
        label === "Majestic Theatre" ||
        label === "Hy-Vee"
          ? 1
          : red || hospital || church
            ? 0
            : central && Math.abs(x) < 100
              ? -x
              : d.x - x,
      dz = church
        ? 1
        : red
          ? 1
          : hospital
            ? -1
            : depot ||
                label === "City Hall" ||
                inn ||
                label === "Majestic Theatre" ||
                label === "Hy-Vee"
              ? 0
              : central && Math.abs(x) < 100
                ? -z
                : d.z - z;
    let val =
      (-v * dx + u * dz) / (l * Math.hypot(dx, dz) || 1) +
      Math.min(hospital ? 52 : 12, l) * (hospital ? 0.012 : 0.049) +
      (l < 4 ? -1.1 : 0);
    if (
      guided &&
      !hospital &&
      !church &&
      !inn &&
      !red &&
      !depot &&
      label !== "Hy-Vee"
    ) {
      const normal =
        (-v * Math.sin(meta.f * rad) - u * Math.cos(meta.f * rad)) / (l || 1);
      val =
        normal * 2.7 + Math.min(l, 18) * 0.036 + (l < 3 ? -2 : 0) + val * 0.17;
    }
    if (church && b > 59 && l > 10) val += 10;
    if (hospital && b < 357 && l > 42) val += 10;
    if (val > score) {
      score = val;
      front = i;
    }
  }
  // Put the main gable on the street for vernacular and gambrel variants.
  if (
    [
      "dutch",
      "bungalow",
      "cottage",
      "victorian",
      "lancet",
      "folk",
      "craftsman",
    ].includes(style)
  ) {
    const j = (front + 2) % p.length;
    angle = Math.atan2(p[j + 1] - p[front + 1], p[j] - p[front]) + Math.PI / 2;
  }
  if (facade && !ridge)
    angle =
      Math.atan2(
        p[(front + 3) % p.length] - p[front + 1],
        p[(front + 2) % p.length] - p[front],
      ) + (facade.peak === "front" || gambrel ? Math.PI / 2 : 0);
  if (ridge) angle = ridge[3] * rad - Math.PI / 2;
  const rx = -Math.sin(angle),
    rz = Math.cos(angle);
  ux = rx;
  uz = rz;
  let amin = Infinity,
    amax = -Infinity;
  lo = Infinity;
  hi = -Infinity;
  for (let j = 0; j < p.length; j += 2) {
    const a = cross(p[j], p[j + 1]),
      b = p[j] * rz - p[j + 1] * rx;
    lo = Math.min(lo, a);
    hi = Math.max(hi, a);
    amin = Math.min(amin, b);
    amax = Math.max(amax, b);
  }
  // The measured ridge is offset on the clockwise normal. Each hip
  // half-plane meets both pitches. Clip at all crease lines before lifting.
  const mid = lo + (hi - lo) * (ridge?.[4] ?? 0.5);
  const slope = (a: number, b: number) => cross(a, b) - mid;
  type Plane = (a: number, b: number) => number;
  const planes: Plane[] = [
    (a, b) => (cross(a, b) - lo) / Math.max(0.001, mid - lo),
    (a, b) => (hi - cross(a, b)) / Math.max(0.001, hi - mid),
  ];
  if (hip) {
    const span = amax - amin;
    const setbacks =
      meta?.hp?.map((f) => f * span) ??
      [0, 1].map(() => Math.min(span * 0.44, (hi - lo) * 0.5));
    if (setbacks[0] > 0.02)
      planes.push((a, b) => (a * rz - b * rx - amin) / setbacks[0]);
    if (setbacks[1] > 0.02)
      planes.push((a, b) => (amax - a * rz + b * rx) / setbacks[1]);
  }
  const roofY = (a: number, b: number) => {
    if (!rise) return top;
    const t = Math.max(0, Math.min(...planes.map((f) => f(a, b))));
    return top + rise * (gambrel ? Math.min(t * 1.77, 0.64 + 0.36 * t) : t);
  };
  const lines: Plane[] = [];
  if (rise) {
    lines.push(slope);
    for (let i = 2; i < planes.length; i++)
      for (let j = 0; j < 2; j++)
        lines.push((a, b) => planes[i](a, b) - planes[j](a, b));
    if (gambrel)
      for (const f of planes) lines.push((a, b) => f(a, b) - 0.64 / 1.41);
  }
  if (near && meta?.k) {
    const [degrees, units, runs] = meta.k;
    for (const [u, v, w, d, h, fan] of units) {
      const base = roofY(u, v);
      g.box(u, base + h / 2, v, w, h, d, degrees * rad, 9, 0xc4c5bd);
      if (fan)
        g.box(
          u,
          base + h + 0.04,
          v,
          w * 0.72,
          0.09,
          d * 0.72,
          degrees * rad,
          7,
          0x5c6266,
        );
    }
    for (const [a, b, c, d, h] of runs)
      g.box(
        (a + c) / 2,
        top + h / 2,
        (b + d) / 2,
        Math.hypot(c - a, d - b),
        h,
        0.22,
        Math.atan2(d - b, c - a),
        wall,
        tint,
      );
  }
  const split = (v: Point[], li: number) => {
    if (li === lines.length) {
      for (let k = 1; k < v.length - 1; k++)
        g.face(
          [v[0], v[k], v[k + 1]],
          flat ? 7 : red || depot ? 15 : 2,
          flat
            ? meta?.t
              ? pigment(meta.t, 139)
              : 0xbec3c5
            : red || depot
              ? 0x9f4934
              : roof,
          true,
        );
      return;
    }
    const f = lines[li],
      d = v.map((a) => f(a[0], a[2]));
    if (Math.min(...d) > -1e-6 || Math.max(...d) < 1e-6) {
      split(v, li + 1);
      return;
    }
    for (let s of [-1, 1]) {
      const out: Point[] = [];
      v.forEach((a, k) => {
        const j = (k + 1) % v.length,
          b = v[j];
        if (d[k] * s >= 0) out.push(a);
        if (d[k] * d[j] < 0) {
          let u = d[k] / (d[k] - d[j]),
            px = a[0] + (b[0] - a[0]) * u,
            pz = a[2] + (b[2] - a[2]) * u;
          out.push([px, roofY(px, pz), pz]);
        }
      });
      if (out.length >= 3) split(out, li + 1);
    }
  };
  const idx = earcut(p);
  for (let j = 0; j < idx.length; j += 3)
    split(
      idx
        .slice(j, j + 3)
        .map((k) => [p[k * 2], roofY(p[k * 2], p[k * 2 + 1]), p[k * 2 + 1]]),
      0,
    );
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
    if (fuel) {
      if (near)
        box(
          l / 2,
          top - 0.36,
          0,
          l,
          0.73,
          0.25,
          15,
          label.includes("Casey") ? 0xb02722 : 0x365584,
        );
      if (face) {
        for (const s of [0.22, 0.78]) {
          box(l * s, y + (top - y) / 2, -2, 0.47, top - y, 0.47, 9, cream);
          if (near) {
            box(l * s, y + 0.12, -2, 3.25, 0.27, 1.67, 3, cream);
            for (const d of [-1, 1]) {
              box(l * s + d, y + 1, -2, 0.67, 1.75, 0.58, 15, 0xb33626);
              panel(l * s + d, y + 1.33, -1.69, 0.55, 0.56, 9, 0x414446);
            }
          }
        }
      }
      continue;
    }
    const base = Math.min(y - 1.3, H(a, b) - 0.4, H(a + u, b + v) - 0.4);
    g.face(
      [at(0, base), at(l, base), at(l, top), at(0, top)],
      wall,
      tint,
      false,
      0.55,
    );
    if (!flat) {
      const cuts = [0, l];
      for (let f of lines) {
        let aa = f(a, b),
          bb = f(a + u, b + v);
        if (aa * bb < 0) cuts.push((l * aa) / (aa - bb));
      }
      cuts.sort((a, b) => a - b);
      for (let k = 1; k < cuts.length; k++) {
        const i = cuts[k - 1],
          j = cuts[k];
        if (j - i < 0.001) continue;
        const hi = roofY(a + i * U, b + i * V),
          hj = roofY(a + j * U, b + j * V);
        if (hi > top + 0.002 || hj > top + 0.002)
          g.face([at(i, top), at(j, top), at(j, hj), at(i, hi)], wall, tint);
        if (near) {
          if (i === 0 || j === l)
            for (const [u, h] of [
              [i, hi],
              [j, hj],
            ])
              if (u === 0 || u === l)
                g.face(
                  [
                    at(u, h, 0),
                    at(u, h, 0.34),
                    at(u, h - 0.185, 0.34),
                    at(u, h - 0.185, 0),
                  ],
                  15,
                  cream,
                );
          g.face(
            [
              at(i, hi, -0.028),
              at(j, hj, -0.028),
              at(j, hj, 0.34),
              at(i, hi, 0.34),
            ],
            2,
            roof,
            true,
          );
          g.face(
            [
              at(i, hi - 0.185, 0.34),
              at(j, hj - 0.185, 0.34),
              at(j, hj, 0.34),
              at(i, hi, 0.34),
            ],
            15,
            cream,
          );
        }
      }
      if (near && ["split", "bilevel", "court", "prairie"].includes(style))
        panel(l / 2, y + 0.48, 0.027, l, 1.46, 1, 0xe0bd9e);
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
    if (l < 2.1 || (!near && !face && l < 6)) continue;
    if (works && l > 5) {
      const hangar = kind === "hangar",
        span = hangar ? Math.min(19, l * 0.89) : Math.min(4.35, l * 0.79),
        height = Math.min(top - y - 0.36, hangar ? 4.7 : 3.87);
      if (near) {
        for (let t = 0.32; t < l; t += 1.26)
          panel(t, (y + top) / 2, 0.052, 0.057, top - y, 9, 0xbcc2be);
        box(l * 0.5, top - 0.26, 0.21, l, 0.39, 0.52, 15, 0x40576a);
      }
      if (top - y > 7) {
        for (let j = 1.44; j < l - 1; j += 4.01) {
          panel(j, top - 2, 0.17, 3.47, 1.62, 10, 0xabe4eb);
          for (const s of [-1, 0, 1])
            panel(j + 0.84 * s, top - 2, 0.18, 0.093, 1.62, 9, cream);
          if (near) box(j, top - 2.9, 0.22, 3.79, 0.19, 0.54, 8, cream);
        }
        if (near && top - y > 13) {
          box(l / 2, y + 6, 0.37, l, 0.32, 0.93, 9, 0x465361);
          for (let t = 0.7; t < l; t += 3.5)
            box(t, (y + top) / 2, 0.25, 0.21, top - y, 0.56, 9, 0x40505d);
          for (const s of [1.1, 2.04])
            box(s, y + (top - y) / 2, 0.65, 0.089, top - y, 0.092, 9, cream);
          for (let h = y + 0.54; h < top; h += 0.41)
            panel(1.57, h, 0.69, 0.94, 0.078, 9, cream);
        }
      }
      const n = hangar ? 1 : Math.min(6, Math.max(1, Math.floor(l / 7)));
      for (let j = 0; j < n; j++) {
        const t = ((j + 0.5) * l) / n;
        panel(t, y + height / 2, 0.11, span, height, 9, 0x8e9ba2);
        if (near) {
          for (let h = 0.3; h < height; h += 0.38)
            panel(t, y + h, 0.14, span, 0.032, 15, 0x364852);
          for (let k = -2; k <= 2; k++)
            panel(
              t + span * k * 0.17,
              y + height * 0.76,
              0.16,
              span * 0.15,
              0.31,
              10,
              cream,
            );
          for (const s of [-1, 1])
            box(
              t + s * (span / 2 + 0.16),
              y + 0.51,
              0.62,
              0.14,
              1.13,
              0.14,
              15,
              0xffb421,
            );
        }
      }
      if (near && label && face)
        sign(
          label,
          ...at(l * 0.5, top - 0.27, 0.52),
          A,
          Math.min(11, l * 0.75),
          0.53,
        );
      continue;
    }
    if (label === "Lakeland Community Church" && near && l > 20) {
      const c = l * 0.5;
      box(c, y + 2.04, 0.32, 14, 4.22, 0.7, 15, 0xe7e1d4);
      panel(c, y + 1.57, 0.69, 12.5, 3.13, 10, 0x668199);
      for (let i = -4; i <= 4; i++)
        panel(c + i * 1.4, y + 1.59, 0.71, 0.12, 3.18, 9, 0x494236);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 12; i++) {
          const v = (i: number, h: number) =>
            at(
              c + 5 * s + Math.sin((i * Math.PI) / 6) * 0.51,
              h,
              2.8 + 0.51 * Math.cos((i * Math.PI) / 6),
            );
          g.face(
            [v(i, y), v(i + 1, y), v(i + 1, y + 3.57), v(i, y + 3.57)],
            1,
            0xffbda5,
          );
        }
      }
      for (let k = -8; k < 8; k++) {
        const v = (k: number, h: number) =>
          at(c + k * 0.92, y + h, 3.94 - 0.024 * k * k);
        g.face(
          [v(k, 3.23), v(k + 1, 3.23), v(k + 1, 4.56), v(k, 4.56)],
          15,
          cream,
        );
        g.face(
          [
            v(k, 3.21),
            v(k + 1, 3.21),
            at(c + (k + 1) * 0.92, y + 3.21, 0),
            at(c + k * 0.92, y + 3.21, 0),
          ],
          15,
          0x234066,
        );
      }
      sign(label, ...at(c, y + 3.91, 4.01), A, 10.5, 0.72);
      continue;
    }
    if (near && l > 8 && label.includes("Monical")) {
      box(l / 2, y + 2.98, 0.91, l, 0.44, 1.95, 15, 0x5e3850);
      sign(
        "Monical’s Pizza",
        ...at(l / 2, y + 3, 1.94),
        A,
        Math.min(l * 0.91, 7.81),
        0.49,
      );
      for (let k = 0.5; k < l; k += 2.93)
        box(k, y + 1.41, 1.65, 0.16, 2.89, 0.16, 15, cream);
    }
    if (depot && l > 3 && near) {
      box(l / 2, top - 0.23, 0.93, l + 0.64, 0.19, 2.31, 15, 0x523524);
      for (let t = 0.61; t < l; t += 2.55) {
        box(t, y + 1.61, 1.67, 0.17, 3.41, 0.17, 11, 0x633c23);
        box(t, y + 0.47, 1.67, 0.42, 1.16, 0.42, 1, 0xd19678);
        panel(t, y + 2.62, 0.33, 0.7, 0.31, 15, 0x653922);
      }
      if (l > 7) sign("CANTON", ...at(l / 2, top - 0.56, 2.07), A, 3.68, 0.49);
    }
    if (sanctuary && (!near || !face)) {
      const n = Math.min(8, Math.max(1, Math.floor(l / 4.45)));
      for (let j = 0; j < n; j++) {
        const t = (l * (j + 0.5)) / n;
        panel(
          t,
          y + (top - y) * 0.44,
          0.085,
          Math.min(2, (l / n) * 0.55),
          (top - y) * 0.54,
          10,
          0xb5c3cc,
        );
      }
      continue;
    }
    // A façade can meet a street even when the entry faces another street.
    const display =
      commercial && central && l > 4 && (face || l > 10) && !label;
    const awning = display && (l > 20 || decor() > 0.42);
    const canvasColor = [0x743f31, 0x275950, 0x3b4a5d, 0x804831, 0x425445][
      Math.floor(decor() * 5)
    ];
    if (near && commercial && l > 4) {
      panel(l / 2, y + 0.3, 0.034, l, 0.52, 8, 0xab9d8e);
      panel(l / 2, top - 0.48, 0.03, l, 0.35, wall, 0xbaa798);
      if (floors > 1)
        panel(l / 2, y + (top - y) / floors, 0.065, l, 0.19, 8, 0xc4b7a0);
    }
    if (near && commercial && !central && l > 9 && (label || area > 480)) {
      const band = /walmart|medical|graham|cook medical/i.test(label)
        ? 0x204b78
        : /farm king|hy-vee|hardee/i.test(label)
          ? 0xa22721
          : /school|elementary/i.test(label)
            ? 0x664553
            : 0x554b43;
      box(l / 2, top - 0.45, 0.143, l, 0.39, 0.39, 15, band);
      for (let k = 0.44; k < l; k += 7.41) {
        box(k, y + (top - y) * 0.5, 0.18, 0.51, top - y, 0.56, wall, tint);
        box(k, y + 0.49, 0.22, 0.73, 1.13, 0.68, 8, cream);
      }
    }
    if (
      near &&
      (label === "Walgreens" || label === "Hardee’s" || label === "Goodwill") &&
      l > 6
    ) {
      const paint =
        label === "Walgreens"
          ? 0x235041
          : label === "Goodwill"
            ? 0x372e26
            : 0x93251e;
      for (let t = 2.13; t < l - 1; t += 4.71) {
        g.face(
          [
            at(t - 1.72, y + 2.82, 1.15),
            at(t + 1.72, y + 2.82, 1.15),
            at(t + 1.72, y + 3.42, 0.16),
            at(t - 1.72, y + 3.42, 0.16),
          ],
          15,
          paint,
        );
        panel(t, y + 2.73, 1.14, 3.44, 0.19, 15, paint);
      }
    }
    if (near && label === "Walmart" && l > 22) {
      const t = l / 2,
        w = Math.min(l * 0.78, 18);
      box(t, y + 3.48, 0.41, w, 7.13, 0.92, 15, 0x275583);
      box(t, y + 7.12, 0.52, w + 0.38, 0.3, 1.11, 8, cream);
      panel(t, y + 1.74, 0.89, w * 0.65, 3.46, 10, cream);
      for (let k = -4; k <= 4; k++)
        panel(t + w * k * 0.079, y + 1.74, 0.94, 0.095, 3.46, 9, cream);
      sign("Walmart", ...at(t, y + 5.44, 0.992), A, 9.4, 1.37);
      box(t, y + 3.66, 1.74, w * 0.86, 0.36, 3, 15, 0x3e5161);
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++)
          box(
            t + s * (3.3 + j * 1.17),
            y + 0.5,
            3.51,
            0.18,
            1.03,
            0.18,
            15,
            0xf6bd2f,
          );
      continue;
    }
    let count = clamp(
      Math.floor(
        l /
          (commercial
            ? 3.18
            : ["lattice", "folk", "gallery"].includes(style)
              ? 2.51
              : ["ranch", "bay", "split"].includes(style)
                ? 3.8
                : 3.3),
      ),
      1,
      19,
    );
    if (sanctuary) count = 0;
    if (face && style && !(count % 2)) count += 1;
    const clear: number[] = [];
    const frontData = face ? facade : undefined;
    if (near && facade?.lowerWall) {
      const h = clamp(facade.lowerHeight ?? 1.25, 0.45, 2.5);
      panel(l / 2, y + h * 0.5, 0.031, l, h, 1, pigment(facade.lowerWall, 152));
      panel(l / 2, y + h, 0.06, l, 0.08, 8, cream);
    }
    if (near && face && style && l > 3) {
      // A shadow band immediately beneath the soffit and returned corner boards.
      panel(l / 2, top - 0.28, 0.025, l, 0.24, wall, 0x796b60);
      for (const s of [0.105, l - 0.105])
        panel(
          s,
          (top + y) / 2,
          0.074,
          0.14,
          top - y,
          15,
          facade?.trim ?? cream,
        );
      const cross = facade?.gableRange || facade?.crossRange;
      if (cross && rise > 0.7) {
        const x0 = clamp(cross[0], 0, 0.9) * l,
          x1 = clamp(cross[1], 0.1, 1) * l;
        const ridge = (x0 + x1) * 0.5,
          up = top + Math.min(rise, (x1 - x0) * 0.49);
        g.face(
          [
            at(x0, top - 0.21, 0.39),
            at(x1, top - 0.21, 0.39),
            at(ridge, up, 0.39),
          ],
          wall,
          tint,
        );
        for (const edge of [x0, x1]) {
          g.face(
            [
              at(edge, top - 0.21, 0.51),
              at(ridge, up, 0.51),
              at(ridge, up, -1.7),
              at(edge, top - 0.21, -1.7),
            ],
            2,
            roof,
            edge > ridge,
          );
          g.face(
            [
              at(edge, top - 0.31, 0.51),
              at(ridge, up - 0.12, 0.51),
              at(ridge, up, 0.51),
              at(edge, top - 0.21, 0.51),
            ],
            15,
            cream,
            edge > ridge,
          );
        }
      }
    }
    const door = face ? Math.floor((count - 1) * 0.5) : -1;
    for (
      let f = 0;
      f < Math.max(floors, frontData?.upper?.length ? 2 : 1);
      f++
    ) {
      const plan = f ? frontData?.upper : frontData?.front;
      const slots = plan?.length ?? count,
        positions = f ? frontData?.upperAt : frontData?.frontAt;
      for (let k = 0; k < slots; k++) {
        const token = plan?.[k];
        if (token === "-") continue;
        const t = clamp(
            (positions?.[k] ?? (k + 0.5) / slots) * l,
            0.4,
            l - 0.4,
          ),
          entry = plan ? token === "d" && !f : k === door && !f;
        const bays =
          token === "www" || token === "bay" || token === "p"
            ? 3
            : token === "ww"
              ? 2
              : 1;
        const span = (f ? frontData?.upperWidths : frontData?.frontWidths)?.[k];
        if (token === "g") {
          const width = clamp(
            span ?? 3,
            0.65,
            Math.max(0.65, Math.min(t, l - t) * 2 - 0.15),
          );
          panel(t, y + 1.14, 0.12, width, 2.29, 15, facade?.door ?? cream);
          if (near) {
            for (let j = 1; j <= 5; j++)
              panel(t, y + j * 0.39, 0.14, width, 0.033, 15, 0x82786b);
            for (let j = -1; j <= 1; j++)
              panel(
                t + j * width * 0.29,
                y + 2.08,
                0.16,
                width * 0.23,
                0.16,
                10,
                0xcccccc,
              );
            box(t, y + 2.39, 0.14, width + 0.24, 0.18, 0.31, 15, trim);
            clear.push(t);
            const q = at(t, 0, 0),
              r = road(q[0], q[2], true),
              dist = r.d - r.width / 2;
            if (
              dist > 1 &&
              dist < 38 &&
              (r.x - q[0]) * -V + (r.z - q[2]) * U > 0
            ) {
              for (let j = 0; j < dist; j += 2) {
                const v = [];
                for (const a of [j, Math.min(dist, j + 2)])
                  for (const s of [-1, 1]) {
                    const d = a / r.d;
                    v.push(
                      q[0] + d * (r.x - q[0]) + s * U * width * 0.49,
                      q[2] + d * (r.z - q[2]) + s * V * width * 0.49,
                    );
                  }
                g.ground(v, [0, 2, 1, 1, 2, 3], 3, 0xe2ddd1, H, 0.103);
              }
            }
          }
          continue;
        }
        if (garage && !entry) continue;
        const retail = commercial && f === 0 && (central || face),
          w = plan
            ? Math.max(
                0.38,
                Math.min(
                  span ??
                    (entry
                      ? 1.01
                      : bays === 1
                        ? 1.05
                        : bays === 2
                          ? 1.87
                          : 2.53),
                  Math.min(t, l - t) * 2 - 0.16,
                ),
              )
            : entry
              ? garage
                ? Math.min(l - 0.25, 3.6)
                : commercial
                  ? 1.7
                  : 1.03
              : Math.min(
                  (l / count) * 0.78,
                  retail
                    ? 2.82
                    : commercial
                      ? 1.42
                      : ["prairie", "ranch", "split"].includes(style)
                        ? 1.88
                        : 1.19,
                );
        const o = entry ? 2.16 : retail ? 2.27 : commercial ? 1.78 : 1.29;
        let h = entry
          ? y + o / 2 + (commercial || garage ? 0 : 0.43)
          : y +
            ((top - y) / floors) * f +
            (retail ? 1.56 : commercial ? 1.88 : 1.65);
        if (entry && frontData) h = y + o / 2 + (frontData.floor ?? 0.43);
        const attic = f === 1 && floors === 1;
        if (attic) {
          h = top + 0.84;
          if (near) {
            box(t, h, 0.19, w + 0.28, 1.73, 0.61, wall, tint);
            box(t, h + 0.89, 0.15, w + 0.44, 0.14, 0.92, 2, roof);
            panel(t, h, 0.53, w, 1.29, 10, 0xe8e8dc);
            panel(t, h, 0.54, 0.062, 1.31, 15, cream);
            panel(t, h, 0.54, w, 0.065, 15, cream);
          }
          continue;
        }
        if (h + o / 2 > top - 0.15) h = top - 0.15 - o / 2;
        if (near && face && !garage) {
          const edge = frontData?.trim ?? (commercial ? 0x493934 : cream);
          panel(t, h, 0.079, w + 0.34, o + 0.29, 15, 0x464239);
          for (const s of [-1, 1]) {
            const j = t + s * (w / 2 + 0.055);
            g.face(
              [
                at(j, h - o / 2, 0.076),
                at(j, h - o / 2, 0.21),
                at(j, h + o / 2, 0.21),
                at(j, h + o / 2, 0.076),
              ],
              15,
              edge,
              s > 0,
            );
            if (!entry && frontData?.shutters)
              panel(
                j + s * 0.21,
                h,
                0.13,
                0.32,
                o + 0.04,
                15,
                frontData.shutters,
              );
          }
          if (!entry)
            box(t, h + o / 2 + 0.09, 0.142, w + 0.32, 0.12, 0.19, 15, edge);
        }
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
          entry ? (garage ? 0 : frontData ? 15 : 11) : 10,
          entry && frontData
            ? frontData.door
            : entry && garage
              ? 0xece7dd
              : entry
                ? 0xdac6a4
                : [0xe1dbcb, 0xfffefc, 0xc6d5e0, 0xecddc6, 0xa5b5bc][
                    Math.floor(decor() * 5)
                  ],
        );
        if (!near) continue;
        if (!entry || commercial) {
          if (!plan || bays === 2) panel(t, h, 0.14, 0.057, o, 15, cream);
          if (bays === 3)
            for (const s of [-1, 1])
              panel(t + s * w * 0.278, h, 0.145, 0.078, o, 15, cream);
          if (token === "bay") {
            box(t, h, 0.31, w + 0.15, o + 0.19, 0.61, 15, cream);
            panel(t, h, 0.63, w, o, 10, 0xe6e8e9);
            for (const s of [-1, 1])
              panel(t + s * w * 0.27, h, 0.65, 0.067, o, 15, cream);
            box(t, h + o / 2 + 0.14, 0.36, w + 0.39, 0.15, 0.89, 2, roof);
          }
          panel(t, h + 0.08, 0.14, w, 0.045, 15, cream);
          // Coplanar trim strips save hidden box faces. The visible sill still projects.
          panel(t, h - o / 2 - 0.13, 0.035, w + 0.31, 0.2, wall, 0x998d84);
          panel(
            t,
            h - o / 2 - 0.069,
            0.17,
            w + 0.31,
            0.12,
            commercial ? 8 : 15,
            cream,
          );
          panel(t, h + o / 2 + 0.09, 0.16, w + 0.28, 0.145, 15, cream);
          if (retail || face)
            g.face(
              [
                at(t - w / 2 - 0.15, h - o / 2, 0.01),
                at(t + w / 2 + 0.15, h - o / 2, 0.01),
                at(t + w / 2 + 0.15, h - o / 2, 0.19),
                at(t - w / 2 - 0.15, h - o / 2, 0.19),
              ],
              8,
              cream,
              true,
            );
          if (!entry && !retail && decor() < 0.54)
            panel(
              t,
              h + o * 0.34,
              0.11,
              w,
              o * 0.28,
              0,
              decor() < 0.45 ? 0xb5a88e : 0x889298,
            );
          if (retail && !entry) {
            panel(t, h + 0.71, 0.153, w, 0.052, 15, cream);
            for (const k of [-1, 1])
              panel(t + k * w * 0.25, h + 0.93, 0.159, 0.04, 0.45, 15, cream);
            if (awning) {
              const w2 = (l / count) * 0.462,
                cap = Math.min(top - 0.35, y + 3.22);
              panel(t, cap - 0.42, 0.056, w2 * 2, 0.94, wall, 0x766a61);
              g.face(
                [
                  at(t - w2, cap - 0.49, 1.08),
                  at(t + w2, cap - 0.49, 1.08),
                  at(t + w2, cap, 0.08),
                  at(t - w2, cap, 0.08),
                ],
                15,
                canvasColor,
              );
              panel(t, cap - 0.61, 1.08, w2 * 2, 0.25, 15, canvasColor);
              panel(t, cap - 0.69, 1.09, w2 * 2, 0.036, 15, cream);
              for (let s of [-1, 1]) {
                let u = t + w2 * s;
                g.face(
                  [
                    at(u, cap - 0.49, 1.08),
                    at(u, cap, 0.08),
                    at(u, cap - 0.49, 0.08),
                  ],
                  15,
                  canvasColor,
                  s < 0,
                );
              }
            }
          }
          if (entry && commercial) {
            for (let s of [-1, 1])
              panel(
                t + w * 0.23 * s,
                h + 0.26,
                0.155,
                w * 0.39,
                1.27,
                10,
                0xe5ded1,
              );
            panel(t, h - 0.24, 0.18, w * 0.24, 0.065, 9, 0xe9cf9a);
          }
          if (!frontData && face && !brick && !entry && l / count > 2.3)
            for (let s of [-1, 1])
              panel(t + s * (w / 2 + 0.23), h, 0.047, 0.29, o + 0.12, 15, trim);
        } else if (!garage) {
          panel(t, h + 0.37, 0.16, 0.64, 0.78, 10, 0xffffff);
          box(t + 0.36, h, 0.105, 0.08, 0.08, 0.1, 9, cream);
        }
        if (
          entry &&
          (!plan || k === plan.indexOf("d")) &&
          !commercial &&
          !garage &&
          style &&
          l > 2.45
        ) {
          const width: Record<string, number> = {
            stoop: 1.81,
            hood: 2.38,
            gablewing: 9,
            dogtrot: 8,
            screen: 5.21,
            saltbox: 6.42,
            veranda: 7.92,
            carport: 11.36,
            eyrie: 3.05,
            colonial: 4.49,
            awning: 7.1,
            tudor: 4.19,
            shed: 5.86,
            duplex: 9,
            oriel: 6.7,
            butterfly: 6.88,
            cottage: 2.8,
            ranch: 4.2,
            split: 4.2,
            cape: 6.3,
            coach: 8.95,
            bilevel: 8.9,
            folk: 7.2,
            bay: 7.7,
            prairie: 8,
            lattice: 5.2,
            patio: 4.7,
            eyebrow: 4.1,
            cross: 8.65,
            court: 10.3,
            portico: 3.65,
            lancet: 3,
            longdeck: 6.8,
          };
          const fit = Math.min(
            1.18,
            (Math.min(t, l - t) * 2 - 0.18) / (width[style] || 7.2),
          );
          const kit = fit < 0.51 ? (frontData ? "stoop" : "cottage") : style;
          prop(
            "home-" + kit,
            ...at(t, y),
            -A,
            1,
            fit < 0.51 ? Math.min(1, l / 3) : fit,
          );
          const apron: Record<string, number[]> = {
            coach: [-2.68],
            court: [3.28],
            bilevel: [2.81],
            duplex: [-2.82, 2.82],
            carport: [-3.36],
          };
          for (const offset of apron[kit] || []) {
            const centre = t + fit * offset;
            const u = at(centre, 0, 1);
            clear.push(centre);
            const drive = road(u[0], u[2], true),
              len = drive.d - drive.width / 2;
            for (let step = 0; len < 40 && step < len; step += 1.6) {
              const ring: number[] = [];
              for (let dz of [step, Math.min(step + 1.6, len)])
                for (let s of [-1, 1])
                  ring.push(
                    u[0] -
                      (s * 1.54 * (drive.z - u[2])) / drive.d +
                      (dz * (drive.x - u[0])) / drive.d,
                    u[2] +
                      (s * 1.54 * (drive.x - u[0])) / drive.d +
                      (dz * (drive.z - u[2])) / drive.d,
                  );
              g.ground(ring, [0, 2, 1, 2, 3, 1], 3, 0xe8e3db, H, 0.103);
            }
          }
          const depth: Record<string, number> = {
            stoop: 0.95,
            hood: 1.28,
            gablewing: 1.58,
            dogtrot: 1.31,
            screen: 2.37,
            saltbox: 1.91,
            veranda: 2.16,
            carport: 1.11,
            eyrie: 1.54,
            colonial: 1.69,
            awning: 1.04,
            tudor: 1.23,
            shed: 1.68,
            duplex: 1.16,
            oriel: 1.11,
            butterfly: 2.05,
            ranch: 1.36,
            split: 1.36,
            cottage: 1.47,
            cape: 1.19,
            coach: 1.48,
            bilevel: 1.04,
            craftsman: 2.24,
            folk: 1.38,
            gallery: 1.83,
            bay: 1.47,
            prairie: 1.51,
            lattice: 1.94,
            patio: 2.8,
            eyebrow: 1.16,
            cross: 1.66,
            court: 1.54,
            portico: 1.48,
            lancet: 1.49,
          };
          const end = depth[kit] || 1.94;
          box(
            t,
            y - 0.65,
            end / 2,
            Math.min(l - 0.28, (width[kit] || 7.2) * fit) * 0.89,
            1.42,
            end - 0.09,
            8,
            0x837969,
          );
          const bottom = at(t, 0, end + 1.01);
          const fall = y - H(bottom[0], bottom[2]);
          const n = clamp(Math.ceil(fall / 0.16), 1, 11);
          for (let j = 0; j < n; j++)
            box(
              t,
              y - 0.64 - (fall * j) / n,
              end + 0.69 + j * 0.29,
              1.62,
              1.31,
              0.32,
              3,
              0xc3bcb1,
            );
          const q = at(t, 0, end + 0.69),
            r = road(q[0], q[2], true);
          if (r.d < 40 && r.d > 5) {
            let dx = (r.x - q[0]) / r.d,
              dz = (r.z - q[2]) / r.d;
            let pts: number[] = [];
            const len = r.d - r.width / 2 - 0.34;
            for (let i = 0; i < Math.ceil(len / 2) + 1; i++) {
              const j = Math.min(len, i * 2);
              for (let side of [-0.68, 0.68])
                pts.push(q[0] + dx * j + dz * side, q[2] + dz * j - dx * side);
              if (pts.length === 8) {
                g.ground(pts, [0, 1, 2, 1, 3, 2], 3, 0xf3ede4, H, 0.095);
                pts.splice(0, 4);
              }
            }
          }
        }
      }
    }
    if (near && l > 5 && commercial && central) {
      for (let k = 0; k <= count; k += 2) {
        const j = 0.17 + ((l - 0.34) * k) / count;
        box(j, y + 1.61, 0.12, 0.29, 3.26, 0.31, 8, 0xcbbaa1);
        panel(j, y + 0.26, 0.29, 0.41, 0.46, 8, 0x92877b);
      }
    }
    if (!near || !face) continue;
    if (!commercial && !garage && l > 5 && d.d > 10) {
      // Front gardens, masonry borders and mailboxes share the district atlas.
      for (let k of [-1, 1]) {
        let t = l / 2 + k * l * 0.37;
        if (clear.some((v) => Math.abs(t - v) < 2.4)) continue;
        const q = at(t, 0, 2.16),
          base = H(q[0], q[2]);
        if (["coach", "court", "bilevel"].includes(style)) continue;
        box(t, base + 0.068, 2.1, l * 0.18, 0.13, 0.91, 7, 0x7d6246);
        for (let i = 0; i < 7; i++) {
          const dx = (decor() - 0.5) * l * 0.155,
            f = 1.81 + decor() * 0.61;
          const v = t + dx;
          g.face(
            [
              at(v - 0.13, base + 0.08, f),
              at(v + 0.13, base + 0.08, f),
              at(v + 0.04, base + 0.43, f),
            ],
            14,
            0xb6c988,
          );
          g.face(
            [
              at(v - 0.087, base + 0.31, f + 0.018),
              at(v + 0.067, base + 0.32, f + 0.018),
              at(v + 0.036, base + 0.46, f + 0.018),
            ],
            15,
            i % 3 ? 0xffca4f : 0xe66649,
          );
        }
      }
      if (decor() < 0.52 && d.d < 26) {
        const t = l * 0.77,
          off = Math.max(2, Math.min(12, d.d - d.width * 0.5 - 5));
        const p = at(t, 0, off),
          r = road(p[0], p[2]),
          h = H(p[0], p[2]);
        if (r.d > r.width * 0.5 + 1.9) {
          box(t, h + 0.53, off, 0.089, 1.11, 0.09, 11, cream);
          box(t, h + 1.1, off, 0.34, 0.31, 0.49, 9, trim);
          box(t + 0.18, h + 1.18, off, 0.043, 0.11, 0.23, 15, 0xea4839);
        }
      }
    }
    if (!commercial && !garage && l > 6 && d.d > 10) {
      const path = at(1.8, 0, 1.2);
      if (!facade?.front.includes("g") && rand() > 0.36 && !clear.length) {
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
      if (facade ? facade.chimney : rand() < 0.6) {
        box(1.7, top + 0.38, -1.8, 0.74, 2.6, 0.72, 1, 0xe2c7b4);
        box(1.7, top + 1.78, -1.8, 0.86, 0.16, 0.85, 3, cream);
      }
      for (let j = 0.74; j < l - 0.4; j += 1.12) {
        if (
          Math.abs(j - l / 2) < 2.1 ||
          clear.some((v) => Math.abs(j - v) < 2.04)
        )
          continue;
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
          g.face([v(a, 1, 0.7), v(b, 1, 0.7), v(a, 0, 1.02)], 14, 0xc3de9a);
        }
      }
    }
    if (commercial && flat && !meta?.k && area > 440)
      for (let j = 4; j < l - 2; j += 13) {
        box(j, top + 0.29, -3, 2.1, 0.63, 1.6, 9, 0xa7a69e);
        box(j, top + 0.65, -3, 1.9, 0.14, 1.35, 4, 0xadaeaf);
      }

    if (commercial && l > 3.7) {
      const center = hospital ? l * 0.26 : l * 0.5,
        bh = top - y,
        half = Math.min(center - 0.25, 7);
      // Arch rings and recessed door bays use the street elevation as a local coordinate frame.
      function arch(
        t: number,
        h: number,
        r: number,
        depth: number,
        c: number,
        back: number,
      ) {
        for (let k = 0; k < 18; k++) {
          const pt = (k: number, f: number, d: number) =>
            at(
              t + Math.cos((k * Math.PI) / 18) * f,
              h + Math.sin((k * Math.PI) / 18) * f,
              d,
            );
          g.face(
            [pt(k, r, depth), pt(k + 1, r, depth), at(t, h, depth)],
            15,
            back,
          );
          g.face(
            [
              pt(k, r, depth + 0.02),
              pt(k, r + 0.18, depth + 0.02),
              pt(k + 1, r + 0.18, depth + 0.02),
              pt(k + 1, r, depth + 0.02),
            ],
            8,
            c,
          );
        }
      }
      const doors = (n: number, width: number, dy = 0, dep = 0.32) => {
        for (let k = 0; k < n; k++) {
          const t = center + width * ((k + 0.5) / n - 0.5),
            w = width / n;
          panel(t, y + 1.39 + dy, dep, w, 2.78, 10, 0xa5bdc9);
          for (let a of [-1, 1])
            panel(
              t + a * (w / 2 - 0.048),
              y + 1.39 + dy,
              dep + 0.02,
              0.089,
              2.79,
              9,
              cream,
            );
          for (let a of [0.17, 2.25, 2.71])
            panel(t, y + a + dy, dep + 0.04, w, 0.087, 9, cream);
          panel(t + w * 0.27, y + 1.14 + dy, dep + 0.06, 0.065, 0.43, 9, cream);
        }
      };
      if (sanctuary) {
        const parlin = label.includes("Parlin"),
          wesley = label.includes("Wesley");
        const tower = parlin ? center : Math.min(l - 2.5, 4.1);
        const shaft = parlin ? 4.7 : 6.05,
          T = top + (parlin ? 1.75 : 3.9),
          stone = 0xe4d9c4;
        for (let j = 0; j < Math.floor(l / 5); j++) {
          const t = ((j + 0.5) * l) / Math.floor(l / 5);
          const h = y + bh * 0.49,
            r = 1.4;
          panel(t, (h + y + 1.75) / 2, 0.15, 2 * r, h - y - 1.75, 10, 0xb4cee0);
          arch(t, h, r, 0.17, stone, 0x35485b);
          for (let k = -1; k <= 1; k++)
            panel(
              t + k * 0.69,
              y + bh * 0.32 + 0.85,
              0.21,
              0.099,
              bh * 0.36,
              8,
              stone,
            );
          box(t - 2.2, y + bh * 0.37, 0.48, 0.54, bh * 0.74, 0.94, 1, 0xeac0ac);
          box(t - 2.2, y + bh * 0.74, 0.48, 0.67, 0.21, 1.07, 8, stone);
        }
        box(tower, (y + T) / 2, 1.29, shaft, T - y, 3.4, 1, 0xdfaf99);
        for (let h of [T, T - 3.92, y + 4.5])
          box(tower, h, 1.29, shaft + 0.39, 0.35, 3.74, 8, stone);
        for (let j = -1; j <= 1; j++) {
          const t = tower + shaft * 0.255 * j;
          panel(t, T - 2.37, 3.01, 0.88, 1.98, 11, 0x604d3c);
          arch(t, T - 1.38, 0.44, 3.04, stone, 0x372a24);
        }
        for (let j = 0; j < 8; j++) {
          const v = (k: number) =>
            at(
              tower + Math.sin((k * Math.PI) / 4) * shaft * 0.72,
              T + 0.19,
              1.29 + Math.cos((k * Math.PI) / 4) * 2.54,
            );
          g.face(
            [v(j), v(j + 1), at(tower, T + (parlin ? 3.62 : 6.55), 1.29)],
            2,
            0x829a99,
          );
        }
        arch(tower, y + 2.84, 1.69, 3.14, stone, 0x443435);
        for (let j = -1; j <= 1; j++)
          box(tower + j * 1.73, y + 1.4, 3.24, 0.24, 2.85, 0.44, 8, stone);
        for (let s of [-1, 1]) {
          panel(
            tower + s * 0.78,
            y + 1.37,
            3.26,
            1.46,
            2.68,
            11,
            parlin ? 0x735744 : cream,
          );
          panel(tower + s * 0.78, y + 1.76, 3.28, 1.02, 1.13, 10, cream);
        }
        sign(label, ...at(tower, y + 4.96, 3.07), A, shaft - 0.13, 0.55);
        if (wesley) {
          const c = l * 0.61,
            w = Math.min(7, l * 0.28);
          g.face(
            [at(c - w, top, 1), at(c + w, top, 1), at(c, top + 5.5, 1)],
            1,
            tint,
          );
          arch(c, top - 4.8, w * 0.62, 1, stone, 0x324459);
          panel(c, top - 7.1, 1, w * 1.24, 4.61, 10, cream);
          for (let i = -3; i <= 3; i++)
            panel(c + i * w * 0.15, top - 6.48, 1.09, 0.135, 6.05, 8, cream);
        }
        continue;
      }
      if (label === "City Hall") {
        for (let k = -1; k <= 1; k++) {
          const x = center + k * 3.69;
          panel(x, y + 2.32, 0.21, 3.22, 4.65, 1, 0x9f827b);
          arch(x, y + 4.64, 1.61, 0.22, 0xd4ba97, 0x824d39);
          for (let side of [-1, 1]) {
            box(x + side * 1.71, y + 2.32, 0.27, 0.23, 4.65, 0.43, 1, 0xffe8d3);
            box(x + side * 1.71, y + 4.6, 0.29, 0.39, 0.23, 0.51, 8, cream);
          }
          panel(x, y + 2.5, 0.235, 2.76, 3.62, 10, 0x9caba8);
          for (let j of [-1, 0, 1])
            panel(x + j * 0.69, y + 2.5, 0.26, 0.07, 3.62, 15, 0x42322a);
          panel(x, y + 3.33, 0.26, 2.76, 0.12, 15, cream);
          for (let a of [4.4, 4.55])
            panel(x, y + a, 0.28, 3.02, 0.09, 8, cream);
        }
        doors(2, 2.51);
        box(center, top - 0.12, 0.18, l + 0.42, 0.24, 0.72, 8, cream);
        prop("lamp", ...at(1.2, y, 1.8));
      }
      if (church) {
        const tower = 1.98,
          ridge = top + 5.28;
        for (let side of [-1, 1]) {
          const t = center + side * (center - 0.22);
          g.face(
            [
              at(t, top, 0.42),
              at(t, top, -9),
              at(center, ridge, -9),
              at(center, ridge, 0.42),
            ],
            2,
            0xa9a5a0,
            side < 0,
          );
        }
        g.face(
          [at(0.1, top, 0.41), at(l - 0.1, top, 0.41), at(center, ridge, 0.41)],
          8,
          cream,
        );
        box(tower, y + bh / 2 + 2.09, 0.91, 4.2, bh + 5.21, 4.16, 8, cream);
        for (let h of [top + 3.4, top + 4.62])
          box(tower, h, 0.91, 4.44, 0.34, 4.45, 8, 0xdad3c3);
        for (let k = -2; k <= 2; k++) {
          box(tower + k * 0.89, top + 5.28, 2.83, 0.47, 1.24, 0.46, 8, cream);
          box(
            tower - 1.84,
            top + 5.28,
            0.91 + k * 0.89,
            0.46,
            1.24,
            0.47,
            8,
            cream,
          );
          box(
            tower + 1.84,
            top + 5.28,
            0.91 + k * 0.89,
            0.46,
            1.24,
            0.47,
            8,
            cream,
          );
        }
        for (let s of [-1, 1]) {
          panel(tower + s * 0.62, top + 1.18, 3.02, 0.96, 2.55, 11, 0x544d44);
          arch(tower + s * 0.62, top + 2.45, 0.48, 3.03, cream, 0x39352d);
        }
        panel(center, y + 0.5 * bh, 0.44, l - 0.2, bh, 8, 0xf3f1e7);
        for (let k = -1; k <= 1; k++) {
          const h = y + 8.62 - Math.abs(k) * 0.81;
          panel(
            center + k * 1.64,
            (h + y + 4.65) / 2,
            0.51,
            1.24,
            h - y - 4.65,
            10,
            0x98b5cc,
          );
          arch(center + 1.64 * k, h, 0.62, 0.54, cream, 0x374451);
        }
        arch(center, y + 2.74, 1.84, 0.56, cream, 0x473b33);
        doors(2, 3.03, 0, 0.62);
        for (let k = 0; k < 4; k++)
          box(
            center,
            y - 0.28 + 0.07 * k,
            2 - 0.31 * k,
            5.3,
            0.71,
            0.66,
            8,
            cream,
          );
        sign(
          "FIRST CHRISTIAN CHURCH",
          ...at(center, y + 3.45, 0.68),
          A,
          5.85,
          0.49,
        );
        continue;
      }
      if (label === "Majestic Theatre") {
        panel(center, y + 1.57, 0.27, 8.9, 3.14, 15, 0x212428);
        doors(4, 5.16, 0, 0.35);
        for (let k of [-1, 1]) {
          box(center + k * 4.29, y + 1.53, 0.47, 0.37, 3.15, 1.07, 8, cream);
          panel(center + k * 3.4, y + 1.62, 0.49, 1.23, 1.93, 15, 0xeebe73);
          panel(center + k * 3.4, y + 1.62, 0.51, 1.09, 1.79, 15, 0x7a2d25);
        }
        // Black theatre canopy with a curved nose, silver edge bands,
        // recessed cases and a second row of lamps under the soffit.
        const nose = (j: number, h: number, r = 0) =>
          at(
            center + 4.86 * Math.sin((j * Math.PI) / 32),
            y + h,
            1.64 + (1.727 + r) * Math.cos((j * Math.PI) / 32),
          );
        for (let i = -16; i < 16; i++) {
          for (const [b, t, c] of [
            [3.018, 3.123, 0xb7a99a],
            [3.123, 3.418, 0x191b20],
            [3.418, 3.472, cream],
            [3.472, 4.417, 0x15171b],
            [4.417, 4.509, 0xd3c7b1],
          ]) {
            g.face(
              [nose(i, b), nose(i + 1, b), nose(i + 1, t), nose(i, t)],
              15,
              c,
            );
          }
          for (let h of [3.018, 4.509])
            g.face(
              [nose(i, h), nose(i + 1, h), at(center, y + h, 0.09)],
              15,
              0x20212b,
            );
          const x = center + 4.86 * Math.sin(((i + 0.5) * Math.PI) / 32);
          box(
            x,
            y + 3.214,
            1.64 + 1.753 * Math.cos(((i + 0.5) * Math.PI) / 32),
            0.052,
            0.063,
            0.086,
            15,
            0xffefc8,
          );
        }
        for (let i of [-1, 1]) {
          box(
            center + i * 4.837,
            y + 3.74,
            0.849,
            0.154,
            1.471,
            1.674,
            15,
            0x191a1e,
          );
          for (let j = -1; j <= 1; j++)
            box(
              center + i * 3.39 + j * 0.34,
              y + 1.803,
              0.535,
              0.196,
              1.31,
              0.085,
              15,
              j ? 0x253c53 : 0xce955b,
            );
          panel(
            center + i * 3.392,
            y + 2.356,
            0.592,
            1.119,
            0.219,
            15,
            0xf5e1ac,
          );
        }
        panel(center, y + 2.753, 0.608, 1.32, 0.473, 15, 0x171a1b);
        sign("62", ...at(center, y + 2.77, 0.644), A, 0.616, 0.447);
        panel(center, y + 3.933, 3.374, 7.45, 0.893, 15, 0x15171b);
        sign(
          "M A J E S T I C",
          ...at(center, y + 3.942, 3.424),
          A,
          7.234,
          0.826,
        );
        for (let j = -4; j <= 4; j++)
          box(
            center + j * 0.989,
            y + 2.986,
            2.291,
            0.197,
            0.05,
            0.196,
            15,
            0xffeabe,
          );
        for (let k = -4; k <= 4; k++) {
          const mid = center + k * 1.031;
          const pt = (j: number, r: number) =>
            at(
              mid + Math.sin((j * Math.PI) / 5) * r,
              y + 0.183,
              3.945 + Math.cos((j * Math.PI) / 5) * r,
            );
          for (let j = 0; j < 5; j++)
            g.face(
              [
                pt(2 * j, 0.374),
                pt(2 * j + 1, 0.157),
                pt(2 * j, 0),
                pt(2 * j - 1, 0.157),
              ],
              15,
              0x211f23,
              true,
            );
        }
        continue;
      }
      if (hospital) {
        for (let j = 0; j < 8; j++) {
          box(
            center,
            y - 0.58 - 0.085 * j,
            7.5 + j * 0.35,
            10.9,
            1.25,
            0.42,
            3,
            0xe9e2d1,
          );
        }
        const R = Math.min(half + 1, 8);
        for (let i = 0; i < 16; i++) {
          const v = (j: number, h: number) =>
            at(
              center + R * Math.sin((j - 8) * 0.147),
              y + h,
              1 + R * (Math.cos((j - 8) * 0.147) - 0.37),
            );
          g.face(
            [v(i, 0.1), v(i + 1, 0.1), v(i + 1, 11), v(i, 11)],
            10,
            0x9fcde7,
          );
          for (let h of [3.39, 6.68, 10.98])
            g.face(
              [v(i, h), v(i + 1, h), v(i + 1, h + 0.24), v(i, h + 0.24)],
              9,
              cream,
            );
          g.face(
            [v(i, 0.1), v(i + 0.086, 0.1), v(i + 0.086, 11), v(i, 11)],
            9,
            cream,
          );
        }
        box(center, y + 3.45, 4.28, 15, 0.73, 9.9, 15, 0xf7faf7);
        for (let s of [-1, 1])
          box(center + s * 6.67, y + 1.62, 8.11, 0.56, 3.46, 0.56, 8, cream);
        doors(4, 5.6, 0, 1.12 + R * 0.63);
        sign("GRAHAM HOSPITAL", ...at(center, y + 3.49, 9.3), A, 10, 0.54);
        continue;
      }
      if (inn) {
        box(center, top + 0.4, -2, Math.min(l, 11), 2.48, 5.4, 13, 0xffdf8c);
        box(
          center,
          top + 1.64,
          -2,
          Math.min(l, 11) + 0.34,
          0.27,
          5.67,
          8,
          cream,
        );
        for (let s of [-1, 1]) {
          box(
            center + s * (half - 0.4),
            y + bh / 2,
            0.27,
            0.72,
            bh,
            0.63,
            8,
            cream,
          );
          for (let f of [1.4, 4.4]) {
            box(center + s * 3.78, y + 1.91, f, 0.59, 3.87, 0.59, 13, 0xfbe8ba);
            box(center + s * 3.78, y + 0.48, f, 0.77, 1.08, 0.79, 1, 0xecc7b5);
          }
        }
        box(center, y + 3.89, 2.2, 9.36, 0.48, 5.42, 15, cream);
        for (let k = -14; k <= 14; k++)
          box(center + k * 0.29, y + 4.52, 4.77, 0.046, 0.91, 0.05, 15, cream);
        box(center, y + 4.97, 4.77, 8.4, 0.083, 0.13, 15, cream);
        doors(3, 4.1);
        sign(
          "CANTON HARVESTER INN",
          ...at(center, y + 3.87, 4.96),
          A,
          8.67,
          0.41,
        );
        continue;
      }
      if (
        library ||
        store ||
        kind === "school" ||
        label.includes("School") ||
        label === "Spoon River College"
      ) {
        const band = library
          ? 0xcebfa7
          : label === "Farm King"
            ? 0xb52e20
            : label === "Goodwill"
              ? 0x214978
              : label === "Elm Street Cafe"
                ? 0x232528
                : label.includes("Monical")
                  ? 0x673363
                  : label === "Hy-Vee"
                    ? 0xad302b
                    : label === "Taco Bell"
                      ? 0x4b3649
                      : label === "CEFCU"
                        ? 0x185343
                        : 0x7e4035;
        const span = Math.min(half * 2, library ? 12 : 17);
        if (label.includes("Monical") || label.includes("Heritage")) {
          g.face(
            [
              at(center - span / 2, top, 0.42),
              at(center + span / 2, top, 0.42),
              at(center, top + 2.88, 0.42),
            ],
            15,
            band,
          );
          for (let s of [-1, 1])
            g.face(
              [
                at(center, top + 2.88, 0.42),
                at(center + (s * span) / 2, top, 0.42),
                at(center + (s * span) / 2, top, -6),
                at(center, top + 2.88, -6),
              ],
              2,
              0x97574b,
              s > 0,
            );
        }
        if (
          label === "Hy-Vee" ||
          label === "Elm Street Cafe" ||
          label === "Farm King"
        ) {
          for (let k = 0; k < 3; k++)
            box(
              center,
              top + 0.3 + k * 0.49,
              -0.31,
              span * (1 - k * 0.19),
              0.55,
              0.96,
              13,
              cream,
            );
        }
        if (label === "Farm King") {
          box(center, top - 0.28, 0.21, l, 0.43, 0.61, 15, band);
          for (let s of [-1, 1]) {
            box(center + s * 3.74, y + 1.57, 3.9, 0.16, 3.25, 0.16, 15, band);
            for (let k = 0; k < 5; k++)
              box(
                center + s * (8.15 + k * 1.22),
                y + 0.51,
                2.31,
                1.12,
                0.99,
                1.34,
                9,
                0x879393,
              );
          }
        }
        if (
          label === "Walgreens" ||
          label === "Taco Bell" ||
          label === "Dairy Queen"
        ) {
          const c = l * 0.78;
          box(c, y + 2.91, 0.68, 4.68, 5.91, 1.42, 8, cream);
          panel(c, y + 2.37, 1.41, 4.19, 4.59, 10, cream);
          for (let i = -2; i <= 2; i++)
            panel(c + i * 0.87, y + 2.32, 1.44, 0.082, 4.63, 9, cream);
          box(c, y + 5.49, 0.93, 5.02, 0.36, 2.41, 15, band);
        }
        const canopy = label === "Farm King" ? 4.31 : library ? 3.45 : 1.93;
        for (let k of [-1, 1])
          box(
            center + k * (span / 2 - 0.19),
            y + 1.62,
            canopy - 0.48,
            0.38,
            3.41,
            0.45,
            8,
            cream,
          );
        box(center, y + 3.35, canopy / 2, span, 0.68, canopy, 15, band);
        box(
          center,
          y + 2.97,
          canopy / 2,
          span + 0.15,
          0.12,
          canopy + 0.15,
          8,
          cream,
        );
        doors(4, Math.min(span - 0.65, 5.5));
        sign(
          label,
          ...at(center, y + 3.36, canopy + 0.045),
          A,
          Math.min(span - 0.3, label.length * 0.59),
          0.59,
        );
        if (label.includes("Dairy Dream") || label === "CEFCU") {
          box(1, y + 2.64, 4, 0.31, 5.38, 0.31, 9, cream);
          box(1, y + 5.16, 4, 4.62, 1.71, 0.5, 15, band);
          sign(label, ...at(1, y + 5.24, 4.28), A, 4.21, 0.49);
          box(1, y + 4.13, 4, 3.86, 0.68, 0.29, 15, cream);
        }
        if (label === "Elm Street Cafe")
          for (let side of [-1, 1])
            prop("bench", ...at(center + side * 4.2, y, 1), -A);
        if (label === "Taco Bell")
          for (let i = 0; i < 17; i++)
            box(
              center + (span * (i - 8)) / 17,
              y + 4.05,
              0.3,
              0.14,
              1.21,
              0.61,
              11,
              0xa97c59,
            );
        if (label === "Hy-Vee" || label === "Farm King") {
          for (let k = -6; k <= 6; k++) {
            const q = [
              at(center + k * 0.69, 0, 4.48),
              at(center + k * 0.69 + 0.14, 0, 4.48),
              at(center + k * 0.69 + 1.11, 0, 7.29),
              at(center + k * 0.69 + 0.97, 0, 7.29),
            ];
            g.ground(
              q.flatMap((v) => [v[0], v[2]]),
              [0, 1, 2, 0, 2, 3],
              15,
              0xf9c052,
              H,
              0.201,
            );
          }
        }
        continue;
      }

      if (label !== "City Hall") {
        const w = Math.min(13, l - 0.35),
          h = Math.min(top - 0.48, y + 3.39);
        box(center, h, 0.5, w, 0.6, 1.2, 15, trim);
        box(center, h - 0.295, 0.5, w + 0.08, 0.095, 1.26, 15, cream);
        if (label) sign(label, ...at(center, h, 1.115), A, w * 0.94, 0.48);
      } else sign("City Hall", ...at(center, y + 3.15, 0.55), A, 3.39, 0.47);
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
