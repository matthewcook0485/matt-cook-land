// Rebuild the v29 baseline (commit e6bee28) with the same QA hook the current
// engine exposes under ?qa, so before/after captures share one harness.
// Usage: node tools/qa/baseline.mjs [out-dir]   (default ../mcl-baseline-v29)
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
const commit = "e6bee2811e99834967115ef6865b81fcf0bb48a6";
const out = resolve(process.argv[2] || "../mcl-baseline-v29");
if (existsSync(out)) throw Error(out + " already exists");
mkdirSync(out, { recursive: true });
const tar = execFileSync("git", ["archive", commit], {
  maxBuffer: 1 << 30,
});
execFileSync("tar", ["-x", "-C", out], { input: tar });
symlinkSync(resolve("node_modules"), out + "/node_modules");
const main = out + "/src/main.ts";
const source = readFileSync(main, "utf8");
const anchor = "  engine.runRenderLoop(() => {";
if (!source.includes(anchor)) throw Error("Unexpected v29 main.ts");
const hook = `  (window as any).__mcl = {
    version: "v29",
    engine,
    scene,
    city,
    places,
    keys,
    get state() {
      return { x, z, yaw, pitch, fly, q, scale, rendered };
    },
    set(a: number, b: number, c = yaw, d = pitch) {
      x = a;
      z = b;
      yaw = c;
      pitch = d;
    },
    quality(n: number) {
      select.selectedIndex = n;
      resize();
    },
    // Hold full internal resolution for stills. v29 otherwise drops to 68%.
    pin() {
      scale = 1.48;
      engine.setHardwareScalingLevel(1);
    },
    sun(n: number) {
      const s = document.querySelector<HTMLInputElement>("#sun")!;
      s.value = String(n);
      s.dispatchEvent(new Event("input"));
    },
    setFly,
    get flying() {
      return fly;
    },
    settled: () =>
      rendered &&
      city.stats()[0] === city.stats()[1] &&
      city.pending.size === 0 &&
      matReady(),
  };
`;
writeFileSync(main, source.replace(anchor, hook + anchor));
execFileSync(process.execPath, ["tools/bundles.mjs"], {
  cwd: out,
  stdio: "inherit",
});
execFileSync(
  process.execPath,
  [resolve("node_modules/vite/bin/vite.js"), "build"],
  { cwd: out, stdio: "inherit" },
);
console.log("Baseline build:", out + "/dist");
