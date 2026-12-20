// CPU geometry and exclusion test, with no network and no GPU benchmark.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {Image,createCanvas,Path2D}=require('@napi-rs/canvas')
const B=globalThis.BABYLON=require('./dist/babylon.js')
process.chdir(new URL('./dist',import.meta.url).pathname)
Object.assign(globalThis,{Image,Path2D,OffscreenCanvas:class{constructor(w,h){return createCanvas(w,h)}}})
globalThis.fetch=async name=>{
  const f=readFileSync(name)
  return {ok:true,arrayBuffer:async()=>f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),json:async()=>JSON.parse(f)}
}
const {cityStreets}=await import('./dist/reconcile.js')
const {makeTerrain}=await import('./dist/terrain.js')
const {makeBuildings}=await import('./dist/buildings.js')
const {makePools}=await import('./dist/pools.js')
const {poolSites}=await import('./dist/pool-sites.js')
const {angles}=await import('./dist/journal.js')
const graph=cityStreets(JSON.parse(readFileSync('street_graph.json')))
const engine=new B.NullEngine(),scene=new B.Scene(engine)
engine.getCaps().instancedArrays=true;engine.getCaps().maxTextureSize=4096
scene.activeCamera=new B.FreeCamera('check',new B.Vector3(0,2,-20),scene)
const terrain=await makeTerrain(scene,graph,true)
const houses=await makeBuildings(scene,terrain.ground,true,terrain.houses)
for(const low of [true,false]){
  const pools=makePools(scene,terrain,low,houses)
  const {sites,blocked,update}=pools
  const before=scene.meshes.length
  assert(sites.length>40)
  let triangles=0,maxMeshes=0
  const checked=new WeakSet()
  for(const p of sites){
    assert(blocked(p.x,p.z,.4))
    assert(!terrain.blocked(p.x,p.z,p.span))
    assert(!houses.blocked(p.x,p.z,p.span))
    update(p.x,p.z)
    maxMeshes=Math.max(maxMeshes,scene.meshes.length-before)
    for(const mesh of scene.meshes.slice(before)){
      if(checked.has(mesh))continue
      checked.add(mesh)
      const index=mesh.getIndices()
      triangles+=index.length/3
      assert(mesh.getVerticesData('position').every(Number.isFinite))
      assert(mesh.getVerticesData('normal').every(Number.isFinite))
      assert(index.every(j=>j>=0&&j<mesh.getTotalVertices()))
    }
  }
  for(const a of angles)assert(!blocked(a.x,a.z,.8),a.name)
  for(const e of Object.values(graph.edges)){
    for(let k=1;k<e.xz.length;k++){
      const [x,z]=e.xz[k-1],[u,v]=e.xz[k]
      const n=Math.ceil(Math.hypot(x-u,z-v))
      for(let i=0;i<=n;i++)assert(!blocked(x+(u-x)*i/(n||1),z+(v-z)*i/(n||1),1.5))
    }
  }
  update(5700,5700)
  assert.equal(scene.meshes.length,before)
  console.log({low,candidates:poolSites.length,count:sites.length,round:sites.filter(p=>p.round).length,oval:sites.filter(p=>p.oval).length,maxMeshes,trianglesIncludingReloads:triangles})
}
engine.dispose()
