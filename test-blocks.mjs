import fs from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
const require=createRequire(import.meta.url)
const B=globalThis.BABYLON=require('./dist/babylon.js')
const {unpack,streamBlocks}=await import('./dist/block-stream.js')
const index=JSON.parse(fs.readFileSync('dist/blocks/index.json'))
let tris=0
for(const chunk of index.chunks){
 const d=gunzipSync(fs.readFileSync('dist/blocks/'+chunk.file))
 const vd=unpack(chunk,d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength))
 for(const a of [vd.positions,vd.normals,vd.colors,vd.uvs])assert(a.every(Number.isFinite))
 assert(vd.indices.every(i=>i<chunk.size))
 tris+=vd.indices.length/3
}
globalThis.fetch=async url=>new Response(fs.readFileSync('dist/'+url))
const scene=new B.Scene(new B.NullEngine());scene.metadata={fast:true,lite:true}
const layer=await streamBlocks(scene,{},true)
async function load(x,z){
 layer.update(x,z)
 for(let j=0;j<120&& !layer.info().includes('· 0 pending');j++)await new Promise(r=>setTimeout(r,30))
 console.log(x,z,layer.info());assert(layer.info().includes('· 0 pending'))
}
await load(0,-13);const first=scene.meshes.length;assert(first>10)
await load(-80,1380);assert.equal(scene.meshes.length,0)
await load(0,-13);assert.equal(first,scene.meshes.length)
console.log({tris,first})

// Bundle contents must match direct downloads, byte for byte.
for(const b of index.chunks){
 const pack=fs.readFileSync('dist/blocks/'+b.bundle)
 assert.deepEqual(pack.subarray(b.offset,b.offset+b.bytes),fs.readFileSync('dist/blocks/'+b.file))
}
const trial=new B.Scene(new B.NullEngine())
trial.metadata={fast:true,lite:true}
let pulls=[]
const disk=globalThis.fetch
globalThis.fetch=async (url,opt={})=>{
 if(url.endsWith('.bin'))pulls.push(url)
 if(url.endsWith('.bin'))await new Promise(r=>setTimeout(r,15))
 if(opt.signal?.aborted)throw Error('cancelled')
 return disk(url)
}
const live=await streamBlocks(trial,{},true)
const drain=async ()=>{
 for(let i=0;i<180&&!live.info().includes('· 0 pending');i++)await new Promise(r=>setTimeout(r,20))
 assert(live.info().includes('· 0 pending'),live.info())
}
const center=()=>live.update(-1.89,-13.34,.174)
const away=()=>live.update(-80,1380)
center();await drain()
const original=trial.meshes.map(m=>m.name).sort()
const expected=index.chunks.filter(({lo,hi,range})=>{
 const d=Math.hypot(Math.max(0,lo[0]+1.89,-1.89-hi[0]),Math.max(0,lo[2]+13.34,-13.34-hi[2]))
 return d<Math.min(range,range<210?54:112)+18
})
assert.deepEqual(original,expected.map(c=>c.name).sort());assert.equal(pulls.length,2);console.log('Start',live.info(),pulls)
away();await drain()
assert.equal(trial.meshes.length,0);assert.equal(trial.textures.length,0)
center();away();await drain()
assert.equal(trial.meshes.length,0)
center();await drain()
assert.deepEqual(trial.meshes.map(m=>m.name).sort(),original)
const spot=index.zones[0]
assert(live.blocked((spot[0]+spot[2])/2,(spot[1]+spot[3])/2))
away();assert(live.blocked((spot[0]+spot[2])/2,(spot[1]+spot[3])/2))
console.log('Teleport cancellation and collision OK',live.info())
live.update(-23.5,-196,0);await drain()
const before=trial.meshes.length
live.update(-23.5,-196,0,23,0);await drain()
assert(trial.meshes.length>before)
console.log('Drive ahead',before,'to',trial.meshes.length)
away()
globalThis.fetch=async(url)=>url.includes('park-')?new Response('missing',{status:404}):disk(url)
center();await drain()
assert.deepEqual(trial.meshes.map(m=>m.name).sort(),original)
console.log('Individual retry OK')
// Repeat travel with delayed installation, including cancellation after decode.
const {frameWork}=await import('./dist/frame-work.js')
globalThis.fetch=disk
const scheduled=trial.metadata.jobs=frameWork()
away();center()
for(let i=0;i<80&&!scheduled.length;i++)await new Promise(r=>setTimeout(r,10))
assert(scheduled.length>0)
away();await drain()
assert.equal(scheduled.length,0)
assert.equal(trial.meshes.length,0)
center()
for(let i=0;i<250&&!live.info().includes('· 0 pending');i++){
 await new Promise(r=>setTimeout(r,10))
 scheduled.run(3)
}
assert.equal(scheduled.length,0)
assert.deepEqual(trial.meshes.map(m=>m.name).sort(),original)
console.log('Queued GPU installs and cancellation OK')
trial.dispose();scene.dispose()
