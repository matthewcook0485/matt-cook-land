// Two separately paved lanes and a small parking court, traced from 2025
// NAIP page 41. Retain independent entry points, with no invented through
// road across the grass at their ends. The named street network is untouched.
export const drives=[
 {p:[[448.1,2793.9],[447.1,2813.6],[447.5,2833.75],[445.8,2848.25],[442.4,2853.45],[435.5,2854.45],[411.2,2854.1],[397,2854.35],[384.35,2853.9]],w:3.15},
 {p:[[530.5,2856.1],[519,2856.65],[503.6,2856.3],[478,2856.1],[456.25,2855.5]],w:3.45,light:true},
 {p:[[453.8,2856.5],[453.3,2832],[454.45,2815.1]],w:3.45,light:true},
 {p:[[503.5,2858.3],[503.4,2819.55],[493.2,2816.5]],w:3.2,light:true},
 ...[395.9,409.55,430.55,462.6,479.2,495.5,512.8].map(x=>({p:[[x,2854.9],[x,2867.95]],w:2.62,light:true})),
 {p:[[423.9,2854.3],[424.25,2834.2]],w:2.74,light:true},
 {p:[[393.55,2854.2],[393.55,2835.1]],w:2.61,light:true}
]
// These three cameras stand in walkable lanes outside the route graph.
// Use ordinary route endpoints when driving there.
export const laneStops={968:[398.68,2854.15],3950:[430.29,2854.35],4378:[-2240.51,-1720.75]}
