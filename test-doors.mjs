import {doors,doorAt} from './dist/inside/places.js'
import assert from 'node:assert/strict'
export function testDoors(obstruction){
 for(const d of doors){
   const at=(i,j=0)=>[d.x+i*Math.sin(d.angle)+j*Math.cos(d.angle),d.z+i*Math.cos(d.angle)-j*Math.sin(d.angle)]
   const check=(i,j)=>obstruction(...at(i,j),.43)
   const strips=[-1.5,0,1.5].map(j=>Array.from({length:16},(_,k)=>check(k*.5-6,j).slice(0,3)||'.').join(' '))
   console.log(d.id,d.x,d.z,check(0,0)||'free',strips)
 }
 for(const d of doors){
   assert.equal(obstruction(d.x,d.z,.43),'',d.name+' landing')
   assert.equal(doorAt(d.x,d.z),d)
 }
}
