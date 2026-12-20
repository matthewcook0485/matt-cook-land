// Bound both connection and body reads, including servers that return headers
// then stall. A failed essential request retries once. Aborted travel never retries.
export async function asset(url,kind='json',signal,optional=false){
 for(let i=0;i<(optional?1:2);i++){
   if(signal?.aborted)throw Error('Cancelled')
   const ctrl=new AbortController(),cancel=()=>ctrl.abort()
   signal?.addEventListener('abort',cancel,{once:true})
   const timer=setTimeout(cancel,optional?9800:18000)
   try{
     const r=await fetch(url,{signal:ctrl.signal})
     if(!r.ok)throw Error('Asset unavailable')
     return await r[kind]()
   }catch(e){
     if(optional||i||signal?.aborted)throw Error('Could not load '+String(url).split('/').pop(),{cause:e})
   }finally{
     clearTimeout(timer);signal?.removeEventListener('abort',cancel)
   }
 }
}
