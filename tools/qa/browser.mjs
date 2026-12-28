// Zero-dependency Chrome DevTools driver and static server for in-game QA.
// Uses the WebSocket client built into Node 22+. No Playwright or Puppeteer.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import {
  createReadStream,
  existsSync,
  mkdtempSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".glb": "model/gltf-binary",
  ".bin": "application/octet-stream",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ktx2": "image/ktx2",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
};

/** Serve a built distribution from an ephemeral local port. */
export function serve(dir) {
  const root = resolve(dir);
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = normalize(join(root, path));
    if (
      !file.startsWith(root) ||
      !existsSync(file) ||
      !statSync(file).isFile()
    ) {
      res.writeHead(404).end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    });
    createReadStream(file).pipe(res);
  });
  return new Promise((done) =>
    server.listen(0, "127.0.0.1", () =>
      done({
        url: "http://127.0.0.1:" + server.address().port,
        close: () => new Promise((r) => server.close(r)),
      }),
    ),
  );
}

/**
 * Launch headless Chrome. Without a GPU, ANGLE falls back to SwiftShader, the
 * software rasteriser used by the cloud benchmark. `webgpu` asks Dawn for the
 * same software adapter.
 */
export async function launch({
  width = 1280,
  height = 720,
  scale = 1,
  mobile = false,
  webgpu = false,
  uncapped = false,
  chrome = process.env.CHROME || "google-chrome",
} = {}) {
  const profile = mkdtempSync(join(tmpdir(), "mcl-chrome-"));
  const flags = [
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--hide-scrollbars",
    "--mute-audio",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "--disable-extensions",
    "--disable-component-update",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--enable-precise-memory-info",
    "--js-flags=--expose-gc",
    `--window-size=${width},${height}`,
    "--remote-debugging-port=0",
    "--user-data-dir=" + profile,
  ];
  if (webgpu)
    flags.push(
      "--enable-unsafe-webgpu",
      "--enable-features=Vulkan,WebGPU",
      "--use-webgpu-adapter=swiftshader",
    );
  if (uncapped) flags.push("--disable-frame-rate-limit", "--disable-gpu-vsync");
  const child = spawn(chrome, [...flags, "about:blank"], {
    stdio: ["ignore", "ignore", "pipe"],
  });
  const endpoint = await new Promise((done, fail) => {
    let text = "";
    const timer = setTimeout(
      () => fail(Error("Chrome did not start\n" + text)),
      30000,
    );
    child.stderr.on("data", (d) => {
      text += d;
      const m = text.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) {
        clearTimeout(timer);
        done(m[1]);
      }
    });
    child.on("exit", (c) => fail(Error("Chrome exited " + c + "\n" + text)));
  });
  const socket = new WebSocket(endpoint);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = () => fail(Error("DevTools socket failed"));
  });
  let serial = 0;
  const waiting = new Map(),
    listeners = new Set();
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) {
      const [done, fail] = waiting.get(m.id);
      waiting.delete(m.id);
      if (m.error) fail(Error(m.error.message + " " + (m.error.data || "")));
      else done(m.result);
    } else for (const fn of listeners) fn(m);
  };
  const raw = (method, params = {}, sessionId) =>
    new Promise((done, fail) => {
      const id = ++serial;
      waiting.set(id, [done, fail]);
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const { targetInfos } = await raw("Target.getTargets");
  const target = targetInfos.find((t) => t.type === "page");
  const { sessionId } = await raw("Target.attachToTarget", {
    targetId: target.targetId,
    flatten: true,
  });
  const send = (method, params) => raw(method, params, sessionId);
  const logs = [],
    errors = [],
    failures = [];
  listeners.add((m) => {
    if (m.method === "Runtime.consoleAPICalled") {
      const text = m.params.args
        .map((a) => a.value ?? a.description ?? "")
        .join(" ");
      logs.push([m.params.type, text]);
      if (m.params.type === "error") errors.push(text);
    } else if (m.method === "Runtime.exceptionThrown")
      errors.push(
        m.params.exceptionDetails.exception?.description ||
          m.params.exceptionDetails.text,
      );
    else if (m.method === "Network.loadingFailed" && !m.params.canceled)
      failures.push(m.params.errorText);
    else if (
      m.method === "Network.responseReceived" &&
      m.params.response.status >= 400
    )
      failures.push(m.params.response.status + " " + m.params.response.url);
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: scale,
    mobile,
  });
  if (mobile)
    await send("Emulation.setTouchEmulationEnabled", {
      enabled: true,
      maxTouchPoints: 5,
    });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw Error(
        r.exceptionDetails.exception?.description || r.exceptionDetails.text,
      );
    return r.result.value;
  };
  return {
    send,
    evaluate,
    logs,
    errors,
    failures,
    goto: (url) => send("Page.navigate", { url }),
    /** Poll a page expression until it is truthy. */
    async until(expression, timeout = 120000, step = 100) {
      const end = Date.now() + timeout;
      for (;;) {
        const v = await evaluate(expression).catch(() => undefined);
        if (v) return v;
        if (Date.now() > end)
          throw Error("Timed out waiting for " + expression);
        await new Promise((r) => setTimeout(r, step));
      }
    },
    async screenshot(format = "jpeg", quality = 92) {
      const r = await send("Page.captureScreenshot", {
        format,
        quality: format === "jpeg" ? quality : undefined,
      });
      return Buffer.from(r.data, "base64");
    },
    async close() {
      try {
        await raw("Browser.close");
      } catch {}
      socket.close();
      await new Promise((r) => {
        if (child.exitCode !== null) r();
        else {
          child.once("exit", r);
          setTimeout(() => {
            child.kill("SIGKILL");
            r();
          }, 4000);
        }
      });
      rmSync(profile, { recursive: true, force: true });
    },
  };
}
