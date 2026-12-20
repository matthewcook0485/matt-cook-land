// Run with Node 24 and @napi-rs/canvas from the Site root.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {crownHeight,readCanopy,crownShape} from './dist/canopy-fit.js'
import {cityStreets} from './dist/reconcile.js'
const require=createRequire(import.meta.url)
const {Image,createCanvas,Path2D}=require('@napi-rs/canvas')
const B=globalThis.BABYLON=require('./dist/babylon.js')
process.chdir(new URL('./dist',import.meta.url).pathname)
globalThis.Image=Image; globalThis.Path2D=Path2D
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h)}}
function bytes(file) {
  const b=readFileSync(file)
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const seedData=new Int16Array(bytes('trees.bin')),laser=new Uint8Array(bytes('canopy.bin'))
const input=bytes('canopy-fit.bin'),start=performance.now()
const {seeds,fits,extraTop}=readCanopy(seedData,input)
const readMs=performance.now()-start
assert.ok(fits)
assert.strictEqual(seedData,readCanopy(seedData,null).seeds)
assert.strictEqual(seedData,readCanopy(seedData,input.slice(0,-1)).seeds)
assert.strictEqual(seedData,readCanopy(seedData,new ArrayBuffer(12)).seeds)
assert.deepEqual(seeds.subarray(0,seedData.length),seedData)
assert.equal(fits.length*2,seeds.length)
assert.equal(fits.length,seedData.length/2+extraTop.length)
assert.ok(extraTop.length>0)
const n=seedData.length/2
let active=0, omitted=0, measured=0, extraInner=0, innerLost=0
const triples=[]
for(let i=0;i<fits.length;i++){
  const x=seeds[2*i]*.2,z=seeds[2*i+1]*.2,F=fits[i],inner=Math.hypot(x,z)<=1609.344
  const scan=i<n?laser[2*i]:extraTop[i-n]
  if(!F){
    assert(i<n&&!scan)
    omitted++; if(inner)innerLost++
    continue
  }
  active++
  const {rx,rz,dx,dz}=crownShape(F)
  const h=crownHeight(F,scan,-1)
  assert(h>=4&&h<=29)
  assert(rx>=1.125&&rz>=1.125&&rx<=11.625&&rz<=11.625)
  assert(Math.abs(dx)<=2.625&&Math.abs(dz)<=2.625)
  assert(Math.abs(x)>=16||Math.abs(z)>=40)
  if(scan){
    assert.equal(h,Math.min(29,Math.max(4.3,scan/6)))
    assert.equal(F>>>27,0)
    measured++
  } else assert(F>>>27)
  if(i>=n){
    assert(h>=7)
    assert(Math.hypot(x,z)>144&&Math.hypot(x-575,z-675)<5231)
    if(inner)extraInner++
  }
  if(i%233===0)triples.push({x,z,h,fit:F,stem:.22})
}
assert.equal(measured,104625+extraTop.length)
assert.equal(active+omitted,fits.length)
console.log({original:n,active,measured,extra:extraTop.length,extraInner,omitted,innerLost,bytes:input.byteLength,decodeMs:+readMs.toFixed(3)})
const {grow}=await import('./dist/ecology.js')
const {makeTerrain}=await import('./dist/terrain.js')
const engine=new B.NullEngine(),scene=new B.Scene(engine)
engine.getCaps().instancedArrays=true; engine.getCaps().maxTextureSize=4096
scene.activeCamera=new B.FreeCamera('check',new B.Vector3(0,2,-20),scene)
scene.metadata={fast:true}
for(const [level,low,cost] of [[0,true,70],[0,false,76],[2,true,4]]){
  const bunch=grow(scene,()=>0,triples,level,low)
  let tris=0
  for(const mesh of scene.meshes){
    tris+=mesh.getTotalIndices()/3
    assert(mesh.getIndices().every(i=>i>=0&&i<mesh.getTotalVertices()))
    for(const channel of ['position','color','uv'])assert(mesh.getVerticesData(channel).every(Number.isFinite))
  }
  assert.equal(tris,cost*triples.length)
  bunch.dispose()
  assert.equal(scene.meshes.length,0)
}
const disable=process.argv.includes('--fallback')
globalThis.fetch=async name=>{
  if(disable&&name==='canopy-fit.bin')return {ok:false}
  const b=readFileSync(name)
  return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b)}
}
const graph=cityStreets(JSON.parse(readFileSync('street_graph.json')))
const begin=performance.now()
const terrain=await makeTerrain(scene,graph,true)
const indexed=performance.now()
terrain.update(0,-20)
const loaded=performance.now()
console.log({mode:disable?'fallback':'fitted',msIndex:Math.round(indexed-begin),msFirstLayer:Math.round(loaded-indexed),meshes:scene.meshes.length})
let clear=0
for(let i=0;i<fits.length;i++){
  const x=seeds[2*i]*.2,z=seeds[2*i+1]*.2
  const shouldGrow=disable?i<n:!!fits[i]
  if(shouldGrow)assert(terrain.blocked(x,z,.1),'No collision at '+i)
  else if(!terrain.blocked(x,z,.1))clear++
  if(i%113!==0&&i<n)continue
  const nearby=terrain.localCanopy(x,z)
  const tree=nearby.find(t=>t.x===x&&t.z===z)
  assert.equal(!!tree,shouldGrow)
  if(tree&&!disable){
    assert.equal(tree.fit,fits[i])
    if(i>=n){
      assert.equal(terrain.surface(x,z),'grass','Paved or wet site at '+x+', '+z)
    }
  }
}
console.log({activeInMode:disable?n:active,clear,geometrySamples:triples.length})
scene.dispose();engine.dispose()
