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
  assert.equal(keys.length, 151);
  assert.equal(rows.filter((r) => render(r, false).ok).length, 151);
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

import { stalls, vehicleHull, islands } from "../src/forecourt.ts";
import { bays, services } from "../src/register.ts";
test("Secondary shops have visible fascia, valid parents and independent search points", () => {
  const tenants = Object.values(bays).flat();
  assert.equal(tenants.length, 15);
  for (const [id, suites] of Object.entries(bays)) {
    const row = byId.get(id),
      close = render(row, true);
    for (const [name, x, z] of suites) {
      assert.ok(close.signs.includes(name), name);
      assert.ok(Math.hypot(row[1] - x, row[2] - z) < 65);
    }
  }
  assert.equal(services.length, 4);
  for (const id of Object.keys(islands))
    assert.equal(register[id][1], "forecourt");
});
test("Parking uses individual colliders and leaves stores and arrival cameras clear", () => {
  const all = Object.keys(register).flatMap(stalls),
    cameras = JSON.parse(read("tools/qa/shops.json"));
  assert.equal(all.length, 35);
  for (const [i, spot] of all.entries()) {
    const [x, z] = spot,
      p = vehicleHull(spot);
    assert.ok(inside(p, x, z));
    assert.ok(!rows.some((b) => inside(b[5], x, z)), JSON.stringify(spot));
    assert.ok(
      !cameras.some(([u, v]) => inside(p, u, v, 0.42)),
      JSON.stringify(spot),
    );
    for (const other of all.slice(i + 1))
      assert.ok(!inside(p, other[0], other[1]));
  }
});
test("Retail kit exports are self-contained, instanced and near-only", () => {
  const seen = new Set();
  for (const id of Object.keys(register)) {
    const r = render(byId.get(id), true);
    for (const n of r.marks.filter((n) => n.startsWith("lot-"))) {
      const f = read("public/art/" + n + ".glb");
      assert.ok(f.length < 100000);
      const doc = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)));
      assert.equal(doc.meshes.length, 1);
      assert.equal(doc.meshes[0].primitives.length, 1);
      assert.ok(!doc.images && !doc.buffers[0].uri);
      seen.add(n);
    }
  }
  assert.equal(seen.size, 9);
});

test("East Elm and the square use corroborated present-day addresses", () => {
  for (const [addr, title] of [
    ["52 E ELM ST", "Cup of Canton"],
    ["48 N MAIN ST", "CANTON AREA CHAMBER"],
    ["1 E SIDE SQ", "MTZ Fitness"],
  ]) {
    const row = json("addresses").find((a) => a[0] === addr);
    assert.ok(
      row[4].some((id) => register[id]?.[0] === title),
      addr,
    );
  }
  assert.ok(
    !JSON.stringify([register, bays]).match(
      /China Inn|Prairieland Printing|One East Boutique/,
    ),
  );
});
import { createHash } from "node:crypto";
const additions = [
  "B4d41830f-c603-4f44-8078-dc775079140b",
  "B7cdf20ca-bd09-4bff-877f-a22957c76689",
  "B07ed4f7a-75a7-4d17-812b-458bda3d0f79",
  "B5053720f-871e-4db1-b558-a5f9ae72894d",
  "B45e528ec-4ea3-46bf-8e88-01cc24b3a0f1",
  "B80dbafd5-71d5-4570-91c2-b89ff0af1c5d",
  "Bca9fc002-2d70-4111-876e-c8b9894b717b",
  "Bb6c32a86-aabd-426f-a4c4-99244a16444f",
  "B67b29024-31e8-4b5e-9a5d-743f05c7f066",
  "Bfc1d93a4-ddcf-4c5c-acc5-02384c74d5b7",
  "Bd6f6ad15-09c1-4bb1-b864-9ed1a3e6d564",
  "Bc6a00695-91e2-465e-a3b8-9ee61e25b6f3",
  "Bbb65a670-7347-4698-a3c3-440cf059e3a0",
  "B6c2d0cb7-0f32-45a3-87e4-b17fdf162746",
  "B108a5459-319b-4c64-8499-d5ea3d7cffc9",
  "B34a20e6a-36f0-4a4f-b863-e14e306f2899",
  "B58345cde-6e44-4026-80e6-8594a73fe41d",
  "B996cd7c5-992c-40e9-9107-aed8b03ffec6",
  "B0150665d-d3eb-4021-95c6-9695fa5b2beb",
  "Bf3664116-3cee-45f6-8797-40f336eca8b8",
  "B01c1346a-ba43-40d8-985f-1648504bbe0a",
];

test("The v32 address set survives and the new frontage kit stays local", () => {
  const names = new Set();
  const ids = Object.keys(register).sort();
  const old = ids.filter((id) => !additions.includes(id));
  assert.equal(old.length, 130);
  assert.equal(
    createHash("sha256").update(old.join("|")).digest("hex"),
    "ac3f784236b91751e6284d9971a200057d95de700a17f011ec727a61bd412075",
  );
  for (const id of ids) {
    const row = byId.get(id);
    const { marks } = render(row, true);
    for (let n of marks.filter((a) => a.startsWith("front-"))) {
      const b = read("public/art/" + n + ".glb");
      const asset = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
      assert.ok(
        b.length < 42000 &&
          asset.meshes.length === 1 &&
          !asset.images &&
          !asset.buffers[0].uri,
      );
      names.add(n);
    }
  }
  assert.equal(names.size, 5);
});
test("Location-specific signs have physical addresses, independent of business pins", () => {
  for (const [street, title] of [
    ["42 N MAIN ST", "Progressive Vision Center"],
    ["66 N MAIN ST", "B Designed Salon"],
    ["114 N MAIN ST", "Peace of Mind Massage"],
    ["124 N MAIN ST", "Don and Nancy’s Cafe"],
    ["132 N MAIN ST", "B. Wright Back Chiropractic"],
    ["301 N MAIN ST", "Town & Country Insurance"],
    ["885 N MAIN ST", "Keefer Financial"],
    ["1050 N MAIN ST", "Simplified Health"],
    ["401 W LOCUST ST", "This That & Mower"],
    ["121 W ELM ST", "Barnhart, Tinsman & Parrish"],
    ["167 W ELM ST", "Froehling, Weber & Schell"],
    ["410 E ELM ST", "McCarthy & Jackson"],
    ["35 S MAIN ST", "Hulvey Law"],
    ["23 WHITE CT", "White Court Barber Shop"],
    ["74 E PINE ST", "Dempster Insurance"],
    ["101 S MAIN ST", "Graham Home Medical Equipment"],
    ["180 S MAIN ST", "Axline Pharmacy"],
    ["175 S MAIN ST", "COUNTRY Financial"],
    ["143 W CHESTNUT ST", "Hocker, Fitzjarrald & Richardson"],
    ["8 S MAIN ST", "Edward Jones"],
    ["125 N MAIN ST", "Bard Optical"],
    ["515 N MAIN ST", "Bits & Pieces Resale"],
    ["3104 N MAIN ST", "RISE"],
    ["23 S MAIN ST", "The Rose Tattoo Co."],
  ]) {
    const a = json("addresses").find((a) => a[0] === street);
    assert.ok(
      a[4].some(
        (id) =>
          register[id] && render(byId.get(id), true).signs.includes(title),
      ),
      street,
    );
  }
  assert.ok(!JSON.stringify(register).includes("Patty’s Nifty Thrifty"));
});
test("Commercial photo origins are outdoors", () => {
  const views = JSON.parse(read("tools/qa/shops.json")).slice(90);
  assert.ok(views.length >= 52);
  for (let [x, z, , , , name] of views)
    assert.ok(!rows.some((r) => inside(r[5], x, z, 0.35)), name);
});
