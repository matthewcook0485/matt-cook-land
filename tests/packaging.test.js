import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {World,Player} from '../src/world.js'
const read=path=>readFileSync('dist/'+path)
const sha=data=>createHash('sha256').update(data).digest('hex')
const built=existsSync('dist/release.json')&&!JSON.parse(read('release.json')).proof

test('release describes each emitted artifact, including every source outline and placement',{skip:!built},()=>{
 const r=JSON.parse(read('release.json'))
 for(const [file,digest] of Object.entries(r.files))assert.equal(sha(read(file)),digest,file)
 const city=JSON.parse(gunzipSync(read('city.mcl')))
 assert.equal(city.version,r.version)
 const templates=Object.keys(city.chunks).filter(k=>k.startsWith('model_'))
 const scenes=new Set()
 let total=0,instances=0
 for(const [key,tile] of Object.entries(city.chunks)){
   const bytes=read('chunks/'+tile.file)
   assert.equal(tile.file,key+'-'+sha(bytes).slice(0,12)+'.mcl')
   const raw=gunzipSync(bytes)
   const count=Object.values(tile.instances).reduce((a,b)=>a+b,0)
   assert.equal(raw.length,40*tile.triangles+28*count,key)
   for(const name in tile.instances)assert.ok(templates.includes('model_'+name.replaceAll(' ','_')))
   for(const file of tile.scenes)scenes.add(file)
   instances+=count;total+=tile.triangles
 }
 assert.ok(total>0&&instances>0)
 assert.equal(city.buildings.length,Object.keys(city.outlines).length)
 for(const b of city.buildings)assert.ok(city.chunks[city.outlines[b.id]],b.id)
 if(city.id==='canton'){
   assert.equal(scenes.size,139)
   assert.equal(instances,132587)
   assert.equal(city.edits.length,1)
   assert.equal(city.edits[0].tile,city.outlines[2678])
   assert.equal(city.edits[0].triangles,136)
   assert.equal(city.buildings.length,7910)
 }
})
test('Every map location is clear in the shipped package without a mesh loader',{skip:!built},()=>{
 const pkg=JSON.parse(gunzipSync(read('city.mcl')))
 const world=new World(pkg,new Int16Array(read('land.bin').buffer))
 const p=new Player(world)
 for(const s of pkg.spawns){
   assert.ok(p.go(s.pose),s.name)
   assert.deepEqual([p.x,p.y],s.pose.slice(0,2))
   assert.ok(pkg.chunks[[p.x,p.y].map(v=>Math.floor(v/pkg.tile+.5)).join('_')],s.name)
 }
})
