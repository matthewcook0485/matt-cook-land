"""Generate an original cutout of a summer oak for crossed tree cards.
Coordinates below are pixel units in a 1024-square canvas. Height is y-up.
Regenerate with Python 3, NumPy, SciPy and Pillow.
"""
from pathlib import Path
from math import sin, cos, pi, sqrt, atan2

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, maximum_filter

rng = np.random.default_rng(8017)
rand = rng.uniform
normal = rng.normal
N = 1024
img = Image.new("RGBA", (N, N))
pen = ImageDraw.Draw(img)
growth = []


def point(x, y):
    return round(x), N - 1 - round(y)


def limb(a, b, w, end, depth):
    x, y = a
    u, v = b
    t = atan2(v-y, u-x)
    dx, dy = -sin(t), cos(t)
    c = 63 + depth * 5
    if w >= 3:
        pen.ellipse((*point(x-w*.96, y+w*.96), *point(x+w*.96, y-w*.96)),
                    (int(c), int(c-8), int(c-17), 255))
    for scale, level in ((1.0, -20), (.79, -10), (.64, 0), (.47, 6), (.21, 14)):
        rgba = (int(c + level + 7), int(c + level), int(c + level - 8), 255)
        k, l = -scale, .97 if scale == 1 else .62
        pen.polygon([point(x + dx*w*k, y + dy*w*k),
                     point(x + dx*w*l, y + dy*w*l),
                     point(u + dx*end*l, v + dy*end*l),
                     point(u + dx*end*k, v + dy*end*k)], rgba)



def spray(start, angle, length, radius, level, depth):
    # Branch path with elbow bends, independently angled forks and thinning twigs.
    x, y = start
    count = max(3, int(length / 13))
    bend = rand(-.4, .4)
    for j in range(count):
        t = (j + .5) / count
        heading = angle + bend*(t - .5) + normal(0, .125)
        u = x + cos(heading) * length/count
        v = y + sin(heading) * length/count
        r0 = radius*(1-.28*j/count)
        limb((x, y), (u, v), r0, radius*(1-.28*(j+1)/count), depth)
        if level < 2 and j == 1:
            growth.append((u, v, depth, rand(18, 30)))
        x, y = u, v
    if level == 0:
        growth.append((x, y, depth, rand(28, 57)))
        return
    for side in (-1, 1):
        turn = rand(.29, .92) * side
        h = angle*.85 + pi/2*.15 + turn
        spray((x, y), h, length*rand(.57, .78), radius*rand(.49, .69),
              level-1, depth + normal(0, .46))


# Central stem with a flared foot and a broad, irregular crown.
path = [(512, -3, 41), (512, 14, 29), (514, 39, 24), (512, 102, 22),
        (508, 143, 20), (508, 188, 19), (516, 230, 17), (512, 269, 15),
        (504, 315, 14), (496, 340, 13), (497, 395, 11), (504, 426, 10)]
for (x, y, w), (u, v, t) in zip(path, path[1:]):
    limb((x, y), (u, v), w, t, 0)
for j, angle, length, width, z in [
    (5, 147, 162, 11, -.4), (6, 24, 165, 10, .4), (7, 92, 149, 9, .75),
    (8, 40, 158, 11, -.6), (9, 136, 167, 10, .6), (10, 66, 154, 9, .1),
    (11, 103, 172, 11, -.7), (11, 87, 173, 7, .4), (10, 118, 158, 8, -.2),
    (8, 73, 116, 6, 1.8), (7, 132, 119, 6, 1.5), (6, 48, 127, 6, 1.35),
]:
    spray(path[j][:2], angle*pi/180, length, width, 4, z)

# Smaller lateral limbs break up the lower silhouette under the main crown.
for x, y, angle, length, z in [
    (252, 281, 125, 71, .35), (371, 277, 144, 64, 1.15),
    (667, 291, 53, 61, .7), (717, 307, 37, 61, 1.1),
    (511, 241, 78, 89, 1.4), (511, 312, 102, 82, 1.6),
]:
    spray((x, y), angle*pi/180, length, 4.6, 2, z)

# Clusters have sunlit tips, shaded cores and a loose outer spray.
for x, y, z, r in sorted(growth, key=lambda point: point[2]):
    height = (y-220)/650
    exposure = 9*height + 4*z + normal(0, 7)
    for _ in range(round(r*.76)):
        a = rand(0, 2*pi)
        k = sqrt(rand(0, 1))
        u = x + r*k*cos(a)
        v = y + .84*r*k*sin(a)
        tip = k * (sin(a)*.82 - cos(a)*.42)
        lit = exposure + 32*tip + normal(0, 7)
        dr = rand(.2, .53)*r
        count = round(dr*2.3)
        for i in range(count):
            b = rand(0, 2*pi)
            s = dr*sqrt(rand(0, 1))
            px, py = u+s*cos(b), v+s*sin(b)
            extent = rand(1.8, 5.4)
            h = a + normal(0, 1.6)
            ax, ay = cos(h)*extent, sin(h)*extent
            light = lit + normal(0, 13) + 9*sin(b)
            color = (max(15, int(60 + 1.19*light)),
                     max(30, int(85 + 1.16*light)), max(10, int(30 + .47*light)), 255)
            pen.polygon([point(px+ax, py+ay), point(px-ay*.57, py+ax*.57),
                         point(px-ax, py-ay), point(px+ay*.57, py-ax*.57)], color)

pixels = np.asarray(img, dtype='f4').copy()
alpha = pixels[:, :, 3]/255
# Transmitted light and narrow highlights from breaks in the overhead foliage.
ambient = gaussian_filter(alpha, 11)
broad = gaussian_filter(alpha, 40)
rim = np.roll(ambient, (15, -9), axis=(0, 1))
luma = (1 - rim)*30 + (1 - broad)*18 - 8
bg = (np.indices((N, N))[0] > 834) & (np.abs(np.indices((N, N))[1]-512) < 70)
luma[bg] = 0
pixels[:, :, :3] += luma[..., None] * [1.17, 1, .45]
striation = gaussian_filter(normal(0, 1, size=(N, N)), [9, .68])
grain = normal(0, 5, (N, N))
bark = (pixels[:, :, 1] <= pixels[:, :, 0]) & (alpha > 0)
pixels[bark, :3] += striation[bark, None]*54 + grain[bark, None]
# Dilate RGB under the alpha mask to avoid black edge fringes in mipmaps.
for c in range(3):
    channel = pixels[:, :, c]
    channel[alpha == 0] = 0
    channel[alpha == 0] = maximum_filter(channel, size=9)[alpha == 0]
pixels[:, :, 3] = 255*gaussian_filter(alpha, .4)
tree = Image.fromarray(np.clip(pixels, 0, 255).astype('uint8'))
out = Path(__file__).resolve().parents[1] / 'public/art/oak.webp'
tree.save(out, quality=86, method=6, exact=True)
