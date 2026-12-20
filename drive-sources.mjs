// Meter-space wall coordinates and road projections for driveway analysis.
// Run via build-driveways.py. Door positions are deliberately not consulted.
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
globalThis.BABYLON=createRequire(import.meta.url)('./dist/babylon.js')
const {cityStreets,removed}=await import('./dist/reconcile.js')
const {getAccess}=await import('./dist/buildings.js')
const {surveyed,surveyEdge}=await import('./dist/frontages.js')
const {groundsFor}=await import('./dist/inferred.js')
const {half}=await import('./dist/pavement.js')
const graph=cityStreets(JSON.parse(readFileSync('dist/street_graph.json')))
const houses=JSON.parse(readFileSync('dist/houses.json'))
const segs=new Map(),fronts=[]
for (const e of Object.values(graph.edges)){
  if(!e.name||!e.playable||!['secondary','local'].includes(e.class))continue
  for(let i=1;i<e.xz.length;i++){
    const [x,z]=e.xz[i-1],[u,v]=e.xz[i],L=Math.hypot(u-x,v-z)
    if(L<.01)continue
    const seg={x,z,dx:(u-x)/L,dz:(v-z)/L,L,w:half(e),name:e.name,p:e.xz}
    for(let ix=Math.floor((Math.min(x,u)-37)/96);ix<=Math.floor((Math.max(x,u)+37)/96);ix++)
      for(let iz=Math.floor((Math.min(z,v)-37)/96);iz<=Math.floor((Math.max(z,v)+37)/96);iz++){
        const k=ix*2048+iz
        if(!segs.has(k))segs.set(k,[])
        segs.get(k).push(seg)
      }
  }
}
for (const [id,row] of houses.entries()){
  if(removed.has(id))continue
  const p=[]
  for(let i=2;i<row.length;i+=2)p.push([row[i]/100,row[i+1]/100])
  const j=surveyEdge(id,row[1]),r=surveyed(id),A=p[j],B=p[(j+1)%p.length]
  if(!A||!B)continue
  const {entry,garage,driveway}=getAccess(p,j,id)
  if(garage||entry==null||(r&&driveway!=null))continue
  const kind=groundsFor(id)?.kind
  if(!r&&kind>0&&kind<=6)continue
  const L=Math.hypot(A[0]-B[0],A[1]-B[1]),X=(A[0]+B[0])/2,Z=(A[1]+B[1])/2
  if(L<3.2||L>32||(Math.abs(X)<170&&Math.abs(Z)<185))continue
  const u=(B[0]-A[0])/L,v=(B[1]-A[1])/L
  const area=p.reduce((sum,[x,z],i)=>{
    const [a,b]=p[(i+1)%p.length]
    return sum+(x*b-z*a)/2
  },0)
  let g=1e9,info
  for(const s of segs.get(Math.floor(X/96)*2048+Math.floor(Z/96))||[]){
    const a=(X-s.x)*s.dx+(Z-s.z)*s.dz
    if(a<-.2||a>s.L+.2)continue
    const dx=X-s.x-a*s.dx,dz=Z-s.z-a*s.dz,D=Math.hypot(dx,dz)
    if(D<Math.max(11,s.w+6.5)||D>36||D>=g||(-v*dx+u*dz)<.956*D)continue
    const x=X-dx,z=Z-dz
    if(Math.hypot(x-s.p[0][0],z-s.p[0][1])<8||Math.hypot(x-s.p.at(-1)[0],z-s.p.at(-1)[1])<8)continue
    info={id,L,x,z,D,area,nx:dx/D,nz:dz/D,w:s.w,align:(-v*dx+u*dz)/D,tilt:(u*dx+v*dz)/D,survey:!!r,name:s.name}
    g=D
  }
  if(info)fronts.push(info)
}
console.log(JSON.stringify({fronts,removed:[...removed]}))
