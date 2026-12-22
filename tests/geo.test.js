import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inside,nearest,sample} from '../geo.js'
test('bilinear elevation at a grade',()=>{assert.equal(sample([0,0,2,2,110],new Int16Array([0,200,400,600]))(4,4),113)})
test('bad grid rejected',()=>assert.throws(()=>sample([0,0,4,5,0],[])))
test('nearest projection and collision',()=>{
 let p=[[0,0],[8,0],[8,8],[0,8],[0,0]]
 assert(inside(4,4,p));assert(!inside(9,4,p));assert.equal(nearest(5,1,[[2,'road',6,p]]).dist,1)
})
for(let id of ['canton','cuba','pilot'])test(id+' package integrity',()=>{
 const file=k=>readFileSync('public/'+id+'/'+k)
 let m=JSON.parse(file('index.json'));assert.equal(m.id,id)
 assert.equal(m.tiles.length,new Set(m.tiles).size);assert(m.tiles.length>0)
 assert.equal(m.grid[2]*m.grid[3]*2,file('ground.bin').length)
 for(let tile of m.tiles)for(let r of JSON.parse(file(tile+'.json'))){
 assert(['r','b','t'].includes(r[0]))
 if(r[0]==='b'){assert.equal(r[2].length>=4,true);assert.deepEqual(r[2][0],r[2].at(-1))}
 }
})
import {extent,gridIndex} from '../geo.js'
test('municipal interior covered beyond streets and blocked at exterior',()=>{
 let load=f=>JSON.parse(readFileSync('public/canton/'+f+'.json'))
 let m=load('index'),allowed=extent(load('extent')),city=extent(m.boundary),water=gridIndex(m.map.filter(a=>a[2]===-1).map(a=>a[3]))
 let count=0,remote=0
 for(let x=-4500;x<5700;x+=90)for(let z=-5000;z<3000;z+=90)if(city(x,z)){
  count++;assert(allowed(x,z));if(!water(x,z)&&nearest(x,z,m.map,1).dist>115)remote++
 }
 console.log({count,remote});assert(remote>50);assert(!allowed(10000,10000))
})
test('radius hits edges in neighboring cells and misses clear ground',()=>{
 let hit=gridIndex([[[24,0],[28,0],[28,4],[24,4],[24,0]]])
 assert(hit(23.8,1,.3));assert(hit(26,2));assert(!hit(22,1,.2))
})
import {selectProperty} from '../properties.js'
test('Majestic override replaces exactly one ID, preserves all neighboring outlines and fails closed on movement',()=>{
 const read=f=>JSON.parse(readFileSync('public/canton/'+f+'.json'))
 const rows=read('-1_-1').filter(r=>r[0]==='b'),id='737430690',record=read('properties')[id]
 const saved=structuredClone(rows)
 const patched=rows.map(row=>selectProperty(row,{[id]:record})||row)
 assert.equal(patched.filter((r,i)=>r!==rows[i]).length,1)
 assert.equal(patched.find(r=>r.label)?.label,'Majestic Theatre of Canton')
 assert.deepEqual(rows,saved)
 assert.throws(()=>selectProperty(['b',id,[]],{[id]:record}))
 console.log('Untouched neighbors',rows.length-1)
})
test('NRHP 93000842 locates depot on Fourth between East Elm and East Chestnut',()=>{
 let m=JSON.parse(readFileSync('public/canton/index.json'))
 let [x,z]=JSON.parse(readFileSync('public/canton/properties.json'))['1278681714'].anchor
 let street=name=>nearest(x,z,m.map.filter(r=>r[1]===name))
 assert(street('North 4th Avenue').dist<25)
 assert(street('East Elm Street').z>z&&street('East Chestnut Street').z<z)
})
