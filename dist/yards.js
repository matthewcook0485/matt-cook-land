import {groundsFor,lawnCell} from './inferred.js'
import {districtHeights} from './districts.js'
import {surveyEdge,surveyGarden} from './frontages.js'
import {removed} from './reconcile.js'
// Inferred residential gardens, placed in the local metre grid. Each house
// keeps the same arrangement across trips, time of day and detail settings.
import {getAccess} from './buildings.js'
import {Batch,leafMat} from './ecology.js'

const B=BABYLON, {hypot,abs,cos,sin,floor,min,max,PI}=Math
const key=(x,z)=>floor(x/96)*2048+floor(z/96)
function add(map,index,value){
  let rows=map.get(index)
  if(!rows)map.set(index,rows=[])
  rows.push(value)
}
function inside(x,z,rings){
  let test=false
  for(const p of rings)for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j]
    if((z>b)!==(z>d)&&x<(c-a)*(z-b)/(d-b)+a)test=!test
  }
  return test
}
function front(row,id){
  const j=surveyEdge(id,row[1]),p=[]
  let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity,area=0
  for(let i=2;i<row.length;i+=2){
    const x=row[i]/100,z=row[i+1]/100
    west=min(west,x);east=max(east,x);south=min(south,z);north=max(north,z)
    p.push([x,z])
  }
  if((abs(west+east)<320&&abs(south+north)<360)||!p[j])return
  const seed=(id*16807+1123)%8191
  const {entry,driveway,width,garage}=getAccess(p,j,id,seed)
  if(garage||entry==null)return
  const [x,z]=p[j],[X,Z]=p[(j+1)%p.length],L=hypot(X-x,Z-z)
  if(L<3.21)return
  const dx=(X-x)/L,dz=(Z-z)/L
  // These dimensions mirror the split-level and craftsman porch generator.
  for(let i=0;i<p.length;i++){
    const [a,b]=p[i],[c,d]=p[(i+1)%p.length]
    area+=(a*d-b*c)*.5
  }
  const split=row[0]<554&&area>125&&(west+east>1800||south+north>2600||west+east< -2100)&&seed%4===0
  const extent=min(L,split?2.31:L>8&&seed%3!==1&&driveway===null?min(L-.4,8.2):seed%3===1?2.47:3.82)
  const left=max(.09,min(entry-extent*.5,L-extent-.11))
  const right=min(L-.08,left+extent)
  const depth=extent>4.2?1.83:extent>2.8?1.42:1.07
  return {x,z,dx,dz,L,id,entry,driveway,width,left,right,depth,seed}
}

export function makeYards(scene,terrain,houses,low){
  const {ground,surface,blocked,frontage}=terrain
  const beds=leafMat(scene,true),canopy=leafMat(scene,false)
  const shade=new B.StandardMaterial('Front yards · mulch and dappled shade',scene)
  shade.specularColor=B.Color3.Black()
  shade.backFaceCulling=false;shade.disableLighting=true;shade.emissiveColor=B.Color3.White()
  shade.transparencyMode=B.Material.MATERIAL_ALPHABLEND
  shade.disableDepthWrite=true
  const lots=new Map(),reserved=new Map(),special=new Map(),live=new Map()
  function bins(map,x,z,u,v,data){
    for(let i=floor(x/96);i<=floor(u/96);i++)
     for(let j=floor(z/96);j<=floor(v/96);j++)add(map,i*2048+j,data)
  }
  // Defer authored public land, parking, paths and sport fields to the
  // corresponding neighborhood modules. Keep the city square untouched.
  for(const [tag,p] of terrain.covers||[]){
    if(!['parking','retail','swimming_pool','pitch','track','playground','park','cemetery','apron','aerodrome'].includes(tag))continue
    let w=Infinity,e=-Infinity,s=Infinity,n=-Infinity
    for(const [x,z] of p[0]){w=min(w,x);e=max(e,x);s=min(s,z);n=max(n,z)}
    bins(special,w,s,e,n,{w,e,s,n,p})
  }
  for(let id=0;id<terrain.houses.length;id++){
    if(removed.has(id))continue
    const lot=front(terrain.houses[id],id)
    if(!lot)continue
    const {x,z,dx,dz,L,entry}=lot
    const u=x+dx*entry,v=z+dz*entry
    // A second index covers the entire porch, including end posts, so that
    // neighboring fronts on corners also leave its step and landing clear.
    const X=x+dx*L,Z=z+dz*L
    bins(reserved,min(x,X)-5.5,min(z,Z)-5.5,max(x,X)+5.5,max(z,Z)+5.5,lot)
    add(lots,key(u,v),lot)
  }
  function free(x,z,r){
    if(houses.blocked(x,z,r+.07)||blocked(x,z,r*.68+.035))return false
    const k=key(x,z)
    for(const q of special.get(k)||[]){
      if(q.w<=x&&q.e>=x&&q.s<=z&&q.n>=z&&inside(x,z,q.p))return false
    }
    for(const p of reserved.get(k)||[]){
      const X=x-p.x,Z=z-p.z
      const f=X*p.dz-Z*p.dx
      if(f>p.depth+1.11+r||f< -r)continue
      const side=X*p.dx+Z*p.dz
      if(abs(side-p.entry)<.83+r||f<p.depth+r+.07&&side>p.left-r-.06&&side<p.right+r+.06)return false
    }
    // Use exactly the skewed aprons the terrain painter selected, including
    // an approach from another lot and the flare at a garage curb cut.
    for(const a of frontage?.paintCells?.get(k)||[]){
      const X=x-a.x,Z=z-a.z,t=X*a.dx+Z*a.dz
      if(t< -r||t>a.D+r)continue
      const margin=a.drive&&t>a.D-1.9?.81:.14
      if(abs(X*a.dz-Z*a.dx)<a.w*.5+r+margin)return false
    }
    if(surface(x,z)!=='grass')return false
    // Circumscribe each plant with a square. This also clears the concrete
    // sidewalk even when the house and street have different bearings.
    const d=r+.16
    return surface(x+d,z-d)==='grass'&&surface(x+d,z+d)==='grass'&&
           surface(x-d,z+d)==='grass'&&surface(x-d,z-d)==='grass'
  }
  function gardenTile(list){
    if(!list)return []
    const plants=new Batch(),trees=new Batch(),shadows=new Batch()
    function basin(x,z,r,opacity=.68,wide=1,hue=false){
      const n=low?7:10,base=shadows.positions.length/3
      function point(u,v,alpha){
        shadows.positions.push(u,ground(u,v)+.026,v)
        shadows.normals.push(0,1,0);shadows.uvs.push(0,0)
        if(hue)shadows.colors.push(.213,.128,.086,alpha)
        else shadows.colors.push(.067,.087,.084,alpha)
      }
      point(x,z,opacity)
      for(let j=0;j<n;j++){
        const a=j*PI*2/n
        point(x+cos(a)*r*wide,z+sin(a)*r,0)
        shadows.indices.push(base,base+j+1,base+1+(j+1)%n)
      }
    }
    for(const lot of list){
      const {x,z,dx,dz,L,id,entry,driveway,width,depth,seed}=lot
      let state=Math.imul(id+7991,2246822519)>>>0
      const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
      const field=districtHeights[id]?null:groundsFor(id)
      // Keep structures with unconfirmed agricultural/utility use open at
      // the apron. Specialty public buildings retain their original gardens.
      if(field&&field.kind>=1&&field.kind<=4)continue
      const style=!field?seed%11:field.paving>.62?7:field.trees>4?8:field.open>.55?9:
        field.green>.54?(field.kind===7?6:seed%2?3:4):seed%11
      const axis=Math.atan2(dz,dx)
      const at=(q,f)=>[x+dx*q+dz*f,z+dz*q-dx*f]
      const walkway=(q,r)=>abs(q-entry)<r+.75||driveway!=null&&abs(q-driveway)<width/2+r+.15
      const accepted=[]
      function plant(q,f,w,h,t,k=.93){
        if(field){
          const patch=lawnCell(field,q,f,L)
          if(patch===3)return
          if(patch===2){t=t===3?0:t;k*=.84;h*=.95}
          if(patch===1&&field.green>.32)k=min(1,k*1.06)
          if(field.spacing<11)w*=.9
        }
        const r=w*.51
        if(q<r-.1||q>L-r+.1||walkway(q,r))return
        for(const [u,v,s] of accepted)if((u-q)**2+(v-f)**2<((s+r)*.68)**2)return
        const [X,Z]=at(q,f)
        if(!free(X,Z,r))return
        const angle=axis+.15*sin(q*11)
        const y=ground(X,Z)-h*[.196,.14,.073,.082][t]-.035
        const count=low?2:3
        for(let j=0;j<count;j++){
          plants.card(X,y,Z,w*(1-.045*j),h*(1-.04*j),angle+j*PI/count,t,k)
        }
        basin(X+.068*h,Z+.033*h,w*.7,.84,1.08,true)
        accepted.push([q,f,r])
      }
      if(surveyGarden(id,plant))continue
      // Border shrubs, clumps of switchgrass and flowers by the steps.
      // Leave a share of the lawns open and vary both height and spacing.
      if(field&&field.kind===8&&field.green>.25&&field.depth>17){
        // A loose grass border follows the more vegetated side, leaving
        // the mapped grass, walkway, neighboring parcel and drive tests intact.
        const side=field.bias>0?-1:1
        for(let k=0;k<4;k++){
          const q=L*.5+side*(L*.43-.75-rand()*.5)
          const run=2.9+k*1.21
          if(lawnCell(field,q,run,L)!==3)plant(q,run,.66+rand()*.38,.65+rand()*.44,k%2?1:3,.88)
        }
      }
      if(style!==7){
        const shrub=style===5||style===9?3:style===3?2:0
        const w=(style===1?1.58:style===3?1.03:1.38)*(.88+.19*rand())
        const n=min(16,max(2,Math.round(L/(w*(style===8?1.87:.99)))))
        const tint=.76+rand()*.23
        for(let i=0;i<n;i++){
          const q=(i+.5)*L/n
          const height=w*(shrub===0?.92:shrub===3?.71:.78)*(.91+.19*rand())
          plant(q,1.09+rand()*.17,w,height,shrub,tint)
        }
        for(const sign of [-1,1]){
          const t=style===4||style===1?1:style===2||style===6?2:style===9?0:3
          const q=entry+sign*(1.26+rand()*.22)
          plant(q,depth+.68,1.01,.63+rand()*.27,t)
          if(style===2||style===4||style===5||style===6){
            plant(q+sign*.81,depth+.47,.79,.46+rand()*.16,style===6?2:1)
            plant(q,depth+1.37,.79,.58,t)
          }
        }
      }
      // Small ornamentals supplement the mapped mature trees, with lawn
      // clearance for the full crown and contact shade under the root.
      if((!field||field.trees<3&&field.paving<.49&&field.depth>10)&&
         (style===0||style===3||style===6||style===7||style===8||style===10)){
        const h=3.08+rand()*1.81,w=h*(.708+rand()*.153),r=w*.52
        const t=style===3||style===8?3:style===0?0:2
        const side=field&&abs(field.bias)>13?(field.bias>0?-1:1):seed%2?1:-1
        for(const s of [side,-side]){
          const q=s===1?L-r-.29:r+.29,f=4.3+rand()*1.55
          if(q<r||q>L-r||walkway(q,r))continue
          if(field){
            const patch=lawnCell(field,q,f,L)
            if(patch===3||patch===0&&field.green<.2)continue
          }
          const [X,Z]=at(q,f)
          if(!free(X,Z,r))continue
          const y=ground(X,Z)-.075
          for(let j=0;j<3;j++)trees.card(X,y,Z,w*(1-.03*j),h*(1-.019*j),axis+j*PI/3,t,.9)
          basin(X,Z,1.02,.86,1.03,true)
          basin(X+.34*h,Z+.245*h,r*1.12,.67,1.18)
          if(style===3||style===8)for(const off of [-.48,.47])plant(q+off,f+.47,.71,.44,2,.85)
          break
        }
      }
    }
    const a=plants.build(scene,beds,'Canton · front garden borders')
    const b=trees.build(scene,canopy,'Canton · ornamental trees')
    const c=shadows.build(scene,shade,'Canton · yard contact shade')
    if(c)c.hasVertexAlpha=true
    return [a,b,c].filter(Boolean)
  }
  const range=low?73:101
  let px=Infinity,pz=Infinity
  function update(x,z){
    if((x-px)**2+(z-pz)**2<25)return
    px=x;pz=z
    const keys=new Set()
    for(let i=floor((x-range-18)/96);i<=floor((x+range+18)/96);i++)
    for(let j=floor((z-range-18)/96);j<=floor((z+range+18)/96);j++){
      const k=i*2048+j
      if(!lots.has(k))continue
      const d=hypot(max(0,abs(x-(i+.5)*96)-48),max(0,abs(z-(j+.5)*96)-48))
      if(d>range+(live.has(k)?18:0))continue
      if(!live.has(k)){
        const jobs=scene.metadata?.jobs,make=()=>{live.set(k,gardenTile(lots.get(k)))}
        if(!jobs)make()
        else live.set(k,{cancel:jobs.add(i*96+48,j*96+48,85,make)})
      }
      keys.add(k)
    }
    for(const [k,rows] of live)if(!keys.has(k)){
      if(rows.cancel)rows.cancel()
      else for(const m of rows)m.dispose()
      live.delete(k)
    }
  }
  return update
}
