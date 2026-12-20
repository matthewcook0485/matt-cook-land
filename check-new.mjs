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
const terrain=await makeTerrain(scene,graph,low),houses=await makeBuildings(scene,terrain.ground,low)
const street=makeStreets(scene,terrain,graph,houses,low)
const systems={terrain,houses,street,park:await makePark(scene,terrain.ground,low),westDetail:makeWestDetail(scene,terrain,low),
  roadside:makeRoadside(scene,terrain,graph,houses,low),downtown:makeDowntown(scene,terrain,low),
  districts:makeDistricts(scene,terrain,low),traffic:makeTraffic(scene,terrain,graph,houses,low,street)}
const obstacles=Object.entries(systems)
function obstruction(x,z,r){
 for(const [name,s] of obstacles)if(s.blocked(x,z,r))return name
 return ''
}
// The lawn decal follows both faces of each real terrain cell. Include
// the north walkway on the final three metres of the previous slab.
{
 const mesh=scene.meshes.find(m=>m.name.includes('exposed aggregate and lawn'))
 const a=mesh.getVerticesData('position'),ix=mesh.getIndices()
 let area=0
 for(let i=0;i<ix.length;i+=3){
   const k=ix[i]*3,u=ix[i+1]*3,v=ix[i+2]*3
   const mid=j=>(a[k+j]+a[u+j]+a[v+j])/3
   assert(Math.abs(mid(1)-terrain.ground(mid(0),mid(2))-.04)<.00005)
   const delta=(a[u]-a[k])*(a[v+2]-a[k+2])-(a[u+2]-a[k+2])*(a[v]-a[k])
   assert(delta>0);area+=delta/2
 }
 assert.equal(area,31*77+16*3)
 console.log('Jones Park',area,'m²',ix.length/3,'ground triangles')
}

const {outlying}=await import('./dist/waypoints.js')
for (const [name,x,z,a] of outlying){
 let o=obstruction(x,z,.56)
 if(o){
   let ok=false
   for(let i=1;i<=50&&!ok;i++)for(let h=0;h<24;h++){
    const X=x+Math.cos(a+h*Math.PI/12)*i*.4,Z=z+Math.sin(a+h*Math.PI/12)*i*.4
    if(!obstruction(X,Z,.56)){console.log(name,o,X.toFixed(2),Z.toFixed(2));ok=true;break}
   }
   if(!ok)console.log('not found',name)
 }
}
const {paintDistricts}=await import('./dist/markings.js')
const q=createCanvas(1024,1024),ctx=q.getContext('2d')
let cmds=0,N=0
for(let i=-31;i<=36;i++)for(let j=-29;j<40;j++){
 const a=terrain.frontage.marks?.(i,j);if(!a)continue
 ctx.setTransform(6.4,0,0,-6.4,512-i*1024,512+j*1024)
 paintDistricts(ctx,structuredClone(a),1024)
 N++;cmds+=a.length
}
console.log('district markings',N,cmds)
engine.dispose()
