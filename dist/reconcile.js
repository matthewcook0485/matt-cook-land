import {sectionFit} from './section-fit.js'
import {alignParkStreets} from './park-road.js'
// Geometric exceptions found during comparison with the Canton NAIP mosaic.
// Retain original feature IDs and input coordinates in the source data.
// The plaza and the cleared site southeast of W Locust and N Ave I use the
// later aerial interpretation in the game and in its map.
export const removed=new Set([4906,360,468,469,772,1063,1294,1754,1922,2069,2254,3451,3646,3967,4045,4562,4790,4859,5924,6018,6440,6764])
// See reference/obsolete.md for the 2022 and 2025 checks.
for(const id of [138,226,256,333,430,532,818,1082,1238,1347,1547,1569,1682,1835,1845,1877,1942,2020,2050,2106,2195,2239,2269,2412,2562,2619,2716,2801,2894,2961,3042,3877,3883,3984,4022,4396,4455,4472,4673,4675,4711,4933,5053,5074,5234,5304,5664,5711,5726,5753,5758,5983,6009,6073,6233,6387,6615,6682,6875,6907,6964,7101,7129,7173,7546,7650,7750,7753])removed.add(id)
// Lake structures use custom geometry. Three outdated outlines overlap the new industrial and roadside models.
for(const id of [7673,7203,4397,3535,522])removed.add(id)
// Locust corridor clears. See reference/locust.md.
for (const id of [1108,1220,2275]) removed.add(id)
export function cityStreets(graph){
 for(const [id,e] of Object.entries(graph.edges)){
   if(id==='15573287-0-0'){delete graph.edges[id];continue}
   if(e.city_m>0)e.playable=true
   sectionFit(e)
   // Game label inferred from the connected Maple stub and the paired
   // 895 / 900 W Maple exteriors. Preserve the source segment geometry.
   if(id==='15573783-0-0'&&!e.name)e.name='W Maple St'
   // Shift the middle of a service alley west of a footprint near Locust.
   // Preserve its street connections, including the short approach at either end.
   if(id==='15565928-0-0'){
     e.xz=[e.xz[0],[-629.75,279],[-631.64,248],[-631.71,224.1],e.xz.at(-1)]
   }
 }
 alignParkStreets(graph)
 return graph
}
