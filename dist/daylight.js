// Preserve detail in sunlit areas with a subtle shoulder, add a cool shadow
// grade, and sharpen only local luminance contrast. UI is composited later.
const B=BABYLON,C=B.Color3
export function daylight(scene,camera,sun,hemi,low,software){
 const engine=scene.getEngine()
 let mode=0
 const max=engine.getCaps()
 const useDepth=!scene.metadata?.automatic&&!low&&!software&&engine.webGLVersion>=2&&(max.textureFloatRender||max.textureHalfFloatRender)
 const depth=useDepth?scene.enableDepthRenderer(camera,false,true):null
 if(depth)depth.forceDepthWriteTransparentMeshes=false
 B.Effect.ShadersStore.cantonFinishPixelShader=`
 precision highp float;
 varying vec2 vUV;
 uniform sampler2D textureSampler;
 uniform vec2 stepUV;
 uniform float lens;
 uniform float mood;
 uniform float range;
 #ifdef LOCAL_OCCLUSION
 uniform sampler2D depthMap;
 float depth(vec2 p){return texture2D(depthMap,p).r*range;}
 float contact(vec2 d,float z,float r){
   float a=z-depth(vUV+d),b=z-depth(vUV-d);
   float k=smoothstep(r*.008,r*.25,min(a,b)+min(abs(a),abs(b)));
   return (1.-smoothstep(.26*r,1.95*r,min(abs(a),abs(b))))*
     (smoothstep(.02*r,.44*r,a+b)+.25*k);
 }
 #endif
 void main(){
   vec3 c=texture2D(textureSampler,vUV).rgb;
   vec2 p=stepUV*1.13;
   vec3 m=.25*(texture2D(textureSampler,vUV+p).rgb+texture2D(textureSampler,vUV-p).rgb+
     texture2D(textureSampler,vUV+vec2(p.x,-p.y)).rgb+texture2D(textureSampler,vUV+vec2(-p.x,p.y)).rgb);
   vec3 contrast=clamp(c-m,vec3(-.089),vec3(.089));
   c+=contrast*.50;
   #ifdef LOCAL_OCCLUSION
   if(lens>0.){
     float z=depth(vUV);
     float reach=clamp(.46/z,.002,.077);
     vec2 s=reach*vec2(stepUV.x/stepUV.y,1.);
     float f=(contact(s*vec2(1.,0.),z,.61)+contact(s*vec2(0.,1.),z,.61)+
       contact(s*vec2(.51,.51),z,.44)+contact(s*vec2(-.51,.51),z,.44)+
       contact(s*vec2(.26,.075),z,.16)+contact(s*vec2(-.075,.26),z,.16));
     c*=1.-.058*f*(1.-smoothstep(12.,42.,z));
   }
   #endif
   vec3 col=max(c,vec3(0));
   float luma=dot(col,vec3(.2126,.7152,.0722));
   col=mix(vec3(luma),col,.904);
   col=.48+1.113*(col-.48);
   col+=vec3(.008,.024,.041)*(1.-smoothstep(.06,.54,luma));
   col+=vec3(.018,.006,-.012)*smoothstep(.32,.92,luma);
   if(mood>.5&&mood<1.5){
     col*=vec3(1.055,.95,.825);col+=vec3(.055,.01,.007)*luma;
     col+=vec3(.10,.035,.015)*smoothstep(.61,.94,luma);
   }else if(mood>3.5){
     col=mix(vec3(luma),col,.97)*vec3(.9,.898,1.);
     col+=vec3(.08,.028,.004)*smoothstep(.5,.9,luma);
   }else if(mood>2.5){
     col=mix(vec3(luma),col,.76)*vec3(.82,.937,1.);
     col+=vec3(.019,.031,.041);
   }else if(mood>1.5){
     col=mix(vec3(luma),col,.68)*vec3(.92,.962,1.03);
   }
   vec2 r=(vUV-.5)*1.53;
   col*=1.-.087*pow(dot(r,r),1.8);
   gl_FragColor=vec4(mix(c,col,lens),1.);
 }`
 if(!scene.metadata?.fast){
 const pass=scene.metadata.effects=new B.PostProcess('Canton optics','cantonFinish',['stepUV','lens','range','mood'],depth?['depthMap']:null,1,camera,B.Texture.BILINEAR_SAMPLINGMODE,engine,false,depth?'#define LOCAL_OCCLUSION':'')
 if(!low&&!software&&engine.webGLVersion>=2)pass.samples=Math.min(max.maxMSAASamples||1,scene.metadata?.automatic?2:4)
 pass.onApply=fx=>{
   fx.setFloat2('stepUV',1/pass.width,1/pass.height)
   fx.setFloat('lens',camera.layerMask===2?0:1);fx.setFloat('mood',mode)
   fx.setFloat('range',camera.maxZ)
   if(depth)fx.setTexture('depthMap',depth.getDepthMap())
 }
 }
 const art=[
  [[1,.933,.826],1.24,[.845,.933,1],.69,[.738,.808,.875],1],
  [[1,.792,.572],1.24,[.745,.821,.98],.646,[.947,.756,.59],.99],
  [[.93,.957,1],.61,[.899,.942,1],.94,[.76,.804,.823],1.3],
  [[.74,.828,.925],.51,[.796,.887,1],.871,[.583,.65,.71],1.6],
  [[1,.539,.235],.831,[.552,.676,1],.78,[.696,.539,.505],1.34]
 ]
 function set(n){
   mode=n;scene.metadata??={};scene.metadata.lighting=n;scene.metadata.wet=n===3;scene.metadata.mood=n===4?1:Math.min(n,2)
   const [s,i,h,a,f,d]=art[n]
   sun.direction.set(.48,n===1?-.37:n===4?-.091:-.84,.33).normalize()
   sun.diffuse=new C(...s);sun.intensity=i;hemi.diffuse=new C(...h);hemi.intensity=a;scene.fogColor=new C(...f)
   scene.fogDensity=d*(low?.00465:.00306)
   sun.getShadowGenerator()?.setDarkness(n===2||n===3?.71:.22)
 }
 set(0)
 return set
}
