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
const {makeTraffic}=await import('./dist/traffic.js'),{makeDistricts}=await import('./dist/districts.js')
const {makeDowntown}=await import('./dist/downtown.js'),{makePark}=await import('./dist/park.js'),{makeWestDetail}=await import('./dist/west-detail.js')
const {roadIndex}=await import('./dist/atlas.js'),{roadNetwork}=await import('./dist/nav.js'),{makeDrive}=await import('./dist/drive.js')
const graph=cityStreets(JSON.parse(readFileSync('street_graph.json'))), low=!process.argv.includes('--high')
const engine=new B.NullEngine(),scene=new B.Scene(engine)
engine.getCaps().instancedArrays=true;engine.getCaps().maxTextureSize=4096
scene.activeCamera=new B.FreeCamera('check',new B.Vector3(0,2,-20),scene)
scene.metadata={fast:true,lite:true,software:true}
const {splitScenery}=await import('./dist/visibility.js'),{streamBlocks}=await import('./dist/block-stream.js')
const {makeYards}=await import('./dist/yards.js'),{makeRails}=await import('./dist/rails.js'),{makeMainStreet}=await import('./dist/mainstreet.js')
const terrain=await makeTerrain(scene,graph,low),houses=await makeBuildings(scene,terrain.ground,low)
const street=makeStreets(scene,terrain,graph,houses,low),park=await makePark(scene,terrain.ground,low)
const roadside=makeRoadside(scene,terrain,graph,houses,low),districts=makeDistricts(scene,terrain,low),traffic=makeTraffic(scene,terrain,graph,houses,low,street)
const main=makeMainStreet(scene,terrain,low),yards=makeYards(scene,terrain,houses,low),rails=makeRails(scene,terrain,low)
const x=-1.89,z=-13.34,h=terrain.ground(x,z)
const downtown=await streamBlocks(scene,terrain,low)
splitScenery(scene)
downtown.update(x,z,.174);terrain.update(x,z);houses.update(x,z);roadside(x,z);districts.update(x,z);main(x,z);rails(x,z);yards(x,z)
for(let j=0;j<90&&!downtown.info().includes('· 0 pending');j++)await new Promise(r=>setTimeout(r,20))
let cam=scene.activeCamera
cam.position.set(x,h+1.709,z);cam.fov=.935;cam.maxZ=165;cam.minZ=.16
let stats={}
const views=36
for(let j=0;j<views;j++){
  let a=.174+2*Math.PI*j/views
  cam.setTarget(new B.Vector3(x+Math.sin(a),h+1.832,z+Math.cos(a)))
  cam.getViewMatrix(true);cam.getProjectionMatrix(true);cam.computeWorldMatrix(true);scene.updateTransformMatrix(true)
  traffic(10+j/60,x,z,false,-17.7,-20,-.196)
  const planes=B.Frustum.GetPlanes(scene.getTransformMatrix())
  for(let m of scene.meshes){
    if(!m.getTotalIndices()||m.isBlocked||m._masterMesh||!m.isEnabled()||!m.isVisible)continue
    m.computeWorldMatrix(true)
    if(!m.isInFrustum(planes)&&!m.alwaysSelectAsActiveMesh)continue
    let v=m.getLOD(cam);if(!v)continue
    let k=v.name.replace(/[- ]?[0-9]+/g,'').slice(0,32)
    let g=stats[k]??={name:k,sum:0,batches:0,forward:0}
    for(let s of v.subMeshes){
       if(v.subMeshes.length>1&&!s.isInFrustum(planes))continue
       let tris=s.indexCount*(v.thinInstanceCount||1)/3
       g.batches++;g.sum+=tris;if(!j)g.forward+=tris
    }
  }
}
const all=Object.values(stats)
console.log(downtown.info(),all.reduce((a,b)=>a+b.sum,0)/views,all.reduce((a,b)=>a+b.batches,0)/views)
for(let v of all.sort((a,b)=>b.sum-a.sum).slice(0,35))console.log(v.name,Math.round(v.sum/views),v.forward,(v.batches/views).toFixed(1))
