import {bake} from './bake.js'
import {palette} from './geometry.js'
import {labelTexture,finish,groundOcclusion} from './finish.js'
import {showReel} from './show.js'

// One draw batch per surface finish. Diffuse and specular light are evaluated
// in the room grid, so the same material can be reused across every object.
const vertexSource=`
 precision highp float;
 attribute vec3 position;
 attribute vec3 normal;
 attribute vec4 color;
 attribute vec2 uv;
 uniform mat4 worldViewProjection;
 varying vec3 point;
 varying vec3 N;
 varying vec3 ink;
 varying vec2 st;
 void main(){
    point=position;
    N=normal;
    ink=color.rgb;
    st=uv;
    gl_Position=worldViewProjection*vec4(position,1.);
 }`
const fragmentSource=`
 precision highp float;
 varying vec3 point;
 varying vec3 N;
 varying vec3 ink;
 varying vec2 st;
 uniform vec3 eye;
 uniform vec3 extent;
 #ifdef LIGHT_GRID
 uniform sampler2D irradiance;
 uniform sampler2D incoming;
 vec2 atlas(vec2 coord,float level){
   vec2 t=vec2(mod(level,8.),floor(level/8.));
   return (t*vec2(64.,96.)+clamp(coord,0.,1.)*vec2(63.,95.)+.5)/vec2(512.,384.);
 }
 #else
 uniform vec4 lamps[16];
 uniform vec4 bulbs[16];
 #endif
 uniform vec4 finishInfo;
 uniform vec2 freq;
 uniform sampler2D surface;
 uniform sampler2D shade;
 uniform float base;
 void main(){
   float shine=finishInfo.x;
   float lit=finishInfo.y;
   float glaze=finishInfo.z;
   float label=finishInfo.w;
   vec3 albedo=texture2D(surface,st*freq).rgb*ink*mix(1.518,1.,label);
   vec3 view=normalize(eye-point);
   vec3 norm=normalize(N);
   if(dot(norm,view)<0.)norm=-norm;
   vec2 coord=vec2(point.x/extent.x+.5,point.z/extent.z);
   float floorAO=mix(texture2D(shade,coord).r,1.,smoothstep(0.,.74,point.y));
   vec3 gaps=vec3(extent.x*.5-abs(point.x),min(point.y,extent.y-point.y),min(point.z,extent.z-point.z));
   float edge=1.-.205*dot(exp(-4.*max(gaps,vec3(0.))),1.-abs(norm));
   vec3 ambient=vec3(1.,.955,.93)*(base+norm.y*.062);
   vec3 diff=vec3(0.);
   vec3 spec=vec3(0.);
   #ifdef LIGHT_GRID
   float h=clamp(point.y/extent.y,0.,1.)*31.;
   vec2 p0=atlas(coord,floor(h)),p1=atlas(coord,min(31.,floor(h)+1.));
   vec3 flux=4.25*mix(texture2D(irradiance,p0).rgb,texture2D(irradiance,p1).rgb,fract(h));
   vec3 ray=(mix(texture2D(incoming,p0).rgb,texture2D(incoming,p1).rgb,fract(h))*255.-128.)/126.;
   float strength=min(1.,length(ray));
   diff=flux*(.148+.57*max(0.,dot(norm,ray))+.16*(1.-strength));
   vec3 hv=normalize(view+ray/max(.01,strength));
   float hi=max(0.,dot(norm,hv));
   spec=flux*strength*(.114*pow(hi,12.)+.92*pow(hi,84.));
   #else
   for(int j=0;j<16;j++){
     vec3 L=lamps[j].xyz-point;
     float r2=dot(L,L)+.014;
     float k=max(0.,1.-r2*lamps[j].w);
     vec3 Le=L*inversesqrt(r2);
     float nl=max(dot(norm,Le),0.);
     vec3 energy=bulbs[j].rgb*(bulbs[j].w*k*k/(1.+r2*.115));
     diff+=energy*(.148+.57*nl);
     float highlight=max(dot(norm,normalize(Le+view)),0.);
     spec+=energy*(.114*pow(highlight,12.)+.92*pow(highlight,84.));
   }
   #endif
   vec3 light=ambient+diff/(1.+diff*.39);
   vec3 result=albedo*(light*edge*floorAO)+shine*spec;
   if(glaze>.5){
      vec3 rd=reflect(-view,norm);
      float sky=smoothstep(-.19,.44,rd.y);
      vec3 glass=mix(vec3(.42,.51,.54),vec3(.91,.966,1.),sky);
      float strip=pow(max(0.,cos((rd.x+rd.z+rd.y*.35)*16.)),12.);
      result=mix(result,glass*albedo,.68)+strip*.048+.05*(1.-abs(dot(norm,view)));
   }
   if(label>.5)result=mix(result,albedo,.47);
   result=mix(result,albedo,lit);
   gl_FragColor=vec4(result,1.);
 }`
const shiny={metal:.8,marble:.34,tile:.14,wood:.103,walnut:.157,glass:.63,glazed:.17,hex:.105}
const period={wood:[1/3.6,1/1.44],walnut:[.48,.9],brick:[.67,.86],tile:[.78,.78],glazed:[.66667,.794],hex:[.78125,.45105],stone:[.68,.68],fabric:[2,2],carpet:[.95,.95]}
export function roomScene(engine,plan,slug,efficient=false){
 const B=BABYLON,scene=new B.Scene(engine),V=B.Vector3
 const {width,height,depth}=plan.room
 scene.skipPointerMovePicking=true
 scene.clearColor=new B.Color4(.07,.052,.036,1)
 const camera=new B.FreeCamera('Indoor eyes',new V(0,1.65,1),scene)
 camera.minZ=.036;camera.maxZ=190;camera.inputs.clear()
 const lamp=new Float32Array(64),bulb=new Float32Array(64)
 const lights=plan.lights.slice().sort((a,b)=>b.radius*b.power-a.radius*a.power).slice(0,16)
 lights.forEach(({x,y,z,radius,power,rgb},i)=>{
    lamp.set([x,y,z,1/(radius*radius)],i*4);bulb.set([...rgb,power],i*4)
 })
 const ambient=groundOcclusion(scene,plan)
 const grid=efficient?bake(scene,plan.room,lights):null
 let show
 for(const [kind,g] of plan.groups){
   const given=kind.startsWith('sign'),projector=kind==='screen'
   if(!given&&!projector&&!palette.includes(kind))throw Error('Unknown finish '+kind)
   const texture=given?labelTexture(scene,plan.labels[+kind.slice(4)]):projector?(show=showReel(scene)).texture:finish(scene,kind)
   if(efficient)texture.anisotropicFilteringLevel=1
   const m=new B.ShaderMaterial('Indoor '+kind,scene,{vertexSource,fragmentSource},{
     attributes:['position','normal','uv','color'],
     uniforms:['worldViewProjection','eye','extent','lamps','bulbs','finishInfo','freq','base'],
     defines:grid?['#define LIGHT_GRID']:[],
     samplers:grid?['surface','shade','irradiance','incoming']:['surface','shade']
   })
   m.backFaceCulling=false
   m.setTexture('surface',texture);m.setTexture('shade',ambient)
   m.setVector3('extent',new V(width,height,depth))
   if(grid){m.setTexture('irradiance',grid[0]);m.setTexture('incoming',grid[1])}
   else {m.setArray4('lamps',lamp);m.setArray4('bulbs',bulb)}
   m.setFloat('base',slug==='majestic'?.536:.657)
   m.setVector2('freq',new B.Vector2(...(period[kind]||[1,1])))
   m.setVector4('finishInfo',new B.Vector4(shiny[kind]||.016,projector||kind==='glow'?1:0,kind==='glass'?1:0,given||projector?1:0))
   m.setVector3('eye',camera.position)
   const mesh=new B.Mesh('Inside '+slug+' · '+kind,scene)
   const data=new B.VertexData()
   for(const key of ['positions','normals','colors','uvs','indices'])data[key]=g[key]
   data.applyToMesh(mesh)
   mesh.material=m;mesh.isPickable=false;mesh.freezeWorldMatrix()
 }
 // When watching head-on in the aisle or row 7, the entire screen is
 // visible. Composite only the moving film over the stationary room on
 // low-power devices. Restore the depth-tested surface on the next turn.
 let overlay=null
 if(efficient&&show&&typeof document!=='undefined'&&show.canvas?.style){
   overlay=show.canvas
   overlay.style.cssText='pointer-events:none;position:fixed;z-index:1'
   overlay.setAttribute('aria-hidden','true');overlay.hidden=true
   document.body.append(overlay)
 }
 let prev=null,ready=false
 const force=()=>{prev=null;ready=false}
 const restore=engine.onContextRestoredObservable.add(force)
 const resize=engine.onResizeObservable.add(force)
 return {
  scene,show,render(p,dt){
   const stationary=ready&&prev&&prev.x===p.x&&prev.z===p.z&&prev.pitch===p.pitch&&prev.yaw===p.yaw&&p.pace<.005&&prev.pace<.005
   const composite=!!(overlay&&stationary&&show.playing&&p.yaw===0&&p.pitch===0&&(p.seated||(p.z>4.45&&p.z<6&&Math.abs(p.x)<.64)))
   const changed=show?.animate(Math.min(1,Math.max(dt,engine.getDeltaTime()/1000)),!composite)
   if(composite){
     if(overlay.hidden){
       const [x,y,z,w,h]=plan.room.projection
       const rect=engine.getRenderingCanvas().getBoundingClientRect()
       const scale=rect.height/(2*Math.tan(camera.fov*.5)*(z-p.z))
       Object.assign(overlay.style,{
         left:(rect.left+rect.width*.5+(x-w/2-p.x)*scale)+'px',top:(rect.top+rect.height*.5-(y+h/2-camera.position.y)*scale)+'px',
         width:w*scale+'px',height:h*scale+'px'
       })
       overlay.hidden=false
     }
     return false
   }
   if(overlay&&!overlay.hidden){
     overlay.hidden=true;show.texture.update(true)
   }else if(stationary&&!changed)return false
   prev={...p}
   const ratio=engine.getAspectRatio(camera)
   camera.fov=Math.min(1.68,Math.max(1.04,2*Math.atan(1.015/ratio)))
   camera.position.set(p.x,p.seated?1.302:1.648+Math.sin(p.stride*8.8)*p.pace*.006,p.z)
   camera.rotation.set(p.pitch,p.yaw,0)
   scene.render()
   if(!ready)ready=scene.isReady()
   return true
  },
  dispose(){overlay?.remove();engine.onResizeObservable.remove(resize);engine.onContextRestoredObservable.remove(restore);scene.dispose()}
 }
}
