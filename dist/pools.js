// Small backyard water surfaces from fit-pools.py. Separate collision and
// draw indexes keep distant water physical without keeping its meshes alive.
import {poolSites} from './pool-sites.js'
import {Batch} from './ecology.js'
import {angles} from './journal.js'

const {sin,cos,abs,PI,min,max,hypot,floor}=Math
const cell=(x,z)=>floor(x/96)*2048+floor(z/96)
function insert(index,key,p){
  if(!index.has(key))index.set(key,[])
  index.get(key).push(p)
}
// Visual checks of the source tiles. Use location keys, not order-dependent
// detection indices. Drop fragments seen through trees. Rounded long basins
// use an oval instead of the generic rectangular approximation.
const obscured=new Set(['-530/43429','-2051/33472','-12592/8238','15477/7973',
                        '52286/15521','7317/6622','24061/4','-5064/-7744'])
const ellipses=new Set(['3194/27841','3076/27435','-3516/24385','-3888/15836',
  '929/19684','-13856/10815','-12688/7740','-8016/8081','-7329/7919',
  '-11506/6966','-1766/12246','33929/12016','4422/5958','4675/5679','8207/36',
  '19162/4414','19698/1524','37997/4042','40995/810','-2190/-7177','2001/-9487',
  '8978/-2580','3319/-12853','803/-19277','29572/-11790','7540/-40879'])
function check(terrain,houses,raw){
  const [X,Z,A,B,angle]=raw
  const x=X/10,z=Z/10,a=A/10,b=B/10||a,round=B===0
  const key=X+'/'+Z
  if(obscured.has(key))return
  const oval=!round&&ellipses.has(key)
  const cosA=cos(angle*.01),sinA=sin(angle*.01)
  const span=(round||oval?a:hypot(a,b))+.26
  if(houses.blocked(x,z,span+.34)||terrain.blocked(x,z,span+.18))return
  if(angles.some(p=>hypot(p.x-x,p.z-z)<span+2.2))return
  let lo=terrain.ground(x,z),hi=lo
  if(terrain.surface(x,z)!=='grass')return
  for(let i=0;i<20;i++){
    const c=cos(i*PI/10),s=sin(i*PI/10)
    const R=round?span+.42:oval?1/hypot(c/a,s/b)+.62:min(a/abs(c),b/abs(s))+.62
    const u=x+R*(c*cosA-s*sinA),v=z+R*(c*sinA+s*cosA)
    if(terrain.surface(u,v)!=='grass')return
    const h=terrain.ground(u,v)
    hi=max(hi,h);lo=min(lo,h)
  }
  if(hi-lo>(round?.91:.52))return
  return {x,z,a,b,cosA,sinA,round,oval,span,hi,lo}
}

export function makePools(scene,terrain,low,houses){
  const B=BABYLON,grid=new Map(),cells=new Map(),live=new Map(),sites=[]
  for(const raw of poolSites){
    const p=check(terrain,houses,raw)
    if(!p||sites.some(q=>hypot(p.x-q.x,p.z-q.z)<p.span+q.span+.4))continue
    sites.push(p)
    insert(cells,cell(p.x,p.z),p)
    const r=p.span+3
    for(let i=floor((p.x-r)/96);i<=floor((p.x+r)/96);i++)
      for(let j=floor((p.z-r)/96);j<=floor((p.z+r)/96);j++)insert(grid,i*2048+j,p)
  }
  function blocked(x,z,r=.35){
    const rows=r>3?sites:grid.get(cell(x,z))
    if(!rows)return false
    for(const p of rows){
      const X=x-p.x,Z=z-p.z
      if(p.round){
        if(X*X+Z*Z<(p.a+.18+r)**2)return true
      }else if(p.oval){
        const u=(X*p.cosA+Z*p.sinA)/(p.a+.25+r)
        const v=(Z*p.cosA-X*p.sinA)/(p.b+.25+r)
        if(u*u+v*v<=1)return true
      }else{
        const u=max(0,abs(X*p.cosA+Z*p.sinA)-p.a-.23)
        const v=max(0,abs(Z*p.cosA-X*p.sinA)-p.b-.23)
        if(u*u+v*v<=r*r)return true
      }
    }
    return false
  }
  let metal,water
  function makeTile(rows){
    if(!metal){
      metal=new B.StandardMaterial('Swimming pools · enamel and coping',scene)
      metal.backFaceCulling=false;metal.maxSimultaneousLights=2
      metal.specularColor=new B.Color3(.12,.13,.15)
      water=new B.StandardMaterial('Swimming pools · sky and water',scene)
      water.backFaceCulling=false;water.maxSimultaneousLights=2
      water.specularColor=new B.Color3(.77,.86,.94)
      water.specularPower=54
      water.emissiveColor=new B.Color3(.49,.55,.64)
      const sky=water.emissiveFresnelParameters=new B.FresnelParameters()
      sky.leftColor=new B.Color3(.56,.76,.91)
      sky.rightColor=new B.Color3(.008,.072,.10)
      sky.power=3.7;sky.bias=.015
    }
    const shell=new Batch(),fill=new Batch()
    for(const p of rows)drawPool(p,shell,fill,low)
    return [shell.build(scene,metal,'Yard pools · coping and panels'),
            fill.build(scene,water,'Yard pools · water')]
  }
  let oldX=Infinity,oldZ=Infinity
  function update(x,z){
    if((x-oldX)**2+(z-oldZ)**2<64)return
    oldX=x;oldZ=z
    const range=low?100:165
    const keys=new Set()
    for(let i=floor((x-range-18)/96);i<=floor((x+range+18)/96);i++)
    for(let j=floor((z-range-18)/96);j<=floor((z+range+18)/96);j++){
      const k=i*2048+j
      if(!cells.has(k))continue
      if(hypot(max(0,abs(x-(i+.5)*96)-48),max(0,abs(z-(j+.5)*96)-48))>range+(live.has(k)?18:0))continue
      keys.add(k)
      if(!live.has(k))live.set(k,makeTile(cells.get(k)))
    }
    for(const [k,pair] of live)if(!keys.has(k)){
      for(const m of pair)m.dispose()
      live.delete(k)
    }
  }
  return {update,blocked,sites}
}

function drawPool(p,shell,fill,low){
  const {x,z,a,b,cosA,sinA,hi,lo}=p,round=p.round||p.oval
  const top=hi+(round?1.17:.15),line=top-.125
  const n=round?(low?20:32):(low?12:20)
  function pos(i,pad=0){
    const k=n/4,q=floor(i/k),t=round?i*2*PI/n:q*PI/2+(i%k)*PI/(2*(k-1))
    const u=round?(a+pad)*cos(t):(q===0||q===3?1:-1)*(a-.36)+(.36+pad)*cos(t)
    const v=round?(b+pad)*sin(t):(q<2?1:-1)*(b-.36)+(.36+pad)*sin(t)
    return [u*cosA-v*sinA,u*sinA+v*cosA]
  }
  function vertex(batch,u,y,v,r,g,b,nx=0,ny=1,nz=0){
    batch.positions.push(x+u,y,z+v)
    batch.colors.push(r,g,b,1);batch.uvs.push(0,0)
    batch.normals.push(nx,ny,nz)
  }
  function band(from,h,to,H,tint,edge=false){
    for(let i=0;i<n;i++){
      const j=(i+1)%n,r=pos(i,from),s=pos(j,from),u=pos(j,to),v=pos(i,to)
      const len=hypot(s[0]-r[0],s[1]-r[1])||1
      const nx=edge?(s[1]-r[1])/len:0,nz=edge?(r[0]-s[0])/len:0
      const f=round&&edge?.89+.105*(i%2):1
      for(const [pt,y] of [[r,h],[s,h],[u,H],[v,H]]){
        const m=f*(y<line?.76:1)
        vertex(shell,pt[0],y,pt[1],m*tint[0],m*tint[1],m*tint[2],nx,edge?0:1,nz)
      }
      shell.face()
    }
  }
  const rim=round?.18:.26
  band(rim-.04,lo-.10,rim-.04,top-.085,round?[.69,.77,.80]:[.55,.54,.49],true)
  band(rim,top-.09,rim,top,[.82,.84,.83],true)
  band(0,top,rim,top,[.95,.95,.91])
  band(0,line-.02,0,top,[.38,.62,.69],true)
  if(round&&!low)band(rim-.029,hi+.04,rim-.029,hi+.13,[.43,.50,.53],true)
  if(round&&!low){
    // Rolled metal buttresses sit outside the side wall, below the lip.
    for(let i=0;i<n;i+=2){
      const [u,v]=pos(i,rim-.007),[r,s]=pos((i+1)%n,rim)
      const d=hypot(r-u,s-v),du=.052*(r-u)/d,dv=.052*(s-v)/d
      for(const [off,y] of [[-1,hi+.06],[1,hi+.06],[1,top-.075],[-1,top-.075]])
        vertex(shell,u+off*du,y,v+off*dv,.83,.85,.84,dv/.052,0,-du/.052)
      shell.face()
    }
  }
  const base=fill.positions.length/3
  vertex(fill,0,line,0,.035,.53,.72)
  for(let j=1;j<=(low?2:3);j++){
    const rad=j/(low?2:3),s=fill.positions.length/3
    for(let i=0;i<n;i++){
      const [u,v]=pos(i)
      const nx=.064*sin(3.4*u+1.5*v+j+x),nz=.053*cos(6.1*v+1.3*u+j+z)
      const tone=.95+.075*sin(i*7.1+j)
      vertex(fill,rad*u,line,rad*v,tone*.07,tone*(.56+.14*rad),tone*(.73+.12*rad),nx,.997,nz)
      const q=s+(i+1)%n
      if(j===1)fill.indices.push(base,s+i,q)
      else fill.indices.push(s+i-n,s+i,q,s+i-n,q,q-n)
    }
  }
}
