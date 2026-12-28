import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read, readdirSync, existsSync } from "node:fs";
import {
  elevation,
  roadLookup,
  key,
  normalize,
  inside,
  seed,
  validOverride,
} from "../src/geo.ts";
const data = (file) => JSON.parse(read("public/" + file + ".json"));
const audit = data("canton/coverage");
const streets = data("roads/index"),
  road = roadLookup(streets);
const cells = audit.cells.map((id) => [id, data("canton/" + id)]);
const buildings = new Set();
test("Canton-AEQD-1 registration, cardinal orientation and slope continuity", () => {
  const h = new Int16Array(
    new Uint8Array(read("public/canton/height.bin")).buffer,
  );
  assert.equal(h.length, 1021 * 811);
  assert.equal(elevation(h, 0, 0), 0);
  assert.deepEqual(audit.origin, [-90.034846, 40.556415, 201.37]);
  assert.equal(key(-0.1, 0.1), "-1_0");
  for (let x = -4400; x < 5500; x += 200)
    assert.ok(
      Math.abs(elevation(h, x - 0.001, -505) - elevation(h, x + 0.001, -505)) <
        0.02,
    );
  assert.ok(
    data("canton/places").find(([name]) => name === "North Main Street")[2] < 0,
  );
});
test("Inspect every structure, source, footprint, spatial key and public field", () => {
  let trees = 0;
  for (let [id, c] of cells) {
    assert.deepEqual(Object.keys(c).sort(), ["b", "p", "t", "w"]);
    assert.ok([0, 1600].includes(c.p.length));
    assert.ok(/^[0-3]*$/.test(c.p));
    assert.equal(c.t.length % 3, 0);
    trees += c.t.length / 3;
    for (let b of c.b) {
      const [uid, x, z, h, kind, p, label, source] = b;
      assert.equal(b.length, 8);
      assert.ok(
        [
          "Microsoft ML Buildings",
          "OpenStreetMap",
          "ms-footprints-canton",
          "footprints",
        ].includes(source),
      );
      assert.equal(key(x, z), id);
      assert.ok(!buildings.has(uid));
      buildings.add(uid);
      assert.ok(
        uid.startsWith("B") &&
          Number.isFinite(h) &&
          p.length >= 6 &&
          p.length % 2 === 0 &&
          p.every(Number.isFinite),
      );
      assert.ok(!label || data("canton/places").some((v) => v[0] === label));
    }
  }
  assert.equal(buildings.size, 8043);
  assert.equal(trees, audit.stats.canopyPeaks);
  assert.equal(audit.stats.municipalStructures, 6848);
  assert.equal(audit.stats.lidarHeights, 6396);
});
test("NAD-only crosswalk and replaceable stable IDs", () => {
  const ids = new Set(),
    addresses = data("canton/addresses");
  for (let row of addresses) {
    let [name, x, z, uuid, hits] = row;
    assert.equal(row.length, 5);
    assert.match(uuid, /^A[\da-f-]{36}$/);
    assert.ok(Number.isFinite(x) && Number.isFinite(z) && !ids.has(uuid));
    ids.add(uuid);
    for (let b of hits) assert.ok(buildings.has(b));
  }
  assert.equal(ids.size, 7451);
  assert.equal(audit.stats.municipalAddresses, 6811);
  const cityHall = addresses.find(
    (a) => normalize(a[0]) === normalize("2 North Main Street"),
  );
  assert.deepEqual(cityHall[4], ["Bbd06c419-a561-4b8d-86a6-a5397293bda6"]);
});
test("Pavement vertices, indices, road lookup and continuity across town", () => {
  let triangles = 0;
  for (let id of data("roads/cells")) {
    for (let [m, color, y, p, i] of data("roads/" + id)) {
      assert.match(color, /^#[a-f0-9]{6}$/i);
      assert.ok(m >= 0 && m <= 15 && Number.isFinite(y));
      assert.ok(p.every(Number.isFinite));
      assert.equal(i.length % 3, 0);
      assert.ok(
        i.every((k) => Number.isInteger(k) && k >= 0 && k < p.length / 2),
      );
      triangles += i.length / 3;
    }
  }
  assert.equal(triangles, 581070);
  assert.equal(road(-23, 5, true).name, "N Main St");
  assert.equal(road(1200, -1144, true).name, "E Sycamore St");
  assert.equal(audit.stats.roadMetres, 155667);
  let n = 0;
  for (let [name, w, axis] of streets.filter((x) => x[0] === "N Main St")) {
    for (let i = 0; i < axis.length - 2; i += 2) {
      for (let j = 0; j < 10; j++) {
        const x = axis[i] + ((axis[i + 2] - axis[i]) * j) / 10,
          z = axis[i + 1] + ((axis[i + 3] - axis[i + 1]) * j) / 10;
        assert.ok(road(x, z, true).d < 0.001);
        n++;
      }
    }
  }
  assert.ok(n > 100);
});
test("Collision, deterministic details and safe override checks", () => {
  const p = [0, 0, 5, 0, 5, 4, 0, 4];
  assert.ok(inside(p, 2, 2) && !inside(p, 6, 2) && inside(p, 5.2, 2, 0.3));
  const o = {
    file: "/art/porch.glb",
    yaw: 0,
    scale: 1,
    up: 0,
    rights: "cleared",
    collider: p,
  };
  assert.ok(validOverride(o));
  for (let bad of [
    { scale: 0 },
    { file: "/art/../x.glb" },
    { up: Infinity },
    { rights: "pending" },
    { collider: [1, 2] },
  ])
    assert.ok(!validOverride({ ...o, ...bad }));
  assert.equal(seed("A")(), seed("A")());
  for (let [id, m] of Object.entries(data("overrides"))) {
    assert.ok(
      buildings.has(id) && validOverride(m) && existsSync("public" + m.file),
    );
  }
});
test("Every GLB is embedded glTF 2.0 with one geometry primitive and no linked files", () => {
  for (let f of readdirSync("public/art").filter((f) => f.endsWith(".glb"))) {
    const b = read("public/art/" + f);
    assert.equal(b.readUInt32LE(4), 2);
    assert.equal(b.readUInt32LE(8), b.length);
    const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
    assert.equal(json.meshes.length, 1);
    assert.equal(json.meshes[0].primitives.length, 1);
    assert.ok(json.buffers.every((s) => !s.uri));
    assert.ok(!json.images);
  }
});
