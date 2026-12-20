// Lightweight, seamless material studies in metres. A single texture per
// finish, independent of wall colors and number of objects in the room.
const {cos,sin,PI,max,min,hypot,abs,floor}=Math,frac=x=>x-floor(x)
const cache=new Map()
function makeFinish(kind){
 const n=256,buf=new Uint8Array(n*n*4)
 let seed=1488
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const tones=Array.from({length:1024},()=>rand()-.5)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i/n,v=j/n,t=u*2*PI,q=v*2*PI,r=rand()-.5
   let f=.95+.028*r
   if(kind==='wood'||kind==='walnut'){
     const dark=kind==='walnut',p=v*9+u*.02,run=floor(v*8)
     const knot=sin(q*4+t)*.65+sin(q*13-t*3)*.16+.18*sin(4*t+q*2)
     const grain=sin(q*46+3*knot+.33*sin(t*3+q*5))
     f=.928+(dark?.082:.058)*grain+.038*cos(q*89+knot*7)+r*.07+tones[j]*.088+.061*sin(q*9+.5*sin(t*2))
     if(!dark){
       const gap=frac(2*u+tones[run])
       f+=tones[run+19]*.105
       if(j%32===0||gap<.006)f*=.72
       if(j%32===1)f*=1.12
     }
   }else if(kind==='tile'||kind==='glazed'||kind==='brick'){
     const brick=kind==='brick',tile=kind==='tile',rows=tile?4:12,cols=tile?4:6
     const line=floor(v*rows),s=u*cols+(tile?0:(line%2)*.5),x=frac(s),y=frac(v*rows)
     const joint=min(min(x,1-x)*256/cols,min(y,1-y)*256/rows)
     f=.951+tones[20*line+floor(s)%cols]*(brick?.24:.068)+r*(brick?.18:.034)
     if(joint<(brick?1.45:.88))f=brick?1.3:.65
     else if(joint<2.22)f+=y<.5?-.091:.085
   }else if(kind==='hex'){
     const a=u*8,b=v*8*Math.sqrt(3),dist=(x,y)=>max(abs(x),abs(y)*.866+abs(x)*.5)
     const g=min(dist(frac(a)-.5,(frac(b/Math.sqrt(3))-.5)*Math.sqrt(3)),dist(a-Math.round(a),b-Math.round(b/Math.sqrt(3))*Math.sqrt(3)))
     f=g>.468?1.48:g>.431?.823:.966+r*.061
   }else if(kind==='marble'||kind==='stone'){
     const m=sin(t+q*2+sin(2*t+.4*cos(q))+.19*sin(5*t+3*q)+.062*sin(13*q-t*5)+r*.04)
     f=.92+.067*m-.145*Math.exp(-Math.abs(m)*31)+r*(kind==='stone'?.179:.053)
   }else if(kind==='fabric'||kind==='carpet'){
     f=.95+.10*(i%2-.5)+.09*(j%2-.5)+r*(kind==='carpet'?.255:.12)
     if(kind==='carpet')f+=.032*sin(t*3)*sin(q*6)
   }else if(kind==='plaster')f=.952+r*.068+.013*cos(t*3+q*5)+.012*sin(9*q+sin(7*t))
   else if(kind==='metal')f=.94+r*.05+.06*tones[j]+.045*sin(q*2)
   const k=(i+n*j)*4
   buf[k]=buf[k+1]=buf[k+2]=max(0,min(255,Math.round(f*168)))
   buf[k+3]=255
 }
 return buf
}
export function finish(scene,kind){
 const B=BABYLON
 if(!cache.has(kind))cache.set(kind,makeFinish(kind))
 const t=B.RawTexture.CreateRGBATexture(cache.get(kind),256,256,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE)
 t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4
 return t
}
export function labelTexture(scene,label){
 const B=BABYLON,{id,w,h,text,color,bg,style}=label
 const W=w>1.8?1024:512,H=min(1024,max(96,Math.round(W*h/w)))
 const t=new B.DynamicTexture(id,{width:W,height:H},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
 const c=t.getContext()
 c.fillStyle=bg;c.fillRect(0,0,W,H)
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
 const lines=String(text).split('\n')
 const family=style==='serif'?'Georgia,serif':style==='mono'?'monospace':'Arial,sans-serif'
 c.font='bold 64px '+family
 const size=min(H/(lines.length+.27),60*W/max(...lines.map(l=>c.measureText(l).width),1))
 c.font='bold '+size+'px '+family
 lines.forEach((s,i)=>c.fillText(s,W/2,H*.512+size*1.07*(i-.5*(lines.length-1)),W*.95))
 t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.update(true)
 return t
}
// Soft ambient occlusion in a room-local ground atlas. Falloff rather than
// a pitch black outline leaves visible space under open chairs and tables.
export function groundOcclusion(scene,plan){
 const B=BABYLON,n=256,{width:w,depth:d}=plan.room,pixels=new Uint8Array(n*n*4)
 pixels.fill(255)
 for(const block of plan.blocks){
   const {x,z,w:W,d:D,c,s}=block,r=hypot(W,D)/2+1.8
   for(let j=max(0,floor((z-r)*n/d));j<min(n,(z+r)*n/d);j++)for(let i=max(0,floor((x-r+w/2)*n/w));i<min(n,(x+r+w/2)*n/w);i++){
     const u=(i+.5)*w/n-w/2-x,v=(j+.5)*d/n-z
     const dist=hypot(max(0,abs(u*c-v*s)-W/2),max(0,abs(u*s+v*c)-D/2))
     const k=4*(i+j*n)
     pixels[k]=min(pixels[k],255-90*Math.exp(-dist*5.1)-21*Math.exp(-dist*1.5))
   }
 }
 const t=B.RawTexture.CreateRGBATexture(pixels,n,n,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE)
 t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE
 return t
}
