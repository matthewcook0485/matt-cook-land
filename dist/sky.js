// Canton habitat. All coordinates in metres, Babylon left-handed (+Z north).
// Ground views raycast an analytic sphere. The camera can keep a short
// drawing range for near terrain without flattening the glass or its seams.
const B = BABYLON, V = B.Vector3
const center = new V(575,0,675), tau = Math.PI*2
const vertex = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 local;
void main(){
  local = position;
  gl_Position = worldViewProjection * vec4(position,1.);
  #ifdef BACKDROP
    gl_Position.z = gl_Position.w * 0.9999999;
  #endif
}`
const head = `
precision highp float;
varying vec3 local;
uniform sampler2D weather;
uniform vec3 eye;
uniform float seconds;
uniform float mood;
uniform float shell;
const vec3 sun = vec3(-.48,.84,-.33);
const vec3 center = vec3(575.,0.,675.);
float az(vec3 n){return atan(n.x,n.z)*.159154943+.5;}
// A triangular pattern in spherical coordinates. The hub at the pole
// blends out the converging diagonals. The grid is fixed to the habitat.
vec2 joint(vec3 n){
  float v=asin(clamp(n.y,-1.,1.))*3.71;
  float u=az(n)*19.+.16;
  vec3 d=abs(fract(vec3(v,u+.5*v,u-.5*v)+.5)-.5);
  float line=min(d.x,min(d.y,d.z));
  float hub=length(d.xy);
  return vec2(line,hub) + smoothstep(.95,1.,abs(n.y))*.1;
}
vec3 weatherColor(vec3 ray){
  float u=az(ray);
  float a=asin(clamp(ray.y,-1.,1.));
  // The projection strip sits between the equator and the first
  // circumferential brace. Compress low-angle weather towards that band.
  float layer=a*(1.+.56*(1.-smoothstep(.43,1.4,a)));
  float v=1.-clamp(.145+layer*.525,0.,1.);
  // Only move clouds above the optical strip. The outside ruins stay put.
  u+=seconds*.00018*smoothstep(.29,.47,layer);
  return texture2D(weather,vec2(u,v)).rgb;
}
`
const inside = head+`
void main(){
  vec3 ray=normalize(local);
  vec3 sky=weatherColor(ray);
  vec3 lowSky=mix(vec3(.89,.91,.93),vec3(.42,.665,.874),smoothstep(-.04,.33,ray.y));
  sky=mix(lowSky,sky,smoothstep(.05,.32,ray.y));
  float clearSky=(1.-smoothstep(.52,.96,sky.r))*smoothstep(.14,.38,ray.y);
  sky=mix(sky,sky*vec3(.86,.94,.985),clearSky*.61);
  sky+=.075*smoothstep(.67,.91,sky.r)*smoothstep(.19,.31,ray.y);
  float glow=max(dot(ray,normalize(mood>.5&&mood<1.5?vec3(-.48,.37,-.33):sun)),0.);
  sky+=vec3(1.,.89,.57)*(.24*pow(glow,8.)+.68*pow(glow,120.)+.9*smoothstep(.99945,.9997,glow));
  if(shell>.5){
  vec3 q=(eye-center)/5500.;
  float h=dot(q,ray);
  float t=sqrt(max(0.,h*h+1.-dot(q,q)))-h;
  vec3 n=normalize(q+ray*t);
  vec2 rib=joint(n);
  float d=rib.x*clamp(t,.18,1.5);
  float hub=rib.y*clamp(t,.18,1.5);
  // Champagne-metal reflection, a dark edge, and a highlight at each bolt.
  vec3 copper=mix(vec3(.26,.20,.19),vec3(.99,.78,.47),smoothstep(.0005,.0055,d));
  float metal=max(1.-smoothstep(.001,.008,d),1.-smoothstep(.012,.019,hub));
  sky=mix(sky,copper,.13*metal*shell);
  sky+=shell*vec3(1.,.87,.55)*(.14*(1.-smoothstep(.003,.012,hub))+.03*(1.-smoothstep(.002,.029,d)));
  }
  if(mood>.5&&mood<1.5){
    float west=max(dot(ray,normalize(vec3(-.48,.205,-.33))),0.);
    vec3 horizon=mix(vec3(1.,.786,.56),vec3(.54,.71,.9),smoothstep(.014,.56,ray.y));
    sky=mix(horizon,sky,.39+.3*smoothstep(.12,.67,ray.y));
    sky+=vec3(.68,.36,.155)*(pow(west,18.)+.86*pow(west,125.));
   }else if(mood>3.5){
    float rad=dot(ray,normalize(vec3(-.69,.067,-.48)));
    float warm=pow(max(0.,rad),4.);
    vec3 stripe=mix(vec3(.69,.62,.61),vec3(1.,.432,.16),warm);
    vec3 blue=mix(vec3(.265,.345,.572),vec3(.06,.105,.235),smoothstep(.052,.71,ray.y));
    sky=mix(stripe,blue,smoothstep(.03,.276,ray.y))+.114*sky.g;
    sky+=vec3(.94,.39,.14)*(.33*pow(max(rad,0.),45.)+.95*smoothstep(.9985,.9997,rad));
  }else if(mood>2.5){
    float w=weatherColor(normalize(ray+vec3(.01*sin(seconds*.05),.11,.05))).g;
    float n=clamp(.4*sky.r+.58*w,0.,1.);
    sky=mix(vec3(.205,.276,.36),vec3(.64,.711,.756),smoothstep(.13,.94,n))+.09*(1.-smoothstep(.04,.6,ray.y));
  }else if(mood>1.5){
    sky=mix(vec3(.612,.698,.75),vec3(.88,.89,.91),smoothstep(.19,.88,sky.r));
  }
  gl_FragColor=vec4(sky,1.);
}`
const ash = head+`
// The optical relay on the inside draws from this same ash panorama.
void main(){
  vec3 ray=normalize(local);
  vec3 col=mix(vec3(.97,.70,.47),vec3(.17,.19,.28),smoothstep(.0,.63,ray.y));
  float dust=texture2D(weather,vec2(az(ray),.70-.91*clamp(ray.y,0.,.66))).r;
  vec3 storm=mix(vec3(.40,.26,.29),vec3(.97,.73,.54),dust);
  col=mix(col,storm,.56*(1.-smoothstep(.08,.53,ray.y))*smoothstep(-.03,.21,ray.y));
  if(ray.y<0.){
    float t=(-8600.-eye.y)/ray.y;
    vec2 p=(eye+t*ray).xz;
    float f=texture2D(weather,vec2(p.x*.000014,.5+.23*sin(p.y*.00021))).r;
    float g=texture2D(weather,vec2(p.y*.000027,.47+.22*sin(p.x*.00047+p.y*.00022))).r;
    float k=texture2D(weather,vec2(p.y*.000011-p.x*.000009,.40+.19*sin(p.x*.00015))).r;
    vec3 ground=mix(vec3(.19,.15,.175),vec3(.56,.37,.27),.24*f+.20*g+.56*k);
    col=mix(ground,col,smoothstep(2200.,47000.,length(p)));
    if(t<0.) col=vec3(.14,.12,.13);
  }
  float glow=max(dot(ray,normalize(vec3(-.62,.19,.76))),0.);
  col+=vec3(1.,.74,.45)*(.46*pow(glow,19.)+.8*smoothstep(.997,.999,glow));
  gl_FragColor=vec4(col,1.);
}`
const glass = head+`
void main(){
  vec3 n=normalize(local);
  vec3 view=normalize(eye-(center+local));
  float rim=1.-clamp(dot(view,n),0.,1.);
  vec2 r=joint(n);
  float jointLight=max(1.-smoothstep(.001,.014,r.x),1.-smoothstep(.012,.032,r.y));
  vec3 day=texture2D(weather,vec2(az(n)*2.,.71-.61*max(n.y,0.))).rgb;
  float cloud=smoothstep(.60,.98,day.r);
  float a=.13+rim*.77+cloud*.19+.12*smoothstep(.28,.64,n.y);
  vec3 color=mix(day*vec3(.82,.97,1.15),vec3(.23,.69,1.),.22);
  if(n.y<0.){
    float detail=texture2D(weather,vec2(az(n)*4.,.3-.41*n.y)).r;
    float tier=fract(-n.y*9.+detail*.38);
    float stream=smoothstep(.80,.94,sin(az(n)*75.398+detail*.33))*smoothstep(.2,.75,detail);
    vec3 garden=mix(vec3(.045,.18,.16),vec3(.28,.64,.36),detail+.37*tier);
    color=mix(garden,vec3(.49,.85,.91),stream);
    color=mix(color,vec3(.10,.30,.27),smoothstep(.64,.92,-n.y));
    a=.95;
  }
  color=mix(color,vec3(1.,.80,.48),jointLight*.56);
  color+=vec3(.33,.52,.65)*pow(rim,3.);
  float shine=max(dot(reflect(-view,n),normalize(sun)),0.);
  color+=vec3(1.,.94,.78)*pow(shine,45.)*.85;
  gl_FragColor=vec4(color,clamp(a+jointLight*.29,0.,1.));
}`

function prepare(obj) {
  obj.layerMask=2
  obj.isPickable=false
  obj.applyFog=false
  return obj
}

export async function makeSky(scene,low) {
  const weather=new B.Texture(scene.metadata?.fast?'lite-weather.webp':'./weather.jpg',scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE)
  weather.wrapV=B.Texture.CLAMP_ADDRESSMODE
  function shader(name,fragmentSource,backdrop,transparent=false) {
    const m=new B.ShaderMaterial(name,scene,{vertexSource:vertex,fragmentSource},{
      attributes:['position'],uniforms:['worldViewProjection','eye','seconds','mood','shell'],
      samplers:['weather'],defines:backdrop?['#define BACKDROP']:[],
      needAlphaBlending:transparent
    })
    m.backFaceCulling=!backdrop
    m.disableDepthWrite=true
    m.setTexture('weather',weather)
    return m
  }
  const relay=shader('Canton • weather glass',inside,true)
  const outside=shader('Canton • ash sky',ash,true)
  const hull=shader('Canton • orbital shell',glass,false,true)
  const background=prepare(B.MeshBuilder.CreateBox('Canton • atmosphere',{size:240},scene))
  background.alwaysSelectAsActiveMesh=true
  background.material=relay
  const ring=buildInfrastructure(scene,false)
  let orbit, first=true, previous=false
  return { update(seconds,exterior=false) {
    const eye=scene.activeCamera.position
    if(first || previous!==exterior){
      if(exterior && !orbit) orbit=makeOrbit(scene,hull,low)
      orbit?.setEnabled(exterior)
      background.material=exterior?outside:relay
      first=false
      previous=exterior
    }
    relay.setFloat('shell',scene.metadata?.showGlass===false?0:1)
    relay.setFloat('mood',scene.metadata?.lighting||0)
    background.position.copyFrom(eye)
    const nearRim=Math.hypot(eye.x-575,eye.z-675)>3950
    ring.setEnabled(exterior || (nearRim&&scene.metadata?.showGlass!==false))
    background.material.setVector3('eye',eye).setFloat('seconds',seconds)
    if(exterior) hull.setVector3('eye',eye).setFloat('seconds',seconds)
  }}
}

function makeOrbit(scene,hull,low){
  const group=new B.TransformNode('Canton • orbital view',scene)
  const globe=prepare(B.MeshBuilder.CreateSphere('Canton • 11 km sphere',
    {diameter:11000,segments:low?40:64},scene))
  globe.position.copyFrom(center)
  globe.material=hull
  globe.parent=group
  const legs=buildInfrastructure(scene,true)
  legs.parent=group
  // North-up NAIP 2025 LOD. Map the 10,800 m image square around the
  // 10,500 m carrier. UV origin is at north-west, invertY=false.
  const disk=prepare(new B.Mesh('Canton • orbital LOD',scene))
  const d=new B.VertexData()
  d.positions=[575,0,675]; d.indices=[]; d.uvs=[.5,.5]
  for(let i=0;i<=192;i++) {
    const theta=tau*i/192, x=Math.sin(theta)*5250,z=Math.cos(theta)*5250
    d.positions.push(575+x,0,675+z)
    d.uvs.push(.5+x/10800,.5-z/10800)
    if(i) d.indices.push(0,i+1,i)
  }
  d.applyToMesh(disk)
  const mat=new B.ShaderMaterial('Canton • USDA NAIP 2025',scene,{
    vertexSource:`precision highp float;
      attribute vec3 position; attribute vec2 uv; varying vec2 texcoord;
      uniform mat4 worldViewProjection;
      void main(){texcoord=uv;gl_Position=worldViewProjection*vec4(position,1.);}`,
    fragmentSource:`precision highp float;
      varying vec2 texcoord; uniform sampler2D mapImage;
      void main(){
        vec3 base=texture2D(mapImage,texcoord).rgb;
        gl_FragColor=vec4(pow(base,vec3(.83))*vec3(1.16,1.18,1.07),1.);
      }`
  },{attributes:['position','uv'],uniforms:['worldViewProjection'],samplers:['mapImage']})
  mat.backFaceCulling=false
  mat.setTexture('mapImage',new B.Texture('./orbit.jpg',scene,false,false))
  disk.material=mat
  disk.parent=group
  return group
}

// Shared shell infrastructure is static and drawn in one call per group.
// A strip is a pair of vertices on successive radial cross-sections.
// A beam has rectangular or tapered ends and a baked light gradient.
function buildInfrastructure(scene,legs) {
  const mesh=prepare(new B.Mesh(legs?'Canton • tripod and ruins':'Canton • collar and locks',scene))
  const data=new B.VertexData(), p=[], c=[], f=[]
  const steel=[.18,.25,.32], bronze=[.90,.58,.26], lamp=[1,.86,.54], shade=[.086,.13,.17], mist=[.52,.37,.32]
  const radial=(a,r,y,offset=0)=>new V(575+Math.sin(a)*r+Math.cos(a)*offset,y,675+Math.cos(a)*r-Math.sin(a)*offset)
  function quad(a,b,d,e,color,k=1) {
    let i=p.length/3
    for(const v of [a,b,d,e]) {
      p.push(v.x,v.y,v.z)
      c.push(k*color[0],k*color[1],k*color[2],1)
    }
    f.push(i,i+1,i+2,i,i+2,i+3)
  }
  function beam(start,end,width,height,color,taper=1) {
    const dz=end.subtract(start).normalize()
    const dx=V.Cross(Math.abs(dz.y)>.999?V.Right():V.Up(),dz).normalize().scale(width*.5)
    const dy=V.Cross(dz,dx).normalize().scale(height*.5)
    function corners(mid,k) {
      return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>mid.add(dx.scale(a*k)).add(dy.scale(b*k)))
    }
    const l=corners(start,1),r=corners(end,taper)
    for(let i=0;i<4;i++) {
      let j=(i+1)%4
      quad(l[i],l[j],r[j],r[i],color,[1.24,.94,.66,.81][i])
    }
    quad(...l,color,1.12)
    quad(...r,color,.92)
  }
  function band(ra,ya,rb,yb,color,n=192) {
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      quad(radial(a,ra,ya),radial(a,rb,yb),radial(b,rb,yb),radial(b,ra,ya),
        color,.94+.14*Math.cos(4+a))
    }
  }
  if(!legs){
    band(5250,-72,5250,30,steel,384)
    band(5250,30,5500,30,shade,384)
    band(5500,30,5520,-68,steel)
    band(5508,0,5512,-12,lamp)
    band(5520,-68,5250,-72,shade)
    band(5249,24,5249,28,bronze)
    band(5248,22,5248,23,lamp)
    for(let i=0;i<192;i++){
      const a=tau*i/192
      beam(radial(a,5252,31),radial(a,5495,31),18,17,steel)
      beam(radial(a,5258,-52),radial(a,5258,30),13,26,shade)
      if(!(i%3)) beam(radial(a,5259,34),radial(a,5260,56),9,10,lamp)
    }
    // Service entrances at the four designed azimuths. Exterior scenery.
    for(const bearing of [354,100,186,271]){
      const a=bearing*Math.PI/180
      beam(radial(a,5250,8),radial(a,5500,8),30,18,steel)
      for(const sign of [-1,1]){
        beam(radial(a,5268,-58,29*sign),radial(a,5268,106,29*sign),36,32,steel)
        beam(radial(a,5268,106,29*sign),radial(a,5268,115,29*sign),29,26,lamp)
      }
      beam(radial(a,5268,80,-39),radial(a,5268,80,39),32,24,bronze)
    }
  } else {
    band(3440,-4300,3440,-4520,steel)
    band(3440,-4520,3110,-4520,shade)
    band(3442,-4325,3442,-4360,bronze)
    band(3442,-4470,3442,-4495,lamp)
    for(const a of [0,tau/3,2*tau/3]){
      const at=(t,offset=0,extra=0)=>radial(a,3300+3100*t+extra,-4400-4200*t,offset)
      beam(at(0),at(1),320,410,steel,1.26)
      for(const side of [-1,1]){
        beam(at(0,215*side),at(1,215*side),76,390,shade)
        for(let i=0;i<12;i++){
          const ra=i%2===0?-170:170
          beam(at(i/12,253*side,ra),at((i+1)/12,253*side,-ra),33,43,bronze)
        }
      }
      for(let i=0;i<7;i++){
        let t=i/7
        beam(at(t),at(t+.018),539,515,shade)
        beam(at(t+.018),at(t+.024),539,515,lamp)
      }
      beam(at(1),radial(a,6400,-8130),920,920,steel,.68)
      // A grounded shadow on the rust plain.
      beam(radial(a,6420,-8594),radial(a,7700,-8594,900),830,10,[.23,.17,.18],.58)
    }
    let seed=980
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    for(let i=0;i<125;i++){
      const a=rand()*tau,r=8100+rand()*10400,h=150+rand()**3*1460,w=110+rand()*400
      const base=radial(a,r,-8600)
      beam(base,radial(a,r,-8600+h*.6),w,w*.86,mist)
      const shadow=base.add(new V(0,8,0))
      beam(shadow,shadow.add(new V(h*.49,0,-h*.68)),w,6,[.245,.18,.175],.71)
      for(let j=-1;j<=1;j++)
        beam(radial(a,r,-8600,w*.44*j),radial(a,r,-8600+h*(.87+.13*rand()),w*.43*j),33,38,mist)
      for(let j=.66;j<.92;j+=.12)
        beam(radial(a,r,-8600+h*j,-w*.53),radial(a,r,-8600+h*j,w*.53),w*.45,22,mist)
    }
  }
  data.positions=p; data.indices=f; data.colors=c
  data.applyToMesh(mesh)
  const mat=new B.StandardMaterial(mesh.name,scene)
  mat.disableLighting=true
  mat.emissiveColor=B.Color3.White()
  mat.backFaceCulling=false
  mesh.material=mat
  mesh.freezeWorldMatrix()
  return mesh
}
