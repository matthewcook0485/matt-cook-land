// Crown planes are crossed through a modeled, branching trunk. Everything for
// a nearby cell travels in two calls. Distant trees share a 320 m stand.
import {seasonalLeaves} from './season.js'
import {crownShape} from './canopy-fit.js'
import park from './park-layout.js'
const B=BABYLON,{sin,cos,abs,PI}=Math
const atlases=new WeakMap()
// Select a plain summer shader without carrying the optional per-leaf
// autumn tones through every foliage draw. Seasonal changes rebind once.
function seasonalWind(scene,material,label,time,grove=false){
 const src=B.Effect.ShadersStore,summer=label+'Green'
 src[summer+'VertexShader']=src[label+'VertexShader']
 src[summer+'PixelShader']=src.defaultPixelShader
 let fall=!!scene.metadata?.autumn
 material.customShaderNameResolve=(_,u,_buffers,_samplers,_defines,attrs)=>{
   if(grove){
     u.push('canopyEye')
     if(!attrs.includes('normal'))attrs.push('normal')
   }
   u.push(time)
   if(fall)u.push('october')
   return fall?label:summer
 }
 material.onBindObservable.add(()=>{
   const e=material.getEffect()
   if(grove&&scene.activeCamera)e?.setVector3('canopyEye',scene.activeCamera.globalPosition)
   if(fall)e?.setFloat('october',1)
   e?.setFloat(time,performance.now()*.001%4096)
 })
 const task=scene.onBeforeRenderObservable.add(()=>{
   const next=!!scene.metadata?.autumn
   if(next!==fall){fall=next;material.markDirty(true)}
 })
 material.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(task))
}
export function leafMat(scene,under){
 let m=atlases.get(scene)
 if(!m) atlases.set(scene,m={})
 const key=under?'beds':'leaves'
 if(m[key])return m[key]
 const s=m[key]=new B.StandardMaterial(key,scene)
 const tex=new B.Texture((scene.metadata?.fast?'lite-':'')+key+'.webp',scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE)
 tex.hasAlpha=true;tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE
 s.diffuseTexture=tex;s.useAlphaFromDiffuseTexture=true;s.transparencyMode=B.Material.MATERIAL_ALPHATEST
 // Vary the motion of leaf tips with the prevailing wind. The bases
 // stay fixed so small branches don't slide along the ground.
 const store=B.Effect.ShadersStore
 if(!store.CantonLeavesVertexShader){
   store.CantonLeavesVertexShader=store.defaultVertexShader.replace('#define CUSTOM_VERTEX_BEGIN','uniform float breeze;')
     .replace('#define CUSTOM_VERTEX_UPDATE_POSITION',`#ifdef UV1
       float yTip=pow(clamp(fract(uv.y*2.),0.,1.),2.);
       float gust=sin(breeze*1.37+position.x*.29+position.z*.228)*.45+.55;
       positionUpdated.x+=yTip*(.091*gust+.028*sin(breeze*2.34+position.z));
       positionUpdated.z+=yTip*.043*sin(position.x*.65+breeze*.96);
       #endif`)
   store.CantonLeavesPixelShader=seasonalLeaves(store.defaultPixelShader)
 }
 if(!under)seasonalWind(scene,s,'CantonLeaves','breeze')
 s.alphaCutOff=.44;s.backFaceCulling=false;s.disableLighting=true
 s.emissiveColor=B.Color3.White();s.specularColor=B.Color3.Black()
 return s
}
export class Batch {
 positions=[];indices=[];uvs=[];colors=[];normals=[]
 pt(x,y,z,u,v,c,r=1,g=1,b=1){
   this.positions.push(x,y,z);this.normals.push(0,1,0);this.uvs.push(u,v);this.colors.push(c*r,c*g,c*b,1)
 }
 face(){const i=this.positions.length/3-4;this.indices.push(i,i+1,i+2,i,i+2,i+3)}
 // Slice off the printed trunk so the actual stem is continuous from every bearing.
 card(x,y,z,w,h,a,type,k,cut=0,lean=0){
   const X=w*.5*cos(a),Z=w*.5*sin(a),u=.012+(type%2)*.5,v=.012+(type<2?.5:0),base=v+cut*.476
   const b=y+cut*h,t=y+h
   this.pt(x-X,b,z-Z,u,base,k*.67)
   this.pt(x+X,b,z+Z,u+.476,base,k*.84)
   this.pt(x+X+lean,t,z+Z,u+.476,v+.476,k*1.13)
   this.pt(x-X+lean,t,z-Z,u,v+.476,k*1.03)
   this.face()
 }
 limb(x,y,z,r,X,Y,Z,R,n=6){
   // Share each ring vertex between adjacent trunk facets. The projected
   // radius, branch count, branch tips and triangle count remain identical.
   const off=(x+z)*15,first=this.positions.length/3
   for(let j=0;j<n;j++){
     const a=2*PI*j/n+off,dx=cos(a),dz=sin(a),l=.97-.37*cos(a-.57)
     this.pt(x+r*dx,y,z+r*dz,0,0,l*.85,.315,.27,.218)
     this.pt(X+R*dx,Y,Z+R*dz,0,0,l*.98,.315,.27,.218)
     const p=first+j*2,q=first+((j+1)%n)*2
     this.indices.push(p,q,q+1,p,q+1,p+1)
   }
 }
 build(scene,mat,name,limit){
   if(!this.positions.length)return
   const m=new B.Mesh(name,scene),vd=new B.VertexData()
   vd.positions=new Float32Array(this.positions)
   vd.normals=new Float32Array(this.normals)
   vd.uvs=new Float32Array(this.uvs)
   vd.colors=new Float32Array(this.colors)
   vd.indices=this.positions.length>196608?new Uint32Array(this.indices):new Uint16Array(this.indices)
   vd.applyToMesh(m)
   if(this.leafMask)m.hasVertexAlpha=true
   m.material=mat;m.isPickable=false;m.layerMask=1;m.freezeWorldMatrix()
   if(limit)m.addLODLevel(limit,null)
   return m
 }
}
// Fifteen close-up specimens on Jones Park's planting rows. High uses two
// draws, performance groups nearby pairs. Each canopy uses smaller bent
// sprays attached to fork tips. There is no image of a standing tree at center.
const groveMaterials=new WeakMap()
function parkMaterials(scene,low){
 if(groveMaterials.has(scene))return groveMaterials.get(scene)
 const bark=new B.StandardMaterial('Jones Park | bark ridges',scene)
 bark.backFaceCulling=false;bark.specularColor=new B.Color3(.029,.027,.024)
 bark.maxSimultaneousLights=2
 const leaves=new B.StandardMaterial('Jones Park | branching canopy',scene)
 leaves.backFaceCulling=false;leaves.specularColor=B.Color3.Black()
 leaves.disableLighting=true;leaves.emissiveColor=B.Color3.White()
 leaves.useAlphaFromDiffuseTexture=true;leaves.transparencyMode=B.Material.MATERIAL_ALPHATEST
 leaves.alphaCutOff=.396
 const src=B.Effect.ShadersStore
 if(!src.JonesLeavesVertexShader){
   src.JonesLeavesVertexShader=src.defaultVertexShader
    .replace('#define CUSTOM_VERTEX_BEGIN',`uniform float canopyTime;
     uniform vec3 canopyEye;
     #ifndef NORMAL
     attribute vec3 normal;
     #endif`)
    .replace('#define CUSTOM_VERTEX_UPDATE_POSITION',`#ifdef UV1
     float tip=.42+.58*min(1.,2.*length(fract(uv*2.)-.5));
     float wave=sin(position.x*.33+position.z*.48+canopyTime*1.51);
     float gust=sin(position.y*.61+canopyTime*2.2);
     positionUpdated.x+=tip*(.069*wave+.029*gust);
     positionUpdated.z+=tip*(.041*gust-.024*wave);
     positionUpdated.y+=tip*.041*wave*gust;
     #endif`)
    // A plane seen end-on becomes a distracting line. Soften the silhouette
    // through the cutout mask first, then its core. Opposing tufts stay full.
    .replace('#define CUSTOM_VERTEX_MAIN_END',`#ifdef VERTEXCOLOR
      float facing=abs(dot(normal,normalize(canopyEye-position)));
      vColor.a=.32+.68*smoothstep(.061,.475,facing);
      #endif`)
   src.JonesLeavesPixelShader=seasonalLeaves(src.defaultPixelShader)
 }
 seasonalWind(scene,leaves,'JonesLeaves','canopyTime',true)
 const pair={bark,leaves}
 groveMaterials.set(scene,pair)
 leaves.diffuseTexture=leafMat(scene,false).diffuseTexture
 if(typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'){
   bark.diffuseColor=new B.Color3(.42,.357,.292)
   return pair
 }
 // Axial fissures and raised scaly edges. Repeat the marks across both seams
 // so bark texture follows each changing branch diameter and bend.
 const resolution=low?256:512
 const tex=new B.DynamicTexture('Jones Park | bark',resolution,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
 const c=tex.getContext()
 let seed=387364
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 c.save();c.scale(resolution/512,resolution/512)
 c.fillStyle='#786655';c.fillRect(0,0,512,512)
 c.lineCap='round'
 function vein(x,y,n,w,dx,tone){
   const segments=[]
   for(let k=0;k<n;k++){
     segments.push([x,y]);x+=dx+(rand()-.5)*w*.628;y+=4+rand()*4
   }
   for(const ox of [-512,0,512])for(const oy of [-512,0]){
     if(segments[0][0]+ox< -63||segments[0][0]+ox>575||y+oy<0)continue
     for(const [u,W,C] of [[0,w,tone],[-.4*w,.204*w,'#cfc2a36b'],[.32*w,.227*w,'#301e1484']]){
       c.lineWidth=W;c.strokeStyle=C;c.beginPath()
       for(const [p,q] of segments)c.lineTo(p+u+ox,q+oy)
       c.stroke()
     }
   }
 }
 const tones=['#987e63','#726351','#59493e','#685243','#5e5148','#897966','#a28c70']
 for(let k=0;k<567;k++)vein(rand()*512,rand()*512,4+rand()*15,3.5+rand()*13,(rand()-.5)*1.5,tones[k%7])
 for(let k=0;k<566;k++)vein(rand()*512,rand()*512,2+rand()*6,.71+rand()*3,rand()-.5,k%3?'#43372e':'#a79379')
 c.restore()
 const data=c.getImageData(0,0,resolution,resolution),px=data.data
 for(let i=0;i<px.length;i+=4){
   const v=rand()*42-21
   px[i]+=v;px[i+1]+=v;px[i+2]+=v
 }
 c.putImageData(data,0,0)
 tex.wrapU=tex.wrapV=B.Texture.WRAP_ADDRESSMODE
 tex.update(true);tex.anisotropicFilteringLevel=low?2:4;bark.diffuseTexture=tex
 if(typeof Image==='undefined')return pair
 // Work from the already cached tree atlas. Four source regions above the
 // primary forks become irregular clusters with transparent branch breaks.
 // Only use the outer shoulders, clear of the heavy printed central trunk.
 const img=new Image()
 img.onload=()=>{
   if(scene.isDisposed)return
   const N=low||scene.getEngine().getCaps().maxTextureSize<1024?256:512,W=N*2,t=new B.DynamicTexture('Jones Park | leaf sprays',W,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
   const ctx=t.getContext(),w=img.width/2,h=img.height/2
   for(let k=0;k<4;k++){
     const nx=k%2,ny=k>>1,l=nx*N,v=ny*N
     const [sx,sy,r,q]=[[.006,.108,.366,.361],[.648,.133,.339,.357],[.032,.127,.372,.413],[.565,.081,.403,.438]][k]
     ctx.drawImage(img,w*sx,h*(ny+sy),w*r,h*q,l,v,N,N)
   }
   const data=ctx.getImageData(0,0,W,W),p=data.data
   const radii=Array.from({length:4},(_,k)=>Array.from({length:512},(_,j)=>{
     const a=2*PI*j/512
     return .792+.064*sin(5*a+k)+.043*cos(11*a-2*k)+.039*sin(a*19)+.021*cos(a*47+k)
   }))
   for(let j=0;j<W;j++)for(let i=0;i<W;i++){
     const X=(i%N)/N*2-1,Y=(j%N)/N*2-1,d=X*X+Y*Y,k=(i>=N?1:0)+(j>=N?2:0)
     const index=(i+j*W)*4
     if(d>.978||p[index+3]<8){p[index+3]=0;continue}
     const a=(Math.floor(Math.atan2(Y,X)*81.487)+512)&511
     const D=radii[k][a]
     // Let individual leaf tips break the rim and open small sky holes
     // in the naturally shaded recesses, inside the fan's straight edges.
     const leaf=p[index+1]/(k===0?109:k===1?62:k===2?129:85)
     const fade=Math.max(0,Math.min(1,(D*D-d)*3.8+.32+(leaf-.88)*.81+(rand()-.5)*.58,
       (leaf-.274)*4.5))
     const bright=(k===0?.789:k===1?1.183:k===2?.724:1.034)+.052*X-.089*Y+.061*d
     const highlight=j>1&&i>1&&p[index-4-W*4+3]<91?1.164:1
     const warmth=bright*highlight
     p[index]*=warmth*1.022;p[index+1]*=warmth;p[index+2]*=bright*.977
     p[index+3]*=fade*Math.min(1,.876+.134*leaf-.448*d)
   }
   ctx.putImageData(data,0,0)
   t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE
   t.hasAlpha=true;t.update(true);t.anisotropicFilteringLevel=low?1:3
   leaves.diffuseTexture=t
 }
 img.src='leaves.webp'
 return pair
}
const unit=(x,y,z)=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d]}
const cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X]
// Sweep a common, irregular section around the local tangent. Transport the
// previous ring's tangent frame so knots stay connected around the bends.
function sweep(wood,points,n,phase,brightness){
 if(wood.mid){
   // Reuse these precise branch nodes. Resampling does not consume any of the
   // seeded growth stream, so the near model is bit-for-bit identical.
   if(points.length>=10){
     sweep(wood.mid,points.filter((_,i)=>[0,1,2,4,6,8,10,11].includes(i)),6,phase,brightness)
     sweep(wood.far,points.filter((_,i)=>[0,2,5,7,10].includes(i)),4,phase,brightness)
   }else if(points.length===5&&points.at(-1)[1]>points[0][1]){
     const scaffold=[points[0],points[2],points[4]]
     sweep(wood.mid,scaffold,4,phase,brightness)
     sweep(wood.far,scaffold,3,phase,brightness)
   }else if(points.length===5){
     // Keep the root flare and extend it into the soil at middle distance.
     sweep(wood.mid,[points[0],points[2],points[4]],3,phase,brightness)
   }else if(points.length===3&&points[0][3]>.044){
     sweep(wood.mid,[points[0],points[2]],3,phase,brightness)
   }
 }
 const start=wood.positions.length/3
 let U=null,dist=0
 const Q=2*PI/n,repeats=points[0][3]>.14?2:1
 for(let j=0;j<points.length;j++){
   const [x,y,z,r]=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(j+1,points.length-1)]
   const V=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const W=unit(...cross(V,U||(abs(V[1])>.90?[1,0,0]:[0,1,0])))
   U=unit(...cross(W,V))
   dist+=Math.hypot(x-a[0],y-a[1],z-a[2])
   for(let k=0;k<=n;k++){
     const q=Q*k,c=cos(q),s=sin(q),dx=c*U[0]+s*W[0],dy=c*U[1]+s*W[1],dz=c*U[2]+s*W[2]
     const ridge=.061*cos(q*5+phase)+.039*sin(q*7+phase+.35*j)+.049*cos(3*q-phase)
     const R=r*(1+ridge),ao=j===0?.603:j===1?.822:.943
     const mottling=.961+.084*sin(x*8.41+y*4.11-z*3.07+q)+.047*cos(2*q+y*6.7)
     const light=(1+ridge*.828)*mottling*ao*brightness*(.96+dy*.12)
     wood.pt(x+R*dx,y+R*dy,z+R*dz,phase+k/n*repeats,dist*.53+phase*.298,light,1,1,.97)
     const offset=wood.normals.length-3
     wood.normals[offset]=dx;wood.normals[offset+1]=dy;wood.normals[offset+2]=dz
     if(j&&k<n){
       const i=start+j*(n+1)+k,Q=i-n-1
       wood.indices.push(Q,i,i+1,Q,i+1,Q+1)
     }
   }
 }
}
// Bent, uneven leaf sprays oriented in 3D. The texture center sits forward
// from its rim. Shallow curvature avoids the long, pointed silhouettes of
// deep cones seen from below. Each crossing has its own tilt and height.
function spray(b,x,y,z,w,h,angle,tilt,variant,k,f,low,secondary=false){
 const u=(variant%2)*.5+.25,v=(variant<2?.5:0)+.25
 const n=low?7:8,depth=Math.min(w,h)*(.059+.014*sin(f)),C=cos(angle),S=sin(angle)
 const T=sin(tilt),D=cos(tilt),start=b.positions.length/3
 const L=1+.138*(-.48*S+.33*C)
 const stamp=(out,from)=>{
   // The same plane normal for all its vertices prevents individual facets
   // folding in and out as a player walks under the canopy.
   out.leafMask=true
   for(let i=from*3;i<out.normals.length;i+=3){
     out.normals[i]=S*D;out.normals[i+1]=T;out.normals[i+2]=-C*D
   }
 }
 if(b.mid){
   // Reproject the same atlas tile at its true orientation. Medium density
   // keeps both directions. Retain a subset of high-tilt sprays in the longer
   // view so the silhouette still reads from above and at road level.
   const patch=(out,size)=>{
     for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       const A=w*.5*dx*size,H=h*.5*dy*size,V=-H*T-.138*depth
       const light=k*L*(.934+.133*dy)
       out.pt(x+A*C+V*S,y+H*D-.138*T*depth,z+A*S-V*C,u+.246*dx,v+.246*dy,light,.983+.067*dy,1,.98-.071*dy)
     }
     out.face()
     stamp(out,out.positions.length/3-4)
   }
   patch(b.mid,.968)
   if(!secondary||cos(f*2.71)>.593)patch(b.far,secondary?.927:1.074)
 }
 b.pt(x+S*depth*.397,y+T*depth*.397,z-C*depth*.397,u,v,k*.887,.963,1,.98)
 for(let i=0;i<n;i++){
   const a=i*2*PI/n,u0=cos(a),v0=sin(a),jitter=1+.024*cos(f+i*1.73)
   const H=v0*h*.5*jitter,A=u0*w*.5*jitter,dist=depth*(-.547+.099*cos(a*2+f))
   const Y=H*D+dist*T,V=-H*T+dist*D
   const t=k*(.991+.157*v0+.085*cos(f+a*3))*L
   b.pt(x+A*C+V*S,y+Y,z+A*S-V*C,u+.246*u0,v+.246*v0,t,.983+.067*v0,1,.98-.071*v0)
   b.indices.push(start,start+i+1,start+1+(i+1)%n)
 }
 stamp(b,start)
}
// Round the bends of scaffold branches, retaining the original fork ends.
function bends(path){
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const out=[path[0]]
 for(let i=1;i<path.length-1;i++){
   const p=path[i],a=mix(p,path[i-1],.202),b=mix(p,path[i+1],.202)
   out.push(a,mix(p,mix(a,b,.5),.249),b)
 }
 out.push(path.at(-1))
 return out
}
function parkTree(wood,crowns,ground,tree,low){
 const {x,z,h,id}=tree,y=ground(x,z),elm=id===2
 let seed=(Math.floor(x*19343+z*32751+h*1034)>>>0)||1
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const phi=2*PI*rand(),width=h*(elm?.382:.349)*(.925+.147*rand()),r=h*(.01697+.00391*rand())
 // Fork heights and growth vary between the two rows. Bias major limbs
 // away from the occupied center and let the outer canopy face the street.
 const forkHeight=.756+rand()*.541,spreadAxis=rand()*2*PI
 const asymmetry=.076+rand()*.19
 const leanA=(rand()-.5)*h*.111,leanB=(rand()-.5)*h*.111
 const node=(d,R,skew=0)=>{
   const h1=d*(1+(forkHeight-1)*Math.max(0,1-d/.698))
   return [x+leanA*d+sin(phi+d*6)*skew,y+h*h1,z+leanB*d+cos(phi+d*5)*skew,R]
 }
 const trunk=[
   [x,y-.177,z,r*1.624],node(.014,r*1.393,.026),node(.039,r*1.081,.042),
   node(.092,r,.066),node(.153,r*.95,.088),node(.207,r*.916,.125),node(.273,r*.777,.192),
   node(.347,r*.652,.297),node(.435,r*.475,.306),node(.542,r*.354,.397),
   node(.646,r*.196,.65),node(.836,r*.05,.617)
 ]
 const brightness=.913+rand()*.276
 sweep(wood,trunk,low?12:19,phi,brightness)
 // Low exposed roots flare at the soil, then pass under turf individually.
 const roots=low?5:7
 for(let i=0;i<roots;i++){
   const a=phi+2*PI*i/roots+rand()*.205,L=r*(2.437+1.55*rand())
   const root=(t,dy,R)=>{
     const X=x+cos(a+t*.23)*L*t,Z=z+sin(a+t*.23)*L*t
     return [X,ground(X,Z)+dy,Z,r*R]
   }
   sweep(wood,[root(.068,.699,.568),root(.258,.287,.535),root(.514,.109,.425),root(.787,.018,.226),root(1,-.066,.091)],low?4:6,a,brightness)
 }
 const point=(base,angle,length,height,radius)=>[base[0]+cos(angle)*length,base[1]+height,base[2]+sin(angle)*length,radius]
 function tuft(center,W,H,a,size=1){
   const [X,Y,Z]=center
   const variant=(elm?2:0)+(rand()>.47?1:0)
   // Avoid clipping the street-facing sign, clock and gazebo roof.
   const radius=Math.hypot(X-1.7,Z-4.2)
   if(radius<6.17&&Y<ground(1.7,4.2)+8.254)return
   const lift=Math.max(0,Math.min(1,(Y-y)/h))
   const facing=(-.51*(X-x)-.35*(Z-z))/width
   const color=(.759+.437*lift+.116*facing)*(.933+rand()*.122)
   const phase=rand()*PI*2
   const n=low?2:size<.9?2:3
   // Shorten the lower sprays that face pedestrians. High branches keep
   // the broader silhouettes which can be seen across the square.
   size*=Math.min(1,.512+.827*lift)
   for(let i=0;i<n;i++){
     const angle=a+PI*i/n+.274*rand()
     const tilt=i===0?-.38+rand()*.421:i===1?.829+rand()*.537:-.631+rand()*.517
     spray(crowns,X+(i-1)*.149,Y+.303*sin(a+2*i),Z+.187*cos(phase+i),W*size*(1+.118*rand()),H*size,angle,tilt,(variant&2)|((variant+i)%2),color,phase+i,low,i>0)
   }
 }
 const forks=low?6:8
 for(let i=0;i<forks;i++){
   const root=trunk[5+Math.floor(i*5/forks)],a=phi+i*2.399+.43*rand()
   const spread=width*(.595+.334*rand())*(i===forks-1?.659:1)*(1+asymmetry*cos(a-spreadAxis))
   const rise=h*(.239+.164*rand())*(i===0?.813:1)
   const R=root[3]*(.509+rand()*.148)
   const A=point(root,a-.254,spread*.162,rise*(.14+.141*rand()),R*.953)
   const B=point(root,a+.124,spread*.427,rise*(.362+.227*rand()),R*.723)
   const C=point(root,a-.079,spread*.713,rise*.821,R*.493)
   const D=point(root,a+.035,spread,rise,R*.133)
   const scaffold=[[...root.slice(0,3),R*1.248],A,B,C,D]
   sweep(wood,low?scaffold:bends(scaffold),low?5:6,a,brightness)
   tuft(D,h*.289,h*.268,a+PI/2)
   if(i===1&&!low&&sin(phi)>.073){
     // One declining limb beneath the main crown, with a lighter side twig.
     const L=point(B,a+.74,spread*.264,.093,R*.277)
     const M=point(L,a+.497,spread*.212,.291,R*.091)
     sweep(wood,bends([[...B.slice(0,3),R*.452],L,M]),4,a,brightness)
     tuft(M,h*.215,h*.184,a,.896)
   }
   // Two diverging secondary forks and their terminal twigs generate the
   // negative space under the canopy and prevent a single central cone.
   for(let k=0;k<2;k++){
     const begin=k?C:B,angle=a+(k?1:-1)*(.86+.43*rand()),span=width*(.34+.137*rand())
     const dh=h*(.097+.088*rand()),R=begin[3]*.705
     const E=point(begin,angle,span*.552,dh*.327,R*.653)
     const F=point(begin,angle-.211,span,dh,R*.163)
     sweep(wood,[[...begin.slice(0,3),R],E,F],low?4:6,angle,brightness)
     tuft(F,h*(.246+rand()*.058),h*(.203+.066*rand()),angle+PI/2)
     if(!low){
       const tip=point(E,angle+1.53,span*.623,dh*.782,R*.064)
       sweep(wood,[[...E.slice(0,3),R*.435],point(E,angle+1.47,span*.372,dh*.516,R*.247),tip],4,a,brightness)
       tuft(tip,h*.194,h*.161,a,.874)
     }
   }
 }
 // Crown top and shoulder shoots are less widely spread than the lateral limbs.
 for(let i=0;i<(low?5:7);i++){
   const apex=trunk[9+(i%2)],a=i*2.399+phi,L=width*(.38+.261*rand())
   const h0=h*(.823+.079*rand())+y-apex[1]
   const U=point(apex,a,L*.609,h0*.524,r*.127)
   const V=point(apex,a+.18,L,h0,r*.034)
   sweep(wood,[[...apex.slice(0,3),r*.231],U,V],low?4:5,phi+i,brightness)
   tuft(V,h*.338,h*.292,a+PI/2)
 }
 tuft(trunk.at(-1),h*.372,h*.341,phi)
 tuft(trunk[10],h*.469,h*.42,phi+1.21)
 tuft(trunk[9],h*.381,h*.323,phi-.683)
}
// Use local rows on performance settings. A town-wide mesh would measure
// distance from the center of the square even when standing beside a trunk.
function canopyRows(scene,ground,trees,materials,fast){
 const groups=new Map(),meshes=[]
 for(const tree of trees){
   const lane=tree.x<1.7?0:1
   const row=tree.z< -20?0:tree.z<0?1:(tree.z<18||lane===0)?2:3
   const key=fast?tree:lane*4+row
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(tree)
 }
 for(const row of groups.values()){
   const foliage=new Batch(),bark=new Batch()
   for(const data of [foliage,bark]){data.mid=new Batch();data.far=new Batch()}
   for(const tree of row)parkTree(bark,foliage,ground,tree,true)
   for(const [data,mat,label,limit] of [[foliage,materials.leaves,'leaf clusters',234],[bark,materials.bark,'roots and branches',182]]){
     const title='Jones Park | '+label
     const near=data.build(scene,mat,title,limit)
     const mid=data.mid.build(scene,mat,title+' · middle')
     const far=data.far.build(scene,mat,title+' · far')
     near.metadata={caster:true}
     if(data===bark)near.receiveShadows=mid.receiveShadows=far.receiveShadows=true
     // A single tree has its center ~7 m above the path. Choose its
     // detail independently, including when the next tree in the row is near.
     const radius=near.getBoundingInfo().boundingSphere.radius
     near.addLODLevel(fast?(data===bark?10.7:13.2):radius+16,mid)
     near.addLODLevel(fast?32:radius+53,far)
     meshes.push(near,mid,far)
   }
 }
 return {dispose(){for(const mesh of meshes)mesh.dispose()}}
}
function makeParkCanopy(scene,ground,trees,low){
 const crowns=new Batch(),wood=new Batch()
 const materials=parkMaterials(scene,low)
 if(low&&(scene.metadata?.fast||scene.metadata?.software))return canopyRows(scene,ground,trees,materials,!!scene.metadata.fast)
 for(const t of trees)parkTree(wood,crowns,ground,t,low)
 const c=crowns.build(scene,materials.leaves,'Jones Park | leaf clusters',low?234:350)
 const b=wood.build(scene,materials.bark,'Jones Park | roots and branches',low?182:325)
 if(c)c.metadata={caster:true}
 if(b){b.metadata={caster:true};b.receiveShadows=true}
 return {dispose(){c?.dispose();b?.dispose()}}
}

// Reuse the atlas, foliage batch and LOD budgets. In plan view the crossed
// panels follow a displaced ellipse. Its axes are determined from the
// east/west and north/south reach of foliage near each recorded point.
function fittedTree(crowns,wood,x,y,z,h,r,fit,close,low){
 const {rx,rz,dx,dz}=crownShape(fit)
 const lum=(fit>>>20&15)-7, warmth=(fit>>>24&7)-3
 // Use the green crowns in summer, with modest local warmth and contrast.
 // The season shader can still recolor them for October.
 const type=lum>2||lum>=-2&&warmth>0?2:0
 const k=(type===0?1.031:.927)*(1+lum*.018)
 const red=.963+warmth*.041,blue=1.065-warmth*.046
 const phase=3*x+7*z+1.52,offset=.22*sin(phase)+(rz>rx?PI/2:0)
 const count=close?3:2
 if(close){
   // Keep the root at the exact collision point. Guide upper branches into
   // the same offset as the foliage, retaining the old number of facets.
   const rise=Math.min(.48,h*.088)
   wood.limb(x,y-.14,z,r*1.56,x,y+rise,z,r,8)
   wood.limb(x,y+rise,z,r,x+dx*.54,y+h*.473,z+dz*.54,r*.49,8)
   for(let j=0;j<4;j++){
     const t=phase+j*2.39,f=.177+j*.039,g=.397+j*.051
     const q=(f*h-rise)/(.473*h-rise)*.54
     wood.limb(x+q*dx,y+h*f,z+q*dz,r*.53,
       x+dx*.74+cos(t)*rx*.593,y+h*g,z+dz*.74+sin(t)*rz*.593,r*.13,4)
   }
 }
 // Split the near trunk below the branches from the printed tree. A low
 // angle across a tall crown now reveals the modeled bark beneath.
 const u=.012,v=type===0?.512:.012,cut=close?(type===0?.174:.232):0
 for(let j=0;j<count;j++){
   const a=offset+PI*j/count,C=cos(a),S=sin(a)
   const X=C*rx,Z=S*rz,top=h*(1-j*.029),b=y+h*cut-.035
   const l=k*(.968+.051*sin(phase+j))
   crowns.pt(x-X,b,z-Z,u,v+.476*cut,l*.72,red,1,blue)
   crowns.pt(x+X,b,z+Z,u+.476,v+.476*cut,l*.81,red,1,blue)
   crowns.pt(x+X+dx*1.29,y+top,z+Z+dz*1.29,u+.476,v+.476,l*1.15,red,1,blue)
   crowns.pt(x-X+dx*1.29,y+top,z-Z+dz*1.29,u,v+.476,l*1.065,red,1,blue)
   crowns.face()
 }
 if(close&&!low){
   // Place three inclined sprays around the shoulders instead of printing
   // another three tree trunks into the canopy. The foliage is now visible
   // from directly below as well as on the horizontal street approach.
   for(let j=0;j<3;j++){
     const a=phase+j*2*PI/3,C=cos(a),S=sin(a)
     const U=x+dx+C*rx*.429,V=z+dz+S*rz*.429
     const X=-S*rx*.628,Z=C*rz*.628,A=C*rx*.432,D=S*rz*.432
     const Y=y+h*(.562+.043*sin(phase+j)),H=h*(.103+.055*cos(phase+j))
     const l=k*(.828+.054*cos(a))
     crowns.pt(U-X+A,Y-H,V-Z+D,u+.023,v+.146,l*.84,red,1,blue)
     crowns.pt(U+X+A,Y-H,V+Z+D,u+.454,v+.146,l*.922,red,1,blue)
     crowns.pt(U+X-A,Y+H,V+Z-D,u+.454,v+.467,l,red,1,blue)
     crowns.pt(U-X-A,Y+H,V-Z-D,u+.023,v+.467,l*.947,red,1,blue)
     crowns.face()
   }
 }
}
export function grow(scene,ground,trees,level,low,parkOnly=false){
 if(!trees.length)return
 const crowns=new Batch(),wood=new Batch()
 for(const {x,z,h,id,stem,fit} of trees){
   if(fit&&!parkOnly){
     fittedTree(crowns,wood,x,ground(x,z),z,h,stem,fit,level===0,low)
     continue
   }
   const y=ground(x,z),r=stem??h*.022,w=Math.min(h,12+(h-12)*.45)*(.77+.155*Math.sin(h*16)),a=x*3+z*7+1.52
   const type=id??[0,1,2,0,1,2,0,3,1][Math.floor(h*131)%9]
   const k=.88+.12*cos(z),n=parkOnly?4:level===0?3:2,close=level===0
   const ht=type===0?.16:type===2?.207:.176
   if(close){
     wood.limb(x,y-.14,z,r*1.78,x,y+.48,z,r,8)
     wood.limb(x,y+.48,z,r,x+.04,y+h*.47,z-.08,r*.49,8)
     for(let j=0;j<(parkOnly?7:4);j++){
       const t=a+j*2.39
       wood.limb(x,y+h*(.16+j*.027),z,r*.53,x+cos(t)*h*.177,y+h*(.39+j*.028),z+sin(t)*h*.177,r*.13,4)
     }
   }
   for(let j=0;j<n;j++)crowns.card(x,y-.03,z,w*(1+sin(j*37)*.09),h*(1-.055*j),a+PI*j/n,type,k,close?ht:0)
   if(close&&!parkOnly&&!low)for(let j=0;j<3;j++){
     const t=a+j*PI/1.5
     crowns.card(x+cos(t)*h*.192,y+h*(.124+.116*(j%2)),z+sin(t)*h*.192,w*.60,h*(.51+.04*j),t+1.571,type,k*.965,.225,-cos(t)*.37)
   }
   if(parkOnly)for(let j=0;j<6;j++){
     const t=j*PI/3+a
     crowns.card(x+cos(t)*h*.218,y+h*(.175+.164*(j%2)),z+sin(t)*h*.218,w*.57,h*.534,t+1.57,type,k*.90,.22,-cos(t)*.42)
   }
 }
 const mat=leafMat(scene,false)
 const c=crowns.build(scene,mat,'Leaf canopies',parkOnly?350:0)
 const b=wood.build(scene,mat,'Trunks',parkOnly?325:0)
 if(b){
   if(!scene.metadata?.bark){
     scene.metadata??={}
     const bark=scene.metadata.bark=new B.StandardMaterial('Grey bark',scene)
     bark.backFaceCulling=false;bark.specularColor=B.Color3.Black()
   }
   b.material=scene.metadata.bark
 }
 if(c&&(parkOnly||(!low&&level===0)))c.metadata={caster:true}
 return {dispose(){c?.dispose();b?.dispose()}}
}
export function garden(scene,ground,low){
 const trees=[],groups=new Map()
 const compact=low&&!!(scene.metadata?.fast||scene.metadata?.software)
 // Keep the clock, gazebo, stage, sign and tree skirts in separate bounds.
 // Their planting order and random sequence remain unchanged.
 let row='clock'
 function bed(label){
   const name=compact?label:'all'
   if(!groups.has(name)){
     const data=new Batch()
     if(compact){data.mid=new Batch();data.far=new Batch();data.index=0}
     groups.set(name,data)
   }
   return groups.get(name)
 }
 let seed=2360
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function plant(x,z,w,h,id,s=0,n=3){
   let a=x+z*3,y=ground(x,z)+s-(id===0?.21:id===2?.07:id===3?.094:.047)
   const beds=bed(row)
   const k=compact?beds.index++:0
   for(let j=0;j<n;j++){
     const height=h*(1+rand()*.15),angle=a+j*PI/n,light=.89+rand()*.18,lean=(rand()-.5)*.15
     beds.card(x,y,z,w,height,angle,id,light,0,lean)
     if(!compact)continue
     // Stagger retained blades around each plant. At distance only one
     // wider blade per clump is needed to preserve the hedge footprint.
     if(j!==(k%n))beds.mid.card(x,y,z,w,height,angle,id,light,0,lean)
     if(j===(k+1)%n&&k%3!==2)beds.far.card(x,y,z,w*1.19,height,angle,id,light,0,lean)
   }
 }
 for(const [id,x,z,a,sx,sz,h] of park){
   if(['Maple','Elm','Autumn'].includes(id))trees.push({x,z,h:h*(12.1+rand()*2.9),id:id==='Maple'?0:id==='Elm'?2:z<0&&x>0?3:1})
 }
 // Thin yews border three sides of the clock and the approach to the stage.
 for(let j=0;j<50;j++){
   row='clock'
   const f=j/49
   for(let d of [-1,1])plant(1.66+d*1.28,-22.21+7.54*f,.89,.61,0,.049,2)
   row='stage'
   plant(1.7+cos(f*PI)*6.48,30.64+sin(f*PI)*6.48,1.28,.97,0,0,3)
 }
 row='clock'
 for(let i=0;i<20;i++){
   for(let d of [-1,1])if(i<8||i>11)plant(.37+2.6*i/19,-18.44+d*3.75,.81,.58,0,.04,2)
 }
 row='gazebo'
 for(let j=0;j<76;j++){
    const a=2*PI*j/76
    if(abs(cos(a))<.39)continue
    for(const [r,h,id] of [[5.56,.72,0],[5.91,.42,j%3?1:3]]){
      const X=1.7+cos(a)*r,Z=4.2+sin(a)*r
      plant(X,Z,.88,h+rand()*.11,id,0,3)
    }
 }
 row='sign'
 for(let j=0;j<60;j++){
   const x=6.54+rand()*3.98,z=-39.48+rand()*2.86
   if(abs(z+37.45)>.3)plant(x,z,.43,.29+rand()*.14,j%4?1:3,0,2)
 }
 for(const tree of trees){
   row=tree.z<0?'south':'north'
   for(let j=0;j<9;j++){
     let a=rand()*2*PI,r=.43+rand()*.68
     plant(tree.x+cos(a)*r,tree.z+sin(a)*r,.49,.23+rand()*.18,j%4?2:0)
   }
 }
 if(trees.length)makeParkCanopy(scene,ground,trees,low)
 const mat=leafMat(scene,true)
 for(const [name,beds] of groups){
   const label=compact?'Park flower beds | '+name:'Park flower beds'
   const near=beds.build(scene,mat,label,low?85:155)
   near.metadata={caster:!low}
   if(compact){
     const radius=near.getBoundingInfo().boundingSphere.radius
     near.addLODLevel(radius+(scene.metadata.fast?6:10),beds.mid.build(scene,mat,label+' middle'))
     near.addLODLevel(radius+(scene.metadata.fast?16:25),beds.far.build(scene,mat,label+' far'))
   }
 }
}
