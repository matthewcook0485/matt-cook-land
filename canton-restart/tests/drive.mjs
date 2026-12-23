import fs from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
test('production SIMD car crosses a terrain seam and returns',async()=>{
 const dir='dist/assets/'
 const file=fs.readdirSync(dir).find(f=>f.startsWith('physics-'))
 let tick,clock=0,sample
 Object.assign(globalThis,{self:globalThis,postMessage:a=>sample=a,onmessage:null,setInterval:f=>tick=f,
 fetch:async uri=>new Response(fs.readFileSync('dist'+uri),{headers:{'Content-Type':'application/wasm'}})})
 Object.defineProperty(performance,"now",{value:()=>clock})
 await import('../'+dir+file)
 const send=data=>globalThis.onmessage({data})
 for(let x=-2;x<1;x++)for(let z=-2;z<1;z++){
  const id=x+'_'+z
  send({add:id,buf:Uint8Array.from(fs.readFileSync('public/city/colliders/col_'+id+'.bin')).buffer})
 }
 send({ready:true})
 const run=(gas,ticks)=>{
  send({input:[gas,0,false]})
  for(let i=0;i<ticks;i++){
   clock+=1000/60+.0001
   tick()
   if(clock>2000){
    assert(sample.every(Number.isFinite))
    assert(Math.abs(sample[1])<3)
    if(Math.abs(sample[2])<1)assert.equal(sample.slice(12).reduce((a,b)=>a+b),4)
   }
  }
  console.log('x,y,z,speed',...[0,1,2,7].map(k=>sample[k].toFixed(3)))
 }
 run(0,180);run(1,230)
 assert(sample[2]>4)
 run(-1,540)
 assert(sample[2]<-4)
})
