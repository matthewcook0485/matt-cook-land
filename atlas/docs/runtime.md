# Runtime and level boundary · atlas/1

[Application](../main.js) · [Manifest checks](../engine/contract.js) · [Renderer](../engine/view.js) · [Simulation](../game/navigation.js) · [Builder](../build.mjs)

An HTTPS static origin serves a local catalog, content-addressed assets, the game and a module worker. Build-time code imports the approved city inputs. The browser cannot regenerate meshes from GIS. All asset URLs are relative, with expected lengths and SHA-256 values in the package. The worker checks compressed byte length, the digest where Web Crypto is available, the expansion limit and the GEO1 structure. Standard images use the browser texture loader. The independent package verifier checks those bytes before publication too.

## Loading another city

1. Supply an editable Blender pack and an authoring function that yields navigation JSON and a signed 16-bit little-endian height buffer. The [Port Aurora authoring script](../author/harbor.py), [fixture navigation](../game/nav-build.mjs) and [static format](geometry.md) demonstrate the contract. Geometry, drivable segments, collision outlines, water, mapped places and sound zones are separately reviewable.
2. Register the pack with the offline builder. Provide a unique lowercase ID, title, local coordinate frame and source notes. Reuse approved shared textures and prototypes or add reviewed replacements. Rebuild and validate. The renderer has no embedded Canton place list or asset path. The game also accepts a conforming external build registered in the local catalog.
3. Each `levels.json` record names one packed manifest by ID and digest. Each manifest carries a metre frame, CRS, origin, vertical reference, circular extent, initial east/north/heading, provenance, shared materials, animated character, detail and vehicle assets, model registry, tile bounds and references to the navigation, entity and elevation streams. Stable entity keys are scoped to the city. The entity sidecar indexes outline-to-cell assignments, source checksums, landmark IDs, street IDs and sound zones for future features without loading them on every trip.
4. Use the map to switch, or open `/?level=harbor`. A level change cancels the previous request, stops its worker, releases the Babylon scene and glTF containers, resets the charts and audio mix, then starts a fresh simulation. The engine and deterministic material grain are reusable. Saved poses and graphics use separate browser keys for each city. Returning to a city starts at its designated origin unless the visitor restores a view.

Canton uses a WGS84 azimuthal equidistant frame centered on longitude −90.034846°, latitude 40.556415°. The authored frame is east, north, up. The right-handed Babylon scene uses east, up, negative north. Facing angles increase clockwise from north. Port Aurora uses local metres with its own quay datum. Schema 1 uses a 240 m square grid centered on integer multiples of 240. The lower cell edge is inclusive on both axes. The [geometry checks](../tests/geometry.mjs) traverse both streams and check stable primary ownership.

## Traversal

A position, speed and heading change updates the queue. Up to four seconds of look-ahead, bounded to 120 m forward and 50 m behind, raises the priority of approaching cells. Shared prototypes inherit priority from dependent cells. A small set of worker requests overlaps network, bounded decompression and typed-array decoding. The main thread paces uploads and rejects stale results. Camera position, visual LOD and collision use different data. If the actual ground cell is still cold, movement waits for it. Retry backoff and a visible reload path cover missing local resources.

| View | Far | Middle | Near | Retention threshold |
|---|---:|---:|---:|---:|
| Economy or software adaptive | 252 m | 104 m | 61 m | 44 MB |
| Hardware adaptive | 360 m | 160 m | 77 m | 65 MB |
| High | 570 m | 234 m | 104 m | 106 MB |

These are spatial radii and soft thresholds on decoded vertex, color and transform buffers. The 22 m retention band is available only below the threshold. Active tiles and models can exceed it. Textures, driver copies, browser overhead and transient decode buffers are additional costs. The [browser report](bench.md) measures observed process memory independently. Hardware performance and mobile thermal behavior need physical-device tests.

## Drawing

One Babylon scene owns a right-handed camera, lights, fog, glTF PBR assets, spatial batches and thin instances. The avatar has Idle, Walk and Run clips. The static city uses custom Babylon shader materials. A four-sheet cache samples offline sun depth from actual exported meshes, including cutout crowns. A local occlusion field darkens contact edges. The player receives a projected ground silhouette. These approximations omit real-time reflections, multiple shadow bounces and accurate articulated shadows. Dusk changes the light palette and emissions with the same baked light direction.

Opaque geometry draws near to far. Area-sorted submeshes let the renderer drop subpixel detail without retransmitting an entire house. Broadleaf trees, vehicles and trim share prototypes. The near shader uses world-aligned diffuse and normal detail, mortar, joints, atmospheric perspective and specular response. Its simpler moving and distant variant reduces texture traffic. The horizon profile derives from the level elevation, water triangles and tree placements. It projects the surrounding terrain and crowns into a small angular texture, sampled by sky, haze and wave reflections. It approximates distant views and is never collision geometry.

The baseline is WebGL 2. No measured hardware result favored a second WebGPU pipeline in this environment. Adaptive rendering accounts for frame time and reduces the pixel budget while traveling under load. High retains more detail at the cost of frame time. A software rasterizer can skip identical stationary views, so stationary frame counts are not an estimate of travel performance. The same application handles touch, keyboard and pointer inputs. Browser emulation cannot establish iPhone delivery or frame pacing.
