# Canton, Illinois — open-world explorer

Walk or fly through the whole municipality of Canton, IL (about 9.8 km × 7.7 km) in a
desktop or mobile browser. It streams **Google Photorealistic 3D Tiles** (real photogrammetry) through
[`3d-tiles-renderer`](https://github.com/NASA-AMMOS/3DTilesRendererJS) on Three.js/WebGL2, so the entire
town is reachable and nothing is baked into the repository.

Exploration only: no traffic, missions or NPCs. Walking collides with the streamed geometry (walls, ground,
steps); flying keeps a minimum altitude and stops at walls.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle in dist/
```

Node 24 or newer. On first launch choose a source:

| Source | Needs | Quality |
| --- | --- | --- |
| **Google Photorealistic 3D Tiles** | A Google Maps Platform API key with the **Map Tiles API** enabled and billing on | Best: textured photogrammetry |
| **Cesium ion · Google Photorealistic** | A free Cesium ion token with access to asset `2275207` | Same imagery via ion |
| **Open aerial** | Nothing | USGS aerial imagery over AWS terrain tiles; no buildings, so it looks like a satellite map |

Keys live only in the browser (`sessionStorage`, or `localStorage` if you tick *Remember*), are sent only to
Google or Cesium, and never appear in the URL. **Menu → Forget saved keys** clears them. Restrict the Google
key to your site's address (HTTP referrers) in the Cloud console. For a private deployment you can bake keys in
with `VITE_GOOGLE_MAPS_API_KEY` / `VITE_ION_TOKEN` (see `.env.example`); anything built into a public bundle is
visible to visitors, so only do that with a referrer-restricted key.

## Controls

| | Desktop | Touch |
| --- | --- | --- |
| Move / look | `W A S D` + mouse (click to capture) | left thumb moves, right thumb looks |
| Sprint / jump / descend | `Shift` / `Space` / `C` | on-screen buttons |
| Walk ↔ fly | `F` | top button |
| Overview / city tour | `O` / `T` | menu |
| Street View here | `V` | menu |
| Menu, minimap zoom | `Tab`, `M` | menu, tap minimap |

The menu also has a street search (266 named streets), time of day (open-aerial source), field of view,
quality and a performance overlay.

## Street View

Google does not permit scraping Street View imagery, so the game does not copy it into the world. Instead
**Street View here** opens Google's own panorama at your exact position and heading: embedded in-page when you
use a Google key (Maps Embed API), otherwise as a keyless link to Google Maps.

## Performance

* Tiles stream by screen-space error, so the whole town can be seen from the overview while only nearby
  detail is loaded. Draco/KTX2 decoding runs in workers.
* Quality level (Low → Ultra) is chosen from device class and memory and sets tile detail, cache size and
  download concurrency. The default *Auto* adds a frame-time governor that first lowers render resolution (down
  to 50 %), then tile detail, and restores both only after sustained headroom.
* Mobile uses smaller caches, unloads tiles aggressively and skips mipmaps.
* The shipped bundle is about 1.2 MB of JavaScript (≈340 KB gzip) plus the decoders; all city data is streamed.

## Honest limits

* **Photorealism comes from Google's tiles, not from this code.** Canton is a small town; Google's coverage
  there is photogrammetry from aerial imagery, which is detailed from the air and softer at street level
  (flat facades, melted trees and vehicles). It is not GTA V-class modelled art, and this project does not claim
  to be.
* **What has been verified.** Type-checking, unit tests, and an end-to-end suite in headless Chrome
  (`npm run test:e2e`) that runs the real bundle against *mocked* Google, Terrarium and USGS services: key flow,
  tile streaming through the auth plugin, ground calibration, walking, wall collision, jumping, flying,
  Street View URLs, bad-key handling, the keyless source and touch controls. The mock uses SwiftShader (software
  WebGL), so there are no real frame-rate measurements.
* **What has not been verified.** The real Google tile coverage and look of Canton, real-device frame rates, and
  the USGS imagery's maximum zoom for Canton were not checkable without network access and a key.
* The street names come from the OpenStreetMap-derived road data kept from the earlier version of this
  repository; landmarks beyond the central park are not hard-coded.

## Attribution and terms

Using Google tiles requires keeping Google's attribution visible (the credits line shows what the tileset
reports) and following the [Map Tiles API policies](https://developers.google.com/maps/documentation/tile/policies),
including showing the Google logo where your product's terms require it. Open mode credits the USGS National
Map, AWS Terrain Tiles (USGS 3DEP, SRTM, and others) and OpenStreetMap contributors (ODbL) for street names.

## Development

```
src/world.ts     tile sources, frame placement, ground/wall probes
src/player.ts    walk/fly physics against a Terrain interface, scripted tour flights
src/quality.ts   quality levels and the frame-time governor
src/main.ts      boot, render loop, height calibration
tests/unit       node:test (npm test)
tests/e2e        headless-Chrome suite with mocked services (npm run test:e2e)
tools            street extraction and decoder copy scripts
```

The previous low-poly GIS-compiler/driving game is preserved in git history at commit `ba4adac`.

MIT licensed.
