# Canton driveways and front walks

The 2025 [USDA NAIP aerial mosaic](NAIP.md) shows strips of pavement in many yards. The street renderer follows those strips when it can distinguish their edges. The material affects footsteps, vehicle response and where the game can place plants and street furniture. The street textures follow the same ground mesh as the player.

## Reading the evidence

The generator projects detected front walls onto the nearest aligned street in the game grid. It samples the RGB mosaic on a half-metre grid perpendicular to that street. The underlying pixel spacing is 0.75 m. Resampling gives a convenient spacing for fitting and does not improve the source resolution.

The first pass looks for connected, relatively neutral strips extending through the curb and house halves of the yard. A candidate has to stand out against the ground on both sides. The narrow-walk pass also looks for a bright ridge between darker strips. The generator rejects mapped roof, park, parking, rail, water and sports areas. A visible run beside a house can continue toward the rear of the lot. The game shortens or drops runs in conflict with streets, alleys, existing driveways, obstacles and building outlines. Surveyed doors and dedicated models retain their own openings. Clear turf can veto a previously inferred garage or straight walk. Shade alone cannot trigger that veto.

Width and median brightness inform the garage door, the apron and its surface color. These are estimates. Overhead imagery cannot establish a door's appearance, the surface composition or which house owns a shared drive. Curved approaches, gravel, dark pavement, trees, parked cars and shadows are sources of error. Existing inferred entrances remain in use where the evidence is inconclusive. No records count toward the street-level photo survey.

## Rebuilding and checking

Run `python3 build-driveways.py` from the repository root with Pillow, NumPy and Node 24 available. It calls `drive-sources.mjs` and regenerates `dist/drive-fits.js`. That table stores decimetres for compactness. Its four groups are inferred garage placements or vetoes, world-space side strips, inferred walks and open-lawn checks. A household can occur in more than one group. Runtime checks take precedence, so the table sizes are not counts of visible drives.

Run `node test-driveways.mjs --aerial` with `@napi-rs/canvas`. It builds the terrain, checks thresholds and clearances, samples the in-game ground material and exercises the worker data transfer and painter at four resolutions. The optional aerial comparison samples the center of each fitted drive and both adjacent strips. For a pre-existing inferred garage that moved over one metre, it compares 13 points on the new apron with 13 at the former door offset using the same bearing and distance.

On the December 19 test with 81 such garage pairs, 447 of 1,053 samples at the old offsets had a grass-like color. One sample at the fitted offsets met the same criterion. This measures consistency with the source used for fitting. It does not provide an independent survey or establish a positional error bound. Subsequent additions to the photo register, street geometry or collision model can change these counts.
