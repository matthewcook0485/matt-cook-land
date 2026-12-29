// Static lot dressing. Each tuple gives the pavement anchor, yaw to +Z and
// silhouette. The section that owns the storefront owns the instances too.
import { register } from "./register.ts";
type Stall = [number, number, number, "truck" | "sedan" | "silver" | "wagon"];
const bySite: Record<string, Stall[]> = {
  market: [
    [19.3, -1180.4, 4.22, "silver"],
    [24.7, -1177.2, 2.071, "truck"],
    [24.7, -1161.1, 2.071, "sedan"],
    [19.3, -1154.6, 4.22, "wagon"],
    [36.3, -1180.4, 5.213, "sedan"],
    [36.3, -1170.74, 5.213, "silver"],
    [41.7, -1167.52, 1.071, "truck"],
    [41.7, -1151.42, 1.071, "wagon"],
    [53.3, -1151.42, 4.212, "wagon"],
    [58.7, -1180.4, 2.071, "silver"],
    [53.3, -1161.1, 4.212, "sedan"],
    [58.7, -1157.88, 2.071, "silver"],
    [70.3, -1170.74, 5.213, "silver"],
    [75.7, -1180.4, 1.071, "truck"],
    [75.7, -1154.64, 1.071, "sedan"],
  ],
  arches: [
    [5.8, -1081.48, 2.16, "sedan"],
    [5.8, -1059.4, 2.16, "silver"],
    [25.485, -1088, 0.56, "silver"],
    [16.6, -1071, 3.14, "wagon"],
    [26.2, -1071, 0, "truck"],
    [74, -1061.46, 5.03, "silver"],
    [74, -1086.18, 5.03, "sedan"],
  ],
  burger: [
    [57.42, -228, 0, "wagon"],
    [76.74, -240.62, 3.14, "sedan"],
    [54.66, -240.62, 3.14, "silver"],
    [82.26, -228, 0, "truck"],
    [51.9, -271, 0, "sedan"],
    [76.74, -271, 0, "silver"],
  ],
  arbys: [
    [-74.8, -303, 0.46, "wagon"],
    [-51.2, -303, 0.46, "silver"],
  ],
  drug: [
    [51, -735, 3.14, "truck"],
    [28, -735, 0, "sedan"],
    [25, -735, 0, "silver"],
  ],
  dairy: [
    [-47.75, -1043, 0, "silver"],
    [-36.95, -1043, 3.14, "wagon"],
  ],
};
export function stalls(id: string): Stall[] {
  return bySite[register[id]?.[1]] ?? [];
}
export function vehicleHull([x, z, a, kind]: Stall) {
  const u = Math.cos(a),
    v = Math.sin(a),
    l = kind === "truck" ? 2.45 : 2.27,
    w = kind === "sedan" || kind === "silver" ? 0.924 : 1;
  return [
    [-w, -l],
    [w, -l],
    [w, l],
    [-w, l],
  ].flatMap(([i, j]) => [x + u * i + v * j, z - v * i + u * j]);
}

// Mapped station roofs. Width, rotation and island offsets are shared by
// visuals and the local walk blockers. Open lanes remain traversable.
export const islands: Record<string, [number, number, number[]]> = {
  "Bc91fd0f3-e4c7-415a-89d8-cf3d52ccb7da": [33.27, 0.016, [-12, -4, 4, 12]],
  "Bf68296c4-245c-4974-b540-8d492f32550e": [
    42.75,
    -0.002,
    [-16.2, -8.1, 0, 8.1, 16.2],
  ],
  "B466813ae-1963-4766-8325-da31fc9c031f": [23.46, 0, [-7.7, 0, 7.7]],
};
