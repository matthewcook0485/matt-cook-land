import {viewFor} from './dist/inside/views.js'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildings,doors,doorAt} from './dist/inside/places.js'
import {floorplan,palette} from './dist/inside/geometry.js'
import {roomScene} from './dist/inside/render.js'
const require=createRequire(import.meta.url)
const B=globalThis.BABYLON=require('./dist/babylon.js')
const {createCanvas}=require('@napi-rs/canvas')
globalThis.OffscreenCanvas=class {constructor(w,h){return createCanvas(w,h)}}
const engine=new B.NullEngine({renderWidth:436,renderHeight:812})
let total=0,area=0,triangles=0
for(const venue of buildings){
 const {room}=await venue.load(),p=floorplan(room)
 const {width:w,depth:d,doorX=0}=room
 let tris=0
 for(const [id,g] of p.groups){
   assert(palette.includes(id)||id.startsWith('sign')||id==='screen',id)
   const {positions:a,normals,uvs,colors,indices}=g
   for(const arr of [a,normals,uvs,colors,indices])assert(arr.every(Number.isFinite))
   assert.equal(normals.length,a.length);assert.equal(a.length*2,uvs.length*3);assert.equal(colors.length*3,a.length*4)
   for(let i=0;i<indices.length;i+=3){
     const j=indices[i]*3,k=indices[i+1]*3,l=indices[i+2]*3
     const x=a[k]-a[j],y=a[k+1]-a[j+1],z=a[k+2]-a[j+2],u=a[l]-a[j],v=a[l+1]-a[j+1],m=a[l+2]-a[j+2]
     assert(Math.hypot(y*m-z*v,z*u-x*m,x*v-y*u)>1e-10,venue.id+' degenerate face')
     tris++
   }
 }
 const seen=new Set(),reachable=new Set(),q=[],point=(x,z)=>Math.round((x-room.spawn[0])*10)*2000+Math.round((z-room.spawn[1])*10)
 function add(x,z){
   const i=point(x,z)
   if(seen.has(i)||p.blocked(x,z))return
   seen.add(i);q.push([x,z])
 }
 add(...room.spawn)
 for(let i=0;i<q.length;i++){
   const [x,z]=q[i],s=p.closest(x,z)
   if(s)reachable.add(s.id)
   for(const [dx,dz] of [[.1,0],[-.1,0],[0,.1],[0,-.1]])add(x+dx,z+dz)
 }
 assert.equal(reachable.size,p.spots.length,venue.id+' unreachable spots '+p.spots.filter(a=>!reachable.has(a.id)).map(a=>a.title).join(', '))
 assert(q.some(([x,z])=>Math.abs(doorX-x)<.65&&z<.54),venue.id+' primary exit blocked')
 for(const door of doors.filter(a=>a.id===venue.id)){
   assert.equal(doorAt(door.x,door.z),door)
   const [x,z]=door.spawn||room.spawn
   assert(!p.blocked(x,z))
   assert(q.some(([X,Z])=>Math.hypot(x-X,z-Z)<.19),venue.id+' isolated spawn '+x+', '+z)
   if(door.spawn&&door.id==='depot')assert(q.some(([X,Z])=>Math.abs(X-x)<.6&&Z>d-.42))
   if(door.spawn&&door.id==='wesley')assert(q.some(([X,Z])=>X>w/2-.48&&Math.abs(Z-z)<.8))
 }
 for(const item of p.spots){
   const [x,z,yaw,pitch]=viewFor(venue.id,p,item.id)
   assert([x,z,yaw,pitch].every(Number.isFinite))
   assert(!p.blocked(x,z)&&p.closest(x,z)===item&&q.some(([X,Z])=>Math.hypot(X-x,Z-z)<.152),venue.id+' bad view '+item.label)
 }
 const model=roomScene(engine,p,venue.id,process.argv.includes('--low'))
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
   model.render({x:room.spawn[0],z:room.spawn[1],yaw,pitch:0,pace:1,stride:0},.1)
   const c=model.scene.activeCamera
   assert(c.getViewMatrix().m.every(Number.isFinite))
 }
 if(venue.id==='majestic'){assert(model.show.toggle());model.show.animate(6.2);model.show.animate(9.8);assert.equal(model.show.toggle(),false)}
 console.log(venue.id,{tris,spots:reachable.size,lights:p.lights.length,meshes:model.scene.meshes.length,walkable:q.length})
 model.dispose()
 assert.equal(engine.scenes.length,0)
 total+=reachable.size;area+=q.length;triangles+=tris
}
engine.dispose()
console.log({venues:buildings.length,doors:doors.length,interactions:total,area,triangles})
