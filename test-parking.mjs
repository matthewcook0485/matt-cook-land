// Node 24 and @napi-rs/canvas. Test ground paint and parked-car axes against
// the same live landscape used by the terrain renderer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {parkingLayout,paintParking,fittedSpaces} from './dist/parking-fit.js'
import {lots} from './dist/parking-rows.js'
const {createCanvas,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
const {covers}=JSON.parse(readFileSync('dist/landscape.json'))
const {abs,cos,sin,hypot}=Math
const keys=new Set(),vehicles=[]
let mapped=0,painted=0,plain=0,rows=0,stalls=0,totalRows=0,angled=0
function render(layout,rings,size){
 const scale=6,w=layout.w*scale,h=layout.d*scale
 const ctx=createCanvas(w,h).getContext('2d')
 ctx.setTransform(scale,0,0,-scale,-layout.x*scale,h+layout.z*scale)
 const path=new Path2D()
 for(const ring of rings){
  path.moveTo(...ring[0]);for(const p of ring.slice(1))path.lineTo(...p)
  path.closePath()
 }
 ctx.save()
 ctx.clip(path)
 paintParking(ctx,layout,size)
 ctx.restore()
 const buf=ctx.getImageData(0,0,w,h).data
 const threshold=parseInt(layout.base.slice(1,3),16)+15
 let covered=0,bright=0
 for(let i=3;i<buf.length;i+=4){
   if(buf[i]<250)continue
   covered++
   if(buf[i-3]>threshold)bright++
 }
 assert(covered>1500)
 assert.equal(buf[3],0)
 assert.equal(buf.at(-1),0)
 return bright
}
for(const [id,[tag,rings]] of covers.entries()){
 if(tag!=='parking')continue
 mapped++
 const fit=parkingLayout(rings)
 if(!fit)continue
 assert.equal(id,fit.index)
 assert(!keys.has(id))
 keys.add(id)
 const stripes=fit.rows.filter(row=>row[7])
 if(stripes.length)painted++
 if(!fit.rows.length)plain++
 assert.match(fit.base,/^#[a-f0-9]{6}$/)
 assert.equal(render(fit,rings,128),0)
 assert.equal(render(fit,rings,1536)>0,stripes.length>0)
 totalRows+=fit.rows.length
 for(const [x,z,dx,dz,n,u,v,striped] of fit.rows){
   assert([x,z,dx,dz,n,u,v].every(Number.isFinite))
   assert(n>=1&&Number.isInteger(n))
   assert(hypot(u,v)>=4.65&&hypot(u,v)<=6.25)
   if(striped){rows++;stalls+=n}
 }
 const spots=fittedSpaces(fit,rings,()=>.25)
 if(fit.rows.length)assert.ok(spots.length,'No usable space in '+id)
 for(const p of spots){
   assert.equal(p.rank,.25)
   const s=sin(p.yaw),c=cos(p.yaw)
   if(abs(s*c)>.12)angled++
   // Check row midpoint and bearing, independent of sign.
   let found=false
   for(const [x,z,dx,dz,n,u,v] of fit.rows){
     if(abs(u*c-v*s)>1e-6)continue
     for(let i=0;i<n;i++)if(hypot(p.x-x-dx*(i+.5)-u*.5,p.z-z-dz*(i+.5)-v*.5)<1e-6)found=true
   }
   assert(found)
   const points=[]
   for(const a of [-2.38,2.38])for(const b of [-.98,.98]){
     points.push([p.x+a*s+b*c,p.z+a*c-b*s])
   }
   vehicles.push({...p,id,s,c,points})
 }
}
function range(axis,points){
 const values=points.map(([x,z])=>x*axis[0]+z*axis[1])
 return [Math.min(...values),Math.max(...values)]
}
for(let i=0;i<vehicles.length;i++)for(let j=0;j<i;j++){
 const a=vehicles[i],b=vehicles[j]
 if((a.x-b.x)**2+(a.z-b.z)**2>29)continue
 const axes=[[a.s,a.c],[a.c,-a.s],[b.s,b.c],[b.c,-b.s]]
 assert(axes.some(axis=>{
   const [s,t]=range(axis,a.points),[u,v]=range(axis,b.points)
   return t<=u||v<=s
 }),'Overlapping fitted bays '+a.id+' '+b.id)
}
assert.equal(keys.size,Object.keys(lots).length)
assert.equal(keys.size,43)
assert.equal(painted,14);assert.equal(plain,11)
assert.equal(rows,49);assert.equal(stalls,492)
assert(angled>=100)
assert.equal(parkingLayout(covers[53][1]),null)
assert.notEqual(parkingLayout(covers[52][1]),parkingLayout(covers[77][1]))
console.log({mapped,fitted:keys.size,painted,plain,totalRows,rows,stalls,candidates:vehicles.length,angled})
