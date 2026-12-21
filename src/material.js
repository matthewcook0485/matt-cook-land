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
  kind=min(12.,floor(255.*paint.w+.5));
  float uv=floor(255.*paint.w+.5)-12.;
  coords=vec2((uv==1.||uv==2.)?1.:0.,uv>=2.?1.:0.);
  if(kind==12.)pos.x+=.075*sin(1.6*time+pos.y*.8+.4*pos.z);
  gl_Position=vp*vec4(pos,1.);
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
vec3 air(float facing){
  return mix(vec3(.782,.849,.9),vec3(.988,.889,.743),facing*facing);
}
vec3 daylight(vec3 v,float facing){
  float t=max(v.y,0.);
  float glow=facing*facing;
  glow*=glow;
  vec3 clear=mix(air(facing),vec3(.137,.414,.714),1.-exp(-3.55*t));
  return clear+vec3(.33,.247,.159)*glow*glow;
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
  float mass=noise(st);
  st=octave*st;
  float lobe=noise(st);
  st=octave*st;
  float detail=noise(st)*.65+noise(octave*st)*.35;
  float density=.52*mass+.28*lobe+.2*detail;
  float cover=smoothstep(.47,.68,density)*smoothstep(.018,.26,v.y);
  float shade=smoothstep(.44,.82,density-.17*(detail-.5));
  vec3 cloud=mix(vec3(1.,.977,.898),vec3(.71,.777,.857),shade);
  c=mix(c,cloud+.11*pow(mu,12.),cover);
  c+=vec3(1.,.826,.586)*(.55*pow(mu,128.)+smoothstep(.99966,.99996,mu))*(1.-.85*cover);
  vec3 hot=max(c-.88,vec3(0.));
  c=min(c,vec3(.88))+hot/(1.+6.*hot);
  gl_FragColor=vec4(c,1.);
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
uniform sampler2D leaf,depths;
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
      if(tex.a<.38+.65*(1.-smoothstep(.025,.17,nv)))discard;
      c*=tex.rgb*vec3(1.08,1.13,1.17);
    }
  #endif
  float sunlit=max(0.,nl);
  float visible=shade(pos,nl<0.?-n:n);
  float grain=(hash(floor(uv*121.))-.5)*(1.-smoothstep(.008,.085,footprint));
  float dust=noise(uv*.72)-.5;
  float roughness=.78;
  float spec=.035;
  if(k==12){
    // Two-sided transmission and a little warm rim through the outer leaves.
    sunlit=.29+.46*abs(nl)+.35*pow(max(0.,dot(v,sun)),5.);
    visible=.36+.64*visible;
    c*=1.+.11*dust;
  }else if(k==5){
    vec2 q=uv/vec2(.226,.078);
    vec2 px=pixel/vec2(.226,.078);
    q.x+=.5*mod(floor(q.y),2.);
    float resolved=1.-smoothstep(.32,1.1,max(px.x,px.y));
    float fired=hash(floor(q))-.5;
    float mortar=max(joint(q.x,.022,px.x),joint(q.y,.062,px.y));
    float lip=joint(q.y-.082,.028,px.y)-joint(q.y+.082,.028,px.y);
    c*=1.+fired*vec3(.225,.264,.277)*resolved+.125*dust+.103*grain;
    c=mix(c,vec3(.697,.649,.565)+.09*dust,mortar*.67*resolved);
    c*=1.+.145*lip*resolved;
    roughness=.85-.08*fired;
  }else if(k==1||k==2){
    float aggregate=noise(uv*7.9)-.5;
    float stain=noise(uv*.221)-.5;
    if(k==1){
      c*=.94+.285*grain+.165*dust+.135*aggregate+.17*stain;
      roughness=.822+.16*stain;
    }else{
      float gap=max(joint(uv.x*.5,.003,pixel.x*.5),joint(uv.y*.5,.003,pixel.y*.5));
      float slab=hash(floor(uv*.5))-.5;
      c*=1.+.092*grain+.091*dust+.065*aggregate+.096*stain+.052*slab-.26*gap;
      roughness=.77+.155*dust;
    }
  }else if(k==3){
    float turf=noise(uv*7.2)-.5;
    float dry=noise(uv*.29);
    vec2 st=mat2(36.,11.,-17.,24.)*uv;
    float tuft=(hash(floor(st))-.5)*(1.-smoothstep(.035,.37,footprint));
    c*=vec3(.851,.918,1.09)*(1.+dust*.23+grain*.21+turf*.231+tuft*.286);
    c*=mix(vec3(.891,1.,1.03),vec3(1.13,.938,.733),dry);
    spec=.011;
  }else if(k==6){
    // Pitched roof courses follow height across the entire roof. The cap
    // on a flat commercial roof gets only its mineral surface.
    c*=1.+.11*dust+.15*grain;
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
    c*=1.+.041*grain+.067*dust+(.114*lip-.245*shadow)*(1.-smoothstep(.29,1.,px));
    roughness=.635+.087*dust;
  }else if(k==9){
    c*=.88+.19*noise(uv*vec2(4.,83.))+.071*grain+.123*dust;
    roughness=.63;
  }else if(k==10){
    roughness=.34+.12*dust;
    spec=.137;
    c*=1.+.045*grain;
  }else if(k==8||k==4){
    roughness=k==8?.138:.26;
    spec=.052;
  }

  // Diffuse irradiance, specular microfacet lobe and sky reflection share
  // the same light and view. Paint is sRGB, lighting accumulates in linear RGB.
  float up=n.y*.5+.5;
  vec3 ambient=mix(vec3(.279,.21,.158),vec3(.39,.496,.64),up);
  ambient+=vec3(.062,.055,.042)*(1.-abs(n.y));
  vec3 direct=vec3(1.083,.854,.641)*(sunlit*visible);
  if(inside>.5){
    ambient=vec3(.84,.747,.64)+.089*n.y;
    direct=.16*vec3(1.,.91,.81)*max(0.,dot(n,normalize(vec3(-.34,.83,.52))));
    ambient+=.09*max(0.,1.-distanceToEye*.13);
  }
  vec3 radiance=linearRGB(c)*(ambient+direct);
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
    float wave=k==4?.095*(noise(uv*vec2(1.3,6.)+time*.32)-.5):.006*dust;
    vec3 r=normalize(refl+vec3(0.,wave,0.));
    float mu=max(dot(sun,r),0.);
    vec3 sky=daylight(r,mu);
    vec2 st=r.xz/max(.09,r.y)*vec2(1.37,1.97)+vec2(.003*time,0.);
    float vapor=smoothstep(.46,.76,noise(st))*smoothstep(.025,.21,r.y);
    sky=mix(sky,vec3(.905,.911,.918),.61*vapor);
    float horizon=noise(r.xz*15.);
    float openness=smoothstep(-.061,.09,r.y-.071*horizon);
    vec3 pavement=vec3(.26,.285,.302)+.07*dust+.105*(horizon-.5);
    vec3 reflected=mix(pavement,sky,openness);
    float f0=k==8?.105:.057;
    float fresnel=f0+(1.-f0)*pow(1.-nv,5.);
    radiance=mix(radiance*.77,linearRGB(reflected)*1.84,fresnel);
  }
  c=finish(radiance);
  if(k==11)c=tint*1.24;
  if(n.y>.5 && k>=1 && k<=3)c*=grounding(pos);
  if(inside<.5)c*=contactAO(pos);
  float haze=smoothstep(19.,355.,distanceToEye);
  c=mix(c,air(max(0.,dot(sun,v))),haze);
  gl_FragColor=vec4(c,1.);
}`

export const simpleShader = `
    varying vec3 pos,tint;
    varying float kind;
    varying vec2 coords;
    uniform sampler2D leaf;
    uniform vec3 sun;
    uniform float inside;
    ${contact}
    void main(){
      vec3 c=tint;
      vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
      #ifdef CUTOUTS
      if(kind>11.5){
        vec4 tex=texture2D(leaf,coords);
        if(tex.a<.38)discard;
        c*=tex.rgb*vec3(1.13,1.19,1.25);
      }
      #endif
      if(abs(kind-11.)<.5)c=tint*1.2;
      else if(inside>.5)c*=vec3(1.,.93,.86);
      else {
        c*=vec3(.55,.574,.623)+n.y*vec3(.085,.145,.19)+max(0.,dot(n,sun))*vec3(.649,.558,.436);
        if(abs(kind-3.)<.5)c*=vec3(.864,.918,1.);
        if(abs(kind-8.)<.5){
          vec3 r=reflect(normalize(pos-cameraPosition),n);
          c=mix(c,vec3(.407,.533,.628),.46*smoothstep(-.055,.144,r.y));
        }
      }
      if(n.y>.5 && kind>.5 && kind<3.5)c*=grounding(pos);
      gl_FragColor=vec4(mix(c,vec3(.8,.854,.87),smoothstep(27.,155.,distance(pos,cameraPosition))),1.);
    }`

export const glassShader = `
varying vec3 pos,tint;
varying float kind;
void main(){
  vec3 v=normalize(pos-cameraPosition);
  if(abs(kind-8.)<.5){
    float gleam=.017+.031*pow(abs(dot(v,normalize(vec3(.4,.8,.23)))),8.);
    gl_FragColor=vec4(tint,gleam);
  }else gl_FragColor=vec4(mix(vec3(.54,.68,.775),tint,.38),abs(kind-11.)<.5?.86:.33);
}`
