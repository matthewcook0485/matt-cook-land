// Motion and foliage omit normal maps and multiple specular lobes. Keep
// identical world-space grain, sunlight positions, placement and palette.
export const motion = `
precision highp float;
varying vec3 p,c;
varying float kind;
varying vec2 uv;
uniform sampler2D leaves,depthField,grain,barkMap;
uniform vec2 offset;
uniform vec3 eye,sun;
uniform vec4 player;
uniform float haze,dusk,footing;
void main(){
  vec3 f=p-eye;
  float d=length(f);
  f/=max(.001,d);
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  int k=int(kind+.5);
  vec3 base=c;
  float nl=max(dot(n,sun),0.);
  vec2 st=(p.xz*vec2(1.,-1.)+p.y*vec2(.76,.32)/.59-offset)/480.;
  vec2 rg=floor(texture2D(depthField,st).rg*255.+.5);
  float tree=step(128.,rg.g);
  float z=(rg.r+(rg.g-tree*128.)*256.-10000.)*.01;
  float inside=step(max(abs(st.x-.5),abs(st.y-.5)),.5);
  float light=1.-inside*step(p.y+.245,z)*(.914-.135*tree);
  #ifdef CUTOUT
  vec4 frond=texture2D(leaves,uv);
  if(k==12) {
    if(frond.a<.46) discard;
    base*=frond.rgb*vec3(1.25,1.43,1.21);
    nl=.2+.76*abs(dot(n,sun));
    light=.19+light*.81;
    float mu=max(0.,dot(f,sun));
    base+=base*vec3(.71,.51,.11)*light*mu*mu*mu*mu;
  }
  else if(k==9) {
    vec2 bark=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
    base*=.255+texture2D(barkMap,bark*.53).rgb*vec3(2.46,3.17,4.08);
  }
  #else
  vec2 station=abs(n.y)>.72?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
  vec4 weather=texture2D(grain,station*.095);
  vec2 t=weather.rg-.5;
  base*=.985+t.r*.32+t.g*.16-.172*weather.b;
  if(k==3)base*=vec3(.74,.77,.65)*(1.+.33*t.r);
  if(k==1)base*=.94+.18*t.g;
  if(k==5)base*=vec3(.934,.905,.89);
  #endif
  vec3 fill=mix(vec3(.137,.104,.094),vec3(.31,.412,.563),.5+.5*n.y);
  vec3 direct=mix(vec3(1.96,1.54,1.04),vec3(.79,.303,.159),dusk);
  vec3 rgb=base*sqrt(fill*(1.-dusk*.64)+direct*nl*light);
  #ifndef CUTOUT
  if(k==8||k==10) {
    float graze=1.-clamp(dot(n,-f),0.,1.);
    vec3 glass=mix(vec3(.11,.154,.142),vec3(.52,.68,.77),smoothstep(.04,.28,reflect(f,n).y));
    rgb=mix(rgb,glass,(k==8?.44:.04)+.44*graze*graze);
  }
  if(k==11)rgb+=vec3(.38,.214,.09);
  if(k==4)rgb=mix(vec3(.27,.413,.514),vec3(.152,.154,.214),dusk)+t.g*.28+t.r*.133;
  if(player.z>0. && abs(p.y-footing)<.24){
    vec2 diff=p.xz-player.xy;
    float reach=player.z>1.5?1.72:.51;
    rgb*=.42+.58*smoothstep(.1,reach,length(diff));
  }
  #endif
  float fog=clamp(d/haze,0.,1.);
  rgb=rgb*(1.155-.165*rgb)-.048;
  vec3 air=mix(vec3(.79,.837,.88),vec3(.556,.467,.54),dusk);
  // Keep mid-distance silhouettes legible against the projected tree
  // line. The old all-sky end colour bleached overlapping land and crowns.
  float veil=min(fog*(.22+.78*fog),k==4?.12:.31);
  vec3 display=mix(rgb,air,veil);
  #ifdef CUTOUT
  // Resolve distant crossed crowns into the same shaded woodland palette
  // as the projected skyline, even on the sun-facing side of a leaf fan.
  vec3 distant=mix(vec3(.172,.228,.155),vec3(.31,.358,.211),frond.g);
  distant*=mix(vec3(1.),vec3(.48,.43,.57),dusk);
  display=mix(display,distant,smoothstep(89.,180.,d)*.89);
  #endif
  gl_FragColor=vec4(display,1.);
}`
