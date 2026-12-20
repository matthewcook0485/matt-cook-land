// Exercise actual street projections, tree rejection, sampled physics and
// the canvas painter. No web requests. Run with Node 24 + @napi-rs/canvas.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {Image,createCanvas,Path2D,loadImage}=require('@napi-rs/canvas')
const B=globalThis.BABYLON=require('./dist/babylon.js')
process.chdir(new URL('./dist',import.meta.url).pathname)
Object.assign(globalThis,{Image,Path2D,OffscreenCanvas:class{constructor(w,h){return createCanvas(w,h)}}})
globalThis.fetch=async name=>{
  const f=readFileSync(name)
  return {ok:true,arrayBuffer:async()=>f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),json:async()=>JSON.parse(f)}
}
const {cityStreets,removed}=await import('./dist/reconcile.js')
const {makeTerrain}=await import('./dist/terrain.js')
const {surveyed}=await import('./dist/frontages.js')
const {getAccess}=await import('./dist/buildings.js')
const {openLawn}=await import('./dist/drive-access.js')
const {placements,footways,strips,openLawns}=await import('./dist/drive-fits.js')
const graph=cityStreets(JSON.parse(readFileSync('street_graph.json')))
const engine=new B.NullEngine(),scene=new B.Scene(engine)
engine.getCaps().instancedArrays=true;engine.getCaps().maxTextureSize=4096
scene.activeCamera=new B.FreeCamera('check',new B.Vector3(0,2,-20),scene)
const terrain=await makeTerrain(scene,graph,true)
const {paintCells,apronSurface}=terrain.frontage
const all=[...new Set([...paintCells.values()].flat())]
const fitted=all.filter(a=>a.id!=null)
const stat={thresholds:0,lawnCorrections:0,pathThresholds:0,side:0,front:0,walk:0,pavedArea:0,openLawns:0}
for(const [id,h] of terrain.houses.entries()){
  if(removed.has(id)||surveyed(id)||!(placements[id]||footways[id]||openLawns[id]))continue
  const p=[]
  for(let i=2;i<h.length;i+=2)p.push([h[i]/100,h[i+1]/100])
  const r=getAccess(p,h[1],id)
  if(openLawn(id,r.entry))stat.openLawns++
  if(placements[id]?.[1]){
    assert.equal(r.driveway,placements[id][0]/10,'Garage '+id)
    assert(Math.abs(r.entry-r.driveway)>r.width*.5+1.18)
    stat.thresholds++
  }else if(placements[id]){
    assert.equal(r.driveway,null)
    stat.lawnCorrections++
  }
  if(r.walkWidth){
    assert.equal(r.entry,footways[id][0]/10)
    stat.pathThresholds++
  }
}
for(const a of fitted){
  const {x,z,dx,dz,D,w,drive,id}=a
  assert(!removed.has(id))
  assert(Number.isFinite(x+z+dx+dz+D+w)&&Math.abs(Math.hypot(dx,dz)-1)<1e-6)
  assert(w>.9&&w<=6.51)
  assert(!surveyed(id)||a.side)
  stat[a.side?'side':drive?'front':'walk']++
  const end=D-(drive?.05:a.back??2.12)
  assert(end>0)
  const U=x+dx*end*.5,V=z+dz*end*.5
  assert(apronSurface(U,V))
  assert.notEqual(terrain.surface(U,V),'grass')
  assert(!terrain.blocked(U,V,.18))
  stat.pavedArea+=w*end
  if(a.side){
    assert(strips[id])
    // Corner-lot side roads mistaken for drives in early tests.
    assert(![56,813].includes(id))
  }
  if(drive&&!a.side)assert(placements[id]?.[1])
  if(!drive)assert(footways[id])
}
// Check that these are painted at all active resolutions and that
// cross-cell entries survive a browser worker structured clone.
const {frontagePaint}=await import('./dist/pavement.js')
const worker=frontagePaint(graph,structuredClone(paintCells))
for(const a of [fitted.find(v=>v.side),fitted.find(v=>v.drive&&!v.side),fitted.find(v=>!v.drive)]){
  assert(a)
  const x=a.x+a.dx*a.D*.25,z=a.z+a.dz*a.D*.25
  for(const size of [384,768,1536,2048]){
    const c=createCanvas(96,96).getContext('2d')
    c.setTransform(8,0,0,-8,48-8*x,48+8*z)
    worker.paint(c,x-6,z-6,12,size)
    assert(c.getImageData(48,48,1,1).data[3]>0)
  }
}
stat.pavedArea=Math.round(stat.pavedArea)
console.log(stat)
assert(stat.side>250&&stat.front>100&&stat.walk>0)

engine.dispose()


// Optional source consistency check, not an independent ground survey.
// Compare center and flanking samples. For existing inferred garages, hold
// the road angle and distance constant while restoring the old door offset.
if(process.argv.includes('--aerial')){
  const tiles=new Map(),checks={}
  function sample(x,z,label){
    const i=Math.floor((x+4825)/.75),j=Math.floor((6075-z)/.75)
    const tile=Math.floor(i/1200)+12*Math.floor(j/1200)
    if(!tiles.has(tile))tiles.set(tile,[])
    tiles.get(tile).push([i%1200,j%1200,label])
  }
  let paired=0
  for(const a of fitted){
    const {x,z,dx,dz,w,D,id,drive}=a
    if(!drive)continue
    let du=0,dv=0
    if(!a.side){
      const h=terrain.houses[id],j=2+h[1]*2,k=j+2>=h.length?2:j+2
      const A=(h[k]-h[j])/100,B=(h[k+1]-h[j+1])/100,L=Math.hypot(A,B)
      const seed=(id*16807+1123)%8191
      let area=0
      for(let i=2;i<h.length;i+=2){
        const t=i+2>=h.length?2:i+2
        area+=(h[i]*h[t+1]-h[t]*h[i+1])/20000
      }
      if(L>13.7&&area>122&&seed%5<3){
        const gap=((L>16&&seed%3?5.08:3.27)+1.05)/2
        const offset=(seed&1?gap:L-gap)-placements[id][0]/10
        if(Math.abs(offset)>1){du=offset*A/L;dv=offset*B/L;paired++}
      }
    }
    for(let i=0;i<13;i++){
      const d=(i+2)*D/17,u=x+d*dx,v=z+d*dz
      sample(u,v,'center')
      for(const sign of [-1,1]){
        const q=sign*(w*.5+1.5)
        sample(u+q*dz,v-q*dx,'flank')
      }
      if(du||dv){sample(u,v,'realigned');sample(u+du,v+dv,'old')}
    }
  }
  const c=createCanvas(1200,1200).getContext('2d')
  for(const [tile,points] of tiles){
    c.drawImage(await loadImage('air/'+tile+'.webp'),0,0)
    const {data}=c.getImageData(0,0,1200,1200)
    for(const [x,z,label] of points){
      const s=checks[label]??={n:0,green:0}
      const i=(x+z*1200)*4
      s.n++
      if(2*data[i+1]-data[i]-data[i+2]>=16&&data[i+1]>110)s.green++
    }
  }
  console.log({paired,checks})
  assert(checks.center.green/checks.center.n<checks.flank.green/checks.flank.n)
  assert(checks.realigned.green<checks.old.green)
}
