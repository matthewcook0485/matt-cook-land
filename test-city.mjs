import {cityStreets,removed} from './dist/reconcile.js'
// Run with Node 24 and @napi-rs/canvas available. Browser rendering is checked separately.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {Image,createCanvas,Path2D}=require('@napi-rs/canvas')
const B=globalThis.BABYLON=require('./dist/babylon.js')
process.chdir(new URL('./dist',import.meta.url).pathname)
globalThis.Image=Image;globalThis.Path2D=Path2D
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h)}}
globalThis.fetch=async n=>{const b=readFileSync(n);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b)}}
const {makeTerrain}=await import('./dist/terrain.js'),{makeBuildings}=await import('./dist/buildings.js')
const {makeStreets,places}=await import('./dist/streets.js'),{makeRoadside}=await import('./dist/roadside.js')
const {makeTraffic}=await import('./dist/traffic.js'),{makeDistricts}=await import('./dist/districts.js')
const {makeDowntown}=await import('./dist/downtown.js'),{makePark}=await import('./dist/park.js'),{makeWestDetail}=await import('./dist/west-detail.js')
const {roadIndex}=await import('./dist/atlas.js'),{roadNetwork}=await import('./dist/nav.js'),{makeDrive}=await import('./dist/drive.js')
const graph=cityStreets(JSON.parse(readFileSync('street_graph.json'))), low=!process.argv.includes('--high')
const engine=new B.NullEngine(),scene=new B.Scene(engine)
engine.getCaps().instancedArrays=true;engine.getCaps().maxTextureSize=4096
scene.activeCamera=new B.FreeCamera('check',new B.Vector3(0,2,-20),scene)
const terrain=await makeTerrain(scene,graph,low),houses=await makeBuildings(scene,terrain.ground,low)
const street=makeStreets(scene,terrain,graph,houses,low)
const systems={terrain,houses,street,park:await makePark(scene,terrain.ground,low),westDetail:makeWestDetail(scene,terrain,low),
  roadside:makeRoadside(scene,terrain,graph,houses,low),downtown:makeDowntown(scene,terrain,low),
  districts:makeDistricts(scene,terrain,low),traffic:makeTraffic(scene,terrain,graph,houses,low,street)}
const {makeCityParks}=await import('./dist/parks-city.js')
systems.cityParks=makeCityParks(scene,terrain,low)
systems.lakefront=(await import("./dist/lakefront.js")).makeLakefront(scene,terrain,low)
for(const area of ["north","east","south"]){const module=await import("./dist/"+area+"-corridor.js");module["make"+area[0].toUpperCase()+area.slice(1)+"Corridor"](scene,terrain,low)}
;(await import("./dist/locust.js")).makeLocust(scene,terrain,low)
systems.pools=(await import("./dist/pools.js")).makePools(scene,terrain,low,houses)
const obstacles=Object.entries(systems)
function obstruction(x,z,r){
 for(const [name,s] of obstacles)if(s.blocked(x,z,r))return name
 return ''
}
// The lawn decal follows both faces of each real terrain cell. Include
// the north walkway on the final three metres of the previous slab.
{
 const mesh=scene.meshes.find(m=>m.name.includes('exposed aggregate and lawn'))
 const a=mesh.getVerticesData('position'),ix=mesh.getIndices()
 let area=0
 for(let i=0;i<ix.length;i+=3){
   const k=ix[i]*3,u=ix[i+1]*3,v=ix[i+2]*3
   const mid=j=>(a[k+j]+a[u+j]+a[v+j])/3
   assert(Math.abs(mid(1)-terrain.ground(mid(0),mid(2))-.04)<.00005)
   const delta=(a[u]-a[k])*(a[v+2]-a[k+2])-(a[u+2]-a[k+2])*(a[v]-a[k])
   assert(delta>0);area+=delta/2
 }
 assert.equal(area,31*77+16*3)
 console.log('Jones Park',area,'m²',ix.length/3,'ground triangles')
}
const {angles}=await import('./dist/journal.js')
assert(angles.length>=100)
for(const a of angles){
 assert(Math.hypot(a.x-575,a.z-675)<5246)
 assert.equal(obstruction(a.x,a.z,.43),'','Standing clearance at '+a.name)
}
console.log('Checked',angles.length,'street cameras')
const stops=(await import('./dist/square-walk.js')).squareStops(angles)
assert.equal(stops.length,24)
assert.equal(stops[14].name,'Wesley United Methodist')
for(const stop of stops){
  assert([stop.x,stop.z,stop.angle,stop.pitch].every(Number.isFinite),stop.name)
  assert.equal(obstruction(stop.x,stop.z,.43),'','Walk stop '+stop.name)
}
console.log('Checked',stops.length,'map-free stops')
if(process.argv.includes('--stops')){
 const groups=JSON.parse(readFileSync('blocks.json')),pairs=JSON.parse(readFileSync('sightlines.json'))
 let total=0,bad=[]
 for(const [name,rows] of Object.entries(groups))for(const [id,x,z,u,v,part] of rows){
   const code=id+(part?'-'+part:''),alt=pairs[code]
   for(const [X,Z] of alt?[[x,z],alt]:[[x,z]]){
     const hit=obstruction(X/100,Z/100,.43)
     total++
     if(hit)bad.push({code,hit,name,X,Z})
   }
 }
 console.log({total,bad:bad.length,examples:bad.slice(0,10)})
 assert.equal(bad.length,0)
 process.exit()
}
if(process.argv.includes('--doors')){(await import('./test-doors.mjs')).testDoors(obstruction);process.exit()}
if(process.argv.includes('--cameras'))process.exit()
const network=roadNetwork(graph), {roads,crossings}=roadIndex(network.edges)
const start=network.snap([-24.692,.148]), root=network.tree(start)
console.log({profile:low?'Economy':'High',places:places.length,streets:roads.length,intersections:crossings.length,nodes:root.size,segments:network.edges.length})
assert.equal(root.size,1187);assert.equal(roads.length,264);assert.equal(network.edges.length,1598)
let count=0,worst=0
const tones=readFileSync('roof-tones.bin')
let sampled=0
for(const [id,row] of terrain.houses.entries()){
 if(removed.has(id))continue
 let x=0,z=0
 for(let i=2;i<row.length;i+=2){x+=row[i]/(50*(row.length-2));z+=row[i+1]/(50*(row.length-2))}
 const nearest=network.snap([x,z])
 assert.ok(root.has(nearest.edge.u))
 assert.equal(obstruction(...nearest.point,.35),'')
 worst=Math.max(worst,nearest.gap)
 if(tones[4*id]&&id!==4109)sampled++
 count++
}
console.log({count,sampled,worst})
let checks=0,meters=0,rim=0
const hits=new Map()
for(const e of network.edges){
 assert.ok(root.has(e.u)&&root.has(e.v))
 meters+=e.len
 for(let j=1;j<e.xz.length;j++){
   const [x,z]=e.xz[j-1],[u,v]=e.xz[j],L=Math.hypot(u-x,v-z)
   if(!L)continue
   const dx=(u-x)/L,dz=(v-z)/L,n=Math.ceil(L/.5)
   for(let a=0;a<=n;a++){
     const m=L*a/n;checks++
     for(const b of [0,-1.06,1.06]){
       const X=x+dx*(m+b),Z=z+dz*(m+b)
       if(Math.hypot(X-575,Z-675)>5246-1.02){rim++;break}
       let hit=obstruction(X,Z,1.02)
       if(hit){hits.set(e.id,{hit,X,Z});break}
     }
   }
 }
}
console.log({meters,checks,blocked:hits.size,boundaryCap:rim})
if(hits.size)console.log([...hits].slice(0,6))
let total=0,driveHits=[],capped=0
const targets=[...places,...roads,...crossings]
for(const p of targets){
 const goal=network.snap([p.x,p.z])
 const route=network.plan(start.point,goal.point,start,goal,network.tree(goal),true)
 assert.ok(route.flat().every(Number.isFinite))
 assert.ok(Math.hypot(route.at(-1)[0]-goal.point[0],route.at(-1)[1]-goal.point[1])<.01)
 total++
 const step=makeDrive(route,network,(u,v,a)=>[0,-1.06,1.06].some(d=>{
   const x=u+Math.sin(a)*d,z=v+Math.cos(a)*d
   return Math.hypot(x-575,z-675)>5246-1.02||obstruction(x,z,1.02)
 }))
 let speed=0,yaw=0
 for(let f=0;f<=40000;f++){
   const r=step(1/20,speed,yaw)
   if(!r)break
   assert.ok(Number.isFinite(r.x+r.z+r.speed+r.yaw))
   speed=r.speed;yaw=r.yaw
   let failed=false
   for(const d of [-1.06,0,1.06]){
     const x=r.x+Math.sin(yaw)*d,z=r.z+Math.cos(yaw)*d
     const hit=obstruction(x,z,1.02)
     if(hit){driveHits.push({where:p.name,hit,x,z});failed=true;break}
     if(Math.hypot(x-575,z-675)>5246-1.02){capped++;failed=true;break}
   }
   if(failed)break
   assert.ok(f<40000,'Drive did not stop')
 }
}
console.log({total,simulated:targets.length,driveHits:driveHits.length,capped,examples:driveHits.slice(0,5)})
assert.equal(hits.size,0)
assert.equal(rim,0);assert.equal(capped,0)
assert.equal(driveHits.length,0)
engine.dispose()
