// World units are metres. World-space material coordinates stay fixed at
// boundaries and after dropping a detail tier. Painted RGB is in sRGB.
export const vertex = `
precision highp float;
attribute vec3 position;
attribute vec4 paint;
uniform mat4 world,viewProjection;
#ifdef INSTANCES
attribute vec4 world0,world1,world2,world3;
#endif
varying vec3 p,c;
varying float kind;
varying vec2 uv;
void main(){
  mat4 transform=world;
  #ifdef INSTANCES
    transform=world*mat4(world0,world1,world2,world3);
  #endif
  p=(transform*vec4(position,1.)).xyz;
  c=paint.rgb;
  float tag=floor(paint.a*255.+.5);
  kind=tag>=16.?8.:min(tag,12.);
  float k=tag-12.;
  uv=tag>=16.?vec2(mod(tag,2.),step(18.,tag)):tag>=12.?vec2(step(.5,k)*step(k,2.5),step(1.5,k)):vec2(-1.);
  gl_Position=viewProjection*vec4(p,1.);
}`

const atmosphere = `
uniform vec3 eye,sun;
uniform float dusk,clock,haze;
uniform sampler2D grain,clouds;
vec3 horizon(vec3 v){
  float west=max(0.,dot(v,sun));
  return mix(mix(vec3(.791,.854,.884),vec3(1.,.899,.735),west*west),
    mix(vec3(.53,.51,.62),vec3(1.,.553,.321),west*west),dusk);
}
// In a 2x2 fragment quad crossing south, unwrap the negative half angle
// before implicit texture derivatives. Otherwise one column samples the
// lowest mip of the whole panorama, even with a wrapping sampler.
float bearing(vec3 v){
  float u=atan(v.x,-v.z)*.159154943;
  return u+step(.5,max(abs(dFdx(u)),abs(dFdy(u))))*step(u,0.);
}
vec3 skyLight(vec3 v){
  float h=clamp(v.y,0.,1.),mu=max(0.,dot(v,sun));
  vec3 zenith=mix(vec3(.173,.456,.733),vec3(.066,.091,.218),dusk);
  vec3 sky=mix(horizon(v),zenith,pow(h,.56));
  // Only the sky cap of the CC0 panorama. No foreign terrain on the horizon.
  vec2 coord=vec2(bearing(v)+.5,.446-.87*asin(h)*.3183099);
  vec3 cap=texture2D(clouds,coord).rgb;
  float billow=smoothstep(.36,.85,cap.r);
  vec3 cloud=mix(vec3(1.,.964,.921),vec3(1.,.557,.35),dusk);
  sky=mix(sky,cloud,billow*.86*smoothstep(.018,.19,h));
  sky=mix(sky,cap,.21*(1.-dusk)*smoothstep(.1,.43,h));
  return sky + vec3(1.,.78,.46)*(.36*pow(mu,18.)+.34*pow(mu,420.)+.91*smoothstep(.99974,.99986,mu));
}
// One shoreline profile serves the sky, distant air and water reflection.
// R and G are separate angles to the crowns and the bare ground so there
// is still visible relief when the camera sees over the treetops.
uniform sampler2D shoreMap;
vec3 farBank(vec3 v,vec3 sky){
  if(v.y>.21 || v.y<-.072)return sky;
  float u=bearing(v);
  float slope=v.y/max(.001,length(v.xz));
  vec4 field=texture2D(shoreMap,vec2(u,.5));
  vec2 line=(field.rg*255.-48.)/1024.;
  if(slope>line.x+.017)return sky;
  float lake=smoothstep(.041,.158,field.a);
  float shore=clamp((255.*field.a-128.)/1536.,-.041,.026);
  float cover=smoothstep(.001,.015,line.x-line.y);
  vec2 uv=vec2(u*16.,slope*2.54648);
  vec2 drift=texture2D(grain,uv*.3125).rg-.5;
  vec4 canopy=texture2D(grain,uv*2.0+drift*.45);
  vec4 twig=texture2D(grain,uv*8.0+vec2(.22,.37)+drift);
  float clump=canopy.r-.5,leaf=twig.r-.5;
  float tip=line.x+(.019*clump+.011*leaf+.008*(canopy.g-.5))*cover;
  float top=smoothstep(-.0013,.0016,tip-slope);
  float lit=smoothstep(.08,1.02,(slope-line.y)/max(.014,tip-line.y));
  float warmth=clamp(.24+lit*.34+clump*.82+leaf*.45+drift.x*.24,0.,1.);
  vec3 wood=mix(vec3(.076,.149,.139),vec3(.462,.514,.213),warmth);
  wood+=vec3(.81,.64,.18)*max(0.,leaf+clump*.65+lit*.18-.37);
  vec3 earth=mix(vec3(.19,.241,.156),vec3(.338,.391,.178),canopy.r);
  vec3 bank=mix(earth,wood,cover*.97);
  bank*=.72+.28*smoothstep(shore,shore+.018,slope+.013*clump);
  bank+=vec3(.109,.082,.061)*lake*(1.-smoothstep(.0003,.004,abs(slope-shore)));
  bank*=mix(vec3(1.),vec3(.45,.42,.58),dusk);
  bank=mix(bank,horizon(v),.075+.42*smoothstep(.0,.88,field.b));
  // Carry open water beneath the far escarpment where no loaded tile remains.
  float wave=texture2D(grain,vec2(u*3.,slope*36.+clock*.003)).r;
  vec3 distant=mix(vec3(.214,.329,.411),vec3(.112,.152,.225),dusk)+.073*(wave-.5);
  bank=mix(bank,distant,lake*(1.-smoothstep(shore-.0018,shore+.0004,slope)));
  return mix(sky,bank,top*smoothstep(-.072,-.032,v.y));
}`
export const skyVertex = `
attribute vec3 position;
uniform mat4 viewProjection;
uniform vec3 eye;
varying vec3 ray;
void main(){ ray=position;gl_Position=viewProjection*vec4(eye+position*3500.,1.);gl_Position.z=gl_Position.w*.9999999; }`
export const skyFragment = `
precision highp float;
varying vec3 ray;
${atmosphere}
void main(){
 vec3 v=normalize(ray);
 vec3 rgb=skyLight(v);
 rgb=mix(rgb,mix(vec3(.411,.49,.367),vec3(.19,.207,.227),dusk),1.-smoothstep(-.05,.0,v.y));
 gl_FragColor=vec4(farBank(v,rgb),1.);
}`

export const fragment = `
precision highp float;
varying vec3 p,c;
varying float kind;
varying vec2 uv;
uniform sampler2D leaves,depthField,contactMap;
uniform sampler2D roadMap,walkMap,grassMap,barkMap,wallMap,slateMap;
uniform sampler2D grassN,barkN,wallN;
uniform vec2 fieldCenter;
uniform vec4 player;
uniform float footing;
uniform vec2 offset;
uniform float pitchSize;
${atmosphere}
float sampleBlocker(vec2 st,float y){
  vec2 rg=floor(texture2D(depthField,st).rg*255.+.5);
  float tree=step(128.,rg.g);
  float z=(rg.r+(rg.g-tree*128.)*256.-10000.)*.01;
  return smoothstep(.08,.21,z-y)*(1.-.107*tree);
}
// Receiver bias on oblique ground and walls.
float shade(vec3 n){
  vec2 st=(p.xz*vec2(1.,-1.)+p.y*vec2(.76,.32)/.59-offset)/480.;
  if(any(lessThan(st,vec2(0.)))||any(greaterThan(st,vec2(1.))))return 1.;
  vec2 px=st/pitchSize-.5;
  vec2 a=(floor(px)+.5)*pitchSize,f=fract(px);
  float y=p.y+.045+.07*(1.-abs(n.y));
  #ifdef FAST
  return 1.-.88*sampleBlocker(st,y);
  #else
  return 1.-.93*mix(mix(sampleBlocker(a,y),sampleBlocker(a+vec2(pitchSize,0.),y),f.x),
    mix(sampleBlocker(a+vec2(0.,pitchSize),y),sampleBlocker(a+pitchSize,y),f.x),f.y);
  #endif
}
float mortar(float t,float w,float dw) {
  return (1.-smoothstep(w-dw,w+dw+.001,abs(fract(t+.5)-.5)))*(1.-smoothstep(.17,.53,dw));
}
float hash(vec2 v){ vec3 a=fract(vec3(v.xyx)*vec3(.123,.317,.113));a+=dot(a,a.zxy+31.3);return fract((a.x+a.z)*a.y); }
void main(){
 vec3 base=c;
 int k=int(kind+.5);
 vec3 v=p-eye;
 float d=length(v);
 v/=max(.001,d);
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 float nv=clamp(dot(n,-v),0.,1.);
 vec2 wall=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
 vec2 station=abs(n.y)>.72?p.xz:wall;
 vec2 footprint=fwidth(station);
 vec4 weather=texture2D(grain,station*.095);
 vec3 texel=weather.rgb-vec3(.5,.5,0.);
 float speck=weather.a-.5;
 vec3 spec=vec3(0.);
 float nl=max(dot(n,sun),0.);
 float light=shade(n);
 #ifndef FAST
 // Fine penumbra variation beneath cutout canopies.
 if(n.y>.61 && light<.84 && k>0 && k<=3){
  float canopy=step(.5,texture2D(depthField,(p.xz*vec2(1.,-1.)+p.y*vec2(.76,.32)/.59-offset)/480.).g);
  vec2 brush=texture2D(grain,p.xz*vec2(.47,.62)).rg;
  float branch=texture2D(grain,p.xz*vec2(.21,.134)).r;
  float glint=smoothstep(.638,.778,brush.x*.57+brush.y*.23+branch*.35-.082);
  light+=canopy*glint*(1.-light)*.87;
 }
 #endif
 vec2 footprintUV=.5+(p.xz*vec2(1.,-1.)-fieldCenter)/128.;
 float distEdge=max(abs(footprintUV.x-.5),abs(footprintUV.y-.5));
 float occlusion=texture2D(contactMap,footprintUV).r*(1.-smoothstep(.4,.49,distEdge));
 float ao=1.-occlusion*.61*abs(n.y)*step(.26,n.y);
 vec2 pavement=p.xz*vec2(.966,1.)+p.zx*vec2(.039,-.039);
 float grazing=pow(1.-nv,4.);
 float close=1.-smoothstep(23.,82.,d);
 #ifdef FAST
 if(k!=12 && k!=4) {
   float variation=(weather.r-.5)*.18+(weather.g-.5)*.16-.13*weather.b;
   if(k==1)base*=.53+texture2D(roadMap,pavement*.28).rgb*1.22;
   if(k==2)base*=.49+texture2D(walkMap,pavement*.36).rgb*1.22;
   if(k==3)base*=.14+texture2D(grassMap,pavement*.42).rgb*vec3(1.15,1.47,1.72);
   if(k==5)base*=.62+texture2D(wallMap,station*.38).r*.91;
   if(k==9)base*=.44+texture2D(barkMap,wall*.54).r*1.7;
   vec3 fill=mix(vec3(.137,.104,.094),vec3(.31,.412,.563),.5+.5*n.y);
   vec3 direct=mix(vec3(1.96,1.54,1.04),vec3(.79,.303,.159),dusk);
   vec3 lit=base*sqrt(fill*(1.-dusk*.64)+direct*nl*light)*(1.+variation);
   if(k==8)lit=mix(lit,vec3(.52,.68,.77),.26+.35*grazing);
   if(k==11)lit+=vec3(.3,.19,.083);
   float f=clamp(d/haze,0.,1.);
   gl_FragColor=vec4(mix(lit*sqrt(ao),farBank(v,horizon(v)),f*(.35+.65*f)),1.);
   return;
 }
 #endif
 if(k==12) {
   vec4 frond=texture2D(leaves,uv);
   #ifdef CUTOUT
   if(frond.a<.4+.23*(1.-smoothstep(.0,.28,nv)))discard;
   #endif
   base*=frond.rgb*vec3(1.32,1.49,1.37);
   nl=.2+.76*abs(dot(n,sun));
   light=.19+light*.81;
   float trans=pow(max(0.,dot(v,sun)),4.);
   base*=vec3(.956,.937,.815)+light*trans*vec3(.69,.47,.109);
   ao=1.;
 }else if(k==1){
   vec3 aggregate=texture2D(roadMap,pavement*.28).rgb;
   base*=.37+1.62*aggregate;
   vec4 chips=texture2D(grain,p.xz*.54);
   base*=.963+.21*texel.r+.23*texel.g+.15*speck+.25*(chips.g-.5)-.24*texel.b;
   base+=vec3(.026,.028,.031)*grazing;
   #ifndef FAST
   vec4 wash=texture2D(grain,p.xz*.037);
   base+=.052*(wash.r-.49)+.035*(wash.g-.5)-.028*wash.b;
   spec=mix(vec3(.014),vec3(.064),grazing)*pow(max(0.,dot(reflect(v,n),sun)),15.);
   #endif
 }else if(k==2){
   vec3 cement=texture2D(walkMap,pavement*.367).rgb;
   base*=.37+1.48*cement;
   base*=1.+texel.r*.135+texel.g*.15+speck*.11-.123*texel.b;
   vec2 slab=station/1.65;
   float seam=max(mortar(slab.x,.005,footprint.x/1.65),mortar(slab.y,.005,footprint.y/1.65));
   float lip=max(mortar(slab.x-.008,.006,footprint.x/1.65),mortar(slab.y-.008,.006,footprint.y/1.65));
   base*=1.-.42*seam+.123*lip+(hash(floor(slab))-.5)*.037;
 }else if(k==3){
   vec3 blades=texture2D(grassMap,pavement*.45).rgb;
   vec2 bladeN=texture2D(grassN,pavement*.45).rg-.5;
   nl=max(.0,dot(sun,normalize(n+vec3(bladeN.x,.06,bladeN.y)*.96)));
   base*=(.15+blades*vec3(1.17,1.44,1.87))*(.96+texel.r*.48+texel.g*.17+speck*.16);
   base*=vec3(.93,.945,.86);
   base+=vec3(.044,.024,-.028)*(texture2D(grain,p.xz*.022).r-.38);
 }else if(k==4){
   vec2 a=p.xz*vec2(.046,.175)+clock*vec2(.0063,-.019);
   vec2 b=vec2(a.y*.53,-a.x*.83)+clock*vec2(.005,.014);
   vec2 wind=texture2D(grain,a).rg+texture2D(grain,b).gr-1.;
   vec2 ripples=texture2D(grain,p.xz*vec2(.34,1.06)+clock*vec2(.014,-.057)).rg-.5;
   float rough=mix(1.,.29,smoothstep(12.,124.,d));
   vec2 slope=(wind*vec2(.084,.17)+ripples*vec2(.09,.138))*rough;
   n=normalize(vec3(slope.x,1.,slope.y));
   vec3 ray=reflect(v,n);
   ray.y=max(.0005,ray.y);
   ray=normalize(ray);
   vec3 refl=farBank(ray,skyLight(ray));
   vec3 water=mix(vec3(.113,.239,.322),vec3(.071,.094,.161),dusk);
   float fresnel=.195+.337*pow(1.-clamp(abs(dot(v,n)),0.,1.),3.);
   vec3 rgb=mix(water,refl,fresnel);
   rgb*=.82+.18*light+.102*wind.y+.113*ripples.x;
   float glint=pow(max(0.,dot(ray,sun)),367.);
   rgb+=vec3(1.,.836,.52)*glint*(.29+.71*light);
   float shoreFade=smoothstep(.47*haze,.98*haze,d);
   gl_FragColor=vec4(mix(rgb,farBank(v,rgb),shoreFade),1.);return;
 }else if(k==8){
   vec3 r=reflect(v,n);
   vec2 viewUV=vec2(atan(r.x,r.z),r.y);
   float line=.057+.175*texture2D(grain,viewUV*.74+p.y*.009).r;
   float roof=.05+floor(hash(vec2(floor(viewUV.x*3.),0.))*4.)*.036;
   line=mix(line,roof,.35);
   vec3 panes=mix(vec3(.119,.181,.169),mix(vec3(.61,.766,.854),vec3(.58,.372,.328),dusk),smoothstep(line-.04,line+.018,r.y));
   if(uv.x>=0.)panes*=.84+.27*texture2D(grain,viewUV*.63).g;
   else panes=mix(panes,farBank(r,skyLight(r)),.38*smoothstep(-.07,.21,r.y));
   base=mix(c*.59,panes,.53+.41*grazing);
   vec2 parallax=vec2(dot(v,vec3(n.z,0.,-n.x)),v.y)/max(.22,nv);
   vec2 display=fract(station/vec2(2.4,2.9)+.36*parallax);
   // An abstract warm display behind the glass, without an interior mesh.
   float wash=(1.-smoothstep(.0,.34,length((display-vec2(.5,.6))*vec2(1.2,.8))));
   float lit=step(.66,hash(floor(station/vec2(2.4,2.9))))*step(.0,uv.x);
   base+=lit*wash*vec3(.28,.126,.026)*(1.-grazing);
   if(uv.x>=0.){
     vec2 h=min(uv,1.-uv);
     float seal=smoothstep(.005,.034,min(h.x,h.y));
     base*=.58+.42*seal;
     base+=vec3(.104,.113,.114)*smoothstep(.75,1.,uv.y);
     #ifndef FAST
     float shutters=.036*sin(uv.y*112.)*(1.-smoothstep(.015,.066,fwidth(uv.y)));
     base+=shutters;
     #endif
   }
   spec=vec3(.84,.8,.74)*pow(max(0.,dot(r,sun)),190.);
   if(dusk>.05)spec+=vec3(.69,.288,.056)*dusk*step(.65,hash(floor(wall/vec2(3.,3.))))*.34;
 }else if(k==11) {
   spec=vec3(1.,.675,.286)*(.32+dusk*.71);
 }else {
   base*=1.+.135*texel.r+.076*texel.g+.072*speck;
   #ifndef FAST
   if(k==5){
     vec2 stone=station*.4;
     vec3 brick=texture2D(wallMap,stone).rgb;
     vec2 slope=texture2D(wallN,stone).rg-.5;
     vec3 u=normalize(vec3(n.z+.00001,0.,-n.x));
     nl=max(.0,dot(sun,normalize(n+u*slope.x*.56+vec3(0.,slope.y*.42,0.))));
     base*=.43+brick*vec3(1.39,2.31,4.4);
     vec2 b=station/vec2(.211,.075);
     b.x+=.5*mod(floor(b.y),2.);
     float joint=max(mortar(b.x,.024,footprint.x/.211),mortar(b.y,.057,footprint.y/.075));
     base*=1.+close*.14*(hash(floor(b))-.5);
     base=mix(base,vec3(.729,.651,.56),joint*.105);
   }else if(k==6){
     vec2 course=vec2(dot(p.xz,normalize(vec2(n.z+.00001,-n.x))),p.y*1.9)*.33;
     vec2 r=station/vec2(.42,.19);
     base*=.43+texture2D(slateMap,course).rgb*1.21;
     r.x+=.5*mod(floor(r.y),2.);
     base*=1.-.21*mortar(r.y,.042,footprint.y/.19)-.11*mortar(r.x,.024,footprint.x/.42);
     base*=1.+close*.15*(hash(floor(r))-.5);
   }else if(k==7){
     float y=station.y/.151;
     base*=1.-.21*mortar(y,.055,footprint.y/.151)+.11*mortar(y-.12,.074,footprint.y/.151);
   }else if(k==9){
     vec3 timber=texture2D(barkMap,wall*.53).rgb;
     vec2 slope=texture2D(barkN,wall*.53).rg-.5;
     vec3 tangent=normalize(vec3(n.z+.00001,0.,-n.x));
     nl=max(.0,dot(sun,normalize(n+tangent*slope.x+vec3(0.,slope.y,0.))));
     base*=.28+timber*vec3(2.47,3.1,3.93);
   }
   #endif
   if(k==10)spec+=vec3(.24,.211,.175)*pow(max(.0,dot(reflect(v,n),sun)),65.);
 }
 vec3 hemi=mix(vec3(.15,.114,.096),vec3(.325,.42,.606),.5+.5*n.y);
 vec3 key=mix(vec3(1.96,1.54,1.04),vec3(.79,.303,.159),dusk);
 vec3 illumination=hemi*(1.-dusk*.64)+key*nl*light;
 if(k==10){
   if(c.r>.89&&c.g<.17&&c.b<.17)spec+=vec3(.61,.008,.003);
   vec3 R=reflect(v,n);
   float horizonY=.12+.26*texture2D(grain,vec2(atan(R.x,R.z)*.21,R.y*.313)).r;
   vec3 reflection=mix(vec3(.145,.133,.096),skyLight(R),smoothstep(horizonY-.02,horizonY+.01,R.y));
   spec+=reflection*reflection*(.047+.34*grazing);
 }
 vec3 rgb=base*base*illumination*ao+spec*(k==11?1.:.23+.77*light);
 vec2 diff=p.xz-player.xy;
 if(player.z>0. && n.y>.55 && abs(p.y-footing)<.24 && k!=10 && k!=8 && k!=11){
   vec2 car=vec2(dot(diff,vec2(cos(player.w),sin(player.w))),dot(diff,vec2(-sin(player.w),cos(player.w))));
   float contact=player.z>1.5?length(car/vec2(1.29,2.7)):length(diff)/.57;
   rgb*=.35+.65*smoothstep(.09,1.,contact);
   if(length(diff)<5.&&k!=4){
     // Project the dynamic silhouette onto the ground in the baked light direction.
     vec2 ray=vec2(.76,-.32)/.59;
     vec2 along=vec2(cos(player.w),sin(player.w));
     vec2 across=vec2(-along.y,along.x);
     float mask;
     if(player.z>1.5){
       vec2 s=diff-ray*.69;
       vec2 f=abs(vec2(dot(s,along),dot(s,across)))-vec2(1.16,2.28);
       vec2 top=diff-ray*1.18;
       mask=min(length(max(f,0.))-.13,length(vec2(dot(top,along),dot(top,across))/vec2(1.,1.64))-1.);
     }else{
       float t=clamp(dot(diff,ray)/dot(ray,ray),0.,1.65);
       vec2 s=diff-ray*t;
       float width=.073+.182*smoothstep(.35,.98,t)-.134*smoothstep(1.35,1.62,t);
       mask=length(s)-width;
       if(t<.69)mask=min(length(s+.113*along),length(s-.113*along))-.088;
     }
     rgb*=1.-(1.-smoothstep(-.053,.086,mask))*.66*light;
   }
 }
 rgb=sqrt(max(vec3(0.),rgb));
 // Warm film shoulder and cooler shaded toe.
 rgb=rgb*(1.155-.165*rgb)-.048;
 rgb=mix(vec3(dot(rgb,vec3(.25,.64,.11))),rgb,.93);
 vec3 air=farBank(v,horizon(v));
 float fog=clamp(d/haze,0.,1.);
 gl_FragColor=vec4(mix(rgb,air,fog*(.22+.78*fog)),1.);
}`

// Clear laminated panels are fictional. Keep the same sky behind each pane.
export const domeFragment = `
precision highp float;
varying vec3 p,c;
varying float kind;
${atmosphere}
void main(){
 vec3 dir=normalize(p-eye);
 vec3 cloud=farBank(dir,skyLight(dir));
 float opacity=abs(kind-8.)<.5?.07:.48;
 vec3 structure=kind>10.5?vec3(1.,.72,.29):c*mix(.85,.43,dusk);
 gl_FragColor=vec4(mix(cloud,structure,opacity),1.);
}`
