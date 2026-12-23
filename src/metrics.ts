import * as T from 'three/webgpu'
export function hardware(renderer:T.WebGPURenderer){
 const gl=(renderer.backend as unknown as {gl?:WebGL2RenderingContext}).gl
 const ext=gl?.getExtension('WEBGL_debug_renderer_info')
 return gl&&ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):(gl?'WebGL2':'WebGPU')
}
export function metrics(renderer:T.WebGPURenderer){
 const times:number[]=[]
 const costs:number[]=[]
 let last=0
 const gpu=hardware(renderer)
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<800
 return (start:number,finish:number)=>{
  if(last>0){times.push(start-last);costs.push(finish-start)}
  last=start
  if(times.length>120){times.shift();costs.shift()}
  const q=(a:number[],n:number)=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*n)]??0
  const mem=renderer.info.memory as unknown as Record<string,number>
  const bytes=(mem.texturesSize||0)+(mem.attributesSize||0)
  return [gpu.slice(0,65),innerWidth+'×'+innerHeight+' @ '+renderer.getPixelRatio().toFixed(1)+(mobile?' touch layout':''),'P50 '+q(times,.5).toFixed(1)+' ms   P95 '+q(times,.95).toFixed(1)+' ms','Submit '+q(costs,.5).toFixed(1)+' ms  '+renderer.info.render.triangles.toLocaleString()+' tris', (bytes/1048576).toFixed(1)+' MiB tracked GPU assets'].join('\n')
 }
}
