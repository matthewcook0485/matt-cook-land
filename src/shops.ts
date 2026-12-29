import { stalls, islands } from "./forecourt.ts";
// Local coordinates run right, up, out from each elevation. No baked photos.
import type { Context } from "./architecture.ts";
import type { Point, Structure } from "./geo.ts";
import earcut from "earcut";
import { register, bays } from "./register.ts";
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
          y + (b + t) / 2,
        );
      };
      pane(b, t - 0.51, door ? 0xbad5cf : 0xcad9d3, 0.7);
      pane(t - 0.51, t, 0x696053, 0.71);
      if (!near) return;
      // Keep reflections anchored to the local sill, independent of city elevation.
      if (b < 1.1 && t - b > 1.56) {
        const n = Math.max(1, Math.round(w / 1.45));
        for (let j = 0; j < n; j++) {
          const left = s - w / 2 + (j * w) / n,
            right = left + w / n,
            k = r + 0.112;
          const flat = (
            lo: number,
            hi: number,
            bottom: number,
            top: number,
            hue: number,
            depth = k,
          ) => {
            g.face(
              [
                pt(lo, bottom, depth),
                pt(hi, bottom, depth),
                pt(hi, top, depth),
                pt(lo, top, depth),
              ],
              15,
              hue,
              false,
              0.65,
            );
          };
          // Reflected pavement, tree line, angled highlights and ceiling fixtures.
          const sky = (j + Math.abs(Math.floor(s * 3))) % 3;
          const h = b + 0.26 * (t - b);
          flat(left, right, b, h, sky === 1 ? 0x59635f : 0x47565a);
          flat(left, right, h, h + 0.058, 0x929383);
          g.face(
            [
              pt(left, h + 0.062, k),
              pt(right, h + 0.062, k),
              pt(right, h + 0.125 + sky * 0.055, k),
              pt(left, h + 0.249 - sky * 0.071, k),
            ],
            15,
            0x303e39,
          );
          g.face(
            [
              pt(left + 0.034, t - 0.55, k),
              pt(left + (0.275 * w) / n, t - 0.55, k),
              pt(left + (0.521 * w) / n, t - 0.747, k),
              pt(left + (0.152 * w) / n, t - 0.747, k),
            ],
            15,
            sky ? 0x95a09b : 0xb9b495,
          );
          flat(
            left + (0.08 * w) / n,
            left + (0.42 * w) / n,
            t - 0.679,
            t - 0.646,
            0xf3d69b,
            k + 0.009,
          );
          if (!door && w > 2.2 && sky === 1)
            flat(
              left + (0.41 * w) / n,
              right,
              h + 0.25,
              h + 0.29,
              0x8e7957,
              k + 0.008,
            );
        }
        if (door) {
          // Recessed vestibule, dark reveals, threshold, closer and handles.
          for (const side of [-1, 1]) {
            const x = s + side * (w / 2 + 0.06);
            panel(x, b - 0.065, t + 0.103, 0.121, r + 0.18, 0.346, frame);
            panel(x - side * 0.061, b, t, 0.026, r + 0.343, 0.036, 0xcac3ac);
          }
          panel(s, t + 0.016, t + 0.134, w + 0.22, r + 0.198, 0.397, frame);
          panel(s, t - 0.501, t - 0.366, 0.84, r + 0.169, 0.144, coal);
          panel(s, b - 0.038, b + 0.015, w + 0.18, r + 0.298, 0.527, 0x84796b);
        }
      }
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
      // Inset pivot, mail plate, stop, kick rail and latch shadow.
      if (door && t - b > 2.11) {
        panel(s, b + 0.165, b + 0.195, w - 0.06, r + 0.18, 0.018, 0xb3ab9d);
        panel(s, t - 0.656, t - 0.572, w * 0.388, r + 0.18, 0.031, frame);
        panel(
          s - 0.185,
          b + 0.827,
          b + 1.282,
          0.037,
          r + 0.185,
          0.026,
          0x182122,
        );
        panel(
          s + w * 0.346,
          b + 1.167,
          b + 1.368,
          0.146,
          r + 0.189,
          0.019,
          buff,
        );
        panel(
          s + w * 0.346,
          b + 1.231,
          b + 1.29,
          0.104,
          r + 0.205,
          0.013,
          frame,
        );
      }
      if (!door && b > 3.7 && t > b + 1.3 && w < 2.1) {
        panel(s, (b + t) / 2, (b + t) / 2 + 0.056, w, r + 0.176, 0.028, frame);
        panel(s, b - 0.132, b - 0.089, w + 0.216, r + 0.196, 0.091, 0x74685a);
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
      if (near) {
        // Folded hems and two brass piping seams.
        for (let x of [l + 0.137, h - 0.179]) {
          g.face(
            [
              pt(x, t + 0.009, 0.128),
              pt(x + 0.046, t + 0.009, 0.128),
              pt(x + 0.046, t - 0.711, d + 0.008),
              pt(x, t - 0.711, d + 0.008),
            ],
            15,
            0xd5bc90,
          );
          panel(x + 0.023, t - 0.905, t - 0.708, 0.047, d + 0.043, 0.011, buff);
        }
      }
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
    let area = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      area += p[i] * p[j + 1] - p[j] * p[i + 1];
    }
    const clockwise = area > 0;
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
      if (near && w > 4.1) {
        // Render coping returns, rain leaders, plinth and joints on the exterior only.
        const flip = clockwise ? Math.PI : 0;
        const side = wall((x + u) / 2, (z + v) / 2, a + flip);
        const strip = (
          lo: number,
          hi: number,
          h: number,
          k: number,
          r: number,
          c: number,
          shade = 0.87,
        ) => {
          g.face(
            [
              side.pt(lo, h, r),
              side.pt(hi, h, r),
              side.pt(hi, k, r),
              side.pt(lo, k, r),
            ],
            15,
            c,
            false,
            shade,
          );
        };
        const l = w * 0.5;
        strip(-l, l, t - 0.284, t - 0.082, 0.021, 0x827467, 0.96);
        strip(-l, l, t - 0.301, t - 0.28, 0.022, 0xe9dcc1);
        strip(-l, l, 0.31, 0.387, 0.076, 0x807266);
        if (w > 9.3) {
          side.panel(
            l - 0.396,
            -0.34,
            t - 0.142,
            0.107,
            0.119,
            0.113,
            0x968977,
          );
          strip(l - 0.432, l - 0.402, 0.26, t - 0.26, 0.183, 0xd1c4af);
          for (let h = 1; h < t - 0.36; h += 2.28)
            strip(l - 0.49, l - 0.31, h, h + 0.055, 0.185, coal);
          const panels = Math.min(21, Math.round(w / (m === 9 ? 1.18 : 3.4)));
          for (let j = 1; j < panels; j++) {
            let k = (w * j) / panels - l;
            strip(
              k - 0.012,
              k + 0.012,
              0.32,
              t - 0.28,
              0.019,
              m === 9 ? 0x716862 : 0x948476,
            );
          }
          for (let j = 0; j < Math.ceil(w / 12); j++) {
            const k = w * ((j + 0.51) / Math.ceil(w / 12) - 0.5);
            strip(k - 0.22, k + 0.22, t - 1.24, t - 0.98, 0.051, 0x796e60);
            side.panel(k, t - 1.128, t - 0.932, 0.334, 0.138, 0.193, 0x554f47);
            strip(k - 0.135, k + 0.135, t - 1.13, t - 1.079, 0.241, 0xffecc5);
          }
        }
      }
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
  // Ground contact and tires use the same yaw basis as the walk blockers.
  if (near)
    for (const [x, z, a, kind] of stalls(id)) {
      prop("lot-" + kind, x, H(x, z) + 0.157, z, a);
      paving(
        x,
        z,
        2.11,
        kind === "truck" ? 5.02 : 4.68,
        0x6b625c,
        4,
        0.192,
        -a,
      );
      paving(x, z, 1.84, 4.17, 0x363334, 4, 0.207, -a);
    }
  function bin(x: number, z: number) {
    prop("lot-bin", x, H(x, z) + 0.19, z);
    paving(x, z, 0.84, 0.76, 0x685d51, 3, 0.221);
  }
  function curb(
    x: number,
    z: number,
    w: number,
    d: number,
    c = 0xe0d7c7,
    a = 0,
  ) {
    const b = H(x, z) - y;
    box(x, z, b + 0.116, b + 0.322, w, d, c, 3, a);
  }
  function marker(x: number, z: number, a: number, label: string, c: number) {
    const f = wall(x, z, a),
      b = H(x, z) - y;
    f.panel(0, b, b + 2.08, 0.062, 0, 0.07, 0xada9a2);
    f.panel(0, b + 1.37, b + 2.101, 0.51, 0, 0.106, trim);
    f.panel(0, b + 1.4, b + 2.07, 0.463, 0.061, 0.029, c);
    f.word(label, 0, b + 1.78, 0.431, 0.381, 0.092);
    f.panel(0, b + 1.46, b + 1.5, 0.31, 0.087, 0.016, trim);
  }
  function arrow(x: number, z: number, a: number, c: number) {
    line(x, z, 0.22, 2.8, a, c);
    for (const s of [-1, 1])
      line(
        x + Math.sin(a) * 1.13 + Math.cos(a) * s * 0.39,
        z - Math.cos(a) * 1.13 + Math.sin(a) * s * 0.39,
        0.198,
        1.31,
        a + s * 0.71,
        c,
      );
  }
  function loading(x: number, z: number, a: number, b: number, w: number) {
    const f = wall(x, z, a);
    f.panel(0, b - 0.44, b + 3.92, w + 0.5, 0.104, 0.33, 0x373536);
    f.panel(0, b, b + 3.69, w, 0.28, 0.081, 0xbcb9ac, 9);
    for (let j = 0; j < 11; j++)
      f.panel(0, b + j * 0.33, b + j * 0.33 + 0.027, w, 0.34, 0.036, 0x696967);
    for (let i of [-1, 1]) {
      f.panel(i * (w * 0.5 + 0.092), b, b + 3.77, 0.24, 0.36, 0.28, coal);
      f.panel(
        i * (w * 0.5 + 0.354),
        b - 0.25,
        b + 1.04,
        0.16,
        1,
        0.165,
        yellow,
      );
    }
    f.canopy(0, w + 0.81, b + 4, coal, 0.96);
  }
  // Pavement-side menu case with a hood, backlight, rails and inset prices.
  function menu(x: number, z: number, a: number, accent: number) {
    const f = wall(x, z, a),
      b = H(x, z) - y;
    f.panel(0, b, b + 1.78, 0.194, 0, 0.178, coal);
    f.panel(0, b + 0.69, b + 2.47, 1.09, 0, 0.194, coal);
    f.panel(0, b + 0.788, b + 2.401, 0.977, 0.111, 0.046, buff);
    f.panel(0, b + 2.05, b + 2.409, 0.978, 0.142, 0.046, accent);
    f.panel(0, b + 2.429, b + 2.511, 1.16, 0.112, 0.54, coal);
    for (let j = 0; j < 5; j++) {
      const h = b + 0.884 + j * 0.237;
      f.panel(
        -0.291,
        h,
        h + 0.185,
        0.256,
        0.16,
        0.023,
        j % 2 ? 0xc06b35 : 0xebac44,
      );
      f.panel(0.053, h + 0.096, h + 0.149, 0.332, 0.16, 0.019, coal);
      f.panel(0.046, h + 0.015, h + 0.039, 0.309, 0.16, 0.018, bronze);
      f.panel(0.351, h + 0.07, h + 0.145, 0.139, 0.16, 0.021, accent);
    }
  }
  if (style === "forecourt") {
    const [span, theta, pumps] = islands[id];
    const f = wall(X, Z, theta);
    f.panel(0, 4.61, 5.38, span, 0, 7.31, trim);
    f.panel(0, 4.74, 5.16, span + 0.053, 0, 7.37, paint);
    if (title === "Marathon")
      f.panel(0, 4.615, 4.744, span + 0.088, 0, 7.429, 0xc52422);
    const edge = span * 0.5;
    g.face(
      [
        f.pt(-edge, 5.401, -3.655),
        f.pt(-edge, 5.401, 3.655),
        f.pt(edge, 5.401, 3.655),
        f.pt(edge, 5.401, -3.655),
      ],
      7,
      trim,
    );
    for (let j of [0, north])
      wall(X, Z, theta + j).word(
        title,
        0,
        5.04,
        title === "Marathon" ? 7.82 : 4.52,
        1.13,
        3.756,
        trim,
        paint,
      );
    for (const j of pumps) {
      f.panel(j, -0.65, 4.66, 0.48, 0, 0.65, trim);
      if (!near) continue;
      f.panel(j, -0.47, 0.21, 3.47, 0, 1.11, 0xc2bdae, 3);
      for (let side of [-1, 1]) {
        const u = j + side * 1.02;
        f.panel(u, 0.147, 1.79, 1.11, 0, 0.72, coal);
        f.panel(u, 0.191, 0.85, 1.13, 0, 0.76, paint);
        f.panel(u, 1.21, 1.57, 0.68, 0, 0.74, 0x90a2a3);
        f.panel(u, 1.751, 1.929, 1.154, 0, 0.849, trim);
        f.panel(u, 4.55, 4.69, 0.75, 1.48, 0.74, trim);
        for (let k of [-1, 1]) {
          f.panel(u, 0.966, 1.056, 0.58, k * 0.392, 0.031, 0xdeb638);
          f.panel(
            u + 0.446 * side,
            0.481,
            1.481,
            0.058,
            k * 0.427,
            0.052,
            0x211e20,
          );
          f.panel(
            j + side * 1.593,
            -0.491,
            0.785,
            0.087,
            k * 0.426,
            0.102,
            yellow,
          );
        }
      }
    }
    if (near) {
      if (title === "Casey’s") paving(668, -102.11, 49, 35, 0xcbc5b8, 3);
      else paving(X, Z, span + 3.1, 17, 0xbeb6aa, 3, 0.134, theta);
    }
    return true;
  }
  if (near) {
    // Small, graded pads confined to these particular street setbacks.
    const pads: Record<string, number[][]> = {
      "Hy-Vee": [[73, -1266, 22, 12]],
      "L&L Used Cars": [[-904, 961, 17, 12]],
      "Route 9 Cars & Equipment": [[-2090, -400, 12, 13]],
      "Encore Dance Academy": [[-1966, -337, 38, 16]],
      "Super Wash": [[581, -191, 29, 17]],
      "Whisper Willow": [[991.4, -453, 7.18, 19]],
      "Gorsuch Appliance": [[1339, -171, 14, 9]],
      "Black Maple Coffee": [
        [607, 1094, 12.88, 19],
        [593.3, 1105.66, 27, 9.94],
      ],
      "The Auto Link": [[-28, -770.6, 8.896, 9.12]],
      "Ollie’s Ice": [[-4.33, -445, 15.48, 13.2]],
      "Big Cats Bowls": [[256.53, -16, 12, 11.2]],
      "CJ Flowers & More": [[2173, -249, 17, 15.84]],
      "River’s Edge": [[2252, -188, 57, 27]],
      "Happy Shack": [[2537, -74, 14, 15.29]],
      Kroger: [[2463.21, -172.54, 46, 20.4]],
      "Midwest Cedar & Timber": [[596, 566, 24.42, 12.64]],
      "VR Meat Company": [[1145, 1124, 12, 13.9]],
      "Jeeperz Outpost": [[-882, -201, 13, 9]],
      "Davisons Auto Stop": [[171, -4481, 14, 13]],
      "Arby’s": [[-54, -312, 14, 10]],
    };
    for (let [x, z, w, d] of pads[title] ?? []) {
      paving(x, z, w, d, 0xb6afa4, 3, 0.129);
      if (w > 12 && d > 10)
        for (let i = -1; i <= 1; i++)
          line(x + i * 3.11 + w * 0.206, z, 0.093, 4.92, 0, trim);
    }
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
      for (let j = 0; j < 3; j++)
        prop(
          "front-cart",
          ...e.pt(4.596 + j * 0.898, 0.157, 1.254),
          -west,
          0.977,
        );
      for (let j of [-1, 1]) {
        e.panel(5.46, 0.775, 0.842, 2.674, 1.27 + j * 0.581, 0.064, 0x898e86);
        for (let k of [-1, 1])
          e.panel(
            5.46 + k * 1.312,
            0.073,
            0.84,
            0.068,
            1.27 + j * 0.581,
            0.064,
            0xb2b4b2,
          );
      }
      // Tray of hanging grocery specials and doorway beam sensors
      for (let i = 0; i < 4; i++) {
        const x = -6.054 + 1.324 * i;
        f.panel(x, 1.087, 2.32, 1.002, 0.433, 0.033, 0xf9f6e8);
        f.panel(x, 1.956, 2.279, 0.961, 0.461, 0.024, 0xc22b23);
        f.panel(
          x,
          1.361,
          1.885,
          0.714,
          0.466,
          0.018,
          [0x809941, 0xe2a23c, 0x99392b, 0xe8c891][i],
        );
      }
      // Ribbed entrance surround and double tracks at the projection.
      for (const s of [-1, 1]) {
        e.panel(s * 3.52, 0.093, 7.67, 0.423, 0.45, 0.31, 0xf5e7cc);
        e.panel(s * 3.31, 0.28, 7.53, 0.078, 0.579, 0.13, 0xbba98f);
        e.panel(s * 3.55, 0.05, 0.77, 0.53, 0.581, 0.161, 0xbaae92, 8);
        e.panel(s * 1.65, 0.02, 3.24, 0.114, 0.707, 0.131, trim);
        e.panel(s * 0.72, 0.954, 1.059, 1.42, 0.729, 0.033, 0xcf1b23);
      }
      e.panel(0, 7.47, 7.609, 6.61, 0.426, 0.14, 0xceba9a);
      e.panel(0, 2.686, 2.865, 6.66, 0.689, 0.174, 0xe2d8c9);
      e.word("825", 0, 3.018, 0.721, 0.301, 0.821);
      e.word("ENTRANCE", 0, 1.977, 1.24, 0.24, 0.754);
      f.panel(0, 4.213, 4.337, 14.45, 0.524, 0.148, 0xbba58b);
      f.panel(0, 4.366, 4.481, 14.45, 0.469, 0.214, cream);
      for (let j = 0; j < 11; j++)
        f.panel(-6.57 + j * 1.313, 3.07, 4.216, 0.018, 0.502, 0.021, 0xbaac91);
      for (let j = -2; j < 2; j++) {
        wing.panel(
          j * 8.84 + 4.42,
          0.21,
          0.77,
          8.08,
          0.19,
          0.344,
          0xcfb896,
          13,
        );
        wing.panel(j * 8.84 + 4.42, 0.77, 0.914, 8.2, 0.269, 0.373, buff);
        wing.panel(j * 8.84 + 4.42, 4.026, 4.117, 8.18, 0.25, 0.29, trim);
      }
      wing.word("PHARMACY", -4.4, 2.42, 6.66, 1.04, 0.289, 0xb01822);
      wing.word("Starbucks", 4.42, 2.39, 6.32, 1.12, 0.267, trim, 0x135543);
      for (let i = 0; i < 3; i++)
        loading(
          69 + i * 5.1,
          -1260.47 + i * 0.311,
          north + 0.061,
          0.594,
          3.611,
        );
      for (let z of [-1214, -1230]) {
        arrow(98.65, z, 0, trim);
        line(96.6, z, 0.121, 12);
      }
      bin(44.88, -1194.09);
      for (let [x, z, yaw] of [
        [34.41, -1196.67, 0],
        [36, -1196.67, 0],
        [32.81, -1196.67, 0],
        [23, -1169, 1.57],
        [55, -1168, -1.57],
      ]) {
        prop("lot-carts", x, H(x, z) + 0.195, z, yaw);
      }
      // Return racks occupy reserved bays away from the entry hatching.
      for (let [x, z] of [
        [23, -1169],
        [55, -1168],
      ]) {
        const b = H(x, z) - y;
        for (let side of [-1, 1]) {
          for (let j of [-1, 1])
            box(
              x + side * 0.717,
              z + j * 1.93,
              b,
              b + 1.01,
              0.065,
              0.068,
              0xa8a4a1,
            );
          for (let h of [0.54, 0.918])
            box(
              x + side * 0.717,
              z,
              b + h,
              b + h + 0.061,
              0.07,
              4.03,
              0xa8a4a1,
            );
        }
        marker(x, z - 1.91, 0, "CARTS", 0xb61722);
      }
      for (let x of [20, 25, 30, 35, 46, 51, 56, 61, 66, 71, 76, 81, 86])
        curb(x, -1192.34, 4.93, 0.186, 0xf1bb33);
      for (let x of [31.69, 49.54, 59.11])
        marker(x, -1192.41, 0, "P", 0x174886);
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
      // Warm timber returns under the projecting entrance. Thin vertical fins
      // cast a striped edge against the recessed glazing.
      for (let j = 0; j < 6; j++) {
        const pos = -13.872 + j * 1.052;
        f.panel(pos, 3.331, 3.528, 0.074, 1.468, 1.105, 0x9e7250);
        f.panel(pos, 3.231, 3.39, 0.061, 1.906, 0.141, 0x805435);
      }
      for (let i of [-1, 1]) {
        f.panel(-5 + i * 1.529, 0.17, 1.086, 0.119, 1.487, 0.119, 0x676a69);
        f.panel(-5 + i * 1.529, 1.049, 1.128, 0.143, 1.487, 0.143, yellow);
      }

      f.panel(-5, 0.125, 0.163, 2.938, 1.316, 1.499, 0x4a4744);

      // Charcoal vertical cassettes, clipped soffits and recessed reveal.
      for (let i = 0; i < 10; i++)
        f.panel(-14.45 + i * 0.76, 3.89, 6.746, 0.029, 0.582, 0.029, 0x27282a);
      for (let i = 0; i < 15; i++)
        f.panel(-2.22 + i * 1.166, 3.711, 5.397, 0.024, 0.391, 0.062, 0x242325);
      for (let k of [-1, 1]) {
        f.panel(-5 + k * 1.64, -0.25, 3.47, 0.384, 0.49, 0.79, 0x8b857e, 13);
        f.panel(-5 + k * 1.409, 0.15, 3.42, 0.066, 0.871, 0.116, 0x403e39);
        f.panel(-11.04 + 3.41 * k, 0.13, 6.75, 0.152, 0.749, 0.311, coal);
        f.panel(-11.04 + 3.41 * k, 3.854, 6.73, 0.037, 0.92, 0.047, 0x868384);
      }
      f.panel(-5, 3.81, 5.29, 4.32, 0.407, 0.138, 0xb3a896, 13);
      f.word("10", -5, 2.99, 0.437, 0.222, 0.782);
      f.panel(-11.04, 6.63, 6.74, 7.62, 0.593, 0.122, 0x92867a);
      f.panel(2.83, 5.33, 5.44, 10.49, 0.43, 0.149, 0x8b8981);
      f.word("McCafé", -11.244, 1.76, 1.61, 0.562, 1.095, trim);
      for (let i = 0; i < 5; i++) {
        const u = 9.898 + i * 0.922;
        f.panel(u, 0.17, 5.37, 0.056, 0.435, 0.097, 0x6e4c36);
      }
      for (let j of [-5, 5]) {
        drive.word(
          j === 5 ? "PICK UP" : "PAY HERE",
          j,
          3.17,
          2.31,
          0.254,
          2.281,
          coal,
        );
        drive.panel(j, 2.721, 2.84, 1.39, 0.732, 0.182, 0x957b50);
      }
      const end = wall(49.91, -1061.98, -0.021);
      end.panel(0, 3.74, 5.327, 14.79, 0.146, 0.332, iron, 9);
      end.panel(-3, 0.13, 3.44, 3.28, 0.134, 0.411, 0x5a5350, 9);
      end.panel(-3, 0.241, 3.268, 2.78, 0.398, 0.218, 0x918984, 9);
      end.canopy(-3, 3.47, 3.376, iron);
      end.word("DRIVE THRU", 2.687, 4.544, 5.326, 0.886, 0.422);
      menu(39.452, -1078.468, west, yellow);
      menu(32.12, -1056.61, west, 0xb82b23);
      bin(39.56, -1085.31);
      for (let i = 0; i < 5; i++) {
        curb(40.038, -1076.7 + 2.36 * i, 0.261, 2.27);
        curb(38.987, -1090.89 + 1.062 * i, 0.229, 1.029);
      }
      for (let j = 0; j < 4; j++) {
        const x = 16.61 + j * 3.2;
        curb(x, -1068.46, 1.852, 0.184);
        if (j > 1) marker(x, -1067.86, north, String(j - 1), 0xae1e1a);
      }
      arrow(62.21, -1085.7, 0, trim);
      arrow(28.82, -1052.37, west, trim);
      for (let j = 0; j < 9; j++)
        line(32.13, -1082.39 + j * 0.347, 3.74, 0.116, -0.5, trim);
      marker(34.44, -1081.27, west, "P", 0x204390);
      line(62.08, -1072, 0.104, 20, 0, trim);
      for (let j = 0; j < 3; j++)
        line(67.13, -1077.18 + j * 6, 0.125, 3.39, 0, trim);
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
    if (near) {
      for (const k of [-1, 1]) {
        f.panel(-0.77 + 1.615 * k, 0.12, 2.982, 0.121, 0.744, 0.137, bronze);
        for (let j = 0; j < 3; j++)
          f.panel(
            -0.77 + 1.861 * k,
            1.72 + j * 0.142,
            1.796 + j * 0.142,
            0.41,
            0.521,
            0.055,
            [yellow, orange, red][j],
          );
      }

      for (let i = -5; i <= 5; i++)
        f.panel(
          7.452 + i * 0.847,
          0.425,
          0.591,
          0.785,
          0.301,
          0.151,
          i % 2 ? 0xa04b29 : 0xcc7952,
          13,
        );
      // Suspension straps at the heads of the two short canopies.
      for (let x of [-10.828, -7.16, 2.65, 7.115, 8.39, 11.786])
        g.face(
          [
            f.pt(x, 3.152, 0.838),
            f.pt(x + 0.05, 3.152, 0.838),
            f.pt(x + 0.05, 3.81, 0.291),
            f.pt(x, 3.81, 0.291),
          ],
          15,
          bronze,
        );
    }

    side.slats(-2.85, -0.41, 5.91, 5.71, 0.204, wood, true);
    side.panel(-2.85, 5.85, 6.02, 5.88, 0.08, 0.86, bronze);
    side.glass(-2.82, 4.52, 0.68, 2.97, 0.446);
    side.glass(2.8, 4.34, 0.68, 2.97, 0.229);
    side.canopy(0, 11.89, 3.07, red, 1.21);
    const lane = wall(67, -257.47, north + 0.0076);
    lane.pickup(-5.6, 2.66, orange);
    lane.pickup(6.4, 2.66, red);
    if (near) {
      for (let s of [-1, 1]) {
        f.panel(-0.77 + s * 1.721, -0.27, 3.129, 0.372, 0.51, 0.89, wood, 11);
        f.panel(-0.77 + s * 1.478, 0.217, 3.02, 0.141, 0.763, 0.395, bronze);
        f.panel(-0.77 + s * 2.464, 0.15, 5.811, 0.078, 0.467, 0.168, 0x694836);
        f.panel(-0.77 + s * 2.739, 3.27, 5.831, 0.061, 0.389, 0.171, 0xe4ad76);
      }
      f.word("210", -0.77, 2.71, 0.657, 0.265, 0.978);
      for (let j of [-9.01, 4.91, 10.08]) {
        f.panel(j, 0.21, 0.67, 4.27, 0.143, 0.253, 0xb37549, 13);
        f.panel(j, 0.48, 0.564, 4.32, 0.199, 0.304, 0xf5cb94);
      }
      for (const q of [f, side]) {
        for (let i = -4; i <= 4; i++) {
          const k = i * 1.221;
          q.panel(k, 3.73, 4.58, 0.026, 0.301, 0.011, 0x2a211e);
        }
      }
      const end = wall(54.54, -251.49, west + 0.008);
      end.panel(0, 3.24, 4.59, 11.64, 0.139, 0.33, bronze);
      end.panel(0, 3.39, 3.56, 11.74, 0.303, 0.182, orange);
      end.slats(1, -0.2, 3.21, 4, 0.244, wood, true);
      end.panel(1, 0.14, 2.98, 1.32, 0.41, 0.19, bronze, 9);
      end.canopy(1, 3.34, 3.011, red);
      for (let j of [-5.6, 6.4]) {
        lane.panel(j, 3.23, 4.12, 3.49, 0.138, 0.43, bronze);
        lane.word(j > 0 ? "PAY HERE" : "PICK UP", j, 3.69, 2.696, 0.472, 0.474);
      }
      for (let i = 0; i < 3; i++)
        menu(51.48, -250.28 + i * 1.14, west, i === 1 ? orange : red);
      const order = wall(51.51, -249.14, west);
      order.panel(0, 2.541, 2.698, 3.514, 0.218, 0.838, red);
      for (let s of [-1, 1])
        order.panel(s * 1.681, -0.36, 2.586, 0.102, -0.116, 0.113, bronze);
      arrow(47.182, -256.16, 0, trim);
      arrow(65, -263.55, west, trim);
      for (let j = 0; j < 9; j++) curb(54.66 + j * 2.76, -243.09, 1.884, 0.218);
      for (let j = 0; j < 6; j++) curb(84.13, -245.98 - j * 2.36, 0.243, 2.304);
      marker(60.19, -243.11, 0, "P", 0x124996);
      marker(68.475, -243.11, 0, "P", 0x124996);
      for (let x of [57.42, 60.18, 68.46])
        line(x, -240.65, 2.64, 0.127, 0, 0x2679de);
      bin(69.52, -244.28);
      menu(62.41, -244.67, 0, red);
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
  if (style === "outfitter") {
    ox = 2248;
    oz = -203.48;
    w = 67;
    a = 0.01;
  }
  if (!w) return false;
  const type = (...keys: string[]) => keys.includes(style);
  const rowshop = type(
      "griddle",
      "optic",
      "spa",
      "salon",
      "barber",
      "spine",
      "law",
      "counsel",
      "hulvey",
      "cafe",
      "billy",
      "tap",
      "arcade",
      "jewel",
      "tea",
      "sushi",
      "flower",
      "studio",
      "office",
    ),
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
  if (type("billy")) s = -w * 0.421;

  if (title === "Totten Prairie") s = 3.024;
  if (title === "Princess Creations") s = -7.652;
  const width =
    title === "Black Crow Candle Co."
      ? 18.352
      : type("billy")
        ? 6.11
        : title === "Totten Prairie"
          ? 6.58
          : title === "Princess Creations"
            ? 10.134
            : type("taco")
              ? Math.min(11, w * 0.31)
              : length;
  const half = width * 0.5;
  if (
    near &&
    rowshop &&
    top > 5.4 &&
    title !== "Blessings Primitives" &&
    title !== "Black Crow Candle Co."
  ) {
    for (let j of [-1, 1])
      prop(
        "front-shade",
        ...pt(s + j * Math.min(half * 0.618, 3.186), 4.53, 0.217),
        -a,
        0.987,
      );
  }
  if (title === "Black Crow Candle Co.") {
    // Narrow infill beside the stair and the candle shop
    glass(11.615, 2.976, 0.847, 2.942, 0.199);
    awning(11.615, 3.491, 3.627, 0x365843);
    s = 1.21;
  }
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
    word(
      title === "Canton Marathon • Linn" ? "MARATHON" : title,
      center,
      h,
      span * 0.94,
      1.17,
      0.42,
      c,
    );
  }

  for (const [label, x, z, dir, angle, span, accent, category] of bays[id] ??
    []) {
    const side = wall(x, z, dir * west + angle);
    const door = span > 0.0 && category === "bar" ? span * 0.27 : -span * 0.251;

    // The Elm corner of the Liberty block wraps onto S Main. One entry
    // sits beneath a little pediment at the chamfer, with a copper hood
    // over the adjacent display window and a glazed stair at the far end.
    if (category === "liberty") {
      const { panel, glass, word, pt } = side;
      const red = 0xc47050;
      panel(0, -0.28, 10.68, 15.2, 0.045, 0.193, red, 1);
      panel(0, 0.16, 0.47, 15.12, 0.12, 0.21, buff, 8);
      panel(-5.91, 0.34, 9.93, 2.84, 0.2, 0.19, buff);
      glass(-5.91, 2.52, 0.54, 9.74, 0.28, 0x97abad);
      for (let i = 0; i < 3; i++) {
        glass(-2.69 + i * 1.91, 1.51, 5.52, 8.87, 0.269, 0xa7abaf);
        glass(2.84 + i * 1.71, 0.951, 6.22, 7.96, 0.205, 0xd5d4cd);
        for (let j = -1; j <= 1; j++)
          panel(
            -2.69 + i * 1.91 + j * 0.239,
            9.81,
            10.53,
            0.109,
            0.18,
            0.093,
            bronze,
          );
      }
      panel(-0.86, 9.09, 9.24, 6.24, 0.242, 0.27, buff);
      panel(-0.86, 5.21, 5.42, 6.24, 0.23, 0.26, buff);
      glass(-1.04, 5.52, 0.644, 3.055, 0.23, bronze);
      glass(4.259, 3.336, 1.042, 3.321, 0.372, buff);
      for (let i = 0; i < 6; i++)
        panel(2.73 + i * 0.615, 1.04, 3.36, 0.043, 0.56, 0.022, buff);
      for (let i = 0; i < 3; i++)
        panel(4.25, 1.43 + i * 0.61, 1.47 + i * 0.61, 3.41, 0.56, 0.022, buff);
      for (let j = -4; j <= 4; j++) {
        const h = 3.83 - j * j * 0.018;
        panel(
          4.25 + j * 0.392,
          3.26,
          h,
          0.397,
          0.46,
          0.83,
          j % 2 ? 0x94ae96 : 0x729581,
        );
      }
      const angle = east + Math.PI / 4;
      const corner = wall(-42.18, 81.08, angle);
      corner.panel(0, -0.43, 10.52, 2.73, 0.55, 1.23, red, 1);
      corner.glass(0, 1.04, 5.99, 7.73, 1.21, cream);
      corner.panel(0, 3.64, 4.91, 2.44, 1.24, 0.16, accent);
      corner.word(label, 0, 4.28, 2.27, 0.61, 1.342);
      corner.glass(0, 1.22, 0.165, 2.593, 1.239, trim, true);
      for (let j of [-1, 1]) {
        corner.panel(j * 0.87, 0.13, 2.76, 0.243, 1.398, 0.391, trim);
        g.face(
          [
            corner.pt(0, 3.43, 2),
            corner.pt(j * 1.294, 2.749, 2),
            corner.pt(0, 2.749, 2),
          ],
          15,
          buff,
        );
      }
      corner.panel(0, 2.67, 2.79, 2.65, 1.375, 1.26, bronze);
      continue;
    }
    if (label === "The Sweet Shoppe") {
      if (near) {
        const main = wall(-42.08, 88.69, east - 0.011);
        main.panel(-0.961, 3.116, 4.548, 5.99, 0.319, 0.243, 0xe8cbac, 8);
        main.word(label, -0.961, 3.839, 5.641, 0.817, 0.468, 0x822e2a);
        main.glass(-1.119, 1.329, 0.161, 2.937, 0.391, cream, true);
        side.panel(-3.82, 0.163, 3.343, 2.336, 0.092, 0.328, 0xbd785e, 1);
      }
      // Keep the recessed window bank and tan stone lintel visible above the doors.
      side.panel(0, -0.24, 4.97, span, 0.151, 0.329, 0xba634e, 1);
      side.panel(0, 3.02, 4.69, span - 0.31, 0.372, 0.24, 0xe2ccac);
      side.panel(0, 4.67, 4.82, span, 0.49, 0.24, buff);
      side.glass(0, 1.64, 0.171, 2.817, 0.379, cream, true);
      for (let j of [-1, 1]) {
        side.glass(j * 2.208, 2.49, 0.633, 2.801, 0.41, cream);
        side.panel(j * 3.811, 0.158, 4.701, 0.26, 0.51, 0.123, bronze);
      }
      // Glazed stair and the return into the line of shops along Elm.
      side.panel(7.194, 0.151, 9.485, 3.566, 0.323, 0.429, 0xba644f, 1);
      side.glass(7.194, 2.931, 0.592, 8.787, 0.542, 0x97a7ac);
      for (let i = 1; i <= 3; i++)
        side.panel(
          7.194,
          0.637 + 1.98 * i,
          0.71 + 1.98 * i,
          2.96,
          0.733,
          0.068,
          trim,
        );
      side.panel(0, 4.822, 10.773, 9.98, 0.24, 0.426, 0xbe715a, 1);
      for (let j of [-1, 0, 1]) {
        side.glass(j * 2.438, 1.875, 5.417, 8.629, 0.523, trim);
        for (let k = -1; k < 2; k++)
          side.panel(
            j * 2.438 + k * 0.225,
            9.761,
            10.592,
            0.121,
            0.488,
            0.083,
            bronze,
          );
      }
      for (let h of [5.147, 8.819, 10.652])
        side.panel(0, h, h + 0.171, 10.33, 0.461, 0.368, cream);
      side.word(label, 0, 3.986, 7.37, 0.839, 0.531, 0x80372f);
      side.word(
        "S W E E T   T R E A T S",
        0,
        3.322,
        5.496,
        0.394,
        0.533,
        bronze,
      );
      continue;
    }
    if (label === "Bits & Pieces Resale") {
      side.panel(6.671, 3.589, 4.241, 5.711, 0.192, 0.262, 0x544843);
      side.panel(2.416, 0.249, 0.622, 1.094, 0.741, 0.747, 0x5b584b);

      side.glass(7.2, 4.71, 0.841, 2.83, 0.133);
      side.awning(7.2, 5.326, 3.432, 0x4c4742);
      side.panel(4.126, 0.087, 4.88, 0.44, 0.224, 0.41, buff, 13);
    }
    if (near && category === "specs")
      prop(
        "front-lenses",
        ...side.pt(2.87, 2.055, 0.74),
        -dir * west - angle,
        0.823,
      );
    if (category === "dispensary") {
      side.slats(0, 0.01, 4.64, span, 0.135, 0x635244, true);
      side.panel(0, 0, 4.18, span - 0.46, 0.314, 0.077, accent);
      side.glass(0, 1.76, 0.146, 2.67, 0.38, bronze, true);
      side.word(label, 0, 3.88, 3.03, 1.02, 0.54, cream);
      for (let j of [-1, 1]) side.glass(j * 2.21, 2.249, 0.66, 2.56, 0.398);
      continue;
    }

    const signHeight =
      category === "motor" || category === "wares" ? 3.96 : 3.61;
    const glassCenter = door < 0 ? span * 0.188 : -span * 0.175;
    const entryWidth = Math.min(span * 0.29, 1.94);
    side.panel(
      0,
      -0.62,
      signHeight + 0.63,
      span,
      0.142,
      0.392,
      category === "bar" ? bronze : buff,
      category === "bar" ? 11 : 13,
    );
    side.glass(door, entryWidth, 0.149, 2.871, 0.431, coal, true);
    side.glass(glassCenter, span * 0.527, 0.578, 2.74, 0.44, bronze);
    side.panel(
      0,
      signHeight - 0.602,
      signHeight + 0.571,
      span - 0.21,
      0.407,
      0.249,
      accent,
    );
    side.word(
      label,
      0,
      signHeight,
      Math.min(span * 0.898, label.length * 0.564),
      0.94,
      0.569,
    );
    if (category === "bar" || category === "sweet" || category === "clothes")
      side.awning(0, span - 0.274, 3.286, accent, 1.564);
    else side.canopy(door, entryWidth + 0.644, 3.03, accent, 1.647);
    if (!near) continue;
    side.panel(
      0,
      signHeight + 0.561,
      signHeight + 0.673,
      span + 0.067,
      0.547,
      0.401,
      trim,
    );
    for (let k of [-1, 1]) {
      side.panel(
        k * (span / 2 - 0.185),
        -0.381,
        signHeight + 0.541,
        0.255,
        0.398,
        0.454,
        accent,
      );
      side.panel(
        k * (span / 2 - 0.185),
        0.114,
        0.51,
        0.331,
        0.529,
        0.352,
        0xb3a995,
      );
    }
    if (category === "bar") {
      const signWall = wall(-66.82, 183.947, -0.013);
      for (let j = -3; j <= 1; j++)
        signWall.glass(j * 3.51, 1.49, 4.52, 6.56, 0.13);
      for (let j of [-1, 1]) side.glass(j * 9.242, 4.318, 0.695, 2.84, 0.199);
    }
    if (category === "cooler") {
      side.panel(3.14, 0.073, 2.044, 2.13, 1.131, 1.07, trim);
      side.word("ICE", 3.146, 1.136, 1.54, 0.84, 1.72, 0x2369b1);
    } else if (category === "bar") {
      side.panel(
        glassCenter,
        0.91,
        1.049,
        span * 0.5,
        0.864,
        0.486,
        0x935438,
        11,
      );
      for (let j of [-1, 1])
        side.panel(
          glassCenter + j * span * 0.201,
          0.578,
          0.946,
          0.101,
          0.852,
          0.124,
          bronze,
        );
    } else if (category === "motor") {
      for (let j of [-1, 1])
        side.panel(
          j * span * 0.427,
          -0.07,
          3.251,
          0.432,
          1.233,
          0.424,
          accent,
          9,
        );
      side.panel(0, 3.112, 3.346, span, 0.923, 2.084, accent, 9);
    } else {
      const n = category === "sweet" ? 7 : 4;
      for (let j = 0; j < n; j++) {
        const u = glassCenter + span * 0.433 * ((j + 0.5) / n - 0.5);
        const hue =
          category === "print"
            ? [0x27969e, 0xc44183, yellow, coal][j]
            : j % 2
              ? trim
              : 0xe6b678;
        side.panel(
          u,
          0.599,
          category === "clothes" ? 1.72 : 0.934 + (j % 3) * 0.133,
          (span * 0.41) / n,
          0.697,
          0.051,
          hue,
        );
        if (category === "sweet")
          side.panel(u, 0.821, 0.957, 0.167, 0.739, 0.022, accent);
      }
    }
  }
  if (title === "Canton Marathon • Linn") {
    const front = wall(637.363, 1189.94, west);
    front.panel(0, 0.062, 4.37, 12.372, 0.122, 0.396, 0xe3d2bc, 13);
    front.glass(0, 2.748, 0.172, 2.859, 0.266, coal, true);
    for (let k of [-1, 1]) front.glass(k * 3.62, 3.922, 0.725, 2.842, 0.283);
    front.canopy(0, 12.4, 3.114, 0x154789, 1.62);
    front.word("Champs Chicken", 0, 3.789, 7.81, 1.01, 0.473, trim, 0xa0241e);
  }
  if (title === "Kroger") {
    const rx = wall(2463.25, -161.961, north + 0.034);
    rx.panel(0, 2.986, 4.501, 10.423, 0.18, 0.41, buff);
    rx.canopy(0, 6.984, 3.079, 0x8e1d22);
    rx.glass(0, 4.94, 0.536, 2.865, 0.19);
    rx.word("CVS pharmacy", 0, 3.835, 8.47, 0.939, 0.519, 0x9b161d);
  }

  // End bays, concessions and workshop elevations in the wider commercial survey.
  if (type("wash")) {
    const n = Math.max(2, Math.floor(w / 4.63));
    for (let j = 0; j < n; j++) {
      const unit = w / n,
        u = unit * (j + 0.5) - w / 2;
      panel(u, -0.12, 3.35, unit - 0.39, 0.168, 0.245, coal);
      panel(
        u,
        0.13,
        3.23,
        unit - 0.582,
        0.335,
        0.092,
        j % 2 ? 0x9ca4a7 : 0x404749,
        9,
      );
      panel(u - unit * 0.47, -0.14, 3.72, 0.32, 0.321, 0.67, cream, 13);
      if (near) {
        for (let k = 0; k < 7; k++)
          panel(
            u,
            0.321 + 0.417 * k,
            0.358 + 0.417 * k,
            unit - 0.583,
            0.402,
            0.027,
            0x535654,
          );
        panel(u - unit * 0.469, 1.041, 1.832, 0.26, 0.742, 0.137, paint);
        panel(u - unit * 0.469, 1.502, 1.651, 0.174, 0.827, 0.062, trim);
      }
    }
    panel(0, 3.42, 4.66, w, 0.537, 1.212, paint);
    panel(0, 3.47, 3.56, w, 1.153, 0.093, yellow);
    word(title, 0, 4.021, 9.45, 0.992, 1.217);
    if (near) {
      const [x, , z] = pt(0, 0, 5);
      paving(x, z, w, 10, 0xbfbab1, 3, 0.134, a);
      for (let i = 1; i < n; i++) {
        const [u, , v] = pt((w * i) / n - w / 2, 0, 4.96);
        line(u, v, 0.12, 8.9, a);
      }
    }
    return true;
  }
  if (type("snow", "maple")) {
    const maple = type("maple"),
      r = Math.min(half - 0.15, maple ? 5.545 : 4.156);
    panel(
      0,
      -0.12,
      4.19,
      r * 2,
      0.098,
      0.201,
      maple ? 0xab8a69 : trim,
      maple ? 11 : 15,
    );
    if (maple) slats(-r * 0.716, 0, 4.49, r * 0.452, 0.24, 0x975936, true);
    for (let j of [-1, 1]) {
      glass(j * r * 0.366, r * 0.554, 1.021, 2.69, 0.283, coal);
      panel(j * r * 0.366, 0.927, 1.042, r * 0.586, 0.681, 0.821, trim, 9);
      if (near)
        panel(j * r * 0.366, 0.17, 0.747, r * 0.534, 0.264, 0.182, paint);
    }
    canopy(0, 2 * r + 0.39, 3.073, paint, 1.94);
    panel(0, 3.23, 4.471, r * 2, 0.306, 0.332, paint);
    word(title, 0, 3.842, 1.759 * r, 1.014, 0.523);
    if (maple) wall(590.25, 1100.622, 0.015).pickup(1.531, 2.654, paint);
    if (near) {
      for (let j of [-1, 1])
        panel(j * r * 0.797, -0.374, 3.067, 0.135, 1.522, 0.146, paint);
      const [x, , z] = pt(0, 0, 3.03);
      paving(x, z, r * 2 + 1.04, 6.034, 0xddd6c9, 3, 0.146, a);
      if (!maple) prop("lot-table", ...pt(-r * 0.63, 0.155, 3.42), -a, 0.889);
      else menu(600.9, 1103.112, east, paint);
    }
    return true;
  }
  if (type("butcher", "strip", "outfitter", "hire")) {
    const butcher = type("butcher"),
      outdoor = type("outfitter"),
      hire = type("hire");
    const u = outdoor ? 22 : hire ? 13.61 : type("strip") ? w * 0.324 : 0;
    const r = outdoor ? 6.65 : hire ? 8.2 : butcher ? 6.4 : 5.3;
    if (outdoor || hire || type("strip")) {
      panel(0, 3.16, 3.417, w, 0.343, 0.879, 0x575250);
      for (let j = 0; j < Math.floor(w / 6); j++) {
        const pos = j * 6 - w / 2 + 3;
        if (Math.abs(pos - u) < r + 2.6 || (outdoor && Math.abs(pos) < 12))
          continue;
        if (type("strip") && Math.abs(pos) < 7.4) continue;
        glass(pos, 4.52, 0.722, 2.783, 0.11);
        panel(pos - 2.82, 0.16, 3.344, 0.344, 0.181, 0.422, 0xd2c1a8, 13);
      }
    }
    portal(u, r * 2, Math.min(top + 0.41, 5.57), paint, 0.632);
    glass(u - r * 0.26, 2.53, 0.132, 2.918, 0.297, coal, true);
    glass(u + r * 0.427, r * 0.76, 0.562, 2.79, 0.189);
    canopy(u, r * 2 + 0.391, 3.072, butcher ? coal : paint, 1.943);
    word(title, u, 4.093, r * 1.858, 1.207, 0.754);
    if (outdoor) roof(u, 2 * r + 0.5, 4.914, 1.427, paint, 1.899);
    if (near) {
      if (butcher)
        for (let j of [-1, 1]) {
          let [x, , z] = pt(j * 10.321, 0, 0);
          loading(x, z, a, 0, 3.959);
        }
      if (hire)
        for (let j = 0; j < 3; j++) {
          let [x, , z] = pt(-16.11 + j * 6.13, 0, 0.59);
          loading(x, z, a, 0, 3.984);
        }
      if (outdoor || butcher) {
        const [x, , z] = pt(u, 0, 6.184);
        paving(x, z, 28, 12.45, 0xacaba8, 4, 0.133, a);
        for (let j = -4; j <= 4; j++)
          if (Math.abs(j) > 1) {
            const [px, , pz] = pt(u + 3 * j, 0, 6.89);
            line(px, pz, 0.107, 5.06, a, trim);
          }
      }
    }
    return true;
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
      if (near && (farm || walmart || type("grocery", "aldi"))) {
        for (let j of [-1, 1]) {
          const [x, , z] = pt(i + j * (r * 0.42), 0, 2.987);
          prop("lot-carts", x, H(x, z) + 0.175, z, -a);
        }
      }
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
      if (farm || walmart) {
        for (let j of [-1, 1])
          for (let k = 0; k < 4; k++) {
            const [x, , z] = pt(j * (10.131 + 2.828 * k), 0, 5.45);
            curb(x, z, 2.493, 1.687, 0xc5bdae, a);
            prop("shop-hedge", x, H(x, z) + 0.311, z, -a, 0.609);
          }
      }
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
  // CFC's post-renovation photographs show 8 square-facing and 11
  // return windows, a paired awning, gable plaque and three finials.
  if (style === "randolph") {
    const c = 0x37343a,
      red = 0x84253f;
    function range(
      e: ReturnType<typeof wall>,
      width: number,
      count: number,
      front: boolean,
    ) {
      e.panel(0, -0.47, top, width, 0.06, 0.25, buff, 15);
      e.panel(0, top - 0.992, top - 0.218, width, 0.22, 0.58, c);
      e.panel(0, top - 0.252, top + 0.07, width + 0.249, 0.278, 0.889, coal);
      if (!near) return;
      for (let i = 0; i < count; i++) {
        const w = width / count,
          u = -width / 2 + (i + 0.5) * w;
        e.panel(u, top - 0.833, top - 0.452, w * 0.733, 0.542, 0.064, cream);
        e.panel(u, top - 0.774, top - 0.523, w * 0.619, 0.586, 0.027, c);
        e.panel(u - 0.5 * w, top - 1.056, top - 0.19, 0.141, 0.472, 0.389, c);
        const sash = (b: number, t: number) => {
          const d = front ? 0.49 : 0.534;
          e.panel(u, b - 0.09, t + 0.11, d * 2.33, 0.242, 0.189, trim);
          e.glass(u, d * 2, b, t, 0.279, trim);
          e.panel(
            u,
            (b + t) * 0.5,
            (b + t) * 0.5 + 0.083,
            d * 2,
            0.434,
            0.079,
            trim,
          );
          e.panel(u, b - 0.254, b - 0.112, d * 2.91, 0.39, 0.46, c);
          e.panel(u, t + 0.108, t + 0.292, d * 2.79, 0.348, 0.411, c);
          g.face(
            [
              e.pt(u - 0.68, t + 0.287, 0.538),
              e.pt(u + 0.68, t + 0.287, 0.538),
              e.pt(u, t + 0.638, 0.538),
            ],
            15,
            c,
          );
          for (let k of [-1, 1])
            e.panel(
              u + k * d * 1.31,
              t - 0.482,
              t + 0.224,
              0.136,
              0.421,
              0.194,
              c,
            );
          e.panel(u, t + 0.294, t + 0.427, 0.135, 0.551, 0.059, trim);
        };
        sash(5.127, top - 2.071);
        if (!front && [3, 6, 8, 9, 10].includes(i)) sash(0.918, 3.036);
      }
    }
    range(f, w, 8, true);
    const side = wall(53.18, 61.572, -0.002);
    range(side, 27.67, 11, false);
    for (let j of [-1, 1]) {
      const k = j * w * 0.247;
      glass(k - 1.26, 2.25, 0.153, 3.196, 0.203, cream, true);
      glass(k + 1.62, 3.02, 0.392, 3.092, 0.209, buff);
      awning(k, w * 0.452, 3.578, red, 1.29);
      for (let u of [-1, 1])
        panel(k + u * w * 0.228, -0.361, 3.931, 0.273, 0.237, 0.608, trim);
    }
    panel(0, 3.49, 4.709, w, 0.292, 0.402, c);
    panel(0, 3.583, 4.621, w - 0.21, 0.486, 0.14, buff);
    word(title, 2.876, 4.074, 6.359, 0.783, 0.62, coal);
    side.glass(-11.52, 3.001, 0.566, 3.191, 0.238, trim);
    side.awning(-11.53, 3.433, 3.48, red);
    panel(0, top - 1.37, top + 0.17, 3.237, 0.467, 0.756, buff);
    for (let j = 0; j < 20; j++) {
      const arc = (i: number, r: number) =>
        pt(
          Math.cos((i * Math.PI) / 20) * r,
          top - 0.178 + Math.sin((i * Math.PI) / 20) * r,
          0.867,
        );
      g.face(
        [pt(0, top - 0.184, 0.867), arc(j, 1.59), arc(j + 1, 1.59)],
        15,
        buff,
      );
      g.face(
        [arc(j, 1.59), arc(j, 1.829), arc(j + 1, 1.829), arc(j + 1, 1.59)],
        15,
        c,
      );
    }
    for (let j of [-1, 0, 1]) {
      const u = j * 1.963,
        b = top + (j ? 0 : 1.458);
      panel(u, b - 0.124, b + 0.329, 0.453, 0.487, 0.497, c);
      panel(u, b + 0.291, b + 0.866, 0.152, 0.487, 0.21, coal);
      panel(u, b + 0.651, b + 0.867, 0.269, 0.486, 0.251, c);
      panel(u, b + 0.802, b + 1.124, 0.088, 0.476, 0.111, c);
    }
    word("RANDOLPH", 0, top + 0.354, 2.299, 0.563, 0.911, c);
    word("1883", 0, top - 0.112, 1.087, 0.401, 0.91, c);
    word("BLOCK", 0, top - 0.53, 1.61, 0.51, 0.91, c);
    return true;
  }

  // Radial fanlight over a stock opening, with a segmented stone archivolt.
  function fan(
    center: number,
    spring: number,
    r: number,
    z: number,
    c: number,
  ) {
    const arc = (j: number, radius: number, depth: number) =>
      pt(
        center + Math.cos((j * Math.PI) / 12) * radius,
        spring + Math.sin((j * Math.PI) / 12) * radius,
        depth,
      );
    for (let i = 0; i < 12; i++) {
      g.face(
        [arc(i, r, z), arc(i + 1, r, z), pt(center, spring, z)],
        10,
        0x607177,
      );
      g.face(
        [
          arc(i, r, z + 0.03),
          arc(i, r + 0.16, z + 0.03),
          arc(i + 1, r + 0.16, z + 0.03),
          arc(i + 1, r, z + 0.03),
        ],
        15,
        i % 2 ? c : 0xd4b897,
      );
      if (near && i % 3 === 0)
        g.face(
          [
            arc(i, r, z + 0.04),
            arc(i + 0.11, r, z + 0.04),
            pt(center, spring, z + 0.04),
          ],
          15,
          c,
        );
    }
  }
  if (type("ledger")) {
    // Former press building. No current tenant assumed.
    panel(0, -0.7, top, w, 0.001, 0.185, 0xd8986f, 1);
    panel(0, -0.41, 0.914, w, 0.132, 0.232, 0xd5c4a9, 8);
    panel(0, top - 0.345, top - 0.171, w, 0.07, 0.471, buff);
    panel(0, top - 0.187, top + 0.065, w, 0.27, 0.35, 0x614233);
    for (let j = 0; j < 5; j++) {
      const mid = w / 2 - 2.09 - 3.526 * j;
      const door = j === 4;
      glass(mid, 2.789, door ? 0.161 : 0.957, 3.821, 0.192, bronze, door);
      if (near) {
        glass(mid, 2.761, 4.236, 5.301, 0.162, bronze);
        fan(mid, 5.301, 1.382, 0.296, buff);
        panel(mid, 3.868, 4.223, 2.831, 0.228, 0.258, buff, 8);
        for (let i = -3; i <= 3; i++)
          panel(mid + i * 0.36, 3.964, 4.116, 0.096, 0.36, 0.05, 0xa48468);
      }
      if (door) word("53", mid, 2.879, 0.491, 0.327, 0.42, buff);
      if (door) canopy(mid, 3.13, 3.413, 0x817665);
    }
    if (near) {
      for (let i = 0; i < 4; i++)
        glass(-w / 2 + 2.97 + i * 5.6, 3.862, 1.48, 3.62, 0.134);
      const ret = wall(-101.92, 60.04, east + 0.004);
      for (let i = 0; i < 4; i++)
        ret.glass(2 + i * 4.22, 2.438, 1.28, 4.26, 0.136);
    }
    return true;
  }
  if (title === "Blessings Primitives") {
    // Cream emporium facade, five lights per storey and a suspended metal marquee.
    panel(0, -0.6, top, w, 0.07, 0.154, 0xf2e4ce, 8);
    panel(0, 3.327, 4.664, w, 0.212, 0.25, cream);
    panel(0, 4.67, 4.821, w, 0.201, 0.326, 0xac9988);
    panel(0, top - 0.28, top + 0.13, w, 0.188, 0.532, buff);
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 2; j++) {
        const q = i * 1.296,
          h = 5.109 + j * 3.41;
        glass(q, 1.018, h, h + 2.815, 0.212, 0xb4a692);
        if (near)
          for (let k = 1; k <= 3; k++)
            panel(
              q,
              h + k * 0.644,
              h + k * 0.644 + 0.035,
              1.055,
              0.379,
              0.026,
              cream,
            );
      }
    glass(0, 1.403, 0.183, 3.214, 0.249, coal, true);
    for (let j of [-1, 1]) {
      glass(j * 2.031, 2.053, 0.43, 3.245, 0.244, 0xbfb8aa);
      panel(j * 3.319, 0.13, 4.474, 0.379, 0.246, 0.433, cream);
      if (near) {
        g.face(
          [
            pt(j * 2.896, 4.942, 0.252),
            pt(j * 2.896, 3.481, 1.84),
            pt(j * 2.961, 3.481, 1.84),
            pt(j * 2.961, 4.942, 0.252),
          ],
          15,
          coal,
        );
        prop("bench", ...pt(j * 2.21, 0.177, 1.077), -a, 0.744);
        for (let i = 0; i < 3; i++)
          panel(
            j * (1.593 + i * 0.447),
            0.723,
            1.11 + i * 0.16,
            0.36,
            0.672,
            0.391,
            [0x894a36, 0x385d54, 0xf4c573][i],
          );
      }
    }
    canopy(0, w - 0.24, 3.394, 0x586257, 1.87);
    word("ORENDORFF EMPORIUM", 0, 3.936, w - 0.365, 0.791, 0.373, 0x634a35);
    word(title, 2.025, 1.917, 1.99, 0.696, 0.489, 0xf4cc87);
    return true;
  }
  if (type("axline")) {
    // This is a single ground-floor bay in the multi-storey medical building.
    const wallColor = 0xe6d5b9;
    panel(0, -0.52, top, w, 0.049, 0.193, wallColor, 13);
    for (let i = -3; i <= 3; i++) {
      const k = i * 5.789;
      panel(k, -0.34, top - 0.22, 5.194, 0.152, 0.16, 0x454955, 9);
      if (near)
        for (let floor = 0; floor < 4; floor++) {
          const base = 6.147 + floor * 3.582;
          glass(k, 4.984, base, base + 2.413, 0.232, 0xb3bbc1);
          panel(k, base - 0.199, base - 0.092, 5.28, 0.261, 0.289, trim);
        }
    }
    panel(0, 5.31, 5.78, w, 0.406, 0.979, cream);
    panel(0, top - 0.26, top + 0.07, w, 0.291, 0.749, buff);
    const x = 9.17;
    panel(0, 0, 5.268, w, 0.259, 0.135, wallColor, 13);
    for (const k of [-17, -11, -5, 1, 14.8, 19.7])
      glass(k, 4.475, 0.827, 4.57, 0.333, 0xc5c4ba);
    glass(x - 5.371, 3.581, 0.166, 3.523, 0.42, trim, true);
    glass(x, 6.458, 0.201, 3.794, 0.412, 0xc2c5bb);
    panel(x, 3.72, 4.822, 6.71, 0.487, 0.261, paint);
    word(title, x - 0.9, 4.248, 4.47, 0.726, 0.649);
    word(title, x, 2.185, 4.16, 0.69, 0.62);
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 12; j++) {
        const p = (i: number, r: number) =>
          pt(
            x + 1.745 + k * 0.539 + Math.cos((i * Math.PI) / 6) * r,
            4.255 + Math.sin((i * Math.PI) / 6) * r,
            0.661,
          );
        const inner = 0.178 - k * 0.05;
        g.face(
          [p(j, inner), p(j, 0.222), p(j + 1, 0.222), p(j + 1, inner)],
          15,
          0xeb4459,
        );
      }
    canopy(x - 6.74, 6.12, 4.628, 0xdad7c6, 3.646);
    for (let j of [-1, 1])
      panel(x - 6.74 + j * 3.039, 0, 4.621, 0.541, 1.04, 1.021, cream);
    if (near) {
      for (let j = 1; j < 4; j++)
        panel(x, j * 0.869 + 0.086, j * 0.869 + 0.154, 6.52, 0.624, 0.04, trim);
      prop("bench", ...pt(x - 0.223, 0.153, 1.687), -a);
      const [cx, , cz] = pt(x - 3, 0, 1.942);
      paving(cx, cz, 4.141, 16.93, 0xdcd2c2, 3, 0.172);
      const [dx, , dz] = pt(x - 3, 0, 3.99);
      line(dx, dz, 0.191, 16.85, 0, 0xc92e27);
    }
    return true;
  }

  // New civic-square units and neighborhood trades. Use independent
  // centerlines for the door and the sign so a side entry reads as such.
  if (
    type(
      "wells",
      "mower",
      "country",
      "supply",
      "mutual",
      "justice",
      "health",
      "keefer",
      "dempster",
      "account",
    )
  ) {
    const bank = type("wells"),
      yard = type("mower"),
      pediment = type("country", "keefer", "dempster", "account");
    const center = type("mutual")
      ? -12
      : bank
        ? -4
        : type("justice")
          ? 2.14
          : 0;
    const span = Math.min(
      w - 0.15,
      type("mutual") ? 16 : bank ? 15 : yard ? 11 : 12.6,
    );
    const bay = bank ? 4.38 : yard ? 4.61 : type("justice") ? 4.05 : 3.23;
    const door =
      center +
      (yard ? 0.291 : bank ? -0.183 : type("health") ? 0.133 : 0) * span;
    const base = bank
      ? 0xd7a679
      : yard
        ? 0xf4eee0
        : pediment
          ? 0xffedd1
          : 0xf0e6d8;
    panel(
      0,
      -0.371,
      top,
      w,
      0.008,
      0.183,
      base,
      bank ? 13 : yard ? 9 : pediment ? 8 : 1,
    );
    panel(0, 0.13, 0.593, w, 0.055, 0.227, 0x928571, 8);
    panel(
      0,
      top - 0.381,
      top + 0.031,
      w,
      0.141,
      0.436,
      bank ? 0x613724 : paint,
      9,
    );
    if (yard) {
      const gate = center - 2.031;
      panel(gate, 0.053, 3.391, 5.139, 0.146, 0.211, coal);
      for (let i = 0; i < 8; i++)
        panel(
          gate,
          0.17 + i * 0.388,
          0.546 + i * 0.388,
          4.83,
          0.274,
          0.068,
          0xe8e2d5,
          9,
        );
      for (let j = -2; j <= 2; j++)
        panel(gate + j * 0.912, 2.229, 2.51, 0.757, 0.348, 0.032, coal, 10);
      panel(0, 3.46, 4.823, w, 0.184, 0.32, coal);
      panel(0, 3.377, 3.498, w, 0.242, 0.328, paint);
      word(title, 0, 4.164, w * 0.889, 1.062, 0.363);
      if (near) {
        for (let i = 0; i < 3; i++)
          prop(
            "front-mower",
            ...pt(-4.06 + i * 1.947, 0.149, 1.59),
            -a + 0.55,
            0.936,
          );
        for (let i = 0; i < 3; i++)
          panel(1.302 + i * 1.739, 0.148, 1.087, 0.109, 0.852, 0.117, yellow);
      }
    } else {
      if (pediment) {
        if (type("account")) {
          panel(
            center,
            top - 0.16,
            top + 0.731,
            span * 0.657,
            0.114,
            0.572,
            paint,
          );
          panel(
            center,
            top + 0.683,
            top + 0.814,
            span * 0.698,
            0.319,
            0.476,
            buff,
          );
        } else if (type("keefer")) {
          for (let j = 0; j < 4; j++)
            glass(center + (j - 1.5) * 2.402, 2.017, 4.58, 5.647, 0.166);
        } else
          roof(
            center,
            span,
            top - 0.146,
            type("country") ? 1.067 : 1.954,
            0x514842,
            1.46,
          );
        canopy(
          center,
          bay + 1.27,
          3.047,
          type("dempster") ? paint : buff,
          1.985,
        );
        for (let j of [-1, 1])
          panel(
            center + j * (bay / 2 + 0.291),
            0.14,
            3.21,
            0.235,
            1.545,
            0.22,
            cream,
          );
      }
      for (let side of [-1, 1]) {
        const l =
          side < 0 ? center - span / 2 + 0.57 : door + bay * 0.5 + 0.267;
        const r =
          side < 0 ? door - bay * 0.5 - 0.267 : center + span / 2 - 0.57;
        if (r - l > 0.51)
          glass(
            (l + r) / 2,
            r - l,
            0.791,
            2.962,
            0.164,
            pediment ? trim : coal,
          );
      }
      if (bank) {
        panel(center, 3.103, 5.441, span, 0.21, 0.481, 0xd9b489, 13);
        panel(center, 5.203, 5.542, span + 0.185, 0.398, 0.626, bronze);
        word("WELLS FARGO", center, 4.174, 10.563, 1.51, 0.473, paint);
        panel(
          center + span * 0.365,
          0.19,
          3.199,
          2.891,
          0.348,
          0.835,
          0x756957,
          13,
        );
        panel(center + span * 0.365, 0.477, 2.631, 1.319, 0.771, 0.17, paint);
        panel(center + span * 0.365, 1.054, 1.961, 1.13, 0.864, 0.093, coal);
        panel(
          center + span * 0.365,
          1.238,
          1.711,
          0.682,
          0.921,
          0.057,
          0x91adb8,
        );
        word("ATM", center + span * 0.365, 2.272, 0.961, 0.383, 0.882, trim);
      } else {
        panel(center, 3.157, 4.396, span, 0.215, 0.421, paint);
        panel(center, 4.385, 4.493, span + 0.116, 0.31, 0.413, cream);
        if (near) {
          if (type("mutual", "justice"))
            for (let j of [-1, 1]) {
              const pos = center + j * span * 0.525;
              panel(pos, -0.19, top + 0.227, 0.673, 0.308, 0.74, 0xccb9a1, 8);
              panel(pos, 3.29, 4.28, 0.212, 0.715, 0.12, buff);
            }
          if (type("supply")) canopy(center, span, 3.053, 0x4c5c65, 1.588);
          if (type("health"))
            for (let j of [-1, 1])
              panel(
                j * span * 0.481,
                0.04,
                4.119,
                0.463,
                0.286,
                0.537,
                0x557265,
                9,
              );
        }
        word(title, center, 3.819, span * 0.924, 1.031, 0.463);
      }
      if (near)
        for (let x = -w / 2 + 2.392; x < w / 2 - 1.82; x += 4.808) {
          if (Math.abs(x - center) < span / 2 + 1.926) continue;
          glass(x, 3.117, 0.881, 2.875, 0.172);
          if (type("mutual", "supply")) glass(x, 2.689, 4.25, 5.991, 0.152);
          else awning(x, 3.427, 3.28, bank ? bronze : paint, 0.941);
        }
    }
    glass(door, bay * 0.69, 0.169, 2.929, 0.289, coal, true);
    if (!pediment && !type("supply"))
      canopy(door, bay, 3.046, bank ? bronze : paint, 1.847);
    if (near) {
      for (let j of [-1, 1]) {
        panel(
          door + j * bay * 0.415,
          0,
          3.053,
          0.279,
          0.293,
          0.592,
          bank ? 0xb69473 : cream,
          8,
        );
        if (!yard)
          prop(
            "lot-planter",
            ...pt(center + j * (span / 2 - 0.586), 0.157, 1.286),
            -a,
            0.78,
          );
      }
      const [x, , z] = pt(center, 0, 1.65);
      paving(x, z, span, 3.101, 0xd6cdbd, 3, 0.153, a);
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
        if (title === "Black Crow Candle Co." && u < -12) continue;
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

  if (
    near &&
    (rowshop ||
      type("maple", "flower", "floral", "office", "snow", "bank", "drug"))
  ) {
    for (const side of [-1, 1]) {
      const [x, , z] = pt(s + side * (half - 0.688), 0, 1.041);
      prop("lot-planter", x, H(x, z) + 0.139, z, side * 0.82, 0.942);
    }
    if (type("cafe", "tap", "tea", "sushi", "jewel", "flower", "arcade")) {
      const [x, , z] = pt(s, 0, 1.21);
      paving(x, z, width, 2.362, 0xe9dfcf, 3, 0.167, a);
      for (let k = -Math.floor(width / 4); k <= Math.floor(width / 4); k++) {
        const [u, , v] = pt(s + k * 1.911, 0, 1.21);
        line(u, v, 0.023, 2.335, a, 0x958577);
      }
    }
  }
  if (near && type("cafe", "jewel", "tap") && !type("billy")) {
    const shade = type("cafe") ? 0x944e65 : paint;
    for (let j of [-1, 1]) {
      const k = s + j * half * 0.743;
      panel(k, 2.114, 2.506, 0.182, 0.691, 0.183, 0xffdc9f);
      panel(k, 2.519, 2.603, 0.259, 0.678, 0.287, bronze);
      panel(k, 2.083, 2.167, 0.257, 0.678, 0.28, bronze);
      panel(k, 2.236, 2.356, 0.078, 0.427, 0.47, shade);
    }
  }
  if (near && title === "Princess Creations") {
    for (let j = 0; j < 15; j++) {
      const k = s - half + (j * width) / 15;
      g.face(
        [
          pt(k, 3.398, 0.132),
          pt(k + 0.27, 3.398, 0.132),
          pt(k + 0.27, 2.686, 1.182),
          pt(k, 2.686, 1.182),
        ],
        15,
        0xe5baad,
      );
    }
    for (let i = 0; i < 3; i++)
      glass(1.91 + i * 4.221, 3.89, 0.642, 2.853, 0.133);
  }
  if (near && rowshop) {
    // Paired corbels and dentil blocks, raised eyebrow heads and tall double-hung sashes.
    const n = Math.max(2, Math.round(w / 3.1));
    const period = top > 7.1 && !type("studio", "office");
    if (period) {
      panel(0, top - 0.189, top + 0.066, w + 0.213, 0.319, 0.691, buff, 8);
      panel(0, top - 0.286, top - 0.183, w + 0.264, 0.428, 0.432, bronze);
      for (let j = 0; j < n; j++) {
        const x = w * ((j + 0.5) / n - 0.5);
        const h =
          4.21 +
          ((top - 4.12) / Math.max(1, Math.round((top - 4.12) / 3.28))) * 0.62;
        for (let k of [-1, 1]) {
          panel(
            x + k * 0.43,
            top - 0.663,
            top - 0.371,
            0.159,
            0.249,
            0.513,
            buff,
            8,
          );
          if (h < top - 0.474) {
            g.face(
              [
                pt(x, h + 0.493, 0.442),
                pt(x + k * 0.861, h + 0.218, 0.442),
                pt(x + k * 0.861, h + 0.054, 0.442),
                pt(x, h + 0.314, 0.442),
              ],
              15,
              paint,
            );
          }
        }
        if (h < top - 0.434)
          panel(x, h + 0.174, h + 0.507, 0.164, 0.421, 0.147, buff, 8);
      }
    }
    for (let j of [-1, 1]) {
      const x = s + j * (half - 0.373);
      panel(x, 0.123, 0.681, 0.648, 0.358, 0.677, 0xd1bb98, 8);
      panel(x, 2.935, 3.218, 0.644, 0.33, 0.668, trim, 8);
      panel(x, 3.227, 3.334, 0.761, 0.394, 0.728, bronze);
    }
  }
  if (
    type(
      "spa",
      "griddle",
      "barber",
      "optic",
      "salon",
      "spine",
      "law",
      "counsel",
      "hulvey",
    ) ||
    title === "The Rose Tattoo Co."
  ) {
    const offset = type("barber", "salon", "griddle")
      ? -1
      : type("optic", "spa")
        ? 1
        : 0;
    const entry = width * 0.277 * offset,
      bay = Math.min(1.758, width * 0.275);
    const bronzeWork = type("optic", "hulvey", "counsel", "law");
    const casing = bronzeWork ? 0x453630 : type("spa") ? 0x506c5c : paint;
    const detail = bronzeWork ? 0xd9bc81 : trim;
    panel(0, -0.393, 4.18, width, 0.113, 0.207, casing);
    glass(entry, bay, 0.157, 2.962, 0.218, casing, true);
    for (const j of [-1, 1]) {
      const l = j < 0 ? -half + 0.29 : entry + bay * 0.5 + 0.279;
      const r = j < 0 ? entry - bay * 0.5 - 0.279 : half - 0.29;
      if (r - l > 0.49) {
        const mid = (l + r) / 2;
        glass(mid, r - l, 0.647, 2.924, 0.361, casing);
        panel(mid, 0.131, 0.516, r - l - 0.177, 0.233, 0.102, detail);
        panel(mid, 0.194, 0.462, r - l - 0.336, 0.295, 0.043, casing);
        if (near) {
          for (let k = 0; k < Math.floor(r - l); k++)
            panel(l + 0.4 + k, 2.456, 2.89, 0.028, 0.573, 0.033, detail);
          if (type("spa", "salon", "spine"))
            for (let k = 0; k < 8; k++)
              panel(
                mid,
                1.113 + 0.133 * k,
                1.196 + 0.133 * k,
                r - l - 0.119,
                0.561,
                0.021,
                0x96a4a1,
              );
          if (type("griddle"))
            for (let k = 0; k < 8; k++)
              panel(
                l + ((k + 0.5) * (r - l)) / 8,
                0.791,
                1.057,
                (r - l) / 8,
                0.579,
                0.041,
                k % 2 ? trim : paint,
              );
        }
      }
      const k = j * (half - 0.129);
      panel(k, 0.127, 4.31, 0.226, 0.301, 0.417, casing);
      panel(k, 0.291, 3.041, 0.067, 0.527, 0.045, detail);
      panel(k, 2.899, 3.087, 0.394, 0.512, 0.314, detail);
    }
    panel(0, 3.011, 4.169, width, 0.259, 0.416, paint);
    for (const h of [3.085, 4.083])
      panel(0, h, h + 0.042, width - 0.14, 0.483, 0.036, detail);
    if (near && title === "The Rose Tattoo Co.") {
      for (let side of [-1, 1])
        for (let j = 0; j < 6; j++) {
          const mid = (j * Math.PI) / 3;
          const point = (d: number, r: number) =>
            pt(
              side * 1.654 + r * Math.cos(mid + d),
              1.636 + r * Math.sin(mid + d),
              0.573,
            );
          g.face(
            [
              point(0, 0.148),
              point(0.21, 0.447),
              point(0.75, 0.447),
              point(1, 0.148),
            ],
            15,
            0xdb8076,
          );
        }
    }
    word(title, 0, 3.608, width * 0.91, 0.876, 0.521, detail);
    if (type("optic", "barber", "griddle", "spa", "salon"))
      awning(0, width - 0.198, 3.053, paint, 1.341);
    else canopy(entry, bay + 0.719, 3.018, casing, 1.24);
    if (near) {
      if (type("barber"))
        prop("front-barber", ...pt(half - 0.285, 1.921, 0.443), -a, 0.997);
      if (type("optic"))
        prop("front-lenses", ...pt(-1.043, 1.632, 0.684), -a, 1.055);
      if (type("griddle"))
        for (let j = -4; j <= 4; j++) {
          const x = (j * width) / 10;
          g.face(
            [
              pt(x - 0.126, 3.065, 0.129),
              pt(x + 0.126, 3.065, 0.129),
              pt(x + 0.126, 2.344, 1.348),
              pt(x - 0.126, 2.344, 1.348),
            ],
            15,
            buff,
          );
        }
      if (bronzeWork && top > 7.8) {
        for (let j of [-1, 1])
          panel(
            j * (w / 2 - 0.203),
            4.212,
            top - 0.39,
            0.32,
            0.216,
            0.396,
            buff,
            8,
          );
      }
    }
    return true;
  }
  if (type("chamber")) {
    panel(0, -0.25, 5.214, w, 0.064, 0.124, 0xe6dccc, 8);
    panel(0, 3.237, 5.194, w, 0.41, 0.726, trim);
    panel(0, 3.445, 4.99, w - 0.366, 0.783, 0.048, coal);
    word("SPOON RIVER PARTNERSHIP", 0, 4.39, w * 0.823, 0.341, 0.874);
    panel(0, 4.136, 4.166, w * 0.524, 0.853, 0.028, trim);
    word(title, 0, 3.905, w * 0.805, 0.343, 0.874);
    panel(-1.29, 0.094, 2.893, 1.221, 0.167, 0.243, 0x182852);
    glass(-1.29, 0.737, 0.877, 2.485, 0.232, trim);
    glass(-1.29, 0.921, 2.722, 3.065, 0.17, trim);
    glass(0.811, 2.353, 0.522, 2.583, 0.24, trim);
    panel(0.811, 2.496, 2.737, 2.34, 0.351, 0.217, 0x20363b);
    for (let j = 0; j < 15; j++) {
      const arc = (i: number, r: number) =>
        f.pt(
          0.811 + Math.cos((i * Math.PI) / 15) * r,
          2.64 + Math.sin((i * Math.PI) / 15) * 0.49 * r,
          0.487,
        );
      g.face(
        [pt(0.811, 2.586, 0.487), arc(j, 1.175), arc(j + 1, 1.175)],
        10,
        0x8f9b93,
      );
      g.face(
        [arc(j, 1.175), arc(j, 1.279), arc(j + 1, 1.279), arc(j + 1, 1.175)],
        15,
        trim,
      );
    }
    for (const j of [-1, 1]) {
      panel(j * (half - 0.128), -0.325, 5.177, 0.351, 0.498, 1.065, trim);
      panel(j * 1.235, 4.723, 4.987, 0.067, 1.014, 0.537, coal);
      panel(j * 1.235, 4.686, 4.818, 0.394, 1.233, 0.336, coal);
      panel(j * 1.235, 4.655, 4.698, 0.292, 1.243, 0.261, trim);
      if (near) prop("lot-planter", ...pt(j * 1.968, 0.177, 1.296));
      glass(j * 0.93, 1.246, 5.745, 8.146, 0.16, 0x453d35);
    }
    return true;
  }
  if (type("tea")) {
    const s = 7.588,
      r = 7.863;
    windowRow(-half, 3.378, 0.726, 2.947);
    panel(s, 0.028, 4.337, r, 0.18, 0.311, paint, 9);
    glass(s - 1.074, 3.621, 0.488, 2.813, 0.271, cream);
    glass(s + 2.059, 1.88, 0.146, 2.819, 0.277, cream, true);
    panel(s, 2.865, 4.31, r, 0.292, 0.32, paint);
    if (near) {
      for (let j = 0; j < 41; j++)
        panel(
          s - r / 2 + 0.092 + (j * r) / 41,
          2.905,
          4.28,
          0.022,
          0.471,
          0.029,
          0x193e38,
        );
      panel(s, 3.421, 3.572, 6.758, 0.558, 0.069, coal);
      prop("lot-cup", ...pt(s, 3.575, 0.662), -a);
      menu(63.24, 78.43, north, paint);
      word("52", s + 2.031, 2.573, 0.38, 0.21, 0.562);
    }
    return true;
  }

  if (type("sushi", "flower", "studio", "office")) {
    const span = width;
    const entry = s + span * (type("sushi") ? 0.212 : -0.207);
    windowRow(s - half + 0.311, entry - 1.239, 0.628, 2.831);
    windowRow(entry + 1.239, s + half - 0.311, 0.628, 2.831);
    glass(entry, 2.033, 0.14, 2.857, 0.279, bronze, true);
    panel(s, 3.133, 4.271, span, 0.136, 0.346, paint);
    word(
      title,
      s,
      3.734,
      Math.min(span * 0.821, title.length * 0.669),
      0.921,
      0.413,
    );
    if (type("studio", "office")) {
      canopy(entry, 3.59, 3.088, paint, 1.495);
      for (let j of [-1, 1])
        panel(
          s + j * (half - 0.54),
          0.248,
          3.161,
          0.424,
          0.339,
          0.617,
          buff,
          8,
        );
      if (type("office") && near) {
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 2; k++) {
            let x = span * 0.081 + j * 0.651,
              h = 1.193 + k * 0.578;
            panel(x, h, h + 0.482, 0.567, 0.454, 0.024, trim);
            panel(x, h + 0.126, h + 0.44, 0.483, 0.481, 0.023, 0x7d9486);
          }
      }
    } else {
      awning(s, span, 3.186, type("sushi") ? coal : paint, 1.52);
      if (type("flower")) {
        if (near)
          prop("shop-flowers", ...pt(s + 1.246, 0.131, 1.076), -a, 0.817);
      } else {
        if (type("sushi"))
          slats(s - half + 0.701, 0.234, 3.082, 1.093, 0.334, 0xb07f58, true);
        for (let j of [-1, 1]) {
          let u = entry + j * 1.37;
          panel(u, 2.036, 2.984, 0.047, 0.957, 0.055, bronze);
          panel(u, 1.786, 2.353, 0.312, 0.957, 0.31, 0xbc321e);
          for (let k = 0; k < 4; k++)
            panel(
              u,
              1.808 + k * 0.156,
              1.849 + k * 0.156,
              0.334,
              0.957,
              0.34,
              yellow,
            );
        }
      }
    }
    return true;
  }
  if (title === "Official Time-Out") {
    const back = wall(91.02, 103.982, -0.031);
    back.panel(0, -0.184, 4.675, 15.272, 0.115, 0.431, 0x464449, 9);
    for (const j of [-1, 1]) {
      back.glass(j * 4.39, 4.993, 0.969, 3.248, 0.298, coal);
      back.panel(j * 4.39, 0.831, 0.943, 5.11, 0.631, 0.611, 0xb19369);
      back.panel(j * 2.281, 0.047, 3.48, 0.214, 2.469, 0.23, trim);
      back.panel(j * 2.281, 0.118, 0.737, 1.19, 2.469, 1.219, 0xe0d3ba, 3);
      if (near) prop("bench", ...back.pt(j * 5.21, 0.15, 2.213), 0.031);
    }
    back.glass(0, 1.733, 0.115, 2.865, 0.294, coal, true);
    back.canopy(0, 5.147, 3.246, coal, 2.853);
    for (let j = 0; j < 16; j++) {
      const u = (j * 4.96) / 16 - 2.48,
        v = u + 0.31;
      const arc = (x: number, h: number) =>
        back.pt(x, 3.274 + h * (1 - 0.124 * x * x), 2.91);
      g.face([arc(u, 0), arc(v, 0), arc(v, 1.543), arc(u, 1.543)], 9, 0x403f46);
      g.face(
        [arc(u, 1.503), arc(v, 1.503), arc(v, 1.634), arc(u, 1.634)],
        15,
        coal,
      );
    }
    back.word("OFFICIAL TIME OUT", 0, 3.874, 4.388, 0.613, 3.009);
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
    if (showroom) {
      portal(half - 1.4, 3.33, top + 0.45, paint);
      panel(0, 3.36, 4.78, width, 0.372, 0.611, paint);
      word(title, 0, 4.082, width * 0.9, 1.036, 0.738);
      canopy(half - 1.41, 3.301, 3.082, coal, 1.62);
    } else trade(-1.45, trim, 4.15, paint);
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
    if (near) {
      paving(36, -728.89, 54, 25.71, 0xbbb6ae);
      for (let j = 0; j < 14; j++)
        line(20.5 + j * 3, -735, 0.112, 5.29, 0, trim);
      bin(17.129, -715.51);
      for (let j of [-1, 1])
        corner.panel(j * 4.296, 0.074, 7.449, 0.431, 0.497, 0.51, buff, 8);
      corner.panel(0, 5.342, 5.553, 8.829, 0.487, 0.431, cream);
      corner.word("W", 0, 6.48, 1.93, 1.471, 0.645, paint, trim);
    }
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
      for (let j of [-2, 1, 4]) prop("lot-table", ...pt(j, 0.12, 6), -a);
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
      for (let j = 0; j < 12; j++) {
        const u = 6.19 + j * 0.535;
        g.face(
          [
            side.pt(u, 3.95, 0.131),
            side.pt(u + 0.179, 3.95, 0.131),
            side.pt(u + 0.179, 3.232, 1.638),
            side.pt(u, 3.232, 1.638),
          ],
          15,
          buff,
        );
      }
      for (let j = 0; j < 10; j++) {
        const u = -11.782 + j * 0.987;
        side.panel(u, 0.251, 1.55, 0.066, 3.84, 0.063, 0xb47854);
      }
      side.panel(3.48, 0.21, 3.91, 2.42, 0.81, 0.14, 0x874128);
      g.face(
        [
          side.pt(2.27, 3.91, 0.887),
          side.pt(4.69, 3.91, 0.887),
          side.pt(3.96, 4.8, 0.887),
          side.pt(3, 4.8, 0.887),
        ],
        15,
        0x884526,
      );
      side.panel(3.48, 1.198, 3.22, 2.29, 0.887, 0.024, 0xeec28b);
      side.panel(3.48, 6.827, 7.165, 1.116, 0.851, 0.159, paint);
      side.panel(2.66, 0.472, 3.812, 0.149, 0.897, 0.012, 0xb96b42);
      side.panel(3.48, 4.78, 7.12, 0.96, 0.81, 0.14, 0x8a4529);
      side.word(title, 3.48, 2.12, 2.36, 1.23, 0.911, buff, paint);
      for (let j = 0; j < 7; j++)
        side.panel(-12 + j * 1.6, 0.158, 1.97, 0.105, 3.75, 0.132, bronze);
      side.panel(-7.2, 0.17, 1.63, 9.6, 3.75, 0.079, 0x85594c, 11);
      side.awning(-7.2, 9.6, 3.92, coal, 3.51);
    }
  }
  if (type("elm")) {
    panel(0, -0.51, 4.29, w, 0.076, 0.27, cream);
    panel(-1.63, -0.41, 4.963, 4.316, 0.44, 1.02, 0xe8dcc9);
    for (const [x, h, span] of [
      [-1.63, 4.962, 4.46],
      [0, 4.27, w],
    ]) {
      panel(x, h - 0.09, h + 0.166, span, 0.304, x ? 0.1 + 1.473 : 0.226, buff);
      panel(
        x,
        h + 0.14,
        h + 0.225,
        span + 0.111,
        0.321,
        x ? 1.61 : 0.342,
        0x998974,
      );
    }
    glass(-1.63, 2.635, 1.067, 2.681, 1.011, bronze);
    glass(-4.652, 1.489, 0.846, 2.698, 0.294, bronze);
    glass(2.339, 2.126, 0.152, 2.813, 0.244, coal, true);
    awning(2.88, 5.26, 3.35, coal, 1.372);
    awning(-4.684, 2.272, 3.37, coal, 1.385);
    const [peakX, , peakZ] = pt(-1.63, 0, 0.932),
      peak = wall(peakX, peakZ, a);
    peak.awning(0, 3.541, 3.582, coal, 1.188);
    const eastReturn = wall(310.61, 61.271, east);
    for (let i = 0; i < 5; i++) {
      const mid = 2.86 + i * 4.723;
      eastReturn.panel(mid, 3.816, 4.137, 4.636, 0.168, 0.291, buff);
      eastReturn.panel(mid - 2.317, 0.095, 4.21, 0.147, 0.125, 0.317, 0x92847a);
      if (i < 3) {
        eastReturn.glass(mid, 2.826, 1.063, 2.796, 0.185);
        eastReturn.awning(mid, 3.502, 3.403, coal);
      }
    }
    if (near) {
      word(title, -1.63, 2.891, 3.362, 0.483, 2.191, cream);
      word("BREAKFAST", -4.68, 2.626, 2.041, 0.292, 1.448);
      word("LUNCH", 2.79, 2.62, 1.683, 0.292, 1.445);
      for (let i of [-1, 1])
        prop("bench", ...pt(-1.63 + i * 1.094, 0.159, 1.638), -a, 0.837);
      const ret = wall(298.687, 61.25, west - 0.005);
      for (let i = -4; i < 0; i++) {
        ret.glass(i * 3.681, 2.58, 0.993, 2.67);
        ret.awning(i * 3.681, 2.843, 3.32, coal);
      }
    }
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
    panel(s, 3.43, 4.65, width + 0.71, 0.14, 0.36, coal);
    panel(s, -0.36, 5.61, 3.61, -0.14, 0.35, 0x464240);
    slats(s + 2.22, 0.32, 4.55, 1.87, 0.307, 0xa67347, true);
    canopy(s, width, 3.17, coal, 1.63);
    word(title, s - 1.04, 4.15, 5.84, 0.981, 0.53);
    word("LIVE MÁS", s + 3.97, 3.98, 2.41, 0.72, 0.56, trim, paint);
    wall(2.94, -167.8, north + 0.021).pickup(-4, 2.67, paint);
    windowRow(5.46, half + 11, 0.51, 2.84, 0.85);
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
      if (near) {
        for (let j = 0; j < 7; j++)
          line(-61.12, -310.332 - j * 0.786, 3.493, 0.329, 0, 0xfede65);
        for (let i = 0; i < 14; i++) {
          let t = (i * Math.PI) / 14;
          curb(
            -50.31 + 8.29 * Math.sin(t),
            -322.51 + 8.39 * Math.cos(t),
            1.922,
            0.23,
            0xe1daca,
            -t,
          );
        }
        menu(-78.91, -325.48, north, paint);
        bin(-55.68, -316.98);
      }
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
    panel(s, 3.24, 4.31, width, 0.144, 0.32, paint);
    word(
      title,
      s,
      3.79,
      Math.min(width * 0.91, title.length * 0.534),
      0.922,
      0.403,
    );
    for (let j of [-1, 1])
      panel(s + j * (half - 0.14), -0.24, 4.37, 0.41, 0.227, 0.48, buff, 8);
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
