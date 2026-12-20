import {asset} from './assets.js'
import {squareLight} from './fast-material.js'
// Stream independently addressable downtown surfaces. Collision stays
// resident regardless of network timing. Texture pages are reference counted.
const B=BABYLON
export {unpack} from './unpack.js'
import {decode} from './unpack.js'

// Each geometry buffer crosses the thread boundary only once in each
// direction. Retain no copy of the vertex data after an eviction.
function decoder(){
 let worker,sequence=0
 const jobs=new Map()
 function stop(){
   worker?.terminate()
   worker=null
   for(const job of jobs.values()){clearTimeout(job.timer);job.reject(Error('Decoder stopped'))}
   jobs.clear()
 }
 try{
   if(typeof Worker!=='undefined'){
     worker=new Worker(new URL('./block-worker.js',import.meta.url),{type:'module'})
     worker.onerror=e=>{e.preventDefault();stop()}
     worker.onmessageerror=stop
     worker.onmessage=({data})=>{
       const job=jobs.get(data.id)
       if(!job)return
       clearTimeout(job.timer);jobs.delete(data.id)
       if(data.error)job.reject(Error(data.error))
       else job.resolve(data.vd)
     }
   }
 }catch{stop()}
 function read(b,bytes){
   if(!worker)return decode(b,bytes)
   return new Promise((resolve,reject)=>{
     const id=++sequence,{size,count,file}=b
     const timer=setTimeout(stop,12000)
     jobs.set(id,{resolve,reject,timer})
     try{worker.postMessage({id,size,count,file,bytes},[bytes])}catch{stop()}
   })
 }
 return {read,stop,label:()=>worker?'worker':'inline'}
}
export async function streamBlocks(scene,terrain,low){
 const fallback=async()=>{
  const [core,west]=await Promise.all([import('./downtown.js'),import('./west-detail.js')])
  const a=core.makeDowntown(scene,terrain,low),b=west.makeWestDetail(scene,terrain,low)
  return {blocked:(x,z,r)=>a.blocked(x,z,r)||b.blocked(x,z,r),update(){},info:()=>''}
 }
 if(typeof DecompressionStream==='undefined')return fallback()
 let blocks
 try{blocks=await asset('blocks/index.json')}catch{return fallback()}
 const {zones,chunks}=blocks,fast=scene.metadata.fast,lite=scene.metadata.lite
 const decoderThread=decoder()
 const pages=new Map(),queue=[],limit=fast?4:6
 let busy=0,triangles=0,resident=0,retired=0,paused=false,alternate
 // Keep a bundle only while its entries are in demand. Discard it on
 // the last decode. A later isolated request fetches its section directly.
 const bundles=new Map(),failed=new Set()
 let requests=0
 const pull=async(path,signal)=>{
   requests++
   return asset('blocks/'+path,'arrayBuffer',signal,true)
 }
 function prune(){
   for(const [key,pack] of bundles){
     if(!chunks.some(b=>b.keep&&b.bundle===key&&!b.mesh)){
       bundles.delete(key);pack.ctrl.abort()
     }
   }
 }
 function group(){
   prune()
   const demand=new Map()
   for(const b of queue){
     if(b.bundle&&!failed.has(b.bundle)&&!bundles.has(b.bundle))
       demand.set(b.bundle,(demand.get(b.bundle)||0)+1)
   }
   for(const [key,n] of demand){
     if(n<4)continue
     const ctrl=new AbortController()
     const ready=pull(key,ctrl.signal).then(buf=>{
       if(new DataView(buf).getUint32(0)!==0x4d434c31)throw Error('Bundle header')
       return buf
     }).catch(()=>{if(!ctrl.signal.aborted)failed.add(key);return null})
     bundles.set(key,{ctrl,ready})
   }
 }
 async function part(b,req){
    const pack=bundles.get(b.bundle)
    if(pack&&!b.fails){
      const buf=await pack.ready
      if(buf&&buf.byteLength>=b.offset+b.bytes)return buf.slice(b.offset,b.offset+b.bytes)
    }
    if(!req.signal.aborted)return pull(b.file,req.signal)
 }
 const page=i=>{
  if(!pages.has(i)){
    const t=new B.Texture('blocks/surface-'+i+'.webp',scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE,undefined,recover)
    t.anisotropicFilteringLevel=low?2:8
    const mat=fast?squareLight(scene,t,'Square atlas '+i,i):new B.StandardMaterial('Square atlas '+i,scene)
    if(!fast){
      mat.diffuseTexture=t;mat.specularColor=new B.Color3(.041,.039,.037)
      mat.ambientColor=new B.Color3(.2,.2,.2);mat.maxSimultaneousLights=2
    }
    pages.set(i,{mat,refs:0})
  }
  const slot=pages.get(i);slot.refs++
  return slot.mat
 }
 function drop(b){
   if(!b.mesh)return
   b.mesh.dispose(false,false);b.mesh=null;retired++;resident--;triangles-=b.count/3
   const item=pages.get(b.atlas)
   if(--item.refs===0){item.mat.dispose(false,true);pages.delete(b.atlas)}
 }
 function recover(){
   if(paused)return
   paused=true;queue.length=0;decoderThread.stop()
   for(const b of chunks){drop(b);b.req?.abort()}
   for(const p of bundles.values())p.ctrl.abort();bundles.clear()
   if(!scene.isDisposed)fallback().then(r=>alternate=r)
 }
 scene.onDisposeObservable.addOnce(()=>{
   paused=true;queue.length=0;decoderThread.stop()
   for(const b of chunks)b.req?.abort()
   for(const p of bundles.values())p.ctrl.abort();bundles.clear()
 })
 function install(b,data){
   const vd=Object.assign(new B.VertexData(),data)
   const m=new B.Mesh(b.name,scene)
   vd.applyToMesh(m);m.material=page(b.atlas)
   m.metadata={caster:b.cast};m.layerMask=1;m.isPickable=false;m.receiveShadows=true
   m.freezeWorldMatrix();resident++;triangles+=b.count/3;b.mesh=m;m.setEnabled(b.visible)
 }
 async function fetchPart(b){
  busy++
  const req=b.req=new AbortController()
  try{
    const bytes=await part(b,req)
    if(req.signal.aborted||paused||!b.keep)return
    const result=await decoderThread.read(b,bytes)
    if(!req.signal.aborted&&!paused&&b.keep){
      const jobs=scene.metadata?.jobs
      if(!jobs)install(b,result)
      else await new Promise((resolve,reject)=>{
        const cancel=jobs.add((b.lo[0]+b.hi[0])/2,(b.lo[2]+b.hi[2])/2,b.range<210?32:0,()=>{
          req.signal.removeEventListener('abort',discard)
          try{if(b.keep&&!paused)install(b,result);resolve()}catch(e){reject(e)}
        })
        function discard(){cancel();resolve()}
        req.signal.addEventListener('abort',discard,{once:true})
      })
    }
  }catch(e){
    if(!req.signal.aborted){
      b.fails=(b.fails||0)+1
      if(b.fails>=2)recover()
      else if(b.keep&&!paused)queue.push(b)
    }
  }finally{
    b.req=null;busy--;pump();if(!busy)prune()
  }
 }
 function pump(){
   while(queue.length&&busy<limit){
     const b=queue.shift()
     if(b.keep&&!b.req&&!b.mesh)fetchPart(b)
   }
 }
 for(const b of chunks){
   const detail=b.range<210
   b.radius=Math.min(b.range,fast?detail?54:112:lite?detail?81:206:low?detail?101:276:b.range)
 }
 function update(x,z,yaw=0,speed=0,bearing=yaw){
   if(paused)return
   queue.length=0
   // Prioritize the road ahead even when the driver looks out of a side window.
   const lead=Math.min(52,Math.max(-18,speed*2.2))
   const px=x+lead*Math.sin(bearing),pz=z+lead*Math.cos(bearing)
   for(const b of chunks){
     const [l,,v]=b.lo,[u,,w]=b.hi
     const d=Math.hypot(Math.max(0,l-x,x-u),Math.max(0,v-z,z-w))
     const ahead=lead?Math.hypot(Math.max(0,l-px,px-u),Math.max(0,v-pz,pz-w)):d
     b.visible=d<b.radius+1
     b.keep=Math.min(d,ahead)<b.radius+(b.mesh||b.req?46:18)
     if(!b.keep){b.req?.abort();drop(b);continue}
     if(b.mesh){if(b.visible!==b.mesh.isEnabled())b.mesh.setEnabled(b.visible);continue}
     if(!b.req){
       b.priority=d*.45+ahead*.55+(b.range<210?24:0)+(((l+u)/2-x)*Math.sin(yaw)+((v+w)/2-z)*Math.cos(yaw)<0?26:0)
       queue.push(b)
     }
   }
   queue.sort((a,b)=>a.priority-b.priority);group();pump()
 }
 function blocked(x,z,r=.3){
  if(x<-100-r||x>110+r||z< -120-r||z>206+r)return false
  for(const [a,b,u,v] of zones)if(x+r>a&&x-r<u&&z+r>b&&z-r<v)return true
  return false
 }
 return {update,blocked,info:()=>paused?(alternate?'Local geometry':'Loading fallback'):'Square '+resident+'/'+chunks.length+' loaded · '+(busy+queue.length)+' pending · '+retired+' released\n'+triangles.toLocaleString()+' square triangles · '+pages.size+' sheets · '+decoderThread.label()+' · '+requests+' requests'}
}
