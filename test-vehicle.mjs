import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const B=globalThis.BABYLON=createRequire(import.meta.url)('./dist/babylon.js')
const {createAvatar}=await import('./dist/avatar.js')
const scene=new B.Scene(new B.NullEngine())
scene.metadata={fast:true}
const cam=new B.FreeCamera('Test',B.Vector3.Zero(),scene)
cam.fov=.935
const avatar=await createAvatar(scene)
const parts=avatar.car.getChildMeshes()
function inspect(x,photo=false){
 cam.position.x=x
 avatar.distanceLOD(cam,photo)
 for(const m of parts){
   const n=m.getTotalVertices();assert(n>0);assert(m.getIndices().every(i=>i>=0&&i<n))
 }
 return parts.reduce((s,m)=>s+m.getTotalIndices()/3,0)
}
const near=inspect(1),far=inspect(18)
assert(far<near*.55)
assert.equal(near,inspect(1));assert.equal(far,inspect(14));assert.equal(near,inspect(16,true))
console.log({parts:parts.length,near,far})
