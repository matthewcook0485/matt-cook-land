import { register, bays, services } from "./register.ts";
import { businesses } from "./places.ts";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { world, get } from "./world.ts";
import { normalize, clamp } from "./geo.ts";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const canvas = $<HTMLCanvasElement>("#game"),
  map = $<HTMLDialogElement>("#map"),
  prefs = $<HTMLDialogElement>("#prefs"),
  query = $<HTMLInputElement>("#query");
const opt = new URLSearchParams(location.search),
  gl = opt.has("gl"),
  debug = $("#debug");
function error(message: string) {
  $("#status").textContent = message;
  $("#loading").style.opacity = "1";
}
async function graphics() {
  if (!gl && "gpu" in navigator) {
    try {
      const { WebGPUEngine } =
        await import("@babylonjs/core/Engines/webgpuEngine");
      if (await WebGPUEngine.IsSupportedAsync) {
        let e = new WebGPUEngine(canvas, {
          antialias: false,
          useLargeWorldRendering: false,
        });
        await e.initAsync();
        return e;
      }
    } catch (e) {
      console.warn("WebGPU fallback", e);
    }
  }
  return new Engine(canvas, false, {
    useLargeWorldRendering: false,
    stencil: true,
    preserveDrawingBuffer: false,
    disableWebGL2Support: false,
  });
}
async function start() {
  const engine = await graphics(),
    scene = new Scene(engine);
  scene.useRightHandedSystem = true;
  scene.skipPointerMovePicking = true;
  scene.skipPointerDownPicking = true;
  scene.skipPointerUpPicking = true;
  scene.skipFrustumClipping = false;
  // Early depth rejects opaque pixels before texture sampling.
  scene.setRenderingOrder(0, (a, b) => {
    const m = a.getMesh(),
      n = b.getMesh();
    if (m.name === "Late summer") return 1;
    if (n.name === "Late summer") return -1;
    const c = cam.position;
    return (
      Vector3.DistanceSquared(
        c,
        m.getBoundingInfo().boundingSphere.centerWorld,
      ) -
      Vector3.DistanceSquared(c, n.getBoundingInfo().boundingSphere.centerWorld)
    );
  });
  const cam = new FreeCamera("Walker", new Vector3(0, 1.8, 13), scene);
  cam.minZ = 0.26;
  cam.maxZ = 1300;
  cam.fov = 1.15;
  const hemi = new HemisphericLight("Skylight", new Vector3(0, 1, 0), scene);
  hemi.diffuse = new Color3(0.85, 0.94, 1);
  hemi.groundColor = new Color3(0.53, 0.49, 0.43);
  hemi.intensity = 0.86;
  const light = new DirectionalLight(
    "Afternoon",
    new Vector3(-0.6, -0.8, -0.46),
    scene,
  );
  light.diffuse = new Color3(1, 0.896, 0.755);
  light.intensity = 1.06;
  light.shadowMinZ = 1;
  light.shadowMaxZ = 295;
  light.shadowFrustumSize = 158;
  const shadows = new ShadowGenerator(1536, light);
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = ShadowGenerator.QUALITY_LOW;
  shadows.bias = 0.00036;
  shadows.normalBias = 0.043;
  shadows.setDarkness(0.42);
  shadows.getShadowMap()!.refreshRate = 0;
  scene.clearColor = new Color4(0.8, 0.88, 0.93, 1);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogColor = new Color3(0.77, 0.84, 0.88);
  const sky = CreateSphere(
      "Late summer",
      { diameter: 1900, segments: 9 },
      scene,
    ),
    sm = new StandardMaterial("Prairie sky", scene);
  sm.emissiveTexture = new Texture("/art/sky.jpg", scene);
  sm.emissiveTexture.anisotropicFilteringLevel = 1;
  sm.disableLighting = true;
  sm.backFaceCulling = false;
  sky.material = sm;
  sky.infiniteDistance = true;
  sky.applyFog = false;
  const [city, places] = await Promise.all([
    world(scene, shadows),
    get("/canton/places.json"),
  ]);
  for (const row of [
    ...Object.values(businesses),
    ...(await get("/directory.json")),
    ...services,
    ...Object.values(bays)
      .flat()
      .map(([name, x, z]) => [name, x, z]),
    ...Object.values(register).flatMap(([name, , , , east, south]) =>
      east !== undefined && south !== undefined ? [[name, east, south]] : [],
    ),
  ])
    if (!places.some((p: string[]) => normalize(p[0]) === normalize(row[0])))
      places.push(row);
  type Place = [string, number, number];
  let x = 2.8,
    z = 14.5,
    yaw = -0.19,
    pitch = 0.125,
    fly = false,
    raised = 0;
  let q = innerWidth < 720 ? 0 : 1,
    scale = 1,
    hint = true,
    rendered = false;
  const select = $<HTMLSelectElement>("#quality");
  const stats = $<HTMLInputElement>("#stats");
  stats.checked = opt.has("stats");
  select.selectedIndex = q;
  function resize() {
    q = select.selectedIndex;
    scale = Math.max(
      1,
      Math.sqrt((innerWidth * innerHeight) / [810000, 1540000, 2600000][q]),
    );
    engine.setHardwareScalingLevel(scale);
    engine.resize();
    scene.fogDensity = [0.0056, 0.0043, 0.0033][q];
    scene.shadowsEnabled = q === 2;
    cam.fov = innerWidth / innerHeight < 1 ? 1.44 : 1.07;
  }
  resize();
  select.onchange = resize;
  window.onresize = resize;
  $("#sun").oninput = (e) => {
    const n = Number((e.target as HTMLInputElement).value) * 0.01;
    const day = clamp((n - 0.09) * 3.3, 0, 1),
      dusk = 4 * day * (1 - day);
    light.direction.set(-0.6, -0.07 - n * 1.22, -0.46);
    light.diffuse.set(
      0.55 + 0.45 * day,
      0.65 + 0.26 * day - 0.23 * dusk,
      1 - 0.23 * day - 0.39 * dusk + 0.12 * (n - 0.6),
    );
    light.intensity = 0.12 + day * 0.94;
    hemi.intensity = 0.21 + day * 0.65;
    hemi.diffuse.set(0.55 + day * 0.3, 0.68 + day * 0.26, 1);
    scene.fogColor.set(
      0.081 + 0.689 * day + 0.36 * dusk,
      0.115 + 0.725 * day + 0.079 * dusk,
      0.207 + 0.673 * day,
    );
    sm.emissiveTexture!.level = 0.108 + day * 0.892;
    sm.emissiveColor.set(0.27 * dusk, 0.06 * dusk, 0.063 * (1 - day));
    city.time(day);
    shadows.getShadowMap()?.resetRefreshCounter();
  };
  $("#sun").dispatchEvent(new Event("input"));
  const keys = new Set<string>();
  const hide = () => {
    if (hint) {
      $("#hint").style.opacity = "0";
      hint = false;
    }
  };
  function setFly() {
    if (fly && city.blocked(x, z)) {
      let r = city.road(x, z, true);
      x = r.x;
      z = r.z;
    }
    fly = !fly;
    $("#fly").classList.toggle("active", fly);
    pitch = fly ? -0.89 : 0.06;
    hide();
  }
  $("#fly").onclick = setFly;
  function travel([name, X, Z]: Place) {
    let r = city.road(X, Z, true);
    if (!r.name || r.d > 300) r = city.road(X, Z, false);
    const park = name === "Jones Park";
    x = park ? 2.8 : r.x;
    z = park ? 14.5 : r.z;
    if (!park && r.d > 300) {
      x = X;
      z = Z + 28;
    }
    if (name === "Ingersoll Airport") {
      x = -3564;
      z = -1208;
    }
    if (name === "North Main Street") {
      const main = city.road(-111, -2500, true);
      x = main.x;
      z = main.z;
    }
    if (name === "Canton Lake") {
      x = 4750;
      z = -1734;
    }

    yaw = park
      ? -0.19
      : Math.hypot(x - X, z - Z) < 4
        ? r.heading
        : Math.atan2(X - x, z - Z);
    if (name === "North Main Street") yaw = Math.PI + 0.07;
    if (name === "Ingersoll Airport") yaw = -0.14;
    if (name === "Lakeland Park") {
      x = -1540;
      z = -2652;
      yaw = -0.21;
    }
    if (name === "Canton Lake") {
      x = 4747;
      z = -1730;
      yaw = -2.97;
    }
    if (name === "Graham Hospital") {
      x = -357;
      z = 338;
      yaw = 2.97;
    }
    if (name === "Historic Depot") {
      x = 521;
      z = -7;
      yaw = -1.5;
    }
    const arrivals: Record<string, number[]> = {
      "Progressive Vision Center": [-25, -2, -1.65],
      "B Designed Salon": [-26, -39, -1.665],
      "Peace of Mind Massage": [-23, -110, -1.43],
      "Don and Nancy’s Cafe": [-25, -121, -1.55],
      "B. Wright Back Chiropractic": [-24, -133, -1.706],
      "Wells Fargo": [-18, -285, 1.16],
      "Town & Country Insurance": [-11, -371, 1.59],
      "Keefer Financial": [-42, -1252, 1.34],
      "Simplified Health": [-110, -1550, -1.56],
      "This That & Mower": [-831, -207, -0.28],
      "53 W Elm": [-111, 73, -0.12],
      "Barnhart, Tinsman & Parrish": [-206, 77, 0.19],
      "Froehling, Weber & Schell": [-269, 76, -0.22],
      "McCarthy & Jackson": [562, 78, 2.83],
      "Hulvey Law": [-31, 141, 1.63],
      "White Court Barber Shop": [35, 116, 1.49],
      "Dempster Insurance": [87, 188, 3.14],
      "Graham Home Medical Equipment": [-22, 208, 1.77],
      "Axline Pharmacy": [-58, 284, -1.45],
      "COUNTRY Financial": [-33, 283, 1.86],
      "Hocker, Fitzjarrald & Richardson": [-248, -78, -0.196],
      "Edward Jones": [-24, 98, -1.104],
      "Bard Optical": [-26, -147, 1.67],
      "Bits & Pieces Resale": [13, -680, 3.11],
      RISE: [84, -4845, -1.58],
      "The Rose Tattoo Co.": [-30, 117, 1.58],
      "Blessings Primitives": [-24, -51, -1.47],
      "The Sweet Shoppe": [-51, 66, -3.04],
      "Black Crow Candle Co.": [-72, 65, 3.02],
      "Graham Medical Group and Axline": [-58, 284, -1.45],
      "Elm Street Cafe": [310, 74, -0.39],

      "L&L Used Cars": [-905, 948, 3.14],
      "Route 9 Cars & Equipment": [-2090, -406, 3.14],
      "Encore Dance Academy": [-1962, -355, -3.02],
      "Harvester Meat Company": [390, -4530, 2.96],
      "CC’s Vapor Paradise": [86, -4866, -1.51],
      "Gorsuch Appliance": [1325, -175, 1.59],
      "Eastside Liquors": [1318, -13, 1.58],
      "Black Maple Coffee": [619, 1094, -1.57],
      "Immeasurably More": [625, 428, -1.477],
      "Super Wash": [581, -198, 3.14],
      "Whisper Willow": [981, -457, 1.8],
      "The Pink Whale": [-30, 126, 1.57],
      "Ollie’s Ice": [-13, -444, 1.57],
      "The Auto Link": [-20, -768, -1.46],
      "Gorsuch Realty & Auction": [126, -201, 3.14],
      "Spoon River Tool and Party Rentals": [-28, 129.42, -1.58],
      "Georgia Rae’s": [-22, -19, -1.56],
      "MTZ Fitness": [19, 54, 1.577],
      "CANTON AREA CHAMBER": [-32, -14.33, -1.57],
      "Princess Creations": [79, 73, -0.046],
      "The Bloom Box": [34, 112, 1.512],

      Kasabi: [53, 68, -3.05],
      "Jack’s Bar": [184, 66, 3.05],
      "Big Cats Bowls": [246, -18, 1.71],
      "CJ Flowers & More": [2181, -251, -1.61],
      "River’s Edge": [2273, -181, -0.273],
      "Happy Shack": [2536, -66, 0.04],
      "Happy Hounds": [-884, -212, 3.065],
      "The Barn Sales 2": [170, -4496, 3.14],
      "Linn Street Liquors": [1142, 1131, 0.12],
      "West Central Powersports": [596, 548, 3.14],
      "Crow Hollow": [-89, 66, 3.02],
      "Old Dog": [-70, 201, 0.116],
      "Just Donuts": [211, 65, 2.99],
      "Billy’s Furniture": [2251, -181, 0.015],
      "Odds & Ends Resale": [1, 69, -2.946],
      "Champs Chicken": [622, 1189, 1.571],
      "CVS Pharmacy": [2464, -178, 3.109],
      "Moore’s Pub": [217, 68, 3.12],
      "Cup of Canton": [62, 71, 3.101],
      Starbucks: [75, -1184, 0.33],
      "Hy-Vee Pharmacy": [109, -1218, -1.541],
      "Canton Marathon • Linn": [622, 1189, 1.571],
      "Burger King": [70, -222, -0.1],
      "McDonald’s": [17, -1078, 1.59],
      "210 N 1ST AVE": [70, -222, -0.1],
      "10 E SYCAMORE ST": [17, -1078, 1.59],
      "825 N MAIN ST": [48, -1176, -0.12],
      "T-Mobile": [-10, -1179, 0],
      "Dollar Tree": [4, -1176, 0.46],
      "Rancho Nuevo": [20, -1030, 1.6],
      "Taco Bell": [-27, -162, 1.54],
      Goodwill: [-27, -85, 2.04],
      "Arby’s": [-44, -301, -0.72],
      "Billy’s Tap": [250, 68, -2.35],
      Walmart: [58, -3952, 1.57],
      "Farm King": [124, -4344, 1.57],
      "Parlin-Ingersoll Public Library": [-326, -73, 0],
      "Wesley United Methodist Church": [-143, -112, -1.17],
      "Eastview Elementary School": [1906, -713, 0],
      Walgreens: [1, -733, 2.27],
      "Hardee’s": [-39, -810, -1.558],
      "Casey’s Fifth Avenue": [667, -108, 0.26],
      "Dairy Queen": [-27, -1051, -1.57],
      "Lakeland Community Church": [70, -4077, 1.57],
    };
    if (arrivals[name]) [x, z, yaw] = arrivals[name];
    if (name === "East Sycamore Street") yaw += 0.16;
    if (name === "City Hall") {
      x = -13;
      z = 42;
      yaw = -1.72;
    }
    if (name === "Majestic Theatre") {
      x = -20;
      z = -27;
      yaw = -1.58;
    }
    if (name === "Hy-Vee") {
      x = 48;
      z = -1176;
      yaw = -0.12;
    }
    if (name === "First Christian Church") {
      x = -346;
      z = 74;
      yaw = -0.09;
    }
    if (name === "Graham Hospital") {
      x = -365;
      z = 335;
      yaw = Math.PI;
    }
    pitch = fly
      ? -0.91
      : name === "First Christian Church"
        ? 0.28
        : name === "Graham Hospital"
          ? 0.21
          : 0.107;
    keys.clear();
    map.close();
    canvas.focus();
    hide();
  }
  let addresses: Place[] = [];
  function results() {
    const n = normalize(query.value),
      list = $("#results");
    list.replaceChildren();
    let items: Place[] = n
      ? [...places, ...addresses]
          .filter((p: Place) => normalize(p[0]).includes(n))
          .sort(
            (a, b) =>
              Number(normalize(b[0]) === n) - Number(normalize(a[0]) === n),
          )
          .slice(0, 40)
      : places;
    for (let p of items) {
      const b = document.createElement("button");
      b.textContent = p[0];
      b.onclick = () => travel(p);
      list.append(b);
    }
    if (!items.length)
      list.textContent = addresses.length
        ? "No matching public address or place."
        : "Loading addresses…";
  }
  async function open() {
    keys.clear();
    map.showModal();
    query.value = "";
    results();
    query.focus();
    $("#overview i").style.left = (x + 4500) / 102 + "%";
    $("#overview i").style.top = (z + 5100) / 81 + "%";
    if (!addresses.length) {
      addresses = await get("/canton/addresses.json");
      if (query.value) results();
    }
  }
  query.oninput = results;
  query.onkeydown = (e) => {
    if (e.key === "Enter") $("#results").querySelector("button")?.click();
  };
  $("#overview").onclick = (e) => {
    const b = $("#overview").getBoundingClientRect();
    travel([
      "Map",
      ((e.clientX - b.x) / b.width) * 10200 - 4500,
      ((e.clientY - b.y) / b.height) * 8100 - 5100,
    ]);
  };
  $("#open").onclick = open;
  $("#settings").onclick = () => {
    keys.clear();
    prefs.showModal();
  };
  document
    .querySelectorAll<HTMLElement>(".close")
    .forEach((b) => (b.onclick = () => b.closest("dialog")?.close()));
  window.onkeydown = (e) => {
    if (map.open || prefs.open) return;
    if (e.code === "KeyM" && !e.repeat) {
      e.preventDefault();
      open();
    } else if (e.code === "KeyF" && !e.repeat) setFly();
    else keys.add(e.code);
  };
  window.onkeyup = (e) => keys.delete(e.code);
  let drag = -1,
    mx = 0,
    my = 0,
    jx = 0,
    jz = 0,
    jid = -1,
    run = false;
  canvas.onpointerdown = (e) => {
    drag = e.pointerId;
    mx = e.clientX;
    my = e.clientY;
    canvas.setPointerCapture(drag);
    hide();
  };
  canvas.onpointermove = (e) => {
    if (drag === e.pointerId) {
      yaw += (e.clientX - mx) * 0.004;
      pitch = clamp(pitch - (e.clientY - my) * 0.004, -1.49, 1.34);
      mx = e.clientX;
      my = e.clientY;
    }
  };
  canvas.onlostpointercapture = () => (drag = -1);
  const stick = $("#stick");
  stick.onpointerdown = (e) => {
    jid = e.pointerId;
    stick.setPointerCapture(jid);
    stick.onpointermove!(e);
  };
  stick.onpointermove = (e) => {
    if (jid === e.pointerId) {
      let b = stick.getBoundingClientRect();
      jx = (e.clientX - b.x - 57) / 38;
      jz = (57 - e.clientY + b.y) / 38;
      let l = Math.max(1, Math.hypot(jx, jz));
      jx /= l;
      jz /= l;
      $("#stick i").style.transform =
        "translate(" + jx * 38 + "px," + -jz * 38 + "px)";
    }
  };
  stick.onlostpointercapture = () => {
    jx = jz = 0;
    jid = -1;
    $("#stick i").style.transform = "";
  };
  $("#run").onpointerdown = (e) => {
    run = true;
    $("#run").setPointerCapture(e.pointerId);
  };
  $("#run").onlostpointercapture = () => (run = false);
  window.onblur = () => {
    keys.clear();
    run = false;
    drag = -1;
    jx = jz = 0;
  };
  let sound: AudioContext | undefined;
  $("#sound").onchange = () => {
    if (!sound) {
      sound = new AudioContext();
      let n = sound.createBufferSource(),
        b = sound.createBuffer(1, sound.sampleRate * 8, sound.sampleRate),
        a = b.getChannelData(0);
      for (let i = 1; i < a.length; i++)
        a[i] = a[i - 1] * 0.982 + (Math.random() - 0.5) * 0.012;
      n.buffer = b;
      n.loop = true;
      n.connect(sound.destination);
      n.start();
    }
    if ($<HTMLInputElement>("#sound").checked) sound.resume();
    else sound.suspend();
  };
  const dev = (import.meta as any).env.DEV;
  let walkthrough: ReturnType<typeof import("./pilot.ts").pilot> | undefined;
  if (dev && window.self === window.top) {
    const phone = document.createElement("button");
    phone.textContent = "Phone check";
    phone.style.cssText =
      "position:fixed;bottom:10px;left:200px;font-size:14px";
    document.body.append(phone);
    phone.onclick = () => {
      location.href = "/phone.html";
    };
    walkthrough = (await import("./pilot.ts")).pilot(
      canvas,
      places,
      travel,
      setFly,
    );
  }
  let saveFrame = false;
  $("#capture").onclick = () => {
    saveFrame = true;
  };
  scene.onAfterRenderObservable.add(() => {
    if (saveFrame) {
      saveFrame = false;
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = $("#street").textContent + ".jpg";
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 10000);
        },
        "image/jpeg",
        0.95,
      );
    }
  });
  let step = 0,
    clock = 0,
    samples = 0,
    elapsed = 0,
    frames = 0,
    fps = 0;
  const k = (s: string) => Number(keys.has(s));
  engine.runRenderLoop(() => {
    if (map.open || prefs.open) {
      elapsed = performance.now();
      frames = 0;
      return;
    }
    const dt = Math.min(0.18, engine.getDeltaTime() / 1000 || 0.016);
    clock += dt;
    city.update(x, z, q);
    if (!city.ready(x, z) || city.live.size < 4) {
      if (city.failed.size)
        error("A city file could not load. Refresh to try again.");
      return;
    }
    // Yield between asynchronous loads and cap construction to the active frame budget.
    if (city.stats()[0] < city.stats()[1] && engine.getDeltaTime() < 20)
      city.update(x, z, q);
    if (!map.open && !prefs.open) {
      yaw += (k("ArrowRight") - k("ArrowLeft")) * dt * 1.65;
      pitch = clamp(pitch + (k("ArrowUp") - k("ArrowDown")) * dt, -1.49, 1.34);
      const u = jx + k("KeyD") - k("KeyA"),
        v = jz + k("KeyW") - k("KeyS"),
        speed =
          ((fly ? 36 : run || k("ShiftLeft") || k("ShiftRight") ? 6.7 : 2.9) *
            dt) /
          Math.max(1, Math.hypot(u, v));
      if (u || v) {
        hide();
        step += speed * 2;
        const dx = (Math.cos(yaw) * u + Math.sin(yaw) * v) * speed,
          dz = (Math.sin(yaw) * u - Math.cos(yaw) * v) * speed;
        const substeps = fly ? 1 : Math.ceil(Math.hypot(dx, dz) / 0.25);
        for (let n = 0; n < substeps; n++) {
          if (fly || !city.blocked(x + dx / substeps, z))
            x = clamp(x + dx / substeps, -4460, 5670);
          if (fly || !city.blocked(x, z + dz / substeps))
            z = clamp(z + dz / substeps, -5050, 3500);
        }
      }
    }
    raised += ((fly ? 95 : 0) - raised) * (1 - Math.exp(-dt * 5));
    const pavilion = Math.hypot(x, z) < 4.5 ? 0.43 : 0;
    cam.position.set(
      x,
      city.H(x, z) + 1.79 + raised + pavilion + 0.021 * Math.sin(step),
      z,
    );
    cam.setTarget(
      new Vector3(
        x + Math.sin(yaw) * Math.cos(pitch),
        cam.position.y + Math.sin(pitch),
        z - Math.cos(yaw) * Math.cos(pitch),
      ),
    );
    const center = new Vector3(
      Math.round(x / 2) * 2,
      city.H(x, z),
      Math.round(z / 2) * 2,
    );
    light.position.copyFrom(
      center.subtract(light.direction.normalizeToNew().scale(150)),
    );
    engine._drawCalls.fetchNewFrame();
    scene.render();
    if (
      !rendered &&
      city.ready(x, z) &&
      city.live.size >= 4 &&
      matReady() &&
      scene.meshes.some((m) => m.name === "gazebo" && m.isReady())
    ) {
      rendered = true;
      const bytes = (
        performance.getEntriesByType("resource") as PerformanceResourceTiming[]
      ).reduce((sum, r) => sum + r.encodedBodySize, 0);
      console.info(
        "Canton first view",
        Math.round(performance.now()) + "ms",
        bytes + " encoded bytes",
      );
      $("#loading").style.opacity = "0";
      setTimeout(hide, 9000);
    }
    samples++;
    frames++;
    if (samples % 3 === 0) {
      $("#street").textContent =
        Math.abs(x) < 18 && Math.abs(z) < 45
          ? "Jones Park"
          : city.road(x, z, true).name || "Canton";
    }
    if (performance.now() - elapsed > 1800) {
      fps = Math.round((frames * 1000) / (performance.now() - elapsed));
      frames = 0;
      elapsed = performance.now();
      if (rendered && fps < 24 && scale < 1.48) {
        scale = Math.min(1.48, scale * 1.11);
        engine.setHardwareScalingLevel(scale);
      }
    }
    debug.hidden = !stats.checked;
    if (!debug.hidden || walkthrough) {
      const [a, b, c, d] = city.stats(),
        mem = (performance as any).memory;
      debug.textContent = [
        engine.isWebGPU ? "WebGPU" : "WebGL " + (engine as Engine).webGLVersion,
        engine.getRenderWidth() +
          " × " +
          engine.getRenderHeight() +
          " · " +
          fps +
          " fps",
        engine._drawCalls.current +
          " draws · " +
          scene.getActiveMeshes().length +
          " meshes",
        a + "/" + b + " cells · " + d + " cached · " + c + " released",
        city.failed.size +
          " errors · " +
          (mem
            ? Math.round(mem.usedJSHeapSize / 1048576) + " MB JS"
            : "heap n/a"),
        Math.round(x) + " E · " + Math.round(-z) + " N",
        engine.isWebGPU
          ? ""
          : (engine as Engine).getGlInfo().renderer.slice(0, 94),
      ].join("\n");
      walkthrough?.(
        city.stats()[0] === city.stats()[1] &&
          city.pending.size === 0 &&
          matReady(),
        debug.textContent || "",
      );
    }
  });
  function matReady() {
    return scene.meshes.some((m) => m.name === "Ground" && m.isReady(true));
  }
}
start().catch((e) => {
  console.error(e);
  error("Unable to load Canton. " + String(e));
});
