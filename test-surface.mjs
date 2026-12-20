import assert from 'node:assert/strict'
import {readFileSync as get} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const counts=JSON.parse(get('dist/elevation/index.json')),S=601,area=S*S
const cells=new Map()
let raised=0,building=0,edges=0,diffs=0
for(let [id,[n,l]] of Object.entries(counts)){
 let raw=get('dist/elevation/'+id+'.dat')
 assert.equal(l,raw.length)
 const b=gunzipSync(raw)
 assert([area,area+Math.ceil(area/8)].includes(b.length))
 let v=0
 for(let i=0;i<area;i++){
   if(b[i])v++
   if(b[area+(i>>3)]&(128>>(i&7)))building++
 }
 assert.equal(v,n)
 raised+=n
 cells.set(Number(id),b)
}
for(const [id,b] of cells) {
 for(const [other,delta,d] of [[id+1,S-1,S],[id+12,area-S,1]]){
  if(!cells.has(other)||other===id+1&&other%12===0)continue
  let adj=cells.get(other)
  for(let i=0;i<S;i++){edges++;diffs+=b[delta+i*d]!==adj[i*d]?1:0}
 }
}
const tree=get('dist/canopy.bin')
assert.equal(tree.length*2,get('dist/trees.bin').length)
console.log({tiles:cells.size,raised,building,edges,diffs,stems:tree.length/2,measured:tree.filter((h,i)=>i%2===0&&h>0).length})
assert.equal(diffs,0)
