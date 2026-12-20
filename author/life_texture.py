"""Generate an original silver-leaf cutout. Run with Pillow 13.0.0.

The packed texture is checked in as authoring input. Multiplying a tree's
pigment by this neutral spray gives variation between and within its tufts.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw


def spray(path):
    rng = Random(37592)
    u = rng.uniform
    size, aa = 512, 3
    span = size * aa
    # Neutral fringe keeps bilinear interpolation from outlining leaf tips.
    image = Image.new("RGBA", (span, span), (165, 165, 165, 0))
    draw = ImageDraw.Draw(image)

    def mark(length, angle):
        return length * complex(cos(angle), -sin(angle))

    def pt(v):
        return ((v.real + 1) * span / 2, (v.imag + 1) * span / 2)

    def leaf(p, a, s, light):
        length = mark(s, a)
        axis = length * 1j * u(.09, .31)
        mid = p + length * u(.40, .66)
        tone = int(max(73, min(253, light + u(-25, 23))))
        for side in (-1, 1):
            rim = mid + side * axis
            # Slight asymmetry and a point at either end.
            shape = [p, rim - .29 * length - .31 * side * axis,
                     rim, rim + .21 * length - .18 * side * axis, p + length]
            value = max(60, min(255, tone + side * 12))
            draw.polygon([pt(v) for v in shape], (value, value, value, 255))
        draw.line((pt(p), pt(p + length * .83)), (tone, tone, tone, 255), width=aa)

    # Layer dark interior fans, then lighter first-year growth.
    for layer in range(3):
        twig_count = (28, 23, 19)[layer]
        for i in range(twig_count):
            angle = 2 * pi * (i + u(-.45, .45)) / twig_count + layer * 1.52
            width = .55 + .14 * sin(5 * angle) - .054 * cos(9 * angle + 1)
            start = mark(u(0, .2), angle - .25)
            base = mark(width * u(.32, .58), angle + u(-.5, .5))
            stem = mark(width * u(.84, 1.12), angle)
            draw.line((pt(start), pt(base), pt(stem)), (85, 74, 62, 255), width=3 * aa)
            shade = 120 + layer * 32 + u(-14, 20)
            for j in range(9):
                a = angle + (-1 if j % 2 else 1) * u(.35, 1.8)
                p = base + (stem - base) * (j / 9)
                end = p + mark(u(.08, .23), a)
                draw.line((pt(p), pt(end)), (111, 105, 76, 255), width=aa)
                light = shade - 16 * end.imag + u(-11, 31)
                for k in range(8):
                    loc = p + (end - p) * (k / 8)
                    direction = a + (-1 if k % 2 else 1) * u(.21, 1.55)
                    leaf(loc, direction, u(.054, .115), light)
    image = image.resize((size, size), Image.Resampling.LANCZOS)
    image.save(path, quality=89, method=6)


if __name__ == "__main__":
    spray(Path(__file__).resolve().parents[1] / "cities/canton/life.webp")
