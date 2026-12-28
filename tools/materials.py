"""Original tileable sRGB surfaces for Matt Cook Land.

Regenerate with python tools/materials.py using NumPy, SciPy and Pillow.
All detail is synthetic. No bitmap sources or externally downloaded textures.
Row-major tiles, top-left origin. One period per tile, no border padding.
The suggested UV scale is in metres per period.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

N = 512
rng = np.random.default_rng(9150)
y, x = np.indices((N, N), dtype="f4")
x += .5
y += .5
tau = np.pi * 2
period_m = (2., 2.4, 2.4, 4., 5., 4., 1.4, 1.6, 3.2, 3.2, 1.6, 1.6, 6., 2.4, 2.8, 2.)


def mix(a, b, t):
    t = np.asarray(t)[..., None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t


def rgb(c, detail):
    return c + np.asarray(detail)[..., None]


def clip(t):
    return np.clip(t, 0, 1)


def noise(nx=N, ny=None):
    """Periodic lattice noise with a choice of grain direction."""
    ny = nx if ny is None else ny
    raw = rng.standard_normal((ny, nx), dtype=np.float32)
    if nx == ny == N:
        return raw
    return map_coordinates(raw, [y * ny/N, x * nx/N], mode="grid-wrap", order=3)


def field(*weights):
    return sum(w * noise(i) for i, w in weights)


def cells(count, sx=1, sy=1, wobble=0):
    """Return IDs and a proxy for distance to a broken stone's border."""
    sites = rng.random((count, 2))*[N*sx, N*sy]
    points = np.stack([(x + noise(110)*wobble) % N * sx,
                       (y + noise(110)*wobble) % N * sy], axis=-1)
    d, ids = cKDTree(sites, boxsize=[N*sx, N*sy]).query(points, 2)
    return ids[:, :, 0], d[:, :, 1] - d[:, :, 0]


def siding():
    # Narrow painted courses, rolled lower edge, and subdued wood fibres.
    v = (y + .16*noise(6, 30)) % 32
    d = 4 - .29*v - 49*np.exp(-v/2.4) + 9*np.exp(-(v-30)**2)
    d += noise(12, 500)*2.6 + noise(11)*1.4 + noise()*1.3
    return rgb([234, 232, 225], d)


def masonry(mode):
    nx, ny, mortar, colors = {
        "clay": (12, 36, [181, 169, 149], [[141, 69, 50], [179, 99, 73], [156, 75, 56], [166, 85, 62], [127, 69, 56]]),
        "cream": (12, 36, [164, 152, 131], [[208, 178, 136], [221, 198, 159], [195, 173, 139], [218, 192, 148]]),
        "stone": (5, 12, [136, 129, 117], [[205, 192, 166], [187, 172, 146], [206, 187, 161], [190, 174, 150]]),
    }[mode]
    stone = mode == "stone"
    rough = .68 if stone else .32
    row = (y + rough*noise(130)) * ny/N % ny
    v = (row % 1) * N/ny
    col = (x + rough*noise(174)) * nx/N + .5*(row.astype(int) % 2)
    col %= nx
    u = (col % 1) * N/nx
    ids = row.astype(int)*nx + col.astype(int) % nx
    tones = np.array(colors)[rng.integers(len(colors), size=nx*ny)]
    block = tones[ids]
    edge = np.minimum.reduce([u, v, N/nx-u, N/ny-v])
    grain = field((24, 3), (96, 5), (228, 5), (512, 6))
    if stone:
        grain += noise(18, 155)*4 + np.minimum(0, noise(230) + .72)*19
    else:
        grain += noise(55, 200)*4 + np.minimum(0, noise(200) + .78)*13
    border = 1.65 if stone else .95
    grout = rgb(mortar, noise()*8 - 26*clip(edge - border + .9))
    # Slight recess at each join, without a global lighting direction.
    body = rgb(block, grain + 7*np.exp(-((v - border - 1)/.95)**2))
    return rgb(mix(grout, body, clip(edge - border + .4)), noise(6)*4)


def shingles():
    v = y % 32
    row = (y//32).astype(int)
    u = (x + 32*(row % 2)) % 64
    col = ((x + 32*(row % 2))//64).astype(int) % 8
    base = np.array([[70, 70, 72], [75, 77, 78], [68, 67, 65],
                     [83, 82, 80], [77, 75, 72], [74, 75, 76]])
    shingle = base[rng.integers(len(base), size=(16, 8))[row, col]]
    grain = field((26, 3), (83, 3), (258, 7), (512, 11))
    d = -32*np.exp(-v/3.2) + 11*np.exp((v-32)/1.2)
    d += 4*np.where(v > 17 + noise(20)*2, 1, -1)
    d -= 26*clip(1.7-np.minimum(u, 64-u))
    return rgb(shingle, d + grain)


def concrete():
    v = field((4, 4.8), (15, 4), (35, 3), (100, 4), (220, 3), (512, 6))
    v += np.minimum(0, noise(240) + 1.2)*23 + noise(9, 300)*1.5
    return rgb([176, 170, 159], v)


def pavement():
    # Restrained aggregate and interrupted fine fissures.
    _, border = cells(24, wobble=1.15)
    cracks = clip(1.6-border*.7)*clip(noise(7)*1.9)
    d = field((4, 4), (13, 3.5), (55, 2.8), (170, 6), (512, 12))
    d += np.maximum(0, noise(310) - 1.15)*17 - 24*cracks
    return rgb([76, 76, 77], d)


def strokes(base, count, colors, size, spread, grass=False):
    """Overlapping blades or leaves. Copy every stroke across each crossed edge."""
    img = Image.fromarray(np.clip(base, 0, 255).astype('uint8'))
    draw = ImageDraw.Draw(img)
    centers = rng.uniform(0, N, size=(count, 2))
    angles = rng.uniform(-np.pi, np.pi, count)
    if grass:
        angles = angles*.33 - np.pi*.5
    lengths = rng.uniform(size*.45, size, count)
    a = np.cos(angles)*lengths
    b = np.sin(angles)*lengths
    tint = rng.integers(len(colors), size=count)
    for i, (cx, cy) in enumerate(centers):
        u, v = a[i], b[i]
        xs = (0, N) if cx < size else (0, -N) if cx > N-size else (0,)
        ys = (0, N) if cy < size else (0, -N) if cy > N-size else (0,)
        c = colors[tint[i]]
        for ox in xs:
            for oy in ys:
                xx = cx + ox
                yy = cy + oy
                if grass:
                    draw.line((xx, yy, xx+u, yy+v), c)
                else:
                    draw.polygon([(xx-u, yy-v), (xx-v*spread, yy+u*spread),
                                  (xx+u, yy+v), (xx+v*spread, yy-u*spread)], c)
    return np.asarray(img, dtype="f4")


def lawn():
    base = rgb([101, 121, 66], noise()*10)
    blades = strokes(base, 78000, [(106, 130, 66), (88, 108, 51), (146, 151, 80),
                                  (76, 96, 42), (119, 135, 67)], 5, 0, True)
    lawn = gaussian_filter(blades, [.48, .48, 0], mode="wrap")
    v = field((6, 6), (19, 5), (50, 6), (190, 6))
    return rgb(lawn, v) + noise(9)[..., None]*[6, 1, 0]


def bark():
    shift = noise(12, 4)*3.7 + noise(48, 15)*1.7
    wave = map_coordinates(noise(75, 10), [y, x+shift], mode="grid-wrap")
    cracks = np.minimum(wave+.18, 0)*24 - 13*clip((-wave-.55)*4)
    grain = noise(115, 29)*11 + noise(215, 42)*9 + noise()*6
    return rgb([107, 89, 71], grain + cracks + noise(24, 6)*8)


def pebbles():
    ids, border = cells(10900, wobble=.44)
    palette = np.array([[141, 133, 119], [161, 148, 124], [155, 151, 143],
                        [183, 172, 155], [124, 121, 117], [177, 174, 164]])
    rock = palette[rng.integers(len(palette), size=10900)[ids]]
    return rgb(rock, noise()*10 + noise(12)*4 - 37*np.exp(-border/1.65))


def zinc():
    u = x % 64
    d = (4*np.cos(tau*u/64) - 50*np.exp(-u/2) + 24*np.exp(-((u-62)/2)**2)
         - 12*np.exp(-((u-18)/1.2)**2) - 12*np.exp(-((u-45)/1.2)**2))
    return rgb([179, 181, 181], d + noise(90, 5)*2 + noise(155)*3 + noise()*3)


def glass():
    # Anonymous venetian blinds under softly mottled blue-grey reflections.
    t = (y % 8)/8
    blinds = 12*np.exp(-t*4) - 6*t - 8*clip(2.1-np.abs((x % 256) - 50))
    horizon = np.cos(tau*y/N) + noise(8)*.09 + noise(56)*.04
    trees = rgb([27, 44, 44], noise(6)*6 + noise(28)*2.5)
    sky = rgb([62, 87, 101], noise(4)*5 + noise(12)*2)
    return rgb(mix(trees, sky, clip(horizon + .48)), blinds + noise()*.8)


def wood():
    u = x % 64
    warp = noise(11, 4)*2 + noise(23, 6)*.62
    grain = map_coordinates(noise(230, 12), [y, x+warp], mode="grid-wrap")
    board = rng.standard_normal(8)[(x//64).astype(int)]*6
    groove = -47*np.exp(-u/1.9) + 16*np.exp((u-64)/1.5)
    return rgb([106, 75, 53], grain*6 + board + groove + noise(48, 4)*8 + noise()*4)


def water():
    facets = noise(24, 160) + .6*noise(48, 290) + .55*noise(11, 39)
    d = facets*7 + np.maximum(facets-1.55, 0)*36 + noise(4)*4
    return rgb([53, 98, 106], d)


def leaves():
    b = rgb([47, 73, 31], noise(40)*12)
    c = strokes(b, 18000, [(54, 77, 31), (43, 68, 26), (76, 100, 38),
                           (75, 94, 39), (88, 115, 49)], 10, .56)
    c = strokes(c, 14000, [(59, 82, 33), (68, 92, 38), (47, 74, 29),
                           (118, 141, 60), (86, 110, 43)], 6.4, .53)
    return rgb(c, noise(11)*11 + noise(27)*8 + noise()*4)


def plaster():
    return rgb([239, 236, 228], noise(12)*1.4 + noise(190)*3 + noise()*6)


if __name__ == '__main__':
    result = Image.new('RGB', (4*N, 4*N))
    for index, generate in enumerate([
        siding, lambda: masonry('clay'), shingles, concrete,
        pavement, lawn, bark, pebbles,
        lambda: masonry('stone'), zinc, glass, wood,
        water, lambda: masonry('cream'), leaves, plaster,
    ]):
        # Offset the periodic seams of siding, courses and panel joints away
        # from tile edges. This protects the dark and bright bevel strips
        # from vanishing when a renderer insets the UVs for bilinear filtering.
        pixels = np.roll(generate(), shift=(11, 9), axis=(0, 1))
        tile = Image.fromarray(np.clip(pixels, 0, 255).astype('uint8'))
        result.paste(tile, (index % 4*N, index//4*N))
    dest = Path(__file__).resolve().parents[1] / 'public/art/surfaces.jpg'
    dest.parent.mkdir(parents=True, exist_ok=True)
    result.save(dest, quality=88, subsampling=0, optimize=True)
