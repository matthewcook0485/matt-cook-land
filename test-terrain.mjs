// Run from beside dist, e.g. node test-terrain.mjs [--low].
// The NullEngine can time CPU scheduling and Canvas2D fallback work. It cannot
// measure the GPU, a browser worker, or the frame rate on an actual device.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {Image,createCanvas,Path2D}=require('@napi-rs/canvas')
const B=globalThis.BABYLON=require('./dist/babylon.js')
process.chdir(new URL('./dist',import.meta.url).pathname)
globalThis.Image=Image;globalThis.Path2D=Path2D
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h)}}
globalThis.fetch=async url=>{
  const b=readFileSync(url)
  return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b)}
}
const {cityStreets}=await import('./dist/reconcile.js')
const {makeTerrain}=await import('./dist/terrain.js')
const engine=new B.NullEngine(),scene=new B.Scene(engine)
engine.getCaps().instancedArrays=true;engine.getCaps().maxTextureSize=4096
const camera=scene.activeCamera=new B.FreeCamera('check',new B.Vector3(0,2,-20),scene)
const low=process.argv.includes('--low'),graph=cityStreets(JSON.parse(readFileSync('street_graph.json')))
const terrain=await makeTerrain(scene,graph,low)
const tick=()=>scene.onBeforeRenderObservable.notifyObservers(scene)
function drain(){
  for(let i=0;i<128&&terrain.stats?.queued;i++)tick()
  assert.equal(terrain.stats?.queued||0,0)
}
function geometry(){
  const rows={}
  for(const m of scene.meshes){
    const key=m.name.split(' ')[0],r=rows[key]??={meshes:0,vertices:0,triangles:0}
    r.meshes++;r.vertices+=m.getTotalVertices();r.triangles+=m.getTotalIndices()/3
    const positions=m.getVerticesData('position')
    assert.ok(positions.every(Number.isFinite))
    assert.ok(m.getIndices().every(i=>i>=0&&i<m.getTotalVertices()))
  }
  return rows
}
console.log(low?'Economy':'High')
let first
for(const [x,z] of [[-24,0],[-24,980],[-1450,1890],[2980,2130],[-24,0]]){
  const t=performance.now()
  terrain.update(x,z)
  const ready=performance.now()
  drain()
  const done=performance.now()
  const rows=geometry()
  console.log(JSON.stringify({x,z,firstLayerMs:Math.round(ready-t),allLayersMs:Math.round(done-t),rows}))
  if(!first)first=rows
  else if(!z)assert.deepEqual(rows,first)
  const tile=n=>Math.floor((n+80)/160)
  const ground=scene.meshes.find(m=>m.name==='Canton grid '+tile(x)+','+tile(z))
  assert.equal(ground.material.diffuseTexture.getSize().width,low&&!engine.needPOTTextures?1536:2048)
}
function summary(rows){
  const sorted=rows.toSorted((a,b)=>a-b),fixed=x=>+x.toFixed(2)
  return {samples:rows.length,p95Ms:fixed(sorted[Math.floor(sorted.length*.95)]),maxMs:fixed(sorted.at(-1)),above33Ms:rows.filter(t=>t>1000/30).length}
}
const updates=[],ticks=[],combined=[]
for(let i=0;i<240;i++){
  const z=i*5,x=-24+.025*z
  camera.position.set(x,terrain.ground(x,z)+2,z)
  const start=performance.now()
  terrain.update(x,z)
  const elapsed=performance.now()-start;updates.push(elapsed)
  for(let j=0;j<7;j++){
    const t=performance.now()
    tick()
    const d=performance.now()-t
    ticks.push(d);combined.push(d+(j===0?elapsed:0))
  }
}
drain()
console.log(JSON.stringify({distanceM:1195,update:summary(updates),fallback:summary(ticks),combined:summary(combined),streaming:terrain.stats,final:geometry()}))
scene.dispose();engine.dispose()
