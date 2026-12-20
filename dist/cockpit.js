// Driver's viewpoint in metres, +Y up, +Z forward. All trim is in vehicle
// space. Moving the eye does not rotate the cabin when looking out a window.
const B=BABYLON,{PI,sin,cos,min,max,abs}=Math,tau=2*PI
const shade=(c,v)=>Math.round((c>>16)*v)*65536+Math.round((c>>8&255)*v)*256+Math.round((c&255)*v)
const mix=(a,b,t)=>a+(b-a)*t
const start=-2.31,sweep=4.62

export function makeCockpit(scene,camera,low){
 let rig=null,show=false
 return (visible,speed,steer,carYaw,carPitch,carRoll)=>{
  if(!visible){if(show){rig.root.setEnabled(false);show=false}return}
  if(!rig)rig=assemble(scene,low)
  const {root,wheel,mph,tach}=rig
  if(!show){root.setEnabled(true);show=true}
  root.position.copyFrom(camera.position)
  // Give the eye a little more clearance with the taller phone field of view.
  if(camera.fov>1.05)root.position.y-=.042
  root.rotation.set(carPitch||0,carYaw,carRoll||0)
  wheel.rotation.z=-steer*1.62
  const v=abs(speed)*2.23693629
  mph.rotation.z=-start-sweep*min(v/120,1)
  const band=v<17?0:v<32?1:v<51?2:3
  const rpm=780+v*[171,95,63,44][band]
  tach.rotation.z=-start-sweep*min(rpm/8000,1)
 }
}

function artwork(scene){
 const t=new B.DynamicTexture('Driver • backlit instruments',1024,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
 t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4
 const c=t.getContext()
 c.fillStyle='#11151b';c.fillRect(0,0,1024,1024)
 const circle=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 const grad=(g,stops)=>{for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i]);return g}
 function label(s,x,y,h,col,bold=600){
  c.font=bold+' '+h+'px Arial,sans-serif';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)
 }
 function dial(x,y,r,kind){
  c.save();c.translate(x,y);c.scale(r/164,r/164)
  circle(0,0,164,grad(c.createLinearGradient(0,-164,0,164),['#060708','#313338','#87929d','#25282e']))
  circle(0,0,158,grad(c.createLinearGradient(-110,-160,105,170),['#e3e6e5','#79848d','#252729','#bac8ce','#464d55']))
  circle(0,0,152,'#0b0e12')
  circle(0,0,148,grad(c.createRadialGradient(0,12,6,0,0,148),['#252d35','#171d21','#171b21','#0b1016']))
  const n=[12,8,4][kind],k=kind===2?4:5
  for(let i=0;i<=n*k;i++){
   const a=start+i*sweep/(n*k),big=i%k===0
   const col=kind===1&&i>n*k*.735||kind===2&&i<k?'#ff7c55':big?'#fff3d5':'#abbdc6'
   const radial=d=>[d*sin(a),-d*cos(a)]
   c.beginPath();c.moveTo(...radial(big?116:129));c.lineTo(...radial(142))
   c.lineWidth=big?4.5:2;c.strokeStyle=col;c.stroke()
   if(big){
    const value=kind===0?i*10/k:kind===1?i/k:['E','¼','½','¾','F'][i/k]
    label(String(value),...radial(97),kind===0?21:28,col)
   }
  }
  label(['MPH','RPM','FUEL'][kind],0,-42,kind?19:16,'#d2d4c9')
  if(kind===0){
   c.fillStyle='#070f11';c.fillRect(-53,67,106,30)
   c.fillStyle='#273b3a';c.fillRect(-49,70,98,24)
   label('MC   26',0,82,18,'#d7efc6',600)
  }
  if(kind===1)label('× 1000',0,62,18,'#cecebf')
  if(kind===2){
   c.save();c.rotate(1.18)
   c.fillStyle='#ff783a';c.fillRect(-4,-131,8,161);c.restore()
   circle(0,0,19,'#566066');circle(0,0,14,'#20252b')
  }
  const glass=grad(c.createLinearGradient(0,-150,0,72),['#acddff39','#acc8ec0b','#8896b300'])
  circle(0,0,148,glass);c.restore()
 }
 dial(180,188,140,1);dial(512,188,178,0);dial(844,188,140,2)
 // Recessed centre-stack radio, scale legends and perforated vent.
 c.fillStyle='#090e13';c.fillRect(0,400,638,206)
 c.fillStyle='#202b31';c.fillRect(51,428,538,150)
 c.fillStyle='#405058';c.fillRect(55,431,530,3)
 label('FM',126,478,34,'#a9bbb6')
 label('101.7',333,485,74,'#d2e9cf',500)
 label('ST',534,476,25,'#abc1b9')
 for(let i=0;i<52;i++){
  c.fillStyle=i===34?'#e7ab63':'#a6b8b8';c.fillRect(82+9*i,552-(i%5?8:15),2,i%5?8:15)
 }
 c.fillStyle='#0a0c10';c.fillRect(660,400,355,203)
 for(let i=0;i<8;i++){
  const g=grad(c.createLinearGradient(0,408+i*24,0,420+i*24),['#4f5862','#33363b','#1b1d21'])
  c.fillStyle=g;c.fillRect(666,408+i*24,341,11)
 }
 c.fillStyle='#25272b';c.fillRect(843,401,5,196)
 c.fillStyle='#929799';c.fillRect(811,501,65,9)
 // Fine grain embossed vinyl and leather. One atlas, shared by all trim.
 let k=2985
 const noise=c.createImageData(992,390)
 for(let i=0;i<noise.data.length;i+=4){
  k=(Math.imul(k,1664525)+1013904223)>>>0
  const v=181+(k>>26)
  noise.data[i]=noise.data[i+1]=noise.data[i+2]=v;noise.data[i+3]=255
 }
 c.putImageData(noise,0,624)
 c.fillStyle='#ffffff';c.fillRect(995,686,27,328)
 t.update(true);return t
}

function assemble(scene,low){
 const root=new B.TransformNode('Driver seating position',scene)
 const mat=new B.StandardMaterial('Charcoal leather and enamel',scene)
 mat.diffuseTexture=artwork(scene);mat.disableLighting=true;mat.backFaceCulling=false
 mat.emissiveColor=B.Color3.White();mat.specularColor=B.Color3.Black();mat.fogEnabled=false
 const white=[1008,828,0,0],grain=[2,627,982,382]
 let p=[],uv=[],indices=[],colors=[]
 function quad(a,b,c,d,tint,tex=white,top=tint){
  const n=p.length/3
  p.push(...a,...b,...c,...d);indices.push(n,n+1,n+2,n,n+2,n+3)
  for(const v of [tint,tint,top,top])colors.push((v>>16)/255,(v>>8&255)/255,(v&255)/255,1)
  const [x,y,w,h]=tex,l=x/1024,r=(x+w)/1024,u=1-y/1024,v=1-(y+h)/1024
  uv.push(l,v,r,v,r,u,l,u)
 }
 function mesh(name,parent=root){
  const m=new B.Mesh(name,scene),vd=new B.VertexData()
  vd.positions=p;vd.indices=indices;vd.uvs=uv;vd.colors=colors
  vd.applyToMesh(m)
  m.parent=parent;m.material=mat;m.layerMask=1;m.isPickable=false
  p=[];indices=[];colors=[];uv=[];return m
 }
 function plate(x,y,z,w,h,tint,tex=white,top=tint){
  const q=(a,b)=>[x+w*a*.5,y+h*b*.5,z]
  quad(q(-1,-1),q(1,-1),q(1,1),q(-1,1),tint,tex,top)
 }
 function button(x,y,z,r,n=24){
  const pt=(a,b,h)=>[x+cos(a)*b*r,y+sin(a)*b*r,z-h*r]
  for(let i=0;i<n;i++){
   const a=i*tau/n,b=(i+1)*tau/n
   const d=.65+.35*sin(a)
   quad(pt(a,1,0),pt(b,1,0),pt(b,.98,.55),pt(a,.98,.55),shade(0x4d535a,d))
   quad(pt(a,.98,.55),pt(b,.98,.55),pt(b,.86,.62),pt(a,.86,.62),shade(0xbec4c8,d))
   quad(pt(a,.86,.62),pt(b,.86,.62),pt(0,0,.64),pt(0,0,.64),0x28292e)
  }
  if(r>.012&&r<.05)plate(x,y+r*.61,z-.68*r,.085*r,.23*r,0xd8ddd5)
 }
 // The enamel and ivory stripes echo the avatar's car. A folded bonnet
 // catches a band of sky and muted blue along the fender shoulders.
 const bands=[[-.891,0x184573],[-.862,0x337ab9],[-.832,0x70b0db],[-.769,0x3b80ba],[-.677,0x295888],[-.398,0x2c72bb],
              [-.296,0x458dcc],[-.284,0xf9ae4d],[-.267,0x4283ba],[-.256,0xd1cfb6],[-.061,0xcfcdb7],
              [-.06,0x376da6],[.06,0x427cad],[.061,0xd6d5c2],[.256,0xd8d6be],[.267,0x4283ba],
              [.284,0xf9ae4d],[.296,0x458dcc],[.398,0x2c72bb],[.677,0x295888],[.769,0x3b80ba],[.832,0x70b0db],[.862,0x337ab9],[.891,0x184573]]
 function bonnet(x,s){
  const ridge=abs(x)>.767?.021:abs(x)<.3?.008:0
  return [.28+x*(1-.057*s),-.374-.179*s-.029*s*s+ridge,.96+1.035*s]
 }
 for(let i=1;i<bands.length;i++){
  const [x,col]=bands[i-1],u=bands[i][0]
  for(let j=0;j<6;j++){
   const k=j/6,v=k+1/6
   quad(bonnet(x,k),bonnet(u,k),bonnet(u,v),bonnet(x,v),shade(col,.48+.51*k),white,shade(col,.48+.51*v))
  }
 }
 // Layered dashboard rails, speaker grille and twin wiper blades.
 function run(a,b,profile,tex=grain){
  for(let i=1;i<profile.length;i++){
   const [y,z,col]=profile[i-1],[h,d,c]=profile[i]
   quad([a,y,z],[b,y,z],[b,h,d],[a,h,d],col,tex,c)
  }
 }
 run(-.627,1.24,[[-1.04,.556,0x101216],[-.484,.556,0x20252d],[-.459,.592,0x3e4042],
  [-.451,.596,0x1c2023],[-.438,.595,0x242326],[-.431,.599,0x9a9fa3],[-.425,.604,0x414a4d],
  [-.359,.618,0x32373e],[-.335,.638,0x454a51],[-.318,.669,0x565960],[-.31,.73,0x494d53],
  [-.332,.94,0x393d40],[-.345,1.008,0x171b1f],[-.387,1.019,0x12161a]])
 for(let i=0;i<93;i++){
  const x=-.49+i*.016
  quad([x,-.327,.902],[x+.009,-.327,.902],[x+.009,-.318,.82],[x,-.318,.82],0x21252a)
 }
 for(const start of [-.53,.25]){
  for(const [h,d,x,w,col] of [[.012,.016,0,.618,0x0d1318],[.004,.004,0,.618,0x697179],[.018,.028,.286,.059,0x20252c]]){
   const pt=(u,v)=>[start+x+u,-.334+.012*u+v,1.013+d-.046*u]
   quad(pt(0,0),pt(w,0),pt(w,h),pt(0,h),col)
  }
 }
 // Windscreen seals, cloth-lined pillars and window sills. These stay
 // attached to the vehicle while the camera is turned sideways.
 for(const s of [-1,1]){
  const pt=(u,v,d=0)=>[.29+s*(.895-.11*v+u),-.365+.647*v,1.004-.612*v+d]
  for(const [l,r,c] of [[-.048,-.035,0x070a0c],[-.035,-.028,0x393a3b],[-.028,.023,0x30363c],[.023,.037,0x171a1d]]){
   quad(pt(l,0),pt(r,0),pt(r,1),pt(l,1),c,grain,shade(c,1.5))
  }
  quad(pt(.037,0),pt(.05,0,-.091),pt(.05,1,-.091),pt(.037,1),0x181b20)
  const q=(z,y,k=0)=>[.29+s*(.898+k),y,z]
  quad(q(-1,-1),q(1,-1),q(1,-.392),q(-1,-.392),0x0d0f13,grain,0x393c40)
  quad(q(-1,-.392),q(1,-.392),q(1,-.38,.047),q(-1,-.38,.047),0x575c61)
  quad(q(-1,.266,-.12),q(.394,.266,-.12),q(.394,.41),q(-1,.41),0x17191c,grain)
  quad(q(-.51,-.39),q(-.415,-.39),q(-.415,.28,-.115),q(-.51,.28,-.115),0x22272e,grain)
 }
 quad([-.546,.275,.410],[1.145,.275,.410],[1.145,.284,.367],[-.546,.284,.367],0x17191b)
 quad([-.546,.284,.367],[1.145,.284,.367],[1.145,.284,-1.36],[-.546,.284,-1.36],0x25282a,grain)
 // Rounded binnacle, dark return and a fine brushed-aluminium lip.
 const arc=(a,d,r,y)=>[.254*r*cos(a),-.369+.19*r*sin(a)+y,d]
 for(let i=0;i<44;i++){
  const a=i*PI/44,b=(i+1)*PI/44,k=.66+.34*sin(a)
  const row=(z,r,y,d,t,h,c,top)=>quad(arc(a,z,r,y),arc(b,z,r,y),arc(b,d,t,h),arc(a,d,t,h),shade(c,k),white,shade(top,k))
  row(.652,1,.0,.695,1.01,0,0x535659,0x686e73)
  row(.695,1.01,0,.927,.91,-.12,0x595c63,0x30343a)
  row(.652,1,0,.647,.98,0,0x52575d,0x20242a)
  row(.647,.98,0,.649,.966,0,0x949da5,0x4f555a)
  row(.649,.966,0,.704,.956,0,0x171b1f,0x080a0f)
  quad(arc(a,.708,.966,0),arc(b,.708,.966,0),[0,-.445,.708],[0,-.445,.708],0x0a0d12)
 }
 // Centre stack. All controls are decorative and angled toward the driver.
 plate(.454,-.437,.541,.322,.241,0x17191c)
 plate(.454,-.375,.539,.261,.086,0xffffff,[2,404,632,198])
 plate(.454,-.496,.537,.302,.109,0x282b33)
 for(let i=-1;i<=1;i++)button(.454+i*.101,-.498,.526,.032)
 plate(.776,-.374,.594,.165,.094,0xffffff,[662,402,350,197])
 plate(-.405,-.374,.594,.165,.094,0xffffff,[662,402,350,197])
 mesh('Canton • dashboard, windscreen and hood')

 const binnacle=new B.TransformNode('Gauge rake',scene)
 binnacle.parent=root;binnacle.position.set(0,-.282,.660);binnacle.rotation.x=.38
 // Map round instrument faces without a square backing at the edges.
 for(const [x,offset,r] of [[0,512,180],[-.124,180,142],[.124,844,142]]){
  const dot=(a,d=r)=>[cos(a)*d,sin(a)*d]
  for(let j=0;j<60;j++){
   const a=tau*j/60,b=tau*(j+1)/60,n=p.length/3
   for(const [u,v] of [[0,0],dot(a),dot(b)]){
    p.push(x+u*.000374,v*.000374,-.001)
    uv.push((offset+u)/1024,1-(188-v)/1024);colors.push(1,1,1,1)
   }
   indices.push(n,n+1,n+2)
  }
 }
 mesh('Analog instruments',binnacle)
 function pointer(x,r){
  quad([-.004,-r*.24,0],[.004,-r*.24,0],[.0013,r,0],[-.0013,r,0],0xa92913,white,0xffad5b)
  button(0,0,-.001,.008,18)
  const arm=mesh('Backlit needle',binnacle)
  arm.position.set(x,0,-.003);return arm
 }
 const mph=pointer(0,.0558),tach=pointer(-.124,.042)
 // A lathed rim about a tilted column. Local Z turns the whole assembly,
 // including thumb grips, hand stitching and the centre witness mark.
 const spindle=new B.TransformNode('Steering column',scene)
 spindle.parent=root;spindle.position.set(0,-.294,.426);spindle.rotation.x=.318
 const n=low?80:128,m=low?10:14
 const rim=(a,t,d=0)=>{
  const r=.0172+.0026*Math.pow(abs(sin(2*a)),5)+d
  return [( .162+r*cos(t))*sin(a),(.162+r*cos(t))*cos(a),r*sin(t)]
 }
 for(let i=0;i<n;i++){
  const a=(i-.5)*tau/n,b=a+tau/n
  const finish=t=>{
   const lit=max(0,.58*cos(a)*cos(t)-.395*sin(a)*cos(t)-.712*sin(t))
   const spec=max(0,.355*cos(a)*cos(t)-.155*sin(a)*cos(t)-.915*sin(t))
   let c=shade(0x626974,.195+.55*lit+.24*Math.pow(spec,22))
   if(i===0)c=shade(0xdcc681,.72+.28*lit)
   return c
  }
  for(let j=0;j<m;j++){
   const u=tau*j/m,v=u+tau/m
   quad(rim(a,u),rim(b,u),rim(b,v),rim(a,v),finish(u),[2+i%20*44,628+j*18,43,17],finish(v))
  }
  {
   const u=4.18,v=u+.056
   quad(rim(a,u,.00042),rim(mix(a,b,.65),u,.00042),rim(mix(a,b,.65),v,.00042),rim(a,v,.00042),0x949395)
  }
 }
 for(const side of [-1,1]){
  const pt=(x,y,z)=>[side*x,y,z]
  quad(pt(.037,-.025,-.024),pt(.161,-.001,-.001),pt(.159,.048,-.001),pt(.037,.025,-.024),0x2d3237,grain,0x555b64)
  quad(pt(.047,-.017,-.025),pt(.141,.003,-.009),pt(.135,.012,-.009),pt(.047,-.01,-.025),0x747b87,white,0xd8d8d2)
  for(let i=0;i<3;i++)plate(side*(.074+.018*i),.021,-.026,.014,.012,0x0f1215)
 }
 plate(0,-.097,0,.047,.125,0x21252b)
 button(0,0,-.016,.066,56)
 plate(0,-.005,-.061,.039,.014,0x90989e)
 plate(0,-.005,-.062,.031,.01,0x214364)
 const wheel=mesh('Leather steering wheel',spindle)
 return {root,wheel,mph,tach}
}
