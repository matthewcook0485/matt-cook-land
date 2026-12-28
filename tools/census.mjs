// Exercise the exact near LOD model dispatcher on every public footprint.
// No interior, lot or identifying information enters the output.
import { building } from "../src/architecture.ts";
import { roadLookup, elevation, validOverride } from "../src/geo.ts";
import {
  readFileSync as read,
  writeFileSync as write,
  existsSync,
} from "node:fs";
const load = (p) => JSON.parse(read("public/" + p + ".json"));
const road = roadLookup(load("roads/index")),
  overrides = load("overrides");
const dem = new Int16Array(
  new Uint8Array(read("public/canton/height.bin")).buffer,
);
const H = (x, z) => elevation(dem, x, z);
const g = { box() {}, face() {}, ground() {} };
const models = {},
  samples = {};
let total = 0,
  configured = 0;
for (const key of load("canton/coverage").cells) {
  let cell = load("canton/" + key);
  const nh = cell.b
      .map((b) => b[3])
      .filter((v) => v > 3 && v < 12)
      .sort((a, b) => a - b),
    neighbors = nh[nh.length >> 1] || 5;
  for (const b of cell.b) {
    total++;
    if (overrides[b[0]] && validOverride(overrides[b[0]])) {
      configured++;
      continue;
    }
    const prop = (id, x, y, z, yaw, scale, fit) => {
      if (!id.startsWith("home-")) return;
      if (!existsSync("public/art/" + id + ".glb")) throw Error(id);
      const r = road(x, z, true);
      const cos = Math.cos(yaw),
        sin = -Math.sin(yaw),
        f = (r.z - z) * cos - (r.x - x) * sin;
      const n = id.slice(5);
      models[n] = (models[n] || 0) + 1;
      const dist = Math.min(r.d, 15),
        cx = x + ((r.x - x) * dist) / r.d,
        cz = z + ((r.z - z) * dist) / r.d;
      const score =
        Math.abs(r.d - 16) +
        Math.abs(fit - 1) * 8 +
        (1 - f / r.d) * 60 +
        Math.abs(H(cx, cz) - y) * 4 +
        (Math.abs(x) > 2100 || Math.abs(z) > 2900 ? 15 : 0);
      if (!samples[n] || samples[n].score > score)
        samples[n] = {
          score,
          id: b[0],
          camera: [
            cx,
            cz,
            Math.atan2(x - cx, cz - z),
            b[3] > 6 ? 0.111 : 0.057,
          ],
          fit,
        };
    };
    building(b, { g, near: true, neighbors, prop, sign() {}, H, road });
  }
}
const result = {
  total,
  configured,
  assigned: Object.values(models).reduce((a, b) => a + b, 0),
  models,
  samples,
};
if (Object.keys(models).length !== 24) throw Error(JSON.stringify(models));
console.log(total, result.assigned, models);
if (process.argv[2]) write(process.argv[2], JSON.stringify(result, null, 2));
