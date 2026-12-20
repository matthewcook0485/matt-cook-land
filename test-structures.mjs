// Run node test-structures.mjs [dist] after appending the new survey.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {cityStreets} from './dist/reconcile.js'
import {addedRoof} from './dist/added-structures.js'
const db=resolve(process.argv[2]||'dist')
const read=n=>readFileSync(resolve(db,n))
const rows=JSON.parse(read('houses.json'))
const {planes}=await import(resolve(db,'roof-planes.js'))
const patches=read('roof-patches.bin')
const notes=JSON.parse(readFileSync('dist/reference/structures-notes.json'))
const records=JSON.parse(readFileSync('structures-2025.json'))
const roads=Object.values(cityStreets(JSON.parse(readFileSync('dist/street_graph.json'))).edges)
const start=7883
assert.equal(records.length,122)
assert.equal(notes.length,records.length)
assert.equal(planes.length,rows.length*5)
const pages=new Map()
function cell(i,j){
 const id=Math.floor(j/600)*12+Math.floor(i/600)
 if(!pages.has(id))pages.set(id,gunzipSync(readFileSync('dist/elevation/'+id+'.dat')))
 const b=pages.get(id),k=(j%600)*601+i%600
 return (b[601*601+(k>>3)]&(128>>(k&7)))&&b[k]>=10&&b[k]<=128
}
const box=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]
const adjacent=(a,b,d)=>a[0]-d<=b[2]&&a[1]-d<=b[3]&&a[2]+d>=b[0]&&a[3]+d>=b[1]
const edges=p=>p.map((a,i)=>[a,p[(i+1)%p.length]])
const builds=rows.map(r=>{
 const p=Array.from({length:(r.length-2)/2},(_,k)=>[r[2*k+2]/100,r[2*k+3]/100])
 return {sides:edges(p),bbox:box(p)}
})
const lines=roads.flatMap(r=>r.xz.slice(1).map((end,i)=>({sides:[[r.xz[i],end]],bbox:box([r.xz[i],end])})))
const cross=([x,z],[u,v],[X,Z])=>(u-x)*(Z-z)-(v-z)*(X-x)
function d([x,z],[u,v],[X,Z]){
 const dx=u-x,dz=v-z,t=Math.max(0,Math.min(1,((X-x)*dx+(Z-z)*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(X-x-t*dx,Z-z-t*dz)
}
function gap(q,e){
 let near=Infinity
 for(const [a,b] of q.sides)for(const [c,u] of e.sides){
  if(cross(a,b,c)*cross(a,b,u)<0&&cross(c,u,a)*cross(c,u,b)<0)return 0
  near=Math.min(near,d(a,b,c),d(a,b,u),d(c,u,a),d(c,u,b))
 }
 return near
}
let room=Infinity,existingGap=Infinity,street=Infinity,measured=0,area=0
for(const [ix,record] of records.entries()){
 const id=ix+start,r=rows[id],house=builds[id]
 assert.deepEqual(record.row,r)
 assert(addedRoof(id))
 assert.deepEqual([...planes.slice(id*5,id*5+5)].map(ch=>ch.charCodeAt(0)),record.fit)
 assert([1,2].includes(patches[6*id+4]))
 assert.equal(notes[ix][0],record.samples)
 const s=house.sides.reduce((a,[[x,z],[u,v]])=>a+x*v-z*u,0)/2
 assert(s>5);area+=s
 for(let j=0;j<builds.length;j++)if(id!==j&&adjacent(house.bbox,builds[j].bbox,10)){const g=gap(house,builds[j]);if(j<start)existingGap=Math.min(existingGap,g);else room=Math.min(room,g)}
 for(const road of lines)if(adjacent(house.bbox,road.bbox,14))street=Math.min(street,gap(house,road))
 const [x,z,X,Z]=house.bbox
 let inside=0
 for(let j=Math.ceil((6075-Z)/1.5);j<=(6075-z)/1.5;j++)for(let i=Math.ceil((x+4825)/1.5);i<=(X+4825)/1.5;i++){
  const pos=[i*1.5-4825,6075-j*1.5]
  if(house.sides.every(([a,b])=>cross(a,b,pos)>=-1e-6)&&cell(i,j))inside++
 }
 assert(inside>=4,'Sparse height evidence for '+id)
 measured+=inside
}
console.log({outlines:records.length,area,measured,room,existingGap,street})
// A near pair of distinct roofs is not a pedestrian access promise.
assert(room>.25&&existingGap>1.5&&street>7)
