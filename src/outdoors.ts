import type { Batch } from "./batch.ts";
import type { Sign, Prop } from "./architecture.ts";
import type { Point, Surface } from "./geo.ts";

// Canopies, paths and furniture are interpretations within the named sites.
// Each feature has one owning cell, even when it crosses an edge.
export function commons(
  id: string,
  g: Batch,
  H: (x: number, z: number) => number,
  prop: Prop,
  sign: Sign,
) {
  const here = (x: number, z: number) =>
    Math.floor(x / 200) + "_" + Math.floor(z / 200) === id;
  const stone = 0xd5c7af,
    wood = 0x75553e,
    iron = 0x344648;
  for (const [x, z, name, a] of [
    [-842, 610, "Wallace Park", -1.57],
    [-833, -1821, "Big Creek Park", -1.52],
    [487, -1141, "Athletic Park", -1.57],
    [-1548, -2665, "Lakeland Park", 0],
    [4743, -1719, "Canton Lake", 3.05],
    [-3552, -1252, "Ingersoll Airport", 0],
    [53, -1421, "Canton High School", Math.PI],
    [1983, -791, "Eastview Elementary", -1.57],
    [106, -4371, "Farm King", 1.57],
    [74, -4009, "Walmart", 1.57],
  ] as [number, number, string, number][]) {
    if (!here(x, z)) continue;
    const y = H(x, z),
      u = Math.cos(a),
      v = Math.sin(a);
    const park = name.includes("Park") || name.includes("Lake");
    for (const s of [-1, 1]) {
      g.box(
        x + u * s * 2.14,
        y + 0.84,
        z + v * s * 2.14,
        0.54,
        1.88,
        0.63,
        a,
        park ? 11 : 1,
        wood,
      );
      g.box(
        x + u * s * 2.14,
        y + 1.78,
        z + v * s * 2.14,
        0.65,
        0.13,
        0.74,
        a,
        8,
        stone,
      );
    }
    g.box(x, y + 1.12, z, 4.18, 1.14, 0.29, a, 11, wood);
    sign(name, x - v * 0.169, y + 1.13, z + u * 0.169, a, 3.89, 0.59);
    if (park) {
      prop("bench", x + 4 * u, H(x + 4 * u, z + 4 * v) + 0.05, z + 4 * v, -a);
      prop("lamp", x - 3.4 * u, H(x - 3.4 * u, z - 3.4 * v), z - 3.4 * v);
      for (let j = 0; j < 26; j++) {
        const t = (j / 25 - 0.5) * 4.8,
          f = 0.55 + 0.21 * Math.cos(j * 5.7);
        g.box(
          x + u * t - v * f,
          y + 0.25,
          z + v * t + u * f,
          0.18,
          0.43,
          0.17,
          a,
          14,
          0xc9dfa7,
        );
        g.box(
          x + u * t - v * f,
          y + 0.45,
          z + v * t + u * f,
          0.145,
          0.14,
          0.14,
          a,
          15,
          j % 3 ? 0xffce79 : 0xc55337,
        );
      }
    }
  }
  for (const [x, z, w, d, roof] of [
    [-862, 599, 11, 7, 0x466958],
    [-852, -1826, 13, 8, 0x5a7358],
    [4724, -1708, 9, 5, 0x315e83],
    [462, -1148, 12, 3, 0x2e4e59],
  ]) {
    if (!here(x, z)) continue;
    const y = H(x, z);
    g.box(x, y - 0.13, z, w + 2, 0.56, d + 2, 0, 3, stone);
    for (const s of [-1, 1]) {
      for (const k of [-1, 0, 1]) {
        g.box(
          x + (k * w) / 2,
          y + 1.49,
          z + (s * d) / 2,
          0.22,
          3.08,
          0.22,
          0,
          11,
          wood,
        );
        g.box(
          x + (k * w) / 2,
          y + 0.46,
          z + (s * d) / 2,
          0.52,
          1.04,
          0.52,
          0,
          1,
          stone,
        );
      }
      const e = z + s * (d * 0.5 + 0.93);
      g.face(
        [
          [x - w * 0.58, y + 3.14, e],
          [x + w * 0.58, y + 3.14, e],
          [x + w * 0.58, y + 4.9, z],
          [x - w * 0.58, y + 4.9, z],
        ],
        15,
        roof,
        s < 0,
      );
      g.box(x, y + 3.05, e, w * 1.16, 0.19, 0.17, 0, 15, iron);
      for (let j = -1; j < 2; j++)
        g.box(x + j * 3, y + 0.45, z + s * 0.69, 2.36, 0.13, 0.36, 0, 11, wood);
    }
    for (let j = -1; j < 2; j++) {
      g.box(x + j * 3, y + 0.85, z, 2.36, 0.13, 0.93, 0, 11, stone);
      for (const k of [-1, 1])
        g.box(x + j * 3 + k * 0.78, y + 0.41, z, 0.12, 0.81, 1.63, 0, 9, iron);
    }
  }
  if (here(457, -1168)) {
    // Ballfield fence, base paths and high floodlight standards
    const x = 457,
      z = -1168;
    for (const s of [-1, 1]) {
      const px = x + 24 * s;
      g.box(px, H(px, z) + 6.4, z, 0.26, 13, 0.26, 0, 9, stone);
      for (let k = -2; k <= 2; k++)
        for (let j = 0; j < 2; j++)
          g.box(
            px + k * 0.54,
            H(px, z) + 13 + j * 0.52,
            z,
            0.52,
            0.47,
            0.48,
            0,
            15,
            0xf9edd3,
          );
    }
    for (let i = 0; i < 27; i++) {
      const point = (k: number, r: number) => [
        x + Math.sin((k - 13) * 0.059) * r,
        z + Math.cos((k - 13) * 0.059) * r,
      ];
      const [a, b] = point(i, 37);
      g.box(a, H(a, b) + 0.83, b, 0.074, 1.76, 0.074, 0, 9, iron);
      g.box(
        a + Math.cos((i - 13) * 0.059) * 1.09,
        H(a, b) + 1.67,
        b - Math.sin((i - 13) * 0.059) * 1.09,
        2.24,
        0.093,
        0.09,
        -(i - 13) * 0.059,
        15,
        0xecc345,
      );
      g.ground(
        [
          ...point(i, 8),
          ...point(i + 1, 8),
          ...point(i + 1, 25),
          ...point(i, 25),
        ],
        [0, 1, 2, 0, 2, 3],
        3,
        0xcf975b,
        H,
        0.054,
      );
    }
  }
  // Banded apron safety markings on the airport hardstand.
  if (here(-3549, -1244)) {
    for (let k = 0; k < 5; k++) {
      const x = -3594 + k * 13;
      for (const [w, d, off] of [
        [0.12, 10, 0],
        [7, 0.12, 4.9],
      ]) {
        const z = -1266 + off;
        g.ground(
          [
            x - w / 2,
            z - d / 2,
            x + w / 2,
            z - d / 2,
            x + w / 2,
            z + d / 2,
            x - w / 2,
            z + d / 2,
          ],
          [0, 1, 2, 0, 2, 3],
          15,
          0xffbe42,
          H,
          0.131,
        );
      }
    }
    const x = -3549,
      z = -1244,
      y = H(x, z);
    g.box(x, y + 3.2, z, 0.12, 6.53, 0.12, 0, 9, stone);
    const at = (i: number, j: number): Point => [
      x + i * 0.58,
      y + 6.42 - i * 0.13 + (0.46 - i * 0.048) * Math.cos(j * 0.7854),
      z + (0.46 - i * 0.048) * Math.sin(j * 0.7854),
    ];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 8; j++)
        g.face(
          [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)],
          15,
          i % 2 ? 0xfaf4de : 0xf55224,
        );
    for (let i = 0; i < 18; i++)
      g.box(
        -3594 + 4 * i,
        H(-3594 + 4 * i, -1278) + 0.39,
        -1278,
        0.12,
        0.84,
        0.12,
        0,
        15,
        0x385fa3,
      );
  }
}

export function edges(
  g: Batch,
  [m, color, up, p, idx]: Surface,
  H: (x: number, z: number) => number,
) {
  if (color !== "#faf7ef" && color !== "#a59e95") return;
  const edges = new Map<number, [number, number]>();
  for (let k = 0; k < idx.length; k += 3)
    for (let j = 0; j < 3; j++) {
      const a = idx[k + j],
        b = idx[k + ((j + 1) % 3)],
        key = Math.min(a, b) * p.length + Math.max(a, b);
      if (!edges.delete(key)) edges.set(key, [a * 2, b * 2]);
    }
  for (const [a, b] of edges.values()) {
    const x = p[a],
      z = p[a + 1],
      u = p[b],
      v = p[b + 1],
      y = H(x, z) + up,
      h = H(u, v) + up;
    if (Math.abs(x - u) + Math.abs(z - v) < 0.23) continue;
    g.face(
      [
        [x, y - 0.142, z],
        [u, h - 0.142, v],
        [u, h, v],
        [x, y, z],
      ],
      m,
      0xb7b1a3,
      false,
      0.45,
    );
  }
}
