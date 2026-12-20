// Added to the existing building batches. No per-frame scans, extra draw
// calls, or runtime survey requests. See reference/roof-equipment.md.
import {deckFeatures} from './roof-units.js'
export function roofEquipment(buffer,house,lod,low){
  const row=deckFeatures[house.id]
  if(!row||!lod||(lod===2&&low))return
  const [angle,boxes,rims]=row
  const {top,p}=house
  const panel=(...args)=>buffer.panel(...args)
  const at=(x,z,a,b)=>(u,v,y)=>[x+u*a-v*b,top+y,z+u*b+v*a]
  // A clockwise camera-facing edge corresponds to the outward side of a
  // counterclockwise plan. Bottom faces sit on the slab and are omitted.
  function casing(point,u,v,w,d,y,h,wall,cap,tile=3){
    const ring=[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]]
    const base=ring.map(([s,t])=>point(s,t,y)),lid=ring.map(([s,t])=>point(s,t,h))
    for(let j=0;j<4;j++){
      const next=(j+1)%4
      panel(base[j],base[next],lid[next],lid[j],wall,tile,.69,.95)
    }
    panel(...lid,cap)
  }
  // Follow the original ring tangent, keeping the coping inside the edge.
  for(const [j,start,end,h] of rims){
    const [x,z]=p[j],[X,Z]=p[(j+1)%p.length]
    const len=Math.hypot(X-x,Z-z),point=at(x,z,(X-x)/len,(Z-z)/len)
    const center=(start+end)*.5,width=end-start
    if(lod===1)casing(point,center,.19,width,.29,0,h,0xa19c90,0xd2cec3)
    else casing(point,center,.19,width+.034,.345,h-.065,h+.027,0x777674,0xe6e4d9)
  }
  const a=Math.cos(angle*.001),b=Math.sin(angle*.001)
  for(const [x,z,w,d,h,light,support] of boxes){
    const point=at(x,z,a,b)
    const tone=Math.min(225,Math.round(light*.7+43))*0x010101
    if(lod===1){
      casing(point,0,0,w,d,0,h,support?0xc1bfb4:0x7d8181,tone,support?48:3)
      continue
    }
    if(!support){
      // Repeated low-contrast marks on white decks are ambiguous. Add a
      // shallow sill, leaving out mechanical detail and tall silhouettes.
      const X=w*.44,Z=d*.44
      panel(point(-X,-Z,h+.014),point(X,-Z,h+.014),point(X,Z,h+.014),point(-X,Z,h+.014),0xa1aaa9)
      continue
    }
    casing(point,0,0,w+.082,d+.082,h-.077,h+.043,0x6d7371,0xe2dfd2)
    // Estimated grille finish on the two long faces of the enclosure.
    const across=w<d
    const side=across?w:d,length=across?d:w
    const uv=(u,v,y)=>across?point(-v,u,y):point(u,v,y)
    const edge=side*.5+.018,left=length*-.37,right=length*.37
    for(const s of [-1,1]){
      const face=(v,Y,H,col)=>panel(uv(-left*s,v*s,Y),uv(-right*s,v*s,Y),uv(-right*s,v*s,H),uv(-left*s,v*s,H),col)
      face(edge,.13,h-.143,0x465254)
      for(const t of [.32,.51,.7])face(edge+.011,h*t,h*t+.027,0x8a928f)
    }
  }
}
