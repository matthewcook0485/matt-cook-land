// Keep one draw per material and cell. Geometry and collision stay resident.
// Each triangle belongs to exactly one cluster, including road edge triangles.
// Expand each bound to the actual triangle, never the nominal grid square.
export function clusters(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  size: number,
) {
  const groups = new Map<
    number,
    {
      x0: number;
      x1: number;
      z0: number;
      z1: number;
      y0: number;
      y1: number;
      indices: number[];
    }
  >();
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i];
    const key =
      Math.floor(positions[a] / size) * 65536 +
      Math.floor(positions[a + 2] / size);
    let g = groups.get(key);
    if (!g)
      groups.set(
        key,
        (g = {
          x0: Infinity,
          z0: Infinity,
          y0: Infinity,
          x1: -Infinity,
          z1: -Infinity,
          y1: -Infinity,
          indices: [],
        }),
      );
    for (let j = i; j < i + 3; j++) {
      const k = indices[j] * 3,
        x = positions[k],
        y = positions[k + 1],
        z = positions[k + 2];
      g.x0 = Math.min(g.x0, x);
      g.x1 = Math.max(g.x1, x);
      g.y0 = Math.min(g.y0, y);
      g.y1 = Math.max(g.y1, y);
      g.z0 = Math.min(g.z0, z);
      g.z1 = Math.max(g.z1, z);
      g.indices.push(indices[j]);
    }
  }
  return Array.from(groups.values(), (g) => ({
    ...g,
    indices:
      positions.length > 196605
        ? new Uint32Array(g.indices)
        : new Uint16Array(g.indices),
    visible: true,
  }));
}

// Keep public space and props on either side of the variable shell ranges.
// Ranges are contiguous and ordered in the source batch.
export function packShells(
  source: Uint16Array | Uint32Array,
  packed: Uint16Array | Uint32Array,
  spans: { start: number; end: number; on: boolean }[],
) {
  let end = 0,
    cursor = 0;
  for (const span of spans) {
    if (span.on) continue;
    packed.set(source.subarray(cursor, span.start), end);
    end += span.start - cursor;
    cursor = span.end;
  }
  packed.set(source.subarray(cursor), end);
  return end + source.length - cursor;
}
