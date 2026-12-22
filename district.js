import {selectProperty,putProperty,walnut} from './properties.js'
import * as T from 'three'
import {inside,gridIndex} from './geo.js'
const cube=new T.BoxGeometry(),leaf=new T.DodecahedronGeometry(1),cyl=new T.CylinderGeometry(.65,1,1,7)
export function district(rows,y,kit,detail,park,level){
 const group=new T.Group(),shadows=[],solids=[],vertices=[],colors=[],batches=new Map()
 function batch(g,x,z){
 let key=g.uuid+'_'+Math.floor(x/48)+'_'+Math.floor(z/48)
 if(!batches.has(key))batches.set(key,{g,list:[]})
 return batches.get(key).list
 }
 function instance(g,c,x,h,z,w,d,l,angle=0){
 let list=batch(g,x,z)
 let mat=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w,d,l)).setPosition(x,h,z)
 list.push([mat,new T.Color(c)])}
 function stamp(obj,x,h,z,a){
 let world=new T.Matrix4().makeRotationY(a).setPosition(x,h,z)
 obj.updateMatrixWorld()
 obj.traverse(o=>{if(o.isMesh){
 const list=batch(o.geometry,x,z)
 list.push([world.clone().multiply(o.matrixWorld),o.material.color])
 }})}
 function quad(a,b,c,d,col){
 let color=new T.Color(col)
 for(let p of (a[0]===d[0]&&a[1]===d[1]&&a[2]===d[2]?[a,b,c]:[a,b,c,c,d,a])){vertices.push(...p);colors.push(...color.toArray())}}
 function shadowQuad(a,b,c,d){
 for(let [x,z] of [a,b,c,c,d,a])shadows.push(x,y(x,z)+.058,z)
 }
 function trunk(x,z,r){
 solids.push([[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]])}
 function tree(x,z,r){
 trunk(x,z,.19)
 for(let i=0;i<8;i++){
 const q=t=>[x+r*(1.28+Math.sin(t*.7854)),z+r*(-.88+Math.cos(t*.7854))]
 shadowQuad([x+1.28*r,z-.88*r],q(i),q(i+1),[x+1.28*r,z-.88*r])}
 let h=y(x,z)
 instance(cyl,0x584438,x,h+r,z,.25,2*r,.25)
 for(let [i,j,k] of [[0,0,1],[.5,-.3,.74],[-.4,.32,.78]])instance(leaf,k===1?0x608540:0x789843,x+i*r,h+(1.5+k)*r,z+j*r,r*k,r*k*1.15,r*k,x)
 }
 for(let row of rows){
 if(row[0]==='t'){if(detail)tree(row[1],row[2],Math.min(5.8,row[3]/3.5));continue}
 if(row[0]==='r'){
 let [,w,[a,b],[c,d]]=row,ang=Math.atan2(a-c,b-d),u=Math.cos(ang),v=-Math.sin(ang)
 function strip(offset,width,rise,col){
 const pt=(x,z,o,e)=>[x+o*u-e*v,y(x,z)+rise,z+o*v+e*u]
 let i=offset-width/2,j=i+width
 quad(pt(a,b,i,.46),pt(a,b,j,.46),pt(c,d,j,-.46),pt(c,d,i,-.46),col)}
 strip(0,w,.17,w<3?0xd1c6af:0x55585b)
 if(w>=6){
 for(let [X,Z] of [[a,b]]){
 let h=y(X,Z)+.171
 for(let j=0;j<6;j++){
 const q=t=>[X+Math.cos(t*Math.PI/3)*w/2,h,Z+Math.sin(t*Math.PI/3)*w/2]
 quad([X,h,Z],q(j),q(j+1),[X,h,Z],0x55585b)
 }}

 for(let s of [-1,1]){
 strip(s*(w/2+.78),1.56,.13,0xc6beaa)
 strip(s*(w/2+.09),.19,.16,0xe5dfc9)
 if(w>8)strip(s*.13,.09,.19,0xe1b44c)}
 if(detail&&Math.abs(Math.sin(a*43+b*7))<.13){
 let x=a+u*(w/2+2.2),z=b+v*(w/2+2.2)
 if(Math.cos(b)>0){trunk(x,z,.11);stamp(kit.streetlight,x,y(x,z),z,0)}else tree(x,z,2.3)
 }}
 continue}
 let [,id,ring,height,type,label,target]=row,p=ring.slice(0,-1)
 if(p.length<3)continue
 let seed=Array.from(id).reduce((n,k)=>(31*n+k.charCodeAt(0))>>>0,3)
 const home=['house','residential','detached','apartments','garage','shed'].includes(type)
 let bottom=Math.max(...p.map(([x,z])=>y(x,z))),H=height|| (home?4+seed%3:7+seed%4),roof=bottom+H
 const custom=level==='canton'?selectProperty(row,kit.properties):null
 if(detail)for(let j=1;j<ring.length;j++){
 let A=ring[j-1],B=ring[j],proj=([x,z])=>[x+H*.57,z-H*.39]
 if((B[0]-A[0])*.39+(B[1]-A[1])*.57>0)shadowQuad(A,B,proj(B),proj(A))
 }
 if(custom){
 putProperty(group,custom,bottom);solids.push(ring)
 let [x,z]=custom.anchor
 let [start,end,width]=id==='737430690'?[26.7,39,11.1]:id==='1084554284'?[12.2,17.1,19]:[9,16,40]
 let point=(u,v,h=.107)=>[x+u,y(x+u,z+v)+h,z+v]
 for(let u=start;u<end;u+=1.6)for(let v=-width/2;v<width/2;v+=1.6){
  let U=Math.min(end,u+1.6),V=Math.min(width/2,v+1.6)
  quad(point(u,v),point(U,v),point(U,V),point(u,V),id==='1278681714'?0x9d6751:0xc7bba5)}
 if(id==='737430690'){
  solids.push([[-42.3,-32.2],[-41.57,-32.2],[-41.57,-21.2],[-42.3,-21.2],[-42.3,-32.2]])
  for(let d of [-2.1,2.1])trunk(x+27.6,z+d,.62)
  for(let u of [29.8,31.1,32.4])for(let v of [-1.4,0,1.4]){
   const q=i=>point(u+(i%2?.19:.45)*Math.sin(i*Math.PI/5),v+(i%2?.19:.45)*Math.cos(i*Math.PI/5),.134)
   for(let k=0;k<10;k++)quad(point(u,v,.134),q(k),q(k+1),point(u,v,.134),0x453c37)}
 }
 if(id==='1084554284'){
  for(let side of [-1,1]){
   instance(cube,0x32221b,x+12.96,bottom+1.35,z+side*.82,.21,2.7,1.52)
   instance(cube,0x586778,x+13.09,bottom+1.57,z+side*.82,.08,1.83,1.2)
   for(let i=0;i<5;i++)instance(leaf,0x52632f,x+13.7,bottom+.47,z+side*(4+i*1.21),.78,.57,.8,i)
  }
 }
 continue
 }
 const style=walnut[id]||[null,[0x3d5552,0x615455,0x425365,0x7a4c3b][seed%4],.46+.13*(seed%4),seed%3]
 const wall=style[0]??(home?[0xf0debf,0xa5b9bd,0xc5b8a6,0xa97962,0xe0e1cd][seed%5]:[0xab6045,0x884337,0xc8936c,0xbda882][seed%4])
 let face=-1,best=Infinity
 const sides=p.map(([x,z],i)=>{
 let [u,v]=ring[i+1],a=(x+u)/2,b=(z+v)/2,len=Math.hypot(x-u,z-v),ang=Math.atan2(z-v,u-x),dist=Math.hypot(a-target[0],b-target[1])
 if(len>3&&dist<best){face=i;best=dist}
 return {x,z,u,v,a,b,len,ang}})
 const pitch=home&&p.length===4&&H<10
 let peak=pitch?Math.min(2.6,H*.34):0
 roof-=peak*.65
 const top=([x,z])=>[x,roof,z]
 for(let [i,j,k] of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(...v)),[]))quad(top(p[i]),top(p[j]),top(p[k]),top(p[i]),0x544f4a)
 let axis=pitch&&sides[1].len<sides[0].len?1:0
 for(let [i,{x,z,u,v,a,b,len,ang}] of sides.entries()){
 quad([x,bottom-4,z],[u,bottom-4,v],[u,roof,v],[x,roof,z],wall)
 if(pitch&&i%2===axis){
 let mid=[a,roof+peak,b],o=sides[(i+2)%4]
 quad([x,roof,z],[u,roof,v],mid,[x,roof,z],wall)
 quad([u,roof,v],[o.x,roof,o.z],[o.a,roof+peak,o.b],mid,style[1])}
 if(!detail||len<2)continue
 let normal=inside(a+.15*Math.sin(ang),b+.15*Math.cos(ang),ring)?-1:1
 function loc(t,r){return [a+t*Math.cos(ang)+normal*r*Math.sin(ang),b-t*Math.sin(ang)+normal*r*Math.cos(ang)]}
 function box(t,r,h,w,d,l,color){let [X,Z]=loc(t,r);instance(cube,color,X,bottom+h,Z,w,d,l,ang)}
 if(home&&i===face&&len>4){
 if(seed%3!==0)box(-len*.34,-1.38,roof-bottom-.34,.7,3.17,.8,0x93563d)
 if(style[3]!==0)for(let j=.48;j<roof-bottom-.3;j+=.34)box(0,.025,j,len,.036,.06,0x968d78)
 }
 if(type==='industrial'&&len>11){
 box(0,.14,1.05,len,2.1,.34,0x8c8678)
 box(0,.16,roof-bottom-.24,len,.38,.46,0x404b4b)
 let bays=Math.max(1,Math.floor(len/8))
 for(let j=0;j<bays;j++){
 let t=len*((j+.5)/bays-.5)
 box(t-3.5,.18,(roof-bottom)/2,.24,roof-bottom,.28,0x625347)
 if(i===face||j%3===0){
 box(t,.25,2.1,4.74,4.2,.22,0x343332)
 box(t,.41,2,4.32,4,.16,0xa7a499)
 for(let k=1;k<=6;k++)box(t,.51,k*.55,4.27,.053,.045,0x686660)
 box(t,.62,4.33,5.22,.28,1.7,0x40576a)
 }else box(t,.23,3.65,5.1,1.1,.2,0x455763)
 }
 continue}
 let floors=Math.max(1,Math.floor((roof-bottom+.65)/3.25)),n=Math.min(24,Math.floor(len/3.1))
 box(0,.07,roof-bottom-.18,len,.27,.26,home?0xfff1d8:0xdac29e)
 for(let f=0;f<floors;f++)for(let j=0;j<n;j++){
 let t=((j+.5)/n-.5)*len
 if(i===face&&!f&&j===Math.floor(n/2)){
 box(t,.09,1.18,1.3,2.36,.17,0x49362b)
 box(t,.2,1.63,.83,.81,.04,0x77929a)
 if(home&&best>6){
 let W=Math.min(8,Math.max(2.5,len*style[2])),T=Math.max(-len/2+W/2,Math.min(len/2-W/2,t)),paint=0xf3ebd8
 box(T,1.15,.27,W,.54,2.3,0x837665)
 box(T,1.16,2.86,W+.38,.24,2.62,style[1])
 box(T,2.39,2.7,W+.28,.23,.15,paint)
 for(let side of [-1,1]){
 let R=T+side*(W/2-.21)
 box(R,2.11,1.58,.17,2.34,.17,paint)
 box(R,2.11,.85,.42,.8,.43,style[3]===1?0x9a5741:paint)
 let span=Math.abs(R-t)-.82
 if(span>.55){
 box(R-side*span/2,2.11,1.25,span,.12,.13,paint)
 for(let q=.2;q<span;q+=.32)box(R-side*q,2.11,.86,.058,.74,.058,paint)}
 }
 box(t,2.63,.19,1.72,.37,.64,0xb3a287)
 if(style[3]===2&&H>4.5){box(T,1.04,3.32,2.25,.85,1.36,wall);box(T,1.76,3.31,1.56,.56,.09,0x375563);box(T,1.14,3.8,2.5,.2,1.72,style[1])}
 }
 }else if(home||f){let [X,Z]=loc(t,.1);if(f===0)stamp(kit.sash,X,bottom+1.75,Z,ang);else{box(t,.08,1.7+f*3.35,1.5,1.85,.13,0xe8d4ad);box(t,.16,1.7+f*3.35,1.27,1.58,.12,0x374e60)}}
 else box(t,.13,1.46,len/n*.85,2.25,.2,0x344955)
 }
 if(i===face&&best<35&&best>5){
 let [X,Z]=loc(0,.1),[tx,tz]=target
 let dx=tx-X,dz=tz-Z,D=Math.hypot(dx,dz),width=home?1.25:Math.min(30,len),end=Math.max(0,D-4)
 let across=(d,s)=>{let xx=X+(d*dx-s*dz)/D,zz=Z+(d*dz+s*dx)/D;return [xx,y(xx,zz)+.068,zz]}
 for(let d=0;d<end;d+=2.5){
 let u=Math.min(d+2.5,end),w=width/2
 quad(across(d,-w),across(d,w),across(u,w),across(u,-w),home?0xc2b79e:0xbeb7aa)}
 }
 if(!home&&i===face){
 for(let j=1;j<n;j++)box((j/n-.5)*len,.17,1.3,.24,2.6,.31,0xdac19b)
 box(0,.18,.32,len,.32,.32,0x987f69)


 box(0,.64,2.9,len,.37,1.4,seed%2?0x28594e:0xa7362b)
 if(label){
 let can=document.createElement('canvas');can.width=512;can.height=80;let ctx=can.getContext('2d')
 ctx.fillStyle='#273d40';ctx.fillRect(0,0,512,80);ctx.fillStyle='#fff4cc';ctx.textAlign='center';ctx.font='bold 47px serif';ctx.fillText(label.toUpperCase(),256,56,485)
 let tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace
 let sign=new T.Mesh(new T.PlaneGeometry(Math.min(9,len),1.28),new T.MeshBasicMaterial({map:tex}))
 let [X,Z]=loc(0,.23);sign.position.set(X,bottom+3.88,Z);sign.rotation.y=ang+(normal<0?Math.PI:0);group.add(sign)
 }}
 }
 solids.push(ring)
 }
 if(park){
 for(let x of [-5,5])for(let z of [-29,29]){
 instance(cube,0x754931,x,y(x,z)+.33,z,2,.64,1)
 for(let i=-3;i<=3;i++)instance(leaf,i%2?0xf0bf3f:0x913527,x+i*.25,y(x,z)+.77,z,.26,.26,.37)}

 stamp(kit.pavilion,0,y(0,0),0,0)
 for(let z of [-29,-15,14,26])for(let x of [-9,9])tree(x,z,3.6)
 for(let x of [-4,4])for(let z of [-22,22])stamp(kit.streetlight,x,y(x,z),z,0)
 for(let z of [-24,-12,12,24])for(let x of [-3,3]){
 let h=y(x,z);instance(cube,0x975634,x,h+.54,z,.65,.14,2)
 instance(cube,0x975634,x+Math.sign(x)*.27,h+.86,z,.12,.54,2)
 for(let j of [-.72,.72])instance(cube,0x293934,x,h+.28,z+j,.5,.55,.08)}
 instance(cyl,0x193731,0,y(0,31)+2.2,31,.19,4.4,.19)
 instance(leaf,0x1e423f,0,y(0,31)+4.3,31,.91,.91,.31,0)
 instance(leaf,0xffedc6,0,y(0,31)+4.3,31,.74,.74,.34,0)
 for(let z=-36;z<37;z+=3)instance(cube,0xe6cba9,0,y(0,z)+.07,z,3,.12,3.01)
 }
 if(shadows.length){
 const shade=new T.BufferGeometry()
 shade.setAttribute('position',new T.Float32BufferAttribute(shadows,3))
 let mesh=new T.Mesh(shade,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,color:0x223347,opacity:.19}))
 mesh.userData.shade=true;group.add(mesh)
 }
 let geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals()
 let mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 group.add(new T.Mesh(geom,mat))
 let base=new T.MeshLambertMaterial()
 for(let {g,list} of batches.values()){
 let mesh=new T.InstancedMesh(g,base,list.length)
 list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 mesh.computeBoundingSphere();group.add(mesh)}
 return {group,hit:gridIndex(solids),detail,cull(x,z){
 for(let o of group.children)if(o.isInstancedMesh){
 let {center:c,radius:r}=o.boundingSphere
 o.visible=(c.x-x)**2+(c.z-z)**2<(58+r)**2}
 },dispose(){group.removeFromParent();geom.dispose();mat.dispose();base.dispose();group.children.forEach(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.shade){o.material.dispose();o.geometry.dispose()}if(o.material.map){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}})}}
}
