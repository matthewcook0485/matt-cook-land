import {groundField,grade} from './course.js'
import {plazaLight} from './fast-material.js'
import {garden} from './ecology.js'
import {parkDetails} from './square.js'
import {parkCenter} from './park-center.js'
import {parkProps} from './park-props.js'
import {parkItems,trees} from './park-layout.js'
import {parkRoad} from './park-road.js'
const B=BABYLON,{abs,PI,sin,cos}=Math
function plaza(scene,ground,low){
 const positions=[],indices=[],normals=[],uvs=[]
 // Clip the same ten-metre terrain triangles at the exact garden edges.
 // All decals follow the original interpolation. No cracks or buried paths.
 function clip(points,axis,sign,edge){
   const out=[]
   for(let i=0;i<points.length;i++){
     const a=points[i],b=points[(i+1)%points.length]
     const da=(a[axis]-edge)*sign,db=(b[axis]-edge)*sign
     if(da>=0)out.push(a)
     if(da*db<0){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}
   }
   return out
 }
 for(let x=-20;x<20;x+=10)for(let z=40;z>-42;z-=10){
   const a=[x,z],b=[x,z-10],c=[x+10,z],d=[x+10,z-10]
   for(const poly of [[a,b,c],[c,b,d]])for(const [l,r,u,v] of [[-14,17,-42,35],[-6,10,35,38]]){
     let shape=clip(clip(clip(clip(poly,0,1,l),0,-1,r),1,1,u),1,-1,v)
     if(shape.length<3)continue
     const k=positions.length/3
     for(const [X,Z] of shape){
       positions.push(X,ground(X,Z)+.04,Z);normals.push(0,1,0);uvs.push((X+14)/32,(Z+42)/80)
     }
     for(let i=1;i+1<shape.length;i++){
       const [[u,v]]=shape,[A,C]=shape[i],[D,E]=shape[i+1]
       if((A-u)*(E-v)-(C-v)*(D-u)>.00001)indices.push(k,k+i,k+i+1)
     }
   }
 }
 const vd=new B.VertexData()
 Object.assign(vd,{positions,indices,normals,uvs})
 const slab=new B.Mesh('Jones Park • exposed aggregate and lawn',scene)
 vd.applyToMesh(slab);slab.isPickable=false;slab.freezeWorldMatrix()
 const m=slab.material=new B.StandardMaterial('Public square • Jones Park',scene)
 m.specularColor=new B.Color3(.025,.026,.027)
 m.backFaceCulling=false
 function map(path){
  const tex=new B.Texture(scene.metadata?.fast?'lite-'+path:path,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=scene.metadata?.fast?2:low?4:12
  return tex
 }
 m.diffuseTexture=map('plaza.webp')
 const shade=map('plaza-shadow.webp')
 if(scene.metadata?.fast){
   slab.material=plazaLight(scene,m.diffuseTexture,shade)
   m.dispose(false,false)
   slab.addLODLevel(240,null)
   return
 }
 const field=groundField(scene)
 const s=B.Effect.ShadersStore,key='JonesParkAggregate'
 s[key+'VertexShader']=s.defaultVertexShader
 s[key+'PixelShader']=s.defaultPixelShader.replace('#define CUSTOM_FRAGMENT_BEGIN','uniform sampler2D groundCourse; uniform sampler2D canopy; uniform float penumbra;')
 .replace('#define CUSTOM_FRAGMENT_UPDATE_DIFFUSE',`
  vec2 garden=vec2((vPositionW.x+14.)/32.,(vPositionW.z+42.)/80.);
  ${grade(false,true)}
  float treeMask=texture2D(canopy,garden).r;
  baseColor.rgb*=1.-treeMask*penumbra*vec3(.553,.505,.41);
  `)
 m.customShaderNameResolve=(n,u,b,t)=>{t.push('canopy','groundCourse');u.push('penumbra');return key}
 m.onBindObservable.add(()=>{
  const eff=m.getEffect()
  if(field.isReady())eff.setTexture('groundCourse',field)
  if(shade.isReady())eff.setTexture('canopy',shade)
  eff.setFloat('penumbra',(scene.metadata?.mood===2?.34:1)*(low?.94:.38))
 })
 slab.receiveShadows=true;slab.addLODLevel(240,null)
}
function stage(scene,ground){
 const P=[],N=[],I=[],C=[],X=1.7,Z=30.64,H=ground(X,Z)
 function add(x,y,z,k){P.push(x,y,z);C.push((k>>16)/255,(k>>8&255)/255,(k&255)/255,1)}
 const arc=(a,r,h,k)=>add(X+cos(a)*r,H+h,Z+sin(a)*r,k)
 for(let j=0;j<48;j++){
  const a=PI*j/48,b=PI*(j+1)/48
  for(let [R,r,h,y,c] of [[0,6.16,.19,.19,0xcbc1aa],[6.16,6.16,.19,-.36,0x89725c],[6.16,6.36,.59,.59,0xc8b7a0],[6.16,6.16,.59,.19,0x784631],[6.36,6.36,-.42,.59,0x653829]]){
   const n=P.length/3;arc(a,R,h,c);arc(b,R,h,c);arc(b,r,y,c);arc(a,r,y,c)
   I.push(n,n+1,n+2,n,n+2,n+3)
  }
 }
 const k=P.length/3;for(let i of [-1,1])for(let y of [-.16,.19])add(X+6.16*i,H+y,Z,0xa29480)
 I.push(k,k+1,k+2,k+2,k+1,k+3)
 B.VertexData.ComputeNormals(P,I,N)
 const mesh=new B.Mesh('North performance apron',scene),vd=new B.VertexData()
 Object.assign(vd,{positions:P,indices:I,normals:N,colors:C});vd.applyToMesh(mesh)
 const m=mesh.material=new B.StandardMaterial('Stage stone',scene)
 m.backFaceCulling=false;m.twoSidedLighting=true;m.specularColor=B.Color3.Black()
 mesh.receiveShadows=true;mesh.isPickable=false;mesh.addLODLevel(160,null)
 return (x,z)=>z>=Z&&Math.hypot(x-X,z-Z)<6.16?H+.19:null
}
export function parkCollision(details,center,props,roads){
 return (x,z,r=.34)=>{
  if(abs(x)>52+r||abs(z)>80+r)return false
  if(roads?.blocked?.(x,z,r))return true
  if(x< -15-r||x>18+r||z< -42-r||z>40+r)return false
  if(details.blocked(x,z,r)||center?.blocked(x,z,r)||props?.blocked(x,z,r))return true
  if(z>30.64&&abs(Math.hypot(x-1.7,z-30.64)-6.24)<r+.18)return true
  if(abs(x-1.66)<1.52+r&&abs(z+18.43)<3.97+r)return true
  for(const [u,v,h] of trees)if((u-x)**2+(v-z)**2<(.27*h+r)**2)return true
  return false
 }
}
export async function makePark(scene,ground,low) {
 plaza(scene,ground,low)
 const terrace=stage(scene,ground)
 const center=parkCenter(scene,ground,low,{x:1.7,z:4.2,rotation:0,paving:.04})
 const street=parkRoad(scene,ground,low)
 const assets=parkProps(scene,ground,low)
 for(const [k,x,z,h,banner] of parkItems){
   if(k==='Lantern')assets.lamp(x,z,h,banner)
   else assets[k.toLowerCase()]?.(x,z,h)
 }
 const props=assets.finish()
 garden(scene,ground,low)
 const details=parkDetails(scene,ground,low)
 return {blocked:parkCollision(details,center,props,street),
   surface:(x,z)=>Math.abs(x-1.7)<7?center.surface(x,z)??terrace(x,z):null,
   update(t,a){details.update(t);center.update?.(t,a)}}
}
