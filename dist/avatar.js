// Matt V3. Babylon's left-handed glTF conversion preserves +Z forward, +Y up.
const B = BABYLON, V = B.Vector3, C = B.Color3
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))

export async function createAvatar(scene,note=()=>{}) {
  const human = new B.TransformNode('Matt', scene)
  human.setEnabled(false)
  let pending=null,clips=[],lastActive=false
  async function bringMatt(){
  if(!B.SceneLoader.IsPluginForExtensionAvailable('.glb')){
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.onload=resolve;script.onerror=reject
      script.src='./babylon.glTF2FileLoader.min.js';document.head.append(script)
    })
  }
  const rig = await B.SceneLoader.ImportMeshAsync('', './', 'matt.glb', scene, null, '.glb')
  rig.meshes[0].parent = human
  for (const m of rig.meshes) {
    m.isPickable = false
    m.metadata={...m.metadata,caster:true};m.layerMask=1
    if (!m.material) continue
    m.receiveShadows = true
    m.material.backFaceCulling = false
    m.material.directIntensity = 1.52
    m.material.specularIntensity = .52
  }
  clips = ['Idle','Walk','Run'].map(name => rig.animationGroups.find(g => g.name === name))
  for (const [i, g] of clips.entries()) {
    g.stop()
    g.start(true, 1, 2, g.to)
    g.setWeightForAllAnimatables(i ? 0 : 1)
  }
  lastActive=true
  }
  function show(on){
    if(on&&!pending&&!clips.length){
      note('Loading Matt…')
      pending=bringMatt().then(()=>{if(human.isEnabled())note('Matt is ready')},()=>{
        note('Matt could not load. Switch camera to retry.')
      })
    }
    if(!on&&human.isEnabled()&&!clips.length)pending?.then(()=>{if(!clips.length)pending=null})
    if(on!==human.isEnabled())human.setEnabled(on)
  }
  let pace = 0
  const {car, chassis, wheels, brake, distanceLOD} = makeCar(scene)
  let spin = 0, roll = 0, pitch = 0, previousSpeed = 0
  function update(dt, speed, drive, steer, time) {
    const active=human.isEnabled()&&!drive&&clips.length>0
    if (active !== lastActive) {
      for (const g of clips) active ? g.play(true) : g.pause()
      lastActive = active
    }
    if (active) {
      const v = Math.abs(speed)
      pace += (v - pace) * (1 - Math.exp(-dt * 16))
      const moving = clamp(pace / .72, 0, 1)
      const running = clamp((pace - 2.04) / .97, 0, 1)
      clips[0].setWeightForAllAnimatables(1 - moving)
      clips[1].setWeightForAllAnimatables(moving * (1 - running))
      clips[2].setWeightForAllAnimatables(moving * running)
      clips[1].speedRatio = clamp(v / .975, .48, 2)
      clips[2].speedRatio = clamp(v / 3.9, .66, 1.63)
    }
    if(!drive){speed=0;steer=0}
    spin = (spin + speed * dt / .34) % (Math.PI * 2)
    for (const wheel of wheels) {
      wheel.rotation.x = spin
      if (wheel.position.z > 0) wheel.rotation.y = steer * .42
    }
    const k = 1 - Math.exp(-dt * 8)
    const acceleration = (speed - previousSpeed) / Math.max(dt, .001)
    brake.emissiveColor.set((acceleration < -1 || speed < 0) ? 1 : .53, .026, .022)
    previousSpeed = speed
    roll += (clamp(speed * steer * .003, -.065, .065) - roll) * k
    pitch += (clamp(-acceleration * .002, -.027, .027) - pitch) * k
    chassis.rotation.z = roll
    chassis.rotation.x = pitch
    chassis.position.y = .009 * Math.sin(time * 15) * Math.min(Math.abs(speed) / 8, 1)
  }
  return {human, car, update,show,distanceLOD}
}

// Atlantic blue pearl. Clear coat and glazing sample the same sky used by
// the town. Lower reflections are a procedural stand-in for passing trees.
const carVertex=`
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
uniform mat4 world;
uniform mat4 viewProjection;
varying vec3 wp,wn,lp;
varying vec4 trim;
void main(){
 vec4 p=world*vec4(position,1.);
 wp=p.xyz;wn=mat3(world)*normal;lp=position;trim=color;
 gl_Position=viewProjection*p;
}`
const carFragment=`
precision highp float;
uniform vec3 eye;
uniform float brakeLight;
uniform float mood;
uniform float haze;
uniform vec3 mist;
uniform sampler2D weather;
varying vec3 wp,wn,lp;
varying vec4 trim;
vec3 env(vec3 r){
 float a=atan(r.x,r.z);
 float u=a*.159155+.5;
 float h=asin(clamp(r.y,0.,1.));
 float v=.145+h*(1.+.56*(1.-smoothstep(.43,1.4,h)))*.525;
 vec3 sky=texture2D(weather,vec2(u,1.-clamp(v,.0,.99))).rgb;
 sky=mix(vec3(.87,.89,.91),sky,smoothstep(.07,.35,r.y));
 if(mood>.5&&mood<1.5)sky=mix(sky,vec3(.98,.726,.52),.49*(1.-r.y));
 if(mood>1.5)sky=mix(sky,vec3(.74,.79,.82),.68);
 // Broken canopy, poles, walls and ground below the sky. Varying the
 // sample point in world space makes the reflection move with the car.
 float t=a+.032*wp.z+.011*wp.x;
 float b=a-.024*wp.x+.025*wp.z;
 float crown=.175+.12*sin(5.*t)+.065*cos(11.*t)+.029*sin(19.*b)+.021*cos(56.*t)+.012*sin(107.*b);
 float building=smoothstep(.58,.66,sin(4.*b));
 crown=mix(crown,.175+.12*floor(1.+.5*cos(b*8.)),building);
 float below=smoothstep(crown-.021,crown+.015,r.y);
 vec3 tree=mix(vec3(.108,.134,.092),vec3(.208,.243,.143),.5+.25*sin(t*24.)+.25*cos(b*31.));
 vec3 wall=mix(vec3(.37,.274,.201),vec3(.122,.152,.175),step(.42,fract(13.*b))*step(.53,fract(16.*r.y)));
 vec3 landscape=mix(vec3(.23,.231,.242),mix(tree,wall,building),smoothstep(-.14,-.02,r.y));
 return mix(landscape,sky,below);
}
void main(){
 vec3 n=normalize(wn),v=normalize(eye-wp);
 if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 vec3 sun=normalize(mood>.5&&mood<1.5?vec3(-.48,.25,-.33):vec3(-.48,.84,-.33));
 float s=max(0.,dot(sun,n));
 float highlight=max(dot(sun,r),0.);
 float light=mood>1.5?.35:1.;
 float fs=pow(1.-clamp(dot(n,v),.0,1.),4.);
 float m=floor(trim.w+.5);
 vec3 base=trim.rgb;
 float x=abs(lp.x);
 if(m==1.){
  float offset=lp.y>1.02?.12:.158;
  float stripe=lp.y>1.02?.075:.097;
  float width=abs(x-offset);
  base=mix(base,vec3(.944,.928,.851),1.-smoothstep(stripe-.002,stripe+.002,width));
  base=mix(base,vec3(.96,.564,.145),1.-smoothstep(.008,.012,abs(x-offset-stripe-.032)));
 }
 float ao=.65+.35*smoothstep(.04,.73,lp.y);
 vec3 lightColor=mood>.5&&mood<1.5?vec3(1.,.78,.61):vec3(1.,.945,.866);
 vec3 c=base*(vec3(.54,.59,.68)+.133*n.y+.60*s*lightColor*light)*ao;
 if(m>=1.&&m<=5.){
  vec3 E=env(r);
  float direct=light*(.58*pow(highlight,92.)+1.25*pow(highlight,475.));
  if(m<=2.){
   vec3 pigment=c*(.87+.16*fs+.12*n.y);
   c=mix(pigment,E,.1+.44*fs+.075*max(0.,n.y));
   c+=lightColor*direct;
   if(m==1.){
    float seam=abs(x-(.635+.049*cos(3.6*lp.z)));
    float cut=smoothstep(1.046,1.176,lp.z)*(1.-smoothstep(2.01,2.07,lp.z));
    c*=1.-.62*cut*(1.-smoothstep(.001,.006,seam));
   }
  }else if(m==5.){
   c=E*(.78+.22*n.y)+base*(.49+.13*n.y)+lightColor*direct;
  }else{
   vec3 glass=vec3(.046,.091,.127);
   if(m==4.){
    // Interior darkens under the roof. Fine bronze heater traces lie
    // beneath a continuous reflective outer surface.
    float lines=smoothstep(.432,.493,abs(fract(lp.y*23.)-.5));
    glass+=lines*vec3(.089,.055,.025);
    glass*=.62+.38*smoothstep(.91,1.26,lp.y);
    float seat=abs(x-.352);
    float head=length(max(vec2(0.),vec2(seat,abs(lp.y-1.157))-vec2(.091,.026)));
    float back=length(max(vec2(0.),vec2(seat,lp.y-1.019)-vec2(.145,.007)));
    glass+=vec3(.048,.068,.075)*smoothstep(.029,.078,min(head,back))*smoothstep(.982,1.20,lp.y);
   }
   c=glass+E*(.292+.56*fs)+lightColor*direct*.81;
  }
 }else if(m==6.){
  float lens=.92+.11*cos(185.*lp.y);
  c=trim.rgb*(.83+.41*brakeLight)*lens;
  c+=vec3(.25,.093,.047)*brakeLight;
 }else if(m==7.)c=base;
 else if(m==8.){
  vec2 t=lp.xy*vec2(30.,44.);
  float hex=max(abs(fract(t.y)-.5)*.9,abs(fract(t.x+floor(t.y)*.5)-.5));
  c=mix(vec3(.024,.025,.035),vec3(.136,.15,.165),smoothstep(.374,.46,hex));
 }
 vec3 q=(wp-eye)*haze;
 gl_FragColor=vec4(mix(mist,c,exp(-dot(q,q))),1.);
}`

function makeCar(scene) {
 const {sin,cos,exp,abs,PI,max,min,sqrt}=Math,tau=PI*2
 const car=new B.TransformNode('Canton • MC 26',scene)
 const chassis=new B.TransformNode('Sprung mass',scene)
 chassis.parent=car
 const coat=new B.ShaderMaterial('Atlantic blue • clear coat',scene,{vertexSource:carVertex,fragmentSource:carFragment},
  {attributes:['position','normal','color'],uniforms:['world','viewProjection','brakeLight','eye','mood','mist','haze'],samplers:['weather']})
 coat.backFaceCulling=false
 const weather=scene.textures.find(t=>t.name?.endsWith('weather.jpg'))||new B.Texture('./weather.jpg',scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE)
 coat.setTexture('weather',weather)
 const brake={emissiveColor:{set(r){
  coat.setFloat('brakeLight',clamp((r-.53)/.47,0,1))
  coat.setVector3('eye',scene.activeCamera.position)
  coat.setFloat('mood',scene.metadata?.mood||0)
  coat.setFloat('haze',scene.fogDensity)
  coat.setColor3('mist',scene.fogColor)
 }}}
 brake.emissiveColor.set(.53)
 const blue=0x1265bd,deep=0x0b498a,coal=0x121820,tire=0x22252a,seal=0x080a0d,nickel=0x8a99a5
 const chrome=0xcfdae3,glass=0x203547,red=0xea1b0b,amber=0xff9728,light=0xffefc8
 const mix=(a,b,w)=>a+(b-a)*w
 // The wheel spokes, seam trim and headlight strips are shared. Farther
 // out, select an alternate index buffer over the same body and wheel grids.
 let positions=[],colors=[],indices=[],coarse=[]
 const compact=scene.metadata?.fast
 const sets=[]
 let reduced=false
 function distanceLOD(cam,detail){
   if(!compact)return
   const d=V.DistanceSquared(cam.position,car.position)
   const far=!detail&&d>(reduced?10:13)**2*(.935/cam.fov)**2
   if(far===reduced)return
   reduced=far
   for(const item of sets)item.mesh.setIndices(far?item.far:item.near,null,false)
 }
 function point(v,col,m){
  positions.push(...v)
  colors.push((col>>16)/255,(col>>8&255)/255,(col&255)/255,m)
 }
 function grid(n,k,col,m,fn){
  const base=positions.length/3
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   const a=base+j*(n+1)+i,b=a+1,c=b+n+1,d=c-1
   point(fn(i/n,j/k),col,m)
   if(i<n&&j<k)indices.push(a,b,c,a,c,d)
  }
   if(compact){
     const nx=n>=30?4:n>=14?3:n>=7?2:1,ny=k>=20?5:k>=10?3:k>=4?2:1
     for(let j=0;j<k;j+=ny)for(let i=0;i<n;i+=nx){
       const a=base+j*(n+1)+i,b=a+min(n-i,nx),e=(n+1)*min(k-j,ny)
       coarse.push(a,b,b+e,a,b+e,a+e)
     }
   }
 }
 function face(col,m,...points){
  const n=positions.length/3
  for(const v of points)point(v,col,m)
  for(let i=2;i<points.length;i++){indices.push(n,n+i-1,n+i);if(compact)coarse.push(n,n+i-1,n+i)}
 }
 function block(x,y,z,w,h,d,col,m=0){
  const p=(a,b,c)=>[x+w*a*.5,y+h*b*.5,z+d*c*.5]
  for(const s of [-1,1]){
   face(col,m,p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s))
   face(col,m,p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1))
   face(col,m,p(s,-1,-1),p(s,-1,1),p(s,1,1),p(s,1,-1))
  }
 }
 function finish(name,node){
  const vd=new B.VertexData(),normals=[]
  B.VertexData.ComputeNormals(positions,indices,normals)
  Object.assign(vd,{positions,normals,indices,colors})
  const mesh=new B.Mesh(name,scene);vd.applyToMesh(mesh);mesh.isPickable=false
  mesh.parent=node;mesh.material=coat
  if(compact)sets.push({mesh,near:indices,far:coarse})
  positions=[];colors=[];indices=[];coarse=[]
  return mesh
 }
 const g=(z,a,w)=>exp(-(((z-a)/w)**2))
 const width=z=>.902+.064*g(z,-1.356,.569)+.055*g(z,1.31,.52)-.125*max(0,(abs(z)-1.685)/.428)**2
 const belt=z=>.836+.102*g(z,-1.44,.85)+.058*g(z,1.25,.56)-.106*max(0,z-1.54)
 const spine=z=>.877+.05*g(z,-1.21,.82)-.133*max(0,z-1.07)**2
 const L=2.1, axle=1.336
 // Subtle crown over the hood and raised shoulders on both rear quarters.
 const top=(q,z)=>{
  const h=mix(spine(z),belt(z),q*q)
  return [q*(width(z)-.046),h+.027*g(abs(q),.821,.146),z]
 }
 grid(36,45,blue,1,(u,v)=>top(u*2-1,mix(-L,L,v)))
 const side=(s,z,y,pad=0)=>{
  const t=clamp((belt(z)-y)/.144,0,1)
  const tuck=.024*g(y,.469,.13)+.049*g(y,.193,.129)
  return [s*(width(z)-.046*(1-t)**3-tuck+pad),y,z]
 }
 for(const s of [-1,1]){
  // Wrap the flank over two round wheel openings. Hard creases at the
  // shoulder, brushed sill strip and deep inner liners isolate each tire.
  const split=[-L,-axle-.377,-axle+.377,axle-.377,axle+.377,L]
  for(let i=0;i<5;i++){
   const arch=i===1||i===3
   grid(arch?26:i===2?24:9,14,blue,2,(u,v)=>{
    const z=mix(split[i],split[i+1],arch?.5-.5*cos(u*PI):u)
    const y=mix(arch?.34+.377*sin(u*PI):.177,belt(z),v)
    const pt=side(s,z,y)
    if(v===1)pt[1]=top(1,z)[1]
    return pt
   })
  }
  for(const a of [-axle,axle]){
   const curve=(u,r,pad)=>side(s,a+cos(u*PI)*r,.34+sin(u*PI)*r,pad)
   grid(26,3,blue,2,(u,v)=>curve(u,.376+.036*v,.002+.011*sin(v*PI)))
   grid(22,1,coal,0,(u,v)=>curve(u,.376,-.27*v))
   grid(22,1,seal,0,(u,v)=>[s*.647,.34+.402*sin(PI*u)*v,a+.402*cos(PI*u)*v])
   for(const d of [-1,1]){
    const z=a+d*.377
    face(coal,0,side(s,z,.18),side(s,z,.34),side(s,z,.34,-.27),side(s,z,.18,-.27))
   }
  }
  const contour=(a,b,h,t,pad,col,m)=>grid(44,1,col,m,(u,v)=>side(s,mix(a,b,u),h+t*v,pad))
  contour(-2.06,2.04,.784,.009,.006,deep,2)
  contour(-.957,.957,.291,.046,.006,0xfff0d3,2)
  contour(-.957,.957,.266,.012,.006,amber,2)
  contour(-.958,.958,.181,.041,.014,coal,0)
  contour(-.938,.938,.215,.009,.014,chrome,5)
  for(const d of [-1,1]){
   grid(2,14,0x0c2c45,0,(u,v)=>side(s,d*(.787+.05*sin(v*PI))+.009*u,.24+.583*v,.004))
  }
  contour(-.78,.78,.259,.008,.004,coal,0)
  const handle=side(s,-.56,.741,.007)
  block(...handle,.02,.034,.193,coal)
  block(handle[0]+s*.01,handle[1]+.006,handle[2],.026,.022,.167,nickel,5)
  // Recessed rear quarter air inlet and lip.
  grid(12,4,coal,0,(u,v)=>side(s,-.92-.22*u,.468+.164*u+.023*v,.011))
  grid(12,1,deep,2,(u,v)=>side(s,-.92-.22*u,.494+.164*u+.007*v,.011))
  // Swept side mirrors with contrasting silver trim.
  block(s*.9,.938,.644,.196,.041,.081,coal)
  grid(16,8,blue,2,(u,v)=>[s*(.986+.123*cos(tau*u)*sin(v*PI)),.985+.062*cos(v*PI),.623+.094*sin(tau*u)*sin(v*PI)])
  grid(20,2,nickel,5,(u,v)=>[s*(.99+.101*cos(tau*u)*v),.988+.047*sin(tau*u)*v,.536-.011*(1-v)])
 }
 block(0,.192,0,1.29,.09,4.04,seal)
 // Tapering greenhouse. The belt, side glass, roof, and two windscreens
 // share boundary curves, preserving a continuous changing reflection.
 const edge=(z,v)=>mix(width(z)-.086,.634,v)
 const pane=(f,u,v,d=0)=>{
  const z=mix(f?1.063:-1.751,f?.137:-.838,v)+(f?-.085:.048)*u*u
  const y=mix(.857,1.344,v)+.036*sin(v*PI)+(.04+.007*v)*(1-u*u)
  return [edge(z,v)*u,y+d,z]
 }
 for(const f of [false,true]){
  grid(24,12,glass,f?3:4,(u,v)=>pane(f,(u*2-1)*.863,v))
  for(const s of [-1,1]){
   grid(1,12,coal,0,(u,v)=>pane(f,s*(.863+u*.021),v))
   grid(4,12,blue,2,(u,v)=>pane(f,s*(.884+.116*u),v))
  }
  for(const end of [0,1]){
   grid(22,1,coal,0,(u,v)=>pane(f,(u*2-1)*.884,end?1-v*.032:v*.037,.002))
  }
 }
 grid(24,11,blue,1,(u,v)=>{
  const a=pane(false,u*2-1,1),b=pane(true,u*2-1,1)
  return [a[0],a[1]+.052*sin(v*PI),mix(a[2],b[2],v)]
 })
 for(const s of [-1,1]){
  const q=(u,v,pad=0)=>{
   const a=pane(false,s,v),b=pane(true,s,v),z=mix(a[2],b[2],u)
   return [s*(edge(z,v)+pad),mix(a[1],b[1],u),z]
  }
  grid(16,10,glass,3,(u,v)=>q(u,v))
  for(const [a,b,c,m] of [[0,.109,blue,2],[.109,.13,coal,0],[.342,.376,coal,0],[.937,.955,coal,0],[.955,1,blue,2]]){
   grid(4,10,c,m,(u,v)=>q(mix(a,b,u),v,.005))
  }
  for(const [a,b,c,m] of [[.075,.111,coal,0],[.111,.126,nickel,5],[.949,.979,coal,0],[.979,1,blue,2]]){
   grid(16,1,c,m,(u,v)=>q(u,mix(a,b,v),.006))
  }
 }
 // Nose and rear deck closures, with bowed bumper and diffuser mouldings.
 function fascia(sign,x,y,pad=0){
  const k=abs(x)/width(sign*L)
  const depth=(.058*(1-k*k)+.033*g(y,.444,.10))*clamp((.94-k)*16,0,1)+pad
  return [x,y,sign*(L+depth)]
 }
 for(const sign of [-1,1]){
  const z=sign*L
  grid(36,14,blue,2,(u,v)=>{
   if(u===0||u===1){
    const end=side(u*2-1,z,mix(.177,belt(z),v))
    if(v===1)end[1]=top(1,z)[1]
    return end
   }
   const t=top(2*u-1,z),y=mix(.177,t[1],v)
   const p=fascia(sign,(u*2-1)*mix(abs(side(1,z,y)[0]),width(z)-.046,v**10),y)
   p[2]=mix(p[2],z,v**10)
   return p
  })
  grid(26,3,coal,0,(u,v)=>fascia(sign,(u*2-1)*.777,.157+v*.073,.023))
  grid(22,1,nickel,5,(u,v)=>fascia(sign,(u*2-1)*.77,.184+v*.011,.032))
 }
 const band=(s,a,b,h,d,col,m,pad=0)=>grid(18,d>.11?4:1,col,m,(u,v)=>fascia(s,mix(a,b,u),h+v*d,pad))
 band(-1,-.723,.723,.557,.24,seal,0,.012)
 band(-1,-.745,.745,.788,.018,chrome,5,.019)
 band(-1,-.735,.735,.538,.016,deep,2,.021)
 band(-1,-.672,.672,.19,.146,coal,0,.035)
 band(-1,-.695,.695,.566,.011,nickel,5,.019)
 band(1,-.425,.425,.414,.237,seal,8,.047)
 band(1,-.378,.378,.247,.131,seal,8,.032)
 band(1,-.433,.433,.657,.013,nickel,5,.05)
 band(1,-.431,.431,.405,.009,nickel,5,.05)
 for(const s of [-1,1]){
  band(1,s*.422,s*.431,.405,.25,nickel,5,.05)
  band(1,s*.089,s*.414,.522,.01,nickel,5,.055)
  band(1,s*.092,s*.411,.536,.008,nickel,5,.055)
 }
 grid(24,1,coal,0,(u,v)=>[.092*sin(tau*u),.533+.092*cos(tau*u),2.21+.048*v])
 for(const [r,c,m,d] of [[.092,nickel,5,.06],[.081,deep,2,.062]]){
  grid(24,1,c,m,(u,v)=>[r*sin(tau*u)*v,.533+r*cos(tau*u)*v,2.198+d])
 }

 for(const s of [-1,1]){
  // Wraparound headlamps, dark recess with a thin, bright LED eyebrow.
  grid(15,6,glass,3,(u,v)=>fascia(1,s*(.437+.312*u),.516+.092*u+.12*v*(1-.43*u),.039))
  grid(15,2,light,7,(u,v)=>fascia(1,s*(.451+.289*u),.61+.046*u+.016*v,.05))
  for(let i=0;i<3;i++){
   const a=.468+.072*i
   grid(12,2,light,7,(u,v)=>fascia(1,s*(a+.024*cos(u*tau)*v),.574+.012*i+.024*sin(u*tau)*v,.05))
  }
  band(1,s*.73,s*.76,.58,.079,amber,7,.042)
  band(1,s*.451,s*.726,.281,.159,seal,8,.041)
  band(1,s*.474,s*.714,.426,.012,nickel,5,.052)
  // Polished tail pipes with a separate inner wall and recessed bore.
  for(const offset of [.491,.603]){
   const tube=(u,r,z)=>[s*offset+r*cos(tau*u),.233+r*sin(tau*u),-2.159-z]
   grid(16,1,nickel,5,(u,v)=>tube(u,.052,.077*v))
   grid(16,1,chrome,5,(u,v)=>tube(u,.052-.011*v,.077))
   grid(16,1,seal,0,(u,v)=>tube(u,.041*v,.072))
  }
  band(-1,s*.453,s*.685,.366,.024,red,6,.03)
  band(-1,s*.159,s*.211,.644,.022,nickel,5,.024)
  band(-1,s*.159,s*.211,.691,.022,amber,7,.024)
  for(let j=0;j<3;j++){
   const a=.244+.154*j
   const lens=(u,v,d)=>fascia(-1,s*(a+.122*u+.024*v),.604+v*.139+.016*j,d)
   grid(5,3,0x980719,0,(u,v)=>lens(u,v,.025))
   grid(5,1,nickel,5,(u,v)=>lens(u,1+.039*v,.022))
   for(const [lo,hi] of [[0,.164],[.836,1]]){
    grid(5,1,red,6,(u,v)=>lens(u,mix(lo,hi,v),.034))
    grid(1,3,red,6,(u,v)=>lens(mix(lo,hi,u),v,.034))
   }
   grid(4,1,0xea3440,6,(u,v)=>lens(.212+.556*u,.457+.075*v,.034))
  }
  // Pedestals under a slim painted kick-up at the back edge of the deck.
  block(s*.537,.962,-1.974,.052,.081,.125,coal)
 }
 grid(22,4,deep,2,(u,v)=>[(u*2-1)*.819,.989+.041*v+.029*(u*2-1)**2,-1.941-.182*v+.059*(u*2-1)**2])
 grid(22,1,coal,0,(u,v)=>[(u*2-1)*.819,1.03-.028*v+.029*(u*2-1)**2,-2.123+.059*(u*2-1)**2])
 block(0,1.015,-2.127,.416,.016,.007,red,6)
 for(const s of [-1,1]){
  grid(6,2,deep,2,(u,v)=>[s*.819,1.018+.041*u-.028*v,-1.882-.182*u])
  grid(6,1,coal,0,(u,v)=>[s*(.82-.055*v),1.016+.041*u,-1.883-.182*u])
 }
 for(let i=-2;i<=2;i++)block(i*.097,.192,-2.171,.018,.101,.147,seal)
 // Recessed Illinois plate and central brushed emblem.
 block(0,.461,-2.193,.403,.181,.049,seal)
 block(0,.46,-2.22,.383,.155,.014,0xedeee2)
 block(0,.519,-2.229,.379,.025,.003,0x346592)
 block(0,.392,-2.229,.38,.017,.003,0x8f2934)
 const codes={M:['10001','11011','10101','10001','10001'],C:['111','100','100','100','111'],2:['111','001','111','100','111'],6:['111','100','111','101','111'],'-':['000','000','111','000','000']}
 function badge(text,size,y,z,c,m){
  let x=-size*(Array.from(text).reduce((acc,k)=>acc+codes[k][0].length+1,0)-2)/2
  for(const k of text){
   const lines=codes[k]
   for(let j=0;j<5;j++)for(let i=0;i<lines[j].length;i++)if(lines[j][i]==='1'){
    const r=size*.505,t=size*.616,u=(z<0?1:-1)*(x+i*size),v=y+(2-j)*size*1.22
    face(c,m,[u-r,v-t,z],[u+r,v-t,z],[u+r,v+t,z],[u-r,v+t,z])
   }
   x+=size*(1+lines[0].length)
  }
 }
 badge('MC-26',.0147,.456,-2.234,0x152e53,0)
 for(const [r,q,m] of [[.078,chrome,5],[.065,deep,2]]){
  grid(24,1,q,m,(u,v)=>[r*sin(u*tau)*v,.679+r*cos(u*tau)*v,-2.192+r*.1])
 }
 badge('MC',.011,.68,-2.193,chrome,5)
 badge('MC',.013,.531,2.262,chrome,5)
 finish('MC 26 • enamel, lamps and crystal',chassis)
 const wheels=[]
 for(const s of [-1,1])for(const z of [-axle,axle]){
  const P=(a,r,h)=>[s*h,cos(a)*r,sin(a)*r]
  const profile=[[-.126,.21],[-.119,.307],[-.094,.336],[-.072,.34],[-.021,.34],[-.019,.335],[-.012,.335],[-.009,.34],
   [.039,.34],[.042,.334],[.048,.334],[.051,.34],[.086,.34],[.108,.328],[.121,.304],[.115,.254]]
  for(let i=1;i<profile.length;i++){
   const [x,r]=profile[i-1],[a,b]=profile[i]
   grid(24,1,i>12?tire:0x191b1d,0,(u,v)=>P(tau*u,mix(r,b,v),mix(x,a,v)))
  }
  for(const [r,R,h,col,m] of [[.254,.246,.119,nickel,5],[.246,.224,.121,0x3f464f,0],[.224,.216,.123,chrome,5],[.217,0,.068,0x2c3137,0],[.176,0,.071,0x6f7275,0],[.055,0,.127,nickel,5],[.041,0,.131,coal,0]]){
   grid(24,1,col,m,(u,v)=>P(tau*u,mix(r,R,v),h))
  }
  for(let j=0;j<5;j++){
   const a=tau*j/5
   for(const d of [-1,1]){
    face(chrome,5,P(a-d*.21,.041,.122),P(a+d*.37,.042,.122),P(a+d*.231,.229,.122),P(a+d*.12,.229,.122))
    face(0x54616e,0,P(a,.048,.113),P(a+d*.089,.227,.113),P(a+d*.124,.227,.122),P(a-d*.18,.041,.122))
   }
  }
  const w=finish('Machined split-spoke wheel',car)
  w.position.set(.814*s,.341,z);wheels.push(w)
 }
 return {car,chassis,wheels,brake,distanceLOD}
}
