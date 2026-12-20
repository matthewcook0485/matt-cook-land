import {decode} from './unpack.js'
self.onmessage=async({data:b})=>{
 try{
   const vd=await decode(b,b.bytes)
   self.postMessage({id:b.id,vd},Object.values(vd).map(view=>view.buffer))
 }catch(e){self.postMessage({id:b.id,error:String(e)})}
}
