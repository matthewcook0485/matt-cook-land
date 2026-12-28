export type Point = [number, number, number];
export type Road = [string, number, number[]];
// Joined v20 register attributes. See docs/DATA.md.
export type Facade = {
  wall: number;
  trim: number;
  roof: number;
  door: number;
  material: "siding" | "brick" | "stone";
  levels: 1 | 1.5 | 2;
  peak: "side" | "front" | "cross" | "hip" | "gambrel" | "flat";
  porch: "none" | "stoop" | "covered" | "full" | "enclosed" | "wrap";
  front: string[];
  frontAt?: number[];
  frontWidths?: number[];
  upper?: string[];
  upperAt?: number[];
  upperWidths?: number[];
  columns?: number;
  floor?: number;
  detail?: number;
  shutters?: number;
  lowerWall?: number;
  lowerHeight?: number;
  porchWidth?: number;
  porchDepth?: number;
  gableRange?: [number, number];
  crossRange?: [number, number];
  rails?: boolean;
  chimney?: boolean;
  glazed?: boolean;
  pediment?: boolean;
  dormers?: number;
  rise?: number;
  eaves?: number;
  carport?: "left" | "right";
  g?: number;
};
export type Attrs = {
  o: number;
  q?: number;
  f: number;
  t?: number;
  r?: number[];
  hp?: [number, number];
  x?: [number, number, number, number];
  k?: [number, number[][], number[][]];
  P?: number[][];
  cl?: number;
  e?: "p" | "l" | "d";
  c?: "h" | "m";
  F?: Facade;
  n?: string;
};
export type Structure = [
  string,
  number,
  number,
  number,
  string,
  number[],
  string,
  string,
  (Attrs | 0)?,
];
export type Cell = { b: Structure[]; t: number[]; w: number[][]; p: string };
export type Surface = [number, string, number, number[], number[]];
export type Override = {
  file: string;
  yaw: number;
  scale: number;
  up: number;
  collider: number[];
  rights: string;
};
export function validOverride(o: Override) {
  return (
    /^\/art\/[a-zA-Z0-9_-]+\.glb$/.test(o.file) &&
    o.rights === "cleared" &&
    [o.yaw, o.scale, o.up, ...o.collider].every(Number.isFinite) &&
    o.scale > 0 &&
    o.scale <= 10 &&
    o.collider.length >= 6 &&
    !(o.collider.length % 2)
  );
}
export const key = (x: number, z: number) =>
  Math.floor(x / 200) + "_" + Math.floor(z / 200);
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(x, b));
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(
      /\b(north|south|east|west|street|avenue|road|drive|lane|court|square|boulevard)\b/g,
      (v) =>
        ({
          north: "n",
          south: "s",
          west: "w",
          east: "e",
          street: "st",
          avenue: "ave",
          road: "rd",
          drive: "dr",
          lane: "ln",
          court: "ct",
          square: "sq",
          boulevard: "blvd",
        })[v] || v,
    )
    .trim();
export function elevation(h: Int16Array, x: number, z: number) {
  let u = clamp((x + 4500) / 10, 0, 1019.9999),
    v = clamp((z + 5100) / 10, 0, 809.9999),
    i = Math.floor(v) * 1021 + Math.floor(u);
  u %= 1;
  v %= 1;
  return (
    ((1 - v) * (h[i] * (1 - u) + h[i + 1] * u) +
      v * (h[i + 1021] * (1 - u) + h[i + 1022] * u)) *
    0.01
  );
}
export function inside(p: number[], x: number, z: number, r = 0) {
  let hit = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    let a = p[j],
      b = p[j + 1],
      dx = p[i] - a,
      dz = p[i + 1] - b;
    if (b > z != p[i + 1] > z && x < (dx * (z - b)) / dz + a) hit = !hit;
    if (r) {
      const k = clamp(
        ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1),
        0,
        1,
      );
      if ((a + k * dx - x) ** 2 + (b + k * dz - z) ** 2 < r * r) return true;
    }
  }
  return hit;
}
export function roadLookup(roads: Road[]): (
  x: number,
  z: number,
  named?: boolean,
) => {
  x: number;
  z: number;
  d: number;
  width: number;
  name: string;
  heading: number;
} {
  const namedOnly = roads.filter((r) => r[0]);
  const bins = new Map<string, Road[]>();
  for (let road of roads) {
    const p = road[2],
      seen = new Set<string>();
    for (let i = 0; i < p.length - 2; i += 2) {
      const n = Math.ceil(
        Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 90,
      );
      for (let k = 0; k <= n; k++)
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++) {
            const id = key(
              p[i] + ((p[i + 2] - p[i]) * k) / (n || 1) + a * 200,
              p[i + 1] + ((p[i + 3] - p[i + 1]) * k) / (n || 1) + b * 200,
            );
            if (!seen.has(id)) {
              seen.add(id);
              if (!bins.has(id)) bins.set(id, []);
              bins.get(id)!.push(road);
            }
          }
    }
  }
  return (x: number, z: number, named = false) => {
    let best = Infinity,
      tx = x,
      tz = z,
      width = 0,
      name = "",
      heading = 0;
    let local = bins.get(key(x, z)) || roads;
    if (named && !local.some((r) => r[0])) local = namedOnly;
    for (const [label, w, p] of local) {
      if (named && !label) continue;
      for (let i = 0; i < p.length - 2; i += 2) {
        let a = p[i],
          b = p[i + 1],
          dx = p[i + 2] - a,
          dz = p[i + 3] - b,
          t = clamp(
            ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1),
            0,
            1,
          );
        let d = (a + t * dx - x) ** 2 + (b + t * dz - z) ** 2;
        if (d < best) {
          tx = a + t * dx;
          tz = b + t * dz;
          best = d;
          width = w;
          name = label;
          heading = Math.atan2(dx, -dz);
        }
      }
    }
    return { x: tx, z: tz, d: Math.sqrt(best), width, name, heading };
  };
}
export function seed(id: string) {
  let s = 7;
  for (let c of id) s = (Math.imul(s, 31) + c.charCodeAt(0)) | 0;
  return () =>
    ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}

// Small, disposable per-cell broad phase. A collider spanning a cell boundary
// remains queryable on either side. Explicit bounds keep huge lakes compact.
export function colliderIndex(polygons: number[][], radius = 0.33) {
  const buckets = new Map<number, number[][]>(),
    large: number[][] = [];
  const bin = (v: number) => Math.floor(v / 12.5);
  for (const p of polygons) {
    let x0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      z1 = -Infinity;
    for (let j = 0; j < p.length; j += 2) {
      x0 = Math.min(x0, bin(p[j] - radius));
      x1 = Math.max(x1, bin(p[j] + radius));
      z0 = Math.min(z0, bin(p[j + 1] - radius));
      z1 = Math.max(z1, bin(p[j + 1] + radius));
    }
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 100) {
      large.push(p);
      continue;
    }
    for (let a = x0; a <= x1; a++)
      for (let b = z0; b <= z1; b++) {
        const key = a * 2048 + b;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key)!.push(p);
      }
  }
  return (x: number, z: number) => {
    let list = buckets.get(bin(x) * 2048 + bin(z));
    if (list) for (const p of list) if (inside(p, x, z, radius)) return true;
    for (const p of large) if (inside(p, x, z, radius)) return true;
    return false;
  };
}
