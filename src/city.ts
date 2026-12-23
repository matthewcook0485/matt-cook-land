import * as T from 'three/webgpu'
import {vec2,time,mx_noise_float,texture,positionWorld,positionViewDirection,normalWorld,uniform,vec3,fract,sin,cos,uv,smoothstep,mix,abs,dot,cross,cameraPosition,normalize} from 'three/tsl'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {props} from './trees'
export const night=uniform(0)
const names=['water','solid','windows','trim_roads_urban','trim_residential','trim_commercial_ind','trim_downtown_brick']
async function materials(renderer:T.WebGPURenderer){
 const fast=!(renderer.backend as any).isWebGPUBackend
 const loader=new KTX2Loader().setTranscoderPath('/basis/').detectSupport(renderer).setWorkerLimit(2)
 const map=new Map<string,T.Material>()
 await Promise.all(names.map(async name=>{
  const m=new T.MeshStandardNodeMaterial({vertexColors:true,side:T.FrontSide})
  if(name==='solid')m.side=T.DoubleSide
  if(name.startsWith('trim')){
   const textures=await Promise.all(['','_normal','_orm'].map(s=>loader.loadAsync('/city/trim/'+name+s+'.ktx2')))
   for(const t of textures)t.wrapS=t.wrapT=T.RepeatWrapping
   m.map=textures[0];m.map.colorSpace=T.SRGBColorSpace
   m.normalMap=textures[1];m.roughnessMap=textures[2];m.metalnessMap=textures[2];m.metalness=1
  }
  if(name==='trim_roads_urban'){
   const p=positionWorld.xz
   // Mirror the atlas band at the edges to preserve derivative continuity.
   const coords=vec2(p.x.div(8),p.y.div(16).fract().sub(.5).abs().mul(.84).add(.03))
   m.colorNode=texture(m.map!,coords).rgb
   m.normalMap=null
   const ripple=mx_noise_float(p.mul(.22)).add(mx_noise_float(p.mul(1.4)).mul(.4)).add(mx_noise_float(p.mul(7)).mul(.12))
   const noise=texture(m.roughnessMap!,p.div(22)).r.mul(.73).add(texture(m.roughnessMap!,p.div(7)).r.mul(.27))
   m.roughnessNode=fast?mix(.84,.36,smoothstep(.7,.82,noise)):mix(.86,.4,smoothstep(.31,.66,ripple))
   m.colorNode=mix(texture(m.map!,coords).rgb,vec3(.079,.079,.077),.54)
  }
  if(name==='water'){
   const p=positionWorld.xz
   const waves=sin(p.x.mul(7).add(p.y.mul(5)).add(time.mul(1.7))).mul(.08).add(.5)
   m.colorNode=mix(vec3(.02,.09,.12),vec3(.08,.29,.31),waves)
   m.roughness=.17
  }
  if(name==='windows'){
   m.vertexColors=false
   const view=normalize(cameraPosition.sub(positionWorld))
   const lateral=dot(view,cross(normalWorld,vec3(0,1,0))).div(abs(dot(normalWorld,view)).max(.18))
   const slope=vec2(lateral,view.y.negate().div(abs(dot(normalWorld,view)).max(.15)))
   const start=uv().sub(.5)
   const travel=slope.sign().mul(.5).sub(start).abs().div(slope.abs().max(.001))
   const depth=travel.x.min(travel.y).min(.88)
   const hit=start.add(slope.mul(depth))
   const x=hit.x.add(.5)
   const blind=sin(hit.y.mul(47)).mul(.1).add(.86)
   const curtain=smoothstep(.05,.23,x).mul(smoothstep(.05,.23,x.oneMinus()))
   const side=depth.mul(.72).add(.31)
   const shade=curtain.mul(blind).mul(.64).add(.31).mul(side)
   const lit=smoothstep(.15,.4,sin(positionWorld.x.div(4).floor().add(positionWorld.z.div(4).floor()).mul(21)))
   m.colorNode=mix(vec3(.018,.034,.048),vec3(.106,.17,.21),shade)
   const mullion=smoothstep(.008,.018,uv().x.sub(.5).abs()).mul(smoothstep(.012,.024,uv().y.sub(.78).abs()))
   const reflection=vec3(.14,.23,.31).mul(smoothstep(-.13,.23,view.y.negate().add(sin(positionWorld.z.mul(1.8)).mul(.05)))).mul(night.oneMinus())
   m.colorNode=mix(vec3(.032,.028,.025),m.colorNode.add(reflection),mullion)
   m.emissiveNode=vec3(2.7,1.15,.37).mul(night).mul(shade).mul(lit).mul(mullion)
   m.roughness=.18
  }
  m.name=name
  if(fast&&name!=='trim_roads_urban'&&name!=='water'){
   const lite=new T.MeshLambertNodeMaterial({vertexColors:true,side:m.side,map:m.map})
   lite.name=name;lite.vertexColors=m.vertexColors
   lite.colorNode=m.colorNode;lite.emissiveNode=m.emissiveNode
   m.roughnessMap?.dispose();m.normalMap?.dispose()
   map.set(name,lite)
  }else map.set(name,m)
 }))
 loader.dispose()
 return map
}
export async function streamer(scene:T.Scene,renderer:T.WebGPURenderer,physics:Worker){
 const manifest=await (await fetch('/city/manifest.json')).json()
 const revision=manifest.chunksBytes+'-'+manifest.hlodsBytes
 const valid=new Set<string>(manifest.chunks.map((c:{id:string})=>c.id))
 const populate=props(scene)
 const placements=new Float32Array(await(await fetch('/city/props.bin')).arrayBuffer())
 const catalog=new Map<string,{props:number[]}>(manifest.chunks.map((c:any)=>[c.id,c]))
 const mats=await materials(renderer)
 const worker=new Worker(new URL('./cache.ts',import.meta.url),{type:'module'})
 const pending=new Map<number,{resolve:(a:any)=>void,reject:(e:Error)=>void}>()
 let uid=0
 worker.onmessage=({data})=>{
  const req=pending.get(data.id)!
  pending.delete(data.id)
  if(data.error)req.reject(Error(data.error));else req.resolve(data)
 }
 const get=(path:string)=>new Promise<any>((resolve,reject)=>{
  pending.set(++uid,{resolve,reject});worker.postMessage({id:uid,path:'/city/'+path+'?v='+revision})
 })
 const heights=new Map<string,Float32Array>()
 function height(x:number,z:number){
  const a=Math.floor(x/160),b=Math.floor(z/160)
  const grid=heights.get(a+'_'+b)
  if(!grid)return undefined
  const u=(x-a*160)/5,v=(z-b*160)/5,i=Math.floor(u),j=Math.floor(v),n=j*33+i
  return T.MathUtils.lerp(T.MathUtils.lerp(grid[n],grid[n+1],u-i),T.MathUtils.lerp(grid[n+33],grid[n+34],u-i),v-j)
 }
 const active=new Map<string,T.Group>()
 let allocated=0,disposed=0,liveBytes=0,evicted=0,center='',busy=false
 async function update(x:number,z:number){
  const cx=Math.floor(x/160),cz=Math.floor(z/160),key=cx+'_'+cz
  if(busy||key===center)return
  busy=true
  try{
  const want=new Set<string>()
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
   const id=(cx+a)+'_'+(cz+b)
   if(valid.has(id))want.add((Math.max(Math.abs(a),Math.abs(b))<=1?'D':'L')+id)
  }
  await Promise.all([...want].filter(k=>!active.has(k)).map(async k=>{
   const high=k[0]==='D',id=k.slice(1)
   const {json,arrays}=await get((high?'chunks/chunk_':'hlods/hlod_')+id+'.glb')
   const bytesPending=arrays.reduce((n:number,v:ArrayBuffer)=>n+v.byteLength,0)
   if(bytesPending+liveBytes>64*1024*1024)throw Error('Streamed geometry limit reached')
   const group=new T.Group()
   const node=json.nodes[0]
   group.position.fromArray(node.translation);group.scale.fromArray(node.scale)
   for(const prim of json.meshes[0].primitives){
    const geom=new T.BufferGeometry()
    for(const [semantic,attr] of Object.entries({POSITION:'position',NORMAL:'normal',COLOR_0:'color',TEXCOORD_0:'uv'})){
     const acc=json.accessors[prim.attributes[semantic]],buf=arrays[acc.bufferView]
     const data=acc.componentType===5126?new Float32Array(buf):acc.componentType===5122?new Int16Array(buf):new Uint8Array(buf)
     const stride=json.bufferViews[acc.bufferView].byteStride/data.BYTES_PER_ELEMENT
     geom.setAttribute(attr,new T.InterleavedBufferAttribute(new T.InterleavedBuffer(data,stride),attr==='uv'?2:3,0,acc.normalized))
    }
    const bytes=Object.values(geom.attributes).reduce((n,a)=>n+a.array.byteLength,0)
    allocated++;liveBytes+=bytes
    geom.addEventListener('dispose',()=>{disposed++;liveBytes-=bytes})
    const name=json.materials[prim.material].name
    const mesh=new T.Mesh(geom,mats.get(name))
    mesh.receiveShadow=high;mesh.castShadow=high&&name.startsWith('trim_')&&name!=='trim_roads_urban'
    group.add(mesh)
   }
   if(high){
    const {buf}=await get('colliders/col_'+id+'.bin')
    heights.set(id,new Float32Array(buf,20,1089).slice())
    physics.postMessage({add:id,buf},[buf])
   }
   active.set(k,group);scene.add(group)
  }))
  for(const [k,g] of active)if(!want.has(k)){
   if(k[0]==='D'){heights.delete(k.slice(1));physics.postMessage({remove:k.slice(1)})}
   scene.remove(g);g.children.forEach(o=>(o as T.Mesh).geometry.dispose());active.delete(k);evicted++
  }
  populate([...want].filter(k=>k[0]==='D').map(k=>{
   const [start,trees,lamps]=catalog.get(k.slice(1))!.props
   const at=(i:number)=>Array.from(placements.subarray(4*(start+i),4*(start+i+1)))
   return {trees:Array.from({length:trees},(_,i)=>at(i)),lamps:Array.from({length:lamps},(_,i)=>at(i+trees))}
  }))
  center=key
  }finally{busy=false}
 }
 return {update,height,active,get audit(){return [allocated-disposed,liveBytes,disposed].join(' / ')},get evictions(){return evicted}}
}
