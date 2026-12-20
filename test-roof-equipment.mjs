// Check the emitted street geometry against the live, active deck outlines.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {deckFeatures} from './dist/roof-units.js'
import {roofEquipment} from './dist/roof-equipment.js'
const shells=JSON.parse(execFileSync(process.execPath,['roof-rebuild/equipment-roofs.mjs']))
const active=new Map(shells.map(h=>[h.id,h]))
let runs=0,metres=0,equipment=0,photo=0,one=0,sites=0,corners=0
const triangles=[0,0,0]
for(const [key,[angle,boxes,rims]] of Object.entries(deckFeatures)){
  const id=+key
  assert(active.has(id),'Inactive building '+key)
  const h=active.get(id),ring=h.p
  const inside=(x,z)=>{
    let flag=false
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length]
      if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))flag=!flag
    }
    return flag
  }
  assert(Number.isInteger(angle))
  assert(boxes.length+rims.length>0)
  for(const [j,start,end,rise,count,contrast] of rims){
    const [x,z]=ring[j],[X,Z]=ring[(j+1)%ring.length]
    assert(start>0&&end<Math.hypot(X-x,Z-z)&&end>start)
    assert(rise>=.34&&rise<1.63&&count>=4&&contrast>=20)
    runs++;metres+=end-start
  }
  for(let i=0;i<boxes.length;i++){
    const [x,z,w,d,H,light,n,contrast,tile]=boxes[i]
    assert(inside(x,z)&&w>0&&d>0&&H>0)
    assert(light>=0&&light<=255)
    if(n){
      assert(contrast>=21&&n>=1)
      equipment++;if(n===1)one++
    }else{
      assert(contrast>=7&&(tile===29||tile===65)&&H===.18)
      photo++
    }
    for(const [a,b,W,D] of boxes.slice(i+1)){
      const c=Math.cos(angle*.001),s=Math.sin(angle*.001)
      assert(Math.abs((a-x)*c+(b-z)*s)>(w+W)*.5||Math.abs((b-z)*c-(a-x)*s)>(d+D)*.5,
        'Overlapping equipment '+key)
    }
  }
  for(const lod of [0,1,2])for(const low of [false,true]){
    let count=0
    const buffer={panel(a,b,c,d,tint,tile=3){
      assert(Number.isInteger(tile)&&tile>=0&&tile<64&&Number.isInteger(tint))
      for(const [x,y,z] of [a,b,c,d]){
        assert([x,y,z].every(Number.isFinite))
        assert(inside(x,z),'Vertex outside '+key+' at '+x+','+z)
        assert(y>=h.top-1e-6&&y<=h.top+3.7)
        corners++
      }
      for(const [u,v] of [[b,c],[c,d]]){
        const [x,y,z]=u.map((v,i)=>v-a[i]),[p,q,r]=v.map((v,i)=>v-a[i])
        assert(Math.hypot(y*r-z*q,z*p-x*r,x*q-y*p)>1e-7,'Degenerate triangle '+key)
        count++
      }
    }}
    roofEquipment(buffer,h,lod,low)
    if(!lod||low&&lod===2)assert.equal(count,0)
    else assert(count>0)
    if(!low)triangles[lod]+=count
  }
  sites++
}
console.log({shells:shells.length,sites,runs,metres:+metres.toFixed(1),equipment,one,photo,corners,triangles})
