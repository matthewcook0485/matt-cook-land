> Historical v16 notes. Interactive links lead to the [archived source](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/traffic-profile.md).

# Jones Park traffic rendering study

The test used the integrated Canton terrain and aligned street graph with the Babylon.js 8.56.2 headless engine. Each comparison ran 2,400 camera views at 704 × 464 pixels. They cover a full turn near the south walk, travel along the west and east sides of the park, then an elevated pass. The test isolates traffic, so building and street-furniture collision checks are excluded. These observations quantify rendering work. They cannot establish overall frame rate on a phone or desktop.

## Performance setting

| Mean per camera view | Prior version | Revised | Reduction |
|---|---:|---:|---:|
| Visible traffic batches including ground contact | 5.73 | 3.04 | 47% |
| Triangles submitted | 13,097 | 5,786 | 56% |
| Mesh vertices times instance count | 27,198 | 11,266 | 59% |
| Instance buffer update calls | 15.19 | 5.68 | 63% |
| Bytes passed for dynamic vertex updates | 12,618 | 1,810 | 86% |

The 95th percentile decreased from 24,389 to 12,937 triangles. A separate High comparison averaged 55,321 triangles before and 40,270 after. The simulation processed the same number of moving-car samples before and after, with 21,600 in Performance and 38,400 in High. JavaScript update times were small and variable, including runs where the median rose from 0.036 to 0.047 ms in Performance. No CPU speed or live frame-rate improvement is claimed from this test.

## What changed

- Each frame tests all six camera planes with space for bumpers, shadows and the roof. Parking and simulation remain active outside the view.
- Performance keeps the same close model through 19 m. Enlarging the view or zooming in also keeps the detailed body whenever its projected height exceeds 55 pixels.
- At smaller projected sizes the four vehicle outlines share one instanced draw. Their geometry still differs. Brakes, turn signals and rotating spokes remain functional. On hardware with fewer than 13 vertex attributes, the renderer retains the individual models.
- Parked vehicles reuse transforms. Unchanged instance groups skip buffer updates, and paint and animation uploads cover the active range.
- High retains the original close, middle and distant meshes, shaders and distance boundaries. Economy retains the same detail levels as before.

## Verification

The close geometry in all four styles on both detail settings had identical position, normal, texture coordinate, color and index arrays to the baseline. The shared shader compiled and linked under OpenGL ES. The four remaining distant shapes use identical index patterns with 276 triangles each. A separate check tested 1,440 view orientations, including portrait and landscape windows and a simulated 12-attribute fallback. Each view retained the vehicle in front and rejected its counterpart behind the camera.

[Enlarged views of the distant vehicles](https://github.com/matthewcook0485/matt-cook-land/blob/d2145707429c3a996506f121613af8501ac2f875/dist/reference/distant-traffic.jpg)
