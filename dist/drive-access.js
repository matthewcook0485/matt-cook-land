// Dimensions in the generated table are decimetres. The building renderer,
// walkway painter and garden system all ask getAccess for the same threshold.
import {placements,footways,strips,openLawns} from './drive-fits.js'
import {bins,key,add,half} from './pavement.js'
import {surveyed} from './frontages.js'
import {removed} from './reconcile.js'

// Aerial vetoes apply only to the old, straight inferred walkway. A new
// observed entrance or a changed door position always takes precedence.
export function openLawn(id,entry){
  return openLawns[id]!=null&&Math.abs(openLawns[id]*.1-entry)<.08&&!surveyed(id)
}
export function driveAccess(id,L,seed){
  const fit=placements[id],walk=footways[id]
  if(!fit&&!walk)return null
  // Preserve an existing unmeasured garage when we only detected a walk.
  if(!fit&&L>13.7&&seed%5<3)return null
  const driveway=fit?.[1]?fit[0]/10:null,width=fit?.[1]/10||0
  const left=driveway!==null&&driveway<L/2?driveway+width/2+.6:0
  const right=driveway!==null&&driveway>=L/2?driveway-width/2-.6:L
  if(right-left<4.5||driveway!==null&&(driveway-width/2<.3||driveway+width/2>L-.3))return null
  const shift=right-left>=7.7?[.31,.5,.5,.66,.5,.38,.69][seed%7]:.5
  const q=walk?.[0]/10
  const matched=q>=left+1.31&&q<=right-1.31
  const entry=matched?q:left+(right-left)*shift
  return {entry,driveway,garage:false,width,walkWidth:matched?walk[1]/10:null,
          apron:driveway!==null?fit:null}
}

// The street-facing garages are painted by the existing doorstep projection.
// Independent side strips retain their actual world-space positions, even
// where two houses face different roads. Reject a duplicate of an existing
// garage entrance. Trim a strip to avoid cutting through a separate roof.
export function addSideDrives(paintCells,empty,roads,graph){
  // A side road can look like a driveway in a strip beside a corner lot.
  // Include alleys when checking clearance against the final street widths.
  const alleys=new Map()
  for(const e of Object.values(graph.edges)){
    if(e.playable&&e.name&&(e.class==='local'||e.class==='secondary'))continue
    for(let i=1;i<e.xz.length;i++){
      const [x,z]=e.xz[i-1],[u,v]=e.xz[i],d=Math.hypot(u-x,v-z)
      if(d<.04)continue
      const seg={x,z,dx:(u-x)/d,dz:(v-z)/d,d,w:half(e)}
      bins(x,z,u,v,12,k=>add(alleys,k,seg))
    }
  }
  function inRoad(list,x,z,dx,dz,width){
    if(!list)return false
    for(const s of list){
      const X=x-s.x,Z=z-s.z
      const t=Math.max(0,Math.min(s.d,X*s.dx+Z*s.dz))
      const r=s.w+Math.abs(dx*s.dx+dz*s.dz)*width*.5+.08
      if((X-s.dx*t)**2+(Z-s.dz*t)**2<r*r)return true
    }
    return false
  }
  for(const k in strips){
    const id=+k
    if(removed.has(id))continue
    const r=surveyed(id)
    if(r&&(r.carport||r.front.includes('g')))continue
    const [X,Z,U,V,W,tone]=strips[k]
    const u=U/10,v=V/10,L=Math.hypot(U-X,V-Z)/10
    const dx=(U-X)/(10*L),dz=(V-Z)/(10*L)
    let w=W/10,D=0
    // Walk the clear corridor from the curb toward the back of the lot.
    // Keep a minimum usable width if foliage or a wall clips an edge.
    for(;w>=2.39;w-=.35){
      D=0
      for(let i=.35;i<L+.5;i+=.7){
        const q=Math.min(i,L),x=u-q*dx,z=v-q*dz
        const cell=key(x,z)
        if(inRoad(roads.get(cell),x,z,dx,dz,w)||inRoad(alleys.get(cell),x,z,dx,dz,w))break
        if(!empty(x,z,-1,w*.5+.10))break
        let other=false
        for(const b of paintCells.get(cell)||[]){
          if(!b.drive)continue
          const X=x-b.x,Z=z-b.z,t=X*b.dx+Z*b.dz
          if(t>=0&&t<=b.D&&Math.abs(X*b.dz-Z*b.dx)<(w+b.w)*.5){other=true;break}
        }
        if(other)break
        D=q
      }
      if(D>=Math.max(5,L*.72))break
    }
    if(w<2.39)continue
    const x=u-dx*D,z=v-dz*D
    const a={id,x,z,dx,dz,D,w,drive:true,asphalt:tone<3,tone,side:true}
    bins(x,z,u,v,w,k=>add(paintCells,k,a))
  }
}
export function apronSampler(paintCells){
  return function apronSurface(x,z){
    const local=paintCells.get(key(x,z))
    if(!local)return null
    for(let i=0;i<local.length;i++){
      const a=local[i],X=x-a.x,Z=z-a.z,t=X*a.dx+Z*a.dz
      if(t<0||t>a.D-(a.drive?.05:(a.back??2.12)))continue
      const flare=a.drive?.7*Math.max(0,1-(a.D-t)/1.85):0
      if(Math.abs(X*a.dz-Z*a.dx)<=a.w*.5+flare)return a.asphalt?'asphalt':'concrete'
    }
    return null
  }
}
