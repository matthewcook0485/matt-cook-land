// The former Chicago, Burlington & Quincy grounds, between Elm and Chestnut.
// Metre grid from roof 1002 and the east edge of the red-brick station drive.
// All surfaces are painted here. No requests, texture downloads, or per-frame rebuilds.
import {Batch,leafMat} from './ecology.js'
import {squareLight} from './fast-material.js'

const W=489.4,E=499.4,N=22.8,S=-13.55,C=494.4,A=3.9,D=9.55
const TX=494.18,TZ=47.65
const solids=[
 [W,E,S,N],[W-1.45,W,A,D],[E,E+1.45,A,D],
 [TX-1.23,TX+1.23,TZ-3.47,TZ+3.47],[TX-.38,TX+.38,TZ+3.47,TZ+4],
 [TX-.38,TX+.38,TZ-4,TZ-3.47],
 [496.11,497.32,22.8,23.85], [493.98,495.29,-17.73,-16.75], [488.7,494.9,24.9,24.98],[488.7,493.48,23.21,23.29],
 [495.32,500.1,23.21,23.29],[493,495.8,-29,-28.85]
]
// The former Canton Works parcel at 300 E Elm. Body 3469 and its projecting
// entrance are measured separately from the overhead tile. The outermost
// 2.7 metres of the footprint are open beneath the portico.
const CX=455.25, CZ=-119.48, MX=455.68, MZ=-109.48
const worksSolids=[
 [425,487,-196.86,-134.97],[439.11,471.4,-134.99,CZ],
 [MX-2.72,MX+2.72,MZ-.33,MZ+.33],
 ...[-7.98,-2.66,2.66,7.98].map(q=>[CX+q-.63,CX+q+.63,-116.43,-115.17]),
 ...[-13.4,13.4].map(q=>[CX+q-.13,CX+q+.13,-112.73,-112.47]),
 ...[-22.2,22.2].map(q=>[CX+q-.18,CX+q+.18,-109.38,-109.02])
]
const canopy=[
 [407,-93,7.3],[413.8,-106,7.2],[407,-117.6,7.8],[413.8,-129,7.6],[407,-142,8.1],[413,-154,8.9],[407,-166,7.1],[413,-174,6.3],[407,-193,8.2],[412,-201,7.1],[407,-206,6.3],
 [428,-87,6.8],[425.5,-104,7.7],[432.1,-113,6.7],[434.6,-127,5.7],
 [485,-90,7.3],[489,-104,7.2],[480.8,-113,6.3],[479.2,-127,6],
 [501,-88,4.6],[503.5,-100.5,6.3],[502,-117.2,7.1],[503,-134,6.4],[502,-157,9.3],[502.2,-173,6.8],[501.5,-207,6.8],
 [405,-241,6.7],[404.8,-273,5.8],[430,-262,5.2],[467,-262,5.2],[484,-262,5.7],[499,-276,5.8]
]
for(const [x,z] of canopy)worksSolids.push([x-.1,x+.1,z-.1,z+.1])

function cookAtlas(g,rect,light,rnd){
 // Cut limestone with fine joints, a contrasting clinker frieze, and
 // a curbside view of sky and bare branches on the tall glass.
 rect(0,0,512,384,'#c4bcaf')
 for(let i=0;i<2300;i++){
  const x=rnd()*508,y=rnd()*382
  rect(x,y,.5+rnd()*4,.55+rnd()*2,i%2?'#79594331':'#e0dece9e')
 }
 for(let i=0;i<30;i++)rect(rnd()*500,1,2+rnd()*15,rnd()*123,'#75654b0d')
 light(0,0,512,384,'#634f3c20','#fff9e515')
 rect(512,0,512,384,'#bf9280')
 for(let j=0;j<32;j++)for(let i=0;i<15;i++){
   const x=512+i*36-(j%2)*18,y=j*12
   const p=['#9d5648','#9d5545','#965042','#9b5747','#a55849','#8d4b3e'][Math.floor(rnd()*6)]
   rect(x,y,34.6,10.8,p);rect(x,y,34,1.14,'#ffe1ac4d')
 }
 light(0,384,512,496,'#142939','#84a1ac')
 light(0,421,512,255,'#244767','#94b3c4')
 light(0,673,512,207,'#728883','#1d3034')
 for(let j=0;j<75;j++)rect(rnd()*512-70,475+rnd()*133,31+rnd()*122,1+rnd()*12,'#edf6ff08')
 const limb=(x,y,h,a,k)=>{
   if(k<1)return
   const b=x+h*Math.sin(a),d=y-h*Math.cos(a)
   g.beginPath();g.moveTo(x,y);g.lineTo(b,d);g.lineWidth=.26+k*k*.108
   g.strokeStyle='#1c2833b7';g.stroke()
   limb(b,d,h*.71,a+.17+rnd()*.59,k-1);limb(b,d,h*.74,a-.16-rnd()*.51,k-1)
 }
 limb(47,872,89,.15,7);limb(382,731,65,.26,7)
 for(let i=0;i<18;i++)rect(i*34,695+rnd()*31,33,22+rnd()*30,'#192f3653')
 light(0,768,512,112,'#2c3438a6','#0e1a21cf')
 // Painted parking surfaces share the atlas with the signed limestone.
 rect(512,384,512,296,'#b7ae9f')
 for(let i=0;i<1400;i++)rect(512+rnd()*507,384+rnd()*288,1+rnd()*4,1+rnd()*4,i%2?'#96887753':'#dfdac247')
 for(const x of [513,768,1021])rect(x,384,2,296,'#7e786d')
 for(const y of [384,532,677])rect(512,y,512,2,'#8f8378')
 rect(512,680,512,330,'#ece7d8')
 for(let i=0;i<13;i+=2)rect(512,680+i*12,256,12,'#ad3840')
 rect(512,680,108,84,'#213e68')
 for(let j=0;j<9;j++)for(let i=0;i<6-j%2;i++)rect(519+i*17+j%2*8,685+j*9,3,3,'#eee8d8')
 // The smaller white flag carries an indistinct seal in the reference.
 g.fillStyle='#aaa68b';g.beginPath();g.arc(882,756,27,0,2*Math.PI);g.fill()
 g.fillStyle='#b3bdbe';g.beginPath();g.arc(882,756,21,0,2*Math.PI);g.fill()
 light(9,896,503,32,'#fff8ea','#eee3c7')
 light(9,928,503,80,'#313942','#919599')
 rect(910,944,114,80,'#ffffff')
}

export function eastBlocked(x,z,r=.35){
 const works=z< -58
 if(works?(x<401-r||x>505+r||z< -278-r||z> -84+r):(x<487-r||x>501+r||z< -29-r||z>52+r))return false
 for(const [a,b,c,d] of works?worksSolids:solids){
  const dx=Math.max(0,a-x,x-b),dz=Math.max(0,c-z,z-d)
  if(dx*dx+dz*dz<=r*r)return true
 }
 return false
}
export const eastPlaces=[{id:'D19',name:'Whitcomb No. 1998',x:500.9,z:53.8,angle:-2.31,action:'Chime',response:'Whitcomb · Depot siding'}]

function paint(scene,cook){
 const B=BABYLON,t=new B.DynamicTexture(cook?'Cook · facade finishes':'Canton · CB&Q materials',1024,scene,true)
 const g=t.getContext()
 let seed=1914
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function light(x,y,w,h,a,b){const s=g.createLinearGradient(x,y,x,y+h);s.addColorStop(0,a);s.addColorStop(1,b);rect(x,y,w,h,s)}
 rect(0,0,1024,1024,'white')
 if(cook){cookAtlas(g,rect,light,rnd);t.update(true);t.anisotropicFilteringLevel=4;return t}
 // Five projecting courses and the recessed sixth, stretcher bond and dark headers.
 for(const road of [false,true]){
  const by=road?512:0,n=road?32:54,H=512/n,L=road?32:25.6
  const palette=road?['#9b5544','#995b4b','#b07159','#834336','#ab604d','#83453d']:['#864b3e','#734138','#7c4438','#603833','#714337','#8a5344','#724039']
  rect(0,by,512,512,road?'#623e32':'#9d7863')
  for(let j=0;j<n;j++){
   const y=by+j*H
   for(let i=-1;i*L<512;i++){
    const x=(i+(j%2)*.5)*L
    rect(x,y,L-.95,H-.9,palette[Math.floor(rnd()*palette.length)])
    rect(x,y,L-1,1,'#ffdfad44')
    rect(x,y+H-2,L-1,1,'#1d102a59')
    rect(x+1,y+1,1,H-3,'#ffdfad3a')
   }
   if(!road&&j%6===0){
    rect(0,y,512,H,'#2e191693')
    rect(0,y,512,2.2,'#2b181795');rect(0,y+H-1,512,1.1,'#e4ab81a6')
   }
  }
 }
 // The restored roof is a warm red with fine, dark overlapping rows.
 rect(512,0,512,384,'#6b342d')
 for(let j=0;j<24;j++)for(let i=0;i<16;i++){
  const x=512+i*32,y=j*16
  rect(x,y,31,14,['#ab4c36','#9f4232','#a84732','#9b4135','#ac5138'][Math.floor(rnd()*5)])
  rect(x+1,y,4,14,'#ffb07730');rect(x+25,y,6,14,'#3f211b39');rect(x,y+13,31,1,'#ffd3a85a')
 }
 // Vertical blinds and the reflections of the parkway trees, in two readings.
 for(let j=0;j<2;j++){
  const x=512+j*128
  light(x,384,128,288,'#243738',j?'#dad1af':'#869492')
  for(let i=0;i<128;i+=5)rect(x+i,395,2,277,'#eee0bb35')
  for(let i=0;i<120;i++){
   const u=rnd()*119,h=rnd()*45+Math.abs(u-54)*1.18
   rect(x+u,580-h,9,h,'#22362509')
  }
  light(x,572,128,100,'#e4ceb432','#3b2e25a8')
  rect(x,385,128,12,'#14171761')
 }
 // Switcher. Worn rolled steel, vents and rivets.
 light(768,384,256,288,'#26333b','#141d22')
 for(let i=0;i<210;i++)rect(770+rnd()*247,390+rnd()*204,1+rnd()*4,rnd()*70,i%2?'#b35c3523':'#e4dbc717')
 for(let i=0;i<9;i++){
  rect(793,415+i*15,200,6,'#0c1418');rect(793,414+i*15,200,2,'#748088')
 }
 for(let i=0;i<10;i++)for(const x of [779,1010]){
  rect(x,397+i*28,4,5,'#161d22');rect(x,397+i*28,4,2,'#8b9189')
 }
 rect(512,672,512,112,'#234143')
 rect(517,677,502,102,'#bf9c65')
 rect(519,679,498,98,'#254545')
 g.textAlign='center';g.textBaseline='middle'
 g.fillStyle='#edcf8c';g.font='bold 84px Georgia,serif'
 for(let i=0;i<6;i++)g.fillText('CANTON'[i],574+i*78,730,69)
 light(512,784,362,173,'#31424b','#18252b')
 g.fillStyle='#e1dfcf';g.font='bold 131px Arial,sans-serif';g.fillText('1998',693,878,324)
 rect(880,788,126,140,'#18212a')
 for(let j=0;j<15;j++)for(let i=0;i<14;i++){
  rect(883+i*9,791+j*9,7,7,'#53606a')
  rect(884+i*9,792+j*9,7,7,'#090f15')
 }
 // The City added a bronze Register plaque in 2025. The legend here
 // is original copy based on NPS 93000842. No source-image pixels.
 light(515,962,394,60,'#cb9b54','#81572d')
 rect(519,965,386,54,'#493326')
 rect(522,968,380,48,'#372c21')
 g.fillStyle='#f9d18b';g.font='bold 21px Georgia,serif'
 g.fillText('CANTON  •  C.B. & Q.  •  1914',712,979,343)
 g.font='bold 15px Arial,sans-serif'
 g.fillText('NATIONAL REGISTER OF HISTORIC PLACES',712,1004,357)
 for(const x of [526,898])for(const y of [971,1012])rect(x-1,y-1,3,3,'#e5ba79')
 t.update(true); t.anisotropicFilteringLevel=4
 return t
}

export function makeEastCorridor(scene,terrain,low){
 const depot=build(scene,terrain,low,false),works=build(scene,terrain,low,true)
 const original=terrain.surface
 if(original)terrain.surface=(x,z,r)=>{
  const kind=original(x,z,r)
  if(kind!=='grass')return kind
  if(x>=478.5&&x<=487.68&&z>=-60.28&&z<68.55)return 'concrete'
  if(x>=487.68&&x<=505.86&&z>=-16.51&&z<=25.15)return 'concrete'
  if(x>488&&x<503.7&&z>25.15&&z<58.8)return 'asphalt'
  if(x>382.1&&x<398.25&&z<-76&&z>-456.58||x>398&&x<503&&z<-228&&z>-278||x>368.8&&x<499.4&&z<-440&&z>-456.58||x>250&&x<368.8&&Math.abs(z+465.59-Math.max(0,x-290)*.214)<7.57||x>414&&x<473&&z<-349.91&&z>-362.4)return 'asphalt'
  if(x>430&&x<482&&z>-116&&z<-86||x>449&&x<461&&z<-76&&z>-86)return 'concrete'
  return kind
 }
 return function update(x,z){depot(x,z);works(x,z)}
}
function build(scene,terrain,low,cook){
 const B=BABYLON,{ground}=terrain,y0=cook?ground(CX,CZ)+.29:ground(C,5)+.08
 const stage=[]
 const label=cook?'Cook · East Elm':'Canton depot'
 const tex=paint(scene,cook),fast=scene.metadata?.fast
 const material=fast?squareLight(scene,tex,label):new B.StandardMaterial(label,scene)
 if(!fast){material.diffuseTexture=tex;material.specularColor=new B.Color3(.045,.038,.03)}
 const white=0xffffff,limestone=0xbfae97,trim=0x264638,shadow=0x142624,bronze=0x503d32,eaves=0xb98e67
 const plain=[960,970,985,1000],glass=[515,389,636,666],glass2=[643,389,764,666]
 const board=[514,674,1021,782],number=[515,788,870,953],steel=[771,387,1021,669],screen=[883,792,1003,924]
 const tiers=Array.from({length:3},()=>({positions:[],colors:[],uvs:[],indices:[]}))
 let out=tiers[0]
 function poly(pts,c=white,texture=plain,bottom=1,top=bottom){
  const [s,t,u,v]=texture
  const uv=texture.length===4?[s,v,u,v,u,t,s,t]:texture
  const i=out.positions.length/3
  for(let k=0;k<pts.length;k++){
   out.positions.push(...pts[k])
   const tint=(k<2?bottom:top)/255
   out.colors.push((c>>16)*tint,(c>>8&255)*tint,(c&255)*tint,1)
   out.uvs.push(uv[k*2]/1024,1-uv[k*2+1]/1024)
  }
  out.indices.push(i,i+1,i+2)
  if(pts.length===4)out.indices.push(i,i+2,i+3)
 }
 function frame(x,z,dx,dz){
  const p=(a,y,w=0)=>[x+dx*a+dz*w,y0+y,z+dz*a-dx*w]
  const face=(a,b,y,h,w,c,t,lo,hi)=>poly([p(a,y,w),p(b,y,w),p(b,h,w),p(a,h,w)],c,t,lo,hi)
  function slab(a,b,y,h,w,c,t=plain,back=0,closed=false){
   face(a,b,y,h,w,c,t)
   if(closed)face(b,a,y,h,back,c,t)
   poly([p(a,h,w),p(b,h,w),p(b,h,back),p(a,h,back)],c)
   poly([p(a,y,back),p(b,y,back),p(b,y,w),p(a,y,w)],c,plain,.67)
   poly([p(a,y,back),p(a,y,w),p(a,h,w),p(a,h,back)],c)
   poly([p(b,y,w),p(b,y,back),p(b,h,back),p(b,h,w)],c)
  }
  function beam(a,y,w,b,h,q,r,c){
   const l=Math.hypot(b-a,h-y,q-w)
   if(l<.001)return
   const A=(b-a)/l,Y=(h-y)/l,V=(q-w)/l,m=Math.hypot(A,Y)
   const X=m?Y/m:1,Z=m?-A/m:0
   const points=(a,y,w)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>p(a+r*(X*i-Z*V*j),y+r*(Z*i+X*V*j),w+r*(A*Z-Y*X)*j))
   const f=points(a,y,w),s=points(b,h,q)
   for(let i=0;i<4;i++){const j=(i+1)%4;poly([f[i],f[j],s[j],s[i]],c)}
  }
  return {p,face,slab,beam,offset:w=>frame(x+dz*w,z-dx*w,dx,dz)}
 }
 const flat=frame(0,0,1,0)
 const box=(x,b,z,d,y,h,c)=>flat.slab(x,b,y,h,-z,c,plain,-d,true)
 if(cook){
  const milk=0xf0ebdf,gray=0xb7b7b4,char=0x273034,brick=[519,6,1017,377],clad=[9,6,490,378]
  const silver=[10,898,505,1004],tiles=[517,390,1019,676]
  const front=frame(CX,CZ,-1,0)
  const edge=frame(CX,-134.97,-1,0)
  // Meter heights use one level plinth. The relief drops behind the building.
  const roofLine=6.58
  function plainWall(f,a,b,h,cap=true){
   const n=Math.ceil((b-a)/5.8)
   for(let i=0;i<n;i++){
    const l=a+(b-a)*i/n,r=a+(b-a)*(i+1)/n
    f.face(l,r,-1.6,h,.001,0xf6f5ed,plain,cap?.73:.927,cap?1.015:.755)
    f.face(l,l+.026,-1.6,h,.004,gray)
   }
   f.face(a,b,-1.63,.125,.01,0xbab3a9)
   for(const y of [1.45,3,4.55])f.face(a,b,y,y+.022,.014,0xbabab4)
   if(cap){
    f.slab(a-.04,b+.04,h-1.11,h-.926,.126,0xdcd8cd)
    f.slab(a-.07,b+.07,h-.16,h+.12,.114,0xefe6d8)
    f.face(a,b,h-1.16,h-1.11,.022,0xada69a)
   }
  }
  function frieze(f,a,b,y,h,w){
   const strips=Math.ceil((b-a)/4.23),bands=Math.ceil((h-y)/2.74)
   for(let j=0;j<bands;j++)for(let i=0;i<strips;i++){
    const l=a+(b-a)*i/strips,r=a+(b-a)*(i+1)/strips
    f.face(l,r,y+(h-y)*j/bands,y+(h-y)*(j+1)/bands,w,white,[519,376-(h-y)*133/bands,519+(r-l)*116,376],.92,1)
   }
  }
  // The production hall and narrower front office have independent heights.
  box(425,487,-196.86,-134.99,roofLine-.27,roofLine,0xdddcce)
  box(439.11,471.4,-135,-117.8,8.115,8.23,0xded9cc)
  box(447.5,463.7,-168.25,-152.2,6.57,6.86,0x999d9d)
  box(452.56,461.37,-166,-156,6.86,7.01,0x9da5ac)
  for(let i=0;i<5;i++)box(448+i*3.7,448.093+i*3.7,-168.25,-152.2,6.841,7.028,0xc9caca)
  const rearWorks=frame(456,-196.86,1,0)
  plainWall(rearWorks,-31,31,roofLine)
  for(const k of [-1,1]){
   const f=frame(456+31*k,-165.915,0,k)
   plainWall(f,-30.945,30.945,roofLine)
   for(const p of [-30.945,27.12])frieze(f,p,p+3.825,-1.6,4.55,.051)
   const g=frame(CX+16.145*k,-126.395,0,k)
   plainWall(g,-8.595,8.595,8.24)
   frieze(g,-8.595,8.595,5.29,6.55,.079)
   frieze(g,k===1?5.73:-8.595,k===1?8.595:-5.73,-1,5.31,.08)
  }
  // On the street face two black-framed square windows punctuate each wing.
  for(const [a,b] of [[-31.75,-16.13],[16.13,30.25]]){
   plainWall(edge,a,b,roofLine)
   const s=a<0?a:b-3.9
   frieze(edge,s,s+3.9,-1.45,4.55,.044)
  }
  plainWall(front,-16.13,16.13,5.45,false)
  for(const [a,b] of [[-16.126,-12.1],[12.1,16.126]])frieze(front,a,b,-.4,5.31,.036)
  front.slab(-16.19,16.19,5.262,6.691,1.699,0x875045)
  frieze(front,-16.19,16.19,5.312,6.684,1.713)
  front.slab(-16.19,16.19,5.178,5.276,1.724,0xccc6b8)
  front.slab(-16.22,16.22,6.682,8.226,1.614,milk,plain,0,true)
  for(const [y,h,w,c] of [[6.69,6.796,1.778,0xcdc9be],[6.79,7.203,1.657,milk],[7.196,7.31,1.823,0xc2bdb5],[8.17,8.331,1.79,milk]]){
   front.slab(-16.25,16.25,y,h,w,c)
  }
  // Projecting red entablature and a shallow stepped pediment with a central roundel.
  front.slab(-8.89,8.89,6.536,8.328,4.392,0x834e44,plain,1.734,true)
  frieze(front,-8.89,8.89,6.628,8.32,4.397)
  front.slab(-8.926,8.926,6.496,6.619,4.425,0xc9c6b9,plain,1.73)
  front.slab(-8.955,8.955,8.31,8.465,4.489,0xe4dbcd,plain,1.62)
  const P=front.p
  poly([P(-9,8.456,4.43),P(9,8.456,4.43),P(0,10.118,4.43)],milk)
  poly([P(9,8.456,1.6),P(-9,8.456,1.6),P(0,10.118,1.6)],milk)
  for(const k of [-1,1]){
   const a=k<0?-9.14:0,b=k>0?9.14:0,H=u=>10.13-Math.abs(u)*.186
   poly([P(a,H(a),4.58),P(b,H(b),4.58),P(b,H(b),1.35),P(a,H(a),1.35)],0xdbd4c5)
   for(const [h,w,r,c] of [[0,4.553,.105,0xf0e8da],[-.176,4.507,.052,0xb9b2a5],[-.275,4.481,.053,0xe3ded0]]){
    front.beam(a,H(a)+h,w,b,H(b)+h,w,r,c)
   }
  }
  // Radial sections use the same 10 facets on each ring to avoid unwelded seams.
  function column(u,w,profile,n=10){
   for(let i=0;i<n;i++){
    const pt=(j,[h,r])=>P(u+r*Math.sin(j*2*Math.PI/n),h,w+r*Math.cos(j*2*Math.PI/n))
    for(let j=1;j<profile.length;j++){
     const a=profile[j-1],b=profile[j]
     poly([pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b)],b[2]||milk)
    }
   }
  }
  for(const u of [-7.98,-2.66,2.66,7.98]){
   front.slab(u-.62,u+.62,-.056,1.018,4.32,0xe3ddd2,clad,3.11,true)
   front.slab(u-.676,u+.676,.931,1.096,4.423,0xd8d5cc,plain,3.03,true)
   front.slab(u-.687,u+.687,.005,.171,4.41,gray,plain,3.036,true)
   column(u,3.718,[[1.092,.551],[1.173,.498],[1.225,.424],[1.281,.393],[6.093,.349],[6.124,.405,gray],[6.18,.43],[6.264,.51],[6.338,.544]],low?10:16)
   front.slab(u-.607,u+.607,6.335,6.526,4.329,milk,plain,3.109,true)
  }
  // Apertures, doors and raised bronze-depth glazing channels.
  out=tiers[1]
  function grid(f,u,y,W,H,cols,rows,door=false){
   const a=u-W/2,b=u+W/2,h=y+H
   f.slab(a-.081,b+.081,y-.026,h+.056,.08,char)
   const uvx=u===0?[4,505]:u<0?[29,321]:[487,211]
   const z=[uvx[0],394,uvx[1],865]
   f.face(a,b,y,h,.091,white,z,.9,.79)
   for(let i=1;i<cols;i++){
    const x=a+W*i/cols
    f.slab(x-.027,x+.027,y,h,.142,char,plain,.086)
   }
   for(let j=1;j<rows;j++){
    const t=y+H*j/rows
    if(door&&j===1){
     f.face(a,a+W/4,t-.029,t+.028,.145,char)
     f.face(b-W/4,b,t-.029,t+.028,.145,char)
    }else f.face(a,b,t-.031,t+.033,.146,char)
   }
   if(door){
    f.face(a,b,y,y+.213,.143,0x2b3437)
    for(const k of [-1,1]){
     const x=k*.163
     f.slab(x-.022,x+.022,.78,1.386,.252,0xa8a8a5,plain,.153,true)
     for(const h of [.8,1.349])f.slab(x-.021,x+.021,h,h+.04,.214,gray,plain,.119)
    }
   }
   f.slab(a-.093,b+.093,y-.079,y,.162,0xc1baae)
  }
  grid(front,0,.063,3.37,5.047,4,5,true)
  for(const k of [-1,1]){
   grid(front,k*6.553,.14,1.787,4.944,2,5)
   grid(front,k*13.46,.14,1.47,4.944,2,5)
   for(const u of [21.25,24.96])grid(edge,k*u,1.13,1.624,1.605,2,2)
  }
  for(let i=0;i<20;i++){
   const pt=(j,r)=>P(.04+r*Math.cos(j*Math.PI/10),9.138+r*Math.sin(j*Math.PI/10),4.457)
   poly([pt(i,.41),pt(i+1,.41),pt(i+1,.33),pt(i,.33)],i<10?0xc5c0b7:0xe1dbcc)
  }
  // Back apron and loading bay widths derived from roof offsets on the orthophoto.
  for(const u of [-10.92,1.27,7.24]){
   const f=rearWorks
   f.slab(u-2.16,u+2.16,-.622,3.823,.125,char)
   f.face(u-1.93,u+1.93,-.577,3.54,.142,0xa9aba8)
   for(let i=0;i<8;i++)f.face(u-1.932,u+1.932,i*.45,i*.45+.032,.16,0x747471)
   for(const k of [-1,1])f.slab(u+k*1.71-.144,u+k*1.71+.144,-1.021,-.285,.281,char)
  }
  front.slab(-13.36,13.36,-.634,.014,4.86,0xbbb6ac,plain,0,true)
  for(let i=0;i<4;i++)front.slab(-11.4,11.4,-.721,-.085-i*.108,5.266+i*.402,0xbdb7aa,plain,4.84,true)
  for(const k of [-1,1]){
   for(const w of [3.17,4.71]){
    for(let i=0;i<5;i++){
     const u=k*(11.84+i*1.236)
     front.slab(u-.021,u+.021,-.73,.95-i*.112,w+.024,gray,plain,w-.024,true)
    }
    for(const y of [.93,.59])front.beam(k*11.84,y,w,k*16.806,y-.444,w,.027,milk)
   }
   const a=k*11.84,b=k*16.806
   const pts=[P(a,.008,4.792),P(b,-.433,4.792),P(b,-.433,3.119),P(a,.008,3.119)]
   poly(k>0?pts:pts.reverse(),0xcac3b7)
  }
  // Upright, separately extruded chrome letters on the limestone monument.
  const mon=frame(MX,MZ,-1,0),mb=ground(MX,MZ)-y0
  mon.slab(-2.67,2.67,mb-.18,mb+1.319,.295,0xbcbec3,clad,-.296,true)
  mon.slab(-2.799,2.799,mb+1.307,mb+1.604,.413,0xbabbc1,clad,-.391,true)
  mon.slab(-2.694,2.694,mb+.021,mb+.133,.337,0x95938f,plain,-.324,true)
  for(const x of [-1.704,-.015,1.704])mon.face(x,x+.017,mb+.138,mb+1.299,.299,0x827e78)
  function letter(p){
   const pt=([u,h],w)=>mon.p(u,mb+h,w),uv=[]
   for(const [x,y] of p)uv.push(16+(x+2.1)*109,1002-(y-.132)*93)
   poly(p.map(a=>pt(a,.392)),white,uv)
   for(let j=0;j<4;j++){
    const a=p[j],b=p[(j+1)%4]
    poly([pt(a,.294),pt(b,.294),pt(b,.392),pt(a,.392)],0x6a6460)
   }
  }
  for(const [u,isC] of [[-1.416,true],[-.48,false],[.459,false]]){
   const v=(i,t)=>{
    const a=i*Math.PI/12
    return [u+(.442-(t?.105:0))*Math.cos(a),.696+(.494-(t?.05:0))*Math.sin(a)]
   }
   for(let i=isC?3:0;i<(isC?21:24);i++)letter([v(i,0),v(i+1,0),v(i+1,1),v(i,1)])
  }
  const stroke=(a,b,y,h)=>letter([[a,y],[b,y],[b,h],[a,h]])
  stroke(1.031,1.152,.216,1.171)
  for(const y of [.216,1.133])stroke(.948,1.253,y,y+.046)
  letter([[1.112,.637],[1.129,.737],[1.704,1.183],[1.797,1.183]])
  letter([[1.67,.207],[1.821,.207],[1.279,.821],[1.203,.747]])
  stroke(1.538,1.861,1.138,1.184);stroke(1.581,1.893,.207,.256)
  for(const k of [-1,1]){
   const w=-112.6-CZ,u=k*13.4
   column(u,w,[[-.8,.077],[10.391,.046],[10.443,.082,0xb4a376],[10.557,.012,0xd8c898]],8)
   const flag=(t,y)=>P(u+1.035*t+.05*y,10.219-t*.969-y*1.763+.09*Math.sin(4.5*t+3.6*y),w+.141*Math.sin(t*6.28+y*2.29))
   for(let i=0;i<8;i++){
    const a=i/8,b=(i+1)/8,x=k<0?513:771
    const q=[flag(a,1),flag(b,1),flag(b,0),flag(a,0)],l=x+247*a,r=x+247*b
    const shade=.895+.14*Math.cos(6.28*a)
    poly(q,white,[l,832,r,832,r,682,l,682],shade)
    poly([q[1],q[0],q[3],q[2]],white,[r,832,l,832,l,682,r,682],shade)
   }
   const ux=22.2*k,V=-109.2-CZ
   front.slab(ux-.065,ux+.065,-1.37,9.92,V+.05,0x333638,plain,V-.045,true)
   front.slab(ux-.21,ux+.21,9.74,9.948,V+.206,char,plain,V-.21,true)
   front.slab(ux-.17,ux+.17,9.704,9.744,V+.183,0xe8dfc4,plain,V-.18,true)
   for(const offs of [16.72,19.99]){
    const n=offs*k
    front.slab(n-.028,n+.028,-.62,1.736,9.82,gray,plain,9.771,true)
    front.slab(n-.176,n+.176,1.394,1.831,9.852,0xe5e6dc,plain,9.81,true)
    front.face(n-.132,n+.132,1.484,1.81,9.861,0x416d87)
   }
  }
  // All paving follows the same 10 m diagonal as the ground sampler.
  // Clip only on site creation, including the polygonal forecourt and two islands.
  const yard=(pts,color=0xc7c6c1,height=.043,texture=tiles)=>{
   const X=pts.map(a=>a[0]),Z=pts.map(a=>a[1])
   const direction=pts.reduce((s,[x,z],i)=>s+x*pts[(i+1)%pts.length][1]-z*pts[(i+1)%pts.length][0],0)
   if(direction<0)pts.reverse()
   function clip(q,side){
    const r=[]
    for(let i=0;i<q.length;i++){
     const a=q[i],b=q[(i+1)%q.length],s=side(...a),t=side(...b)
     if(s>=0)r.push(a)
     if(s*t<0)r.push([a[0]+(b[0]-a[0])*s/(s-t),a[1]+(b[1]-a[1])*s/(s-t)])
    }
    return r
   }
   for(let u=10*Math.floor(Math.min(...X)/10);u<Math.max(...X);u+=10){
    const s=clip(clip(pts,x=>x-u),x=>u+10-x)
    for(let v=10*Math.floor(Math.min(...Z)/10);v<Math.max(...Z);v+=10){
     const t=clip(clip(s,(x,z)=>z-v),(x,z)=>v+10-z)
     if(!t.length)continue
     for(const k of [-1,1]){
      const q=clip(t,(x,z)=>k*(x-z-u+v))
      for(let i=1;i<q.length-1;i++){
       const pts=[q[0],q[i],q[i+1]]
       if(Math.abs((pts[1][0]-q[0][0])*(pts[2][1]-q[0][1])-(pts[2][0]-q[0][0])*(pts[1][1]-q[0][1]))<.00001)continue
       const uv=[]
       for(const [x,z] of pts)uv.push(texture[0]+(x-u)*.1*(texture[2]-texture[0]),texture[1]+(z-v)*.1*(texture[3]-texture[1]))
       poly(pts.map(([x,z])=>[x,ground(x,z)+height,z]),color,uv)
      }
     }
    }
   }
  }
  const slab=(a,b,c,d,t,h,tex)=>yard([[a,c],[b,c],[b,d],[a,d]],t,h,tex)
  yard([[426.68,-106.8],[430.45,-90.65],[437.12,-85.09],[450.02,-82.23],[465.17,-82.23],[479.98,-87.6],[486.8,-102.9],[482.31,-109.49],[472.96,-115.97],[439.4,-116.13]])
  slab(448.91,461.38,-82.23,-76.63,0xb7b3aa,.043)
  // Pale, fan-shaped parking spaces flank the approach.
  for(let k of [-1,1])for(let i=0;i<5;i++){
   const a=CX+k*(7.51+i*3.35),b=-84.56-i*1.109
   const x=a-1.856*k,z=b-5.112
   yard([[a,b],[a+.097,b],[x+.097,z],[x,z]],0xf4e6be,.078,plain)
  }
  // Private access beside the north and west lawns, rear parking and dock.
  out=tiers[2]
  const road=0x989da2
  slab(382.18,398.25,-440.05,-76.11,road,.032)
  // Continue the photographed site road south to the bend at Maple.
  yard([[250.17,-472.74],[290.03,-472.5],[368.8,-456.58],[368.8,-440.05],[290.03,-457.41],[250.17,-458.04]],road,.032)
  slab(368.8,499.4,-456.58,-440.05,road,.032)
  yard([[398.25,-335.16],[415.88,-335.16],[422.24,-343.63],[422.24,-349.91],[414.33,-349.91],[413.11,-343.26],[398.25,-343.26]],road,.032)
  slab(414.33,472.84,-356.7,-349.91,road,.032)
  slab(426,472.84,-362.4,-356.7,road,.032)
  slab(398.25,503.33,-277.92,-228.51,road,.03)
  slab(425,432.61,-228.51,-196.52,road,.044)
  slab(446.37,465.85,-228.51,-202.55,road,.044)
  slab(478.68,489.66,-228.51,-196.52,road,.044)
  slab(432.61,478.68,-202.55,-196.52,road,.044)
  for(let i=0;i<4;i++){
   const x=428.97+i*17.35
   slab(x,x+.128,-262.5,-236.52,0xe9e4dc,.064,plain)
   for(let j=0;j<10;j++){
    const z=-236.71-j*2.864
    slab(x-5.26,x+5.26,z,z+.111,0xe9e4dc,.064,plain)
   }
  }
  for(let i=0;i<26;i++){
   const x=416.89+i*2.963
   slab(x,x+.077,-277.49,-271.86,0xe9e4dc,.064,plain)
  }
  // The island planting rows remain legible from the main street.
  out=tiers[1]
  const shrubs=new Batch()
  for(const k of [-1,1]){
   for(const [x,z,len] of [[6.44,-99.83,10],[10.59,-84.36,4]]){
    const xx=CX+k*x
    const p=[]
    for(let i=0;i<14;i++){
     const a=i*2*Math.PI/14
     p.push([xx+len*.572*Math.cos(a),z+1.21*Math.sin(a)])
    }
    yard(p,0x614434,.102,plain)
    for(let i=0;i<len*2;i++){
     const dx=xx+len*.48-i*.491,dz=z+Math.sin(i*19)*.48,y=ground(dx,dz)-y0
     const kind=x>10?(i===3?2:0):(i%7===3?0:1)
     for(let j=0;j<3;j++){
      const a=i*1.59+j*Math.PI/3
      shrubs.card(dx,y0+y+.04,dz,1.03+.18*Math.sin(i*2),kind===2?1.31:.77+.086*Math.cos(i*3),a,kind,.9+.095*Math.sin(i*7+j),0,.117*Math.cos(i))
     }
    }
   }
  }
  const beds=shrubs.build(scene,leafMat(scene,true),'Cook · flowering plantings')
  beds.setEnabled(false);beds.metadata={caster:false}
  stage.push({m:beds,range:(fast?106:185)**2,leaf:true})
  // Reuse the city's wind-driven leaf material for the NAIP-positioned trees.
  const leaves=new Batch()
  for(const [x,z,h] of canopy){
   const y=ground(x,z)
   for(let i=0;i<3;i++)leaves.card(x,y-.036,z,h*.92,h,x+i*Math.PI/3,Math.abs(Math.floor(x+z))%4,.91+.1*Math.sin(z))
  }
  const grove=leaves.build(scene,leafMat(scene,false),'Cook · former Works perimeter trees')
  grove.setEnabled(false);grove.metadata={caster:false}
  stage.push({m:grove,range:(fast?174:354)**2,leaf:true})
 }else{
 const east=frame(E,0,0,1),west=frame(W,0,0,-1)
 const north=frame(C,N,-1,0),south=frame(C,S,1,0)
 const ticket=frame(E+1.45,0,0,1),entry=frame(W-1.45,0,0,-1)
 // Horizontal coping, eaves and stone sill. The secondary roof sits just below
 // the ridge and springs from the opposing ticket and vestibule extensions.
 function wall(f,a,b){
  const count=Math.ceil((b-a)/4.48),h=4.32
  for(let i=0;i<count;i++){
   const x=a+(b-a)*i/count,u=a+(b-a)*(i+1)/count
   const w=8+(u-x)*110
   f.face(x,u,-.32,1.16,0,white,[6,365,w,501],.65,.88)
   f.face(x,u,1.16,h,0,white,[6,80,w,450],.99,.68)
  }
  f.slab(a,b,-.45,.31,.045,limestone)
  f.slab(a,b,1.09,1.19,.062,limestone)
  f.face(a,b,1.025,1.09,.002,0x482725)
  f.face(a,b,3.67,4.28,.003,white,[6,5,503,80],.64,.33)
 }
 wall(east,S,A);wall(east,D,N);wall(west,-N,-D);wall(west,-A,-S)
 wall(ticket,A,D);wall(entry,-D,-A)
 for(const f of [north,south])wall(f,-5,5)
 const sides=[]
 for(const end of [1,-1])for(const side of [1,-1]){
  const f=frame(C+side*(5+.725),end===1?D:A,-end,0)
  wall(f,-.725,.725);sides.push(f)
 }
 function hip(x,z,a,b,h,H,across=false){
  const edge=across?b:a,ridge=(across?a:b)-edge
  for(const dir of [-1,1]){
   const f=across?frame(x,z+dir*b,-dir,0):frame(x+dir*a,z,0,dir)
   const ends=across?frame(x+dir*a,z,0,dir):frame(x,z+dir*b,-dir,0)
   const r=across?a:b
   const step=Math.ceil(r/3.95)
   for(let k=0;k<step;k++){
    const u=-r+2*r*k/step,v=-r+2*r*(k+1)/step
    // Only the four end strips reach the hip line, with projected texture coordinates.
    function strip(p,u,v,width){
     const cut=t=>Math.min(width-t,t+width,edge),cy=t=>h+(H-h)*cut(t)/edge
     const xs=[u,...[-width+edge,width-edge].filter((s,i)=>s>u+1e-5&&s<v-1e-5&&(!i||width!==edge)),v]
     const U=t=>519+494*(t-u)/(v-u),V=t=>380-372*cut(t)/edge
     for(let i=1;i<xs.length;i++){
      const l=xs[i-1],j=xs[i]
      const pts=[p(l,h),p(j,h)],uv=[U(l),380,U(j),380]
      for(const t of [j,l])if(cut(t)>.0001){pts.push(p(t,cy(t),-cut(t)));uv.push(U(t),V(t))}
      poly(pts,0xd6ccd3,uv,.92,1.02)
     }
    }
    strip(f.p,u,v,r)
    if(k<2)strip(ends.p,edge*(k-1),edge*k,edge)
   }
   for(const [ff,w] of [[f,r],[ends,edge]]){
    ff.slab(-w,w,h-.19,h,.005,eaves,plain,-edge,true)
    ff.slab(-w,w,h-.14,h+.025,.067,bronze)
    ff.face(-w,w,h-.038,h-.011,.07,0x866249)
   }
   for(const u of [-1,1])f.beam(u*r,h+.01,0,u*ridge,H,-edge,.054,0x663c34)
   if(dir===1)f.beam(-ridge,H,-edge,ridge,H,-edge,.066,0x673c31)
  }
 }
 hip(C,(N+S)/2,6.7,(N-S)/2+1.66,4.48,7.12)
 hip(C,(A+D)/2,8.1,4.3,4.43,6.15,true)
 box(493.57,494.32,-5.45,-4.65,5.72,7.99,0x814434)
 for(let i=0;i<5;i++)box(493.56,494.33,-5.46,-4.64,7.32+i*.122,7.33+i*.122,0x5d3730)
 box(493.51,494.38,-5.53,-4.57,7.96,8.08,0xccc2aa)
 box(493.71,494.17,-5.32,-4.73,8.08,8.11,0x43342e)
 // Name boards hang from the north and south soffits.
 for(const f of [north,south]){
  f.slab(-1.46,1.46,3.75,4.3,.77,0x284440,plain,.67,true)
  f.face(-1.46,1.46,3.75,4.3,.773,white,board)
 }
 // Sash windows, recessed doors, transoms, raised panels and individual metal pulls.
 let alt=0
 function opening(f,u,kind='sash',width=1.18){
  out=tiers[1]
  const door=kind==='door'||kind==='double'||kind==='wagon'
  if(door)f=f.offset(.068)
  const lowPane=kind==='high'?2.31:door?.24:1.19,h=3.62
  const a=u-width/2,b=u+width/2
  f.face(a-.12,b+.12,lowPane-.018,h+.09,.008,0x482b24)
  f.slab(a-.045,b+.045,lowPane,h+.028,.04,shadow)
  const count=kind==='double'||kind==='wagon'?2:1
  for(let i=0;i<count;i++){
   const l=a+.04+((width-.08)*i)/count,r=a+.04+((width-.08)*(i+1))/count
   f.face(l,r,lowPane,h,.046,trim)
   const y=door?1.11:lowPane+.09,Y=door?2.58:h-.098
   f.face(l+.083,r-.083,y,Y,.05,white,alt++%3?glass:glass2)
   if(door){
    f.face(l+.084,r-.084,2.77,3.505,.051,white,glass,.81)
    f.face(l+.11,r-.11,.45,1.009,.055,shadow)
    f.face(l+.142,r-.142,.49,.96,.057,0x315541)
    f.face(l+.023,r-.023,.271,.37,.062,0x9d8456)
   }
   if(kind!=='high'){
    const cross=door?2.61:kind==='ticket'?3.02:2.28
    f.face(l,r,cross,cross+.086,.058,trim)
   }
   out=tiers[2]
   for(const s of [l,r-.071])f.slab(s,s+.071,lowPane,h,.094,trim,plain,.045)
   if(door){
    const c=i===0?r-.082:l+.082
    f.slab(c-.027,c+.027,1.12,1.5,.137,0xc5a260,plain,.075)
   }
   out=tiers[1]
  }
  f.slab(a-.07,b+.07,h-.052,h+.048,.091,0x243c30)
  if(kind==='high')f.slab(a-.11,b+.11,lowPane-.074,lowPane,.12,limestone)
  if(door){
   f.slab(a-.16,b+.16,.024,.275,.40,limestone)
   f.slab(a-.22,b+.22,-.12,.145,.69,0xc7b495)
  }
 }
 // Platform (east) and the brick drive (west) have different fenestration.
 for(const z of [21.06,18.08,15.1,12.12])opening(west,-z)
 for(const z of [21.06,18.08,15.1])opening(east,z)
 opening(east,12.12,'door',1.24)
 for(const f of sides)opening(f,0,'sash',.79)
 opening(ticket,6.725,'ticket',2.1)
 for(const z of [5.09,8.36])opening(ticket,z,'sash',.96)
 for(const z of [4.64,8.81])opening(entry,-z,'sash',.68)
 opening(entry,-6.725,'double',1.99)
 for(const z of [1.97,-.77,-3.51])opening(west,-z)
 opening(east,1.97,'door',1.24)
 for(const z of [-.77,-3.51])opening(east,z)
 for(const k of [1,-1]){
  const f=k===1?east:west
  opening(f,-8.97*k,'wagon',2.14)
  for(const z of [-6.28,-11.56])opening(f,z*k,'high',1.07)
  opening(north,k*2.75)
  opening(south,k*2.76,'high',1.07)
 }
 opening(north,0,'door',1.16)
 out=tiers[2]
 // Dearborn globes, brackets, insulated conductor heads, bronze downpipes.
 function lamp(f,u){
  f.beam(u,2.76,.02,u,2.99,.49,.038,bronze)
  f.beam(u,2.91,.02,u,2.99,.49,.035,bronze)
  f.slab(u-.08,u+.08,2.92,3.03,.56,bronze,plain,.385,true)
  const l=[[3,.083],[3.055,.172],[3.195,.185],[3.31,.1],[3.342,0]]
  for(let i=0;i<8;i++){
   const p=(j,[y,r])=>f.p(u+r*Math.cos(j*Math.PI/4),y,.48+r*Math.sin(j*Math.PI/4))
   for(let k=1;k<l.length;k++){
    const v=[p(i,l[k-1]),p(i+1,l[k-1]),p(i+1,l[k])]
    if(k<l.length-1)v.push(p(i,l[k]))
    poly(v.reverse(),0xfff2cb)
   }
  }
 }
 lamp(entry,-8.07);lamp(entry,-5.38)
 // Shallow casts on the brick pier beside the west entrance. Position
 // estimated from the entrance photograph, thicknesses in game metres.
 entry.slab(-8.387,-7.846,1.448,1.815,.034,0x4e3925)
 entry.slab(-8.369,-7.864,1.466,1.797,.043,0xaf874c,plain,.034)
 entry.face(-8.356,-7.877,1.482,1.782,.046,white,[516,963,908,1021])
 // Edge of each leaf, silver vestibule sill and raised pull escutcheons.
 entry.slab(-7.707,-5.743,.274,.294,.265,0x9e9080,plain,.143)
 for(const i of [-1,1]){
  const u=-6.725+i*.122
  entry.slab(u-.044,u+.044,1.083,1.536,.145,0x745333,plain,.12)
  for(const y of [1.165,1.458])entry.beam(u,y,.144,u,y,.216,.014,0xcdaa63)
  entry.beam(u,1.15,.216,u,1.472,.216,.017,0xf8d28a)
  entry.face(-6.725+i*.024,-6.725+i*.024+.007,.34,2.58,.164,0x182929)
 }
 for(const k of [1,-1]){
  const f=k===1?east:west
  for(const u of [k*(N-.2),k*(S+.2)]){
   f.slab(u-.055,u+.055,-.04,3.58,.163,bronze,plain,.042,true)
   f.beam(u,3.54,.107,u,4.29,1.55,.054,bronze)
   for(const y of [.8,2.94])f.slab(u-.081,u+.081,y,y+.067,.186,0x856a45)
  }
  const u=k*1.194
  entry.beam(-6.725+u,1.17,.03,-6.725+u,.89,.79,.025,bronze)
  entry.beam(-6.725+u,.89,.79,-6.725+u,.01,.79,.025,bronze)
 }
 // Accessible arrival from the north parking area and the two door posts.
 const railing=0x253f3a
 for(const [x,b,z] of [[488.7,494.9,24.94],[488.7,493.48,23.25],[495.32,500.1,23.25]]){
  const count=Math.ceil((b-x)/1.48)
  const H=t=>.975+.24*Math.max(0,1-Math.abs(t-C)/5.8)
  for(let i=0;i<=count;i++){
   const a=x+(b-x)*i/count
   box(a-.024,a+.024,z-.025,z+.025,-.05,H(a),railing)
  }
  for(const h of [0,-.35])flat.beam(x,H(x)+h,-z,b,H(b)+h,-z,.027,railing)
 }
 box(493.34,495.49,22.81,25,-.18,.25,0xd1c4b2)
 for(const k of [-1,1]){
  const xa=C+k*1.1,xb=C+k*5.86
  const p=(x,y,z)=>[x,y0+y,z]
  const deck=[p(xa,.25,22.81),p(xb,.018,22.81),p(xb,.018,25),p(xa,.25,25)]
  poly(k===1?deck:deck.reverse(),0xc2b9a6)
  for(const z of [22.81,25]){
   const points=[p(xa,-.04,z),p(xb,-.04,z),p(xb,.018,z),p(xa,.25,z)]
   poly((z===25)===(k>0)?points.reverse():points,0xafa38e)
  }
 }
 out=tiers[1]
 const groundPoint=(x,z,y)=>[x,ground(x,z)+y,z]
 function paving(x0,x1,z0,z1,raise,mat=white,road=true){
  const nx=Math.ceil((x1-x0)/3.85),nz=Math.ceil((z1-z0)/3.9)
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const a=x0+(x1-x0)*i/nx,b=x0+(x1-x0)*(i+1)/nx
   const c=z0+(z1-z0)*j/nz,d=z0+(z1-z0)*(j+1)/nz
   const uv=road?[6,1018,6,1018-126*(b-a),6+126*(d-c),1018-126*(b-a),6+126*(d-c),1018]:plain
   poly([groundPoint(a,c,raise),groundPoint(b,c,raise),groundPoint(b,d,raise),groundPoint(a,d,raise)],mat,uv)
  }
 }
 paving(478.56,487.68,-60.28,68.55,.034,0xdacdc5)
 paving(487.68,489.57,-16.5,25.15,.094)
 paving(489.57,499.36,-16.5,S+.12,.089)
 paving(499.36,505.86,-16.5,25.15,.09,0xd2bcaf)
 paving(502.84,505.86,-60.3,-16.5,.066,0xe2ccc0)
 paving(488.05,503.7,25.15,58.8,.041,0x666969,false)
 for(const x of [489.05,491.85,494.65,497.45,499.73,502.53]){
  paving(x,x+.083,25.38,30.58,.072,0xd8b46f,false)
 }
 for(let j=0;j<7;j++){
  const x=497.49,z=25.37+j*.694
  poly([groundPoint(x,z,.08),groundPoint(499.75,z+.48,.08),groundPoint(499.75,z+.586,.08),groundPoint(x,z+.106,.08)],0xd6ae65)
 }
 // Northern permit post, HVAC grilles, paired utility enclosures on the south wall.
 box(497.61,497.66,25.32,25.37,-.12,2.316,0x314f47)
 const permit=frame(497.635,25.37,-1,0)
 permit.slab(-.177,.177,1.876,2.385,.039,0xdee2ca,plain,-.017,true)
 permit.face(-.167,.167,1.96,2.378,.046,0x446958)
 for(let i=0;i<3;i++)permit.face(-.124,.124,2.188+i*.059,2.22+i*.059,.052,0xe0e4d8)
 permit.face(-.092,.092,1.991,2.157,.052,0x3d7190)
 for(const [x,z] of [[496.73,23.356],[494.63,-17.24]]){
  box(x-.618,x+.618,z-.525,z+.525,-.27,.85,0x706d66)
  box(x-.631,x+.631,z-.546,z+.546,.84,.913,0x85817a)
  for(const k of [1,-1]){
   const f=frame(x,z+k*.53,-k,0)
   f.face(-.56,.56,.042,.799,.003,white,screen)
   frame(x+.624*k,z,0,k).face(-.473,.473,.042,.799,.003,white,screen)
  }
 }
 for(const x of [-2.32,-1.486]){
  south.slab(x-.332,x+.332,1.35,1.937,.209,0xbdb7a9)
  south.face(x-.286,x+.286,1.386,1.891,.214,0xd2cbba)
  south.slab(x-.021,x+.021,0,1.36,.13,0x787467)
 }
 // Narrow secondary run of wheel stops and a curb adjacent to the brick drive.
 for(const x of [490.47,493.27,496.06,501.19]){
  const g=ground(x,25.57)-y0
  box(x-.83,x+.83,25.66,25.84,g+.04,g+.153,0xbab6a9)
 }
 
 paving(487.53,487.72,-16.5,25.15,.119,0xd0bb9d,false)
 paving(505.81,505.95,-60.28,25.15,.112,0xb19e88,false)
 paving(474.6,488.76,5.75,7.65,.119,0xc4b6a1,false)
 for(const z of [-5.91,17.86]){
  box(487.39,487.58,z,z+.62,-.1,.046,0x32271d)
 }
 // Separate station board south of the depot, facing the old track.
 const lawn=frame(C,-28.925,1,0),by=ground(C,-28.925)-y0
 for(const k of [-1.23,1.23])lawn.slab(k-.045,k+.045,by-.08,by+1.53,.055,0x423d33,plain,-.055,true)
 lawn.slab(-1.4,1.4,by+.93,by+1.52,.071,white,board,-.071,true)
 // Whitcomb display siding. This is a short exhibit with two visible rail ends.
 // The disused north-south through track does not reappear here.
 const black=0x1a242b,iron=0x354149,rust=0x754634,rim=0x615753,coal=0x0e151b
 const loco=(a,b,c,d,y,h,t)=>box(TX+a,TX+b,TZ+c,TZ+d,y,h,t)
 const nose=frame(TX,TZ+3.36,-1,0),rear=frame(TX,TZ-3.36,1,0)
 loco(-1.64,1.64,-6.53,6.53,-.16,.082,0x94836a)
 for(let i=-10;i<=10;i++){
  const z=i*.619
  loco(-1.29,1.29,z-.106,z+.106,.08,.166,i%3?0x584033:0x685344)
 }
 for(const k of [1,-1]){
  const x=.745*k
  loco(x-.043,x+.043,-6.48,6.48,.161,.285,rust)
  loco(x-.061,x+.061,-6.48,6.48,.274,.313,rim)
 }
 loco(-1.24,1.24,-3.36,3.36,1.074,1.246,iron)
 loco(-.67,.67,-2.78,2.76,.451,1.103,coal)
 loco(-.87,.87,-.9,3.235,1.237,2.66,black)
 loco(-.76,.76,-.95,3.16,2.648,2.714,iron)
 loco(-1.196,1.196,-3.193,-1.194,1.24,1.98,black)
 loco(-1.196,1.196,-1.196,-.92,1.24,2.65,iron)
 for(const f of [nose,rear]){
  f.slab(-1.236,1.236,.421,1.132,.006,black,plain,-.25,true)
  f.slab(-.336,.336,.51,.983,.055,iron,plain,0,true)
  f.slab(-.144,.144,.655,.852,.385,coal,plain,.04,true)
  f.slab(-.15,.225,.602,.861,.612,0x462f28,plain,.339,true)
  f.slab(.102,.232,.623,.837,.728,iron,plain,.58,true)
 }
 nose.slab(-.76,.76,1.326,2.575,-.092,iron,screen,-.131)
 for(const k of [-1,1]){
  const f=frame(TX+k*1.197,TZ,0,k)
  const bar=(a,b,y,h,w,q,t)=>f.slab(Math.min(k*a,k*b),Math.max(k*a,k*b),y,h,w,t,plain,q,true)
  for(const z of [-3.17,-1.02])bar(z-.085,z+.086,1.94,3.38,.005,-.144,iron)
  bar(-2.54,-2.455,1.966,3.37,.005,-.103,black)
  bar(-3.193,-.92,3.231,3.448,.01,-.093,black)
  f.face(k*(-1.993)-.955,k*(-1.993)+.955,1.297,1.915,.007,white,number)
  for(let i=0;i<4;i++){
   const z=-.414+i*.981
   f.face(k*z-.474,k*z+.474,1.294,2.604,-.314,white,steel)
  }
  for(const z of [-1.87,1.87]){
   // Steel wheel, flange, dust cover and journal box behind each frame opening.
   const p=(i,r,q)=>f.p(z+r*Math.cos(i*Math.PI/6),.745+r*Math.sin(i*Math.PI/6),q)
   for(let j=0;j<12;j++){
    poly([p(j,.439,-.358),p(j+1,.439,-.358),p(j+1,.336,-.358),p(j,.336,-.358)],rim)
    poly([p(j,.336,-.36),p(j+1,.336,-.36),p(j,0,-.351)],coal)
    poly([p(j,.439,-.358),p(j,.439,-.561),p(j+1,.439,-.561),p(j+1,.439,-.358)],0x433933)
   }
   bar(z-.184,z+.184,.582,.864,-.044,-.42,0x3b4040)
  }
  for(const [a,b] of [[-3.19,-2.92],[-2.38,-2.16],[-1.42,-1.193],[-.458,-.294],[.294,.458],[1.193,1.42],[2.16,2.38],[2.92,3.19]])bar(a,b,.414,1.117,-.027,-.175,iron)
  bar(-3.18,3.18,.418,.532,-.019,-.18,iron)
  bar(-3.18,3.18,.995,1.093,-.013,-.18,0x4a504f)
  bar(-3.15,-1.01,1.135,1.23,.026,-.041,rust)
 }
 // Segmented barrel cab roof and hollow glazing, so the station can be seen through the cab.
 for(const x of [-.451,.451]){
  loco(x-.092,x+.092,-3.191,-3.07,1.94,3.376,iron)
  loco(x-.077,x+.077,-1.07,-.984,2.638,3.396,iron)
 }
 for(let i=0;i<6;i++){
  const x=-1.38+i*.46,y=x+.46,H=a=>3.638-.114*a*a
  const p=(u,z,v)=>[TX+u,y0+H(u)+v,TZ+z]
  const a=p(x,-3.324,0),b=p(y,-3.324,0),c=p(y,-.816,0),d=p(x,-.816,0)
  const A=p(x,-3.324,-.074),D=p(x,-.816,-.074),F=p(y,-3.324,-.074),G=p(y,-.816,-.074)
  poly([a,b,c,d],iron);poly([A,D,G,F],black)
  poly([A,F,b,a],black);poly([G,D,d,c],black)
  poly([rear.p(x,3.22,-.166),rear.p(y,3.22,-.166),rear.p(y,H(y),-.166),rear.p(x,H(x),-.166)],iron)
  poly([nose.p(x,3.22,-4.26),nose.p(y,3.22,-4.26),nose.p(y,H(y),-4.26),nose.p(x,H(x),-4.26)],black)
 }
 out=tiers[2]
 for(const k of [-1,1]){
  const f=frame(TX+k*1.25,TZ,0,k)
  for(const z of [-3.23,-.85,.42,2.061,3.211])f.beam(z,1.23,0,z,2.093,0,.017,iron)
  f.beam(-3.236,2.093,0,3.237,2.093,0,.019,iron)
  f.beam(-3.236,1.733,0,3.237,1.733,0,.016,rim)
  for(const z of [-2.87,-2.44,-1.346,-.399,.389,1.308,2.33,2.87]){
   f.face(z-.024,z+.024,.456,.501,-.061,0x8b8672)
   f.face(z-.024,z+.024,1.021,1.06,-.055,0x8b8672)
  }
 }
 for(const f of [nose,rear]){
  for(const h of [1.77,2.096])f.beam(-1.25,h,-.129,1.25,h,-.129,.016,0x54585a)
  for(const k of [-1,1])f.beam(k*1.25,1.24,-.129,k*1.25,2.09,-.129,.018,iron)
 }
 for(const [x,z,h,r] of [[0,.17,3.164,.083],[.45,-.53,2.87,.071],[0,2.85,2.875,.151]]){
  loco(x-r,x+r,z-r,z+r,2.699,h,black)
  loco(x-r-.019,x+r+.019,z-r-.023,z+r+.023,h-.084,h,iron)
 }
 for(const k of [1,-1])nose.slab(k*.963-.097,k*.963+.097,1.027,1.184,.022,0xb69a64)
 }
 // Three independent batches, all 16-bit geometry sharing a single atlas.
 for(const [i,{positions,colors,uvs,indices}] of tiers.entries()){
  const m=new B.Mesh(cook?['Cook · factory and portico','Cook · forecourt and windows','Cook · campus drive and rear parking'][i]:['CB&Q · roofs and masonry','CB&Q · platform, sashes and Whitcomb','CB&Q · fittings and rails'][i],scene)
  const v=new B.VertexData()
  v.positions=positions;v.colors=colors;v.uvs=uvs;v.indices=indices;v.normals=[]
  B.VertexData.ComputeNormals(positions,indices,v.normals)
  v.applyToMesh(m)
  m.material=material;m.isPickable=false;m.receiveShadows=!fast;m.metadata={caster:false}
  m.freezeWorldMatrix()
  m.setEnabled(false)
  const range=(cook?(fast?[178,121,122]:low?[376,222,234]:[555,323,299]):(fast?[194,115,71]:low?[440,189,106]:[660,293,135]))[i]
  stage.push({m,range:range*range,drive:cook&&i===2})
 }
 let lastX=Infinity,lastZ=Infinity
 return function update(x,z){
  const d=cook?(x-CX)**2+(z+141)**2:(x-C)**2+(z-11)**2
  if(x===lastX&&z===lastZ)return
  lastX=x;lastZ=z
  for(const {m,range,leaf,drive} of stage){
   const active=drive?Math.min(
     (x-390)**2+Math.max(0,-448-z,z+77)**2,
     (z+450)**2+Math.max(0,250-x,x-500)**2,
     (x-458)**2+(z+247)**2
   )<range:d<range
   if(m.isEnabled()!==active)m.setEnabled(active)
   m.metadata.caster=!fast&&!leaf&&!drive&&m.isEnabled()&&d<135**2
  }
 }
}
