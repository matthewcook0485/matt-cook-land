// Surface samples from 2022 USGS 3DEP. Relief above the game DTM, 20 cm
// steps on a 1.5 m grid. Unlike the authored shells these may include
// buildings that have since changed. Missing heights retain flat imagery.
const N=600,W=N+1,cut=100
const {min,max,hypot}=Math
// The optional, MSB-first bit plane after the DSM distinguishes building
// returns from vegetation. Old pages still draw but receive no invented
// categorical edges. Attribute 0 stays four floats for either schema.
const cells=W*W,extended=cells+Math.ceil(cells/8)
export function scanPatch(a,b,c,step,west,north,ground,paint){
 const n=cut/step+1,count=n*n+(step>1?4*(cut+1):0)
 const marked=a.length===extended,scale=1.5,high=new Uint8Array(count),roof=new Uint8Array(count),light=new Uint8Array(count),colors=new Uint16Array(count)
 // Keep the grid and all temporary indices in typed arrays. Triangle
 // records for these 150 m patches normally fit a 16-bit index buffer.
 let v=new Float32Array(Math.ceil(count*1.5)*4),idx=new Uint32Array(count*6),V=0,I=0
 function point(x,y,z,w){
  if(V===v.length){const more=new Float32Array(V*2);more.set(v);v=more}
  v[V++]=x;v[V++]=y;v[V++]=z;v[V++]=w
 }
 function face(a,b,c){
  if(I===idx.length){const more=new Uint32Array(I*2);more.set(idx);idx=more}
  idx[I++]=a;idx[I++]=b;idx[I++]=c
 }
 // Read the surrounding full-resolution samples even in a coarse patch.
 // The fixed physical lighting radius keeps shadows stable across LODs.
 function sample(x,y){
  const i=x+b,j=y+c,k=i+j*W,f=a[k],X=west+i*scale,Z=north-j*scale
  const id=V/4,r=marked&&f&&(a[cells+(k>>3)]&(128>>(k&7)))?1:0
  high[id]=f;roof[id]=r;colors[id]=r&&paint?paint[k]&32767:0
  let l=a[k-(i>0)],e=a[k+(i<N)],u=a[k-(j>0)*W],d=a[k+(j<N)*W]
  // Keep large discontinuities out of the roof normals. They belong to
  // the wall below the eave, not to the plane above it.
  let slope=0,ao=0,shadow=0
  if(f||l||e||u||d){
   ao=min(.19,(max(0,l-f)+max(0,e-f)+max(0,u-f)+max(0,d-f))*.0046)
   if(f){
    if(r){
     if(Math.abs(f-l)>9)l=f
     if(Math.abs(f-e)>9)e=f
     if(Math.abs(f-u)>9)u=f
     if(Math.abs(f-d)>9)d=f
    }
    slope=max(-.26,min(.095,(l-e)*.012+(u-d)*.009))
   }
  }
  // Short cast shadow from the southeast. Aerial photography already
  // contains shadow, so use a soft low-strength contact term.
  const room=min(N-i,N-j)
  if(room>0)shadow=max(0,min(1,(a[k+W+1]-f-7)/18))
  if(room>2)shadow=max(shadow,min(1,(a[k+3*W+2]-f-22)/24))
  if(room>4)shadow=max(shadow,min(1,(a[k+5*W+4]-f-40)/26))
  shadow*=min(1,room/5,i/3,j/3)
  const shade=max(.48,(f?(r?.94:marked?.98:.9):1)+slope-ao-.4*shadow)
  light[id]=shadow+ao>.005
  // Zero samples hug the underlying DTM. Ground shading is drawn only
  // on the short contact strip and fades to the unmodified aerial.
  point(X,ground(X,Z)+(f?f*.2+.018:.068),Z,-(shade+(r?2:f&&marked?4:0)))
  return id
 }
 function wallPoint(t,color,above){
  const j=t*4
  point(v[j],v[j+1]-(above?0:.18),v[j+2],-((color+1)*512+above*2))
  return V/4-1
 }
 function wallColor(i,j,k){
  const r=roof[i]?i:j
  const sign=r===i?1:-1
  const dx=(v[4*j]+v[4*k]-2*v[4*i])*sign
  const dz=(v[4*j+2]+v[4*k+2]-2*v[4*i+2])*sign
  const sun=(dx*.68-dz*.73)/(hypot(dx,dz)||1)
  const raw=colors[r]||colors[k]||0
  const c=raw||23220
  const m=.765+sun*.11
  const R=Math.round((c>>10)*m),G=Math.round((c>>5&31)*m),B=Math.round((c&31)*m)
  return (R<<10)+(G<<5)+B
 }
 // Split each roof/non-roof crossing halfway along the original edge.
 // Duplicate vertices on vertical faces so ortho pixels never interpolate
 // onto the wall. Even a triangle touching two patches agrees at the cut.
 function split(i,j,k){
  const t=V/4,A=i*4,B=j*4,C=k*4
  const x=(v[A]+v[B])*.5,z=(v[A+2]+v[B+2])*.5
  const u=(v[A]+v[C])*.5,w=(v[A+2]+v[C+2])*.5
  const a=(v[A+1]-v[B+1]-(high[i]-high[j])*.2)*.5
  const b=(v[A+1]-v[C+1]-(high[i]-high[k])*.2)*.5
  point(x,v[A+1]-a,z,v[A+3]);point(u,v[A+1]-b,w,v[A+3])
  point(x,v[B+1]+a,z,v[B+3]);point(u,v[C+1]+b,w,v[C+3])
  if(high[i]||light[i])face(i,t,t+1)
  if(high[j]||high[k]||light[j]||light[k]){face(t+2,j,k);face(t+2,k,t+3)}
  const mat=wallColor(i,j,k),arb=roof[i],h1=Math.abs(high[i]-high[j]),h2=Math.abs(high[i]-high[k])
  const P=wallPoint(t,mat,arb?h1:0),Q=wallPoint(t+1,mat,arb?h2:0)
  const R=wallPoint(t+2,mat,arb?0:h1),S=wallPoint(t+3,mat,arb?0:h2)
  if(h1)face(P,R,Q)
  if(h2)face(Q,R,S)
 }
 function tri(i,j,k){
  if(!(high[i]||high[j]||high[k]||light[i]||light[j]||light[k]))return
  if(roof[i]===roof[j]&&roof[i]===roof[k])face(i,j,k)
  else if(roof[j]===roof[k])split(i,j,k)
  else if(roof[k]===roof[i])split(j,k,i)
  else split(k,i,j)
 }
 // Index all grid points before introducing duplicate wall vertices.
 // Adjacent patches share a 1.5 m edge even when their interiors differ.
 for(let y=0;y<=cut;y+=step)for(let x=0;x<=cut;x+=step)sample(x,y)
 const outer=[]
 if(step>1)for(let side=0;side<4;side++){
  const edge=[]
  for(let t=0;t<=cut;t++)edge.push(sample(side===0||side===1?t:side===2?0:cut,side>1?t:side===0?0:cut))
  outer.push(edge)
 }
 const skip=step===1?0:1
 for(let y=skip;y<n-1-skip;y++)for(let x=skip;x<n-1-skip;x++){
  const t=x+n*y
  if(roof[t]===roof[t+n+1]&&roof[t+1]!==roof[t+n]){
   tri(t,t+n,t+n+1);tri(t,t+n+1,t+1)
  }else{
   tri(t,t+n,t+1);tri(t+1,t+n,t+n+1)
  }
 }
 if(step>1)for(let side=0;side<4;side++){
  const edge=outer[side]
  const inner=t=>side===0?n+t:side===1?n*(n-2)+t:side===2?1+n*t:n-2+n*t
  for(let q=0;q<n-1;q++){
   const A=inner(max(1,q)),B=inner(min(n-2,q+1))
   for(let l=q*step;l<(q+1)*step;l++)tri(edge[l],edge[l+1],A)
   if(A!==B)tri(edge[(q+1)*step],B,A)
  }
 }
 const indices=idx.subarray(0,I)
 return {v:v.subarray(0,V),idx:V<=4*65536?new Uint16Array(indices):indices}
}
export function elevation(gl,ground,vao,soft,invalidate,paint){
 let sheet,loading=false,tick=0,queued=0,fragment=0,live=false,coverage=''
 const recent=new Map(),tiles=new Map()
 const free=q=>{gl.deleteBuffer(q.a);gl.deleteBuffer(q.b);gl.deleteVertexArray(q.obj)}
 async function fetchCell(p){
   queued++
   const ctrl=new AbortController(),r={ctrl,last:tick}
   tiles.set(p.id,r)
   try{
    const res=await fetch('elevation/'+p.id+'.dat',{signal:ctrl.signal})
    if(!res.ok)throw Error()
    const stream=res.body.pipeThrough(new DecompressionStream('gzip'))
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
    if(bytes.length!==cells&&bytes.length!==extended)throw Error()
    if(bytes.length===extended)r.paint=paint?.(p)
    r.bytes=bytes
   }catch{r.failed=true}
   finally{queued--;invalidate()}
 }
 function start(cam,moving){
   tick++;fragment=0
   live=cam.scan&&cam.d<=1650
   if(!live){coverage=cam.scan?'Zoom closer':'';return}
   coverage=''
   if(!sheet&&!loading){
     loading=true
     fetch('elevation/index.json').then(r=>r.json()).then(data=>{sheet=data;invalidate()}).catch(()=>{sheet={};invalidate()})
   }
 }
 function show(p,cam,moving){
   if(!live||!sheet?.[p.id])return
   const {x,z,d}=cam
   const radius=min(900,Math.max(198,d*(soft?1.18:1.56)))
   const gap=(X,Z,h)=>hypot(max(0,X-x,x-X-h),max(0,z-Z,Z-h-z))
   if(gap(p.x,p.z,900)>radius)return
   let tile=tiles.get(p.id)
   if(!tile){if(queued<3)fetchCell(p);return}
   tile.last=tick
   if(!tile.bytes)return
   const consider=[]
   for(let j=0;j<N;j+=cut)for(let i=0;i<N;i+=cut){
     const range=gap(p.x+i*1.5,p.z-j*1.5,150)
     if(range<radius)consider.push({i,j,range})
   }
   consider.sort((a,b)=>a.range-b.range)
   for(const {i,j,range} of consider){
     const q=(range+.58*d)*(soft?1.4:1)
     let step=q<=215?1:q<420?2:q<=750?4:5
     const id=p.id*36+(j/100)*6+i/100
     let part=recent.get(id)
     // Keep a patch at its last resolution across small camera oscillations.
     if(part&&part.step!==step){
       const boundary=part.step<step?part.step:step
       const threshold=boundary===1?215:boundary===2?420:750
       if(Math.abs(q-threshold)<threshold*.055)step=part.step
     }
     if(!part||step!==part.step){
       if(fragment<(moving?1:3)){
         const {idx,v}=scanPatch(tile.bytes,i,j,step,p.x,p.z,ground,tile.paint)
         if(part?.count)free(part)
         part={step,count:idx.length,...(idx.length?vao(v,idx):{})}
         recent.set(id,part);fragment++
       }else invalidate()
     }
     if(!part)continue
     part.age=tick
     if(!part.count)continue
     gl.bindVertexArray(part.obj)
     gl.drawElements(gl.TRIANGLES,part.count,part.short?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0)
     coverage='3DEP'
   }
 }
 function trim(all=true){
   for(const [key,g] of recent)if(all||tick-g.age>2){
     if(g.count)free(g)
     recent.delete(key)
   }
   for(const [key,tile] of tiles)if(all||tick-tile.last>2){tile.ctrl.abort();tiles.delete(key)}
 }
 function end(){trim(!live);if(live&&!coverage)coverage=loading&&!sheet||queued?'Loading survey':'Aerial only'}
 return {start,show,end,trim,status:()=>coverage}
}
