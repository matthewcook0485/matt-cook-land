// Seasonal presentation. The tree positions come from the game's actual
// canopy record and the authored park layout. Leaf species and timing vary.
import {trees} from './park-layout.js'
const B=BABYLON
const seed=(x,z)=>((Math.imul(Math.floor(x*31),668265263)^Math.imul(Math.floor(z*53),374761393))>>>0)
export function seasonalLeaves(shader){
 return shader.replace('#define CUSTOM_FRAGMENT_BEGIN','uniform float october;')
 .replace('#define CUSTOM_FRAGMENT_UPDATE_DIFFUSE',`
 #ifdef DIFFUSE
 if(october>.5){
   vec3 old=baseColor.rgb;
   float green=smoothstep(-.015,.061,old.g-old.b)*smoothstep(-.092,.018,old.g-old.r);
   vec3 p=vPositionW;
   float variety=sin(p.x*.207+p.z*.089)+.65*cos(p.z*.35-p.x*.197)+.16*sin(p.y*1.6+p.z*3.);
   float grade=smoothstep(-1.41,.91,variety);
   vec3 autumn=mix(vec3(1.50,.44,.14),vec3(1.48,1.09,.28),grade);
   autumn=mix(autumn,vec3(1.12,1.04,.36),smoothstep(.72,1.52,variety));
   float wash=clamp(.19*old.r+.83*old.g+.03*old.b,0.,1.);
   baseColor.rgb=mix(old,autumn*wash,green*(.96-.53*smoothstep(1.31,1.7,variety)));
 }
 #endif`)
}
// Full geometry for a curled blade, with a lighter vein and stalk. One draw
// per neighborhood. Only leaves still in flight use the time-dependent branch.
const vert=`
precision highp float;
attribute vec3 position;
attribute vec4 color;
attribute vec2 uv;
attribute vec3 normal;
uniform mat4 viewProjection;
uniform vec3 eye;
uniform float seasonTime;
varying vec4 paint;
void main(){
  float speed=uv.y;
  vec3 p=position;
  float a=uv.x;
  float fall=0.;
  float cover=1.;
  if(speed>0.){
    float clock=seasonTime*speed+a;
    float t=fract(clock*.104);
    fall=(1.-t)*5.86;
    float u=clock*2.58;
    a+=.51*clock+.65*sin(u*.81);
    p+=vec3((t-.41)*2.85+.51*cos(u),fall+.13*sin(u*1.76),.67*t+.42*sin(u*.82));
    cover=smoothstep(0.,.14,t)*(1.-smoothstep(.9,.997,t));
  }
  vec3 v=normal;
  float tilt=speed>0.?1.51*sin(seasonTime*speed*3.36+a):0.;
  vec3 r=vec3(v.x,v.y*cos(tilt)-v.z*sin(tilt),v.z*cos(tilt)+v.y*sin(tilt));
  float dist=distance(eye,p);
  float amount=1.-smoothstep(16.,32.,dist);
  p+=vec3(r.x*cos(a)+r.z*sin(a),r.y,r.z*cos(a)-r.x*sin(a))*amount*cover;
  paint=vec4(color.rgb*(.95+.15*cos(tilt)),1.);
  gl_Position=viewProjection*vec4(p,1.);
}`
const frag=`precision mediump float;varying vec4 paint;void main(){gl_FragColor=paint;}`
export function foliage(scene,terrain,low){
 let material,mesh=null,X=1e6,Z=1e6
 const perimeter=[[-.06,-.63],[-.26,-.32],[-.67,-.29],[-.51,-.04],[-.88,.36],[-.38,.3],[-.42,.58],[-.21,.49],[0,1],[.25,.43],[.42,.62],[.34,.24],[.82,.38],[.58,-.02],[.68,-.28],[.23,-.29],[.05,-.63],[.024,-.97],[-.031,-.97]]
 const palette=[[.62,.204,.076],[.76,.401,.091],[.94,.586,.067],[.81,.284,.065],[.56,.265,.081],[.88,.716,.158]]
 function rebuild(x,z){
   if(!material){
     material=new B.ShaderMaterial('Spoon River • October',scene,{vertexSource:vert,fragmentSource:frag},{attributes:['position','color','uv','normal'],uniforms:['viewProjection','eye','seasonTime']})
     material.backFaceCulling=false
   }
   const positions=[],uvs=[],colors=[],indices=[],normals=[]
   const near=[...terrain.localCanopy(x,z),...trees.map(([x,z])=>({x,z}))]
    .filter(t=>(x-t.x)**2+(z-t.z)**2<42**2).sort((a,b)=>((x-a.x)**2+(z-a.z)**2)-((x-b.x)**2+(z-b.z)**2)).slice(0,low?15:26)
   for(const t of near){
     let k=seed(t.x,t.z)
     const rnd=()=>((k=(Math.imul(1664525,k)+1013904223)>>>0)/4294967296)
     for(let j=0;j<(low?18:37);j++){
       const a=rnd()*Math.PI*2,r=.77+5.67*rnd()
       const u=t.x+Math.sin(a)*r,v=t.z+Math.cos(a)*r
       const air=j<(low?2:4),speed=air?.74+.5*rnd():0,rot=rnd()*6.283,size=.049+rnd()*.058
       const y=terrain.ground(u,v)+(u>-14&&u<17&&v>-42&&v<38?.062:.024)
       const [red,g,b]=palette[Math.floor(rnd()*palette.length)],tone=.75+.22*rnd()
       const base=positions.length/3
       const pt=(x,h,z,m)=>{
         positions.push(u,y,v);uvs.push(rot,speed);normals.push(x*size,h*size,z*size)
         const q=tone*m
         colors.push(q*red,q*g,q*b,1)
       }
       pt(0,.005,-.12,1.13)
       let n=0
       for(const [dx,dz] of perimeter){
         pt(dx,.1*Math.abs(dx)+.085*dz*dz,dz,dx<0?.85:1.02)
         indices.push(base,base+1+n,base+1+((n+1)%perimeter.length));n++
       }
     }
   }
   mesh?.dispose(false,false);mesh=null
   if(!indices.length)return
   mesh=new B.Mesh('Windfall',scene);const d=new B.VertexData()
   Object.assign(d,{positions,uvs,normals,indices,colors});d.applyToMesh(mesh)
   mesh.isPickable=false;mesh.material=material;mesh.layerMask=1;mesh.alwaysSelectAsActiveMesh=true;mesh.freezeWorldMatrix()
 }
 return (time,x,z,active)=>{
   if(!active){if(mesh){mesh.dispose(false,false);mesh=null};X=1e6;return}
   if((X-x)**2+(Z-z)**2>121){X=x;Z=z;rebuild(x,z)}
   material?.setFloat('seasonTime',time).setVector3('eye',scene.activeCamera.position)
 }
}
