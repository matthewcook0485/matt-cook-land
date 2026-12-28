// Local coordinates run right, up, out from each elevation. No baked photos.
import type { Context } from "./architecture.ts";
import type { Point, Structure } from "./geo.ts";
import earcut from "earcut";
import { register } from "./register.ts";
const coal = 0x302e30,
  trim = 0xfff8e9,
  buff = 0xffedd1,
  yellow = 0xffc321,
  bronze = 0x443730,
  cream = 0xfff8eb;
const west = Math.PI / 2,
  north = Math.PI,
  east = -west;
export function shop(row: Structure, { g, H, near, prop, sign }: Context) {
  const [id, X, Z, height, , p] = row,
    profile = register[id];
  if (!profile) return false;
  const [title, style, paint, dir] = profile;
  const hy = style === "market",
    mc = style === "arches",
    bk = style === "burger";
  const y = hy ? H(45, -1197) : mc ? H(43, -1080) : bk ? H(67, -245) : H(X, Z);
  function box(
    x: number,
    z: number,
    b: number,
    t: number,
    w: number,
    d: number,
    c: number,
    m = 15,
    a = 0,
  ) {
    g.box(x, y + (b + t) / 2, z, w, t - b, d, a, m, c);
  }
  function wall(x: number, z: number, a = 0) {
    const u = Math.cos(a),
      v = Math.sin(a);
    const pt = (s: number, h: number, r: number): Point => [
      x + u * s - v * r,
      y + h,
      z + v * s + u * r,
    ];
    function panel(
      s: number,
      b: number,
      t: number,
      w: number,
      r: number,
      d: number,
      c: number,
      m = 15,
    ) {
      if (
        d <= 0.083 &&
        r > 0.12 &&
        r < 0.68 &&
        (w < 0.11 || t - b < 0.11 || m === 15)
      ) {
        // Thin window joinery and graphic inlays sit flush on opaque backing.
        const l = s - w / 2,
          h = s + w / 2,
          front = r + d / 2;
        g.face(
          [pt(l, b, front), pt(h, b, front), pt(h, t, front), pt(l, t, front)],
          m,
          c,
        );
      } else g.box(...pt(s, (b + t) / 2, r), w, t - b, d, a, m, c);
    }
    function glass(
      s: number,
      w: number,
      b = 0.51,
      t = 3.08,
      r = 0.095,
      frame = coal,
      door = false,
    ) {
      panel(s, b - 0.08, t + 0.08, w + 0.13, r, 0.149, frame);
      // Keep a single reflection horizon on tall panes instead of wallpaper tiling.
      const pane = (lo: number, hi: number, c: number, k: number) => {
        g.face(
          [
            pt(s - w / 2, lo, r + 0.106),
            pt(s + w / 2, lo, r + 0.106),
            pt(s + w / 2, hi, r + 0.106),
            pt(s - w / 2, hi, r + 0.106),
          ],
          10,
          c,
          false,
          k,
          4.8,
          (b + t) / 2,
        );
      };
      pane(b, t - 0.51, door ? 0x8da79d : 0x97a9a6, 0.6);
      pane(t - 0.51, t, 0x696053, 0.71);
      if (!near) return;
      // Projected transom shade, warm blind ribbons and glazing decals.
      if (w > 2.21 && b < 1.14) {
        for (let j = 0; j < Math.floor(w / 1.3); j++) {
          const k = s - w * 0.5 + 0.631 + j * 1.32;
          panel(k, t - 0.317, t - 0.282, 0.579, r + 0.124, 0.018, 0xeace98);
          panel(k, t - 0.378, t - 0.366, 0.499, r + 0.123, 0.018, 0xb6946b);
        }
      }
      if (door) {
        panel(s + w * 0.26, b + 1.39, b + 1.73, 0.21, r + 0.135, 0.023, trim);
        for (let i = 0; i < 4; i++)
          panel(
            s + w * 0.26,
            b + 1.42 + i * 0.063,
            b + 1.44 + i * 0.063,
            0.16,
            r + 0.154,
            0.014,
            coal,
          );
      } else if ((mc || bk || hy) && w >= 3) {
        for (let j = 0; j < 2; j++) {
          const i = s - w * 0.392 + j * 0.47;
          panel(i, 1.17, 1.76, 0.425, r + 0.131, 0.024, j ? buff : 0xad2919);
          panel(i, 1.31, 1.54, 0.34, r + 0.15, 0.022, j ? 0xdf902a : 0xe1ba60);
          for (let k = 0; k < 2; k++)
            panel(
              i,
              1.61 + k * 0.058,
              1.635 + k * 0.058,
              0.29,
              r + 0.162,
              0.012,
              j ? bronze : trim,
            );
        }
      }
      const n = door ? 2 : Math.max(2, Math.round(w / 1.44));
      if (!door && w >= 3.2 && b <= 0.8) {
        panel(s, b + 0.113, b + 0.137, w, r + 0.114, 0.021, bronze);
        for (let j = 1; j < n; j++)
          panel(
            s + w * (j / n - 0.5) - 0.071,
            b + 0.02,
            t - 0.08,
            0.064,
            r + 0.112,
            0.013,
            0x172327,
          );
      }
      for (let j = 0; j <= n; j++)
        panel(
          s + w * (j / n - 0.5),
          b - 0.04,
          t + 0.04,
          0.058,
          r + 0.123,
          0.074,
          frame,
        );
      panel(s, t - 0.53, t - 0.463, w, r + 0.123, 0.073, frame);
      panel(
        s,
        b - 0.09,
        b,
        w + 0.18,
        r + 0.101,
        0.228,
        door ? 0xa99d8e : 0xc6bfb2,
      );
      if (door)
        for (let j of [-1, 1]) {
          panel(
            s + j * 0.127,
            b + 0.73,
            b + 1.25,
            0.038,
            r + 0.216,
            0.042,
            trim,
          );
          panel(
            s + j * w * 0.25,
            b + 0.88,
            b + 0.93,
            w * 0.5,
            r + 0.125,
            0.074,
            frame,
          );
          panel(
            s + j * w * 0.25,
            b,
            b + 0.13,
            w * 0.5,
            r + 0.125,
            0.074,
            frame,
          );
        }
    }
    function canopy(s: number, w: number, t: number, c: number, d = 1.21) {
      panel(s, t - 0.42, t + 0.14, w, 0.113, 0.132, 0x4a4039);
      panel(s, t - 0.147, t, w, d / 2, d, coal);
      panel(s, t - 0.13, t + 0.14, w + 0.07, d, 0.112, c);
      if (near)
        for (let j = -1; j <= 1; j += 2) {
          panel(s + j * w * 0.48, t - 0.14, t + 0.133, 0.088, d / 2, d, c);
          panel(
            s + j * w * 0.335,
            t - 0.168,
            t - 0.136,
            0.32,
            d * 0.64,
            0.23,
            trim,
          );
        }
    }
    function awning(s: number, w: number, t: number, c: number, d = 1.15) {
      const l = s - w / 2,
        h = s + w / 2;
      g.face(
        [
          pt(l, t, 0.12),
          pt(h, t, 0.12),
          pt(h, t - 0.72, d),
          pt(l, t - 0.72, d),
        ],
        15,
        c,
      );
      for (let f of [l, h])
        g.face(
          [pt(f, t, 0.12), pt(f, t - 0.73, 0.12), pt(f, t - 0.73, d)],
          15,
          c,
        );
      panel(s, t - 0.92, t - 0.71, w, d, 0.072, c);
      panel(s, t - 0.93, t - 0.9, w, d + 0.013, 0.083, trim);
    }
    function slats(
      s: number,
      b: number,
      t: number,
      w: number,
      r: number,
      c: number,
      vertical = false,
    ) {
      panel(s, b, t, w, r, 0.11, bronze);
      if (!near) return;
      const n = Math.ceil((vertical ? w : t - b) / 0.224),
        step = (vertical ? w : t - b) / n;
      for (let j = 0; j < n; j++) {
        const k = step * (j + 0.5),
          tone = j % 3 ? c : 0xbb875a;
        if (vertical)
          panel(s + k - w / 2, b, t, step - 0.017, r + 0.084, 0.088, tone);
        else
          panel(
            s,
            b + k - step * 0.46,
            b + k + step * 0.46,
            w,
            r + 0.084,
            0.08,
            tone,
          );
      }
    }
    function pickup(s: number, t: number, c: number) {
      panel(s, -0.8, t + 0.67, 3.06, 0.215, 0.51, coal, 9);
      glass(s, 2.22, 1.04, t, 0.52, bronze);
      panel(s, 0.916, 1.048, 2.52, 0.696, 0.642, 0xd2cabb, 9);
      canopy(s, 3.46, t + 0.19, c, 2.18);
      if (near)
        for (let j of [-1, 1])
          panel(s + j * 1.52, -0.6, 0.88, 0.13, 1, 0.13, yellow);
    }
    function word(
      text: string,
      s: number,
      h: number,
      w: number,
      d: number,
      r: number,
      color = 0xffffff,
      base = 0,
    ) {
      if (near) sign(text, ...pt(s, h, r), a, w, d, color, base);
    }
    return { panel, glass, canopy, awning, slats, pickup, word, pt };
  }
  function paving(
    x: number,
    z: number,
    w: number,
    d: number,
    c: number,
    m = 4,
    offset = 0.127,
    a = 0,
  ) {
    const spacing = m === 15 ? 2.2 : offset > 0.16 ? 3.3 : 4.35,
      nx = Math.ceil(w / spacing),
      nz = Math.ceil(d / spacing),
      u = Math.cos(a),
      v = Math.sin(a),
      pts = [],
      ix = [];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        let s = w * (i / nx - 0.5),
          r = d * (j / nz - 0.5);
        pts.push(x + u * s - v * r, z + v * s + u * r);
        let k = j * (nx + 1) + i;
        if (i * j) ix.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
      }
    g.ground(pts, ix, m, c, H, offset);
  }
  function line(
    x: number,
    z: number,
    w: number,
    d: number,
    a = 0,
    c = 0xffda61,
  ) {
    if (near) paving(x, z, w, d, c, 15, 0.187, a);
  }
  // Soft baked contact ramps on the aprons also work without shadow maps.
  function shade(x: number, z: number, w: number, d: number, angle = 0) {
    if (!near) return;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const ramp = (a: number, b: number, m: number): Point => {
      const u = x + c * a - s * b,
        v = z + s * a + c * b;
      return [u, H(u, v) + m, v];
    };
    const count = Math.ceil(w / 1.82);
    for (let j = 0; j < count; j++) {
      const l = w * (j / count - 0.5),
        r = l + w / count;
      g.face(
        [
          ramp(l, 0, 0.213),
          ramp(r, 0, 0.213),
          ramp(r, d, 0.21),
          ramp(l, d, 0.21),
        ],
        3,
        0xe3d5c3,
        false,
        0.31,
      );
    }
  }
  function lamp(x: number, z: number) {
    if (!near) return;
    const b = H(x, z) - y;
    box(x, z, b, b + 0.83, 0.5, 0.5, 0xe6dcbf, 3);
    box(x, z, b + 0.8, b + 8, 0.139, 0.139, coal);
    box(x, z, b + 7.79, b + 8.01, 1.55, 0.52, coal);
    for (let s of [-1, 1])
      box(x + s * 0.48, z, b + 7.76, b + 7.81, 0.48, 0.39, trim);
  }
  // Maintain the surveyed silhouette, including the service wings and dock returns.
  function shell(
    t: number,
    color: number,
    m: number,
    cap: number,
    roof = 0xbeb6ad,
  ) {
    const ring: Point[] = [],
      ix = earcut(p);
    for (let j = 0; j < p.length; j += 2) {
      let i = (j + 2) % p.length,
        x = p[j],
        z = p[j + 1],
        u = p[i],
        v = p[i + 1];
      ring.push([x, y + t, z]);
      g.face(
        [
          [x, H(x, z) - 1, z],
          [x, y + t, z],
          [u, y + t, v],
          [u, H(u, v) - 1, v],
        ],
        m,
        color,
      );
      const w = Math.hypot(u - x, v - z),
        a = Math.atan2(v - z, u - x);
      box(
        (x + u) / 2,
        (z + v) / 2,
        t - 0.083,
        t + 0.148,
        w + 0.084,
        0.21,
        cap,
        15,
        a,
      );
      if (near)
        box((x + u) / 2, (z + v) / 2, -0.88, 0.314, w, 0.142, 0x998c7e, 3, a);
    }
    for (let j = 0; j < ix.length; j += 3)
      g.face([ring[ix[j]], ring[ix[j + 1]], ring[ix[j + 2]]], 7, roof);
    if (near && (mc || hy || bk))
      for (let j = 0; j < (hy ? 10 : 4); j++) {
        const x = X + ((j % 2) - 0.5) * (hy ? 29 : 4),
          z = Z - 5 + Math.floor(j / 2) * (hy ? -7 : 6);
        box(x, z, t, t + 0.74, 1.71, 2.11, 0xded9cf, 9);
        box(x, z, t + 0.738, t + 0.779, 0.99, 0.99, 0x686869, 9);
      }
  }
  if (style === "forecourt") {
    const f = wall(X, Z, 0.016);
    f.panel(0, 4.61, 5.38, 33.27, 0, 7.31, trim);
    f.panel(0, 4.74, 5.16, 33.31, 0, 7.37, paint);
    f.word("Casey’s", 0, 5.04, 4.52, 1.13, 3.74, trim, paint);
    g.face(
      [
        f.pt(-16.67, 5.39, -3.64),
        f.pt(-16.67, 5.39, 3.64),
        f.pt(16.67, 5.39, 3.64),
        f.pt(16.67, 5.39, -3.64),
      ],
      7,
      trim,
    );
    for (const j of [-12, -4, 4, 12]) {
      f.panel(j, -0.65, 4.66, 0.48, 0, 0.65, trim);
      if (near)
        for (let side of [-1, 1]) {
          f.panel(j + side * 1.02, -0.56, 1.79, 1.11, 0, 0.72, coal);
          f.panel(j + side * 1.02, 0.15, 0.85, 1.13, 0, 0.76, paint);
          f.panel(j + side * 1.02, 1.21, 1.57, 0.68, 0, 0.74, 0x90a2a3);
          f.panel(j + side * 1.02, 4.55, 4.69, 0.75, 1.48, 0.74, trim);
        }
    }
    if (near) paving(668, -102.11, 49, 35, 0xcbc5b8, 3);
    return true;
  }
  if (hy) {
    shell(6.32, cream, 15, trim, 0x91897d);
    const f = wall(51.95, -1198.15);
    f.panel(0, -0.53, 7.72, 14.97, -0.11, 0.38, cream);
    f.panel(0, 4.21, 7.41, 14.34, 0.128, 0.14, 0xbfb199);
    f.panel(0, 4.24, 7.27, 14.18, 0.217, 0.053, trim);
    f.panel(0, 3.04, 4.41, 14.97, 0.266, 0.45, 0xf6e7d0);
    f.panel(0, 7.37, 7.78, 15.02, 0.154, 0.65, trim);
    f.panel(0, 7.76, 7.85, 15.16, 0.134, 0.712, 0xd1c6b3);
    for (let j of [-1, 1])
      f.panel(j * 7.248, -0.5, 7.8, 0.548, 0.24, 0.76, trim);
    f.glass(-3.67, 6.66, 0.42, 2.86, 0.178, 0xaaa99c);
    const e = wall(40.91, -1194.874);
    e.panel(0, -0.9, 7.83, 7.61, -1.92, 4.57, trim);
    e.panel(0, 0, 5.43, 6.46, 0.391, 0.12, 0x483e33);
    e.panel(0, 7.78, 7.918, 7.74, -1.91, 4.77, 0xddd2bf);
    e.glass(0, 2.9, 0.144, 3.26, 0.477, 0xc8c9c4, true);
    for (let k of [-1, 1]) e.glass(2.35 * k, 1.64, 0.19, 3.26, 0.48, 0xb5b7b6);
    const wing = wall(77.42, -1202.041, 0.025);
    wing.panel(0, 4.47, 6.27, 36, 0.113, 0.49, cream);
    wing.panel(0, 3.27, 4.02, 36, 0.07, 0.21, 0xe1d0b4);
    for (let i = -2; i <= 2; i++)
      wing.panel(i * 8.84, -0.59, 5.14, 0.67, 0.284, 0.69, trim);
    wing.glass(-13, 6.9, 0.52, 2.96, 0.11, 0x989389);
    wing.word("C A N T O N", 13.26, 2.2, 7.98, 1.64, 0.281, 0xffde5c, 0x40437c);
    wall(32.4, -1199.1).glass(0, 8, 0.51, 3.36, 0.26);
    for (let i = 0; i < 7; i++)
      box(95.3, -1202.3 - i * 8.67, -0.6, 6.34, 0.92, 0.72, cream);
    const pharmacy = wall(95.37, -1222, east);
    pharmacy.pickup(0, 2.74, 0x284d41);
    pharmacy.word("PHARMACY", 0, 4.57, 6.9, 1.06, 0.59, 0xba1a21);
    for (let j of [-1, 1])
      pharmacy.panel(j * 4.24, -0.21, 4.19, 0.53, 0.38, 0.76, trim);
    if (near) {
      shade(52.1, -1198.12, 14.8, 2.52);
      shade(40.93, -1194.7, 7.48, 1.257);
      shade(51.927, -1196.42, 14.24, 1.15);
      shade(32.6, -1199, 9.21, 2.04);
      prop("shop-hyvee", 51.16, y + 5.93, -1197.688);
      for (let j of [-1, 1]) {
        f.panel(j * 2.53, 7.524, 7.623, 0.092, 0.775, 0.794, 0x8d8a82);
        f.panel(j * 2.53, 7.48, 7.651, 0.39, 1.063, 0.264, 0x666462);
      }
      for (let j = 0; j < 9; j++)
        line(22 + j * 5.1, -1194.66, 0.021, 4.17, 0, 0x8d8179);
      prop("shop-hood", 40.9, y + 3.22, -1194.27);
      prop("shop-tent", 46.87, H(46.87, -1195.79) + 0.17, -1195.79);
      for (let x of [49.96, 53.7, 57.41, 33.12])
        prop("shop-flowers", x, H(x, -1196.12) + 0.178, -1196.12);
      for (let j = 0; j < 8; j++) {
        const x = 61.2 + (j % 4) * 1.06;
        box(
          x,
          -1200.94,
          0.09,
          0.71 + Math.floor(j / 4) * 0.64,
          0.99,
          0.86,
          j % 3 ? 0x80c5ed : trim,
        );
      }
      for (let k of [-1, 1])
        for (let x of [1.87, 3.5])
          box(40.91 + k * x, -1193.59, -0.31, 1.09, 0.154, 0.154, yellow);
      paving(47, -1163, 101, 67, 0xb4aa9d, 3);
      paving(65, -1197, 67, 15, 0xb4aa9d, 3);
      paving(98.1, -1229, 6, 55, 0xb4aa9d, 3);
      paving(32, -1195.88, 93, 6.8, 0xffedd4, 3, 0.182);
      for (let x of [76, 80.7, 85.4])
        prop("shop-hedge", x, H(x, -1193.6) + 0.18, -1193.6);
      for (let s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const x = 39.9 + 1.91 * s,
            z = -1193.66 + i * 0.188;
          box(x, z, -0.51, 0.7, 0.053, 0.053, 0x777367);
          box(x, z, 0.59, 0.72, 0.544, 0.03, 0xb4afa1);
        }
      line(37, -1192.38, 59, 0.155);
      for (let j = 0; j < 14; j++)
        line(33 + j * 1.72, -1190.66, 0.114, 3.88, -0.57);
      for (let x of [22, 39, 56, 73]) {
        line(x, -1160, 0.085, 47);
        for (let j = 0; j <= 14; j++)
          for (let s of [-1, 1])
            line(
              x + s * 2.4,
              -1182 + j * 3.22,
              5.56,
              0.102,
              s * (x % 2 ? 0.5 : -0.5),
            );
        lamp(x, -1172);
      }
    }
    return true;
  }

  if (mc) {
    const stone = 0x96928a,
      iron = 0x454549;
    shell(5.52, stone, 13, coal);
    const f = wall(42.63, -1076.9, west - 0.021);
    f.panel(-11.04, -0.86, 6.82, 7.53, -0.36, 1.84, iron, 9);
    f.panel(-11.04, 6.76, 6.97, 7.64, -0.32, 2, coal);
    f.slats(-11.04, 0.13, 4.26, 7.45, 0.63, 0xc09664);
    f.glass(-11.24, 5.86, 0.61, 3.41, 0.805);
    f.canopy(-11.04, 7.97, 3.68, trim, 2);
    f.panel(-5, -0.83, 5.47, 4.65, 0.07, 0.63, 0xeee7d7, 8);
    f.glass(-5, 2.68, 0.126, 3.41, 0.421, coal, true);
    f.canopy(-5, 4.54, 3.64, yellow, 1.82);
    f.panel(6, 0.11, 5.47, 16.66, 0.054, 0.17, 0xaba49b, 13);
    f.panel(6, 3.68, 5.41, 16.64, 0.219, 0.32, iron, 9);
    f.slats(12, -0.55, 5.48, 4.94, 0.28, 0xac7248, true);
    for (let s of [0.14, 5.47]) f.glass(s, 4.48, 0.71, 3.27, 0.21);
    f.canopy(2.88, 10.89, 3.51, trim, 1.06);
    const side = wall(49.13, -1091.936, north - 0.021);
    side.panel(0, 3.65, 6.85, 13.59, 0.01, 0.53, iron, 9);
    side.panel(0, 6.75, 6.92, 13.86, 0.06, 0.59, coal);
    side.slats(4.35, -0.49, 3.67, 4.72, 0.12, 0xc28e5f);
    side.glass(3.43, 5.95, 0.63, 3.31, 0.37);
    side.glass(-3.21, 4.46, 0.63, 3.31, 0.23);
    side.canopy(0, 13.51, 3.62, trim, 1.32);
    const drive = wall(58.16, -1071.24, east - 0.021);
    drive.pickup(-5, 2.94, yellow);
    drive.pickup(5, 2.94, yellow);
    wall(55.94, -1085.58, east - 0.021).glass(0, 7.9, 0.56, 3.38, 0.25);
    if (near) {
      shade(42.055, -1088, 7.83, 1.51, west);
      shade(42.311, -1081.73, 4.82, 1.57, west);
      shade(42.77, -1074, 10.28, 1.11, west);
      prop("shop-arches", ...f.pt(-11.04, 5.32, 0.772), -west + 0.021, 1.044);
      prop("shop-mcd", ...f.pt(2.91, 4.51, 0.575), -west + 0.021);
      prop("shop-mcd", ...side.pt(-0.4, 5.14, 0.528), -north + 0.021, 1.16);
      prop("shop-arches", ...drive.pt(0, 4.03, 0.32), west + 0.021, 0.91);
      for (let [x, z, a] of [
        [33.5, -1053, -west],
        [37.41, -1057.72, -2.21],
      ])
        prop("shop-order", x, H(x, z) + 0.16, z, a);
      paving(40, -1072, 75, 42, 0x88878a);
      paving(38, -1050, 71, 9, 0x858488);
      paving(48.52, -1075, 19, 38, 0xe0d8c6, 3, 0.178);
      paving(37.5, -1075.5, 6, 11, 0xf6e8cb, 3, 0.181);
      for (let j = 0; j <= 10; j++) {
        line(5.74, -1087 + 3.68 * j, 6.2, 0.097, -0.59, trim);
        line(74, -1095 + 3.53 * j, 5.22, 0.104, -0.32, trim);
      }
      for (let j = 0; j <= 5; j++)
        line(14.32 + j * 3.19, -1088, 0.098, 5.37, -0.56, trim);
      for (let j = 0; j < 6; j++)
        line(15 + j * 3.2, -1071, 0.113, 5.4, 0, trim);
      for (let j = 0; j < 6; j++)
        line(36.77, -1079 + j * 0.699, 3.92, 0.354, -0.64, trim);
      for (let j = 0; j < 2; j++) lamp(14 + 54 * j, -1065);
      for (let x of [23, 27, 31, 35])
        box(x, -1066.52, -1, 0.18, 3.7, 0.25, 0xb7ada2, 3);
      for (let j = 0; j < 6; j++)
        box(40.15, -1084 + j * 0.73, -0.48, 1.01, 0.108, 0.108, coal);
      for (let z of [-1076, -1071.3, -1066.6])
        prop("shop-hedge", 40.88, H(40.88, z) + 0.17, z, -west);
      for (let x of [45.4, 50.1])
        prop("shop-hedge", x, H(x, -1093.68) + 0.18, -1093.68, north);
      box(42.018, -1092.22, -0.52, 6.93, 1.01, 0.91, iron, 9);
      paving(49, -1094.72, 18, 1.33, 0x965e3e, 7, 0.169);
      const b = H(5, -1091) - y;
      box(5, -1091, b, b + 6, 0.39, 0.39, iron);
      prop("shop-arches", 5, y + b + 6.74, -1091, -west, 1.38);
      const pole = wall(5, -1091, west);
      pole.panel(0, b + 3.52, b + 5.33, 3.63, 0, 0.42, coal);
      pole.word("McDonald’s", 0, b + 4.81, 3.49, 0.759, 0.25);
      pole.word(
        "DRIVE THRU",
        0,
        b + 3.981,
        3.39,
        0.628,
        0.25,
        0x322d2a,
        0xfff8dc,
      );
    }
    return true;
  }
  if (bk) {
    const red = 0xd83213,
      orange = 0xf48320,
      wood = 0xc48953;
    shell(4.63, 0xe3cfb2, 13, bronze, 0x676168);
    const f = wall(66.99, -245.657, 0.0076),
      side = wall(79.55, -251.47, east + 0.008);
    for (let [face, w] of [
      [f, 25],
      [side, 11.83],
    ] as const) {
      face.panel(0, 3.22, 4.71, w, 0.125, 0.32, bronze);
      face.panel(0, 3.22, 3.48, w, 0.26, 0.27, orange);
      face.panel(0, 3.52, 3.68, w, 0.26, 0.27, red);
      face.panel(0, 4.59, 4.74, w, 0.22, 0.36, coal);
    }
    for (let [s, w] of [
      [-9.01, 4.62],
      [4.91, 5.38],
      [10.08, 4.15],
    ]) {
      f.glass(s, w, 0.68, 2.953);
      f.canopy(s, w + 0.29, 3.08, red, 0.822);
    }
    f.slats(-0.77, -0.38, 5.89, 5.35, 0.35, wood);
    f.panel(-0.77, 5.86, 6.02, 5.53, 0.25, 0.88, bronze);
    f.panel(-0.77, 3.46, 5.94, 5.31, -0.67, 1.32, bronze);
    f.glass(-0.77, 2.45, 0.138, 2.93, 0.61, bronze, true);
    f.canopy(-0.77, 5.77, 3.12, bronze, 1.95);
    f.slats(-4.92, 0.1, 3.25, 2.91, 0.125, wood, true);
    f.word("BURGER KING", 6.61, 4.127, 7.41, 0.938, 0.421);
    side.slats(-2.85, -0.41, 5.91, 5.71, 0.204, wood, true);
    side.panel(-2.85, 5.85, 6.02, 5.88, 0.08, 0.86, bronze);
    side.glass(-2.82, 4.52, 0.68, 2.97, 0.446);
    side.glass(2.8, 4.34, 0.68, 2.97, 0.229);
    side.canopy(0, 11.89, 3.07, red, 1.21);
    const lane = wall(67, -257.47, north + 0.0076);
    lane.pickup(-5.6, 2.66, orange);
    lane.pickup(6.4, 2.66, red);
    if (near) {
      shade(67, -245.69, 25.1, 1.19);
      shade(66.21, -245.34, 5.52, 1.52);
      prop("shop-bk", ...f.pt(-0.77, 4.662, 0.746), -0.0076, 1.034);
      prop("shop-bk", ...side.pt(-2.85, 4.627, 0.79), west - 0.008);
      paving(68.23, -249.8, 53, 47, 0xb6b1ab);
      paving(67, -244.59, 29, 2.42, 0xf3e4cf, 3, 0.181);
      paving(53, -251, 3.09, 13.97, 0xf3e4cf, 3, 0.181);
      paving(82.91, -251.81, 6.44, 15.64, 0xb58a71, 7, 0.177);
      for (let j = 0; j <= 17; j++) {
        line(45 + j * 2.76, -271, 0.103, 5.28);
        if (j >= 4) line(45 + j * 2.76, -228, 0.103, 5.28);
        if (j >= 3 && j <= 14 && (j <= 6 || j >= 8))
          line(45 + j * 2.76, -240.62, 0.113, 5.12);
      }
      for (let j = 0; j < 6; j++)
        line(62.123 + j * 0.869, -240.64, 0.096, 4.75, -0.21);
      for (let z of [-246.19, -250.94, -255.66])
        box(84.12, z, -0.165, 0.215, 0.188, 4.65, 0xb2aaa1, 3);
      for (let s of [-1, 1])
        f.panel(-0.77 + s * 2, -0.37, 1.01, 0.119, 1.77, 0.119, red);
      const b = H(90, -229) - y;
      box(90, -229, b, b + 6, 0.45, 0.48, bronze);
      prop("shop-bk", 90, b + y + 6.73, -229, 1.009, 1.48);
      wall(90, -229, -1.009).word(
        "DRIVE THRU",
        0,
        b + 4.22,
        3.38,
        0.87,
        0.32,
        trim,
        red,
      );
      for (let z of [-248, -252.72])
        prop("shop-hedge", 81.13, H(81.13, z) + 0.174, z, west);
      for (let x of [56.91, 73.96, 78.58])
        prop("shop-hedge", x, H(x, -244.66) + 0.175, -244.66);
      lamp(51, -269);
      lamp(58, -229);
    }
    return true;
  }

  // Select the longest exposed segment on the surveyed frontage. Do not
  // fill intervening lots when the property has setbacks or shared walls.
  let heading = dir * west,
    best = -Infinity,
    ox = X,
    oz = Z,
    a = heading,
    w = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length,
      dx = p[j] - p[i],
      dz = p[j + 1] - p[i + 1],
      l = Math.hypot(dx, dz);
    const xc = (p[i] + p[j]) / 2,
      zc = (p[i + 1] + p[j + 1]) / 2;
    const along = dx * Math.cos(heading) + dz * Math.sin(heading);
    const depth = (zc - Z) * Math.cos(heading) - (xc - X) * Math.sin(heading);
    if (l < 2 || Math.abs(along) < l * 0.8) continue;
    let score = depth + Math.min(28, l) * 0.545;
    if (score > best) {
      best = score;
      ox = xc;
      oz = zc;
      a = Math.atan2(dz, dx) + (along < 0 ? north : 0);
      w = l;
    }
  }
  if (!w) return false;
  const type = (...keys: string[]) => keys.includes(style);
  const rowshop = type("cafe", "billy", "tap", "arcade", "jewel"),
    big = type("grocery", "farm", "walmart", "aldi", "works");
  const top = type("kiosk") ? 4.41 : Math.max(4.46, height || 5.21),
    creamWall = type(
      "papa",
      "paint",
      "dollar",
      "mobile",
      "farm",
      "elm",
      "stripe",
      "taco",
      "ice",
    );
  const clay =
    rowshop ||
    type("bank", "goodwill", "deli", "credit", "coffee", "clinic", "drug");
  const steel = type("dealer", "works", "garage", "farm", "parts");
  const masonry = type(
    "hardee",
    "arbys",
    "modern",
    "billy",
    "dairy",
    "elm",
    "pizza",
    "hacienda",
    "lantern",
    "hut",
  );
  const cornice = rowshop
    ? buff
    : type("dollar", "farm", "mobile")
      ? trim
      : coal;
  shell(
    top,
    creamWall
      ? trim
      : clay
        ? 0xf1dacf
        : steel
          ? 0xe3ded4
          : masonry
            ? 0xdcb896
            : 0xd0c5b6,
    creamWall ? 15 : clay ? 1 : steel ? 9 : masonry ? 13 : 8,
    cornice,
  );
  const f = wall(ox, oz, a),
    { panel, glass, canopy, awning, slats, word, pt } = f;
  const length = Math.min(w * 0.94, big ? 38 : 27);
  let s = 0;
  if (type("taco")) s = -w * 0.315;
  if (type("billy")) s = -w * 0.31;
  const width = type("taco", "billy") ? Math.min(11, w * 0.31) : length;
  const half = width * 0.5;
  function roof(
    center: number,
    width: number,
    base: number,
    rise: number,
    c: number,
    d = 2.6,
  ) {
    const peak = pt(center, base + rise, d),
      left = pt(center - width * 0.5, base, d),
      right = pt(center + width * 0.5, base, d);
    g.face([left, right, peak], 15, c);
    for (let j of [-1, 1]) {
      const u = center + (j * width) / 2;
      g.face(
        [
          peak,
          pt(u, base, d),
          pt(u, base, -3.5),
          pt(center, base + rise, -3.5),
        ],
        2,
        c,
      );
      g.face(
        [
          peak,
          pt(u, base, d),
          pt(u, base - 0.135, d),
          pt(center, base + rise - 0.135, d),
        ],
        15,
        trim,
      );
    }
    panel(center, base - 0.21, base, width, d, 0.13, c);
  }
  function spire(
    at: number,
    h: number,
    span: number,
    label: string,
    c = paint,
    ink = trim,
    r = 3,
  ) {
    if (!near) return;
    panel(at, -0.8, h, 0.19, r, 0.22, 0x585556);
    panel(at, h - 1.64, h, span, r, 0.34, c);
    panel(at, h - 2.61, h - 1.69, span - 0.07, r, 0.3, 0xeee3cf);
    word(label, at, h - 0.82, span * 0.91, 1.15, r + 0.196, ink);
    for (let j = 0; j < 4; j++)
      panel(
        at,
        h - 1.88 - j * 0.18,
        h - 1.858 - j * 0.18,
        span - 0.17,
        r + 0.164,
        0.032,
        0x918c86,
      );
  }
  function windowRow(l: number, r: number, b: number, t: number, gap = 0.49) {
    const n = Math.max(1, Math.round((r - l) / 4.21));
    for (let j = 0; j < n; j++) {
      const u = l + ((r - l) * (j + 0.5)) / n,
        size = (r - l) / n - gap;
      if (size > 0.6) glass(u, size, b, t, 0.169);
    }
  }
  function portal(
    center: number,
    span: number,
    h: number,
    c: number,
    d = 0.52,
  ) {
    panel(center, 2.93, h, span, d / 2, d, c);
    for (let side of [-1, 1])
      panel(center + side * (span / 2 - 0.239), -0.76, h, 0.48, d / 2, d, c);
    panel(center, h - 0.075, h + 0.054, span + 0.13, d / 2, d + 0.14, coal);
  }
  function trade(center: number, c: number, h = 4.09, base = trim) {
    const span = Math.min(width * 0.96, Math.max(4, title.length * 0.655));
    panel(center, h - 0.737, h + 0.721, span + 0.205, 0.26, 0.258, base);
    word(title, center, h, span * 0.94, 1.17, 0.42, c);
  }
  if (type("caseys", "kiosk")) {
    if (type("caseys")) {
      windowRow(-half, half, 0.45, 2.78);
      glass(0, 2.22, 0.125, 2.93, 0.427, coal, true);
      roof(0, 6.41, 3.33, 2.35, paint, 1.37);
      word("Casey’s", 0, 3.96, 4.71, 1.23, 1.56);
      panel(0, 2.88, 3.14, width, 0.47, 0.94, paint);
    } else {
      canopy(0, 9.31, 3.02, paint);
      f.pickup(2.43, 2.73, paint);
      wall(-551.0, -232.98, east).pickup(0, 2.64, paint);
      word(title, -1.54, 3.868, 7.34, 1.13, 0.391, trim, paint);
    }
    return true;
  }
  if (big) {
    const walmart = type("walmart"),
      farm = type("farm"),
      works = type("works"),
      aldi = type("aldi");
    const span = Math.min(length, walmart ? 23 : farm ? 17 : works ? 12 : 14);
    const entrances = walmart ? [0, -Math.min(w * 0.38, 23)] : [0];
    panel(0, top - 0.67, top - 0.22, w, 0.17, 0.31, paint);
    for (let u = -w / 2 + 0.56; u < w / 2; u += 6.8)
      panel(
        u,
        -0.61,
        top - 0.16,
        0.53,
        0.121,
        0.3,
        creamWall ? trim : 0xbfb2a1,
        works ? 9 : 3,
      );
    for (let i of entrances) {
      let h = top + (walmart ? 1.64 : works ? 0.2 : farm ? 2.15 : 1.15),
        r = i ? span * 0.69 : span;
      portal(i, r, h, farm ? trim : paint, 0.84);
      glass(i, Math.min(3.81, r * 0.33), 0.12, 2.94, 0.326, coal, true);
      for (let side of [-1, 1]) {
        glass(
          i + side * r * (farm ? 0.196 : 0.324),
          r * (farm ? 0.15 : 0.248),
          0.34,
          2.97,
          0.37,
        );
        panel(
          i + side * (r * 0.5 - 0.32),
          -0.55,
          3.5,
          0.58,
          1.84,
          0.71,
          farm ? 0xa12923 : 0xb1a38f,
          8,
        );
      }
      canopy(i, r + 0.62, 3.39, paint, 2.36);
      if (farm) {
        for (let k of [-1, 1])
          panel(k * 4.14, 0, 3.53, 0.152, 2.25, 0.15, paint);
        for (let j of [-1, 1])
          panel(j * (r * 0.5 - 0.16), 3.48, h, 0.31, 0.864, 0.27, paint);
        panel(0, h - 0.422, h + 0.039, r, 0.886, 0.32, paint);
        panel(0, 3.44, 3.62, r, 2.41, 0.15, paint);
      }
      if (aldi) {
        for (let j = 0; j < 3; j++)
          panel(
            0,
            h - 0.174 - j * 0.171,
            h - j * 0.171,
            r,
            0.951,
            0.18,
            [0xde2318, 0xff7812, 0xffd943][j],
          );
      }
      const sw =
        walmart && !i ? 9.42 : Math.min(r * 0.823, title.length * 0.946);
      word(
        i ? "Market" : title,
        i + (walmart && !i ? -1 : 0),
        (h + 3.45) * 0.5,
        sw,
        Math.min(2.62, (h - 3.63) * 0.65),
        1.03,
        farm ? paint : trim,
      );
      if (walmart && !i)
        for (let j = 0; j < 6; j++) {
          const radial = (k: number, t: number) =>
            pt(
              5.27 + Math.cos((j * Math.PI) / 3 + t) * k,
              (h + 3.45) * 0.5 + Math.sin((j * Math.PI) / 3 + t) * k,
              1.06,
            );
          g.face(
            [
              radial(0.39, -0.17),
              radial(1.27, -0.107),
              radial(1.27, 0.107),
              radial(0.39, 0.17),
            ],
            15,
            yellow,
          );
        }
      if (near && !farm)
        for (let j = -3; j <= 3; j++)
          if (j)
            panel(
              i + j * 1.46,
              -0.56,
              1,
              0.143,
              3.33,
              0.15,
              farm ? paint : yellow,
            );
    }
    if (near) {
      if (!farm)
        for (let j of [-1, 1])
          windowRow(
            j < 0 ? -length / 2 : span / 2 + 0.42,
            j < 0 ? -span / 2 - 0.42 : length / 2,
            0.71,
            2.94,
            0.85,
          );
      const [x, , z] = pt(0, 0, 10);
      paving(x, z, w + 1, 19.8, 0xb5b2ac, farm ? 3 : 4, 0.128, a);
      if (farm || walmart) {
        const [u, , v] = pt(0, 0, 29);
        paving(u, v, w, 18.28, 0xb5b2ac, farm ? 3 : 4, 0.127, a);
        for (let i = -5; i <= 5; i++) {
          const [x, , z] = pt(i * 3.53, 0, 32);
          line(x, z, 0.122, 5.02, a - 0.39, trim);
        }
      }
      for (let j = -Math.floor(w / 6); j <= w / 6; j++) {
        const [x, , z] = pt(j * 2.92, 0, 16.4);
        line(x, z, 0.104, 5.28, a + (farm ? -0.48 : 0), trim);
      }
    }
    return true;
  }
  // Retain the historic upper floors across the whole building, even for a
  // single shop lease. Keep signs within one bay of the shared properties.
  if (top > 6.96 || rowshop || type("hotel", "motel")) {
    const floors = Math.max(1, Math.round((top - 4.12) / 3.28)),
      span = (top - 4.12) / floors;
    panel(0, top - 0.492, top - 0.275, w + 0.12, 0.156, 0.42, cornice);
    const n = Math.max(2, Math.round(w / 3.1));
    if (near)
      for (let j = 0; j < n; j++) {
        const u = w * ((j + 0.5) / n - 0.5);
        for (let k = 0; k < floors; k++) {
          const b = 4.21 + span * k,
            t = b + span * 0.62;
          if (t > top - 0.38) continue;
          glass(u, Math.min((w / n) * 0.61, 1.45), b, t, 0.148, bronze);
          panel(
            u,
            t + 0.094,
            t + 0.251,
            Math.min(1.73, (w / n) * 0.75),
            0.233,
            0.29,
            type("billy") ? paint : buff,
          );
        }
        if (rowshop)
          panel(u, top - 0.79, top - 0.51, 0.32, 0.278, 0.27, cornice);
      }
  }
  if (type("garage", "dealer")) {
    const showroom = type("dealer");
    const n = Math.max(1, Math.floor((length - 3) / 4.2));
    for (let j = 0; j < n; j++) {
      let span = (length - 3) / n,
        u = -half + span * (j + 0.5);
      if (showroom) glass(u, span - 0.18, 0.32, 3.35, 0.13);
      else {
        panel(u, 0, 3.34, span - 0.36, 0.096, 0.19, 0x595958);
        panel(u, 0, 3.25, span - 0.58, 0.223, 0.107, 0xddd9cb, 9);
        if (near) {
          for (let k = 0; k < 8; k++)
            panel(
              u,
              k * 0.411,
              k * 0.411 + 0.032,
              span - 0.57,
              0.304,
              0.057,
              0x958f86,
            );
          if (span > 2) glass(u, span - 0.981, 1.7, 2.07, 0.35);
        }
      }
    }
    glass(half - 1.4, 1.97, 0.14, 2.83, 0.19, coal, true);
    if (showroom) portal(half - 1.4, 3.33, top + 1, paint);
    trade(-1.45, trim, 4.15, paint);
    return true;
  }
  if (type("hardee", "hut")) {
    const h = 3.48,
      d = 2.28;
    if (near && type("hardee")) {
      paving(-48, -809.36, 24, 21, 0xc2bbae, 3);
      paving(-69.61, -823, 24, 8.01, 0xc2bbae, 3);
      for (let j = -2; j <= 2; j++)
        line(-49 + j * 2.96, -816.63, 0.13, 4.73, 0, trim);
    }
    for (let i = 0; i < p.length; i += 2) {
      let j = (i + 2) % p.length,
        x = p[i],
        z = p[i + 1],
        u = p[j],
        v = p[j + 1];
      function ridge(x: number, z: number, t: number, shrink: number): Point {
        return [X + (x - X) * shrink, y + t, Z + (z - Z) * shrink];
      }
      g.face(
        [
          ridge(x, z, h, 1.091),
          ridge(u, v, h, 1.091),
          ridge(u, v, top + 0.44, 0.87),
          ridge(x, z, top + 0.44, 0.87),
        ],
        15,
        paint,
      );
      const l = Math.hypot(u - x, v - z),
        edge = wall((x + u) / 2, (z + v) / 2, Math.atan2(v - z, u - x));
      if (l > 5) edge.glass(0, l * 0.654, 0.65, 2.84, 0.096);
    }
    if (type("hut")) roof(0, width * 0.79, top + 0.41, 1.44, paint, 0.45);
    else {
      // Five pointed dimensional star on the Main Street fascia.
      for (let j = 0; j < 10; j++) {
        function point(k: number) {
          let t = (k * Math.PI) / 5,
            r = k % 2 ? 0.39 : 0.96;
          return pt(-4 + r * Math.sin(t), 4.19 + r * Math.cos(t), 0.971);
        }
        g.face([pt(-4, 4.19, 0.986), point(j), point(j + 1)], 15, yellow);
      }
      spire(-half, 6.44, 3.37, title, paint, trim, 7);
    }
    word(title, 0.38, 4.153, 5.88, 1.36, 0.928);
    glass(0, 2.24, 0.134, 2.86, 0.369, coal, true);
    canopy(0, 3.09, 3.13, buff, d);
    return true;
  }
  if (type("drug")) {
    for (let side of [f, wall(17.18, -697.52, west + 0.013)]) {
      for (let j of [-7.9, -2.68, 2.63, 7.93]) {
        side.glass(j, 4.37, 0.57, 3.48, 0.26);
        side.awning(j, 4.86, 3.91, 0x1c483a);
      }
      side.panel(0, 4.01, 6.27, 24, 0.202, 0.38, buff, 8);
      side.word(title, 0, 5.19, 11.33, 1.98, 0.515, paint);
    }
    const corner = wall(19.4, -714.13, 2.347);
    corner.panel(0, 0.06, 7.56, 8.8, -0.36, 1.13, buff, 8);
    corner.glass(0, 7.68, 0.19, 6.68, 0.28);
    corner.glass(0, 3, 0.136, 2.96, 0.51, coal, true);
    corner.canopy(0, 7.88, 3.16, 0x1c483a, 1.98);
    corner.panel(0, 7.48, 7.76, 9.14, 0.13, 0.85, paint);
    wall(59.55, -700, east).pickup(1, 2.64, 0x234535);
    if (near) paving(36, -728.89, 54, 25.71, 0xbbb6ae);
    return true;
  }

  if (type("pizza")) {
    panel(0, -0.55, 4.48, w, 0.12, 0.34, 0x785b94);
    roof(0, w + 0.94, 4.38, 1.77, trim, 0.85);
    for (let j of [-1, 1])
      panel(j * w * 0.481, -0.34, 4.44, 0.121, 0.361, 0.112, trim);
    const entry = wall(662.88, -147.96, -0.008);
    entry.glass(-2, 2.4, 0.13, 2.8, 0.27, coal, true);
    entry.awning(-2, 4.33, 3.48, paint);
    entry.word(title, 3, 3.48, 5.29, 0.94, 0.277);
    spire(4, 5.25, 3.41, title, paint, trim, 5);
    if (near) {
      for (let j = 0; j < 24; j++) {
        function arc(k: number, r: number, d: number) {
          return pt(
            4 + Math.cos((k * Math.PI) / 12) * r,
            5.72 + Math.sin((k * Math.PI) / 12) * r,
            d,
          );
        }
        for (let [r, c] of [
          [1.31, trim],
          [0.955, 0x477135],
          [0.84, 0xb61a1d],
        ])
          g.face(
            [
              pt(4, 5.72, 5.32 - r * 0.065),
              arc(j, r, 5.32 - r * 0.065),
              arc(j + 1, r, 5.32 - r * 0.065),
            ],
            15,
            c,
          );
      }
      panel(4, 6.28, 6.48, 1.02, 5.32, 0.069, 0x35522a);
    }
    return true;
  }
  if (type("ice")) {
    for (let u of [-2.51, 0, 2.51]) {
      glass(u, 1.92, 1.09, 2.53, 0.245);
      panel(u, 1, 1.09, 2.04, 0.48, 0.63, trim);
    }
    trade(0, paint, 3.91);
    awning(0, width, 3.52, 0x15548b);
    spire(-4.9, 6.81, 4.08, "DAIRY DREAM", 0x125397, trim, 7.1);
    word("Hannam’s", -4.9, 7.23, 4.08, 0.852, 7.31, paint, trim);
    if (near) {
      for (let j = -4; j <= 4; j++) panel(j, 0.05, 1.12, 0.07, 8, 0.089, trim);
      for (let h of [0.34, 1]) panel(0, h, h + 0.063, 8, 8, 0.076, trim);
      for (let j of [-2, 1, 4]) {
        panel(j, 0.12, 0.88, 0.12, 6, 0.11, coal);
        panel(j, 0.83, 0.92, 1.13, 6, 1.09, 0x16588a);
        for (let u of [-1, 1])
          panel(j + 0.88 * u, 0.49, 0.58, 0.35, 6, 1.29, 0x16588a);
      }
    }
    return true;
  }
  if (type("billy")) {
    const side = wall(232.01, 92.49, east);
    side.panel(0, -0.46, 8.62, 25.92, 0.24, 0.78, 0xbdc7ce, 15);
    side.panel(0, 7.27, 8.61, 26, 0.59, 0.17, 0x535460);
    side.awning(9.31, 6.25, 3.95, 0x85523c, 1.62);
    side.glass(7.41, 1.47, 0.127, 3.01, 0.813, coal, true);
    side.panel(12.72, 3.87, 8.48, 0.976, 1.09, 0.68, paint);
    if (near) {
      for (let i = 0; i < 6; i++)
        side.word(
          "BILLYS"[i],
          12.72,
          8.04 - 0.594 * i,
          0.66,
          0.57,
          1.475,
          bronze,
          0xffda94,
        );
      side.word("TAP", 12.72, 4.28, 0.917, 0.69, 1.484, bronze, 0xffda94);
      for (let j = -4; j <= 4; j++) {
        side.glass(j * 2.65, 1, 4.56, 6.73, 0.751);
        side.panel(j * 2.65, 6.81, 6.99, 1.31, 0.84, 0.29, paint);
      }
      side.panel(3.48, 0.21, 4.12, 2.42, 0.81, 0.14, 0x874128);
      side.panel(3.48, 4.12, 7.12, 0.96, 0.81, 0.14, 0x8a4529);
      side.word(title, 3.48, 2.12, 2.36, 1.23, 0.911, buff, paint);
      for (let j = 0; j < 7; j++)
        side.panel(-12 + j * 1.6, 0.158, 1.97, 0.105, 3.75, 0.132, bronze);
      side.panel(-7.2, 0.17, 1.63, 9.6, 3.75, 0.079, 0x85594c, 11);
      side.awning(-7.2, 9.6, 3.92, coal, 3.51);
    }
  }
  if (type("elm")) {
    panel(0, 0, 4.57, 10.57, -0.47, 1.07, cream);
    for (let j = 0; j < 3; j++)
      panel(0, 4.4 + j * 0.29, 4.75 + j * 0.29, 9 - j * 2, 0.012, 0.42, cream);
    word(title, 0, 4.26, 7.76, 0.91, 0.268, coal);
    for (let j of [-1, 1]) {
      glass(j * 3.4, 2.68, 0.81, 2.67, 0.21);
      awning(j * 3.4, 3.34, 3.53, coal);
      if (near) prop("bench", ...pt(j * 3.33, 0.135, 1.6), -a);
    }
    glass(0, 2.12, 0.146, 2.97, 0.225, coal, true);
    awning(0, 3.29, 3.68, coal);
    return true;
  }
  if (type("hotel", "motel")) {
    panel(0, 2.94, 3.12, w, 0.94, 2, 0xada79c, 3);
    for (let i = 0; i < Math.floor(w / 3.12); i++) {
      const u = -w * 0.5 + 1.66 + i * 3.12;
      glass(u, 1.84, 0.67, 2.63, 0.16);
      panel(u - 1.17, 0.1, 3.23, 0.16, 1.73, 0.22, trim);
      if (near)
        for (let j = 0; j < 11; j++)
          panel(u - 1.2 + j * 0.28, 3.09, 4, 0.044, 1.92, 0.055, coal);
    }
    panel(0, 3.97, 4.08, w, 1.92, 0.15, coal);
    if (type("hotel")) {
      roof(0, 10.2, 6.21, 2.91, paint, 4.28);
      for (let s of [-1, 1])
        panel(s * 4.37, -0.46, 6.28, 0.92, 3.57, 0.91, buff, 8);
      panel(0, 5.99, 6.21, 10.31, 2.41, 4, paint);
    }
    word(title, 0, 4.89, 8.55, 1.371, 2.21, trim, paint);
    return true;
  }
  // Arcades and chains. Windows follow accessible street frontage rather than
  // the building centroid. A separate opening defines each primary entry.
  const door = type("taco", "modern", "coffee", "deli", "paint", "jewel")
    ? s - width * 0.238
    : s;
  const doorSize = Math.min(width * 0.35, 2.45);
  const b = type("modern", "jewel") ? 0.313 : 0.637;
  windowRow(s - half + 0.13, door - doorSize / 2 - 0.207, b, 2.85);
  windowRow(door + doorSize / 2 + 0.207, s + half - 0.13, b, 2.85);
  glass(door, doorSize, 0.136, 2.94, 0.247, coal, true);
  if (type("taco")) {
    panel(0, 3.43, 4.65, w, 0.14, 0.36, coal);
    panel(s, -0.36, 5.61, 3.61, -0.14, 0.35, 0x464240);
    slats(s + 2.22, 0.32, 4.55, 1.87, 0.307, 0xa67347, true);
    canopy(s, width, 3.17, coal, 1.63);
    word(title, s - 1.04, 4.15, 5.84, 0.981, 0.53);
    word("LIVE MÁS", s + 3.97, 3.98, 2.41, 0.72, 0.56, trim, paint);
    wall(2.94, -167.8, north + 0.021).pickup(-4, 2.67, paint);
    windowRow(-2, half + 11, 0.51, 2.84, 0.85);
    return true;
  }
  if (type("goodwill")) {
    panel(0, 3.31, 5.48, w, 0.14, 0.38, 0x373532);
    for (let h of [3.44, 5.31, 5.64, 5.91])
      panel(0, h, h + 0.105, w, 0.312, 0.142, buff);
    canopy(0, 18, 3.03, paint, 2.05);
    for (let i of [-8, -4, 0, 4, 8]) {
      panel(i, 3.17, 5, 0.049, 1.28, 0.049, coal);
      if (i) panel(i, 0.62, 2.77, 0.87, 1.072, 0.041, paint);
    }
    word(title, 0, 4.356, 7.62, 1.84, 0.48, trim, paint);
    wall(-2.6, -56.87).word(title, 0, 4.21, 8.1, 2.09, 0.45, trim, paint);
    return true;
  }
  if (type("dollar", "mobile", "papa")) {
    panel(0, 3.5, top - 0.26, w, 0.081, 0.23, cream);
    word(
      title,
      0,
      type("papa") ? 3.937 : top - 1.28,
      Math.min(width * 0.86, title.length * 1.14),
      type("papa") ? 1.04 : 1.76,
      0.321,
      paint,
    );
    panel(0, top - 0.19, top, w, 0.13, 0.22, type("papa") ? 0x167543 : trim);
    canopy(
      0,
      type("dollar") ? 14 : width * 0.86,
      3.14,
      type("papa") ? 0x147332 : paint,
    );
    if (type("papa"))
      wall(2.21, -771.59, west).word(
        title,
        0,
        3.67,
        7.23,
        1.21,
        0.31,
        paint,
        trim,
      );
    return true;
  }
  if (type("bank", "credit")) {
    portal(0, 5.6, top + 0.42, buff, 0.47);
    word(
      title,
      0,
      3.853,
      Math.min(9.5, title.length * 0.741),
      1.08,
      0.62,
      trim,
      paint,
    );
    canopy(0, 6.31, 3.22, paint, 2.28);
    for (let j of [-1, 1])
      panel(j * 2.74, -0.4, 3.18, 0.48, 1.84, 0.46, buff, 8);
    if (title === "TBK BANK") {
      box(39, -985, 3.21, 3.59, 8, 13, paint);
      for (let x of [38, 41]) box(x, -985, -0.48, 3.41, 0.39, 0.39, buff, 8);
    }
    if (type("credit")) spire(4.14, 5.52, 3.24, title);
    return true;
  }
  if (type("hacienda", "diner", "lantern", "floral")) {
    roof(
      0,
      Math.min(length + 1.41, 13.64),
      3.82,
      1.79,
      type("hacienda") ? 0xac442d : paint,
      2.61,
    );
    for (let j of [-1, 1])
      panel(j * Math.min(half, 5.844), -0.67, 3.85, 0.41, 2.33, 0.44, cream, 8);
    for (let i = 0; i < 3; i++)
      panel(
        0,
        3.12 + i * 0.186,
        3.243 + i * 0.186,
        width + 0.31,
        0.5,
        0.881,
        i % 2 ? yellow : paint,
      );
    word(title, 0, 3.98, Math.min(width, 8.32), 1.21, 2.76, trim, paint);
    if (near && title === "Rancho Nuevo") {
      paving(26, -1033, 33, 22, 0xbdb6aa, 3);
      paving(55.5, -1021, 39, 11, 0xbdb6aa, 3);
      for (let j = 0; j <= 10; j++)
        line(11 + j * 2.8, -1024, 0.102, 4.84, 0, trim);
    }
    if (type("floral") && near)
      for (let j of [-1, 1])
        prop("shop-flowers", ...pt(3.67 * j, 0.14, 1.44), -a);
    return true;
  }
  if (type("dairy", "arbys", "coffee", "deli")) {
    const tower = type("arbys") ? 0 : width * 0.23;
    const stone = style === "dairy";
    if (near && title === "SUBWAY") paving(570, 1129.56, 24, 6.4, 0xc6bdb4, 3);
    portal(tower, 4.71, top + 1.24, stone ? buff : paint, 0.741);
    canopy(door, Math.min(length, 6.83), 3.16, paint, 1.67);
    if (stone) {
      for (let i = 0; i < 40; i++) {
        const ptDQ = (k: number) =>
          pt(
            tower + Math.cos((k * Math.PI) / 20) * 1.94,
            4.83 + Math.sin((k * Math.PI) / 20) * 0.949,
            0.87,
          );
        g.face([ptDQ(i), ptDQ(i + 1), pt(tower, 4.83, 0.88)], 15, paint);
      }
      word("DQ", tower, 4.83, 2.35, 1.46, 0.938);
    } else word(title, tower, 4.62, 4.28, 1.29, 0.838);
    if (stone) {
      word("Grill & Chill", 0, 3.478, 4.32, 0.66, 1.78);
      wall(-64, -1046.65).glass(4, 9, 0.71, 3.01, 0.244);
      spire(4.8, 5.72, 3.19, "DQ", paint, trim, 11);
      if (near) {
        paving(-41.7, -1052, 20, 26, 0xaba7a1);
        for (let j = -3; j <= 2; j++)
          line(-41 + j * 2.7, -1043, 0.112, 5.23, 0, trim);
      }
    }
    if (type("coffee"))
      word("Baskin Robbins", -3.32, 3.93, 4.21, 1.07, 0.328, 0xe74887, trim);
    if (type("arbys")) {
      const side = wall(-61, -318.01);
      side.glass(2.5, 7.27, 0.62, 2.91, 0.261);
      side.canopy(2.51, 8.32, 3.13, paint);
      side.word(title, 1.52, 4.019, 4.23, 1.174, 0.41, paint, trim);
      wall(-61, -327.11, north).pickup(0.62, 2.71, paint);
      if (near) {
        paving(-63, -319, 51, 37, 0x929190);
        for (let i = -6; i <= 6; i++)
          line(-63 + i * 3.37, -303, 0.09, 5.6, -0.46);
      }
    }
    return true;
  }
  if (rowshop || type("clinic")) {
    panel(0, 3.24, 4.31, width, 0.144, 0.32, paint);
    word(
      title,
      s,
      3.79,
      Math.min(width * 0.91, title.length * 0.534),
      0.922,
      0.403,
    );
    for (let j of [-1, 1])
      panel(j * (half - 0.14), -0.24, 4.37, 0.41, 0.227, 0.48, buff, 8);
    if (type("tap", "cafe", "billy")) awning(s, width, 3.39, coal);
    else canopy(door, doorSize + 0.51, 3.1, paint, 0.92);
    if (type("jewel"))
      for (let i = -1; i <= 1; i++)
        panel(i * width * 0.31, 1.14, 1.25, width * 0.246, 0.39, 0.35, bronze);
    return true;
  }
  const letter = type("discount")
    ? coal
    : type("paint", "parts", "stripe", "modern")
      ? paint
      : trim;
  trade(0, letter, 3.96, letter === paint ? trim : paint);
  if (type("stripe", "parts", "corner")) {
    for (let i = 0; i < 3; i++)
      panel(
        0,
        top - i * 0.149,
        top + 0.12 - i * 0.149,
        w,
        0.132,
        0.311,
        i === 1 ? yellow : paint,
      );
  }
  if (type("paint"))
    for (let j = 0; j < 6; j++)
      panel(
        j * 0.579 + 4.44,
        0.33,
        3.58,
        0.552,
        0.374,
        0.195,
        [0x325a9b, 0x368774, 0xb8b138, 0xf3b632, 0xe25e22, 0xbb2621][j],
      );
  if (type("modern")) slats(half - 0.73, 0, top, 1.34, 0.281, 0x956f4c, true);
  canopy(door, doorSize + 0.96, 3.09, paint);
  return true;
}
