import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { clusters } from "../src/clusters.ts";
import { building } from "../src/architecture.ts";
import { roadLookup, elevation } from "../src/geo.ts";
const json = (n) => JSON.parse(read("public/" + n + ".json"));
const coverage = json("canton/coverage"),
  buildings = coverage.cells.flatMap((k) => json("canton/" + k).b),
  attrs = buildings.flatMap((b) => (b[8] ? [b[8]] : []));
const road = roadLookup(json("roads/index")),
  dem = new Int16Array(new Uint8Array(read("public/canton/height.bin")).buffer),
  H = (x, z) => elevation(dem, x, z);
test("Full registry has only structured exterior evidence", () => {
  assert.equal(attrs.length, 7632);
  assert.equal(attrs.filter((a) => a.r?.[0] >= 3).length, 3789);
  assert.equal(attrs.filter((a) => a.t !== undefined).length, 7415);
  assert.equal(attrs.filter((a) => a.F).length, 1589);
  assert.equal(attrs.filter((a) => a.k).length, 42);
  for (const a of attrs) {
    assert.doesNotMatch(
      JSON.stringify(a),
      /https?:|note|realtor|address|photoUrl|listing|owner/i,
    );
    if (a.F)
      for (const [k, v] of Object.entries(a.F)) {
        assert.ok(
          "wall trim roof door material levels peak porch front frontAt frontWidths upper upperAt upperWidths columns floor lowerHeight porchWidth porchDepth gableRange crossRange rails chimney glazed pediment dormers rise eaves carport detail shutters lowerWall g"
            .split(" ")
            .includes(k),
        );
        assert.ok(
          (Array.isArray(v) ? v : [v]).every((e) =>
            ["boolean", "number", "string"].includes(typeof e),
          ),
        );
      }
  }
  for (const a of Object.values(json("canton/registry").buildings))
    assert.ok(!a.note);
  for (const [name, x, z] of json("directory"))
    assert.ok(
      buildings.some(
        (row) => row[8]?.n === name && row[1] === x && row[2] === z,
      ),
    );
});
test("Geometry clusters preserve every triangle including seam crossings", () => {
  const p = [-30, 1, -3, 27, 6, 18, 10, 2, 4, 75, -4, 39],
    ix = [0, 1, 2, 3, 2, 1, 2, 0, 3];
  const groups = clusters(p, ix, 25);
  assert.deepEqual(
    groups.flatMap((g) => [...g.indices]),
    ix,
  );
  for (const g of groups)
    for (const i of g.indices)
      for (const [j, k] of ["x", "y", "z"].entries())
        assert.ok(g[k + "0"] <= p[i * 3 + j] && g[k + "1"] >= p[i * 3 + j]);
});
test("All 8043 candidates emit finite geometry at both LODs and each kit is used", () => {
  const homes = new Set();
  function check(...values) {
    for (const v of values)
      if (v !== undefined && !Number.isFinite(v))
        throw Error("Nonfinite coordinate " + v);
  }
  let faces = 0;
  const g = {
    face(p, m, c) {
      for (let i = 0; i < p.length; i++) check(...p[i]);
      check(m, c);
      faces++;
    },
    box(...args) {
      check(...args);
    },
    ground(p) {
      check(...p);
    },
  };
  for (const b of buildings)
    for (const near of [false, true]) {
      const start = faces;
      building(b, {
        near,
        g,
        road,
        H,
        neighbors: 5.4,
        prop(n, ...v) {
          check(...v);
          if (n.startsWith("home-")) homes.add(n);
        },
        sign(name, ...v) {
          check(...v);
        },
      });
      assert.ok(faces > start, b[0]);
    }
  assert.equal(homes.size, 40);
});
test("Ridge offset, orientation and facade openings actually change the mesh", () => {
  const render = (bearing, offset, slots) => {
    const lines = [],
      g = {
        face(p, m) {
          lines.push([p, m]);
        },
        box() {},
        ground() {},
      };
    building(
      [
        "B-demo",
        1000,
        1000,
        6,
        "house",
        [995, 995, 995, 1005, 1005, 1005, 1005, 995],
        "",
        "footprints",
        {
          o: 1,
          e: "p",
          f: 180,
          r: [3, 3.2, 2.5, bearing, offset],
          F: {
            material: "siding",
            peak: "side",
            wall: 0xefffff,
            trim: 0xffccaa,
            door: 0x994432,
            roof: 0x667779,
            levels: 1,
            porch: "none",
            front: slots,
          },
        },
      ],
      { g, H: () => 0, road, near: false, neighbors: 5, prop() {}, sign() {} },
    );
    return lines;
  };
  const a = render(0, 0.3, ["w", "d", "w"]);
  const points = a.filter((e) => e[1] === 2).flatMap((e) => e[0]);
  assert.ok(
    points.some(
      ([x, y]) => Math.abs(x - 998) < 0.001 && Math.abs(y - 5.83) < 0.001,
    ),
  );
  assert.notDeepEqual(a, render(90, 0.3, ["w", "d", "w"]));
  assert.notDeepEqual(a, render(0, 0.5, ["w", "d", "w"]));
  assert.notDeepEqual(a, render(0, 0.3, ["d", "w"]));
});
test("Recovered cameras span all districts and walk returns to the starting waypoint", () => {
  const views = JSON.parse(read("tools/qa/views.json")),
    route = JSON.parse(read("tools/qa/routes.json"))["west-elm"].points;
  assert.equal(views.length, 42);
  assert.equal(new Set(views.map((v) => v.name)).size, 42);
  assert.equal(route.length, 17);
  assert.deepEqual(route[0], route.at(-1));
});

import { packShells } from "../src/clusters.ts";
test("Changing detail keeps civic geometry before and after the shell spans", () => {
  for (const array of [Uint16Array, Uint32Array]) {
    const input = new array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
      dest = input.slice(),
      a = { start: 3, end: 6, on: true },
      b = { start: 6, end: 9, on: false };
    function active() {
      return Array.from(dest.slice(0, packShells(input, dest, [a, b])));
    }
    assert.deepEqual(active(), [1, 2, 3, 4, 5, 6, 10, 11, 12]);
    a.on = false;
    assert.deepEqual(active(), [1, 2, 3, 10, 11, 12]);
    b.on = true;
    assert.deepEqual(active(), [1, 2, 3, 7, 8, 9, 10, 11, 12]);
    a.on = true;
    assert.deepEqual(active(), Array.from(input));
  }
});
