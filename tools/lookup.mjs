// Cross-reference public addresses, stable building IDs and local coordinates.
//   node tools/lookup.mjs address "120 N Ave A"
//   node tools/lookup.mjs id B0c21dcb2            (prefix match)
//   node tools/lookup.mjs at -188 -129 [radius]   (X east, Z south, metres)
//   node tools/lookup.mjs name "library"
// Coordinates are Canton-AEQD-1: X east, Z south of Jones Park.
import { readFileSync, existsSync } from "node:fs";
import { normalize, roadLookup } from "../src/geo.ts";
const root = new URL("../public/", import.meta.url);
const load = (p) => JSON.parse(readFileSync(new URL(p + ".json", root)));
const [mode, ...rest] = process.argv.slice(2);
const coverage = load("canton/coverage");
const buildings = new Map();
for (const cell of coverage.cells)
  for (const b of load("canton/" + cell).b) buildings.set(b[0], b);
const addresses = load("canton/addresses");
const road = roadLookup(load("roads/index"));
const byBuilding = new Map();
for (const a of addresses)
  for (const id of a[4]) {
    if (!byBuilding.has(id)) byBuilding.set(id, []);
    byBuilding.get(id).push(a[0]);
  }
function area(p) {
  let a = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    a += p[i] * p[j + 1] - p[j] * p[i + 1];
  }
  return Math.abs(a) / 2;
}
function describe(b, extra = {}) {
  const r = road(b[1], b[2], true);
  return {
    id: b[0],
    x: b[1],
    z: b[2],
    height: b[3],
    kind: b[4],
    label: b[6] || b[8]?.n || undefined, evidence: b[8] || undefined,
    area: Math.round(area(b[5])),
    street: r.name + " (" + Math.round(r.d) + " m)",
    addresses: (byBuilding.get(b[0]) || []).slice(0, 12),
    ...extra,
  };
}
let out = [];
if (mode === "address") {
  const q = normalize(rest.join(" "));
  out = addresses
    .filter((a) => normalize(a[0]).startsWith(q))
    .slice(0, 25)
    .map((a) => ({
      address: a[0],
      x: a[1],
      z: a[2],
      uuid: a[3],
      buildings: a[4].map((id) => describe(buildings.get(id))),
    }));
} else if (mode === "id") {
  out = [...buildings.values()]
    .filter((b) => b[0].startsWith(rest[0]))
    .slice(0, 10)
    .map((b) => describe(b, { ring: b[5], source: b[7] }));
} else if (mode === "at") {
  const [x, z, r = 40] = rest.map(Number);
  out = [...buildings.values()]
    .map((b) => [Math.hypot(b[1] - x, b[2] - z), b])
    .filter(([d]) => d < r)
    .sort((a, b) => a[0] - b[0])
    .slice(0, 15)
    .map(([d, b]) => describe(b, { distance: Math.round(d * 10) / 10 }));
} else if (mode === "name") {
  const q = rest.join(" ").toLowerCase();
  out = [...buildings.values()]
    .filter((b) => (b[6] || b[8]?.n || "").toLowerCase().includes(q))
    .map((b) => describe(b));
} else {
  console.error("Usage: lookup.mjs address|id|at|name ...");
  process.exit(1);
}
console.log(JSON.stringify(out, null, 1));
