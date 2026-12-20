import {chestnutHeights,makeChestnut} from './landmark-pass.js'
import {locustHeights} from "./locust.js"
import {southHeights} from "./south-corridor.js"
import {northHeights} from './north-corridor.js'
import {mainHeights} from './mainstreet.js'
import {grow, Batch, leafMat} from './ecology.js'
// Canton field kit. Metric world coordinates run east on X and north on Z.
// Shells and building collision come from the existing Microsoft footprint mesh.
// The heights, frontage details, signs, sports fixtures and airport are models.
// OSM pitch, bleacher, helipad, pool and apron rings inform their placement.
export const districtHeights = {
  ...chestnutHeights,
  ...mainHeights,...northHeights,...southHeights,...locustHeights,4032:5.35,5413:5.60,
  1614:6.8, 791:4.3, 5670:7, 5157:4.8, 2948:15.6, 3469:8.7,
  3603:4.8, 1266:5.2, 1478:6.5, 2307:8.6, 2565:5.4, 2946:4.6,
  4483:9, 3227:6.9, 706:5.2
}
// Arrival headings in radians clockwise from north. They also point Street View
// out from the road toward the named landmark, where coverage is available.
const bearings=[1.42,1.59,-2.98,Math.PI,Math.PI,Math.PI,-2.92,1.65,1.58,3.07,-1.82,-2.92,-.64,1.08,2.04,1.57,1.73,1.25]
export const additionalPlaces = [
 ['Canton High School',-86,1380,'School bell','Little Giants · 1001 N Main'],
 ['Memorial Stadium',129,1258,'Stadium bell','Ron Fahnestock Field · Home of the Little Giants'],
 ['Graham Hospital',-374,-351,'Chime','Graham Hospital · 210 W Walnut'],
 ['Cook Medical',456,-79,'Shift bell','Cook Medical · Former Canton Works site'],
 ['Ingersoll Middle School',2122,495,'School bell','Ingersoll · 1605 E Ash'],
 ['Eastview Elementary',1892,872,'School bell','Eastview · 1490 E Myrtle'],
 ['Westview Elementary',-1542,1173,'School bell','Westview · 700 W Old Vine'],
 ['Lincoln Elementary',-101,2399,'School bell','Lincoln · 20 Lincoln Road'],
 ['Athletic Park',126,1105,'Ring bell','Athletic Park · N First Avenue'],
 ['Big Creek Pool',-340,1361,'Pool bell','Big Creek Park · Swimming pool'],
 ['Lakeland Park',-1169,2464,'Ring bell','Lakeland Park · Ranger Lane'],
 ['Alice Ingersoll Gym',-166,-350,'Gym bell','Alice Ingersoll Gymnasium · 44 W Walnut'],
 ['Parlin-Ingersoll Library',-306,94,'Chime','Parlin-Ingersoll Public Library · W Chestnut'],
 ['Hy-Vee',-29,1189,'Chime','Hy-Vee · 825 N Main'],
 ['McDonald’s',18,1094,'Chime','McDonald’s · 10 E Sycamore'],
 ['Walmart',-49,3972,'Chime','Walmart · 2071 N Main'],
 ['South Park',115,-812,'Ring bell','South Park · S First Avenue'],
 ['Canton Water Tower',145,-181,'Ring bell','East Pine · Canton water tower'],
].map(([name,x,z,action,response],i)=>({id:'D'+String(i+1).padStart(2,'0'),name,x,z,angle:bearings[i],action,response}))

const {PI,sin,cos,hypot,atan2,abs,max,min,round,ceil}=Math, tau=2*PI, west=-PI/2, east=PI/2, north=PI
const white=0xffffff, milk=0xeae7d7, dark=0x243037, steel=0x7c888d, zinc=0xc3c6c2, gold=0xfac957, purple=0x522579, green=0x224f43
const css=c=>'#'+c.toString(16).padStart(6,'0')
// One mipmapped atlas for all the district meshes. Signs are rendered once at boot.
function makeAtlas(B,scene,low){
 const size=low?1024:2048, tex=new B.DynamicTexture('Canton · district materials',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
 const c=tex.getContext(), rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
 const uv=(x,y,w,h)=>[(x+3)/2048,1-(y+h-3)/2048,(x+w-3)/2048,1-(y+3)/2048]
 c.scale(size/2048,size/2048)
 rect(0,0,2048,2048,'#ffffff')
 const tiles={solid:uv(1856,1930,128,64)}
 let seed=825
 function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function tile(name,i,f){
   const x=(i%8)*256, y=1536+(i>>3)*256
   tiles[name]=uv(x,y,256,256)
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,256,256);c.clip();f();c.restore()
 }
 const grad=(cols,slant=0)=>{const g=c.createLinearGradient(0,0,slant,256);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
 function grain(n){
   for(let i=0;i<n;i++)rect(rng()*256,rng()*256,1+rng()*1.5,1+rng(),rng()<.5?'#18151215':'#ffffff20')
 }
 tile('brick',0,()=>{
   rect(0,0,256,256,'#d9c6ac')
   for(let j=0;j<28;j++)for(let i=-1;i<8;i++){
     const x=i*36+(j&1)*18,y=j*9.15
     rect(x,y,35.3,8.1,['#a85642','#994231','#954532','#a35b40','#8f483b','#b86a53'][Math.floor(rng()*6)])
     rect(x,y,35.3,1.5,'#36201946')
   }
   grain(5500)
 })
 tile('stone',1,()=>{
   rect(0,0,256,256,'#87847c')
   for(let j=0;j<8;j++)for(let i=0;i<3;i++)rect(i*85.3,j*32,84,30.6,rng()<.5?'#f2ecdc':'#e9e4d5')
   grain(3800)
 })
 tile('siding',2,()=>{
   for(let i=0;i<16;i++){rect(i*16,0,16,256,'#d0cfc6');rect(i*16,0,2.2,256,'#898c8a');rect(i*16+2.2,0,1.7,256,'#fff')}
   grain(2100)
 })
 for(let k=0;k<3;k++)tile('glass'+k,k+3,()=>{
   rect(0,0,256,256,grad([['#2f404b','#7cabbf','#93b7c6','#465b65','#1c3034'],['#182733','#547187','#859ca5','#415352','#27383b'],['#232839','#5c6f7f','#a7b2ae','#796e5b','#312f27']][k],36))
   for(let i=0;i<65;i++){
     const x=rng()*256,y=140+sin(x*.062+k)*12+rng()*46
     rect(x,y,8+rng()*13,256,'#19272332')
   }
   for(let i=0;i<3;i++){
     const x=120*rng()+80;c.fillStyle='#eefaff14';c.beginPath();c.moveTo(x,0);c.lineTo(x+26,0);c.lineTo(x-57,256);c.lineTo(x-80,256);c.fill()
   }
   rect(0,0,256,8,'#15202199');rect(0,0,3,256,'#142028aa');rect(0,62,256,4,'#233844')
   if(k===2)for(let j=72;j<201;j+=8)rect(0,j,256,2.3,'#f9df9c52')
 })
 tile('mesh',6,()=>{
   rect(0,0,256,256,'#354039')
   for(let i=-256;i<515;i+=12)for(let k of [-1,1]){
     c.strokeStyle='#849591';c.lineWidth=1.5;c.beginPath();c.moveTo(i,0);c.lineTo(i+k*256,256);c.stroke()
   }
 })
 tile('flag',7,()=>{
   for(let i=0;i<13;i++)rect(0,i*19.7,256,20,i%2?'#eee9dc':'#bc3441')
   rect(0,0,110,138,'#1d385f')
   for(let j=0;j<9;j++)for(let i=0;i<6-(j&1);i++)rect(i*18+6+(j&1)*9,j*14+11,5,6,'#fffcec')
 })
 tile('louver',8,()=>{for(let i=0;i<32;i++){rect(0,i*8,256,8,'#6e7574');rect(0,i*8,256,3,'#323f42')}})
 tile('light',9,()=>{
   rect(0,0,256,256,'#2c3230')
   for(let j=0;j<3;j++)for(let i=0;i<6;i++){
     const x=i*42+22,y=j*84+42
     const g=c.createRadialGradient(x,y,1,x,y,30);g.addColorStop(0,'#fff6d1');g.addColorStop(.65,'#b4b7af');g.addColorStop(1,'#475255')
     rect(x-18,y-34,36,68,g)
   }
 })
 tile('turf',10,()=>{
   for(let i=0;i<20;i++)rect(i*12.8,0,13,256,i%2?'#578342':'#4f7c3f')
   grain(7000)
 })
 tile('asphalt',11,()=>{rect(0,0,256,256,'#676966');grain(8500)})
 tile('water',12,()=>{rect(0,0,256,256,'#2fb4cb');for(let i=0;i<1600;i++)rect(rng()*256,rng()*256,rng()*15+1,rng()*2,'#c3f1f427')})
 tile('seal',13,()=>{
   rect(0,0,256,256,css(purple))
   c.textAlign='center';c.font='bold 216px serif';c.fillStyle=css(gold);c.fillText('C',128,205,210)
 })
 // An original idle scoreboard for the documented video display. The
 // stored area follows the aspect ratio of the screen on the west end.
 tile('scoreboard',14,()=>{
   c.save();c.scale(.5,256/294)
   rect(0,0,512,294,'#11171f')
   rect(0,0,512,62,'#472574')
   rect(0,60,512,5,'#ddae3a')
   rect(0,183,512,4,'#785a98')
   function line(str,x,y,size,w,col){
     c.fillStyle=col;c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,w)
   }
   line('CANTON',256,34,46,314,'#fff3ca')
   line('HOME',72,88,29,118,'#ebecfa')
   line('GUEST',437,88,29,117,'#ebecfa')
   line('12:00',255,123,64,187,'#ffbe45')
   for(let x of [71,440])line('0',x,143,78,100,'#fbd060')
   for(let i=0;i<4;i++){
     const x=64+128*i
     line(['QTR','DOWN','TO GO','BALL ON'][i],x,212,24,108,'#e0e3ee')
     line(['1','1','10','20'][i],x,259,58,102,'#f9b13e')
   }
   for(let j=7;j<295;j+=5)rect(0,j,512,1,'#0000004a')
   c.restore()
 })
 const memo=new Map()
 function sign(label,bg=dark,ink=milk){
   const key=label+bg+'|'+ink
   if(memo.has(key))return memo.get(key)
   const i=memo.size,x=(i%4)*512,y=(i>>2)*80
   if(i>=76)throw Error('District sign atlas exhausted')
   c.save()
   rect(x,y,512,80,css(bg));c.fillStyle=css(ink)
   c.font=(label.length<12?'bold 60px ':'bold 52px ')+'Arial, sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.fillText(label,x+256,y+42,482);c.restore()
   const result=uv(x,y,512,80);memo.set(key,result);return result
 }
 const material=new B.StandardMaterial('Canton · built environment',scene)
 material.diffuseTexture=tex;material.specularColor=new B.Color3(.035,.035,.032)
 material.backFaceCulling=false;material.twoSidedLighting=true;material.maxSimultaneousLights=2
 tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=low?2:4
 return {tiles,material,sign,commit:()=>tex.update(true)}
}

// A single draw call per visible cluster. Build an oriented metric frame from
// each footprint edge so the fine geometry stays flush with the model in LOD0.
export function makeDistricts(scene,terrain,low) {
 const B=BABYLON, {ground:g,houses}=terrain
 const {tiles,material,sign,commit}=makeAtlas(B,scene,low)
 let pos=[],ix=[],uv=[],colors=[],stage=[],colliders=new Map()
 const key=(x,z)=>x*1024+z
 // Bake roads and sports markings on the exact 3DEP terrain triangles.
 // CPU bins use the same 160 m cells as terrain.js and retain painter order.
 const paving=new Map(),paved=new Map()
 // Use identical drive and footpath shapes for steering and footsteps.
 function ribbon(pts,radius,type){
   for(let j=1;j<pts.length;j++){
     const [x,,z]=pts[j-1],[u,,v]=pts[j],dx=u-x,dz=v-z
     const segment={x,z,dx,dz,den:dx*dx+dz*dz||1,r2:radius*radius,type}
     for(let i=Math.floor((min(x,u)-radius)/24);i<=Math.floor((max(x,u)+radius)/24);i++){
       for(let h=Math.floor((min(z,v)-radius)/24);h<=Math.floor((max(z,v)+radius)/24);h++){
         const q=key(i,h)
         if(!paved.has(q))paved.set(q,[])
         paved.get(q).push(segment)
       }
     }
   }
 }
 if(terrain.surface){
   const originalSurface=terrain.surface
   terrain.surface=(x,z,r)=>{
     const ground=originalSurface(x,z,r)
     if(ground!=='grass')return ground
     const segments=paved.get(key(Math.floor(x/24),Math.floor(z/24)))
     if(segments)for(const s of segments){
       const a=x-s.x,b=z-s.z,t=max(0,min(1,(a*s.dx+b*s.dz)/s.den))
       if((a-t*s.dx)**2+(b-t*s.dz)**2<s.r2)return s.type
     }
     return ground
   }
 }
 const cell=x=>Math.floor((x+80)/160)
 function record(pts,pad,draw){
   const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[2])
   for(let i=cell(min(...xs)-pad);i<=cell(max(...xs)+pad);i++)
     for(let j=cell(min(...zs)-pad);j<=cell(max(...zs)+pad);j++){
       const k=key(i,j)
       if(!paving.has(k))paving.set(k,[])
       paving.get(k).push(draw)
     }
 }
 function groundPath(pts,col,w=0){
   const color=typeof col==='string'?col:css(col)
   if(w&&col===0x656667)ribbon(pts,w/2,'asphalt')
   if(w&&[0xcac4b5,0xc8c3b7].includes(col))ribbon(pts,w/2,'concrete')
   record(pts,w*.5+.4,[0,pts,color,w])
 }
 if(terrain.frontage)terrain.frontage.marks=(i,j)=>paving.get(key(i,j))
 function panel(a,b,c,d,tint=white,tile='solid',shade=.85,light=1){
   const i=pos.length/3,[l,y,r,t]=typeof tile==='string'?tiles[tile]:tile
   pos.push(...a,...b,...c);ix.push(i,i+1,i+2);uv.push(l,y,r,y,r,t)
   const R=(tint>>16)/255,G=((tint>>8)&255)/255,V=(tint&255)/255
   colors.push(R*shade,G*shade,V*shade,1,R*shade,G*shade,V*shade,1,R*light,G*light,V*light,1)
   if(d){pos.push(...d);ix.push(i,i+2,i+3);uv.push(l,t);colors.push(R*light,G*light,V*light,1)}
 }
 function finish(name,limit=385){
   if(!pos.length)return
   const m=new B.Mesh(name,scene),d=new B.VertexData()
   d.positions=pos;d.colors=colors;d.uvs=uv;d.indices=ix;d.normals=[]
   B.VertexData.ComputeNormals(pos,ix,d.normals);d.applyToMesh(m)
   m.material=material;m.isPickable=false;m.receiveShadows=true;m.metadata={caster:false}
   m.freezeWorldMatrix()
   const sphere=m.getBoundingInfo().boundingSphere
   const x=sphere.centerWorld.x,z=sphere.centerWorld.z,span=sphere.radiusWorld
   stage.push({m,x,z,r2:(limit*(low?.72:1)+span)**2,s2:(76+span)**2})
   m.setEnabled(false);pos=[];ix=[];uv=[];colors=[]
 }
 function frame(X,Z,A=0,Y=g(X,Z)){
   const dx=cos(A),dz=sin(A)
   const P=(u,h,w)=>[X+u*dx+w*dz,Y+h,Z+u*dz-w*dx]
   const land=(u,w,off=0)=>{const p=P(u,0,w);p[1]=g(p[0],p[2])+off;return p}
   const rise=(u,w)=>land(u,w)[1]-Y
   function solid(u,w,width,depth){
     const [x,,z]=P(u,0,w),obj={x,z,c:dx,s:dz,w:width*.5,d:depth*.5}
     const r=hypot(width,depth)*.5+2
     for(let a=Math.floor((x-r)/24);a<=Math.floor((x+r)/24);a++)
       for(let b=Math.floor((z-r)/24);b<=Math.floor((z+r)/24);b++){
         const id=key(a,b);if(!colliders.has(id))colliders.set(id,[]);colliders.get(id).push(obj)
       }
   }
   function face(u,h,w,width,height,col,tile='solid',shade=.86){
     const a=u-width*.5,b=u+width*.5
     panel(P(a,h,w),P(b,h,w),P(b,h+height,w),P(a,h+height,w),col,tile,shade)
   }
   function box(u,h,w,width,height,depth,col,tile='solid',floor=false){
     const a=u-width/2,b=u+width/2,l=w-depth/2,r=w+depth/2,k=h+height
     const p=P(a,h,r),q=P(b,h,r),j=P(b,h,l),i=P(a,h,l),v=P(a,k,r),t=P(b,k,r),y=P(b,k,l),z=P(a,k,l)
     panel(p,q,t,v,col,tile);panel(j,i,z,y,col,tile)
     panel(i,p,v,z,col,tile);panel(q,j,y,t,col,tile)
     panel(v,t,y,z,col,'solid',1)
     if(floor)panel(i,j,q,p,col,'solid',.57,.57)
   }
   function beam(a,b,r,col){
     const u=b[0]-a[0],h=b[1]-a[1],w=b[2]-a[2],d=hypot(u,w),f=hypot(d,h)
     if(f<.00001)return
     const sx=d?w/d:1,sz=d?-u/d:0,H=d/f,U=h*sz/f,W=-h*sx/f
     const corner=(p,i,j)=>P(p[0]+r*(sx*i+U*j),p[1]+r*H*j,p[2]+r*(sz*i+W*j))
     const ring=p=>[corner(p,-1,-1),corner(p,1,-1),corner(p,1,1),corner(p,-1,1)]
     const la=ring(a),lb=ring(b)
     for(let j=0;j<4;j++){const k=(j+1)&3;panel(la[j],la[k],lb[k],lb[j],col)}
   }
   function roundPost(u,h,w,r,R,H,col,n=8){
     for(let i=0;i<n;i++){
       const a=i*tau/n,b=(i+1)*tau/n
       panel(P(u+r*sin(a),h,w+r*cos(a)),P(u+r*sin(b),h,w+r*cos(b)),
             P(u+R*sin(b),h+H,w+R*cos(b)),P(u+R*sin(a),h+H,w+R*cos(a)),col)
     }
   }
   function patch(u,w,W,D,col,tile='solid'){
     const a=u-W/2,b=u+W/2,l=w-D/2,r=w+D/2
     groundPath([P(a,0,l),P(b,0,l),P(b,0,r),P(a,0,r)],tile==='asphalt'?0x6a6b69:tile==='water'?0x3abacf:col)
   }
   function line(a,b,width,col){
     groundPath([P(a[0],0,a[1]),P(b[0],0,b[1])],col,width)
   }
   function lettering(u,w,W,D,text,bg,color,turn=0){
     const [x,,z]=P(u,0,w)
     record([[x,0,z]],max(W,D),[1,x,z,A+turn,W,D,text,css(bg),css(color)])
   }
   function badge(label,u,h,w,W,H,bg=dark,ink=milk,both=false){
     const slot=sign(label,bg,ink)
     box(u,h,w,W,H,.16,bg,'solid',true)
     face(u,h,w+.09,W,H,white,slot,1)
     if(both)panel(P(u+W/2,h,w-.09),P(u-W/2,h,w-.09),P(u-W/2,h+H,w-.09),P(u+W/2,h+H,w-.09),white,slot,1)
   }
   function flag(u,w,H=8){
     const h=rise(u,w)
     roundPost(u,h-.2,w,.105,.055,H,zinc)
     roundPost(u,h+H-.2,w,.135,.025,.23,gold)
     panel(P(u,h+H-1.71,w),P(u+2.5,h+H-1.9,w-.25),P(u+2.5,h+H-.44,w-.25),P(u,h+H-.28,w),white,'flag',.98)
     solid(u,w,.2,.2)
   }
   return {P,land,rise,solid,face,box,beam,roundPost,patch,line,lettering,badge,flag}
 }
 function marker(x,z,a,name,bg=green,ink=milk,W=5.1){
   const f=frame(x,z,a)
   f.solid(0,0,W+.44,.72)
   f.box(0,-.5,0,W+.6,.95,.9,0xac9278,'stone')
   for(const k of [-1,1]){
     f.box(k*(W+.24)/2,.16,0,.42,1.51,.6,0xb2785a,'brick')
     f.box(k*(W+.24)/2,1.67,0,.5,.12,.73,milk)
   }
   f.box(0,.43,0,W,1.16,.43,bg)
   f.badge(name,0,.65,.17,W, .81,bg,ink)
   f.box(0,1.57,0,W+.12,.09,.54,ink)
 }
 function asphalt(x,z,w,d,a=0,stalls=0){
   const f=frame(x,z,a)
   f.patch(0,0,w,d,white,'asphalt',.032,5)
   for(let i=-w*.5+2.1;i<w*.5;i+=4)ribbon([f.P(i,0,-d*.5+1.8),f.P(i,0,d*.5-1.8)],2.7,'asphalt')
   if(stalls)for(let j=0;j<stalls;j++){
     const v=d*((j+.5)/stalls-.5)
     f.line([-w*.44,v],[w*.44,v],.115,0xe6dfc5)
     for(let u=-w*.44;u<=w*.44;u+=2.9)f.line([u,v-5],[u,v+5],.105,0xe6dfc5)
   }
 }
 function lamp(x,z,height,a=0,sports=false){
   const f=frame(x,z,a)
   f.roundPost(0,-.24,0,.26,.096,height,steel)
   f.roundPost(0,-.2,0,.36,.33,.85,0x9e9990)
   f.box(0,height-.32,.2,sports?5.8:1.55,.23,.75,dark,'solid',true)
   if(sports){f.box(0,height-.46,.35,5.65,2,.26,dark);f.face(0,height-.39,.5,5.55,1.88,milk,'light')}
   else f.box(0,height-.36,.35,1.42,.06,.55,0xffefc7,'solid',true)
   f.solid(0,0,.48,.48)
 }
 // Non-residential facades. Coordinates in [u,h,w] increase to the
 // viewer's right, up and out from the wall respectively.
 function campus(id,style,facade,entrance,tint,accent,levels=1,doorWidth=9,special=null){
   const p=[],r=houses[id],H=districtHeights[id]
   for(let j=2;j<r.length;j+=2)p.push([r[j]/100,r[j+1]/100])
   const top=H+max(...p.map(q=>g(...q)))
   for(let j=0;j<p.length;j++){
     const [x,z]=p[j],[X,Z]=p[(j+1)%p.length],L=hypot(X-x,Z-z)
     if(L<.1)continue
     const A=atan2(Z-z,X-x),cx=(x+X)/2,cz=(z+Z)/2,b=g(cx,cz),T=top-b
     const f=frame(cx,cz,A,b),front=j===facade
     const count=ceil(L/5.6),step=L/count
     const hospital=style==='hospital',retail=style==='retail',industrial=style==='works',gym=style==='gym'
     const finish=hospital?'stone':retail?'siding':'brick'
     for(let k=0;k<count;k++){
       const u=(k+.5)*step-L*.5
       const extra=f.rise(u,0),foot=extra-2.4
       const floors=levels||1,pitch=(T-.54)/floors
       const ay=max(1,ceil((T-foot)/3.7))
       for(let n=0;n<ay;n++)f.face(u,foot+(T-foot)*n/ay,.045,step+.012,(T-foot)/ay+.008,tint,finish,n===0?.58:.95)
       f.face(u,foot,.058,step,2.91,hospital?0x9d9082:0x847869)
       if(step<1.1||retail&&(!front||L<12)||industrial&&(!front&&k%3!==1))continue
       for(let l=0;l<floors;l++){
         if(front&&l===0&&abs(u)<doorWidth*.5+step*.32)continue
         const y=gym?T-3.4:l*pitch+(hospital?1.0:1.12)
         const wh=gym?2.24:min(2.28,pitch-1.15)
         if(wh<.4)continue
         const ww=step*(industrial?.6:hospital?.67:gym?.54:.91)
         f.face(u,y-.12,.096,ww+.17,wh+.23,dark)
         const panes=max(1,round(ww/1.46))
         for(let w=0;w<panes;w++)f.face(u-ww*.5+ww*(w+.5)/panes,y,.108,ww/panes-.068,wh,white,'glass'+((w+l*2+k+j)%3),.91)
         f.box(u,y-.13,.156,ww+.22,.13,.17,hospital?zinc:milk)
         if(!low)f.face(u,y+wh-.47,.14,ww,.05,dark)
       }
       if(k>0&&(!front||abs(u-step*.5)>doorWidth*.5))f.box(u-step*.5,.25,.13,.19,T-.4,.26,hospital?zinc:tint)
     }
     f.box(0,T-.43,.13,L+.09,.38,.33,accent)
     f.box(0,T-.04,.04,L+.08,.17,.51,milk)
     if(front){
       const w=doorWidth,h=min(3.66,T-1.18)
       f.box(0,-.6,.19,w+.6,h+.68,.36,dark)
       const n=max(4,2*round(w/3.2))
       for(let k=0;k<n;k++){
         const u=w*((k+.5)/n-.5)
         f.face(u,.06,.4,w/n-.064,h-.14,white,'glass1')
         if(abs(u)<w/n){
           f.face(u,.83,.425,w/n-.055,.095,zinc)
           f.box(u-Math.sign(u)*(w/n*.5-.17),.72,.48,.062,.71,.075,zinc)
         }
       }
       if(id===1614){special(f,T,h,w,cx,cz,A);continue}
       f.box(0,h-.06,1.35,w+.96,.37,2.73,accent,'solid',true)
       f.box(0,h+.28,1.38,w+1.06,.092,2.82,milk)
       f.badge(entrance,0,h+.32,2.68,w+.64,.81,accent,milk)
       for(const k of [-1,1]){
         f.box(k*(w*.5+.14),-.35,2.45,.28,h+.32,.31,milk)
         f.solid(k*(w*.5+.14),2.45,.33,.33)
       }
       if(special)special(f,T,h,w,cx,cz,A)
     }
   }
   // Air handlers sit entirely inside each traced ring, including concave wings.
   let ac=0
   function inside(x,z){
     let ok=false
     for(let i=0,j=p.length-1;i<p.length;j=i++){
       const [a,b]=p[j],[c,d]=p[i]
       if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok
     }
     return ok
   }
   for(let i=0;i<p.length&&ac<5;i++){
     const [x,z]=p[i],[X,Z]=p[(i+1)%p.length],a=atan2(Z-z,X-x)
     if(hypot(X-x,Z-z)<17)continue
     const u=(x+X)/2-6*sin(a),v=(z+Z)/2+6*cos(a)
     if(![[-3,-3],[-3,3],[3,-3],[3,3]].every(([q,r])=>inside(u+q,v+r)))continue
     ac++
     const f=frame(u,v,a,top)
     f.box(0,0,0,4.1,.24,2.6,dark)
     f.box(0,.22,0,3.8,1.07,2.37,0xa9aeab)
     f.face(0,.28,1.2,3.56,.87,milk,'louver')
     for(let q of [-.95,.95])f.roundPost(q,1.29,0,.7,.7,.22,steel)
   }
 }

 makeChestnut({frame,finish,panel,g,houses,low})
 // Downtown lattice tower. The footprint was located from NAIP at Pine & Second.
 {
   const f=frame(157,-177),ivory=0xe1e0d1,n=low?24:40
   const pole=(j,h,r=6.35-h*.065)=>[r*sin(j*PI/3),h,r*cos(j*PI/3)]
   for(let j=0;j<6;j++){
     const [u,,w]=pole(j,0)
     f.solid(u,w,.98,.98);f.box(u,-.65,w,1.23,1.28,1.23,0xa7a398)
     f.beam(pole(j,.6),pole(j,25),.21,zinc)
     for(let y=1;y<=19;y+=6){
       f.beam(pole(j,y),pole(j+1,y),.092,steel)
       f.beam(pole(j,y),pole(j+1,y+6),.044,0x616c70)
       f.beam(pole(j+1,y),pole(j,y+6),.044,0x616c70)
     }
   }
   f.roundPost(0,-.45,0,.69,.69,22,zinc);f.solid(0,0,1.45,1.45)
   for(let h=0;h<24;h+=.52)f.beam([-.27,h,1.08],[.27,h,1.08],.028,steel)
   for(const u of [-.27,.27])f.box(u,0,1.08,.06,21.2,.06,steel)
   for(const [y,r,R,h,color] of [[20,.67,3.25,1.32,zinc],[21.32,3.25,4.58,1.61,ivory],[22.93,4.58,5.11,1.66,ivory],[24.59,5.11,5.35,.75,ivory],[25.34,5.35,5.35,7.8,ivory],[33.14,5.66,.34,2.61,0xbfc3bd],[35.75,.39,.39,.52,ivory],[36.27,.6,0,.34,steel],[36.61,.1,.1,.31,0xce302a]]){
     f.roundPost(0,y,0,r,R,h,color,n)
   }
   for(const y of [25.32,33.07])f.roundPost(0,y,0,5.54,5.54,.19,steel,n)
   f.roundPost(0,25.26,0,6.18,6.18,.12,steel,n)
   f.roundPost(0,25.39,0,6.18,4.7,.052,steel,n)
   for(let i=0;i<n;i++){
     const pt=(j,h)=>[6.1*sin(tau*j/n),h,6.1*cos(tau*j/n)]
     f.beam(pt(i,25.3),pt(i,26.35),.028,zinc)
     for(const h of [25.85,26.35])f.beam(pt(i,h),pt(i+1,h),.035,zinc)
   }
   const [l,b,r,t]=sign('C A N T O N',ivory,0x273234)
   for(const start of [-2.31,.83]){
     const pt=(i,y)=>f.P(5.38*sin(start+.18*i),y,5.38*cos(start+.18*i))
     for(let i=0;i<12;i++)panel(pt(i,28),pt(i+1,28),pt(i+1,30.68),pt(i,30.68),white,[l+i*(r-l)/12,b,l+(i+1)*(r-l)/12,t],1)
   }
   finish('East Pine · Canton water tower',770)
 }
 campus(3227,'hospital',8,'PARLIN-INGERSOLL LIBRARY',0xdfceb3,0x535047,1,12)
 marker(-337,92,0,'PUBLIC LIBRARY',0x2e474a,milk,4.2)
 finish('West Chestnut · Parlin-Ingersoll Public Library')

 campus(4483,'gym',12,'ALICE INGERSOLL GYMNASIUM',0xe4c5a1,purple,1,10,(f,T)=>{
   for(const s of [-1,1]){
     const u=s*10
     f.box(u,0,.6,1.28,T+.53,1.45,0xd9bea2,'stone')
     f.box(u,T+.53,.6,1.61,.29,1.68,milk)
   }
   f.face(0,5.1,.5,2.65,2.65,white,'seal')
 })
 finish('West Walnut · Alice Ingersoll Gymnasium')
 campus(2948,'hospital',24,'GRAHAM HOSPITAL',white,0x1c6070,4,12,(f,T)=>{
   f.badge('GRAHAM',0,T-2.43,.52,13,1.83,0x1c6070)
 })
 {
   // Curved curtain wall and drop-off at the Martin Avenue end of the complex.
   // South-facing surgery wing, facing the hospital parking area.
   const m=frame(-342,-431,.039)
   for(let i=-7;i<7;i++) {
     const point=(j,h)=>m.P(11.4*sin(j*.137),h,-5.6+11.4*cos(j*.137))
     for(let y=0;y<2;y++){
       for(const [a,b,col,t] of [[0,3.38,white,'glass0'],[3.38,3.7,zinc,'solid']])
         panel(point(i,y*3.7+a),point(i+1,y*3.7+a),point(i+1,y*3.7+b),point(i,y*3.7+b),col,t)
     }
     panel(point(i,7.4),point(i+1,7.4),point(i+1,8.06),point(i,8.06),milk)
     panel(point(i,8.06),point(i+1,8.06),m.P(0,8.06,-.45),null,0xb9bcb7)
     const u=11.4*sin(i*.137),w=-5.6+11.4*cos(i*.137)
     m.box(u,-.2,w,.105,7.77,.102,zinc)
     m.solid(u,w,1.58,1.58)
   }
   m.box(0,3.47,9.62,16.5,.49,10.24,milk,'solid',true)
   m.badge('EMERGENCY ENTRANCE',0,3.84,14.7,12.2,1.03,milk,0xb32d1c)
   m.badge('SURGERY CENTER',0,6.53,6,8.4,.84,0x205660)
   for(const k of [-1,1]){
     m.box(7.3*k,-.6,13.5,.66,4.2,.66,0xcfb8a1,'stone')
     m.solid(7.3*k,13.5,.71,.71)
   }
   // The helipad sits on the roof of the western wing.
   const roof=frame(-423.1,-374.9,0,-5.03+districtHeights[2948]+.22)
   roof.box(0,-.22,0,16.7,.25,15.3,0x807e76)
   roof.box(0,.04,0,5.1,.049,.86,milk)
   for(const u of [-2.37,2.37])roof.box(u,.04,0,.86,.057,6.2,milk)
   for(let i=0;i<32;i++){
     const p=(j,r)=>roof.P(r*sin(j*tau/32),.09,r*cos(j*tau/32))
     panel(p(i,6.2),p(i+1,6.2),p(i+1,5.8),p(i,5.8),0xe8bc46)
   }
   for(const u of [-7.7,7.7])for(const w of [-7.18,7.18])roof.roundPost(u,.065,w,.15,.11,.35,0xe04936)
   marker(-300,-354,north,'GRAHAM HOSPITAL',0x145569)
   marker(-287,-397,east,'EMERGENCY',0xac3022)
   asphalt(-465,-432,74,39,.032,2);asphalt(-374,-506,58,60,0,3)
   lamp(-451,-452,7.1);lamp(-398,-480,7.1)
 }
 finish('Graham Hospital · Walnut and Martin',498)


 campus(1614,'school',9,'CANTON HIGH SCHOOL',0xf3decb,0x463354,1,14,(f,T,h)=>{
   // The façade runs diagonally to Main. Bring the canopy right out to
   // the loop, with a continuous walkway through the landscaped median.
   const brass=0xe0b04c,trim=0x372d46
   f.box(0,h-.28,4.2,17.4,.43,8.53,0xb3aea3,'solid',true)
   f.box(0,h+.15,4.2,17.77,.22,8.84,milk)
   f.box(0,h+.32,8.41,17.74,1.48,.45,trim)
   f.badge('CANTON HIGH SCHOOL',0,h+.42,8.66,15.4,1.24,trim,milk)
   for(const y of [h+.32,h+1.76])f.box(0,y,8.73,17.87,.09,.18,brass)
   for(let i=-3;i<=3;i++){
     f.box(i*2.32,h-.34,4.2,.074,.085,8.07,steel)
     f.box(i*2.32,h-.39,5.04,.4,.08,1.41,0xffedca,'solid',true)
   }
   for(const u of [-7.71,7.71]){
     for(const w of [1.1,7.78]){
       f.box(u,-.47,w,.71,1.46,.78,0x916452,'brick')
       f.box(u,.99,w,.77,.14,.85,milk)
       f.box(u,1.13,w,.42,h-1.36,.48,trim)
       f.solid(u,w,.74,.78)
     }
   }
   f.box(0,3.12,.63,14.2,.22,.55,brass)
   f.box(0,4.1,.23,16.1,T-4.45,.29,0x34343a)
   for(let i=-4;i<=4;i++)f.face(i*1.72,4.45,.46,1.6,T-5.03,white,'glass0')
   for(const s of [-1,1]){
     for(let j=0;j<8;j++){
       const u=s*(12+j*5.62)
       f.box(u,3.9,.26,5.61,.18,.38,0xc2b5a1)
       f.face(u,4.22,.224,5.25,1.22,0x232d32)
       for(let k=-1;k<=1;k++)f.face(u+k*1.72,4.32,.254,1.6,1.02,white,'glass1')
       f.box(u,5.51,.23,5.5,.12,.37,0xb9af9e)
       if(j%2===0)f.box(u+2.69*s,-.86,.52,.58,T+.86,.66,milk,'brick')
     }
   }
   // All path ribbons are baked together. There is no separate polygon
   // above the sloped lawn that could separate into slabs at grazing angles.
   const draw=(pts,col,w)=>groundPath(pts.map(([u,v])=>f.P(u,0,v)),col,w)
   const loop=Array.from({length:97},(_,i)=>[2+18.35*cos(i*tau/96),21.4+8.06*sin(i*tau/96)])
   const approach=[[37,69],[35.3,59],[32,49],[27,39],[22,30],[20,25],[20.35,21]]
   const lot=[[28,41],[38,41.9],[51,40],[68,38],[88,37]]
   for(const [col,w] of [[0x7d7464,9.2],[0xc7c2b2,8.74],[0x656667,7.93],[0x71706e,7.2]]){
     for(const pts of [loop,approach,lot])draw(pts,col,w)
   }
   const lawn=[[-15.15,65.4],[-11.36,49],[-7.43,32],[-6.8,29.3]]
   for(const [col,w] of [[0x8c887a,3.63],[0xcac4b5,3.39]]){
     draw(lawn,col,w);draw([[-6.8,29.3],[-3.07,13.2]],col,w)
   }
   f.patch(0,5.35,17.9,10.7,0xc7c2b6)
   ribbon([f.P(-5,0,5.36),f.P(5,0,5.36)],5.36,'concrete')
   draw([[-52,4.1],[51,4.1]],0xc8c3b7,2.43)
   for(let i=-3;i<=3;i++){
     f.line([i*2.48,.28],[i*2.48,9.17],.056,0xa49b8b)
     f.line([i*.63-2.16,9.3],[i*.63-4.01,17.31],.31,0xe3dfd0)
     f.line([i*.63-5.46,23.5],[i*.63-7.24,31.21],.31,0xe3dfd0)
   }
   for(let i=1;i<6;i++)f.line([-8.88,i*1.73],[8.88,i*1.73],.047,0x998e80)
   // True three-dimensional flagstaffs with folded cloth profiles.
   for(const k of [-1,1]){
     const u=13.6*k,w=6.38,b=f.rise(u,w)
     f.roundPost(u,b-.12,w,.34,.34,.5,0x968b7e)
     f.roundPost(u,b,w,.109,.059,10.31,zinc)
     f.roundPost(u,b+10.31,w,.14,.04,.23,brass)
     f.solid(u,w,.44,.44)
     const [l,y,r,t]=tiles[k===1?'seal':'flag']
     const flag=(j,v)=>f.P(u+j*.372,b+10.08-v*1.92-.028*j+.057*sin(j*.9),w+.24*sin(j*1.28+v*.25))
     for(let i=0;i<8;i++)panel(flag(i,1),flag(i+1,1),flag(i+1,0),flag(i,0),white,[l+(r-l)*i/8,y,l+(r-l)*(i+1)/8,t],.89+.09*cos(i*1.28))
   }
   // The district uses the same foliage material and species as the town.
   const beds=new Batch(),trees=[]
   function bed(u,w,r,h,id){
     const [x,y,z]=f.land(u,w)
     for(let k=0;k<3;k++)beds.card(x,y-.12,z,r,h,u*3+w+k*PI/3,id,.94+.092*sin(5*u))
   }
   for(const s of [-1,1]){
     for(let i=0;i<30;i++){
       const u=s*(10+i*1.31),w=1.52+.34*sin(2*i)
       bed(u,w,2.37,1.13+.37*sin(i*8),0)
       bed(u,w+1.05,1.26,.54+.1*cos(i),i%2?2:3)
     }
     for(let i=0;i<8;i++)bed(8.26*s+.78*i*s,21.23+1.05*sin(i),1.66,.67+.13*sin(i*2),i%3?1:2)
   }
   for(const [u,w,H,id] of [[-36,22,10.1,0],[-26,39,11.9,1],[-29,62,8.4,2],[36,18,9,2],[43,29,8.94,0],[15,54,7.9,1],[48,59,9.3,0]]){
     const [x,y,z]=f.land(u,w)
     trees.push({x,z,h:H,id});f.solid(u,w,.45,.45)
     record([[x,0,z]],8,[2,x,z,H])
     for(let i=0;i<10;i++)bed(u+cos(i*.628)*1.27,w+sin(i*.628)*1.27,.85,.64,i%2?0:2)
   }
   grow(scene,g,trees,0,low,true)
   beds.build(scene,leafMat(scene,true),'Little Giants · planting beds',low?130:226)
   for(const [u,w] of [[-22,29],[23,14],[-25,11],[18,43],[-5,43]]){
     const [x,,z]=f.land(u,w),base=f.rise(u,w)
     lamp(x,z,5.47,.35)
     const side=u>0?-1:1
     f.box(u+.57*side,4.54+base,w,1.15,.072,.088,steel)
     f.face(u+.57*side,base+1.91,w+.04,1.07,2.57,purple)
     f.face(u+.57*side,base+3.05,w+.056,1.02,1.04,white,'seal')
     f.face(u+.57*side,base+2.19,w+.08,1.06,.13,gold)
     f.face(u+.57*side,base+2.37,w+.08,1.06,.044,milk)
   }
 })
 marker(-72,1351,west+.24,'LITTLE GIANTS',purple,gold,6.24)
 asphalt(24,1290,119,20,0,1)
 asphalt(166,1299,76,135,-.014,7)
 lamp(199,1262,9);lamp(134,1344,9)
 finish('North Main · Canton High School',495)

 campus(1478,'school',4,'INGERSOLL MIDDLE SCHOOL',0xe9dbc8,purple,1,12,(f)=>f.flag(11,11,9))
 marker(2104,501,0,'CHARLES D. INGERSOLL   •   1968',0x65402a,milk,7.12)
 asphalt(2041,665,52,61,0,3);asphalt(2162,515,43,32,0,1)
 finish('East Ash · Ingersoll Middle School')
 campus(1266,'school',5,'EASTVIEW ELEMENTARY',0xe9d1bd,0x3d5164,1,9)
 marker(1870,868,north,'EASTVIEW ELEMENTARY',0x30475f)
 asphalt(1972,795,44,58,0,3)
 finish('East Myrtle · Eastview Elementary')
 campus(706,'school',7,'WESTVIEW ELEMENTARY',white,0x513d69,1,9)
 marker(-1567,1179,north-.39,'WESTVIEW ELEMENTARY',0x403760)
 asphalt(-1587,1112,57,36,0,1);asphalt(-1510,1087,29,63,0,3)
 finish('West Old Vine · Westview Elementary')
 campus(3603,'school',0,'LINCOLN ELEMENTARY',0xe6ded4,0x483858,1,10)
 marker(-96,2372,west,'LINCOLN ELEMENTARY',purple)
 asphalt(-64,2397,11,57)
 finish('Lincoln Road · Lincoln Elementary')

 // Main Street commercial corridor.
 function towerSign(x,z,a,name,bg,ink,h,w){
   const f=frame(x,z,a)
   f.roundPost(0,-.5,0,.26,.16,h+1.7,steel)
   f.box(0,-.18,0,1.2,.95,1,0x897b70)
   f.solid(0,0,1.24,1.05)
   f.box(0,h+.1,0,w+.32,w/3.36,.44,steel)
   for(const s of [-1,1])f.badge(name,0,h+.22,s*.2,w,w/3.36-.22,bg,ink,true)
 }
 campus(5670,'retail',11,'Hy-Vee',0xe5d7c8,0xa62024,1,14,(f,T)=>{
   f.box(0,4.9,.53,20.2,4.8,1.1,0xad2725)
   f.badge('Hy-Vee',0,5.12,1.08,18.72,4.42,0xab2525,white)
   for(let u=-19;u<25;u+=1.5)if(abs(u)>8)f.box(u,-.39,2.8,.105,1.36,.11,0xffc32b)
 })
 towerSign(-13,1151,.275,'Hy-Vee',0xb62424,milk,6.8,5.82)
 asphalt(48,1155,97,65,-.025,3)
 for(let x of [6,71])lamp(x,1166,7.81)
 finish('Sycamore · Hy-Vee')
 campus(5157,'retail',2,'McDonald’s',0x8c7762,0x7d2325,1,7,(f,T)=>{
   f.box(0,T,.14,27,.72,.82,0x51493d)
   f.box(0,T+.66,.19,26.8,.16,1.09,gold)
 })
 towerSign(-3,1080,.06,'McDonald’s',0xb52d28,gold,5.37,4.73)
 asphalt(18,1069,38,42,0,2)
 finish('East Sycamore · McDonald’s')
 campus(2307,'retail',0,'Walmart',0xc8b79d,0x175497,1,16,(f,T)=>{
   f.box(0,4.3,.41,24.5,6.15,1.26,0x1c579b)
   f.badge('Walmart',0,5.3,1.06,21,4.51,0x195696,white)
   for(const s of [-1,1]){
     f.box(13.1*s,-.5,.5,2.85,T+2.06,2.2,0xceb091,'stone')
     f.box(13.1*s,T+1.56,.55,3.1,.33,2.6,milk)
   }
 })
 towerSign(-51,3955,.03,'Walmart',0x155793,white,7.5,7.68)
 asphalt(42,3972,91,127,0,6)
 for(const x of [3,69])for(const z of [3930,3974,4016])lamp(x,z,9.2)
 finish('North Main · Walmart',454)

 // Track, yard stripes, goalposts, press box, floodlights and seating follow
 // the axis of the OSM field, including the slight clockwise rotation.
 function oval(x,z,a,straight,radius,width){
   const f=frame(x,z,a),n=low?18:30
   const path=(r,col,w,lift)=>{
     for(const s of [-1,1]){
       f.line([-straight*.5,s*r],[straight*.5,s*r],w,col,lift)
       const v=i=>[s*(straight*.5+r*sin(PI*i/n)),r*cos(PI*i/n)]
       for(let i=0;i<n;i++)f.line(v(i),v(i+1),w,col,lift)
     }
   }
   path(radius-width*.5,0x585366,width+.03,.039)
   for(let i=0;i<=6;i+=low?2:1)path(radius-i*width/6,milk,.087,.073)
 }
 function goal(x,z,a){
   const f=frame(x,z,a)
   f.roundPost(0,-.2,0,.126,.126,3.25,gold,8)
   f.beam([-2.86,3.05,0],[2.86,3.05,0],.072,gold)
   for(const s of [-1,1])f.roundPost(2.82*s,3.05,0,.083,.05,6.08,gold,6)
   f.solid(0,0,.24,.24)
 }
 // Ron Fahnestock Field. The 2025 grass, painted lines and track form a
 // single display-list item in each intersected terrain tile. The field's
 // position and the two grandstands follow the aerial and local 3DEP data.
 {
   const a=-.0208,field=frame(307.3,1253.8,a)
   record([[311.8,0,1255.65]],96,[3])
   const violet=0x452367,bronze=0xdbc16b,alloy=0xc6cbca,night=0x273134
   for(const s of [-1,1]){
     // A 23 ft 4 in high school goal with the support behind the end line.
     const [X,,Z]=field.P(s*55.96,0,0),f=frame(X,Z,a-s*east)
     f.roundPost(0,-.162,0,.106,.106,2.7,white,8)
     f.roundPost(0,0,0,.201,.201,1.928,violet,8)
     f.face(0,.71,.205,.279,.35,white,'seal')
     for(let i=0;i<5;i++){
       const curve=j=>[0,2.473+.575*sin(j*PI/10),.587*(1-cos(j*PI/10))]
       f.beam(curve(i),curve(i+1),.083,white)
     }
     f.beam([0,3.048,.57],[0,3.048,1.11],.083,white)
     f.beam([-3.556,3.048,1.11],[3.556,3.048,1.11],.067,white)
     for(const t of [-1,1]){
       f.roundPost(t*3.556,3.048,1.11,.058,.042,6.102,white,6)
       f.face(t*3.556+.217,9.033,1.11,.442,.089,0xf49e3e)
       for(const u of [45.72,54.864]){
         const H=field.rise(s*u,t*24.402)
         field.box(s*u,H,t*24.402,.117,.469,.117,0xe76b21)
       }
     }
     f.solid(0,0,.451,.451)
   }
   // The home seats rise toward North Main's school grounds. The visitor
   // bleachers and their smaller camera booth stand across the south straight.
   function stands(x,z,angle,width,N,count,rise,step,home){
     const f=frame(x,z,angle)
     const high=.884+N*rise,back=N*step,bar=high+1.12
     const gates=home?[-16.8,-5.6,5.6,16.8]:[-11.93,0,11.93]
     // Continuous galvanized risers. The staircase gaps are left unseated.
     const surface=(u,v,h,b,c,w)=>{
       panel(f.P(u,h,b),f.P(v,h,b),f.P(v,h,w),f.P(u,h,w),c,'solid',.87,1)
     }
     const l=-width/2,r=width/2
     for(let i=0;i<N;i++){
       const h=.894+i*rise,j=-i*step
       surface(l,r,h,j,steel,j-step)
       f.face(0,h-rise,j,width,rise,0x879196)
       let left=l
       for(let gate of [...gates,r+.623]){
         const right=gate-.623
         surface(left,right,h+.228,j-.169,alloy,j-.425)
         f.face((left+right)/2,h+.148,j-.169,right-left,.081,alloy)
         left=gate+.623
       }
       if(!low||i%2===0)for(const gate of gates){
         surface(gate-.617,gate+.617,h+.018,j,0xc6bda7,j-step)
         f.face(gate,h-.063,j+.01,1.23,.086,bronze)
       }
     }
     f.box(0,-.37,-.09,width,.94,.32,home?0x965e43:0x786556,'brick')
     f.box(0,.547,.024,width,.131,.32,alloy)
     // Exposed edge stringers, braces, and front and back kick rails.
     for(let i=0;i<=count;i++){
       const t=width*(i/count-.5),h=f.rise(t,-back)
       f.box(t,h-.186,-back+.11,.142,bar-h+.19,.131,night)
       f.beam([t,.606,0],[t,high-rise-.076,-back],.093,night)
       if(!low||i%2===0)f.beam([t,.55,-back],[t,.829+N*rise*.55,-back*.54],.077,steel)
       if(i<count){
         const tt=t+width/count
         f.beam([t,.246,-back+.085],[tt,high-.43,-back+.085],.045,steel)
         if(!low)f.beam([tt,.246,-back+.085],[t,high-.43,-back+.085],.045,steel)
       }
       f.box(t,.551,.135,.069,1.375,.068,steel)
     }
     for(const y of [bar-.49,bar])f.box(0,y,-back+.11,width,.069,.075,steel)
     for(const y of [1.43,1.896])f.box(0,y,.135,width,.062,.07,alloy)
     for(const t of [l,r,...gates]){
       const A=[t,1.895,.04],B=[t,bar-.148,.217-back]
       f.beam(A,B,.029,alloy)
       if(t===l||t===r)f.beam([t,1.33,.04],[t,bar-.72,.217-back],.027,steel)
       for(let j=0;j<=4;j++){
         const y=1.894+(B[1]-1.894)*j/4,w=B[2]*j/4
         f.box(t,y-1.14,w,.07,1.146,.068,alloy)
       }
     }
     // Purple rail covers, gold school lettering and press-box support deck.
     const W=home?13.1:10.45
     f.badge(home?'CANTON • LITTLE GIANTS':'VISITORS',0,.768,.199,W,.976,violet,gold)
     f.solid(0,-back*.5,width,back+.25)
     if(home){
       for(const t of [-15.6,15.6]){
         f.face(t,.786,.19,.992,.992,white,'seal')
         f.box(t,high+.644,-back+.416,9.2,.42,.083,violet)
       }
     }
   }
   stands(307.44,1297.56,-.016,45.76,18,10,.322,.755,true)
   stands(304.75,1210.56,north-.016,36.84,10,8,.316,.718,false)
   // Elevations and stepped rear ledges come from P95 and median laser
   // returns over the seats. Mullion counts and interiors are interpretations.
   function booth(x,z,angle,L,h,D,base,n,home){
     const f=frame(x,z,angle),w=D/2
     const roof=base+h
     f.box(0,base-.313,0,L+.29,.33,D+.14,night,'solid',true)
     f.box(0,base,0,L,h,D,home?0xf1eede:0xbfc3c0,'siding')
     f.box(0,roof-.24,0,L+.506,.237,D+.468,violet,'solid',true)
     f.box(0,roof-.051,0,L+.56,.088,D+.482,alloy)
     for(let k=0;k<n;k++){
       const u=(k+.5-n*.5)*(L-1.02)/n,W=(L-1.02)/n,H=h-1.23
       f.face(u,base+.694,w+.028,W-.048,H+.117,night)
       f.face(u,base+.75,w+.055,W-.144,H,white,'glass'+(k%3))
       if(!low)f.face(u,base+.75+H*.65,w+.067,W-.144,.036,alloy)
     }
     f.box(0,base+.621,w+.065,L-.89,.116,.144,steel)
     if(home){
       f.badge('HOME OF THE LITTLE GIANTS',0,base-.222,w+.131,L-3.617,.843,violet,gold)
       f.badge('MEMORIAL STADIUM',0,base+.409,-w-.122,L-2.24,1.72,violet,milk,true)
       for(const s of [-1,1])f.face(s*(L*.5-1.177),base-.117,w+.23,.62,.62,white,'seal')
       for(let j=-2;j<=2;j++)f.box(j*4.513,base-.938,0,.157,.61,D+.43,steel)
     }
     for(const t of [-1,1]){
       const u=(L/2-.445)*t,v=-w+.316
       f.box(u,-.35,v,.203,base+.361,.216,night)
       for(let k=1;k<3;k++)f.beam([u,.42,-w+.313],[u,base-.14,w-.411*k],.062,steel)
       f.solid(u,v,.25,.25)
     }
   }
   booth(308.42,1312.39,-.016,23.88,3.106,4.417,7.612,13,true)
   booth(306.83,1200.72,north-.016,5.21,2.381,3.484,3.591,3,false)
   // The compact west board looks back toward the field. Nevco lists
   // 18.88 by 10.94 feet of active video area, flanked by fixed panels.
   {
     const f=frame(246.56,1266.68,east-.059)
     const W=18.88*.3048,H=10.94*.3048,center=3.47
     for(const t of [-1,1]){
       const u=t*3.592
       f.box(u,-.16,0,.226,7.83,.261,steel)
       f.box(u,-.085,0,.395,.392,.419,0xb3ab97)
       f.solid(u,0,.423,.424)
       f.box(t*3.672,center,0,1.508,H,.334,violet)
       f.face(t*3.672,center+.926,.195,1.34,1.34,white,'seal')
       f.face(t*3.672,center+.632,.202,1.39,.116,gold)
       f.face(t*3.672,center+2.531,.202,1.39,.108,gold)
     }
     f.box(0,center-.04,0,W+.14,H+.08,.384,night)
     f.face(0,center,.225,W,H,white,'scoreboard',1)
     f.badge('RON FAHNESTOCK FIELD',0,center-.835,.154,8.842,.782,violet,white,true)
     f.box(0,center+H+.045,.12,8.871,.093,.16,night)
     f.box(0,center+H+.416,.12,8.871,.073,.166,night)
     for(let j=-9;j<9;j++)f.beam([j*.49,center+H+.05,.12],[(j+1)*.49,center+H+.414,.12],.033,steel)
     f.badge('LITTLE GIANTS',0,center+H+.423,.163,7.677,.907,violet,gold,true)
   }
   // Four measured banks. The two home poles are farther apart than the
   // two visitor poles and all four head assemblies crest at about 24.4 m.
   for(const [x,z,b] of [[268.1,1306.82,0],[343.69,1306.4,0],[274.59,1205.75,north],[338.7,1204.35,north]]){
     const f=frame(x,z,b+a)
     f.roundPost(0,-.23,0,.229,.104,24.28,steel,8)
     f.roundPost(0,-.016,0,.319,.276,.806,0xb3aa9f,8)
     f.solid(0,0,.55,.55)
     for(const h of [22.41,23.12,23.82]){
       f.beam([-2.386,h,0],[2.386,h,0],.076,steel)
       for(let j=-3;j<=3;j++){
         const u=.706*j
         if(low)continue
         f.box(u,h-.13,.25,.61,.544,.493,night)
         f.face(u,h-.079,.504,.519,.433,0xf0edd9)
         f.face(u,h+.183,.508,.519,.176,0xcdcfc5)
       }
     }
     if(low)f.face(0,22.226,.304,4.84,2.135,white,'light')
     for(const t of [-1,1]){
       f.beam([0,20.065,0],[t*2.171,22.451,0],.064,steel)
       f.beam([t*2.173,22.456,0],[t*2.173,23.97,0],.047,steel)
       f.box(t*.263,.829,0,.267,.81,.383,0xb8b3a5)
     }
   }
   const spectators=frame(305.44,1196.43,north)
   spectators.flag(0,0,13.43)
   // Low aluminum sideline benches, wheeled water stations and yard cards.
   for(const s of [-1,1]){
     const b=frame(307.3,1253.8,s>0?a+north:a)
     for(const u of [-15.75,-7.12,7.12,15.75]){
       const w=-29.24,H=b.rise(u,w)
       b.box(u,H+.403,w,5.357,.092,.403,alloy)
       b.box(u,H+.711,w-.216,5.353,.26,.078,violet)
       for(let dx of [-2.08,0,2.08])b.box(u+dx,H-.089,w-.06,.095,.827,.161,steel)
       b.solid(u,w,5.357,.423)
     }
     const w=-28.42,H=b.rise(0,w)
     b.box(0,H+.767,w,1.89,.083,.621,steel)
     for(const t of [-1,1]){
       b.box(t*.8,H,w,.094,.812,.521,night)
       b.roundPost(t*.455,H+.85,w,.209,.241,.513,0xe07327,8)
       b.roundPost(t*.455,H+1.35,w,.246,.241,.082,white,8)
       b.box(t*.455,H+.888,w+.215,.055,.076,.131,milk)
     }
     b.solid(0,w,1.85,.651)
     for(let k=-4;k<=4;k++){
       const X=k*9.144,W=-25.42,h=b.rise(X,W)
       const [l,v,r,t]=sign(String(50-abs(k)*10),night,0xf0a744)
       const q=.392*(r-l),slot=[l+q,v,r-q,t]
       b.box(X,h,W,.54,.421,.223,night)
       b.face(X,h,W+.119,.528,.419,white,slot,1)
       panel(b.P(X+.264,h,W-.119),b.P(X-.264,h,W-.119),b.P(X-.264,h+.419,W-.119),b.P(X+.264,h+.419,W-.119),white,slot,1,1)
     }
   }
   // The small brick return behind the west end of the grandstand lies
   // within ring 791. Its footprint collision stays in the city index.
   const back=frame(278.54,1309.59,-.016)
   back.box(0,-.435,0,10.66,3.482,7.54,0xab7056,'brick')
   back.box(0,3.036,0,10.849,.211,7.694,0x656968)
   for(let x of [-2.85,2.75]){
     back.face(x,.01,3.795,1.246,2.23,violet)
     back.face(x,1.07,3.813,.995,.064,alloy)
     back.face(x,2.36,3.83,1.76,.27,0xddcc98)
   }
   marker(136,1232,west,'MEMORIAL STADIUM',purple,gold,6.7)
   finish('Memorial Stadium · Ron Fahnestock Field',508)
 }

 // Backstops, infield clay, coaching lines and foul poles. Local +u and -w
 // follow the baselines. Distances are adapted to each photographed diamond.
 function diamond(x,z,a,d,r){
   const f=frame(x,z,a),dirt=0xc59a72
   const k=d*1.52
   groundPath([f.P(0,0,0),...Array.from({length:17},(_,i)=>f.P(cos(i*PI/32)*k,0,-sin(i*PI/32)*k))],dirt)
   f.patch(d*.5,-d*.5,d*.8,d*.8,0x5a7f47,'solid',.086)
   for(const [u,w] of [[0,0],[d,0],[0,-d],[d,-d]])f.patch(u,w,.72,.72,milk,'solid',.139)
   for(let i=0;i<2;i++){
     const u=i?0:r,w=i?-r:0,h=f.rise(u,w)
     f.line([0,0],[u,w],.135,milk,.136)
     f.roundPost(u,h-.21,w,.084,.079,5.41,0xfbbb29,6)
     f.solid(u,w,.2,.2)
   }
   const points=[[-5,-8],[-5,1],[-1,5],[8,5]]
   for(let j=0;j<4;j++){
     const [u,v]=points[j]
     f.box(u,-.57,v,.11,4.67,.11,steel);f.solid(u,v,.14,.14)
     if(!j)continue
     const [A,C]=points[j-1]
     for(let h of [.23,1,2.34,3.93])f.beam([A,h,C],[u,h,v],.042,steel)
     for(let i=1;i<9;i++)f.beam([A+(u-A)*i/9,.23,C+(v-C)*i/9],[A+(u-A)*i/9,3.93,C+(v-C)*i/9],.019,steel)
   }
   if(!low)for(let i=0;i<18;i++){
     const u=cos((i+.5)*PI/36)*r,w=-sin((i+.5)*PI/36)*r
     f.box(u,f.rise(u,w)-.08,w,.07,2.1,.07,steel)
     if(i===0)continue
     const m=cos((i-.5)*PI/36)*r,n=-sin((i-.5)*PI/36)*r
     f.beam([m,f.rise(m,n)+2,n],[u,f.rise(u,w)+2,w],.058,0xe8bd48)
   }
 }
 marker(134,1084,west,'ATHLETIC PARK')
 finish('First Avenue · Athletic Park',381)
 diamond(481,1476,PI,18.3,48)
 diamond(481,1351,east,18.3,47)
 diamond(238,1456,west+.14,27.43,79)
 finish('Linden · school diamonds',330)
 oval(2076.5,791.5,east-.013,84.5,41.97,6.4)
 goal(2073,735,0);goal(2073,836,north)
 diamond(2150,780,0,18.3,62)
 finish('Ingersoll · athletics',368)

 function play(x,z,a=0){
   const f=frame(x,z,a)
   const red=0xb84b31,teal=0x276866
   for(const u of [-1,1])for(const w of [-1,1]){
     f.roundPost(u,-.3,w,.086,.086,3.41,teal,6)
     f.solid(u,w,.18,.18)
   }
   f.box(0,1.28,0,2.28,.2,2.25,gold)
   for(let i=0;i<4;i++){
     const end=j=>f.P(1.88*sin(PI*.5*j+.7854),3.07,1.88*cos(PI*.5*j+.7854))
     panel(end(i),end(i+1),f.P(0,4.14,0),null,red)
   }
   panel(f.P(-.48,.21,4.62),f.P(.48,.21,4.62),f.P(.48,1.47,1),f.P(-.48,1.47,1),gold)
   for(const k of [-1,1]){
     f.beam([k*.51,.37,4.6],[k*.51,1.67,1],.114,red)
     f.beam([k*.43,-.1,-2.11],[k*.43,2.12,-.95],.05,steel)
     f.beam([k*2.58+7.1,-.22,-.21],[k*2.58+7.1,2.64,.97],.091,teal)
     f.beam([k*2.58+7.1,-.22,2.35],[k*2.58+7.1,2.64,.97],.091,teal)
   }
   for(let i=1;i<6;i++)f.beam([-.39,i*.277,-2.11+.15*i],[.39,i*.277,-2.11+.15*i],.04,steel)
   f.beam([4.52,2.64,.97],[9.68,2.64,.97],.086,teal)
   for(const s of [-1,1]){
     const u=7.1+s*.93
     f.box(u,.55,1,.67,.075,.41,dark)
     for(const k of [-1,1])f.box(u+.325*k,.57,1,.027,2.07,.027,zinc)
   }
 }
 function shelter(x,z,a=0){
   const f=frame(x,z,a)
   for(const s of [-1,1]){
     for(const w of [-2,2]){
       f.box(s*3.41,-.34,w,.19,3.31,.2,0x71523d);f.solid(s*3.41,w,.23,.23)
     }
     panel(f.P(-4.2,2.89,2.86*s),f.P(4.2,2.89,2.86*s),f.P(4.2,4.16,0),f.P(-4.2,4.16,0),0x835446,'siding')
     f.box(0,2.72,s*2.06,7.91,.24,.29,0x654634)
     f.box(0,.43,s*.78,5.32,.12,.34,0x8b6b45)
     for(const k of [-1,1])f.box(k*2.19,-.23,s*.78,.12,.68,.16,dark)
   }
   f.box(0,.81,0,5.65,.13,.81,0x8d6944)
   for(const k of [-1,1])f.box(k*2.34,-.22,0,.24,1.1,.25,dark)
   f.solid(0,0,5.45,1.66)
 }
 campus(2565,'school',2,'DONALDSON COMMUNITY CENTER',0xf2dcc1,green,1,10)
 marker(-840,-473,east,'WALLACE PARK')
 play(-897,-503,.03);shelter(-858,-452,0)
 finish('Avenue D · Wallace Park')
 play(207,-825,-.54);shelter(127,-813);marker(121,-843,west,'SOUTH PARK')
 finish('South Park')
 for(const [x,z,name] of [[830,-411,'Anderson Park'],[-260,707,'John Dean Park'],[53,2434,'Lincoln School'],[1883,724,'Eastview School'],[-1520,990,'Westview School']]){
   play(x,z);finish(name+' · playground',229)
 }
 {
   campus(2946,'school',15,'BIG CREEK PARK',white,0x375d58,1,8)
   marker(-321,1329,north,'BIG CREEK POOL')
   // Two pool basins at the axes of the actual pool, with lane markers,
   // a raised flume and sunshades on the terrace.
   const f=frame(-300,1234,.772)
   f.patch(0,3,23,30,0xd8cab6)
   f.patch(0,3,13,23,white,'water',.082)
   for(let i=-2;i<3;i++)f.line([i*2.2,-7.5],[i*2.2,13.5],.102,milk,.136)
   for(let i=0;i<3;i++){
     const p=frame(-320-i*4,1235+i*7,.3)
     p.roundPost(0,-.28,0,.048,.048,2.88,steel)
     p.roundPost(0,2.36,0,1.6,0,.57,i%2?0xc8582b:0x3e83b7,10)
     p.box(0,.39,.05,1.8,.12,1.16,zinc)
     p.solid(0,.05,1.81,1.16)
   }
   const tube=frame(-316,1241)
   for(let i=0;i<20;i++){
     const p=(j,k)=>[5.72*cos(j*.21)+k*.53*cos(j*.21),4.57-j*.19,5.72*sin(j*.21)+k*.53*sin(j*.21)]
     const v=(j,k)=>tube.P(...p(j,k))
     panel(v(i,-1),v(i,1),v(i+1,1),v(i+1,-1),0x53c8d4)
     for(const s of [-1,1])tube.beam(p(i,s),p(i+1,s),.125,0x2988af)
     if(i%5===0){const [u,h,w]=p(i,0);tube.box(u,-.4,w,.21,h+.4,.21,zinc)}
   }
   finish('Big Creek · pool')
 }
 {
   marker(-756,1810,north,'BIG CREEK PARK')
   play(-738,1707);shelter(-822,1829,1.5)
   finish('Big Creek · picnic grounds')
 }
 {
   marker(-1120,2418,east-.36,'LAKELAND PARK')
   shelter(-1243,2270,.03);play(-1228,2253)
   const p=frame(-1494,2306,.31)
   p.box(0,-.4,14,2.6,.54,28,0x876948)
   for(let k=0;k<29;k++)p.box(0,.14,k,2.61,.06,.03,0x57402f)
   for(let i=0;i<8;i++)for(const s of [-1,1])p.box(s*1.31,-1.8,i*4,.14,2.89,.14,0x685036)
   for(const s of [-1,1])p.box(1.15*s,-.13,12,.12,1.51,.14,0x755442)
   p.box(0,.78,12,4.1,1.09,.2,green)
   p.badge('LAKELAND PARK',0,.91,12.1,3.93,.73,green,milk,true)
   finish('Lakeland · picnic grounds')
 }

 // Ingersoll Airport. Hangar lines and both runway headings are measured
 // approximately from the 2025 mosaic. The light aircraft is a static prop.
 function hangar(x,z,a,w,d,h,label=''){
   const f=frame(x,z,a),n=round(w/12)
   f.solid(0,0,w,d)
   f.box(0,-1,0,w,h+1,d,0xc7d2d5,'siding')
   for(const s of [1,-1]){
     const v=(u,H,r)=>f.P(u,H,r*s)
     panel(v(-w/2,h,d/2),v(w/2,h,d/2),v(w/2,h+1.61,0),v(-w/2,h+1.61,0),0xb6c2c3,'siding')
     panel(f.P(s*w/2,h,-d/2),f.P(s*w/2,h,d/2),f.P(s*w/2,h+1.61,0),null,0xc5cbcc)
     f.box(0,h-.35,s*d/2,w+.18,.41,.35,0x275479)
   }
   for(let i=0;i<n;i++){
     const u=w*((i+.5)/n-.5)
     f.face(u,-.42,d/2+.068,w/n-.42,h-.29,dark)
     f.face(u,-.36,d/2+.095,w/n-.7,h-.56,0xb0bdc6,'siding')
     for(const j of [-1,0,1])f.face(u+2.1*j,2.34,d/2+.124,1.8,.83,white,'glass1')
   }
   if(label)f.badge(label,0,h-1.64,d/2+.17,w*.91,1.22,0x194867)
 }
 function airplane(x,z,a,color){
   const f=frame(x,z,a)
   f.solid(0,.15,1.56,6.21)
   const nose=f.P(0,1.14,3.17)
   const cross=(y,w,r,h)=>Array.from({length:12},(_,i)=>f.P(sin(i*PI/6)*r,y+h*cos(i*PI/6),w))
   const rings=[cross(1.59,-4,.12,.14),cross(1.33,-1.3,.51,.42),cross(1.41,-.73,.59,.72),cross(1.45,.58,.58,.7),cross(1.21,1.6,.51,.42),cross(1.17,2.73,.44,.35)]
   for(let k=1;k<rings.length;k++)for(let j=0;j<12;j++){
     const n=(j+1)%12
     panel(rings[k-1][j],rings[k-1][n],rings[k][n],rings[k][j],k===3&&(j<2||j>9)||k===4&&(j<2||j>9)?0x263b44:j===3||j===8?color:milk)
     if(k===5)panel(rings[k][j],rings[k][n],nose,null,color)
   }
   for(const s of [-1,1]){
     f.box(s*2.71,2.04,0,5.55,.15,1.46,milk)
     f.box(s*5.5,2.04,0,.23,.15,1.43,color)
     f.box(s*.89,1.55,-3.55,1.84,.08,.79,milk)
     f.beam([s*.52,.86,.22],[s*3.55,2.05,.3],.041,zinc)
     f.beam([s*.31,.92,-.48],[s*1.18,.21,-.39],.052,zinc)
     f.box(s*1.18,.015,-.39,.21,.41,.39,dark)
   }
   panel(f.P(0,1.55,-4),f.P(0,1.58,-2.13),f.P(0,2.67,-3.67),f.P(0,2.67,-4.1),color)
   f.box(0,.1,2,.11,.89,.1,steel);f.box(0,.01,2,.17,.32,.31,dark)
   f.beam([-.62,.43,3.08],[.62,1.94,3.08],.064,dark)
 }
 hangar(-3647,1171,.764,81,14,5)
 hangar(-3647,1124,.764,81,14,5.04)
 hangar(-3667,1361,east-.02,78,13,5.12)
 hangar(-3631,1361,east-.02,78,13,5.12)
 hangar(-3652,1288,0,20,18,5.56,'INGERSOLL AIRPORT')
 marker(-3680,1228,west,'INGERSOLL AIRPORT',0x244960)
 airplane(-3567,1168,.29,0xb73e29);airplane(-3543,1247,west,0x235893)
 {
   const f=frame(-3491,1342)
   f.roundPost(0,-.31,0,.092,.056,6.19,zinc)
   f.solid(0,0,.29,.29)
   for(let i=0;i<6;i++){
     const v=(m,j)=>f.P(.48*m,5.7-.1*m+(.43-m*.041)*cos(j*PI/4),(.43-m*.041)*sin(j*PI/4))
     for(let j=0;j<8;j++)panel(v(i,j),v(i,j+1),v(i+1,j+1),v(i+1,j),i%2?milk:0xe16a1a)
   }
   lamp(-3614,1250,11);lamp(-3543,1135,10)
   finish('Ingersoll Airport · apron',485)
 }
 function numbers(x,z,a,label){
   const f=frame(x,z,a)
   for(const [i,n] of Array.from(label).entries()){
     const t=(label.length===1?0:i*7-3.5),segments=['abcedf','bc','abged','abgcd','fgbc','afgcd','afegcd','abc','abcdefg','abcdfg'][+n]
     for(const s of segments){
       const u=t+({a:0,b:2.2,c:2.2,d:0,e:-2.2,f:-2.2,g:0})[s]
       const w=({a:-6,b:-3,c:3,d:6,e:3,f:-3,g:0})[s],h=['a','d','g'].includes(s)
       f.patch(u,w,h?5.3:1.15,h?1.15:6.17,milk,'solid',.123)
     }
   }
   for(let i=0;i<6;i++)f.patch((i-2.5)*2.66,22,1.12,15,milk,'solid',.089)
 }
 numbers(-3328.78,701.2,-.0211,'36');finish('Runway 36',383)
 numbers(-3305.34,1812.17,PI-.0211,'18');finish('Runway 18',383)
 {
   const f=frame(-3468.84,1585.15,.00673)
   f.patch(0,0,1004,18.5,0x80827f,'solid',.036,7)
   for(const k of [1,-1])f.line([-501,k*8.88],[501,k*8.88],.29,milk)
   for(let i=-460;i<476;i+=30)f.line([i,0],[i+15,0],.32,milk)
   const t=frame(-3436,1400,.017)
   t.patch(0,0,11,365,0x8b8d87,'solid',.031,6)
   t.line([0,-180],[0,171],.19,0xf2c95f)
   numbers(-3935,1582,-east+.00673,'9');numbers(-3003,1588,east+.00673,'27')
   finish('Runway 9/27 · crosswind strip',445)
 }

 commit()
 let X=Infinity,Z=Infinity
 function update(x,z){
   if((x-X)**2+(z-Z)**2<16)return
   X=x;Z=z
   for(const q of stage){
     const d=(x-q.x)**2+(z-q.z)**2
     if(q.m.isEnabled()!==(d<q.r2))q.m.setEnabled(d<q.r2)
     q.m.metadata.caster=d<q.s2
   }
 }
 scene.onBeforeRenderObservable.add(()=>{
   const p=scene.activeCamera?.position
   if(p)update(p.x,p.z)
 })
 function blocked(x,z,r=.3){
   const chunk=colliders.get(key(Math.floor(x/24),Math.floor(z/24)))
   if(!chunk)return false
   for(const c of chunk){
     const dx=x-c.x,dz=z-c.z
     if(abs(dx*c.c+dz*c.s)<c.w+r && abs(dx*c.s-dz*c.c)<c.d+r)return true
   }
   return false
 }
 return {blocked,update}
}
