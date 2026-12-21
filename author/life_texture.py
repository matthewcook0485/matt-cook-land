"""Draw an original broadleaf spray from seed, for Blender and WebGL.

No sampled photo or external input. Different pigment on each side of each
leaf suggests curled blades. Dark inner boughs are drawn first, leaving gaps
between clusters for the world behind them. Run with Python 3.12 / Pillow 13.
"""
from math import cos, sin, tau
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw


def spray(path):
    rng = Random(37592)
    u = rng.uniform
    size, aa = 768, 3
    span = size * aa
    image = Image.new('RGBA', (span, span), (160, 169, 158, 0))
    draw = ImageDraw.Draw(image)

    def mark(length, angle):
        return length * complex(cos(angle), -sin(angle))

    def pt(v):
        return ((v.real + 1) * span / 2, (v.imag + 1) * span / 2)

    def leaf(p, a, length, light, warm):
        long = mark(length, a)
        cross = long * 1j * u(.11, .32)
        mid = p + long * u(.40, .57)
        tone = light + u(-32, 33)
        turn = u(-20, 23)
        for side in (-1, 1):
            edge = mid + side * cross
            tip = p + long
            shape = (p, edge - .24*long - .23*side*cross,
                     edge, edge + .18*long - .21*side*cross, tip)
            value = max(58, min(250, int(tone + side * turn)))
            # Cool older foliage and warmer, sun-bleached upper surfaces.
            rgb = (min(255, value+warm), value, max(39, value-warm))
            draw.polygon([pt(v) for v in shape], (*rgb, 255))

    for layer in range(4):
        # An uneven spread of short side shoots gives an irregular silhouette
        # without projecting a star or disk when a whole card is in view.
        n = (17, 15, 10, 6)[layer]
        for j in range(n):
            angle = tau * (j + u(-.4, .4)) / n + layer * 1.307
            extent = (u(.56, .724) - layer*.042 + .112*sin(5*angle) - .052*cos(7*angle) if layer < 3 else u(.18,.29))
            p = mark(u(.01, .09), angle)
            elbow = mark((.44 if layer<3 else .13)*extent, angle + u(-.35,.35))
            tip = mark(extent, angle)
            wood = (106, 87, 61, 255)
            draw.line((pt(p), pt(elbow), pt(tip)), wood, width=2*aa)
            shade = 124 + min(2,layer) * 31 + u(-17, 18)
            for k in range(11):
                p = elbow + (tip-elbow)*(k-1)/11
                a = angle + (-1 if k%2 else 1) * u(.48,1.87)
                end = p + mark(u(.097,.184),a)
                draw.line((pt(p), pt(end)), (118,108,81,255), width=aa)
                warm = int(u(-9,12) + layer*3 - end.imag*8)
                light = shade - 26*end.imag + u(-11,33)
                for i in range(17):
                    loc = p + (end-p)*(i/17)
                    direction = a + (-1 if i%2 else 1) * u(.24,1.75)
                    leaf(loc, direction, u(.031,.074), light + i*.96, warm)
    image = image.resize((size,size), Image.Resampling.LANCZOS)
    image.save(path, quality=86, method=6)


if __name__ == '__main__':
    spray(Path(__file__).resolve().parents[1] / 'cities/canton/life.webp')
