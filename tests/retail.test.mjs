import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read, existsSync } from "node:fs";
import { shop } from "../src/shops.ts";
import { register } from "../src/register.ts";
import { elevation, inside } from "../src/geo.ts";
const json = (name) => JSON.parse(read("public/canton/" + name + ".json"));
const rows = json("coverage").cells.flatMap((k) => json(k).b);
const byId = new Map(rows.map((row) => [row[0], row]));
const dem = new Int16Array(
  new Uint8Array(read("public/canton/height.bin")).buffer,
);
function render(row, near) {
  let marks = [],
    signs = [],
    boxes = 0,
    faces = 0,
    ground = 0;
  const g = {
    face(p) {
      faces += p.length - 2;
    },
    box() {
      boxes += 12;
    },
    ground(p, i) {
      ground += i.length / 3;
    },
  };
  const ok = shop(row, {
    g,
    H: (x, z) => elevation(dem, x, z),
    near,
    prop: (n) => marks.push(n),
    sign: (n) => signs.push(n),
  });
  return { ok, marks, signs, total: boxes + faces + ground };
}
test("Retail dispatch only touches listed footprints and keeps lightweight distant shells", () => {
  const keys = Object.keys(register);
  assert.equal(keys.length, 100);
  assert.equal(rows.filter((r) => render(r, false).ok).length, 100);
  const art = new Set();
  for (const id of keys) {
    const row = byId.get(id);
    assert.ok(row, id);
    const [title, kind, , direction, x, z] = register[id];
    if (x !== undefined) assert.deepEqual([x, z], row.slice(1, 3));
    assert.ok(title && kind && [0, 1, 2, 3].includes(direction));
    const far = render(row, false),
      near = render(row, true);
    assert.ok(far.ok && near.ok && far.total > 0 && near.total > far.total, id);
    assert.deepEqual([...far.signs, ...far.marks], []);
    assert.ok(near.marks.length + near.signs.length > 0, title);
    assert.ok(near.total < 10000, title);
    for (const a of near.marks)
      if (a.startsWith("shop-")) {
        assert.ok(existsSync("public/art/" + a + ".glb"));
        art.add(a);
      }
  }
  assert.equal(art.size, 9);
});
test("Named entrances retain their NAD identities and unobstructed camera origins", () => {
  for (let [addr, name, props, x, z] of [
    [
      "825 N MAIN ST",
      "Hy-Vee",
      ["hyvee", "hood", "flowers", "tent"],
      48,
      -1176,
    ],
    ["10 E SYCAMORE ST", "McDonald’s", ["arches", "mcd", "order"], 17, -1078],
    ["210 N 1ST AVE", "Burger King", ["bk"], 70, -222],
  ]) {
    const [id] = Object.entries(register).find(([id, r]) => r[0] === name);
    assert.ok(
      json("addresses").some((a) => a[0] === addr && a[4].includes(id)),
    );
    const v = render(byId.get(id), true);
    assert.ok(props.every((p) => v.marks.includes("shop-" + p)));
    assert.ok(!rows.some((b) => inside(b[5], x, z)));
  }
});
