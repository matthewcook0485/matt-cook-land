// Capture the very same near LOD used by the game for editing in Blender.
// Run tools/census.mjs first. No user names, address labels or parcel data.
import { building } from "../src/architecture.ts";
import { roadLookup, elevation } from "../src/geo.ts";
import { readFileSync as read, writeFileSync as write } from "node:fs";
const load = (p) => JSON.parse(read("public/" + p + ".json"));
const road = roadLookup(load("roads/index"));
const dem = new Int16Array(
  new Uint8Array(read("public/canton/height.bin")).buffer,
);
const H = (x, z) => elevation(dem, x, z);
const { samples } = JSON.parse(read(process.argv[2]));
const out = {};
for (const [name, v] of Object.entries(samples)) {
  const key = Math.floor(v.camera[0] / 200),
    row = Math.floor(v.camera[1] / 200);
  for (let i = key - 1; i <= key + 1; i++)
    for (let j = row - 1; j <= row + 1; j++) {
      let c;
      try {
        c = load("canton/" + i + "_" + j);
      } catch {
        continue;
      }
      let b = c.b.find((q) => q[0] === v.id);
      if (!b) continue;
      const nh = c.b
          .map((b) => b[3])
          .filter((v) => v > 3 && v < 12)
          .sort((a, b) => a - b),
        neighbors = nh[nh.length >> 1] || 5;
      const model = (out[name] = { id: v.id, faces: [], boxes: [] });
      const g = {
        box(...args) {
          model.boxes.push(args);
        },
        face(...args) {
          model.faces.push(args);
        },
        ground() {},
      };
      building(b, {
        g,
        H,
        road,
        near: true,
        neighbors,
        prop(...args) {
          model.prop = args;
        },
        sign() {},
      });
      if (model.prop[0] !== "home-" + name)
        throw Error("model changed " + name);
    }
}
if (Object.keys(out).length !== 24) throw Error("missing samples");
write(process.argv[3], JSON.stringify(out));
