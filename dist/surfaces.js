import {groundField,grade} from './course.js'
// World-locked detail maps. Let Babylon handle shadowing, lights and aerial haze.
// Mirror the four quadrants at their seams, keeping mip gradients continuous.
const B=BABYLON
const materials=new WeakMap()
function sampler(scene){
 if(materials.has(scene))return materials.get(scene)
 const tex=new B.Texture('materials.jpg',scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE)
 tex.anisotropicFilteringLevel=scene.metadata?.fast||scene.metadata?.software?1:8
 materials.set(scene,tex)
 return tex
}
export function surfaceMaterial(m,kind='town'){
 const scene=m.getScene(), id='Fulton'+kind
 const field=groundField(scene)
 if(scene.metadata?.fast&&kind==='town'){
  const key='CantonFastSurface',src=B.Effect.ShadersStore
  if(!src[key+'PixelShader']){
   src[key+'VertexShader']=src.defaultVertexShader
   src[key+'PixelShader']=src.defaultPixelShader.replace('#define CUSTOM_FRAGMENT_BEGIN','uniform sampler2D groundCourse;')
    .replace('#define CUSTOM_FRAGMENT_UPDATE_DIFFUSE',grade(true))
  }
  m.customShaderNameResolve=(n,u,b,s)=>{s.push('groundCourse');return key}
  m.onBindObservable.add(()=>{if(field.isReady())m.getEffect()?.setTexture('groundCourse',field)})
  return m
 }
 const tex=sampler(scene)
 let store=B.Effect.ShadersStore
 if(!store[id+'PixelShader']){
 const town=`
 vec2 worldTile=vPositionW.xz;
 vec2 groundUV=abs(fract(worldTile*.1375)*2.-1.)*.477+.011;
 float lawn=smoothstep(.008,.031,baseColor.g-baseColor.r)*smoothstep(.027,.096,baseColor.g-baseColor.b);
 float lake=smoothstep(.086,.125,baseColor.b-baseColor.r)*smoothstep(.06,.13,baseColor.g-baseColor.r);
 float path=smoothstep(.025,.065,baseColor.r-baseColor.b)*(1.-lawn);
 vec2 gradeUV=groundUV+vec2(lawn>.5?.5:0.,path>.5?0.:.5);
 vec3 walk=texture2D(detailSheet,gradeUV).rgb;
 vec3 tones=walk/(lawn>.5?vec3(.39,.42,.215):path>.5?vec3(.65):vec3(.376));
 float macroGrit=texture2D(detailSheet,abs(fract(worldTile*.0409)*2.-1.)*.47+vec2(.012,.512)).g;
 ${grade(false)}
 baseColor.rgb*=mix(vec3(1.),clamp(tones,.61,1.46),(.31+path*.18)*(1.-lake));
 baseColor.rgb*=1.+(macroGrit-.37)*.32;
 if(roadWet>.5){
    float wetMask=(1.-lawn*.92)*(1.-lake);
    float spec=pow(1.-clamp(abs(viewDirectionW.y),0.,1.),2.);
    float film=smoothstep(.27,.57,macroGrit*.75+.29*walk.r);
    baseColor.rgb*=1.-.185*wetMask;
    baseColor.rgb+=vec3(.365,.459,.6)*spec*(.1+.585*film)*wetMask;
 }
 if(lake>.005){
    vec2 q=worldTile*vec2(.062,.56);
    float r1=texture2D(detailSheet,abs(fract(q*.63+surfaceTime*.029)*2.-1.)*.47+vec2(.012,.512)).g;
    float r2=texture2D(detailSheet,abs(fract(q.yx*vec2(.69,1.27)-surfaceTime*.017)*2.-1.)*.47+vec2(.012,.512)).g;
    float f=pow(1.-abs(viewDirectionW.y),4.);
    float spark=smoothstep(.49,.67,r1*r2*2.6);
    vec3 fresnel=mix(vec3(.105,.244,.242),vec3(.52,.70,.80),f*.94);
    baseColor.rgb=mix(baseColor.rgb,fresnel*(.47+r1*.65+r2*.73)+vec3(.70,.79,.78)*spark,lake);
 }
 `
 const park=`
 vec2 realUV=abs(fract((vPositionW.xz+vPositionW.y*vec2(.66,.23))*.169)*2.-1.)*.478+.011;
 vec3 flecks=texture2D(detailSheet,realUV).rgb;
 float coarse=texture2D(detailSheet,abs(fract(vPositionW.xz*.057)*2.-1.)*.47+vec2(.012,.512)).g;
 baseColor.rgb*=mix(vec3(1.),flecks/.66,${kind==='walk'?'.91':'.37'})*(.75+.55*coarse);
 `
 store[id+'VertexShader']=store.defaultVertexShader
 store[id+'PixelShader']=store.defaultPixelShader.replace('#define CUSTOM_FRAGMENT_BEGIN','uniform sampler2D detailSheet; uniform sampler2D groundCourse; uniform float surfaceTime; uniform float roadWet;')
    .replace('#define CUSTOM_FRAGMENT_UPDATE_DIFFUSE',kind==='town'?town:park)
 }
 m.customShaderNameResolve=(n,u,b,s)=>{u.push('surfaceTime','roadWet');s.push('detailSheet','groundCourse');return id}
 m.onBindObservable.add(()=>{
  const e=m.getEffect()
  if(!e)return
  if(field.isReady())e.setTexture('groundCourse',field)
  if(tex.isReady())e.setTexture('detailSheet',tex)
  e.setFloat('roadWet',scene.metadata?.wet?1:0)
  e.setFloat('surfaceTime',performance.now()/1000%8192)
 })
 return m
}
