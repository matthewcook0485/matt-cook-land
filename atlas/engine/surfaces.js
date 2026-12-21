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

const atmosphere=`
uniform vec3 eye,sun;
uniform float dusk,clock,haze;
uniform sampler2D grain;
vec3 horizon(vec3 v){
  float west=max(0.,dot(v,sun));
  return mix(mix(vec3(.791,.854,.884),vec3(1.,.899,.735),west*west),
    mix(vec3(.53,.51,.62),vec3(1.,.553,.321),west*west),dusk);
}
vec3 skyLight(vec3 v){
  float h=clamp(v.y,0.,1.),mu=max(0.,dot(v,sun));
  vec3 zenith=mix(vec3(.173,.456,.733),vec3(.066,.091,.218),dusk);
  vec3 sky=mix(horizon(v),zenith,pow(h,.56));
  vec2 t=v.xz/(.105+h)*.123+vec2(clock*.00036,0.);
  float mist=texture2D(grain,t).r*.76+texture2D(grain,t*2.86).r*.24;
  float wisps=smoothstep(.48,.73,mist)*smoothstep(.005,.18,h);
  vec3 cloud=mix(vec3(.99,.975,.929),vec3(.91,.565,.419),dusk);
  sky=mix(sky,cloud,wisps*.77);
  return sky + vec3(1.,.78,.46)*(.36*pow(mu,18.)+.34*pow(mu,420.)+.91*smoothstep(.99974,.99986,mu));
}`
export const skyVertex=`
attribute vec3 position;
uniform mat4 viewProjection;
uniform vec3 eye;
varying vec3 ray;
void main(){ ray=position;gl_Position=viewProjection*vec4(eye+position*3500.,1.);gl_Position.z=gl_Position.w*.9999999; }`
export const skyFragment=`
precision highp float;
varying vec3 ray;
${atmosphere}
void main(){
 vec3 v=normalize(ray);
 vec3 rgb=skyLight(v);
 rgb=mix(rgb,mix(vec3(.411,.49,.367),vec3(.19,.207,.227),dusk),1.-smoothstep(-.05,.0,v.y));
 gl_FragColor=vec4(rgb,1.);
}`

export const fragment=`
precision highp float;
varying vec3 p,c;
varying float kind;
varying vec2 uv;
uniform sampler2D leaves,depthField;
uniform vec4 player;
uniform vec2 offset;
uniform float pitchSize;
${atmosphere}
float sampleBlocker(vec2 st,float y){
  vec2 rg=floor(texture2D(depthField,st).rg*255.+.5);
  float tree=step(128.,rg.g);
  float z=(rg.r+(rg.g-tree*128.)*256.-10000.)*.01;
  return smoothstep(.08,.21,z-y)*(1.-.29*tree);
}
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
 float grazing=pow(1.-nv,4.);
 float close=1.-smoothstep(23.,82.,d);
 if(k==12) {
   vec4 frond=texture2D(leaves,uv);
   if(frond.a<.4+.23*(1.-smoothstep(.0,.28,nv)))discard;
   base*=frond.rgb*vec3(1.18,1.23,1.08);
   nl=.24+.55*abs(dot(n,sun));
   light=.24+light*.76;
 }else if(k==1){
   vec4 chips=texture2D(grain,p.xz*.54);
   base*=.963+.21*texel.r+.23*texel.g+.15*speck+.25*(chips.g-.5)-.24*texel.b;
   base+=vec3(.026,.028,.031)*grazing;
   #ifndef FAST
   vec4 wash=texture2D(grain,p.xz*.037);
   base+=.052*(wash.r-.49)+.035*(wash.g-.5)-.028*wash.b;
   spec=mix(vec3(.014),vec3(.064),grazing)*pow(max(0.,dot(reflect(v,n),sun)),15.);
   #endif
 }else if(k==2){
   base*=1.+texel.r*.135+texel.g*.15+speck*.11-.123*texel.b;
   vec2 slab=station/1.65;
   base*=1.-.18*max(mortar(slab.x,.006,footprint.x/1.65),mortar(slab.y,.005,footprint.y/1.65));
 }else if(k==3){
   base*=vec3(1.02,1.,.94)*(.987+texel.r*.49+texel.g*.34+speck*.26);
   base+=vec3(.044,.024,-.028)*(texture2D(grain,p.xz*.022).r-.38);
 }else if(k==4){
   vec2 a=p.xz*vec2(.042,.147);a.x+=.0063*clock;
   vec2 shift=texture2D(grain,a).rg+texture2D(grain,vec2(a.y*.4,a.x*.75-clock*.012)).gr-1.;
   n=normalize(vec3(shift.x*.21,1.,shift.y*.42));
   vec3 ray=reflect(v,n);
   float ripple=pow(max(0.,dot(ray,sun)),235.);
   vec3 water=mix(vec3(.112,.304,.323),vec3(.076,.101,.181),dusk);
   vec3 bank=mix(vec3(.268,.365,.243),vec3(.083,.126,.108),dusk);
   vec3 refl=mix(bank,skyLight(ray),smoothstep(.045,.14,ray.y));
   vec3 rgb=mix(water,refl,.27+.57*pow(1.-abs(v.y),3.))+vec3(1.,.81,.44)*ripple;
   gl_FragColor=vec4(mix(rgb,horizon(v),smoothstep(50.,haze,d)),1.);return;
 }else if(k==8){
   vec3 r=reflect(v,n);
   float line=.045+.12*texture2D(grain,vec2(r.x+r.z,r.y)*.44).g;
   vec3 panes=mix(vec3(.119,.181,.169),mix(vec3(.61,.766,.854),vec3(.58,.372,.328),dusk),smoothstep(line-.04,line+.018,r.y));
   base=mix(c*.87,panes,.39+.4*grazing);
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
     vec2 b=station/vec2(.211,.075);
     b.x+=.5*mod(floor(b.y),2.);
     float joint=max(mortar(b.x,.024,footprint.x/.211),mortar(b.y,.057,footprint.y/.075));
     base*=1.+close*.14*(hash(floor(b))-.5);
     base=mix(base,vec3(.729,.651,.56),joint*.41);
   }else if(k==6){
     vec2 r=station/vec2(.42,.19);
     r.x+=.5*mod(floor(r.y),2.);
     base*=1.-.21*mortar(r.y,.042,footprint.y/.19)-.11*mortar(r.x,.024,footprint.x/.42);
     base*=1.+close*.15*(hash(floor(r))-.5);
   }else if(k==7){
     float y=station.y/.151;
     base*=1.-.21*mortar(y,.055,footprint.y/.151)+.11*mortar(y-.12,.074,footprint.y/.151);
   }else if(k==9){
     base*=1.+.3*(texture2D(grain,station*vec2(.11,1.6)).r-.5);
   }
   #endif
   if(k==10)spec+=vec3(.24,.211,.175)*pow(max(.0,dot(reflect(v,n),sun)),65.);
 }
 vec3 hemi=mix(vec3(.237,.174,.146),vec3(.55,.678,.832),.5+.5*n.y);
 vec3 key=mix(vec3(1.36,1.061,.737),vec3(.79,.303,.159),dusk);
 vec3 illumination=hemi*(1.-dusk*.64)+key*nl*light;
 vec3 rgb=base*base*illumination+spec*(k==11?1.:.23+.77*light);
 vec2 diff=p.xz-player.xy;
 if(player.z>0. && abs(n.y)>.5){
   vec2 car=vec2(dot(diff,vec2(cos(player.w),sin(player.w))),dot(diff,vec2(-sin(player.w),cos(player.w))));
   float contact=player.z>1.5?length(car/vec2(1.29,2.7)):length(diff)/.57;
   rgb*=.47+.53*smoothstep(.09,1.,contact);
 }
 rgb=sqrt(max(vec3(0.),rgb));
 rgb=(rgb-.44)*1.046+.44;
 vec3 air=horizon(v);
 float fog=clamp(d/haze,0.,1.);
 gl_FragColor=vec4(mix(rgb,air,fog*(.35+.65*fog)),1.);
}`
