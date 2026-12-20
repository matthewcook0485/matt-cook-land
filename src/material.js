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
export const skyShader = `
varying vec3 ray;
uniform vec3 sun;
uniform float time;
${noise}
void main(){
  vec3 v=normalize(ray);
  float mu=max(dot(sun,v),0.);
  float f=clamp(v.y,0.,1.);
  vec3 horizon=vec3(.864,.892,.864);
  vec3 c=mix(horizon,vec3(.22,.557,.805),pow(smoothstep(-.08,.85,f),.48));
  vec2 uv=v.xz/max(.095,v.y)*1.33+vec2(.0018*time,0.);
  float cloud=noise(uv)*.6+.26*noise(uv*2.58)+.105*noise(uv*6.9)+.05*noise(uv*15.);
  c=mix(c,vec3(1.,.988,.95),smoothstep(.515,.79,cloud)*smoothstep(.025,.24,f)*.93);
  c+=vec3(.97,.73,.4)*(.3*pow(mu,9.)+.55*pow(mu,102.)+.65*smoothstep(.9991,.9996,mu));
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
float shade(vec3 p,vec3 n){
  vec4 a=shadowVP*vec4(p+n*.028,1.);
  vec3 q=a.xyz*.5+.5;
  float dist=max(abs(q.x-.5),abs(q.y-.5));
  if(dist>.499||q.z>1.||q.z<0.||inside>.5)return 1.;
  if(quality<0.)return step(q.z-.00056,texture2D(depths,q.xy).x);
  float sum=0.;
  float bias=quality*(.5+.94*(1.-abs(dot(n,sun))));
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
    sum+=step(q.z-bias,texture2D(depths,q.xy+vec2(float(x),float(y))*quality).x);
  return mix(sum/9.,1.,smoothstep(.37,.497,dist));
}
float seam(float a,float w){
  float s=fract(a);
  float aa=min(.45,max(fwidth(a)*.55,.002));
  return 1.-smoothstep(w-aa,w+aa,min(s,1.-s));
}
void main(){
  vec3 cam=pos-cameraPosition;
  float distanceToEye=length(cam);
  vec3 v=cam/distanceToEye;
  vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
  vec3 refl=reflect(v,n);
  vec3 c=tint;
  int k=int(kind+.5);
  vec2 uv=abs(n.y)>.6?pos.xz:vec2(abs(n.x)>abs(n.z)?pos.z:pos.x,pos.y);
  vec4 tex=vec4(1.);
  #ifdef CUTOUTS
    if(k==12){tex=texture2D(leaf,coords);if(tex.a<.38)discard;}
  #endif
  float sunlit=max(0.,dot(n,sun)),ao=shade(pos,n);
  float grain=hash(floor(uv*155.))-.5;
  float dust=noise(uv*.72)-.5;
  if(k==12){

    c*=tex.rgb*1.16;
    sunlit=.24+.59*abs(dot(n,sun));
    ao=.42+.58*ao;
  }
  if(quality<0.&&k!=12&&k!=4){c*=.98+.045*grain;}else if(k==5){
    vec2 q=uv/vec2(.232,.081);
    q.x+=.5*mod(floor(q.y),2.);
    float stone=hash(floor(q));
    float mortar=max(seam(q.x,.022),seam(q.y,.06));
    c*=.91+.17*stone+.085*grain;
    c=mix(c,vec3(.77,.699,.602),mortar*.57*(1.-smoothstep(12.,46.,distanceToEye)));
  }else if(k==1||k==2){
    c*=1.+grain*(k==1?.18:.08)+.13*dust;
    if(k==2)c*=1.-.075*max(seam(uv.x/2.,.003),seam(uv.y/2.,.003));
    else c*=.96+.08*noise(uv*7.);
  }else if(k==3){
    c*=1.+dust*.23+grain*.15+(noise(uv*9.)-.5)*.16;
    c=mix(c,c*vec3(1.15,1.01,.67),noise(uv*.23)*.41);
  }else if(k==6||k==7){
    c*=1.-.17*seam(uv.y*6.,.049)+grain*.04+.064*dust;
  }else if(k==9)c*=.88+.19*noise(uv*vec2(4.,83.))+.055*grain;
  else if(k==4){
    float ripple=noise(uv*vec2(1.3,6.)+time*.32);
    c=mix(c,vec3(.69,.824,.926),.28+.14*ripple+.24*pow(1.-abs(v.y),4.));
    c+=vec3(.8,.83,.79)*pow(max(0.,dot(sun,refl)+ripple*.05),32.);
  }
  float up=n.y*.5+.5;
  vec3 ambient=mix(vec3(.48,.4,.36),vec3(.705,.783,.86),up);
  vec3 direct=vec3(.57,.481,.34)*sunlit*ao;
  if(inside>.5){
    ambient=vec3(.936,.878,.82)+.089*n.y;
    direct=.16*vec3(1.,.91,.81)*max(0.,dot(n,normalize(vec3(-.34,.83,.52))));
    ambient+=.09*max(0.,1.-distanceToEye*.13);
  }
  c*=ambient+direct;
  if(k==8){
    vec3 sky=mix(vec3(.137,.2,.224),vec3(.54,.724,.85),smoothstep(-.17,.23,refl.y+.062*dust));
    c=mix(c,sky,.32+.41*pow(1.-abs(dot(v,n)),3.));
  }
  if(k==8||k==10)c+=ao*.46*pow(max(0.,dot(refl,sun)),39.);
  if(k==11)c=tint*1.24;
  if(n.y>.5 && k>=1 && k<=3)c*=grounding(pos);
  c=(c-.38)*1.06+.38;
  float haze=smoothstep(25.,quality<0.?165.:355.,distanceToEye);
  c=mix(c,vec3(.807,.853,.875),haze);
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
        c*=tex.rgb*1.24;
      }
      #endif
      if(abs(kind-11.)<.5)c=tint*1.2;
      else if(inside>.5)c*=vec3(1.,.93,.86);
      else c*=vec3(.59,.61,.66)+n.y*.14+max(0.,dot(n,sun))*vec3(.53,.45,.33);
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
