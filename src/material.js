import { occlusion } from './occlusion.js'
// World-space finish library. The mesh compiler supplies surface IDs and paint.
// Geometry, including glyphs, curbs, windows and door frames, comes from Blender.
export const vertexShader = `
attribute vec4 paint;
varying vec3 pos,tint;
varying float kind;
varying vec2 coords;
uniform float time;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
  #endif
  pos=(modelMatrix*p).xyz;
  tint=paint.rgb;
  float tag=floor(255.*paint.w+.5);
  kind=tag>=16.?8.:min(12.,tag);
  float uv=tag-12.;
  coords=tag>=16.?vec2(mod(tag,2.),step(18.,tag)):
    (kind==8.?vec2(-1.):vec2((uv==1.||uv==2.)?1.:0.,uv>=2.?1.:0.));
  if(kind==12.)pos.x+=.075*sin(1.6*time+pos.y*.8+.4*pos.z);
  gl_Position=vp*vec4(pos-cameraPosition,1.);
}`
const noise = `
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
  return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),a.x),a.y);
}
`
// One horizon for the atmosphere, distant geometry and reflected skylight.
// These functions work in display RGB. Surface lighting below works in linear RGB.
const atmosphere = `
uniform sampler2D distant;
vec3 air(float facing){
  return mix(vec3(.775,.855,.879),vec3(1.,.811,.566),facing*facing);
}
vec3 farBank(vec3 sky,vec3 v,float mu){
  if(v.y>.215)return sky;
  vec4 h=texture2D(distant,vec2(.5+atan(v.x,-v.z)*.159154943,.5));
  float edge=(h.r*255.-96.)/662.;
  float floorLine=(h.a*255.-96.)/662.;
  vec2 hedge=vec2(atan(v.x,-v.z),v.y);
  float leaves=.5*noise(207.*hedge)+.32*noise(429.*hedge)+.18*noise(72.*hedge);
  float ragged=(leaves-.5)*.029*h.g;
  float band=(1.-smoothstep(edge-.002,edge+.002,v.y+ragged))*step(.001,h.b);
  float mist=.595+.283*smoothstep(.11,.78,h.b)+.073*mu;
  vec3 oak=mix(vec3(.402,.339,.312),vec3(.183,.327,.281),h.g);
  oak=mix(oak,vec3(.24,.362,.317),1.-smoothstep(floorLine-.001,floorLine+.001,v.y));
  vec3 hill=mix(oak+.329*(leaves-.5),air(mu),mist);
  hill=mix(air(mu)*.9,hill,smoothstep(-.035,.032,v.y));
  return mix(sky,hill,band*.945);
}
vec3 daylight(vec3 v,float facing){
  float t=max(v.y,0.);
  float glow=facing*facing;
  glow*=glow;
  vec3 clear=mix(air(facing),vec3(.094,.339,.607),1.-exp(-4.05*t));
  return clear+vec3(.48,.315,.172)*glow*glow;
}
`
export const skyShader = `
varying vec3 ray;
uniform vec3 sun;
uniform float time;
${noise}
${atmosphere}
void main(){
  vec3 v=normalize(ray);
  float mu=max(dot(sun,v),0.);
  vec3 c=daylight(v,mu);
  // Advect a broad cloud layer. Rotate the smaller octaves out of alignment.
  vec2 st=v.xz/max(.09,v.y)*vec2(1.37,1.97)+vec2(.003*time,0.);
  mat2 octave=mat2(1.84,1.42,-1.42,1.84);
  st=vec2(st.x*1.08,st.y*.72);
  st+=.21*vec2(noise(2.7*st),noise(st*2.7+4.97));
  float mass=noise(st);
  st=octave*st;
  float lobe=noise(st);
  st=octave*st;
  float detail=noise(st)*.55+noise(octave*st)*.26+noise(octave*octave*st)*.13+noise(12.*st)*.06;
  float density=.52*mass+.28*lobe+.2*detail;
  float cover=smoothstep(.493,.618,density)*smoothstep(.072,.281,v.y);
  float shade=smoothstep(.46,.78,density-.31*(detail-.5)-.16*mu);
  vec3 cloud=mix(vec3(1.,.956,.832),vec3(.536,.641,.743),shade);
  c=mix(c,cloud+vec3(.31,.171,.067)*pow(mu,9.),cover);
  c+=vec3(.122,.061,.031)*pow(mu,5.)*smoothstep(.475,.54,density)*(1.-shade);
  c+=vec3(1.,.826,.586)*(.55*pow(mu,128.)+smoothstep(.99966,.99996,mu))*(1.-.85*cover);
  vec3 hot=max(c-.88,vec3(0.));
  c=min(c,vec3(.88))+hot/(1.+6.*hot);
  gl_FragColor=vec4(farBank(c,v,mu),1.);
}`
export const cutout = `
varying float kind;
varying vec2 coords;
uniform sampler2D leaf;
void main(){
  #ifdef CUTOUTS
    if(kind>11.5&&texture2D(leaf,coords).a<.38)discard;
  #endif
  gl_FragColor=vec4(1.);
}
`
// A soft contact shadow on the road under the local moving player.
export const contact = `
uniform vec3 foot;
uniform vec2 driveForward;
float grounding(vec3 pos) {
  if(foot.y<.5)return 1.;
  vec2 delta=pos.xz-foot.xz;
  if(foot.y>1.5){
    vec2 d=abs(vec2(dot(delta,driveForward),dot(delta,vec2(-driveForward.y,driveForward.x))));
    return 1.-.58*(1.-smoothstep(.04,1.,length(max(d-vec2(1.77,.62),vec2(0.)))));
  }
  return 1.-.36*(1.-smoothstep(.0,1.17,length(delta*vec2(1.,1.23))));
}
`
export const fragmentShader = `
varying vec3 pos,tint;
varying float kind;
varying vec2 coords;
uniform float time,inside,shell,quality;
uniform sampler2D leaf,depths,surfaceTile;
uniform mat4 shadowVP;
uniform vec3 sun;
${contact}
${noise}
${atmosphere}
${occlusion}

// Sub-texel tent weights keep the edge continuous between depth samples.
// Project the normal into the light basis to compare all nine samples
// against the receiver plane, including long shadows on sloping streets.
float shade(vec3 p,vec3 n){
  vec3 q=(shadowVP*vec4(p,1.)).xyz*.5+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>.498||q.z>1.||q.z<0.||inside>.5)return 1.;
  float pixel=abs(quality);
  vec2 cell=floor(q.xy/pixel)+.5;
  vec2 f=q.xy/pixel-cell;
  vec3 normal=mat3(shadowVP)*n;
  // The light frustum spans 122 m in x/y and 324.5 m in depth.
  const float aspect=122./324.5;
  vec2 slope=-normal.xy*(aspect*aspect)/min(-.0012,normal.z);
  float sum=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 delta=vec2(float(x),float(y))-f;
    vec2 weight=1.5-abs(delta);
    float ref=q.z+pixel*(dot(delta,slope)-.123);
    sum+=weight.x*weight.y*step(ref,texture2D(depths,q.xy+delta*pixel).x);
  }
  vec2 w=2.5-abs(f);
  return mix(sum/(w.x*w.y),1.,smoothstep(.345,.498,edge));
}

// Coverage of a narrow joint, integrated across a screen pixel. Pass the
// footprint before staggering courses so row offsets do not widen the joint.
float joint(float t,float width,float pixel){
  float d=abs(fract(t+.5)-.5);
  float halfPixel=max(.5*pixel,.0005);
  return clamp((min(halfPixel,width-d)+min(halfPixel,width+d))/(2.*halfPixel),0.,1.);
}

vec3 linearRGB(vec3 c){
  return c*(c*(.305306*c+.682171)+.012523);
}
vec3 finish(vec3 c){
  // A soft shoulder on sunlit paint and glints. Avoid a hard white clip.
  vec3 high=max(c-.72,vec3(0.));
  c=min(c,vec3(.72))+high/(1.+high*3.3);
  return max(vec3(0.),1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055);
}

void main(){
  vec3 cam=pos-cameraPosition;
  float distanceToEye=length(cam);
  vec3 v=cam/distanceToEye;
  vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
  if(abs(kind-4.)<.5)n=vec3(0.,1.,0.);
  float nl=dot(n,sun),nv=clamp(-dot(n,v),0.,1.);
  vec3 refl=reflect(v,n);
  vec3 c=tint;
  int k=int(kind+.5);
  vec2 wall=vec2(abs(n.x)>abs(n.z)?pos.z:pos.x,pos.y);
  vec2 uv=abs(n.y)>.6?pos.xz:wall;
  vec2 pixel=fwidth(uv);
  vec2 verticalPixel=fwidth(wall);
  float footprint=max(pixel.x,pixel.y);
  #ifdef CUTOUTS
    if(k==12){
      vec4 tex=texture2D(leaf,coords);
      // Thin out a nearly edge-on spray before it becomes a solid spike.
      if(tex.a<.38+.65*(1.-smoothstep(.26,.51,nv)))discard;
      c*=tex.rgb*vec3(1.08,1.13,1.17);
    }
  #endif
  float sunlit=max(0.,nl);
  float visible=shade(pos,nl<0.?-n:n);
  vec4 finishMap=texture2D(surfaceTile,uv*.225);
  float grain=finishMap.a-.5;
  float dust=finishMap.r-.5;
  float stone=finishMap.g-.5;
  float roughness=.78;
  float spec=.035;
  if(k==12){
    // Two-sided transmission and a little warm rim through the outer leaves.
    sunlit=.35+.37*abs(nl)+.45*pow(max(0.,dot(v,sun)),5.);
    visible=.25+.75*visible;
    float tip=clamp(.54+.24*nl+.31*dust,0.,1.);
    c*=mix(vec3(.71,.893,.957),vec3(1.042,1.036,.901),tip);
  }else if(k==5){
    vec2 q=uv/vec2(.226,.078);
    vec2 px=pixel/vec2(.226,.078);
    q.x+=.5*mod(floor(q.y),2.);
    float resolved=1.-smoothstep(.32,1.1,max(px.x,px.y));
    float fired=hash(floor(q))-.5;
    float mortar=max(joint(q.x,.022,px.x),joint(q.y,.062,px.y));
    float lip=joint(q.y-.082,.028,px.y)-joint(q.y+.082,.028,px.y);
    c*=1.+fired*vec3(.288,.35,.386)*resolved+.18*dust+.133*grain+.125*stone;
    c=mix(c,vec3(.697,.649,.565)+.09*dust,mortar*.67*resolved);
    c*=1.+.145*lip*resolved;
    roughness=.85-.08*fired;
  }else if(k==1||k==2){
    float aggregate=stone;
    float stain=noise(uv*.221)-.5;
    if(k==1){
      vec4 wear=texture2D(surfaceTile,mat2(.066,.048,-.048,.066)*uv);
      float split=wear.b+.42*finishMap.b;
      c*=vec3(.904,.951,.998)*(.945+.38*grain+.183*dust+.37*aggregate+.18*stain+.168*(wear.r-.5)-.68*split);
      roughness=.762+.218*stain+.073*aggregate;
    }else{
      float gap=max(joint(uv.x*.5,.003,pixel.x*.5),joint(uv.y*.5,.003,pixel.y*.5));
      float slab=hash(floor(uv*.5))-.5;
      c*=1.+.154*grain+.144*dust+.104*aggregate+.121*stain+.071*slab-.39*gap-.165*finishMap.b;
      roughness=.77+.155*dust;
    }
  }else if(k==3){
    float turf=stone;
    float dry=noise(uv*.29);
    vec2 st=mat2(36.,11.,-17.,24.)*uv;
    float tuft=(hash(floor(st))-.5)*(1.-smoothstep(.035,.37,footprint));
    c*=vec3(.765,.893,1.004)*(1.+dust*.236+grain*.28+turf*.363+tuft*.2);
    c*=mix(vec3(.891,1.,1.03),vec3(1.13,.938,.733),dry);
    // Gentle mowing swaths break up exposed foregrounds at street scale.
    c*=1.+.039*sin(uv.x*1.49+uv.y*.51+.74*dry);
    spec=.008;
  }else if(k==6){
    // Pitched roof courses follow height across the entire roof. The cap
    // on a flat commercial roof gets only its mineral surface.
    c*=1.+.21*dust+.23*grain+.15*stone;
    if(abs(n.y)<.982){
      vec2 q=wall/vec2(.39,.082);
      vec2 px=verticalPixel/vec2(.39,.082);
      q.x+=.5*mod(floor(q.y),2.);
      float resolved=1.-smoothstep(.25,.98,max(px.x,px.y));
      float tab=hash(floor(q))-.5;
      c*=1.+resolved*(.196*tab-.24*joint(q.y,.069,px.y)-.155*joint(q.x,.021,px.x));
    }
    roughness=.89;
  }else if(k==7){
    float t=uv.y*6.;
    float px=pixel.y*6.;
    float shadow=joint(t-.051,.059,px);
    float lip=joint(t+.033,.021,px);
    c*=1.+.082*grain+.105*dust+(.158*lip-.32*shadow)*(1.-smoothstep(.29,1.,px));
    roughness=.635+.087*dust;
  }else if(k==9){
    #ifdef USE_INSTANCING
    vec2 fibre=vec2(65.,3.);
    #else
    vec2 fibre=vec2(3.,77.);
    #endif
    c*=.85+.25*noise(uv*fibre+.45*dust)+.12*grain+.17*dust;
    roughness=.63;
  }else if(k==10){
    roughness=.34+.12*dust;
    spec=.137;
    float sweep=joint(uv.x*2.8,.062,pixel.x*2.8)*(1.-smoothstep(.021,.23,pixel.x));
    c*=1.+.06*grain+.055*stone-.072*sweep+.05*dust;
  }else if(k==8||k==4){
    roughness=k==8?.138:.26;
    spec=.052;
  }

  // Diffuse irradiance, specular microfacet lobe and sky reflection share
  // the same light and view. Paint is sRGB, lighting accumulates in linear RGB.
  float up=n.y*.5+.5;
  vec3 ambient=mix(vec3(.224,.153,.098),vec3(.271,.392,.57),up);
  ambient+=vec3(.073,.064,.054)*(1.-abs(n.y));
  vec3 direct=vec3(1.552,1.142,.734)*(sunlit*visible);
  if(inside>.5){
    ambient=vec3(.84,.747,.64)+.089*n.y;
    direct=.16*vec3(1.,.91,.81)*max(0.,dot(n,normalize(vec3(-.34,.83,.52))));
    ambient+=.09*max(0.,1.-distanceToEye*.13);
  }
  vec3 radiance=linearRGB(c)*(ambient+direct);
  vec2 panePixel=fwidth(coords);
  if(k!=12&&nl>0.&&inside<.5){
    vec3 h=normalize(sun-v);
    float nh=max(0.,dot(n,h));
    float a=roughness*roughness;
    float a2=a*a;
    float d=nh*nh*(a2-1.)+1.;
    float g=.5/max(.0001,mix(2.*nv*nl,nv+nl,a));
    float fresnel=spec+(1.-spec)*pow(clamp(1.+dot(v,h),0.,1.),5.);
    if(k==1||k==2||k==3)fresnel*=.55;
    radiance+=direct*(g*fresnel*a2/max(.000001,d*d));
  }
  if(k==8||k==4){
    // Exterior-only glazing. Approximate occlusion near the horizon, keep
    // the reflection coherent across panes, and use the real view vector.
    float wave=k==4?(.12*(noise(uv*vec2(1.2,6.)+time*.39)-.5)+.056*stone+.014*sin(uv.y*11.+time)):.012*dust;
    vec3 r=normalize(refl+vec3(0.,wave,0.));
    float mu=max(dot(sun,r),0.);
    vec3 sky=farBank(daylight(r,mu),r,mu);
    vec2 st=r.xz/max(.09,r.y)*vec2(1.37,1.97)+vec2(.003*time,0.);
    float vapor=smoothstep(.46,.76,noise(st))*smoothstep(.025,.21,r.y);
    sky=mix(sky,vec3(.905,.911,.918),.61*vapor);
    float horizon=noise(r.xz*15.);
    float skyline=.022+.119*horizon+.038*noise(r.xz*45.)+.026*noise(r.xz*124.);
    float openness=smoothstep(-.014,.025,r.y-skyline);
    if(k==4)openness=smoothstep(-.057,.063,r.y-skyline*.53);
    vec3 pavement=mix(vec3(.39,.333,.301),vec3(.096,.198,.206),smoothstep(-.13,.02,r.y))+.068*dust+.157*(horizon-.5);
    vec3 reflected=mix(pavement,sky,openness);
    float f0=k==8?.235:.064;
    float fresnel=f0+(1.-f0)*pow(1.-nv,5.);
    if(k==4){
      vec3 lake=vec3(.022,.122,.138)+.021*dust;
      float sparkle=smoothstep(.953,.998,dot(r,sun));
      radiance=mix(lake,linearRGB(reflected)*.77,.27+.57*fresnel)+vec3(1.,.86,.61)*sparkle;
    }else{
      // Exterior glass only. Thin seals and opaque, varied solar screens
      // are tied to the actual pane corners, with no interior geometry.
      float viewAngle=atan(r.x,-r.z);
      vec2 scene=vec2(viewAngle+dot(pos.xz,vec2(.023,-.026)),r.y+pos.y*.022);
      float row=noise(vec2(scene.x*9.,.5));
      float branches=noise(58.*scene)+.54*noise(127.*scene);
      float tree=smoothstep(.03,.085,.176*row+.06*branches-scene.y+.021*pos.y);
      vec3 canopy=mix(vec3(.076,.164,.181),vec3(.44,.493,.404),branches*.60);
      reflected=mix(reflected,canopy,tree*.76*smoothstep(-.143,-.008,r.y));
      reflected+=vec3(.116,.113,.122)*smoothstep(-.06,.077,r.y)*(1.-tree);
      radiance=mix(radiance*.52,linearRGB(reflected)*1.27,fresnel+.046);
      if(coords.x>-.5) {
        vec2 edge=min(coords,1.-coords);
        float seal=min(edge.x,edge.y);
        float px=max(panePixel.x,panePixel.y);
        float stripe=.5+.5*cos(67.*wall.y);
        float apron=smoothstep(.62,.87,tint.r*1.2+tint.g*.68);
        float slats=(.5+.5*(1.-smoothstep(.014,.069,verticalPixel.y))*(stripe-.5));
        float screen=apron*smoothstep(.54,.57,coords.y);
        radiance=mix(radiance,vec3(.239,.219,.174)*slats,.43*screen);
        radiance+=vec3(.017,.025,.031)*smoothstep(.12,.93,coords.y);
        radiance*=.52+.48*smoothstep(.0,.067,seal);
        radiance+=vec3(.117,.119,.103)*(1.-smoothstep(.006,.012+px*.25,seal))*(1.-smoothstep(.014,.073,px));
      }
    }
  }
  c=finish(radiance);
  c=(c-.349)*1.094+.349;
  // Cool skylight in shadow, soft golden scattering toward the setting sun.
  c+=vec3(.011,.019,.034)*(1.-smoothstep(.065,.48,c.g));
  if(k==11)c=tint*1.24;
  if(n.y>.5 && k>=1 && k<=3)c*=grounding(pos);
  if(inside<.5)c*=contactAO(pos);
  float haze=smoothstep(14.,346.,distanceToEye);
  float glow=pow(max(0.,dot(v,sun)),8.);
  c+=vec3(.122,.066,.027)*glow*smoothstep(.0,38.,distanceToEye)*(1.-inside);
  c=mix(c,air(max(0.,dot(sun,v))),haze);
  gl_FragColor=vec4(c,1.);
}`

export const simpleShader = `
    varying vec3 pos,tint;
    varying float kind;
    varying vec2 coords;
    uniform sampler2D leaf,depths,surfaceTile;
    uniform mat4 shadowVP;
    uniform vec3 sun;
    uniform float inside;
    ${contact}
    void main(){
      vec3 c=tint;
      vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
  if(abs(kind-4.)<.5)n=vec3(0.,1.,0.);
      #ifdef CUTOUTS
      if(kind>11.5){
        vec4 tex=texture2D(leaf,coords);
        float facing=abs(dot(n,normalize(pos-cameraPosition)));
        if(tex.a<.38+.65*(1.-smoothstep(.26,.51,facing)))discard;
        c*=tex.rgb*vec3(.99,1.07,1.07);
      }
      #endif
      if(abs(kind-11.)<.5)c=tint*1.2;
      else if(inside>.5)c*=vec3(1.,.93,.86);
      else {
        // One comparison in motion. Reuse sunlight across frames until the
        // player moves out of the inner part of the last cached shadow map.
        vec3 q=(shadowVP*vec4(pos,1.)).xyz*.5+.5;
        float fade=smoothstep(.32,.482,max(abs(q.x-.5),abs(q.y-.5)));
        float light=1.;
        if(fade<1.) light=mix(.22,1.,max(fade,step(q.z-.0008,texture2D(depths,q.xy).x)));
        float nl=kind>11.5?.27+.53*abs(dot(n,sun)):max(0.,dot(n,sun));
        c*=sqrt(vec3(.299,.322,.361)+n.y*vec3(.013,.095,.193)+nl*light*vec3(1.365,1.037,.727));
        if(kind>.5&&kind<3.5){
          vec4 mat=texture2D(surfaceTile,pos.xz*.225);
          c*=1.+.285*(mat.r-.5)+.22*(mat.g-.5)-.215*mat.b;
          if(abs(kind-3.)<.5)c*=vec3(.764,.89,.953);
        }
        if(abs(kind-4.)<.5)c=mix(c,vec3(.17,.365,.438),.72);
        if(abs(kind-8.)<.5){
          vec3 r=reflect(normalize(pos-cameraPosition),n);
          c=mix(c,vec3(.407,.533,.628),.46*smoothstep(-.055,.144,r.y));
        }
      }
      if(n.y>.5 && kind>.5 && kind<3.5)c*=grounding(pos);
      gl_FragColor=vec4(mix(c,vec3(.78,.845,.872),smoothstep(34.,185.,distance(pos,cameraPosition))),1.);
    }`

export const glassShader = `
varying vec3 pos,tint;
varying float kind;
void main(){
  vec3 v=normalize(pos-cameraPosition);
  if(abs(kind-8.)<.5){
    float gleam=.012+.026*pow(abs(dot(v,normalize(vec3(.4,.8,.23)))),8.);
    gl_FragColor=vec4(tint,gleam);
  }else{
    float strength=mix(.086,.49,smoothstep(.004,.09,abs(v.y)));
    gl_FragColor=vec4(mix(vec3(.29,.407,.531),tint,.29),abs(kind-11.)<.5?.83:strength);
  }
}`
