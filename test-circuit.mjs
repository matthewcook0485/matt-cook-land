import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cityStreets,removed} from './dist/reconcile.js'
import {roadNetwork} from './dist/nav.js'
import {streetCircuit} from './dist/circuit.js'
import {streetLink} from './dist/atlas.js'
import {evidence} from './dist/evidence.js'
import {within,center} from './dist/boundary.js'
import {laneStops} from './dist/local-lanes.js'
import {sections} from './dist/street-sections.js'
const json=name=>JSON.parse(readFileSync('dist/'+name+'.json'))
const roads=roadNetwork(cityStreets(json('street_graph'))),walk=streetCircuit(roads)
const stops=json('blocks'),rays=json('sightlines'),roofs=json('houses'),{city}=json('navdata')
let checks=0,longest=0,meters=0,measured=0,shifted=0,walks=0,absent=0,blocks=0
const seen=new Map(),unique=new Set()
for(const e of roads.edges){
 meters+=e.len
 const rec=sections[e.id]
 if(!rec)continue
 assert.equal(rec[0],Math.round(e.halfWidth*100))
 measured+=e.len;blocks++;if(e.shift)shifted++
 walks+=e.walk.filter(n=>n>0).length;absent+=e.walk.filter(n=>n<0).length
}
for(const a of walk.arcs){
 const id=a.e.id+'-'+Number(a.reversed)
 assert(!seen.has(id));seen.set(id,1)
 const prev=walk.at(a.begin-.00001),p=walk.at(a.begin)
 assert(Math.hypot(prev.x-p.x,prev.z-p.z)<.00002)
 for(let k=a.begin;k<a.end;k+=5){
   const s=walk.at(k)
   assert.equal(s.arc,a)
   assert([s.x,s.z,s.yaw].every(Number.isFinite))
   assert(Math.hypot(s.x-575,s.z-675)<5246)
   assert(roads.snap([s.x,s.z]).gap<.0001)
   checks++
 }
}
assert.equal(seen.size,roads.edges.length*2)
const origin=walk.at(0),end=walk.at(walk.length)
assert(Math.hypot(origin.x-end.x,origin.z-end.z)<.001)
console.log({checks,meters,length:walk.length,blocks,measured,shifted,walks,absent})
const counts=[[0,0,0,0,0],[0,0,0,0,0]]
let maxGap=0,links=0
for(const [name,rows] of Object.entries(stops))for(const [id,x,z,u,v,part] of rows){
 assert(!removed.has(id))
 const key=id+(part?'-'+part:''),alt=rays[key]
 const b=Number(within(city,...center(roofs[id]))),stats=counts[b]
 if(!unique.has(id)){unique.add(id);stats[0]++}
 stats[1]++
 if(evidence(id,part)?.photo)stats[2]++
 if(alt)stats[3]++
 if(alt===null)stats[4]++
 for(const [a,d] of alt?[[x,z],alt]:[[x,z]]){
   const p=[a*.01,d*.01],link=new URL(streetLink(...p,Math.atan2(u-a,v-d)))
   const [lat,lon]=link.searchParams.get('viewpoint').split(',').map(Number)
   assert(lat>40.49&&lat<40.63&&lon>-90.11&&lon< -89.95)
   if(!laneStops[id])maxGap=Math.max(maxGap,roads.snap(p).gap)
   links++
 }
}
assert.equal(unique.size,roofs.length-removed.size)
assert(maxGap<.012)
console.log({links,maxGap,columns:'active, stops, photos, pairs, blocked',outside:counts[0],inside:counts[1],boundaryRadius:Math.max(...city.flat(2).map(([x,z])=>Math.hypot(x-575,z-675)))})
