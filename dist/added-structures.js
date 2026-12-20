// Supplement to the Microsoft rings. See reference/added-structures.md and reference/structures-2025.md.
// Roof outlines, elevations, main ridges and hipped ends are fitted to
// 2022 returns and 2025 imagery. Wall finish and joinery are estimates.
export const addedRoof=id=>id>=7783&&id<=8004
// Roof edges facing a visible drive or paved apron. The doors themselves
// are interpretive. Do not paint a driveway or assign a business name.
const apron={"7785":2,"7786":1,"7787":1,"7788":1,"7790":2,"7791":3,"7792":1,"7794":3,"7797":0,"7799":1,"7800":0,"7801":0,"7802":1,"7803":1,"7804":2,"7805":0,"7807":1,"7808":1,"7809":1,"7812":3,"7813":2,"7815":3,"7816":1,"7818":0,"7822":1,"7824":0,"7825":2,"7826":1,"7827":2,"7829":0,"7830":2,"7834":0,"7835":2,"7838":2,"7839":0,"7841":3,"7842":3,"7843":3,"7844":2,"7845":3,"7848":0,"7849":1,"7851":1,"7852":3,"7853":1,"7855":1,"7856":2,"7858":3,"7859":2,"7860":3,"7861":0,"7862":2,"7863":2,"7864":2,"7865":1,"7866":3,"7867":3,"7868":3,"7869":2,"7871":2,"7872":3,"7873":3,"7874":3,"7879":2,"7881":3}
// Individual interpretations from exposed roof masses and paved approaches.
// Source records and dimensions are stored separately in structures-2025.json.
Object.assign(apron,{"7884":3,"7885":1,"7886":2,"7887":2,"7889":0,"7891":1,"7892":2,"7893":3,"7896":2,"7897":2,"7898":1,"7899":1,"7900":2,"7901":1,"7902":2,"7903":1,"7904":1,"7906":0,"7907":1,"7909":3,"7910":1,"7911":1,"7912":0,"7913":0,"7915":0,"7920":0,"7921":2,"7923":0,"7924":1,"7925":1,"7926":0,"7927":1,"7928":0,"7929":0,"7931":1,"7932":1,"7933":3,"7934":3,"7935":0,"7936":3,"7939":1,"7941":3,"7942":2,"7943":2,"7944":2,"7945":0,"7946":0,"7947":1,"7948":1,"7949":3,"7955":0,"7956":1,"7957":0,"7958":3,"7959":1,"7960":0,"7963":3,"7964":1,"7965":1,"7966":1,"7968":2,"7969":3,"7977":2,"7978":1,"7982":2,"7983":3,"7984":3,"7987":0,"7988":3,"7991":0,"7993":3,"7996":3,"7997":1,"8000":3,"8001":3,"8002":2})
const dwelling=new Set([7914, 7916, 7919, 7930, 7937, 7938, 7940, 7950, 7962, 7967, 7970, 7971, 7972, 7973, 7974, 7975, 7976, 7979, 7980, 7981, 7985, 7990, 7994, 7998, 8004])
const civic=new Set([7894, 7989])
const factory=new Set([7947, 7956, 7969, 7978, 8000, 8001])
export function drawAdded(buffer,h,lod){
 const {id,base,top,p,fit,axis,ridge,rise,roofColor}=h
 const wallTile=dwelling.has(id)?35:civic.has(id)?34:h.area>300?48:50
 const roof=roofColor||0x969389
 const channel=n=>Math.min(230,155+Math.round((roof>>n&255)*.36))
 const cladding=channel(16)*65536+channel(8)*256+channel(0)
 const mix=(a,b,t,y=top)=>[a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t]
 const at=(i,y=top)=>[p[i%4][0],y,p[i%4][1]]
 if(!lod){
  const roofPanel=(a,b,c,d)=>buffer.roof(h,a,b,c,d,roof,49,.88,1)
  if(id===7783){
   // S Ave A. The middle 12.95 metres sit 3.65 metres above both
   // side decks. Two separate vertical returns connect the three spans.
   const a=at(0),b=at(1),c=at(2),d=at(3)
   const l=.367,r=.615
   for(const [u,v,y] of [[0,l,top],[l,r,top+3.65],[r,1,top]])
    roofPanel(mix(a,b,u,y),mix(a,b,v,y),mix(d,c,v,y),mix(d,c,u,y))
   for(const [u,v,t] of [[a,b,l],[d,c,r]]){
    const A=mix(u,v,t),B=mix(u===a?d:a,u===a?c:b,t)
    buffer.panel(A,B,[B[0],top+3.65,B[2]],[A[0],top+3.65,A[2]],cladding,48,.58,.91)
   }
   for(const [a,b,u,v] of [[at(0),at(1),l,r],[at(2),at(3),1-r,1-l]])
    buffer.panel(mix(a,b,u),mix(a,b,v),mix(a,b,v,top+3.65),mix(a,b,u,top+3.65),cladding,48,.68,.92)
  }else if(fit===2){
   roofPanel(at(0),at(1),at(2),at(3))
  }else{
   const k=Math.max(0,axis-1),a=at(k),b=at(k+1),c=at(k+2),d=at(k+3)
   const length=(r,s)=>Math.hypot(r[0]-s[0],r[2]-s[2])
   const cap=fit===4?Math.min(.41,.45*length(a,d)/length(a,b)):0
   const L=mix(a,d,ridge,top+rise),R=mix(b,c,ridge,top+rise)
   const u=mix(L,R,cap,top+rise),v=mix(R,L,cap,top+rise)
   roofPanel(a,b,v,u);roofPanel(c,d,u,v)
   if(cap){roofPanel(d,a,u,null);roofPanel(b,c,v,null)}
   else{
    buffer.panel(d,a,u,null,cladding,wallTile,.7,.85)
    buffer.panel(b,c,v,null,cladding,wallTile,.7,.85)
   }
  }
 }
 for(let k=0;k<4;k++){
  const a=at(k),b=at(k+1),dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)
  const pt=(u,y,r)=>[a[0]+(u*dx+dz*r)/len,y,a[2]+(u*dz-dx*r)/len]
  const band=(l,r,y,z,w,tint,tile=3)=>buffer.panel(pt(l,y,w),pt(r,y,w),pt(r,z,w),pt(l,z,w),tint,tile,.72,.94)
  if(!lod){
   const n=Math.max(1,Math.ceil(len/8))
   for(let j=0;j<n;j++)band(len*j/n,len*(j+1)/n,h.floor,top,0,cladding,wallTile)
  }else if(lod===1){
   band(0,len,top-.125,top,.042,0x656160)
   band(0,len,base-.29,base+.13,.027,0x989697)
   band(0,.095,base+.13,top-.125,.031,cladding)
   band(len-.095,len,base+.13,top-.125,.031,cladding)
  }else{
   if(id===7783)for(let s=1;s<=2;s++)band(0,len,base+s*3-.14,base+s*3+.08,.027,0x7a7773)
   if(apron[id]===k){
    const w=Math.min(len*.59,Math.max(2.55,Math.min(5.2,len*.45)))
    const x=(len-w)*.5,y=base+Math.min(top-base-.29,Math.max(2.1,(top-base)*.74))
    band(x-.095,x+w+.095,base-.04,y+.105,.036,0x55544d)
    band(x,x+w,base+.035,y,.044,cladding,43)
    band(x-.11,x+w+.11,y+.105,y+.165,.07,cladding)
   }
   if(dwelling.has(id)||civic.has(id)){
    const office=civic.has(id),street=h.front===k
    // Aperture location is an estimate. The facade stays inside the eaves.
    const count=Math.max(1,Math.floor(len/(office?3.2:4.3)))
    const pitch=len/count,stories=top-base>=5.9?2:1
    for(let j=0;j<count;j++)for(let q=0;q<stories;q++){
     const u=(j+.5)*pitch,door=street&&!q&&j===Math.floor(count*.5)
     if(!door&&!street&&count===1)continue
     const w=door?(office?1.67:1.06):office?Math.min(pitch-.6,2.1):1.28
     const y=base+q*2.84+(door?.01:.75)
     const cap=Math.min(top-.2,base+q*2.84+(office?2.57:2.16))
     band(u-w/2-.085,u+w/2+.085,y-.07,cap+.075,.048,0x6a665e)
     band(u-w/2,u+w/2,y,cap,.061,0xf3eee2,door?(office?44:42):office?39:37)
     band(u-w/2-.1,u+w/2+.1,cap+.07,cap+.16,.084,0xe4ded3)
    }
    continue
   }
   if(factory.has(id)&&apron[id]!==k&&len>10){
    const n=Math.max(2,Math.floor(len/6))
    for(let j=0;j<n;j++){
     const u=(j+.5)*len/n
     band(u-.86,u+.86,top-1.32,top-.44,.037,0xd6e3e6,39)
    }
   }
   const seam=h.area>300?5.8:3.75
   const n=Math.ceil(len/seam)
   for(let j=1;j<n;j++)band(len*j/n-.021,len*j/n+.021,base+.13,top-.125,.019,0x9a9690)
  }
 }
}
