// Run with Node.js 24 using "node test-roof-patches.mjs dist".
// Does not write or mutate the source module.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url),db=resolve(process.argv[2]||'dist')+'/'
globalThis.BABYLON=require(db+'babylon.js')
const url=pathToFileURL(db+'buildings.js')
const src=fs.readFileSync(url,'utf8').replace(/from (['"])(\.\/.+?)\1/g,(_,q,path)=>'from '+q+new URL(path,url).href+q)
const inspect=src+'\nexport {index,geometry,Buffer};\n'
const {index,geometry,Buffer:Buf}=await import('data:text/javascript;base64,'+Buffer.from(inspect).toString('base64'))
const raw=JSON.parse(fs.readFileSync(db+'houses.json'))
const samples=fs.readFileSync(db+'roof-tones.bin')
const bytes=fs.readFileSync(db+'roof-patches.bin')
assert.equal(bytes.length,6*raw.length,'Patch records do not match footprint count')
const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
const {levels}=index(raw,()=>0,samples,data)
const {inferExterior}=await import(new URL('./inferred.js',url))
let active=0,sampled=0,homes=0,hipCount=0,ridgeCount=0,newAxis=0,photoTri=0,lowCoverage=[],photoPts=0,offRoof=[],maxError=0,nonFinite=0,mixed=[],degen=0
const sources=[0,0,0,0],shapes=[0,0,0,0,0],beyond=[0,0,0,0]
let outside=0,medianOnly=0,noTone=0,offsetRidges=0,lidarAndPhoto=0
const mask=new Uint8Array(2048*2048)
for(let lod=0;lod<3;lod++){
  let tris=0
  for(const g of (levels[lod].groups||levels[lod]).values())for(const h of g.houses){
    if(h.guess===undefined)h.guess=inferExterior(h)
    const a=new Buf()
    geometry(a,h,()=>0,lod,false)
    if(lod===0){
      active++
      const source=h.roofPatch?.source||0
      sources[source]++;shapes[h.fit]++
      if(!source){if(samples[4*h.id])medianOnly++;else noTone++}
      const d=Math.hypot((h.east+h.west)*.5,(h.north+h.south)*.5)
      if(d>1609.344){beyond[source]++;if(h.fit)outside++}
      if(h.fit>=3&&h.ridge!==.5)offsetRidges++
      if(h.fit&&(source===1||source===2))lidarAndPhoto++
      if(h.roofPatch){
        sampled++
        if(h.access)homes++
        if(h.access&&data.getUint8(h.id*6+5)){
          if(h.roofPatch.hip)hipCount++
          else ridgeCount++
          if(!samples[4*h.id+3])newAxis++
        }
        const step=h.roofPatch.source===1?.75:1.5
        const left=Math.floor((h.west+4825)/step+1e-6)+data.getInt16(6*h.id,true)
        const right=Math.ceil((h.east+4825)/step-1e-6)+data.getInt16(6*h.id,true)
        const top=Math.floor((6075-h.north)/step+1e-6)+data.getInt16(6*h.id+2,true)
        const bottom=Math.ceil((6075-h.south)/step-1e-6)+data.getInt16(6*h.id+2,true)
        for(let i=left-1;i<=right;i++)for(let j=top-1;j<=bottom;j++){
          assert.ok(!mask[j*2048+i],'overlap at #'+h.id)
          assert.ok(i>=0&&i<2048&&j>=0&&j<2048)
          mask[j*2048+i]=1
        }
      }
    }
    let roofArea=0
    const c=a.colors,p=a.pos,idx=a.indices
    assert.equal(p.length/3,c.length/4)
    if(!p.every(Number.isFinite)||!c.every(Number.isFinite)||!a.uvs.every(Number.isFinite))nonFinite++
    for(let j=0;j<c.length;j+=4)if(c[j+2]<0){
      photoPts++
      assert.ok(c[j]>0&&c[j]<1&&c[j+1]>0&&c[j+1]<1)
      const i=j/4*3,x=p[i],y=p[i+1],z=p[i+2]
      const step=h.roofPatch.source===1?.75:1.5
      const rx=(c[j]*2048-data.getInt16(6*h.id,true))*step-4825
      const rz=6075-((1-c[j+1])*2048-data.getInt16(6*h.id+2,true))*step
      maxError=Math.max(maxError,Math.abs(rx-x),Math.abs(rz-z))
      if(x<h.west-.001||x>h.east+.001||z<h.south-.001||z>h.north+.001||y<h.top-.001)offRoof.push(h.id)
    }
    for(let i=0;i<idx.length;i+=3){
      tris++
      const aa=idx[i],bb=idx[i+1],cc=idx[i+2]
      const R=+(c[aa*4+2]<0)+ +(c[bb*4+2]<0)+ +(c[cc*4+2]<0)
      if(R&&R!==3)mixed.push(h.id)
      const A=3*aa,B=3*bb,C=3*cc
      const x=p[B]-p[A],y=p[B+1]-p[A+1],z=p[B+2]-p[A+2],u=p[C]-p[A],v=p[C+1]-p[A+1],w=p[C+2]-p[A+2]
      if(Math.abs(y*w-z*v)+Math.abs(z*u-x*w)+Math.abs(x*v-y*u)<1e-7)degen++
      if(R){
        photoTri++
        if(Math.abs(x*w-z*u)<1e-8)offRoof.push(h.id)
        roofArea+=Math.abs(x*w-z*u)*.5
      }
    }
    // The 261 W Vine roof is cut back for the open carport. Its four
    // separate support piers carry a hand-built metal roof. At 201 and
    // 215 W Vine the gap between the two buildings has no roof.
    let expected=h.area
    if(h.id===2837||h.id===5205||h.id===5123){
      const rings=h.id===2837?h.parts.slice(0,1):h.parts
      expected=rings.reduce((sum,p)=>sum+Math.abs(p.reduce((area,[x,z],k)=>{
        const [u,w]=p[(k+1)%p.length]
        return area+(x*w-u*z)/2
      },0)),0)
    }
    if(lod===0&&h.roofPatch&&Math.abs(roofArea-expected)>.01)lowCoverage.push([h.id,expected,roofArea])
  }
  console.log({lod,tris})
}
console.log({sources,shapes,beyond,outside,medianOnly,noTone,offsetRidges,lidarAndPhoto})
console.log({active,sampled,homes,hipCount,ridgeCount,newAxis,photoTri,lowCoverage:lowCoverage.slice(0,10),offRoof:offRoof.slice(0,10),photoPts,maxError,nonFinite,mixed:mixed.length,degen})
assert.equal(mixed.length+offRoof.length+lowCoverage.length+degen+nonFinite,0)
assert.ok(maxError<1e-6)
