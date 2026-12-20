// Node 24 with @napi-rs/canvas. Real district data, no browser or network.
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {chestnutHeights,chestnutPlaces} from './dist/landmark-pass.js'
const require=createRequire(import.meta.url)
const B=globalThis.BABYLON=require('./dist/babylon.js')
const {createCanvas}=require('@napi-rs/canvas')
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h)}}
const {makeDistricts,districtHeights}=await import('./dist/districts.js')
const {angles}=await import('./dist/journal.js')
const {exteriors}=await import('./dist/exteriors.js')
const houses=require('./dist/houses.json')
const {cityStreets}=await import('./dist/reconcile.js')
const roads=Object.values(cityStreets(require('./dist/street_graph.json')).edges)
const raw=fs.readFileSync('./dist/relief.bin'),h=new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2)
const ground=(x,z)=>{
 const u=512+x*.1,v=640-z*.1,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+j*1153
 return (a+b<=1?h[k]*(1-a-b)+h[k+1]*a+h[k+1153]*b:h[k+1154]*(a+b-1)+h[k+1153]*(1-a)+h[k+1]*(1-b))*.01
}
const scan=gunzipSync(fs.readFileSync('dist/elevation/77.dat'))
const measured=(x,z)=>scan[Math.round((x+325)/1.5)+601*Math.round((675-z)/1.5)]*.2
// Sample the unoccluded tops along the major measured crests. The narrow
// steeples and finials are estimated separately and intentionally excluded.
const sites=[
 ['Wesley United Methodist',2201,[[-187,108],[-191.5,114],[-188.5,139.5]]],
 ['Historic Parlin Library',1642,[[264.5,45],[272,39],[272,30]]],
 ['Trinity Lutheran',4775,[[414.5,99],[424,93],[429.5,102],[450.5,105]]]
]
for(const low of [true,false]){
 const engine=new B.NullEngine(),scene=new B.Scene(engine)
 engine.getCaps().maxTextureSize=4096
 const {blocked,update}=makeDistricts(scene,{ground,houses},low)
 const sitesGeometry=[]
 for(const [name,id,locs]of sites){
   const [mesh,...rest]=scene.meshes.filter(m=>m.name.includes(name))
   assert(mesh&&!rest.length,name+' batch missing or duplicated')
   const p=mesh.getVerticesData('position'),c=mesh.getVerticesData('color'),ix=mesh.getIndices(),uv=mesh.getVerticesData('uv'),normals=mesh.getVerticesData('normal')
   assert.equal(districtHeights[id],chestnutHeights[id])
   assert.equal(c.length/4,p.length/3)
   assert.equal(uv.length/2,p.length/3)
   assert([p,c,uv,normals].every(arr=>arr.every(Number.isFinite)))
   assert(uv.every(t=>t>=0&&t<=1))
   assert(ix.every(i=>i>=0&&i<p.length/3))
   // Whole-grid residuals use only marked cells inside the original ring.
   // This is an in-sample check against the fitting source, not an independent survey.
   const row=houses[id],grid=[],inside=(x,z)=>{
     let yes=false
     for(let i=2,j=row.length-2;i<row.length;j=i,i+=2){
       const a=row[i]/100,b=row[i+1]/100,c=row[j]/100,d=row[j+1]/100
       if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes
     }
     return yes
   }
   for(let j=0;j<601;j++)for(let i=0;i<601;i++){
     const x=i*1.5-325,z=675-j*1.5,l=j*601+i
     if((scan[601*601+(l>>>3)]&(128>>(l%8)))&&inside(x,z))grid.push([x,z])
   }
   const samples=[...locs,...grid],at=samples.map(()=>-Infinity)
   for(let k=0;k<ix.length;k+=3){
      const a=ix[k]*3,b=ix[k+1]*3,d=ix[k+2]*3
      const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2],U=p[d]-p[a],V=p[d+1]-p[a+1],W=p[d+2]-p[a+2]
      const det=u*W-U*w
      assert(Math.hypot(v*W-w*V,det,u*V-v*U)>1e-8,name+' degenerate triangle '+k/3)
      if(Math.abs(det)<1e-8)continue
      const x0=Math.min(p[a],p[b],p[d])-.001,x1=Math.max(p[a],p[b],p[d])+.001,
            z0=Math.min(p[a+2],p[b+2],p[d+2])-.001,z1=Math.max(p[a+2],p[b+2],p[d+2])+.001
      for(let n=0;n<samples.length;n++){
        const x=samples[n][0],z=samples[n][1]
        if(x<x0||x>x1||z<z0||z>z1)continue
        const dx=x-p[a],dz=z-p[a+2],s=(dx*W-dz*U)/det,t=(dz*u-dx*w)/det
        if(Math.min(s,t,1-s-t)>=-1e-8)at[n]=Math.max(at[n],p[a+1]+v*s+V*t-ground(x,z))
      }
   }
   const errors=at.slice(0,locs.length).map((y,i)=>+(y-measured(...locs[i])).toFixed(2))
   const residuals=at.slice(locs.length).map((y,i)=>Math.abs(y-measured(...grid[i]))).filter(Number.isFinite).sort((a,b)=>a-b)
   const q=p=>+residuals[Math.floor(residuals.length*p)].toFixed(3)
   console.log(name,'inside ring',grid.length,'under modeled surfaces',residuals.length,'median absolute error (m)',q(.5),'90th percentile (m)',q(.9))
   assert(grid.length>=100)
   assert.equal(residuals.length,grid.length)
   assert(q(.5)<.65)
   assert(q(.9)<2.25)
   console.log(low?'Economy':'High',name,ix.length/3,'triangles, sample offsets (m)',errors)
   assert(errors.every(d=>Math.abs(d)<1.7),name+' sampled height error')
   const dest=chestnutPlaces.find(p=>p.name===name)
   assert(angles.some(a=>a.name===name&&a.x===dest.x&&a.z===dest.z))
   assert(exteriors[id]?.source?.startsWith('https://'))
   update(dest.x,dest.z)
   assert(mesh.isEnabled())
   assert(!blocked(dest.x,dest.z,1.55))
   update(3900,-1000)
   assert(!mesh.isEnabled())
   sitesGeometry.push({mesh,dest})
 }
 let samples=0
 for(const road of roads.filter(e=>e.playable)){
   for(let i=1;i<road.xz.length;i++){
     const [x,z]=road.xz[i-1],[u,v]=road.xz[i],d=Math.hypot(u-x,v-z)
     if(!d||Math.min(x,u)>495||Math.max(x,u)<-248||Math.min(z,v)>175||Math.max(z,v)<4)continue
     for(let j=0;j<d;j+=.5){
       const a=x+(u-x)*j/d,b=z+(v-z)*j/d
       if(!sitesGeometry.some(({mesh})=>{
        const box=mesh.getBoundingInfo().boundingBox
        return box.minimum.x-10<a&&a<box.maximum.x+10&&box.minimum.z-10<b&&b<box.maximum.z+10
       }))continue
       for(const shift of [-3.8,0,3.8]){
          assert(!blocked(a+(v-z)*shift/d,b-(u-x)*shift/d,1.55),road.name+' at '+[a,b])
          samples++
       }
     }
   }
 }
 assert(samples>100)
 console.log('Nearby road samples clear',samples)
 scene.dispose();engine.dispose()
}
