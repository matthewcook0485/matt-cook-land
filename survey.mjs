import {laneStops} from './dist/local-lanes.js'
// Offline frontage-to-street index. Each detected ring gets one candidate road
// observation point. These associations are for navigation, never postal data.
import fs from 'node:fs'
import {study} from './sightline-study.mjs'
import assert from 'node:assert/strict'
import {cityStreets,removed} from './dist/reconcile.js'
import {roadNetwork} from './dist/nav.js'
import {evidence,slots} from './dist/evidence.js'
import {exteriors} from './dist/exteriors.js'
const input=f=>JSON.parse(fs.readFileSync('dist/'+f+'.json'))
const net=roadNetwork(cityStreets(input('street_graph'))),h=input('houses')
const groups={},segs=[]
const {min,max,hypot,round}=Math
for (const e of net.edges) if(e.name){
 let g=groups[e.name]??={segments:[],rows:[],adj:new Map()}
 for(const [a,b] of [[e.u,e.v],[e.v,e.u]]){
   if(!g.adj.has(a))g.adj.set(a,[])
   g.adj.get(a).push([b,e.len])
 }
 for(let j=1;j<e.xz.length;j++){
  const [x,z]=e.xz[j-1],[u,v]=e.xz[j],dx=u-x,dz=v-z,len=hypot(dx,dz)
  if(!len)continue
  const s={x,z,dx,dz,e,len,d0:e.at[j-1]}
  segs.push(s);g.segments.push(s)
 }
}
const shots=study(h,segs)
const cm=x=>round(100*x)
for(const [id,r] of h.entries()){
 if(removed.has(id))continue
 for(const part of slots(id)){
 const record=evidence(id,part),n=(r.length-2)/2,k=record?.edge??r[1],i=k*2+2,j=(k+1)%n*2+2
 assert(k>=0&&k<n)
 const rowFront=id===5123&&part.startsWith('row')?[[-647.765,-639.45,-631.09][+part.slice(3)],-332.55]:null
 const [a,b]=rowFront||record?.target||({1979:[-42.27,28],3537:[38.36,-20.1]}[id])||[(r[i]+r[j])/200,(r[i+1]+r[j+1])/200]
 const dl=hypot(r[j]-r[i],r[j+1]-r[i+1])||1,nx=(r[j+1]-r[i+1])/dl,nz=(r[i]-r[j])/dl
 let best=Infinity,p
 const proposed=groups[record?.street]?.segments
 // A numbered highway can take over a road name mid-block. Penalize
 // switching names unless the nominal street is demonstrably far away.
 for(const s of segs){
   const {x,z,dx,dz,len}=s
   if(Math.abs(a-x)>best+len||Math.abs(b-z)>best+len)continue
   const t=max(0,min(1,((a-x)*dx+(b-z)*dz)/(len*len)))
   const X=x+t*dx,Z=z+t*dz,d=hypot(X-a,Z-b)
   const score=d+(proposed?(s.e.name===record.street?0:63):8*(1-(nx*(X-a)+nz*(Z-b))/(d||1)))
   if(score<best){best=score;p={s,offset:s.d0+t*len,row:[id,cm(X),cm(Z),cm(a),cm(b),...(part?[part]:[])]}}
 }
 assert(p&&p.row.slice(0,5).every(Number.isFinite))
 if(laneStops[id]){p.row[1]=cm(laneStops[id][0]);p.row[2]=cm(laneStops[id][1])}
 else if(proposed&&best>165)console.warn('Distant match',id,record.street,best)
 shots.view(p,part,nx,nz)
 groups[p.s.e.name].rows.push(p)
 }
}
// Follow street distance even around bends. For disjoint sections, order each
// component by its closest terminal to the square.
const result={}
for(const name of Object.keys(groups).sort()){
 const g=groups[name],dist=new Map(),q=[]
 let base=0
 const candidates=[...g.adj.keys()].map(id=>{
  let s=g.segments.find(p=>p.e.u===id||p.e.v===id)
  const [x,z]=s.e.xz[s.e.u===id?0:s.e.xz.length-1]
  return [hypot(x,z)+(g.adj.get(id).length>1?1e6:0),id]
 }).sort((a,b)=>a[0]-b[0])
 for(const [,id] of candidates){
  if(dist.has(id))continue
  q.push([base,id])
  while(q.length){
   q.sort((a,b)=>b[0]-a[0])
   const [d,u]=q.pop()
   if(dist.has(u))continue
   dist.set(u,d);base=max(base,d+500)
   for(const [v,l] of g.adj.get(u))if(!dist.has(v))q.push([d+l,v])
  }
 }
 const order=p=>min(dist.get(p.s.e.u)+p.offset,dist.get(p.s.e.v)+p.s.e.len-p.offset)
 result[name]=g.rows.sort((a,b)=>order(a)-order(b)).map(p=>p.row)
}
const rows=Object.values(result).flat(),ids=new Set(rows.map(r=>r[0]))
assert.equal(ids.size,h.length-removed.size)
for(const [id,e] of Object.entries(exteriors)){
 assert(ids.has(+id)&&e.label&&e.note&&new URL(e.source).protocol==='https:',id)
}
console.log(shots.count)
const angles=JSON.stringify(shots.pairs)
if(process.argv.includes('--check'))assert.equal(fs.readFileSync('dist/sightlines.json','utf8'),angles,'Rebuild the sight lines with node survey.mjs')
else fs.writeFileSync('dist/sightlines.json',angles)
const text=JSON.stringify(result)
if(process.argv.includes('--check'))assert(fs.readFileSync('dist/blocks.json','utf8')===text,'Run node survey.mjs to rebuild blocks.json')
else fs.writeFileSync('dist/blocks.json',text)
console.log({streets:Object.keys(result).length,streetsWithRings:Object.values(result).filter(g=>g.length).length,footprints:ids.size,stops:rows.length,records:rows.filter(([id])=>exteriors[id]).length,photoMatched:rows.filter(([id,,,,,part])=>evidence(id,part)?.photo).length})
