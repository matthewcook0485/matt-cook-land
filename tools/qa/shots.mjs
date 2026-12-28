// Capture clean in-engine stills at the QA viewpoints from a built distribution.
// node tools/qa/shots.mjs <dist> <out-dir> [--tier 0|1|2] [--only a,b] [--size 1280x720]
//   [--views file.json] [--sun 0-100] [--gpu] [--keep-hud]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { serve, launch } from "./browser.mjs";
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf("--" + name);
  return i < 0 ? fallback : args[i + 1];
};
const [dist, out] = args;
if (!dist || !out) throw Error("Usage: shots.mjs <dist> <out-dir> [options]");
const tier = Number(flag("tier", 2));
const [width, height] = flag("size", "1280x720").split("x").map(Number);
const only = flag("only", "")?.split(",").filter(Boolean);
const sun = flag("sun", null);
let views = JSON.parse(
  readFileSync(flag("views", new URL("./views.json", import.meta.url))),
);
if (only.length) views = views.filter((v) => only.includes(v.name));
mkdirSync(out, { recursive: true });
const site = await serve(dist);
const page = await launch({ width, height, webgpu: args.includes("--gpu") });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const started = Date.now();
await page.goto(site.url + (args.includes("--gpu") ? "/?qa" : "/?gl&qa"));
await page.until("window.__mcl && window.__mcl.state.rendered", 240000, 250);
await page.evaluate(`(() => {
  const m = window.__mcl, q = (window.__qa = { frames: 0, meshes: -1, since: 0 });
  m.scene.onAfterRenderObservable.add(() => {
    q.frames++;
    const n = m.scene.meshes.length;
    if (n !== q.meshes) { q.meshes = n; q.since = q.frames; }
  });
  m.quality(${tier});
  m.pin();
  ${sun === null ? "" : `m.sun(${Number(sun)});`}
  ${
    args.includes("--keep-hud")
      ? ""
      : `const s = document.createElement("style");
  s.textContent = "header,#hint,footer,#debug,#stick,#run,body>button{display:none!important}";
  document.head.append(s);`
  }
})()`);
const report = [];
for (const v of views) {
  const t = Date.now();
  await page.evaluate(`(() => {
    const m = window.__mcl;
    if (m.flying !== ${!!v.fly}) m.setFly();
    m.set(${v.x}, ${v.z}, ${v.yaw}, ${v.pitch});
    m.engine.setHardwareScalingLevel(3);
    window.__qa.since = window.__qa.frames;
  })()`);
  let ok = true;
  try {
    await page.until(
      "window.__mcl.settled() && window.__qa.frames - window.__qa.since >= 12",
      240000,
      200,
    );
  } catch {
    ok = false;
  }
  // Fly mode eases upward and re-aims its pitch; restore the requested pose.
  await page.evaluate(`(() => {
    const m = window.__mcl;
    m.set(${v.x}, ${v.z}, ${v.yaw}, ${v.pitch});
    m.engine.setHardwareScalingLevel(1);
    window.__qa.mark = window.__qa.frames;
  })()`);
  await page.until("window.__qa.frames - window.__qa.mark >= 4", 120000, 100);
  if (v.fly) await sleep(1500);
  const stats = await page.evaluate(`(() => {
    const m = window.__mcl, e = m.engine, s = m.scene, a = s.getActiveMeshes();
    let tris = 0;
    for (let i = 0; i < a.length; i++) tris += a.data[i].getTotalIndices() / 3;
    return { draws: e._drawCalls.current, meshes: a.length, triangles: Math.round(tris),
      size: [e.getRenderWidth(), e.getRenderHeight()], cells: m.city.stats().slice(0, 2),
      heapMB: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576) };
  })()`);
  writeFileSync(
    resolve(out, v.name + ".jpg"),
    await page.screenshot("jpeg", 92),
  );
  report.push({ ...v, ok, seconds: (Date.now() - t) / 1000, ...stats });
  console.log(
    (ok ? "ok  " : "SLOW") + " " + v.name.padEnd(30),
    ((Date.now() - t) / 1000).toFixed(1) + "s",
    stats.draws + " draws",
    stats.triangles + " tris",
  );
}
writeFileSync(
  resolve(out, "report.json"),
  JSON.stringify(
    {
      build: await page.evaluate("window.__mcl.version"),
      renderer: await page.evaluate(
        "window.__mcl.engine.isWebGPU ? 'WebGPU' : 'WebGL2 ' + window.__mcl.engine.getGlInfo().renderer",
      ),
      tier,
      size: [width, height],
      seconds: (Date.now() - started) / 1000,
      errors: page.errors,
      failures: page.failures.filter((f) => !f.includes("favicon")),
      views: report,
    },
    null,
    1,
  ),
);
if (page.errors.length) console.log("Page errors:", page.errors.slice(0, 5));
await page.close();
await site.close();
