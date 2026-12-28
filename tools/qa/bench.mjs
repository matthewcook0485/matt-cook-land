// Walk a route with real gameplay movement and collision, recording frame times.
// node tools/qa/bench.mjs <dist> [--route west-elm] [--tier 0] [--size 704x480] [--gpu] [--uncapped] [--out file.json]
// No screenshots are taken inside the timing window.
import { readFileSync, writeFileSync } from "node:fs";
import { serve, launch } from "./browser.mjs";
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf("--" + name);
  return i < 0 ? fallback : args[i + 1];
};
const dist = args[0];
if (!dist) throw Error("Usage: bench.mjs <dist> [options]");
const routes = JSON.parse(
  readFileSync(new URL("./routes.json", import.meta.url)),
);
const routeName = flag("route", "west-elm");
const route = routes[routeName];
if (!route) throw Error("Unknown route " + routeName);
const tier = Number(flag("tier", 0));
const [width, height] = flag("size", "704x480").split("x").map(Number);
const gpu = args.includes("--gpu");
const site = await serve(dist);
const page = await launch({
  width,
  height,
  webgpu: gpu,
  uncapped: args.includes("--uncapped"),
});
const t0 = Date.now();
await page.goto(site.url + (gpu ? "/?qa" : "/?gl&qa"));
await page.until("window.__mcl && window.__mcl.state.rendered", 240000, 100);
const firstView = Date.now() - t0;
const [sx, sz] = route.points[0];
await page.evaluate(`(() => {
  const m = window.__mcl;
  m.quality(${tier});
  m.set(${sx}, ${sz}, ${route.yaw ?? -0.19}, 0.075);
})()`);
await page.until("window.__mcl.settled()", 240000, 100);
await new Promise((r) => setTimeout(r, 2500));
await page.evaluate(`(() => {
  const m = window.__mcl, e = m.engine, s = m.scene;
  const pts = ${JSON.stringify(route.points)};
  const b = (window.__bench = { done: false, log: [], complete: false });
  const mem = () => performance.memory ? performance.memory.usedJSHeapSize : 0;
  b.heap0 = mem();
  let i = 1, tail = 0, begin = 0, last = performance.now();
  const start = last;
  const o1 = e.onBeginFrameObservable.add(() => {
    begin = performance.now();
    const st = m.state;
    if (i < pts.length && Math.hypot(pts[i][0] - st.x, pts[i][1] - st.z) < 1.3) i++;
    m.keys.clear();
    if (i < pts.length) {
      m.set(st.x, st.z, Math.atan2(pts[i][0] - st.x, st.z - pts[i][1]), 0.075);
      m.keys.add("KeyW");
      m.keys.add("ShiftLeft");
    }
  });
  const o2 = e.onEndFrameObservable.add(() => {
    const now = performance.now();
    const a = s.getActiveMeshes();
    let tris = 0;
    for (let k = 0; k < a.length; k++) tris += a.data[k].getTotalIndices() / 3;
    const st = m.state, c = m.city.stats();
    b.log.push([now - last, now - begin, e._drawCalls.current, a.length, Math.round(tris), mem(), c[0], c[4] ?? 0, st.x, st.z]);
    last = now;
    if ((i >= pts.length && ++tail >= 3) || now - start > 300000) {
      b.complete = i >= pts.length;
      b.seconds = (now - start) / 1000;
      b.heap1 = mem();
      b.size = [e.getRenderWidth(), e.getRenderHeight()];
      let tex = 0;
      for (const t of e.getLoadedTexturesCache()) tex += (t.width || 0) * (t.height || 0) * (t.depth || 1) * 4 * (t.generateMipMaps ? 1.333 : 1);
      b.textureBytes = Math.round(tex);
      let geo = 0;
      for (const g of s.geometries) {
        for (const kind of g.getVerticesDataKinds()) geo += (g.getVertexBuffer(kind)?.getData()?.length || 0) * 4;
        geo += (g.getTotalIndices() || 0) * (g.getTotalVertices() > 65535 ? 4 : 2);
      }
      b.geometryBytes = geo;
      b.meshes = s.meshes.length;
      b.materials = s.materials.length;
      b.textures = s.textures.length;
      b.renderer = e.isWebGPU ? "WebGPU" : "WebGL2 · " + e.getGlInfo().renderer;
      b.version = m.version;
      b.transfer = performance.getEntriesByType("resource").reduce((n, r) => n + (r.encodedBodySize || 0), 0);
      b.requests = performance.getEntriesByType("resource").length;
      b.done = true;
      o1.remove(); o2.remove();
      m.keys.clear();
    }
  });
})()`);
await page.until("window.__bench.done", 330000, 500);
const b = await page.evaluate("window.__bench");
await page.close();
await site.close();
const col = (k) => b.log.map((r) => r[k]);
const sorted = col(0)
  .slice()
  .sort((x, y) => x - y);
const q = (p) =>
  sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const median = q(0.5);
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const report = {
  build: b.version,
  route: routeName,
  complete: b.complete,
  renderer: b.renderer,
  tier,
  viewport: [width, height],
  renderSize: b.size,
  frames: b.log.length,
  seconds: round(b.seconds, 2),
  fps: round(b.log.length / b.seconds, 2),
  frameMs: {
    mean: round(mean(col(0))),
    median: round(median),
    p95: round(q(0.95)),
    p99: round(q(0.99)),
    worst: round(sorted.at(-1)),
  },
  onePercentLowFps: round(1000 / q(0.99), 2),
  cpuFrameMs: {
    mean: round(mean(col(1))),
    p95: round(
      col(1)
        .slice()
        .sort((x, y) => x - y)[Math.ceil(0.95 * b.log.length) - 1],
    ),
  },
  hitches: {
    over2xMedian: col(0).filter((v) => v > 2 * median && v > 50).length,
    over250ms: col(0).filter((v) => v > 250).length,
  },
  drawCalls: { mean: round(mean(col(2))), max: Math.max(...col(2)) },
  activeMeshes: { mean: round(mean(col(3))), max: Math.max(...col(3)) },
  triangles: { mean: Math.round(mean(col(4))), max: Math.max(...col(4)) },
  heapMB: {
    start: round(b.heap0 / 1048576),
    end: round(b.heap1 / 1048576),
    peak: round(Math.max(...col(5)) / 1048576),
  },
  textureMB: round(b.textureBytes / 1048576),
  geometryMB: round(b.geometryBytes / 1048576),
  scene: { meshes: b.meshes, materials: b.materials, textures: b.textures },
  loading: {
    firstViewMs: firstView,
    transferMB: round(b.transfer / 1048576, 2),
    requests: b.requests,
  },
  errors: page.errors.slice(0, 5),
};
console.log(JSON.stringify(report, null, 1));
const out = flag("out", null);
if (out) writeFileSync(out, JSON.stringify({ report, log: b.log }));
