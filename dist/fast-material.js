import {groundField,grade} from './course.js'
// Performance profile. Lighting and distance haze are interpolated from the
// corners of each static architectural face. Keep both texture coordinate sets.
const vs=`
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
attribute vec2 uv;
uniform mat4 worldViewProjection;
uniform vec3 eye, key, sunlight, skylight;
varying vec2 tex;
varying vec3 tint, lit, sheen;
varying float haze;
void main(){
 gl_Position=worldViewProjection*vec4(position,1.);
 float h=clamp(.5+.5*normal.y,0.,1.);
 float facing=max(0.,dot(normal,key));
 lit=mix(vec3(.43,.41,.39),skylight,h)+sunlight*facing;
 tex=uv;tint=color.rgb;
 vec3 offset=eye-position;
 sheen=vec3(0.);
 // Only the three glass tiles of the facade atlas. Estimate the reflection
 // direction at a pane's corners. The baked blinds and trim remain visible.
 if(uv.x<.75&&uv.y>.625&&uv.y<.8125&&color.b>=0.){
    vec3 ray=normalize(offset);
    float angle=1.-abs(dot(ray,normal));
    vec3 r=reflect(-ray,normal);
    vec3 light=mix(vec3(.15,.21,.18),skylight,smoothstep(.08,.25,r.y));
    sheen=light*(.092+.28*angle*angle);
 }
 haze=1.-exp(-.000139*dot(offset,offset));
}`
const fs=`
precision highp float;
uniform sampler2D atlas, roofs;
uniform vec3 air;
varying vec2 tex;
varying vec3 tint, lit, sheen;
varying float haze;
void main(){
 vec3 c=texture2D(atlas,tex).rgb;
 if(tint.b<0.)c*=texture2D(roofs,tint.rg).rgb*(-tint.b);
 else c*=tint;
 c=clamp((c*lit-.4)*1.05+.4+sheen,0.,1.);
 gl_FragColor=vec4(mix(c,air,haze),1.);
}`
export function lightArchitecture(scene,materials,roofs){
 const B=BABYLON
 const mat=new B.ShaderMaterial('Canton · daylight',scene,{vertexSource:vs,fragmentSource:fs},{
  attributes:['position','normal','color','uv'],
  uniforms:['worldViewProjection','eye','key','sunlight','skylight','air'],samplers:['atlas','roofs']
 })
 mat.setTexture('atlas',materials);mat.setTexture('roofs',roofs?.texture||materials)
 const options=[
  [[-.47,.82,-.32],[1.06,.969,.832],[.746,.81,.912]],
  [[-.691,.533,-.475],[1.07,.751,.44],[.66,.695,.836]],
  [[-.47,.82,-.32],[.45,.47,.52],[.855,.88,.91]]
 ].map(row=>row.map(p=>new B.Vector3(...p)))
 scene.onBeforeRenderObservable.add(()=>{
   const [sun,tone,sky]=options[scene.metadata?.mood||0]
   mat.setVector3('eye',scene.activeCamera.position).setVector3('key',sun).setVector3('sunlight',tone).setVector3('skylight',sky).setColor3('air',scene.fogColor)
 })
 return mat
}

// Opaque downtown surfaces in Performance use the same day and weather
// lights, with diffuse radiance and distance haze evaluated at each corner.
export function squareLight(scene,atlas,label='Square',sheet=-1){
 const B=BABYLON
 const material=new B.ShaderMaterial(label,scene,{vertexSource:`
 precision highp float;
 attribute vec3 position;
 attribute vec3 normal;
 attribute vec4 color;
 attribute vec2 uv;
 uniform mat4 worldViewProjection;
 uniform vec3 eye, sun, warm, top, ground;
 uniform float density;
 varying vec2 vUV;
 varying vec3 shade;
 varying float fog;
 void main(){
   gl_Position=worldViewProjection*vec4(position,1.);
   vec3 radiance=mix(ground,top,clamp(.5+.5*normal.y,0.,1.));
   radiance+=warm*max(dot(normal,sun),0.);
   vec3 v=eye-position;
   ${sheet===2?`
   if(uv.x<.5&&uv.y>.188&&uv.y<.5){
     // Backlit curved Majestic fascia and its pale lettering.
     radiance=max(radiance,vec3(1.10,1.07,1.014));
   }` : ''}
   ${sheet===1||sheet===2?`
   if(${sheet===1?'uv.x>.25&&uv.y>.75':'uv.x>.375&&uv.x<.625&&uv.y>.5'}){
      vec3 r=normalize(v);
      float f=1.-abs(dot(r,normal));
      radiance+=top*(.10+.32*f*f);
   }` : ''}
   shade=color.rgb*radiance;
   fog=exp(-dot(v,v)*density);
   vUV=uv;
 }`,fragmentSource:`
 precision highp float;
 uniform vec3 air;
 uniform sampler2D palette;
 varying vec2 vUV;
 varying vec3 shade;
 varying float fog;
 void main(){
   vec3 s=texture2D(palette,vUV).rgb*shade;
   gl_FragColor=vec4(mix(air,max(vec3(0.),1.04*s-.012),fog),1.);
 }`},{attributes:['position','normal','color','uv'],uniforms:['worldViewProjection','eye','sun','warm','ground','top','density','air'],samplers:['palette']})
 material.setTexture('palette',atlas)
 const warm=new B.Color3(),cool=new B.Color3(),bounce=new B.Color3(),dir=new B.Vector3()
 const task=scene.onBeforeRenderObservable.add(()=>{
   const [hemi,sun]=scene.lights
   if(!hemi||!sun)return
   hemi.diffuse.scaleToRef(hemi.intensity,cool)
   hemi.groundColor.scaleToRef(hemi.intensity,bounce)
   sun.diffuse.scaleToRef(sun.intensity,warm)
   sun.direction.scaleToRef(-1,dir)
   material.setVector3('eye',scene.activeCamera.position).setVector3('sun',dir)
   material.setColor3('warm',warm).setColor3('ground',bounce).setColor3('top',cool)
   material.setFloat('density',scene.fogDensity**2).setColor3('air',scene.fogColor)
 })
 material.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(task))
 return material
}

// The path and lawn occupy most of a walking view. Both maps use the same
// projected UV. Interpolate sunlight once over the clipped DEM triangles.
// Daylight is taken directly from the two live lights.
export function plazaLight(scene,stone,shade){
 const B=BABYLON
 // Keep the original painted plaza and contact shadow at two samples
 // per fragment on software WebGL. Hardware keeps the microtexture too.
 const grain=!scene.metadata?.software
 const mat=new B.ShaderMaterial('Jones Park • light on the walks',scene,{vertexSource:`
 precision highp float;
 attribute vec3 position;
 attribute vec2 uv;
 uniform mat4 worldViewProjection;
 uniform vec3 eye;
 uniform float density;
 varying vec2 vUV;
 varying float haze;
 void main(){
    gl_Position=worldViewProjection*vec4(position,1.);
    vUV=uv;
    vec3 d=eye-position;
    haze=exp(-dot(d,d)*density);
 }`,fragmentSource:`
 precision highp float;
 varying vec2 vUV;
 varying float haze;
 uniform sampler2D pavement, shade, groundCourse;
 uniform vec3 light, shadowTone, air;
 uniform float wet;
 void main(){
    vec4 baseColor=texture2D(pavement,vUV);
    vec3 vPositionW=vec3(vUV.x*32.-14.,0.,vUV.y*80.-42.);
    ${grain?grade(true,true):''}
    vec3 c=baseColor.rgb;
    float shadow=texture2D(shade,vUV).r;
    vec3 outColor=c*light*(1.-shadowTone*shadow);
    if(wet>.5){
       float grass=smoothstep(.015,.082,c.g-c.r);
       outColor*=.82+.14*grass;
       outColor+=air*(1.-grass)*(.06+.28*(1.-haze))*(1.-shadow);
    }
    gl_FragColor=vec4(mix(air,outColor,haze),1.);
 }`},{attributes:['position','uv'],uniforms:['worldViewProjection','eye','density','light','shadowTone','air','wet'],samplers:grain?['pavement','shade','groundCourse']:['pavement','shade']})
 if(grain)mat.setTexture('groundCourse',groundField(scene))
 mat.setTexture('pavement',stone);mat.setTexture('shade',shade)
 mat.backFaceCulling=false
 const light=new B.Color3(),direct=new B.Color3(),shadowTone=new B.Color3()
 const obs=scene.onBeforeRenderObservable.add(()=>{
   const [hemi,sun]=scene.lights
   if(!hemi||!sun)return
   sun.diffuse.scaleToRef(Math.max(0,-sun.direction.y)*sun.intensity,direct)
   hemi.diffuse.scaleToRef(hemi.intensity,light)
   light.addInPlace(direct).clampToRef(0,1,light)
   shadowTone.set(.553,.505,.41).scaleInPlace((scene.metadata.mood===2?.34:1)*.94)
   mat.setColor3('light',light).setColor3('shadowTone',shadowTone).setColor3('air',scene.fogColor)
   mat.setFloat('density',scene.fogDensity**2).setVector3('eye',scene.activeCamera.position).setFloat('wet',scene.metadata.wet?1:0)
 })
 mat.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs))
 return mat
}

// Performance terrain uses the same texture and ground-course detail.
// Each DEM vertex has a known world-space normal, so calculate its sky,
// daylight and distance haze before rasterization, once per 10 m sample.
export function fastGround(scene,tex){
 const B=BABYLON
 const mat=new B.ShaderMaterial('Prairie',scene,{vertexSource:`
 precision highp float;
 attribute vec3 position,normal;
 attribute vec2 uv;
 uniform mat4 worldViewProjection;
 uniform vec3 eye,sun,sky,warm,top,ground;
 uniform float density;
 varying vec2 vUV,siteXZ;
 varying vec3 shade;
 varying float fog;
 void main(){
   gl_Position=worldViewProjection*vec4(position,1.);
   vUV=uv;
   siteXZ=position.xz;
   vec3 d=eye-position;
   fog=exp(-dot(d,d)*density);
   vec3 lit=mix(ground,top,clamp(.5+.5*dot(normal,sky),0.,1.));
   shade=clamp(lit+warm*max(0.,dot(normal,sun)),0.,1.);
 }`,fragmentSource:`
 precision highp float;
 uniform vec3 air;
 uniform sampler2D pavement,groundCourse;
 varying vec2 vUV,siteXZ;
 varying vec3 shade;
 varying float fog;
 void main(){
   vec4 baseColor=texture2D(pavement,vUV);
   vec3 vPositionW=vec3(siteXZ.x,0.,siteXZ.y);
   ${grade(true)}
   gl_FragColor=vec4(mix(air,shade*baseColor.rgb,fog),1.);
 }`},{attributes:['position','normal','uv'],uniforms:['worldViewProjection','eye','sun','sky','warm','top','ground','density','air'],samplers:['pavement','groundCourse']})
 mat.setTexture('pavement',tex).setTexture('groundCourse',groundField(scene))
 const warm=new B.Color3(),cool=new B.Color3(),bounce=new B.Color3(),dir=new B.Vector3(),sky=new B.Vector3()
 const task=scene.onBeforeRenderObservable.add(()=>{
   const [hemi,sun]=scene.lights
   if(!hemi||!sun)return
   hemi.diffuse.scaleToRef(hemi.intensity,cool)
   hemi.groundColor.scaleToRef(hemi.intensity,bounce)
   sun.diffuse.scaleToRef(sun.intensity,warm)
   sun.direction.scaleToRef(-1,dir)
   hemi.direction.normalizeToRef(sky)
   mat.setVector3('eye',scene.activeCamera.position).setVector3('sun',dir).setVector3('sky',sky)
   mat.setColor3('warm',warm).setColor3('ground',bounce).setColor3('top',cool)
   mat.setFloat('density',scene.fogDensity**2).setColor3('air',scene.fogColor)
 })
 mat.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(task))
 return mat
}
