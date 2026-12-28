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
  let trees = 0,
    registered = 0,
    surveyed = 0;
  for (let [id, c] of cells) {
    assert.deepEqual(Object.keys(c).sort(), ["b", "p", "t", "w"]);
    assert.ok([0, 1600].includes(c.p.length));
    assert.ok(/^[0-3]*$/.test(c.p));
    assert.equal(c.t.length % 3, 0);
    trees += c.t.length / 3;
    for (let b of c.b) {
      const [uid, x, z, h, kind, p, label, source, attrs] = b;
      assert.equal(b.length, 9);
      // Joined v20 register: 0 when no earlier outline overlaps this footprint.
      if (attrs) {
        registered++;
        assert.ok(Number.isInteger(attrs.o) && attrs.f >= 0 && attrs.f < 360);
        if (attrs.r) {
          const [mode, eaves, rise, ridge, at] = attrs.r;
          assert.ok(mode >= 1 && mode <= 4 && eaves > 0 && rise >= 0);
          if (mode >= 3)
            assert.ok(ridge >= 0 && ridge < 180 && at >= 0.2 && at <= 0.8);
        }
        if (attrs.F) {
          surveyed++;
          assert.ok(["siding", "brick", "stone"].includes(attrs.F.material));
          assert.ok([1, 1.5, 2].includes(attrs.F.levels));
          for (const c of ["wall", "trim", "roof", "door"])
            assert.ok(Number.isInteger(attrs.F[c]) && attrs.F[c] <= 0xffffff);
          assert.ok(attrs.e === "p" || attrs.e === "l");
        }
        for (const part of attrs.P || [])
          assert.ok(part.length >= 6 && part.every(Number.isFinite));
      } else assert.equal(attrs, 0);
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
  assert.equal(registered, audit.stats.register.matched);
  assert.equal(surveyed, audit.stats.register["facade descriptors"]);
  assert.ok(registered > 7600 && surveyed > 1500);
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
test("Evidence registry references real footprints and carries no listing links", () => {
  const { buildings: rows } = data("canton/registry");
  let photo = 0;
  for (const [id, r] of Object.entries(rows)) {
    assert.ok(buildings.has(id));
    if (r.evidence) {
      assert.ok(["photo", "location", "drawing"].includes(r.evidence));
      assert.ok(r.iou >= 0.5 && r.iou <= 1);
      photo += r.evidence === "photo";
    }
    // Publisher host only: no deep links, listing pages or photo URLs.
    assert.match(r.source || "host.example", /^[a-z0-9.-]+\.[a-z]+$/);
    assert.ok(
      !/realtor|redfin|trulia|zillow|realty\.com|compass\.com/.test(
        r.source || "",
      ),
    );
  }
  assert.equal(photo, audit.stats.register["evidence photo"]);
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

import { colliderIndex } from "../src/geo.ts";
test("collision bins match polygon checks over seams, corners and a lake", () => {
  const rings = [
    [-202, 2, -200, 2, -200, 5, -202, 5],
    [-0.1, -15, 0.1, -15, 0.1, 1, -0.1, 1],
    [50, 50, 400, 55, 300, 600, 40, 590],
  ];
  const blocked = colliderIndex(rings);
  for (let x of [
    -202.34, -202.32, -200, -199.69, -0.422, 0.419, 0.45, 51, 350, 400,
  ])
    for (let z of [-12.5, -3, 0, 1, 2, 3, 4, 5, 49.99, 61, 450])
      assert.equal(
        blocked(x, z),
        rings.some((p) => inside(p, x, z, 0.33)),
      );
});

import { businesses, observed, homeStyle } from "../src/places.ts";
import { createHash } from "node:crypto";
test("unique Blender geometry, assigned near LOD variants and stable public IDs", () => {
  const files = readdirSync("public/art").filter(
    (f) => f.startsWith("home-") && f.endsWith(".glb"),
  );
  assert.equal(files.length, 24);
  const geometry = new Set();
  for (let file of files) {
    const bytes = read("public/art/" + file);
    assert.equal(bytes.toString("ascii", 0, 4), "glTF");
    assert.equal(bytes.readUInt32LE(4), 2);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const start = 20 + bytes.readUInt32LE(12);
    const doc = JSON.parse(bytes.toString("utf8", 20, start));
    const pos = doc.meshes[0].primitives[0].attributes.POSITION;
    const view = doc.bufferViews[doc.accessors[pos].bufferView];
    const begin = start + 8 + (view.byteOffset || 0);
    geometry.add(
      createHash("sha256")
        .update(bytes.subarray(begin, begin + view.byteLength))
        .digest("hex"),
    );
  }
  assert.equal(geometry.size, 24);
  for (const id of Object.keys({ ...businesses, ...observed }))
    assert.ok(buildings.has(id));
  for (const [id, type] of Object.entries(observed)) {
    assert.equal(homeStyle(id, 0, 0, 8, 115, 8, 6), type);
    assert.ok(files.includes("home-" + type + ".glb"));
  }
});
