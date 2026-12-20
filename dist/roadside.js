import {addSideDrives,apronSampler,openLawn} from './drive-access.js'
import {surveyEdge} from './frontages.js'
import {removed} from './reconcile.js'
import {getAccess} from './buildings.js'
import {frontagePaint,signalNodes,split,seed,key,half,add,bins,signalAt,stopAt,laneOffset,turnPocket,squareParking} from './pavement.js'
export {signalAt,stopAt,laneOffset,turnPocket,squareParking}
const {abs,cos,sin,min,max,sqrt,floor,hypot,PI}=Math
function lanes(graph){
  const roads=new Map()
  for(const e of Object.values(graph.edges)){
    if(!e.playable||!e.name||(e.class!=='local'&&e.class!=='secondary'))continue
    for(let i=1;i<e.xz.length;i++){
      const [x,z]=e.xz[i-1],[u,v]=e.xz[i],d=hypot(u-x,v-z)
      if(d<.04)continue
      const seg={x,z,dx:(u-x)/d,dz:(v-z)/d,d,w:half(e),e}
      bins(x,z,u,v,38,k=>add(roads,k,seg))
    }
  }
  return roads
}
// Project each actual doorway/garage axis to the closest road facing that wall.
// Exclude lots whose approach would cut another building, water or a tree.
export function makeFrontage(graph,rows,blocked){
  const roads=lanes(graph), access=[], occupied=new Map(), paintCells=new Map(), boxes=[]
  for(let id=0;id<rows.length;id++){
    if(removed.has(id))continue
    const a=rows[id],front=surveyEdge(id,a[1]),p=[]
    let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity
    for(let i=2;i<a.length;i+=2){
      const x=a[i]/100,z=a[i+1]/100
      west=min(west,x);east=max(east,x);south=min(south,z);north=max(north,z)
      p.push([x,z])
    }
    const h={west,east,south,north,p,id}
    bins(west,south,east,north,1,k=>add(occupied,k,h))
    if(abs(west+east)<320&&abs(south+north)<360)continue
    const area=p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-z*u},0)/2
    if((area>400&&id!==5205)||area<22||!p[front])continue
    const [u,v]=p[front],[a1,b1]=p[(front+1)%p.length],d=hypot(a1-u,b1-v)
    if(d<2.5)continue
    const {entry,driveway,width,extra=[],apron,walkWidth}=getAccess(p,front,id),dx=(a1-u)/d,dz=(b1-v)/d
    for(const [at,drive] of [[entry,false],[driveway,true],...extra]){
      if(!Number.isFinite(at)||(!drive&&openLawn(id,at)))continue
      access.push({x:u+dx*at,z:v+dz*at,nx:dz,nz:-dx,id,drive,width,apron,walkWidth})
    }
  }
  function empty(x,z,id,r){
    for(const h of occupied.get(key(x,z))||[]){
      if(h.id===id||x+r<h.west||z+r<h.south||x-r>h.east||z-r>h.north)continue
      let hit=false
      for(let i=0;i<h.p.length;i++){
        const [a,b]=h.p[i],[u,v]=h.p[(i+1)%h.p.length],dx=u-a,dz=v-b
        if((b>z)!==(v>z)&&x<a+dx*(z-b)/dz)hit=!hit
        const t=min(1,max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
        if((x-a-t*dx)**2+(z-b-t*dz)**2<r*r)return false
      }
      if(hit)return false
    }
    return !blocked(x,z,r*.6)
  }
  for(const {x,z,nx,nz,id,drive,width,apron,walkWidth} of access){
    let hit,score=Infinity
    for(const s of roads.get(key(x,z))||[]){
      const axis=(x-s.x)*s.dx+(z-s.z)*s.dz
      if(axis< -1||axis>s.d+1)continue
      const a=s.x+axis*s.dx-x,b=s.z+axis*s.dz-z,d=hypot(a,b)
      if(d<8||d>36||a*nx+b*nz<d*.72)continue
      const g=d*1.6-a*nx-b*nz
      if(g<score){score=g;hit=[a/d,b/d,d-s.w,s]}
    }
    if(!hit)continue
    const [dx,dz,D,s]=hit
    const walk=s.e.walk?.[s.dz*dx-s.dx*dz>0?1:0]
    const back=walk===-1?.06:walk>0?walk*.1+.53:1.98
    const tone=drive?apron?.[2]:undefined
    const w=drive?(apron?min(6.5,apron[3]/10):max(3.12,width+.14)):(walkWidth??1.12)
    let ok=true
    for(let at=1;at<D;at+=1.8)if(!empty(x+dx*at,z+dz*at,id,w*.48)){ok=false;break}
    if(!ok)continue
    const x1=x+dx*D,z1=z+dz*D
    if(hypot(x1-s.e.xz[0][0],z1-s.e.xz[0][1])<11||hypot(x1-s.e.xz.at(-1)[0],z1-s.e.xz.at(-1)[1])<11)continue
    const a={x,z,dx,dz,D,w,back,drive,asphalt:drive&&(tone==null?seed(id)%5<2:tone<3)}
    if(tone!=null){a.id=id;a.tone=tone}
    else if(!drive&&walkWidth)a.id=id
    // Open X-braced carport on West Vine. Continue the concrete to
    // the back posts along the actual building axis before the apron.
    if(id===2837&&drive){
      const q={...a,x:x-6.63*nx,z:z-6.63*nz,dx:nx,dz:nz,D:6.75}
      bins(q.x,q.z,x,z,w,k=>add(paintCells,k,q))
    }
    bins(x,z,x1,z1,w,k=>add(paintCells,k,a))
    if(!drive&&s.w<6&&D>4&&seed(id)%5<3){
      const shift=seed(id)%2?1.4:-1.4
      boxes.push({x:x1-dx*.68+dz*shift,z:z1-dz*.68-dx*shift,dx,dz,id})
    }
  }
  addSideDrives(paintCells,empty,roads,graph)
  return {boxes,paintCells,apronSurface:apronSampler(paintCells),...frontagePaint(graph,paintCells)}
}

// The entire town shares one atlas, including a separate strip of white for
// unlabeled geometry. Mipmaps and padded blade edges keep oblique text legible.
function enamel(scene,graph,low){
  const B=BABYLON,T=2048
  const tex=new B.DynamicTexture('Canton • wayfinding',T,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  const c=tex.getContext(),slots=new Map()
  const slot=(id,x,y,w,h)=>slots.set(id,[x/T,1-(y+h)/T,(x+w)/T,1-y/T])
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#12644c';c.fillRect(0,0,T,T)
  let i=0
  for(const name of new Set(Object.values(graph.edges).map(e=>e.name))){
    if(!name)continue
    const x=(i%8)*256,y=floor(i/8)*48
    i++
    c.fillStyle=i%2?'#105e4b':'#0e604d';c.fillRect(x,y,256,48)
    c.strokeStyle='#dcf2ec';c.lineWidth=1.7;c.strokeRect(x+5,y+4,246,40)
    c.fillStyle='#fafff8';c.font='bold 32px Arial, sans-serif'
    c.fillText(name,x+128,y+25,229);slot(name,x+2,y+1,252,46)
  }
  const white='#fefdf5'
  c.fillStyle='#ffffff';c.fillRect(0,1640,180,180);slot('_',48,1690,48,48)
  c.fillStyle='#c61d1d';c.fillRect(194,1640,176,176)
  c.strokeStyle=white;c.lineWidth=6;c.beginPath()
  for(let i=0;i<8;i++){const a=PI/8+i*PI/4;c.lineTo(282+cos(a)*84,1728+sin(a)*84)}
  c.closePath();c.stroke();c.font='bold 50px Arial, sans-serif'
  c.fillStyle=white;c.fillText('STOP',282,1731,132);slot('STOP',198,1644,168,168)
  for(let i=0;i<2;i++){
    const num=i?'78':'9',x=416+i*208,y=1648
    c.fillStyle='#171c20';c.fillRect(x-2,y-2,176,176)
    c.fillStyle=white;c.fillRect(x+3,y+3,166,166)
    c.fillStyle='#10171d';c.font='bold 28px Arial, sans-serif'
    c.fillText('ILLINOIS',x+86,y+26,146);c.fillRect(x+4,y+44,164,3)
    c.font='bold 127px Arial, sans-serif';c.fillText(num,x+86,y+112,146)
    slot(num,x,y,172,172)
  }
  // A local 8-by-16-foot electronic marquee stands at Main and Locust.
  // Dimensions from civicdigitaldisplays.com/canton-rt-9-locust-rt-78-main.
  const x=848,y=1648
  c.save();c.translate(x,y)
  c.fillStyle='#131a20';c.fillRect(-4,-4,680,382)
  const g=c.createLinearGradient(0,0,0,330)
  g.addColorStop(0,'#243f5d');g.addColorStop(1,'#d88862')
  c.fillStyle=g;c.fillRect(10,10,652,300)
  c.fillStyle='#ffca71';c.beginPath();c.arc(517,198,87,0,PI*2);c.fill()
  c.fillStyle='#152433'
  for(let i=0;i<22;i++){
    const h=38+seed(i*122)%65
    c.fillRect(10+i*29.6,310-h,30,h)
  }
  c.fillRect(430,171,5,117);c.fillRect(475,171,5,117)
  c.beginPath();c.ellipse(455,169,40,30,0,0,PI*2);c.fill()
  c.fillStyle='#ffe7aa';c.font='bold 30px Georgia, serif'
  c.fillText('W E L C O M E   T O',231,60,370)
  c.font='bold 104px Georgia, serif';c.fillStyle=white
  c.fillText('Canton',231,134,390)
  c.fillStyle='rgba(4,15,21,.26)'
  for(let row=10;row<310;row+=4)c.fillRect(10,row,652,1)
  c.font='bold 25px Arial, sans-serif';c.fillStyle='#c5ad80'
  c.fillText('C A N T O N     •     I L L I N O I S',336,344)
  c.restore();slot('board',x,y,672,372)
  tex.update(true);tex.anisotropicFilteringLevel=low?2:6
  const mat=new B.StandardMaterial('Canton • streetside',scene)
  mat.diffuseTexture=tex;mat.specularColor=new B.Color3(.065,.067,.07)
  mat.emissiveColor=new B.Color3(.085,.085,.085);mat.maxSimultaneousLights=2
  const led=new B.StandardMaterial('Signal LED arrays',scene)
  led.disableLighting=true;led.emissiveColor=B.Color3.White()
  return {mat,slots,led}
}
const steel=0x979da1,silver=0xc4c9c7,dark=0x20272a,black=0x12171a,gold=0xd69a2f,wood=0x76523a
function batch(scene,art,low){
  const B=BABYLON
  const data={positions:[],indices:[],colors:[],uvs:[]}
  const led={positions:[],indices:[],colors:[]},lamps=[]
  const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255,1]
  // Positive winding faces the approaching driver in Babylon's left-handed space.
  function face(a,b,c,d,color=0xffffff,tile='_'){
    const i=data.positions.length/3,h=rgb(color)
    data.positions.push(...a,...b,...c,...d);data.colors.push(...h,...h,...h,...h)
    data.indices.push(i,i+1,i+2,i,i+2,i+3)
    const [l,v,r,t]=art.slots.get(tile)||art.slots.get('_')
    data.uvs.push(l,v,r,v,r,t,l,t)
  }
  // Right, up, toward observer. Local width basis and forward basis are orthogonal.
  function basis(x,y,z,dx=1,dz=0){
    return (u,h,f=0)=>[x+u*dx+f*dz,y+h,z+u*dz-f*dx]
  }
  function box(p,u,h,f,w,H,D,col,front=null,back=null){
    const a=u-w/2,b=u+w/2,c=h-H/2,d=h+H/2,e=f-D/2,g=f+D/2
    const A=p(a,c,g),B=p(b,c,g),C=p(b,d,g),D1=p(a,d,g)
    const E=p(a,c,e),F=p(b,c,e),G=p(b,d,e),H1=p(a,d,e)
    face(A,B,C,D1,front?0xffffff:col,front||'_')
    face(F,E,H1,G,back?0xffffff:col,back||'_')
    face(E,A,D1,H1,col);face(B,F,G,C,col);face(D1,C,G,H1,col)
    face(E,F,B,A,col)
  }
  function pole(x,y,z,bottom,top,r0,r1,color,n=low?5:7){
    let a=[x+r0,y+bottom,z],b=[x+r1,y+top,z]
    for(let i=1;i<=n;i++){
      const s=sin(i*PI*2/n),c=cos(i*PI*2/n)
      const d=[x+r0*c,y+bottom,z+r0*s],e=[x+r1*c,y+top,z+r1*s]
      face(a,d,e,b,color);a=d;b=e
    }
  }
  function blade(x,y,z,dx,dz,name){
    const w=max(1.54,min(2.75,.48+name.length*.138))
    box(basis(x,y,z,dx,dz),0,0,0,w,.332,.047,0x748582,name,name)
  }
  function blades(q){
    pole(q.x,q.y,q.z,-.1,2.71,.054,.041,0x798386)
    blade(q.x,q.y+2.27,q.z,q.a.dx,q.a.dz,q.a.name)
    blade(q.x,q.y+2.635,q.z,q.b.dx,q.b.dz,q.b.name)
  }
  function stop(q){
    const p=basis(q.x,q.y,q.z,q.dz,-q.dx)
    box(p,0,1.19,0,.069,2.55,.053,steel)
    const center=[p(0,2.17,.062),p(0,2.17,.03)],color=rgb(0xffffff)
    const [l,v,r,t]=art.slots.get('STOP')
    for(let side=0;side<2;side++){
      let n=data.positions.length/3
      data.positions.push(...center[side]);data.colors.push(...(side?rgb(0x949997):color))
      const white=art.slots.get('_')
      if(side)data.uvs.push(white[0],white[1]);else data.uvs.push((l+r)/2,(v+t)/2)
      for(let i=0;i<=8;i++){
        const a=PI/8+i*PI/4,u=cos(a),h=sin(a)
        data.positions.push(...p(u*.49,2.17+h*.49,side?.03:.062))
        data.colors.push(...(side?rgb(0x949997):color))
        if(side)data.uvs.push(white[0],white[1]);else data.uvs.push((l+r)/2+(r-l)*u*.54,(v+t)/2+(t-v)*h*.54)
        if(i)data.indices.push(n,n+i+side,n+i+1-side)
      }
    }
  }
  function route(q){
    const p=basis(q.x,q.y,q.z,q.dz,-q.dx)
    box(p,0,1.26,0,.084,2.6,.053,steel)
    for(let i=0;i<q.numbers.length;i++)box(p,0,2.48-i*.88,.052,.84,.84,.045,0x777c7f,q.numbers[i])
  }
  function lamp(p,u,h,id,dx,dz){
    box(p,u,h,0,.615,1.47,.3,black)
    box(p,u,h,.165,.5,1.35,.14,gold)
    box(p,u,h,.25,.444,1.3,.065,dark)
    for(let i=0;i<3;i++){
      const y=h+.419-i*.419
      box(p,u,y+.167,.366,.355,.049,.23,black)
      const n=led.positions.length/3
      for(let j=0;j<12;j++){
        const a=j*PI/6
        led.positions.push(...p(u+cos(a)*.149,y+sin(a)*.149,.29));led.colors.push(0,0,0,1)
        if(j>1)led.indices.push(n,n+j-1,n+j)
      }
      lamps.push({n,id,dx,dz,i,state:null})
    }
  }
  function signal(q){
    // 18 ft of clearance below the hanging signal housing.
    const {x,y,z,dx,dz,id,len,cross}=q
    const p=basis(x,y,z,dz,-dx)
    pole(x,y,z,-.08,.66,.298,.29,0xa8a79f,8)
    pole(x,y,z,.64,.82,.223,.21,steel,8)
    pole(x,y,z,.8,7.03,.147,.082,silver,8)
    pole(x,y,z,6.92,7.08,.122,.06,steel,8)
    box(p,-len/2,6.52,0,len,.165,.16,silver)
    box(p,-len*.54,6.32,.04,2.59,.5,.08,steel,cross,cross)
    lamp(p,-len+.35,6.28,id,dx,dz)
    lamp(p,0,4.02,id,dx,dz)
    box(p,0,1.28,.16,.14,.257,.09,gold)
    box(p,0,1.28,.219,.088,.087,.035,black)
    if(!low){
      box(p,0,2.51,.2,.48,.51,.233,black)
      box(p,0,2.51,.33,.166,.19,.03,0xe08c4f)
      for(let k=0;k<4;k++)box(p,(k-1.5)*.044,2.62,.33,.028,.14-k*.007,.03,0xe08c4f)
    }
  }
  function billboard({x,y,z}){
    for(let i=0;i<3;i++){
      const a=PI/6+i*2*PI/3,dx=cos(a),dz=sin(a)
      const p=basis(x,y,z,dx,dz)
      box(p,0,6.1,1.43,4.96,2.76,.157,dark,'board')
      box(p,0,4.66,1.43,5,.13,.235,black)
      box(p,0,7.55,1.43,5,.124,.235,black)
      const [u,,v]=p(0,0,.947)
      pole(u,y,v,-.12,4.76,.17,.17,dark)
    }
  }
  function utility(q){
    const {x,y,z,dx,dz,id}=q
    const p=basis(x,y,z,dz,-dx)
    pole(x,y,z,-.22,9.31,.184,.103,id%3===0?0x805b44:0x68503e)
    box(p,0,8.91,0,2.14,.145,.158,wood)
    box(p,0,6.66,0,.52,.131,.134,0x353934)
    for(const d of [-.88,.88]){
      box(p,d,9.04,0,.121,.168,.121,0x586157)
      if(!low)box(p,d,9.06,0,.143,.056,.143,0xb4b9ab)
    }
    if(id%5===0){
      const [u,,v]=p(.362,0)
      pole(u,y,v,7.04,7.85,.261,.259,0x989c92)
      pole(u,y,v,7.85,7.902,.287,.286,0xbabeb5)
      pole(u,y,v,7.902,8.036,.061,.054,0x3b4d4a)
      box(p,.235,7.09,0,.55,.085,.085,steel)
    }else if(id%4===0){
      const s=q.side
      box(p,s*1.16,7.29,0,2.34,.086,.095,steel)
      box(p,s*2.28,7.24,0,.764,.18,.34,0x858c8b)
      box(p,s*2.28,7.12,0,.622,.089,.297,0xd8d9c6)
    }
    if(!q.next)return
    const b=q.next,span=hypot(b.x-x,b.z-z)
    const basis2=basis(b.x,b.y,b.z,b.dz,-b.dx)
    const count=low?4:7,shade=0x363539
    for(const [u,h] of (low?[[-.88,9.11],[.88,9.11]]:[[-.88,9.11],[.88,9.11],[0,6.68]])){
      const a1=p(u,h),b1=basis2(u,h)
      const point=(t,r)=>[a1[0]+(b1[0]-a1[0])*t,
        a1[1]+(b1[1]-a1[1])*t-4*t*(1-t)*min(1.34,span*(h>8?.017:.023))+r,
        a1[2]+(b1[2]-a1[2])*t]
      let a=point(0,0),d=point(0,.033)
      for(let i=1;i<=count;i++){
        const b=point(i/count,0),c=point(i/count,.033)
        face(a,b,c,d,shade);face(d,c,b,a,shade)
        if(!low){
          const a2=[a[0]+dz*.023,a[1],a[2]-dx*.023],b2=[b[0]+dz*.023,b[1],b[2]-dx*.023]
          face(a,a2,b2,b,shade);face(a,b,b2,a2,shade)
        }
        a=b;d=c
      }
    }
  }
  function mailbox({x,y,z,dx,dz,id}){
    const p=basis(x,y,z,-dz,dx),col=[0x424641,0x263840,0x755042,0xd9d7cb,0x404d42][id%5]
    box(p,0,.43,-.11,.108,1.05,.103,id%4?wood:0xd9d5c4)
    box(p,0,.92,0,.121,.106,.63,0x70513b)
    box(p,0,1.086,0,.257,.247,.567,col)
    box(p,0,1.23,0,.207,.058,.567,col)
    box(p,0,1.09,.29,.274,.247,.031,col)
    box(p,0,1.186,.318,.092,.024,.044,silver)
    if(!low||id%4===0){
      box(p,.141,1.082,.025,.023,.037,.238,0xc63f31)
      box(p,.141,1.125,-.073,.023,.107,.063,0xe04834)
    }
  }
  const build={mailbox,signal,utility,stop,route,billboard,blades}
  function mesh(a,mat,title,updatable=false){
    if(!a.positions.length)return null
    const m=new B.Mesh(title,scene),vd=new B.VertexData()
    Object.assign(vd,a);vd.normals=[]
    B.VertexData.ComputeNormals(a.positions,a.indices,vd.normals)
    vd.applyToMesh(m,updatable)
    m.material=mat;m.receiveShadows=!updatable;m.isPickable=false
    m.freezeWorldMatrix();m.metadata={caster:!updatable}
    return m
  }
  function finish(){
    const geo=mesh(data,art.mat,'Canton • street fixtures')
    const lights=mesh(led,art.led,'Canton • signals',true)
    const phases=['red','amber','green']
    const on=[[1.5,.071,.041],[1.35,.724,.055],[.037,1.22,.468]]
    const off=[[.205,.062,.048],[.149,.111,.047],[.028,.118,.102]]
    function tick(now){
      if(!lights)return
      let dirty=false
      for(const l of lamps){
        const lit=signalAt(l.id,l.dx,l.dz,now)===phases[l.i]
        if(l.state===lit)continue
        l.state=lit;dirty=true
        let k=l.n*4
        const color=(lit?on:off)[l.i]
        for(let j=0;j<12;j++,k+=4){
          led.colors[k]=color[0];led.colors[k+1]=color[1];led.colors[k+2]=color[2]
        }
      }
      if(dirty)lights.updateVerticesData(B.VertexBuffer.ColorKind,led.colors)
    }
    return {geo,tick,dispose(){geo?.dispose();lights?.dispose()}}
  }
  return {build:q=>build[q.kind](q),finish}
}

// Placement records are cheap. Vertex buffers live only while their 96 m
// cell is close to the player. Newly visible cells reuse the town atlas.
export function makeRoadside(scene,terrain,graph,houses,low){
  const art=enamel(scene,graph,low),live=new Map(),cells=new Map(),roads=lanes(graph)
  const {ground,surface}=terrain
  function clear(x,z,r){
    if(terrain.frontage?.apronSurface?.(x,z)||surface(x,z)==='asphalt'||terrain.blocked(x,z,r+.13)||houses.blocked(x,z,r+.31))return false
    if(x> -13&&x<16&&z> -37&&z<41)return false
    for(const q of cells.get(key(x,z))||[])if((q.x-x)**2+(q.z-z)**2<(q.r+r+.85)**2)return false
    return true
  }
  function put(kind,x,z,r,params={}){
    if(!clear(x,z,r))return null
    const q={kind,x,z,y:ground(x,z),r,...params}
    add(cells,key(x,z),q)
    return q
  }
  // Route 9/78 mast arms. The divided centre at Main has turn channels;
  // stay outside those and lengthen each arm to cover the appropriate lane.
  for(const [id,[a,b]] of Object.entries(signalNodes)){
    const [x,z]=graph.nodes[id]
    for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
      if(id==='45750420'&&dx===1)continue
      let cross=dx?a:b
      if(!dx&&dz===-1&&id!=='45750654'&&id!=='45750682'&&id!=='45750420')
        cross=id==='45750483'?'S Sycamore Ter':'W'+b.slice(1)
      const splitMain=id==='45750653'
      const w=dx?(id==='45750682'||id==='45750612'||id==='45750545'||id==='45750420'||id==='45750483'?5.2:6.3):id==='45750654'?5.2:6.3
      outer:for(const f of (splitMain?[12,15,18,20,22]:[8.5,10,11.5,14]))
        for(const d of (splitMain?[10.5,12,14.5,17,19,21]:[w+1.3,w+2.3,w+3.9])){
          const px=x+dx*f+dz*d,pz=z+dz*f-dx*d
          if(put('signal',px,pz,.225,{dx,dz,id,cross,len:d-(splitMain?3.3:2.25)}))break outer
        }
    }
  }
  put('billboard',-41.1,236.1,1.57)
  const arms=new Map()
  for(const e of Object.values(graph.edges)){
    if(!e.playable||!e.name||(e.class!=='local'&&e.class!=='secondary'))continue
    for(const id of [e.u,e.v]){
      const [x,z]=graph.nodes[id],[u,v]=id===e.u?e.xz[1]:e.xz.at(-2)
      const len=hypot(u-x,v-z)
      if(!len)continue
      const dx=(u-x)/len,dz=(v-z)/len,w=half(e)
      add(arms,id,{dx,dz,w,name:e.name})
      if(!stopAt(id,-dx,-dz)||e.length_m<17)continue
      for(const m of [10.48,11.37,12.31,13.9]){
        if(put('stop',x+dx*m-dz*(w+.66),z+dz*m+dx*(w+.66),.071,{dx:-dx,dz:-dz}))break
      }
    }
  }
  const posted=[]
  for(const [id,dirs] of arms){
    const [x,z]=graph.nodes[id]
    if((abs(x)<178&&abs(z)<185)||signalNodes[id]||split.has(id)||dirs.length<2)continue
    if(posted.some(p=>(x-p[0])**2+(z-p[1])**2<16**2))continue
    const tries=[]
    for(let i=0;i<dirs.length;i++)for(let j=i+1;j<dirs.length;j++){
      const a=dirs[i],b=dirs[j]
      if(a.name===b.name)continue
      const dot=a.dx*b.dx+a.dz*b.dz
      if(abs(dot)>.73)continue
      const d=1-dot*dot
      for(const s of [1,-1]){
        const m=(s*(b.w+1.33)-dot*s*(a.w+1.33))/d,n=(s*(a.w+1.33)-dot*s*(b.w+1.33))/d
        tries.push({a,b,u:m*a.dx+n*b.dx,v:m*a.dz+n*b.dz,priority:abs(dot)+(s===1?0:1)})
      }
    }
    for(const {a,b,u,v} of tries.sort((m,n)=>m.priority-n.priority)){
      if(put('blades',x+u,z+v,.104,{a,b})){posted.push([x,z]);break}
    }
  }
  // Confirmation markers on IL 9 and IL 78. Where the highways overlap,
  // give both numbers on one post.
  const markers=[
    [-3650,449,1,0,'9'],[-2255,442,-1,0,'9'],[-1502,224,1,0,'9'],[-931,211,-1,0,'9'],
    [-668,212,1,0,'9'],[-214,210,-1,0,'9'],[-132,210,1,0,'9'],
    [37,209,1,0,'9','78'],[169,208,-1,0,'9','78'],[316,209,1,0,'9','78'],[567,210,-1,0,'9','78'],
    [633,118,0,-1,'9','78'],[625,-20,0,1,'9','78'],[625,-267,0,-1,'9','78'],
    [625,-490,0,1,'9','78'],[625,-816,0,-1,'9','78'],[618,-1052,0,1,'9','78'],
    [775,-1142,1,0,'9'],[1150,-1140,-1,0,'9'],[1840,-1136,1,0,'9'],[3170,-1128,-1,0,'9'],
    [611,-1325,0,-1,'78'],[581,-1665,0,1,'78'],[491,-2210,0,-1,'78'],[479,-3380,0,1,'78'],
    [-22,299,0,1,'78'],[-18,604,0,-1,'78'],[-16,817,0,1,'78'],[-31,1176,0,-1,'78'],
    [-106,1530,0,1,'78'],[-110,2145,0,-1,'78'],[-110,2537,0,1,'78'],[-93,3104,0,-1,'78'],
    [-92,3640,0,1,'78'],[70,4400,0,-1,'78']
  ]
  for(const [x,z,vx,vz,...numbers] of markers){
    let nearest,distance=32
    for(const s of roads.get(key(x,z))||[]){
      if(s.e.class!=='secondary')continue
      const m=max(0,min(s.d,(x-s.x)*s.dx+(z-s.z)*s.dz))
      const a=s.x+s.dx*m,b=s.z+s.dz*m,d=hypot(a-x,b-z)
      if(d>=distance)continue
      const sign=Math.sign(s.dx*vx+s.dz*vz)
      if(!sign)continue
      nearest={a,b,dx:s.dx*sign,dz:s.dz*sign};distance=d
    }
    if(!nearest)continue
    const {a,b,dx,dz}=nearest
    for(const d of [7.19,8.7,9.8])if(put('route',a+dz*d,b-dx*d,.09,{dx,dz,numbers}))break
  }
  // Timber distribution lines are a scenic inference, using the aisle on a
  // consistent side of each road. Interrupt spans at tall structures or bends.
  for(const e of Object.values(graph.edges)){
    const w=half(e)
    if(!e.name||!e.playable||!['local','secondary'].includes(e.class)||e.length_m<64)continue
    if(e.class!=='secondary'&&seed(e.tlid)%4===0)continue
    const steps=max(1,Math.round((e.length_m-25)/43)),interval=(e.length_m-25)/steps
    let station=0,next=12.5,prev=null,side=null
    for(let i=1;i<e.xz.length;i++){
      const [a,b]=e.xz[i-1],[u,v]=e.xz[i],d=hypot(u-a,v-b)
      if(d<.01)continue
      const dx=(u-a)/d,dz=(v-b)/d
      if(side===null)side=abs(dx)>abs(dz)?Math.sign(dx):-Math.sign(dz)
      for(;next<=station+d;next+=interval){
        const x=a+dx*(next-station),z=b+dz*(next-station)
        if(abs(x)<160&&abs(z)<175){prev=null;continue}
        let q=null
        for(const gap of [2.74,1.64,3.46]){
          q=put('utility',x-dz*side*(w+gap),z+dx*side*(w+gap),.185,{dx,dz,side,id:seed(e.tlid+Math.round(next))})
          if(q)break
        }
        if(q&&prev&&q.dx*prev.dx+q.dz*prev.dz>.72&&
           !houses.blocked((q.x+prev.x)*.5,(q.z+prev.z)*.5,.65))prev.next=q
        prev=q
      }
      station+=d
    }
  }
  for(const box of terrain.frontage?.boxes||[]){
    const {x,z,...rest}=box
    put('mailbox',x,z,.197,rest)
  }
  const range=low?105:167
  let lastX=Infinity,lastZ=Infinity
  function update(x,z){
    const now=performance.now()/1000
    if((x-lastX)**2+(z-lastZ)**2>9**2){
      lastX=x;lastZ=z
      for(const [k,b] of live){
        if((max(abs(x-b.x)-48,0))**2+(max(abs(z-b.z)-48,0))**2>(range+34)**2){
          b.cancel?.();b.dispose?.();live.delete(k)
        }
      }
      for(let i=floor((x-range)/96);i<=floor((x+range)/96);i++){
        for(let j=floor((z-range)/96);j<=floor((z+range)/96);j++){
          const k=i*2048+j,X=i*96+48,Z=j*96+48
          if(live.has(k)||!cells.has(k)||max(abs(x-X)-48,0)**2+max(abs(z-Z)-48,0)**2>range*range)continue
          const jobs=scene.metadata?.jobs,cell=cells.get(k)
          let at=0,builder
          function step(){
            builder??=batch(scene,art,low)
            if(at<cell.length){
              const end=Math.min(cell.length,at+4)
              while(at<end)builder.build(cell[at++])
              return false
            }
            const b=builder.finish()
            b.x=X;b.z=Z;live.set(k,b)
          }
          if(jobs)live.set(k,{x:X,z:Z,cancel:jobs.add(X,Z,66,step)})
          else while(step()===false){}
        }
      }
    }
    for(const b of live.values()){
      if(b.geo)b.geo.metadata.caster=abs(x-b.x)<110&&abs(z-b.z)<110
      b.tick?.(now)
    }
  }
  update.blocked=(x,z,r=.3)=>{
    for(let i=floor((x-r-1.6)/96);i<=floor((x+r+1.6)/96);i++)
      for(let j=floor((z-r-1.6)/96);j<=floor((z+r+1.6)/96);j++)
        for(const q of cells.get(i*2048+j)||[])
          if((x-q.x)**2+(z-q.z)**2<(r+q.r)**2)return true
    return false
  }
  return update
}
