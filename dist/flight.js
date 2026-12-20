import {elevation} from './elevation.js'
import {surveyParts,surveyEaves,surveyed} from './frontages.js'
// A second renderer entirely separate from the street scene. This view uses
// source aerial radiometry and the terrain elevation sampler in local metres.
// Each photo tile is both a texture page and a spatial index for the mesh.
import {roofTriangles} from './triangles.js'
import {exteriors} from './exteriors.js'
import {districtHeights} from './districts.js'
const {cos,sin,max,min,floor,hypot,exp}=Math
const clamp=(v,l,r)=>max(l,min(r,v))
const VS=`#version 300 es
layout(location=0) in vec4 pos;
uniform vec3 focus;
uniform vec4 view;
uniform vec3 lens;
uniform vec3 tile;
out vec2 uv;
out vec4 lighting;
out vec4 facade;
out float range;
out vec3 site;
void main(){
 vec3 d=pos.xyz-focus;
 vec2 p=vec2(dot(d.xz,view.xy),dot(d.xz,vec2(-view.y,view.x)));
 float h=d.y*view.z+p.y*view.w;
 float z=lens.x+p.y*view.z-d.y*view.w;
 gl_Position=vec4(p.x*lens.y,h*lens.z,z*1.0001-3.,z);
 uv=(vec2(pos.x,-pos.z)-tile.xy)*tile.z;
 range=max(0.,z-lens.x*.81);
 site=pos.xyz;
 float code=-pos.w;
 lighting=vec4(1.,0.,0.,0.);
 facade=vec4(0.);
 if(code>=512.){
   // 15-bit lit wall color, 9-bit height in decimeters. Decode before
   // interpolation. The colors come from street studies where available.
   int n=int(code);
   int rgb=(n>>9)-1;
   float y=float(n&511)*.1;
   facade=vec4(vec3((rgb>>10)&31,(rgb>>5)&31,rgb&31)/31.,y);
   lighting=vec4(1.,0.,1.,float(y>0.));
 }else if(code>0.){
   float kind=floor(code*.5);
   lighting=vec4(code-2.*kind,float(kind==2.),0.,0.);
 }else if(pos.w<.99){
   lighting=vec4(1.,0.,1.,0.);
   facade=vec4(vec3(.66,.60,.53)*pos.w,1.);
 }
}`
const FS=`#version 300 es
precision highp float;
in vec2 uv;
in vec4 lighting;
in vec4 facade;
in float range;
in vec3 site;
uniform sampler2D ortho;
uniform vec3 lens;
out vec4 result;
float grain(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float leafNoise(vec2 p){
 vec2 i=floor(p),a=fract(p);
 a=a*a*(3.-2.*a);
 return mix(mix(grain(i),grain(i+vec2(1.,0.)),a.x),mix(grain(i+vec2(0.,1.)),grain(i+1.),a.x),a.y)-.5;
}
void main(){
 vec3 c=texture(ortho,uv,-.4).rgb;
 if(lighting.z>.5){
   // Frontages are separate vertical surfaces. Never drag a road, tree,
   // parking stall or bright roof membrane down the side of a building.
   float y=facade.w;
   float t=lighting.w;
   vec3 trim=facade.rgb;
   c=trim*mix(.65,1.,smoothstep(0.,1.6,y));
   c*=1.-.15*smoothstep(.94,1.,t);
   if(t>0.){
     float s=site.x+site.z;
     float aa=clamp(.5*(fwidth(s)+fwidth(y)),.04,.77);
     float masonry=smoothstep(.04,.24,trim.r-trim.b);
     float pitch=mix(3.48,2.84,masonry);
     float phase=grain(vec2(floor(s/pitch),floor(y/3.5)));
     float shop=masonry*(1.-smoothstep(2.6,3.2,y));
     float opening=.42+.27*phase+.32*shop;
     float bays=1.-smoothstep(opening-aa,opening+aa,abs(mod(s,pitch)-pitch*.5));
     float row=1.-smoothstep(.74-aa,.74+aa,abs(mod(y,3.5)-1.67));
     float top=smoothstep(.4,1.,(1.-t)*y/max(t,.06));
     float side=1.-smoothstep(13.,18.,y/max(t,.06));
     c=mix(c,vec3(.10,.18,.23),mix(.20,.57,masonry)*bays*row*top*side*(.42+.58*phase));
     c+=.084*trim*smoothstep(3.1-aa,3.1+aa,mod(y,3.5));
   }
 }else{
   // Mild contrast restoration in encoded photo space with a continuous
   // highlight shoulder. A white roof still retains its seams and plant.
   // One lower mip restores local contrast at close viewing distances.
   // No detail beyond the ortho ground-sample distance is implied.
   #ifndef LOW
   if(lens.x<600.){
    vec3 low=textureLod(ortho,uv,1.5).rgb;
    c+=clamp(c-low,vec3(-.12),vec3(.12))*(.59*(1.-smoothstep(280.,630.,lens.x+range)));
   }
   #endif
   float Y=dot(c,vec3(.22,.70,.08));
   float leaf=lighting.y;
   c=mix(vec3(Y),c,1.23);
   c=c*(.55+.59*c)+.017;
   c=c/(1.+.286*c*c);
   c*=lighting.x;
   // Vegetation is a different survey class. Return a mix of canopy
   // albedo and photographed color rather than repainting every return.
   if(leaf>.001){
    vec2 q=site.xz+site.y*vec2(.515,-.835);
    float noise=.40*leafNoise(q*1.32);
    #ifndef LOW
    if(range<170.)noise+=.27*leafNoise(q*3.6)*(1.-smoothstep(75.,170.,range));
    #endif
    vec3 foliage=vec3(.29,.392,.18)*(.38+Y)*lighting.x;
    float weight=smoothstep(0.,.8,leaf);
    c=mix(c,foliage,.61*weight);
    c*=1.+weight*noise;
    c*=1.-.59*leaf*(1.-leaf);
   }
 }
 result=vec4(mix(c,vec3(.72,.799,.852),smoothstep(95.,3800.,range)*.73),1.);
}`
export function flightRenderer(canvas,ground,rings,blocks,software=false){
 const gl=canvas.getContext('webgl2',{alpha:false,depth:true,powerPreference:'high-performance',antialias:false,preserveDrawingBuffer:false})
 if(!gl)throw Error('This device needs WebGL 2 to fly')
 const program=gl.createProgram()
 for(const [type,text] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,software?text.replace("#version 300 es","#version 300 es\n#define LOW 1"):text);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 const uni=n=>gl.getUniformLocation(program,n)
 const focus=uni('focus'),view=uni('view'),lens=uni('lens'),tile=uni('tile')
 const LEFT=-4825,TOP=6075,EXT=10800,S=900
 const chunks=Array.from({length:144},(_,id)=>({id,x:LEFT+id%12*S,z:TOP-floor(id/12)*S,ids:[]}))
 const used=new Set()
 const nominal={1979:11,1843:10.5,4109:13.8,1002:4,...districtHeights}
 const area=new Map()
 for(const entries of Object.values(blocks))for(const [id] of entries){
  if(used.has(id))continue;used.add(id)
  const row=rings[id],n=(row.length-2)/2
  let x=0,z=0
  for(let i=2;i<row.length;i+=2){x+=row[i]*.01/n;z+=row[i+1]*.01/n}
  const page=chunks[clamp(floor((TOP-z)/S),0,11)*12+clamp(floor((x-LEFT)/S),0,11)]
  page.ids.push(id);area.set(id,[x,z])
 }
 let dirt=true,uploads=[],lru=new Map(),inflight=0,epoch=0,quality=software?.68:1,prevMotion=false
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic')
 function texture(img){
  const t=gl.createTexture(),T=gl.TEXTURE_2D
  gl.bindTexture(T,t)
  gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texImage2D(T,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)
  gl.generateMipmap(T)
  if(aniso&&!software)gl.texParameterf(T,aniso.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  return t
 }
 function load(p){
  p.wait=true;inflight++
  let img=new Image()
  img.decoding='async'
  img.onload=()=>{uploads.push({p,img});dirt=true;inflight--}
  img.onerror=()=>{inflight--;p.wait=false;p.failed=true}
  img.src='air/'+p.id+(p.id==='region'?'.jpg':'.webp')
 }
 const region={id:'region'}
 load(region)
 const vao=(v,idx)=>{
  const obj=gl.createVertexArray()
  gl.bindVertexArray(obj)
  const buffer=(kind,data)=>{let b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b}
  const a=buffer(gl.ARRAY_BUFFER,v instanceof Float32Array?v:new Float32Array(v)),b=buffer(gl.ELEMENT_ARRAY_BUFFER,ArrayBuffer.isView(idx)?idx:new Uint32Array(idx))
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
  return {obj,a,b,short:idx instanceof Uint16Array}
 }
 function mesh(p,near){
  const v=[],idx=[],N=near?(software?45:90):15,step=S/N
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   let x=p.x+i*step,z=p.z-j*step
   v.push(x,ground(x,z),z,1)
   if(j&&i){let k=j*(N+1)+i;idx.push(k-N-2,k-1,k-N-1,k-N-1,k-1,k)}
  }
  // Stitch coarse/fine edges with shallow skirts.
  for(let edge=0;edge<4;edge++)for(let i=0;i<=N;i++){
   let k=[i,N*(N+1)+i,i*(N+1),i*(N+1)+N][edge],t=v.length/4,b=edge<2?1:N+1
   v.push(v[k*4],v[k*4+1]-9,v[k*4+2],1)
   if(i)idx.push(k-b,k,t,k-b,t,t-1)
  }
  const flat=idx.length
  if(near)for(const id of p.ids){
   const r=rings[id],home=exteriors[id],poly=[]
   let y=-Infinity
   for(let i=2;i<r.length;i+=2){
    let x=r[i]*.01,z=r[i+1]*.01
    poly.push([x,z]);y=max(y,ground(x,z))
   }
   const est=nominal[id]||(home?.levels?home.levels*3.12+.85:r[0]*.01)
   const parts=surveyed(id)?surveyParts(id,poly):[poly]
   for(const [k,outline] of parts.entries()){
   if(id===2837&&k>0)continue
   const part=id===5123?home.row[k]:id===5205&&k===2?home.east:home
   const h=y+(part?.eaves??(id===5205&&k===1?2.51:surveyEaves(id,est)))
   const add=(x,y,z,s)=>{idx.push(v.length/4);v.push(x,y,z,s)}
   for(const tri of roofTriangles(outline))for(const [x,z] of tri)add(x,h,z,1)
   for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,w]=outline[(i+1)%outline.length],a=ground(x,z)-1,b=ground(u,w)-1
    const s=.65+.23*((x-u)*.45+(z-w)*.89)/(hypot(x-u,z-w)||1)
    add(x,a,z,s*.7);add(x,h,z,s);add(u,h,w,s)
    add(u,h,w,s);add(u,b,w,s*.7);add(x,a,z,s*.7)
   }
  }
  }
  return {...vao(v,idx),flat,total:idx.length}
 }
 function release(p){
  if(p.g){gl.deleteVertexArray(p.g.obj);gl.deleteBuffer(p.g.a);gl.deleteBuffer(p.g.b);p.g=null}
  if(p.tex){gl.deleteTexture(p.tex);p.tex=null}
  lru.delete(p)
 }
  // Rasterize street-study and fallback colors once per survey page. Quantization
 // aligns the edge cells of the laser grid with the photographed outlines.
 function paint(p){
  let page
  const colors={1979:0xb6684d,3537:0xaa6149,1613:0xb46c50,3179:0xb35f43,6557:0xad6a53,2678:0xa56750,4109:0xa9725f}
  const commercial=[0x9a624c,0xbba694,0xb36e58,0xd0bf9f,0x9f6e50,0xcdb9a4]
  const residential=[0xd6d7ce,0xe1e3da,0xbac1be,0xd6c3a8,0xc6beb2,0x9fafad]
  for(const id of p.ids){
   const color=exteriors[id]?.wall
   const [X,Z]=area.get(id)
   const fallback=Math.abs(X)<190&&Math.abs(Z)<260||nominal[id]?commercial:residential
   const rgb=colors[id]||(/^#[0-9a-f]{6}$/i.test(color)?parseInt(color.slice(1),16):fallback[((id*16807+1123)%8191)%6])
   page??=new Uint16Array(601*601)
   let top=600,bottom=0
   const r=rings[id]
   for(let i=3;i<r.length;i+=2){
    const y=(p.z-r[i]*.01)/1.5
    top=min(top,y);bottom=max(bottom,y)
   }
   for(let j=max(0,Math.round(top)-1);j<=min(600,Math.round(bottom)+1);j++){
    const z=100*(p.z-j*1.5),cuts=[]
    for(let i=2,a=r.length-2;i<r.length;a=i,i+=2){
     if((r[i+1]>z)!==(r[a+1]>z))cuts.push(((r[i]+(r[a]-r[i])*(z-r[i+1])/(r[a+1]-r[i+1]))*.01-p.x)/1.5)
    }
    cuts.sort((a,b)=>a-b)
    for(let k=0;k+1<cuts.length;k+=2){
     for(let i=max(0,Math.round(cuts[k]));i<=min(600,Math.round(cuts[k+1]));i++){
      let tint=rgb
      if(id===1979&&p.x+i*1.5> -49){
       const d=z*.01+3.11
       tint=d<8.5?0xab5840:d<15.5?0xab644b:d<24.7?0x39373a:d<40.65?0xc7ac93:d<48.85?0xc6977a:d<59.8?0xe0decd:0xb35a3f
      }
      page[j*601+i]=(tint>>19<<10)|((tint>>11&31)<<5)|(tint>>3&31)
     }
    }
   }
  }
  // Give near-edge LiDAR points a 1.5 m tolerance to register against
  // the painted outline. Never replace an already matched observation.
  if(page)for(let k=602;k<page.length-602;k++)if(page[k]&&!(page[k]&0x8000)){
   const color=page[k]|0x8000
   if(!page[k-1])page[k-1]=color
   if(!page[k+1])page[k+1]=color
   if(!page[k-601])page[k-601]=color
   if(!page[k+601])page[k+601]=color
  }
  return page
 }
 const survey=elevation(gl,ground,vao,software,()=>{dirt=true},paint)
 function render(cam,force){
  if(!force&&!dirt&&!uploads.length&&!prevMotion)return
  prevMotion=force
  dirt=false
  if(uploads.length){
   const {p,img}=uploads.shift()
   p.tex=texture(img);p.wait=false
   if(p!==region){lru.delete(p);lru.set(p,epoch)}
  }
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const res=min(devicePixelRatio,2,Math.sqrt(1860000/(w*h)))*(force?quality:1)
  const W=Math.round(w*res),H=Math.round(h*res)
  if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
  const {x,z,yaw,tilt,d,relief}=cam,A=cos(yaw),B=-sin(yaw),C=cos(tilt),D=sin(tilt)
  const f=1.91,ratio=w/h
  gl.clearColor(.68,.78,.86,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(focus,x,ground(x,z),z)
  gl.uniform4f(view,A,B,C,D)
  gl.uniform3f(lens,d,f/ratio,f)
  epoch++
  const visible=[]
  for(let p of chunks){
   const X=p.x+450-x,Z=p.z-450-z,U=X*A+Z*B,V=Z*A-X*B,depth=d+C*V
   const support=(a,b)=>450*(Math.abs(a)+Math.abs(b))
   const hor=ratio/f,ver=1/f
   if(depth+support(-B*C,A*C)+120<0||
    U>depth*hor+support(A+B*C*hor,B-A*C*hor)+112||
    -U>depth*hor+support(-A+B*C*hor,-B-A*C*hor)+112||
    V*(D-ver*C)>d*ver+support(-B*(D-ver*C),A*(D-ver*C))+107||
    -V*(D+ver*C)>d*ver+support(B*(D+ver*C),-A*(D+ver*C))+107)continue
   p.range=hypot(X,Z);visible.push(p)
  }
  visible.sort((a,b)=>a.range-b.range)
  survey.start(cam,force)
  let built=0
  for(const p of visible){
   const near=p.range<d*.25+1280&&d<1850
   if(near||p.g||p.tex){lru.delete(p);lru.set(p,epoch)}
   if(near&&!p.tex&&!p.wait&&!p.failed&&inflight<3&&uploads.length<3)load(p)
   if(!region.tex&&!p.tex){dirt=true;continue}
   if(near&&!p.g){
    if(built<1){p.g=mesh(p,true);built++}
    else dirt=true
   }
   const g=near&&p.g?p.g:(p.base??=mesh(p,false))
   const fine=p.tex&&near
   gl.uniform3f(tile,fine?p.x:LEFT,fine?-p.z:-TOP,fine?1/S:1/EXT)
   gl.bindTexture(gl.TEXTURE_2D,fine?p.tex:region.tex)
   gl.bindVertexArray(g.obj)
   gl.drawElements(gl.TRIANGLES,relief?g.total:g.flat,gl.UNSIGNED_INT,0)
   if(cam.scan&&near)survey.show(p,cam,force)
  }
  survey.end()
  for(const [p,t] of lru){if(lru.size<=12||epoch-t<3)break;release(p)}
 }
 return {render,area,status:survey.status,reduce:()=>{if(quality>(software?.35:.62)){quality*=.835;dirt=true}},refresh:()=>{dirt=true},trim:()=>{survey.trim();for(const p of lru.keys())release(p);dirt=true}}
}
