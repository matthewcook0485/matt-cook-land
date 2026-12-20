// One depth-tested draw for airborne drops. The water film is shaded in
// place on the streamed Canton ground atlas, before Babylon applies fog.
const B=BABYLON
const streakVertex=`
precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec4 color;
uniform mat4 viewProjection;
uniform vec3 eye;
uniform vec4 weather;
varying vec2 droplet;
varying float opacity;
void main(){
  float clock=weather.x;
  float radius=color.a;
  vec3 extent=vec3(radius,radius*.72,radius);
  float speed=7.8+4.4*color.x;
  vec3 descent=vec3(1.22+.68*color.y,-speed,.62-.46*color.z);
  vec3 offset=position*extent+clock*descent;
  offset.x+=1.33*sin(.58*clock+.54*position.z)+.084*sin(3.49*clock+position.x*24.);
  offset.z+=.62*cos(.71*clock+.4*position.x);
  // Each shell wraps in world space. Dolly motion produces parallax without
  // dragging the falling drops along with the camera.
  vec3 delta=mod(offset-eye+extent*.5,extent)-extent*.5;
  float dist=max(.01,length(delta));
  vec3 dir=delta/dist;
  vec3 motion=normalize(descent);
  vec3 axis=cross(motion,dir);
  axis*=inversesqrt(max(.0001,dot(axis,axis)));
  float tail=(.089+color.y*.164)*(.82+.38*color.x);
  float width=min(.042,max(.0034,dist*weather.z*(1.+.43*color.z)));
  vec3 point=eye+delta+axis*(uv.x*width)+motion*((uv.y-.5)*tail);
  gl_Position=viewProjection*vec4(point,1.);
  float fade=smoothstep(.48,1.44,dist)*(1.-smoothstep(.334*radius,.496*radius,dist));
  float visibility=clamp(1.13-dist*.024,.375,1.);
  // Local shelter beneath the eight-sided roof in Jones Park.
  vec2 canopy=abs(point.xz-vec2(1.7,4.2));
  float octagon=max(max(canopy.x,canopy.y),.707107*(canopy.x+canopy.y));
  float exposed=max(smoothstep(4.86,5.52,octagon),smoothstep(5.02,5.34,point.y));
  opacity=weather.y*weather.w*fade*visibility*(.29+.57*color.z)*exposed;
  droplet=uv;
}`
const streakPixel=`
precision mediump float;
uniform vec3 rainTint;
varying vec2 droplet;
varying float opacity;
void main(){
  float y=droplet.y;
  float core=1.-smoothstep(.018,.91,abs(droplet.x)/(.55+.42*y));
  float head=1.-smoothstep(.83,1.,y);
  float tail=smoothstep(.0,.75,y);
  float light=opacity*core*head*tail;
  gl_FragColor=vec4(rainTint,light);
}`
const rainFunctions=`
uniform vec3 cantonWet;
uniform vec3 cantonCloud;
float dropHash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}
float poolNoise(vec2 p){
  vec2 cell=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(dropHash(cell),dropHash(cell+vec2(1.,0.)),f.x),
             mix(dropHash(cell+vec2(0.,1.)),dropHash(cell+vec2(1.)),f.x),f.y);
}
// Each new impact has its own coordinate and origin time. The rings fade
// before crossing their cell edges, including while the eye is in motion.
float rainRing(vec2 p,float clock,float spread){
  vec2 id=floor(p);
  float key=dropHash(id);
  float age=clock*(1.09+.54*key)+key*15.;
  float t=fract(age);
  vec2 centre=.34+.32*vec2(dropHash(id+floor(age)+20.),dropHash(id.yx-floor(age)-9.2));
  vec2 delta=fract(p)-centre;
  float rad=length(delta);
  float front=rad-.328*t;
  float wave=1.-smoothstep(.0,spread,abs(front));
  float back=1.-smoothstep(.0,spread,abs(front+.085));
  float shade=1.-smoothstep(.0,spread,abs(front-.034));
  float peak=1.-smoothstep(.0,.064,rad);
  return (wave+.51*back-.51*shade+1.32*peak*(1.-smoothstep(.0,.25,t)))*(1.-t);
}`
function rainFilm(simple){
 return `
  if(cantonWet.y>.0001 && cantonPaving>.018){
    vec2 rainPos=vPositionW.xz;
    float rangeR=distance(vEyePosition.xyz,vPositionW);
    float coat=cantonWet.y*cantonPaving*(1.-smoothstep(50.,138.,rangeR));
    if(coat>.002){
      vec2 bend=vec2(rainPos.x*.693+rainPos.y*.217,rainPos.y*.856-rainPos.x*.172);
      float bank=poolNoise(bend*.73);
      float finePool=${simple?'poolNoise(rainPos*2.37)':'poolNoise(bend*2.57)+.25*(poolNoise(rainPos*8.74)-.5)'};
      float lowSpot=bank*.71+finePool*.29;
      float pool=smoothstep(.551,.644,lowSpot);
      float grazing=clamp(1.-abs(viewDirectionW.y),0.,1.);
      float rim=grazing*grazing*(.35+.65*grazing);
      float rings=0.;
      if(rangeR<${simple?'10.':'17.'} && cantonWet.z>.01){
        float spread=.024+.0026*rangeR;
        rings=rainRing(rainPos*1.46,cantonWet.x,spread);
        ${simple?'':'rings+=.59*rainRing(vec2(rainPos.x+rainPos.y,rainPos.y-rainPos.x)*1.227+7.88,cantonWet.x*1.36,spread);'}
        rings*=cantonWet.z*(1.-smoothstep(${simple?'6.,10.':'9.,17.'},rangeR));
      }
      float aggregateR;
      ${simple?'aggregateR=finePool;':`
      vec2 roughUV=abs(fract(vec2(rainPos.x+.34*rainPos.y,rainPos.y*3.4)*.134)*2.-1.)*.465+vec2(.013,.514);
      aggregateR=texture2D(detailSheet,roughUV).g;`}
      float wind=clamp(aggregateR+.11*bank+.13*rings,0.,1.);
      float streak=smoothstep(.255,.76,wind);
      float sparkle=streak*streak*(.29+.71*pool);
      vec3 wetTint=color.rgb*vec3(.65,.708,.754)*(1.-.17*pool);
      // A cloud-colored reflection broken by aggregate, with shallow-angle
      // Fresnel lift. This is analytic and needs no reflected scene render.
      vec3 reflection=cantonCloud*(.65+.21*finePool+.19*streak);
      float sheen=clamp(.031+.033*streak+(.097+.169*pool)*rim+.13*pool+.053*sparkle,0.,.64);
      vec3 washed=mix(wetTint,reflection,sheen);
      washed+=cantonCloud*(rings*(.073+.244*pool)+sparkle*rim*.076);
      color.rgb=mix(color.rgb,washed,coat);
    }
  }
 `
}
const roadMask=`
   // Classify the original atlas color before grain, lighting and shadows.
   // Preserve water, turf, clay and yellow markings.
   float greenR=baseColor.g-baseColor.r;
   float blueR=baseColor.b-baseColor.r;
   float neutralR=1.-smoothstep(.024,.058,greenR);
   float dryR=smoothstep(.036,.144,-blueR);
   cantonPaving=neutralR*(1.-smoothstep(.046,.105,blueR))*(1.-.67*dryR);
   cantonPaving*=1.-smoothstep(.13,.252,abs(greenR)+abs(blueR));
 `
function wetRoads(scene,simple){
  const registered=new WeakSet(),store=B.Effect.ShadersStore
  let clock=0,intensity=0,wetness=0
  function attach(mat){
    if((mat.name!=='Prairie'&&mat.name!=='Public square • Jones Park')||registered.has(mat)||!mat.customShaderNameResolve)return
    const previous=mat.customShaderNameResolve
    registered.add(mat)
    mat.customShaderNameResolve=function(...args){
      const original=previous.apply(this,args)
      const plaza=original==='JonesParkAggregate'
      if(original!=='Fultontown'&&original!=='CantonFastSurface'&&!plaza)return original
      const pixel=store[original+'PixelShader']
      if(!pixel?.includes('#define CUSTOM_FRAGMENT_BEFORE_FOG')||!pixel.includes('#define CUSTOM_FRAGMENT_UPDATE_ALPHA'))return original
      const key=original+(simple?'RainLite':'Rain')
      if(!store[key+'PixelShader']){
        store[key+'VertexShader']=store[original+'VertexShader']
        store[key+'PixelShader']=pixel
          .replace('#define CUSTOM_FRAGMENT_DEFINITIONS',rainFunctions)
          .replace('#define CUSTOM_FRAGMENT_MAIN_BEGIN','float cantonPaving=0.;')
          .replace('#define CUSTOM_FRAGMENT_UPDATE_ALPHA',roadMask)
          .replace('#define CUSTOM_FRAGMENT_BEFORE_FOG',rainFilm(simple||plaza))
      }
      args[1].push('cantonWet','cantonCloud')
      return key
    }
    mat.onBindObservable.add(()=>{
      const fx=mat.getEffect()
      if(fx){
        fx.setFloat3('cantonWet',clock,wetness,intensity)
        const sky=scene.fogColor
        fx.setFloat3('cantonCloud',sky.r,sky.g,sky.b)
      }
    })
    mat.markAsDirty(B.Material.AllDirtyFlag)
  }
  let enabled=false,scan=-10
  return (time,rain,film)=>{
    clock=time;intensity=rain;wetness=film
    if(!enabled&&film>0){
      enabled=true
      scene.onNewMaterialAddedObservable.add(attach)
    }
    // New materials can receive their terrain shader immediately after
    // construction. The periodic pass also catches those deferred assignments.
    if(enabled&&film>0&&(time-scan>.65||time<scan)){
      scan=time
      for(const m of scene.materials)attach(m)
    }
  }
}
export function makeRain(scene,camera,low){
  const engine=scene.getEngine(),simple=!!(low||scene.metadata?.software||scene.metadata?.fast)
  const roads=wetRoads(scene,simple)
  let mesh=null,material=null,last=null,rain=0,film=0
  const shade=new B.Color3(.74,.8,.85),weather=new B.Vector4()
  function createDrops(){
    const count=simple?1850:3660
    const pos=new Float32Array(12*count),uv=new Float32Array(8*count)
    const seed=new Float32Array(16*count),indices=new Uint16Array(6*count)
    let state=30217063
    const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
    for(let j=0;j<count;j++){
      const x=rand(),y=rand(),z=rand(),drift=rand(),size=rand(),weight=rand()
      const radius=j<count*.23?13:j<count*.63?28:51
      for(let k=0;k<4;k++){
        const i=j*4+k
        pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z
        seed[i*4]=drift;seed[i*4+1]=size;seed[i*4+2]=weight;seed[i*4+3]=radius
        uv[i*2]=k===0||k===3?-1:1;uv[i*2+1]=k<2?0:1
      }
      const i=j*4
      indices.set([i,i+1,i+2,i,i+2,i+3],j*6)
    }
    mesh=new B.Mesh('Canton · wind-driven rain',scene)
    const data=new B.VertexData()
    data.positions=pos;data.indices=indices;data.uvs=uv;data.colors=seed;data.applyToMesh(mesh)
    mesh.isPickable=false;mesh.receiveShadows=false;mesh.alwaysSelectAsActiveMesh=true
    mesh.layerMask=1;mesh.alphaIndex=8;mesh.metadata={caster:false}
    material=new B.ShaderMaterial('Canton · daylight rain',scene,{vertexSource:streakVertex,fragmentSource:streakPixel},{
      attributes:['position','uv','color'],uniforms:['viewProjection','weather','eye','rainTint'],needAlphaBlending:true
    })
    material.alphaMode=B.Engine.ALPHA_COMBINE
    material.backFaceCulling=false;material.disableDepthWrite=true
    mesh.material=material;mesh.freezeWorldMatrix()
  }
  return function update(time,isRaining){
    const active=!!isRaining
    let dt=last===null?0:Math.min(.25,Math.max(0,time-last))
    if(last===null&&active){rain=1;film=1}
    last=time
    if(!active&&!rain&&!film)return
    const target=active?1:0
    rain+=(target-rain)*(1-Math.exp(-dt*(active?6.1:7.2)))
    film+=(target-film)*(1-Math.exp(-dt*(active?2.69:1.85)))
    if(!active&&rain<.006)rain=0
    if(!active&&film<.005)film=0
    roads(time,rain,film)
    if(!rain){
      if(mesh?.isEnabled())mesh.setEnabled(false)
      return
    }
    if(!mesh)createDrops()
    if(!mesh.isEnabled())mesh.setEnabled(true)
    const sky=scene.fogColor
    shade.set(.54+.375*sky.r,.575+.369*sky.g,.621+.355*sky.b)
    const halfPixel=Math.tan(camera.fov*.5)/Math.max(160,engine.getRenderHeight())
    material.setVector3('eye',camera.position)
    weather.set(time,rain,2.28*halfPixel,simple?.68:.53)
    material.setVector4('weather',weather)
    material.setColor3('rainTint',shade)
  }
}
