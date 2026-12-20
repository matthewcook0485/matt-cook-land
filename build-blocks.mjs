// Bake model-space blocks. Neither descriptive data nor images are read
// from a network service. Rebuild after a change to any downtown mesh.
import {createRequire} from 'node:module'
import {gzipSync} from 'node:zlib'
import {bakeOcclusion} from './build-occlusion.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {Image,createCanvas,Path2D}=require('@napi-rs/canvas')
const B=globalThis.BABYLON=require('./dist/babylon.js')
globalThis.Image=Image;globalThis.Path2D=Path2D
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h)}}
process.chdir(new URL('./dist',import.meta.url).pathname)
globalThis.fetch=async n=>{const b=fs.readFileSync(n);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b)}}
const {makeTerrain}=await import('./dist/terrain.js'),{makeDowntown}=await import('./dist/downtown.js'),{makeWestDetail}=await import('./dist/west-detail.js'),{cityStreets}=await import('./dist/reconcile.js')
const engine=new B.NullEngine()
engine.getCaps().maxTextureSize=4096
const terrain=await makeTerrain(new B.Scene(engine),cityStreets(JSON.parse(fs.readFileSync('street_graph.json'))),true)
const scene=new B.Scene(engine)
const square=makeDowntown(scene,terrain,false),west=makeWestDetail(scene,terrain,false)
console.log(bakeOcclusion(scene))
const chunks=[],zones=[...square.zones,...west.zones],maps=[]
const output=(file,buffer)=>fs.writeFileSync('blocks/'+file,buffer)
fs.mkdirSync('blocks',{recursive:true})
let before=0,total=0
for(const m of scene.meshes){
 const mat=m.material,tx=mat.diffuseTexture
 let atlas=maps.indexOf(tx)
 if(atlas<0){
  atlas=maps.push(tx)-1
  const source=tx.getContext().canvas
  output('surface-'+atlas+'.webp',source.toBuffer('image/webp',97))
 }
 const c=m.getVerticesData('color'),p=m.getVerticesData('position'),u=m.getVerticesData('uv'),n=m.getVerticesData('normal'),ix=m.getIndices()
 before+=ix.length
 const groups=new Map()
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],d=ix[i+2]
  const box=j=>Math.floor(((p[a*3+j]+p[b*3+j]+p[d*3+j])/3+18)/34)
  const k=box(0)+128*box(2)
  let g=groups.get(k)
  if(!g)groups.set(k,g={id:new Map(),verts:[],indices:[]})
  for(const v of [a,b,d]){
   if(!g.id.has(v)){g.id.set(v,g.id.size);g.verts.push(v)}
   g.indices.push(g.id.get(v))
  }
 }
 for(const g of groups.values()){
   const size=g.verts.length,idx=g.indices
   assert(size<65535)
   const data=Buffer.alloc(size*32+idx.length*2)
   const lo=[1e6,1e6,1e6],hi=[-1e6,-1e6,-1e6]
   for(const [i,v] of g.verts.entries()){
     const k=32*i
     for(let j=0;j<3;j++){
       const x=p[3*v+j]
       assert(Number.isFinite(x))
       lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)
       data.writeFloatLE(x,k+4*j);data.writeInt16LE(Math.round(32767*n[3*v+j]),k+12+2*j)
       data.writeUInt16LE(Math.round(Math.min(3.99,Math.max(c[4*v+j],0))*16384),k+18+2*j)
     }
     data.writeFloatLE(u[v*2],k+24);data.writeFloatLE(u[v*2+1],k+28)
   }
   idx.forEach((v,i)=>data.writeUInt16LE(v,32*size+2*i))
   const file=chunks.length+'.bin'
   output(file,gzipSync(data,{level:8}));total+=idx.length
   const limits=m.getLODLevels()
   chunks.push({file,name:m.name,atlas,size,lo,hi,count:idx.length,range:limits[0]?.distanceOrScreenCoverage||300,lit:!!mat.emissiveTexture,cast:!!m.metadata?.caster})
 }
}
assert.equal(total,before)
console.log({triangles:total/3,blocks:chunks.length,atlases:maps.length,zones:zones.length})
// Put the street facing the player and the rest of the first scene
// into separate requests. Each entry still has its own gzip boundary.
const piles={}
for(const b of chunks){
 const [l,,v]=b.lo,[u,,w]=b.hi,x=-1.89,z=-13.34
 const dist=Math.hypot(Math.max(0,l-x,x-u),Math.max(0,v-z,z-w))
 const inner=dist<Math.min(b.range,b.range<210?54:112)+18
 const name=inner?(w>z?'park-north':'park-south'):((v+w)/2>112?'main-north':'square-outer')
 const pile=piles[name]??={parts:[Buffer.from('MCL1')],bytes:4}
 const bytes=fs.readFileSync('blocks/'+b.file)
 b.bundle=name+'.bin';b.offset=pile.bytes;b.bytes=bytes.length
 pile.parts.push(bytes);pile.bytes+=bytes.length
}
for(const [name,pile] of Object.entries(piles))output(name+'.bin',Buffer.concat(pile.parts))
output('index.json',JSON.stringify({zones,chunks}))
