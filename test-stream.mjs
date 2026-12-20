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
const graph=cityStreets(JSON.parse(readFileSync('street_graph.json'))), low=!process.argv.includes('--high')
const engine=new B.NullEngine(),scene=new B.Scene(engine)
engine.getCaps().instancedArrays=true;engine.getCaps().maxTextureSize=4096
scene.activeCamera=new B.FreeCamera('check',new B.Vector3(0,2,-20),scene)
scene.metadata={fast:true,lite:true,software:true}
const {makeYards}=await import('./dist/yards.js'),{makeRails}=await import('./dist/rails.js'),{makeMainStreet}=await import('./dist/mainstreet.js')
const terrain=await makeTerrain(scene,graph,low),houses=await makeBuildings(scene,terrain.ground,low)
const roadside=makeRoadside(scene,terrain,graph,houses,low),yards=makeYards(scene,terrain,houses,low)
const sync=process.argv.includes('--sync')
const lane=scene.metadata.jobs=sync?null:(await import('./dist/frame-work.js')).frameWork()
const times=[]
function visit(x,z){
 lane?.focus(x,z,0)
 const now=()=>performance.now(),a=now()
 houses.update(x,z)
 const b=now()
 roadside(x,z);yards(x,z)
 const c=now()
 times.push(c-a)
 const ready=lane?.length||0,slices=[]
 while(lane?.length){
   const x=now()
   lane.run(3)
   slices.push(now()-x)
   assert(slices.length<1000)
 }
 assert(scene.meshes.every(m=>!m.isDisposed()))
 console.log({x,z,ms:+(c-a).toFixed(2),houses:+(b-a).toFixed(2),other:+(c-b).toFixed(2),meshes:scene.meshes.length,jobs:ready,frames:slices.length,worst:+Math.max(0,...slices).toFixed(2)})
 return scene.meshes.map(m=>[m.name,m.getTotalVertices(),m.getTotalIndices()]).sort()
}
const first=visit(-1.89,-13.34)
visit(-360,135);visit(-24,980);visit(585,490)
assert.deepEqual(visit(-1.89,-13.34),first)
for(let i=0;i<44;i++){
 const x=(i%3-1)*510,z=i%2?950:-410
 houses.update(x,z);roadside(x,z);yards(x,z)
 lane?.run(.6)
}
assert.deepEqual(visit(-1.89,-13.34),first)
times.sort((a,b)=>a-b)
console.log('Median synchronous dispatch time (ms)',(times[(times.length-1)>>1]+times[times.length>>1])/2)
scene.dispose();engine.dispose()
