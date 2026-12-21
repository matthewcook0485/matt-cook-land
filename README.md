# Matt Cook Land

Canton, Illinois is the first level of this open-world city explorer. Start in Jones Park. Walk toward the square, follow a commercial street into a neighborhood, or open the street atlas to visit Canton Lake and the detached Lake Breeze area. Select **Port Aurora** in the map to try a small fictional second city. It uses the same application, loader, vehicle and controls, with its own terrain, scenery, road graph and save slot.

This is an outdoor reconstruction across several dates. Identifiable place details, inferred architecture and invented storefronts coexist. The optional fictional habitat starts off. The project contains no missions. The street map is for exploring the reconstruction.

**Move** with WASD or the touch stick. **Drag** to look, **Shift** to run or brake, **F** to switch between walking and driving, and **C** to change cameras. **M** opens the map. **V** enables sound, **E** opens a nearby note, and **H** hides the controls. Use the sliders icon for graphics, daylight, the habitat and per-level saved views. See the [field guide](atlas/docs/exploration.md).

## What has been verified

See the [visual review](atlas/docs/quality.md), [v22 comparison and gameplay captures](atlas/docs/bench-results.md), [performance findings](atlas/docs/bench-review.md) and [release pin](atlas/docs/release-lock.json). These are browser frames. The new level of detail varies by street. The measured software profiles fell below 30 FPS and used more memory than v22. Physical phone performance is unverified.

The [reconstruction audit](atlas/docs/fidelity-results.md) separates mapped coverage from fidelity. Its result of **66.4 out of 100** falls below the target of 75. It examines 285 outlines across 14 areas plus the street network and terrain. See the [sampling protocol](atlas/docs/fidelity.md), [independent aerial review](atlas/docs/fidelity-aerial.md), [source notes](SOURCES.md) and [browser test method](atlas/docs/bench.md). The 7,915 registered outlines include 6,801 municipal and 1,114 buffer records. A record can describe a wing, garage or several businesses. The audit cannot certify current property appearance, lighting or experiential quality.

## Rebuild from a clean checkout

Use Node 24, npm, Linux x86-64, g++ with C++17 and the [pinned official Blender 5.3.1](atlas/docs/blender.md). The installer verifies the archive. Run these commands at the repository root.

```sh
sh atlas/author/blender-install.sh .cache
export BLENDER="$PWD/.cache/blender-5.3.1-linux-x64/blender"
npm ci --ignore-scripts --no-audit
npm run check
npm run browser
python3 atlas/tests/fidelity.py
```

With the Blender binary and dependency cache present, use `npm ci --offline --ignore-scripts --no-audit`. The build, geometry checks, game and standard audit need no external services. The browser check needs a local Chromium binary at `/usr/bin/chromium` or `CHROMIUM`. The optional reference resurvey and WebKit runs have separate prerequisites in the audit and browser guides.

* `npm run build` reads the saved scenes with automatic script execution disabled. It bakes sunlight, builds both packs and bundles the web application. It writes a static root `dist/` and an equivalent `atlas/dist/` for tests. Serve the complete directory at an HTTPS origin or localhost with WebGL 2, module workers and gzip streams available. File URLs cannot load the level workers.
* `npm test` runs the Node checks. `npm run verify` decodes all packed geometry and checks the complete file inventory and level references. `npm run check` performs all three steps. `npm run browser` exercises the game, both level changes, cameras and lighting through Chromium. Set `TOUCH=1` to use the small touch viewport.
* `node build.mjs --web` repackages unchanged exported geometry after a JavaScript or CSS edit. Build again from Blender whenever authoring code or scenes change. `node build.mjs --pilot` is exclusively for the central 25-cell art test and replaces the local geometry cache. It never replaces root dist. Run the full build before release.
* Read [release and rollback](atlas/docs/release.md) before packaging. A build records its source commit, Blender version, catalog and SHA-256 inventory in `release.json`. A Git archive can be built with `RELEASE_SOURCE` set to its original full commit.

## Build on the world

| Need | Entry point |
|---|---|
| Add a city or game | [Engine and level contracts](atlas/docs/runtime.md), [game interface](atlas/game/explore.js), [Port Aurora source](atlas/author/harbor.py) |
| Author models | [Artist handoff v1](atlas/docs/artist.md), [toolchain comparison](atlas/docs/blender.md), [geometry format](atlas/docs/geometry.md) |
| Understand the new artwork | [Architecture](atlas/docs/streets.md), [canopy](atlas/docs/canopy.md), [street edges](atlas/docs/verges.md) |
| Change travel, audio or collisions | [Navigation and controls](atlas/docs/exploration.md) |
| Review evidence | [Canton data](cities/canton), [rights](SOURCES.md), [benchmark procedure](atlas/docs/bench.md) |

The active application lives in `atlas/`. The repository also retains the v22 study archive and shared source assets. The new build reads the approved character GLB, credits and deterministic surface noise from `src/`. Earlier runtime modules, tests and root authoring recipes describe the historical renderer. To reproduce that version use the [unaltered v22 checkout](https://github.com/matthewcook0485/matt-cook-land/tree/45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4) with its original instructions and Blender 4.3.2. Leave archived sources unchanged when editing a new level.
