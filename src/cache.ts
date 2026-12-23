import {MeshoptDecoder} from 'meshoptimizer'
onmessage=async({data:{id,path}})=>{
 try{
  const cache=await caches.open('canton-2')
  const cached=await cache.match(path)
  const res=cached??await fetch(path)
  if(!res.ok)throw Error(path)
  if(!cached)await cache.put(path,res.clone()).catch(()=>{})
  const buf=await res.arrayBuffer()
  if(path.split('?')[0].endsWith('.bin')){self.postMessage({id,buf},{transfer:[buf]});return}
  const n=new DataView(buf).getUint32(12,true)
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n)))
  await MeshoptDecoder.ready
  const arrays:ArrayBuffer[]=[]
  for(const view of json.bufferViews){
   const ext=view.extensions.EXT_meshopt_compression
   const bytes=new Uint8Array(ext.count*ext.byteStride)
   MeshoptDecoder.decodeGltfBuffer(bytes,ext.count,ext.byteStride,new Uint8Array(buf,n+28+(ext.byteOffset||0),ext.byteLength),ext.mode,ext.filter)
   arrays.push(bytes.buffer)
  }
  self.postMessage({id,json,arrays},{transfer:arrays})
 }catch(e){self.postMessage({id,error:String(e)})}
}
