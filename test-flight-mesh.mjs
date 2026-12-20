// node test-flight-mesh.mjs dist
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
const dir=process.argv[2]||'dist'
const {scanPatch}=await import(pathToFileURL(dir+'/elevation.js'))
const cells=601**2,extended=cells+Math.ceil(cells/8),steps=[1,2,4,5]
const tiles=JSON.parse(read(dir+'/elevation/index.json'))
const get=id=>gunzipSync(read(dir+'/elevation/'+id+'.dat'))
let triangles=0,wallTriangles=0,vertices=0,bad=0,maskDiff=0,edges=0
for(const s of Object.keys(tiles)){
 const id=Number(s),b=get(id)
 if(b.length!==extended)continue
 for(const [n,t,d] of [[id+1,600,601],[id+12,600*601,1]]){
  if(!tiles[n]||n===id+1&&n%12===0)continue
  const adj=get(n)
  if(adj.length!==extended)continue
  const bit=(a,i)=>!!(a[cells+(i>>3)]&(128>>(i&7)))
  for(let j=0;j<=600;j++){
   maskDiff+=bit(b,t+j*d)!==bit(adj,j*d)
   edges++
  }
 }
}
assert.equal(maskDiff,0,'classification seam')
const ground=(x,z)=>.012*x+.007*z
function check(a,b,c,step,coverage=false){
 const {v,idx}=scanPatch(a,b,c,step,0,0,ground)
 vertices+=v.length/4
 assert.equal(idx.length%3,0)
 assert(v.every(Number.isFinite))
 let area=0
 for(let l=0;l<idx.length;l+=3){
  const A=idx[l]*4,B=idx[l+1]*4,C=idx[l+2]*4
  const w=v[A+3]<=-512
  const x=v[B]-v[A],y=v[B+1]-v[A+1],z=v[B+2]-v[A+2]
  const i=v[C]-v[A],j=v[C+1]-v[A+1],k=v[C+2]-v[A+2]
  const proj=Math.abs(z*i-x*k)
  if(A>=v.length||B>=v.length||C>=v.length||w!==(v[B+3]<=-512)||w!==(v[C+3]<=-512)||
   w&&proj>.00001||!(proj+Math.abs(y*k-z*j)+Math.abs(x*j-y*i)>1e-7))bad++
  if(w)wallTriangles++
  area+=proj*.5;triangles++
 }
 if(coverage)assert.equal(area,150*150)
 return {v,idx}
}
const test=new Uint8Array(extended)
for(let i=0;i<cells;i++){
 test[i]=17+(i%43)
 if(i%17<8)test[cells+(i>>3)]|=128>>(i&7)
}
function boundary({v,idx},X){
 const edge=new Set()
 for(const n of idx)if(v[n*4]===X)edge.add(v[n*4+2]+' '+v[n*4+1].toFixed(4))
 return edge
}
const fixed=boundary(check(test,100,100,1,true),300)
for(const step of steps){
 const right=check(test,200,100,step,true)
 assert.deepEqual(boundary(right,300),fixed)
 check(test.subarray(0,cells),200,100,step,true)
}
for(const id of process.argv.includes('--all')?Object.keys(tiles):[77,78,65,88,89,90]){
 const a=get(id)
 for(const step of steps)for(let i=0;i<600;i+=100)for(let j=0;j<600;j+=100)check(a,i,j,step)
}
console.log({edges,maskDiff,triangles,vertices,wallTriangles,bad})
assert.equal(bad,0)
