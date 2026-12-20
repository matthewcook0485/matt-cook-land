// Evidence-based residential architecture. Left/right are from the street.
// Registry slots are actual footprint IDs, never pseudo-random style keys.
// Front observation string codes: w single, ww pair, www triple, p picture,
// bay projected, d door, g garage, - blank. Supports measured fractional
// centers frontAt/upperAt and explicit wall edge overrides in exteriors.js.
// Unobserved dimensions (floor heights, reveals, setbacks, jamb sizes) are
// modeled, as are returns and rear walls where only a front photo exists.
import {exteriors} from './exteriors.js'
const {min,max,abs,hypot,sin,cos,PI}=Math
// Position measured openings along a photographic elevation. Coordinates
// are fractions of the wall span. Width overrides below are in meters.
const placement={
  2837:[[.157,.504,.832],[1.77,1,1.84]],2454:[[.24,.589,.796],[0,1.03,1.37]],
  5498:[[.242,.526,.872],[2.48,1.12,1.4]],457:[[.126,.336,.434,.582,.829]],
  7154:[[.242,.608,.841],[3.54,1.01,1.24]],242:[[.09,.226,.362,.498,.634,.77,.906]],
  1684:[[.14,.393,.727,.91]],508:[[.158,.424,.706,.897]],
  3783:[[.162,.52,.812]],2103:[[.216,.462,.786]],2414:[[.175,.497,.842]],
  4144:[[.281,.713]],3309:[[.184,.479,.787]],763:[[.18,.64,.847]],
  1094:[[.264,.548,.824]],902:[[.265,.749]],6170:[[.23,.502,.791]],
  6940:[[.153,.377,.577,.829],[3.78,1.47,1.08,2.21]],
  6826:[[.132,.31,.503,.731,.894],[2.95,.92,2.13,1.08,1.0]],
  37:[[.105,.311,.488,.691,.891],[2.25,1.12,2.69,3.83,3.83]],
  2692:[[.1,.276,.459,.673,.876],[2.87,1.08,2.52,3.91,3.92]],
  150:[[.146,.326,.552,.787]],3735:[[.182,.489,.696,.888]]
}
const garageEdges={6746:2,3328:4,5143:4}
const walnutRow=[[-651.43,-644.10],[-642.90,-636.00],[-634.8,-627.38]]
// Bays on these shared townhouses sit behind the central double garage.
function layout(id,r,a,b){
  if([2398,4010,1265,2038,397,3798,2460].includes(id)){
    const limits={
      2398:[-7,-2.3,17.9,-2.7],4010:[-7,-2.2,18.3,-3],1265:[-7.1,-2.3,18.1,-2.9],
      2038:[-6.8,-2.1,18.4,-3.1],397:[-7.5,-1.7,17.6,-3.2],3798:[-6.4,-2.5,b,0],2460:[0,0,22.8,-1.3]
    }
    const [l,V,q,W]=limits[id],L=id===2460?b-11.8:0,U=id===3798?11.9:b
    return [
      {type:r.front[0],u:(l+L)*.5,width:2.78,v:V+.035},
      {type:'d',u:L+1.14,width:1.04},
      {type:'g',u:L+(U-L)*.327,width:3.89},
      {type:'g',u:L+(U-L)*.673,width:3.89},
      {type:'d',u:U-1.14,width:1.04},
      {type:r.front.at(-1),u:(U+q)*.5,width:2.78,v:W+.035}
    ]
  }
  if(id===5654)return [
    {type:'ww',u:-5.66,width:1.86,v:-2.635},{type:'d',u:-3.55,width:1.05,v:-2.635},
    {type:'w',u:-1.44,width:1,v:-2.635},{type:'g',u:b*.262,width:3.95},{type:'g',u:b*.738,width:3.95}]
  return bays(r,a,b)
}
const clamp01=v=>max(0,min(v,1))
function align(id,r){
  if(id===900)return {...r,upperAt:[.173,.604,.851]}
  const place=placement[id],garageEdge=r.garageEdge??garageEdges[id]
  if(garageEdge!=null){
    const n=r.front.filter(v=>v==='g').length
    const opening=r.front.map((v,i)=>v==='g'?null:i).filter(i=>i!==null)
    const keep=list=>list?.length===r.front.length?opening.map(i=>list[i]):list
    return {...r,garageEdge,extraBays:n,front:keep(r.front),frontAt:keep(r.frontAt),frontWidths:keep(r.frontWidths)}
  }
  return place?{...r,frontAt:r.frontAt??place[0],frontWidths:r.frontWidths??place[1]}:r
}
const color=(hex,fb)=>typeof hex==='string'&&/^#[0-9a-f]{6}$/i.test(hex)?parseInt(hex.slice(1),16):fb
const clamp=(a,b,c)=>max(b,min(c,a))
const white=0xffffff, plain=3, siding=35, shingle=49, sash=37, picture=39, garage=43
const rectangle=(x,z,X,Z)=>[[x,z],[X,z],[X,Z],[x,Z]]
export function surveyed(id){const r=exteriors[id];return Array.isArray(r?.front)?r:null}
export function surveyEdge(id,fallback){return surveyed(id)?.edge??fallback}
function story(id,r){
  const step=r.floor??({57:.85,3056:1.166,3100:.597,6258:.697,5022:.76,5482:.755,5950:.633,7193:1.16,
    1805:.873,4937:.864,2835:.943,4717:.825,3176:.62,4669:.866,5392:.749,2485:.715,1316:1.238,3787:.94}[id]??(id===2837?.61:id===5205?.24:id===457?.69:id===4558?.98:id===2454?.54:r.porch==='none'?.19:.46))
  const height=r.eaves??(id===5482?step+3.85:id===5022?step+6.34:step+(id===3366?3.08:r.levels>=2?5.72:r.levels===1.5?3.57:2.86))
  return {step,height}
}
// Lowest physical roof plane for each property, including 215's inset garage.
export function surveyEaves(id,fallback){
  const r=surveyed(id)
  if(!r)return fallback
  if(id===5123&&r.row?.length===3)return min(...r.row.map(rec=>story(id,rec).height))
  const {height}=story(id,r)
  return id===5022?story(id,r).step+3.127:id===5205?min(height,2.51):id===2837?min(height,3.37):height
}
function measures(id,L){
  if(id===2837)return [5.51,L]  // white main block, open lattice carport at left
  if(id===5205)return [0,L-2.79] // west of a pair of merged building outlines
  return [0,L]
}
function bays(r,U,V,upper=false){
  const items=(upper?r.upper:r.front)||[],at=upper?r.upperAt:r.frontAt
  return items.map((type,i)=>{
    const u=U+(V-U)*(at?.[i]??(i+.5)/items.length)
    return {type,u}
  }).map(({type,u},i,list)=>{
    const gap=min((i?u-list[i-1].u:(u-U)*2),(i+1<list.length?list[i+1].u-u:(V-u)*2))
    const size=({w:1,ww:1.82,www:2.58,p:2.03,bay:2.38,d:1.07,g:3.11})[type]||0
    return {type,u,width:max(.1,min(r[upper?'upperWidths':'frontWidths']?.[i]??size,gap*.82))}
  })
}
export function surveyAccess(id,L,p){
  const r=align(id,surveyed(id)),[a,b]=measures(id,L)
  if(id===5123&&r.row?.length===3){
    const positions=r.row.map((rec,i)=>{
      const [u,U]=walnutRow[i]
      return bays(rec,u+651.43,U+651.43).find(s=>s.type==='d')?.u??null
    })
    return {entry:positions[1],garage:false,driveway:null,width:0,extra:[[positions[0],false],[positions[2],false]]}
  }
  const slots=layout(id,r,a,b),entry=slots.find(s=>s.type==='d')?.u??null
  const auto=slots.find(s=>s.type==='g')
  let driveway=auto?.u??null,width=auto?.width??0
  if(r.carport==='left'){driveway=-1.72;width=3.12}
  if(r.carport==='right'){driveway=L+1.72;width=3.12}
  if(id===2837){driveway=2.66;width=3.95}
  if(id===5205){driveway=L-1.34;width=2.55}
  if(id===7154){driveway=L+2.14;width=3.38}
  if(id===1094){driveway=L+1.78;width=3.11}
  if(p&&r.garageEdge!=null){
    const j=r.garageEdge,k=r.edge,U=p[j],V=p[(j+1)%p.length],A=p[k],B=p[(k+1)%p.length]
    if(U&&V&&A&&B){
      driveway=((U[0]+V[0]-2*A[0])*(B[0]-A[0])+(U[1]+V[1]-2*A[1])*(B[1]-A[1]))/(2*L)
      width=min(5.69,.846*hypot(V[0]-U[0],V[1]-U[1]))
    }
  }
  const extra=slots.filter(s=>s.type==='d'&&s.u!==entry||s.type==='g'&&s.u!==driveway).map(s=>[s.u,s.type==='g'])
  if(id===5205&&r.east)extra.push([bays(r.east,L,L+11.77).find(s=>s.type==='d')?.u,false])
  return {entry,driveway,garage:false,width,extra}
}
// Split two merged footprints at their measured corners. The 261 carport
// has physical piers and an open aisle. The garage at 215 is set back.
export function surveyParts(id,p){
  if(id===5123&&surveyed(id)?.row?.length===3)return walnutRow.map(([l,q])=>rectangle(l,-332.55,q,-319.67))
  if(id===2837)return [[[-391.68,749.79],p[5],p[0],p[1]],
    ...[.45,4.79].flatMap(u=>[.41,6.25].map(v=>rectangle(-397.19+u-.14,749.79+v-.14,-397.19+u+.14,749.79+v+.14)))]
  if(id===5205)return [[p[6],[-306.40,752.78],p[4],p[5]],
      rectangle(-306.49,762.98,-303.61,768.77),[p[8],p[9],p[0],p[1],p[2],[-303.61,768.77]]]
  return [p]
}
export function surveyGarden(id,plant){
  const r=surveyed(id)
  if(!r)return false
  if(id===5205)for(const u of [.87,2.56,4.22,6.75,8.17,9.75])plant(u,1.11,1.66,1.79,0,.73)
  if(id===2837)for(const u of [6.19,7.21,12.14,13.28])plant(u,1.15,1.47,1.33,0,.71)
  if(id===5953)for(const u of [1.09,2.07,6.82,7.89])plant(u,1.18,1.56,1.87,0,.82)
  if(id===2454){
    for(const u of [.76,1.69,2.61,3.54,4.299,6.75,7.64,8.51])plant(u,2.22,1.45,1.19,0,.86)
    plant(8.132,.96,2.07,2.25,0,.69)
  }
  if(id===7154)for(const u of [.94,2.13,3.38,4.44])plant(u,1.24,1.45,u===3.38?1.86:1.27,0,.84)
  if(id===6178)for(const u of [.8,2.09,3.43,4.785,6.23,7.56])plant(u,2.23,1.873,2.07,0,.73)
  if(id===1214)for(const u of [.784,1.93,3.17,4.33])plant(u,2.674,1.625,1.129,0,.811)
  if(id===2391)for(const u of [1.57,2.716,4.013,5.38,6.63])plant(u,2.567,1.691,1.228,0,.8)
  if(id===5482)for(const u of [1.319,4.716,7.872])plant(u,2.711,2.877,2.137,0,.79)
  if(id===57)for(const u of [3.145,4.561,6.073,7.113])plant(u,2.43,1.47,1.024,0,.87)
  if(id===6258)for(const u of [1.113,5.31,6.792,8.179])plant(u,1.758,1.925,1.272,0,.84)
  for(const p of r.plants||[])plant(...p)
  return true
}
function clip(triangle,plane){
  const out=[]
  for(let i=0;i<triangle.length;i++){
    const a=triangle[i],b=triangle[(i+1)%triangle.length],s=plane(a),t=plane(b)
    if(s>=-1e-7)out.push(a)
    if((s>1e-7&&t< -1e-7)||(s< -1e-7&&t>1e-7)){
      const k=s/(s-t)
      out.push([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])])
    }
  }
  return out
}
export function drawSurvey(buffer,house,ground,lod,low,triangulate){
  const {id,p,base,floor}=house,r=align(id,house.survey||surveyed(id))
  if(id===5123&&r.row?.length===3){
    for(let k=0;k<3;k++){
      const ring=house.parts[k]
      drawSurvey(buffer,{...house,id:-51230-k,front:0,p:ring,parts:[ring],survey:r.row[k]},ground,lod,low,triangulate)
    }
    return
  }
  const edge=surveyEdge(id,house.front),[x,z]=p[edge],[X,Z]=p[(edge+1)%p.length],L=hypot(X-x,Z-z)
  const ax=(X-x)/L,az=(Z-z)/L
  const loc=([u,v])=>[(u-x)*ax+(v-z)*az,(u-x)*az-(v-z)*ax]
  const pt=(u,y,v=0)=>[x+ax*u+az*v,base+y,z+az*u-ax*v]
  const grade=(u,v)=>{const [x,_,z]=pt(u,0,v);return ground(x,z)-base}
  const [a,b]=measures(id,L)
  const first=lod===0, middle=lod===1,close=lod===2
  const panel=(...args)=>buffer.panel(...args)
  const face=(u,U,y,Y,v,c,t=plain,lo=.89,hi=1)=>panel(pt(u,y,v),pt(U,y,v),pt(U,Y,v),pt(u,Y,v),c,t,lo,hi)
  function box(u,U,y,Y,V,c,v=0,t=plain,closed=false){
    if(U-u<.0001||Y-y<.0001||V-v<.0001)return
    face(u,U,y,Y,V,c,t)
    panel(pt(u,y,v),pt(u,y,V),pt(u,Y,V),pt(u,Y,v),c,t,.73,.96)
    panel(pt(U,y,V),pt(U,y,v),pt(U,Y,v),pt(U,Y,V),c,t,.73,.96)
    panel(pt(u,Y,V),pt(U,Y,V),pt(U,Y,v),pt(u,Y,v),c)
    if(closed){
      face(U,u,y,Y,v,c,t,.74,.84)
      panel(pt(u,y,v),pt(U,y,v),pt(U,y,V),pt(u,y,V),c,plain,.68,.68)
    }
  }
  function batten(u,y,U,Y,v,w,c){
    const len=hypot(Y-y,U-u),du=(Y-y)/len*w*.5,dy=(u-U)/len*w*.5
    panel(pt(u+du,y+dy,v),pt(U+du,Y+dy,v),pt(U-du,Y-dy,v),pt(u-du,y-dy,v),c)
  }
  const brick=['brick','stone'].includes(r.material)
  const wallTile=brick?([3811,2692].includes(id)?33:34):siding
  const trim=color(r.trim,0xece9dc),wall=color(r.wall,0xe4dfd3),roof=color(r.roof,house.roofColor||0x56524d)
  const accent=color(r.detail,trim),door=color(r.door,trim),shutters=color(r.shutters,0)
  const half=r.levels===1.5
  const {step,height}=story(id,r)
  const peak=r.peak||'side',depthCap=house.shallow?.45:3
  const front=layout(id,r,a,b)
  const main=house.parts[0]
  const lowerHeight=r.lowerHeight??({
    5498:1.17,20:1.09,4452:.834,5426:.081,1643:.53,3956:.053,6848:.06,1131:.07,86:.12,
    3052:.063,4794:.74,4294:.157,1140:.045,6932:.852,2074:1.08,2448:.056,1572:.105,
    6427:.992,7191:.925,4093:.101,5516:1.058,5982:2.770,6545:2.732,5595:.111,3934:1.08,
    4376:.979
  }[id]??([599,902].includes(id)?height-step:.863))
  const apron=r.lowerWall&&lowerHeight<.26?color(r.lowerWall,0xb3a694):null
  const row=id<=-51230&&id>=-51232
  const range=r.gableRange??({1684:[0,.652],508:[0,.652],[-5205]:[0,.652],4481:[.372,1],4446:[.504,1],4961:[0,.56]}[id]||[0,1])
  const portico=r.porch==='covered'||id===2103,deck=r.porch==='full'||r.porch==='wrap'
  const enclosed=r.porch==='enclosed'||id===3366
  const entrySlot=front.find(s=>s.type==='d')
  const d=entrySlot?.u??(a+b)*.5
  const span=r.porchWidth??(id===3100?.504*b:id===3056?4.342:id===6178?.415*b:id===2837?4.23:id===3366?4.61:id===457?7.73:id===3811?5.6:id===1784?3.88:id===7154?9.53:deck||enclosed?b-a-.14:portico?3.42:1.86)
  const A=id===3100?.04:id===5950?.458*b:id===6178?b-span-.04:id===5654?d-span*.5:(id===3366||id===3811)?b-span:id===1784?.05:id===457?d-1.96:clamp(d-span/2,a+.04,max(a+.04,b-span-.04)),B=min(b-.04,A+span)
  const depth=min(depthCap,r.porchDepth??(id===3366?2.03:id===457?1.69:id===5498?1.13:id===2454?1.42:portico?1.55:deck||enclosed?1.88:r.porch==='none'?.36:.95))
  const t=step+(id===3056?5.83:id===3100?2.674:id===2837?2.85:id===2454?2.55:2.46),cover=portico||deck||enclosed
  const posts=id===3100?[.182,.252*b,.486*b]:id===2391?[.181,.622*b,b-.171]:id===2454?[.28,.367*b,.953*b]:Array.from({length:r.columns||2},(_,j)=>{
    const u=A+.16+(B-A-.32)*j/max(1,(r.columns||2)-1)
    return abs(u-d)<.75?d+(u<=d?-.85:.85):u
  })
  // Cut the wall at actual shade boundaries. Vertex gradients darken the
  // soffit, step edge and the strips behind posts with no transparent decals.
  function elevation(U,V,H,skin,material){
    const lo=U[0],hi=V[0],len=hi-lo,storyHeight=H-step
    const bands=H>5.7?2:1,courses=max(1,Math.round(len/(material===siding?6.3:5.4)))
    const shade=cover&&!enclosed&&depth>.2
    const xs=[lo,hi],ys=[step,H,step+.41,H-.35]
    for(let j=1;j<courses;j++)xs.push(lo+len*j/courses)
    if(bands===2)ys.push((H+step)/2)
    if(shade){
      xs.push(A-.49,A+.28,B-.28,B+.49)
      ys.push(t-.37,t+.12)
      if(!low)for(const u of posts)xs.push(u-.46,u,u+.46)
    }
    const lower=r.lowerWall?min(H,step+lowerHeight):null
    if(lower)ys.push(lower)
    const samples=(terms,x,y)=>[...new Set(terms.filter(q=>q>=x&&q<=y))].sort((a,b)=>a-b)
    const xx=samples(xs,lo,hi),yy=samples(ys,step,H)
    const pos=(x,h)=>pt(x,h,U[1]+(V[1]-U[1])*(x-lo)/len)
    const light=(x,y)=>{
      const eave=1-.23*clamp01((y-H+.36)/.36),splash=1-.20*clamp01((step+.43-y)/.43)
      let dim=1
      if(shade){
        const f=clamp01(min(x-A+.49,B+.49-x)/.77)*clamp01((t+.12-y)/.49)
        let post=0
        if(!low)for(const u of posts)post=max(post,clamp01(1-abs(x-u)/.46))
        dim-=f*(.09+.21*clamp01((y-step)/(t-step))+.086*post)
      }
      return max(.4,dim)*eave*splash*(material===siding?1.17:1.25)
    }
    for(let i=1;i<xx.length;i++)for(let j=1;j<yy.length;j++){
      const x=xx[i-1],X=xx[i],y=yy[j-1],Y=yy[j]
      if(X-x<.00001||Y-y<.00001)continue
      const c=Math.floor(courses*((x+X)*.5-lo)/len),h=Math.floor(bands*((y+Y)*.5-step)/storyHeight)
      const u=clamp01(courses*(x-lo)/len-c),v=clamp01(courses*(X-lo)/len-c)
      const l=clamp01(bands*(y-step)/storyHeight-h),m=clamp01(bands*(Y-step)/storyHeight-h)
      const start=buffer.colors.length
      panel(pos(x,y),pos(X,y),pos(X,Y),pos(x,Y),lower&&Y<=lower?color(r.lowerWall,skin):skin,material,1,1,[u,l,v,l,v,m,u,m])
      const values=[light(x,y),light(X,y),light(X,Y),light(x,Y)]
      for(let k=0;k<4;k++)for(let n=0;n<3;n++)buffer.colors[start+4*k+n]*=values[k]
    }
  }
  // Intersect the scanned polygon's triangulation with the piecewise planar
  // roof. Each plane keeps the same geographic UV lookup as the full town.
  function shell(ring,ht,form,attic,skin=wall,material=wallTile,roofColor=roof){
    const verts=ring.map(loc),u=verts.map(p=>p[0]),v=verts.map(p=>p[1])
    const u0=min(...u),u1=max(...u),v0=min(...v),v1=max(...v)
    const du=u1-u0,dv=v1-v0,right=form==='front'
    const rise=attic??clamp((right?du:dv)*.208,1.02,3.05)
    const ridge=(range[0]+range[1])*.5
    const center=clamp((a+(b-a)*ridge-u0)/du,.075,.925)
    const gable=[p=>(p[0]-u0)/(center*du),p=>(u1-p[0])/((1-center)*du)]
    const side=[p=>(p[1]-v0)*2/dv,p=>(v1-p[1])*2/dv]
    const hip=[...gable,...side].map((f,i)=>p=>f(p)*(i<2?du:dv)/min(du,dv))
    const planes=form==='mansard'?[...hip.map(f=>p=>2.81*f(p)),...hip.map(f=>p=>.865+.135*f(p))]:
      form==='gambrel'?[...gable.map(f=>p=>2.02*f(p)),...gable.map(f=>p=>.46+.54*f(p))]:
      form==='hip'?hip:
      form==='flat'?[()=>0]:right?gable:side
    const h=q=>ht+rise*min(...planes.map(f=>f(q)))
    const place=(q,H=h(q))=>pt(q[0],H,q[1])
    if(first){
      for(const tri of triangulate(ring)){
        for(const f of planes){
          let clipped=tri.map(loc)
          for(const g of planes)if(g!==f)clipped=clip(clipped,q=>g(q)-f(q))
          for(let i=2;i<clipped.length;i++){
            const q=[clipped[0],clipped[i-1],clipped[i]]
            const [A,B,C]=q
            if(abs((B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]))<1e-6)continue
            const args=[place(A),place(B),place(C),null,roofColor,shingle,.95,1,
              q.flatMap(t=>[(t[0]-u0)/du,(v1-t[1])/dv])]
            if(buffer.roof)buffer.roof(house,...args)
            else panel(...args)
          }
        }
      }
    }
    for(let j=0;j<verts.length;j++){
      const A=verts[j],B=verts[(j+1)%verts.length],dx=B[0]-A[0],dz=B[1]-A[1],len=hypot(dx,dz)
      const move=(t,d=0)=>[A[0]+dx*t-dz*d/len,A[1]+dz*t+dx*d/len]
      const breaks=[0,1]
      for(let i=0;i<planes.length;i++)for(let k=0;k<i;k++){
        const f=q=>planes[i](q)-planes[k](q),t=f(A)/(f(A)-f(B))
        if(t>1e-5&&t<1-1e-5&&abs(h(move(t))-ht-rise*planes[i](move(t)))<1e-6)breaks.push(t)
      }
      breaks.sort((x,y)=>x-y)
      if(first){
        panel(place(A,floor-base),place(B,floor-base),place(B,step),place(A,step),apron||0xaeaa9e,plain,.27,.87)
        const n=max(1,Math.round(len/(material===siding?6.3:5.4))),m=ht>5.7?2:1
        const sideClad=id===3676&&j!==edge
        if(abs(A[1])<.033&&abs(B[1])<.033&&dx>1.53)elevation(A,B,ht,skin,material)
        else for(let i=0;i<n;i++)for(let row=0;row<m;row++){
          const aa=move(i/n),bb=move((i+1)/n)
          const Y=step+(ht-step)*row/m,H=step+(ht-step)*(row+1)/m
          panel(place(aa,Y),place(bb,Y),place(bb,H),place(aa,H),sideClad?accent:skin,sideClad?siding:material,row?1:.82,row===m-1?.86:1)
        }
      }
      for(let i=1;i<breaks.length;i++){
        const s=breaks[i-1],t=breaks[i]
        if(t-s<1e-5)continue
        const l=move(s),r=move(t),low=h(l),high=h(r)
        if(first&&max(low,high)>ht+.0001){
          const color=row?0xece8e0:skin,tile=row?siding:material,h=max(2.735,rise),a=(low-ht)/h,b=(high-ht)/h
          if(min(low,high)<ht+.0001)panel(place(l,ht),place(r,ht),place(low>high?l:r),null,color,tile,1.04,.926,[0,0,1,0,low>high?0:1,max(a,b)])
          else panel(place(l,ht),place(r,ht),place(r),place(l),color,tile,1.04,.926,[0,0,1,0,1,b,0,a])
        }
        if(!middle)continue
        const ll=move(s,.243),rr=move(t,.243)
        panel(place(ll,low-.148),place(rr,high-.148),place(rr,high+.025),place(ll,low+.025),trim,plain,.82,1)
        panel(place(ll,low+.025),place(rr,high+.025),place(r),place(l),roofColor)
        panel(place(l,low-.148),place(r,high-.148),place(rr,high-.148),place(ll,low-.148),0x908979)
      }
      if(close){
        const left=move(0,.028),end=move(min(.112/len,.5),.028)
        panel(place(left,step),place(end,step),place(end,ht),place(left,ht),trim)
      }
    }
  }
  if(id===5022){
    // The low west wing and three-story main house share the mapped roof.
    const split=q=>loc(q)[0]-.267*b
    shell(clip(main,split),height,'mansard',3.178)
    shell(clip(main,q=>-split(q)),step+3.127,'mansard',2.413)
  }else if(id===7185)shell(main,height,'mansard',3.069)
  else shell(main,height,id===3787?'hip':peak==='cross'?'side':peak,r.rise??(id===3366?3.26:half?2.95:id===2837?1.64:id===5205?2.18:null))
  if(middle&&id!==5858&&r.garageEdge!=null&&p[r.garageEdge]){
    const [u,v]=loc(p[r.garageEdge]),[U,V]=loc(p[(r.garageEdge+1)%p.length])
    const len=hypot(U-u,V-v),n=max(1,r.extraBays||1)
    const corner=(x,y)=>pt(u+(U-u)*x/len-(V-v)*.075/len,y,v+(V-v)*x/len+(U-u)*.075/len)
    for(let k=0;k<n;k++){
      const center=len*(k+.5)/n,w=min(2.68,len/n*.425)
      const z=grade(u+(U-u)*center/len,v+(V-v)*center/len)
      panel(corner(center-w,z),corner(center+w,z),corner(center+w,2.365),corner(center-w,2.365),trim,garage)
      panel(corner(center-w-.144,2.365),corner(center+w+.144,2.365),corner(center+w+.144,2.467),corner(center-w-.144,2.467),trim)
    }
  }
  if(id===5205){
    const [,garageRing,east]=house.parts
    shell(garageRing,2.51,'front',.77)
    if(r.east)drawSurvey(buffer,{...house,id:-5205,front:0,p:east,parts:[east],survey:r.east},ground,lod,low,triangulate)
    else shell(east,3.39,'side',null,0xbfc2bd)
    const [u,v]=loc(garageRing[0]),[U]=loc(garageRing[1])
    if(middle){
      face(u+.14,U-.14,grade((u+U)/2,v),2.29,v+.05,trim,garage)
      face((u+U)*.5-.25,(u+U)*.5+.25,2.54,2.87,v+.08,0xbdb8ac,1)
    }
  }
  // Distinctive elevations. The physical sill, jamb, window trim and shutters
  // share a single atlas with the mapped roof and front door.
  function glazing(slot,sill,head,offset=0,upper=false){
    const {u,width,type}=slot
    if(!type||type==='-'||type==='d'||type==='g')return
    const n=type==='www'?3:type==='ww'?2:1
    const P=u-width/2,Q=u+width/2
    const isBay=type==='bay',v=offset+(isBay?.526:.057)
    if(middle){
      face(P-.048,Q+.048,sill-.044,head+.054,v-.018,0x3b3e41)
      if(isBay){
        for(const side of [-1,1]){
          const A=side===-1?P-.34:Q,B=side===-1?P:Q+.34,F=side===-1?v-.48:v,G=side===-1?v:v-.48
          panel(pt(A,sill,F),pt(B,sill,G),pt(B,head,G),pt(A,head,F),white,sash)
          panel(pt(A,head,F),pt(B,head,G),pt(u,head+.27,offset),null,roof)
        }
        panel(pt(P,head,v),pt(Q,head,v),pt(u,head+.27,offset),null,roof)
      }
      if(id===5498&&type==='p'){
        panel(pt(P,sill,v),pt(Q,sill,v),pt(Q,head,v),pt(P,head,v),white,sash,.97,.89,[.106,.57,.89,.57,.89,.924,.106,.924])
      }else for(let i=0;i<n;i++)face(P+width*i/n,P+width*(i+1)/n,sill,head,v,white,type==='p'&&id!==2454?picture:sash,.98,.86)
      if(shutters&&(id!==351||!upper)&&(id!==2837||upper)&&(id!==1094||u>b*.5)&&(id!==150||type==='p')){
        const sw=min(id===2837?.597:.50,width*(id===2837?.59:.43))
        for(const j of [P-sw-.077,Q+.077])face(j,j+sw,sill-.049,head+.034,v-.015,shutters)
      }
    }
    if(!close)return
    const finish=[7154,6656].includes(id)?accent:trim
    box(P-.086,Q+.086,sill-.074,sill,v+.072,finish,v-.047)
    box(P-.065,Q+.065,head,head+.078,v+.038,finish,v-.05)
    for(let i=0;i<=n;i++){
      const c=P+width*i/n
      face(c-.036,c+.036,sill,head,v+.025,finish)
    }
    if(id===2837||id===5205||id===3366){
      for(let k=1;k<4;k++)face(P,Q,sill+(head-sill)*k/4-.012,sill+(head-sill)*k/4+.012,v+.023,trim)
      for(let i=0;i<n;i++){
        const center=P+width*(i+.5)/n
        face(center-.014,center+.014,sill,head,v+.023,trim)
      }
    }
    if(shutters&&(id!==351||!upper)&&(id!==2837||upper)&&(id!==1094||u>b*.5)&&(id!==150||type==='p')){
      const sw=min(id===2837?.597:.50,width*(id===2837?.59:.43))
      for(const q of [P-sw-.077,Q+.077]){
        for(const y of [sill,sill+(head-sill)*.5,head-.043])face(q,q+sw,y,y+.052,v+.003,shutters,plain,.68,.86)
        if(!low)for(let y=sill+.083;y<head-.09;y+=.068)face(q+.046,q+sw-.046,y,y+.022,v+.001,shutters,plain,.67,.92)
      }
    }
  }
  function entry(slot,v=0){
    const glazed=[2837,5205,7154,3366,2454,5498,1094,150,3964,4939,6656,6518,6089].includes(id)||r.glazed
    const u=slot.u,w=min(slot.width*.5,.58),h=step+2.085
    if(middle){
      box(u-w-.077,u+w+.077,step-.055,h+.108,v+.073,trim,v-.012)
      face(u-w,u+w,step,h,v+.082,door)
      if(glazed){
        face(u-w+.077,u+w-.077,step+.85,h-.1,v+.095,white,sash,.77,.76)
        if(id===5498||id===6656){
          for(const j of [-.127,.127])face(u+j-.013,u+j+.013,step+.85,h-.1,v+.116,trim)
          for(let k=1;k<=3;k++)face(u-w+.077,u+w-.077,step+.85+.283*k,step+.869+.283*k,v+.111,trim)
        }
      }
    }
    if(close){
      const s=w-.105
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){
        if(i===1&&(glazed))continue
        const p=u-s+j*(s+.04)
        face(p,p+s-.04,step+.14+.81*i,step+.78+1.1*i,v+.095,door,plain,.53,.90)
        face(p+.045,p+s-.085,step+.18+.81*i,step+.74+1.1*i,v+.102,door)
      }
      box(u+w-.122,u+w-.038,step+.93,step+1.03,v+.173,0xa99365,v+.083)
      if(id!==6319)box(u-w-.085,u+w+.085,h+.102,h+.167,v+.15,trim,v)
      if([2837,2454].includes(id)){
        box(u+.67,u+1.01,step+1.34,step+1.57,.16,0x423a35)
        box(u+.65,u+1.03,step+1.56,step+1.61,.2,0x322a26)
        box(u+.767,u+.913,h-.04,h+.169,.201,0x3a312a)
        face(u+.785,u+.895,h-.01,h+.129,.216,0xc3ae88)
        box(u+.743,u+.94,h+.159,h+.194,.226,0x332e2b)
      }
    }
  }
  // These photographed projecting bays carry their own sash and corner boards.
  const projected=id===3100?.696:id===6258?.451:id===5950?.491:id===3787?.535:0
  const frontBay=id===3100?[.493,.997]:id===6258?[.389,.977]:id===5950?[.01,.484]:id===3787?[.018,.568]:null
  const pushed=u=>frontBay&&u>frontBay[0]*b&&u<frontBay[1]*b?projected:0
  if(middle&&frontBay){
    const l=frontBay[0]*b,q=frontBay[1]*b
    box(l,q,grade(l,0)-.365,step,projected,apron||0x938974,-.014,plain,true)
    for(const [y,h] of [[step,step+2.847],[step+2.847,height]])box(l,q,y,h,projected,wall,-.019,wallTile)
    for(const u of [l+.06,q-.06])box(u-.065,u+.065,step,height,projected+.033,trim,projected-.031)
  }
  const wallFront=a+range[1]*(b-a),wallStart=a+range[0]*(b-a)

  for(const slot of front){
    const v=slot.v??(enclosed&&slot.u>A&&slot.u<B?depth:pushed(slot.u))
    if(slot.type==='d')entry(slot,v)
    else if(slot.type==='g'){
      if(middle)face(slot.u-slot.width*.5,slot.u+slot.width*.5,grade(slot.u,0),2.35,.067,trim,garage)
    }else{
      const high=([150,1033,20,3574].includes(id)&&slot.u<d||id===6974&&slot.u<d||id===6656&&slot.u>d)
      const short=id===5498&&slot.u>d
      glazing(slot,step+(high?1.27:short?1.22:id===2837?.52:.756),step+2.183,v)
      if(middle&&id===4558&&slot.type==='ww'){
        face(slot.u-.716,slot.u+.716,.196,.746,.055,white,picture)
      }
    }
  }
  // An intersecting gable cuts into the side-facing roof. Its vertical face
  // supports the upper windows, so upper openings never hang in clear air.
  const focal=half&&r.upperAt?.length?(r.upperAt[0]+r.upperAt.at(-1))*.5:null
  const crossRange=id===2772?[.30,.997]:r.gableRange||r.crossRange||{
    4987:[.317,.988],2391:[.226,.697],6903:[.036,.557],3308:[.486,.988],6178:[.032,.613],7144:[.486,.988],3100:[.493,.997],
    1597:[.01,.47],5597:[.351,.652],6543:[.416,.998],1664:[.01,.431],2466:[.461,.992],
    6303:[.01,.426],6241:[.26,.738],2365:[.01,.474],2136:[.01,.445],5700:[.01,.401],
    3755:[.01,.433],109:[.556,.993],6625:[.01,.562],2132:[.01,.432],1224:[.629,.99],
    467:[.274,.742],4988:[.49,.99],3520:[.006,.599],6805:[.492,.99],4827:[.426,.998],4789:[.008,.453],
    3309:[.111,.921],7137:[.42,1],5632:[.01,.351],6746:[.454,.998],2931:[0,.534],1873:[.19,1],
    3735:[.01,.463],3370:[.006,.57],4101:[.367,.997],3760:[.319,1],3649:[.33,.999],5170:[.498,.995],
    1318:[.447,.974],3575:[.393,.999],4853:[.02,.531],6869:[.025,.589],4375:[.46,.996],
    4537:[.46,.996],5139:[.53,.93],6492:[.357,.938],4541:[.011,.555],960:[.02,.474],4310:[.027,.561],
    4344:[.49,.931],6821:[.474,.999],5349:[.007,.53],326:[.54,.998],6089:[.001,.998],
    1784:[.574,.985],2090:[.443,.998],6826:[.537,.996],5143:[.02,.997],947:[.094,.922],5922:[.011,.667],
    5355:[.005,.61],6940:[.46,.837],2692:[.011,.339],5654:[.01,.996]
  }[id]||(focal!=null?[max(0,focal*2-1),min(1,focal*2)]:[.095,.905])
  const crossL=a+(b-a)*crossRange[0],crossR=a+(b-a)*crossRange[1]
  const crossDepth=projected||.292,crossH=id===3100?2.75:id===6258?2.716:id===5950?2.327:half?3.17:clamp((crossR-crossL)*.282,1.02,2.48)
  function intersect(u,U,rise,skin,v=crossDepth){
    if(!middle)return
    const mid=(u+U)*.5,y=height,H=y+rise,back=-min(5.73,rise*2.038)
    panel(pt(u,y,v),pt(U,y,v),pt(mid,H,v),null,skin,siding,1.06,.95,[0,0,1,0,.5,1])
    panel(pt(u,y,v),pt(mid,H,v),pt(mid,H,back),pt(u,y,back),roof,shingle)
    panel(pt(mid,H,v),pt(U,y,v),pt(U,y,back),pt(mid,H,back),roof,shingle)
    batten(u,y,mid,H,v+.032,.151,trim)
    batten(mid,H,U,y,v+.032,.151,trim)
    panel(pt(u,y,0),pt(U,y,0),pt(U,y,v),pt(u,y,v),0xb1a99a)
  }
  if(peak==='cross'){
    const skin=[7137,2692,3107,5349].includes(id)?accent:[326,5143,6178].includes(id)?trim:wall
    intersect(crossL,crossR,crossH,skin)
    if(id===2772)intersect(.02*b,.65*b,2.22,skin,.173)
    if(id===3308)intersect(.013*b,.472*b,2.39,skin)
    if(id===2692){
      intersect(.358*b,.647*b,1.91,skin)
      intersect(.678*b,.983*b,1.74,skin)
    }
  }
  if(r.upper?.length){
    const attic=(half||id===3366)&&peak!=='side'&&peak!=='hip'
    const s=attic?height+.28:step+3.59,h=attic?height+1.74:step+5.11
    const cross=peak==='cross'&&half
    const left=cross?crossL:wallStart,right=cross?crossR:wallFront
    if(id===5482){
      for(const u of [.237*b,.502*b,.767*b])glazing({u,width:.739,type:'w'},height-.991,height-.242,0,true)
    }else if(half&&(peak==='side'||peak==='hip')){
      const count=min(r.dormers||(id===156?2:1),r.upper.length)
      const span=id===4112?.69*b:b-a
      const W=min(span*.8,max(1.955,1.727*r.upper.length/count+.79))
      for(let j=0;j<count;j++){
        const pos=count===1?focal:r.upperAt?.[j]
        const mid=a+clamp(span*(pos??(.156+.688*(j+.5)/count)),W*.5,span-W*.5)
        const l=mid-W/2,q=mid+W/2,v=-.69
        if(middle){
          box(l,q,height,height+1.72,v,wall,-4.98,siding)
          box(l-.12,q+.12,height+1.72,height+1.84,-.55,trim,-4.98)
          if(count>1){
            const y=height+1.84
            panel(pt(l-.12,y,-.55),pt(q+.12,y,-.55),pt(mid,y+.573,-.55),null,trim)
            panel(pt(l-.12,y,-.55),pt(mid,y+.573,-.55),pt(mid,y+.573,-5),pt(l-.12,y,-5),roof,shingle)
            panel(pt(mid,y+.573,-.55),pt(q+.12,y,-.55),pt(q+.12,y,-5),pt(mid,y+.573,-5),roof,shingle)
          }else panel(pt(l-.12,height+1.84,-.55),pt(q+.12,height+1.84,-.55),pt(q+.12,height+2.2,-5),pt(l-.12,height+2.2,-5),roof,shingle)
        }
        const rec=count>1?{upper:[r.upper[j]]}:{...r,upperAt:null}
        for(const slot of bays(rec,l,q,true))glazing(slot,height+.29,height+1.61,v,true)
      }
    }else {
      const inset=(right-left)*(r.upper.length>1?.215:.135)
      const slots=attic&&!r.upperAt?.length?bays({...r,upperAt:null},left+inset,right-inset,true):bays(r,a,b,true)
      for(const slot of slots){
        if((id===1984&&slot.u<b*.32)||(id===57&&slot.u>b*.5)||(id===6258&&slot.u<.224*b))continue
        if(id===6178&&slot.u>b*.5)continue // upper right light is part of the turret below
        if(id===3263&&slot.u<left){
          const u=slot.u
          if(middle){
            box(u-1.045,u+1.045,height,height+1.826,-.59,trim,-4.99,siding)
            box(u-1.181,u+1.181,height+1.826,height+1.94,-.49,trim,-5)
          }
          glazing(slot,s,h,-.59,true)
          continue
        }
        const f=abs(slot.u-(left+right)/2)+slot.width*.5
        const slope=(cross?crossH:2.95)*(1-2*f/(right-left))
        const lintel=attic&&peak!=='gambrel'?max(s+.624,min(h,height+slope-.093)):h
        glazing(slot,s,lintel,cross?crossDepth:pushed(slot.u),true)
      }
    }
  }
  if(!first){
    // The downspout follows the corner rather than floating at the edge of the roof.
    if(close)for(const u of [a+.086,b-.086])box(u-.041,u+.041,-.12,id===5022&&u<1?step+3.031:height-.079,.097,trim,.014)
    if([754,6848,6501].includes(id)&&middle){
      const sign=id===6501?1:-1,u=sign===1?b-.25:a+.25,v=-4.44,V=-6.79
      const y=height+.648,H=y+1.398
      const [l,q]=sign===1?[v,V]:[V,v]
      panel(pt(u,y,l),pt(u,y,q),pt(u,H,q),pt(u,H,l),wall,siding)
      const x=u+sign*.041
      panel(pt(x,y+.151,l-sign*.61),pt(x,y+.151,q+sign*.61),pt(x,H-.068,q+sign*.61),pt(x,H-.068,l-sign*.61),white,sash)
      box(min(u+sign*.17,u-sign*3.1),max(u+sign*.17,u-sign*3.1),H,H+.155,v+.131,trim,V-.069,plain,true)
    }
    if(id===3366){
      // Dormer built into the steep gambrel plane on the viewer's left.
      const q=height+.86,H=height+2.23
      if(middle){
        panel(pt(.45,q,-7.52),pt(.45,q,-5),pt(.45,H,-5),pt(.45,H,-7.52),wall,siding)
        panel(pt(.39,q+.11,-6.71),pt(.39,q+.11,-5.81),pt(.39,H-.11,-5.81),pt(.39,H-.11,-6.71),white,sash)
        box(.17,2.52,H,H+.165,-4.9,trim,-7.63,plain,true)
        for(const l of [2.32,9.74])panel(pt(-.048,.98,-l-.94),pt(-.048,.98,-l),pt(-.048,2.55,-l),pt(-.048,2.55,-l-.94),white,sash)
      }
    }
    if((id===351||id===6606)&&middle){
      // Exposed brick stacks on the west (street-left) wall of these bungalows.
      const v=id===351?-3.77:-4.21,H=height+2.98
      box(-.495,.26,-.31,H,v+.346,id===351?0xb65743:0x784c44,v-.346,34,true)
      box(-.55,.315,H,H+.115,v+.402,0xb9b1a5,v-.402,plain,true)
    }else if([2454,6831,7154,-5205,754,5426,953,3674].includes(id)||r.chimney){
      const u=id===2454?b*.433:id===5426?b*.5:b-(id===7154?1.98:1.53),v=-5.15,y=height+(id===2454?3.53:half?2.83:2.48)
      if(middle){
        const m=id===7154?.118:.33
        box(u-m,u+m,height,y,v+m,id===7154?0x797e80:0xc69f90,v-m,id===7154?plain:33,true)
        box(u-m-.079,u+m+.079,y,y+.14,v+m+.079,0x958e81,v-m-.079,plain,true)
      }
    }
  }
  if(first)return
  // From Jones Park the first visible elevation of 120 W Chestnut is the
  // return across the lot. The small metal hood belongs on that side.
  if(id===2869&&middle){
    const side=(u,l,q,y,Y,c,t=plain)=>panel(pt(u,y,l),pt(u,y,q),pt(u,Y,q),pt(u,Y,l),c,t)
    const g=-8.33,h=height+3.34
    for(const y of [step+.71,step+3.62]){
      side(-.052,g-1.12,g+1.12,y-.085,y+1.645,trim)
      for(const v of [g-1.012,g+.043])side(-.077,v,v+.97,y,y+1.54,white,sash)
    }
    side(-.043,g-.345,g+.345,h-1.73,h-.895,trim)
    side(-.068,g-.265,g+.265,h-1.63,h-.967,0x534d42)
    const v=-12.04,H=step+2.17
    side(-.04,v-.64,v+.64,step,H,trim)
    side(-.069,v-.56,v+.56,step,H-.088,door)
    side(-.085,v-.451,v+.451,step+.864,H-.18,white,sash)
    panel(pt(-1.26,H,v-1),pt(-1.26,H,v+1),pt(0,H+.424,v+1),pt(0,H+.424,v-1),accent)
    for(let k=0;k<8;k++){
      const z=v-1+.25*k
      side(-1.26,z,z+.25,H-.125,H,accent)
      panel(pt(-1.26,H-.125,z),pt(-1.26,H-.202,z+.125),pt(-1.26,H-.125,z+.25),null,accent)
    }
    const y=grade(-1.7,v)
    for(let i=0;i<4;i++)box(-.93-i*.306,-.02,y-.22,step-(step-y)*i/4,v+.79,0xa79d90,v-.79,plain,true)
    for(const j of [v-.77,v+.77]){
      box(-.841,-.79,step,step+.873,j+.028,trim,j-.028,plain,true)
      box(-1.84,-1.79,y,y+1.037,j+.028,trim,j-.028,plain,true)
      panel(pt(-1.84,y+.977,j),pt(-.814,step+.813,j),pt(-.814,step+.873,j),pt(-1.84,y+1.037,j),trim)
    }
  }
  if(id===23){
    // Paired attic lights above a second story of widely spaced singles.
    for(const u of [.456*b,.544*b])glazing({u,width:.618,type:'w'},height+.42,height+1.69,0,true)
    if(close){
      // Shallow transom and leaded panes over the big picture window.
      const {u,width}=front[0],y=step+1.89,L=u-width*.5,R=u+width*.5
      face(L,R,y,step+2.152,.091,0x818578)
      for(let i=0;i<9;i++)lattice(L+width*i/9,L+width*(i+1)/9,y,step+2.152,.096,0x564f45)
      face(L,R,y-.037,y+.03,.109,trim)
    }
    if(middle){
      for(const u of posts){
        const foot=(r,h,H)=>box(u-r,u+r,h,H,depth-.093+r,trim,depth-.093-r,plain,true)
        foot(.31,step,step+.223)
        foot(.26,step+.223,step+.304)
        foot(.29,t-.343,t-.268)
        foot(.35,t-.268,t-.13)
        const round=(k,h,r)=>pt(u+r*cos(k*PI/6),h,depth-.093+r*sin(k*PI/6))
        for(let k=0;k<12;k++)panel(round(k+1,step+.301,.223),round(k,step+.301,.223),round(k,t-.34,.188),round(k+1,t-.34,.188),trim)
      }
      box(A-.153,B+.153,t-.146,t-.075,depth+.215,trim,-.041,plain,true)
      for(const l of [0,b-1.17])box(l,l+1.17,height-.132,height+.007,.312,trim,-.02)
      for(const l of [d-.87,d+.615])face(l,l+.253,step+.316,step+2.071,.104,white,sash)
    }
  }
  if(id===5421){
    // White fence on the Avenue B corner. Leave the front approach open.
    const turn=b+2.12,v=4.64
    function pickets(x,z,X,Z){
      const y=grade(x,z),Y=grade(X,Z),len=hypot(X-x,Z-z)
      const point=(i,h)=>pt(x+(X-x)*i,y+(Y-y)*i+h,z+(Z-z)*i)
      for(const h of [.183,.632,.908])if(middle)panel(point(0,h),point(1,h),point(1,h+.064),point(0,h+.064),trim)
      const n=Math.ceil(len/(middle?2.13:.225)),w=(middle?.078:.054)/len
      if(close&&low)return
      for(let k=0;k<n;k++){
        const i=(k+.5)/n,h=middle?1.188:1.026,offset=middle?.008:.028
        const q=(i,h)=>pt(x+(X-x)*i-(Z-z)/len*offset,y+(Y-y)*i+h,z+(Z-z)*i+(X-x)/len*offset)
        panel(q(i-w,.016),q(i+w,.016),q(i+w,h),q(i-w,h),trim)
        panel(q(i-w,h),q(i+w,h),q(i,h+.077),null,trim)
      }
    }
    pickets(.08,v,d-1.15,v)
    pickets(d+1.15,v,turn,v)
    pickets(turn,v,turn,-9.84)
    if(middle){
      for(const j of [-4.08,-5.31])panel(pt(b+.067,step+.683,j),pt(b+.067,step+.683,j-1.23),pt(b+.067,step+2.178,j-1.23),pt(b+.067,step+2.178,j),white,sash)
    }
  }
  if(id===6319&&middle){
    // Segmented limestone surround with projecting keystone and dark fanlight.
    const h=step+2.109,p=(a,r,v)=>pt(d+r*cos(a),h+r*sin(a),v)
    for(const u of [d-.848,d+.568])box(u,u+.28,step,h,.188,accent,-.01)
    for(let k=0;k<11;k++){
      const a=k*PI/11,b=(k+1)*PI/11,R=k===5?.928:.849,v=k===5?.232:.19
      panel(pt(d,h-.125,.156),p(a,.576,.156),p(b,.576,.156),null,0x444441)
      panel(p(a,.569,v),p(a,R,v),p(b,R,v),p(b,.569,v),k%2?0xeddfc6:accent)
    }
    for(const u of [d-1.037,d+1.037]){
      box(u-.088,u+.088,step+1.54,step+1.947,.216,0x312f2a,.022)
      face(u-.062,u+.062,step+1.617,step+1.862,.226,0xe1cfab)
    }
  }
  if(id===6427&&middle){
    const h=step+1.368
    const oval=(i,r,v)=>pt(d+.249*r*cos(i*PI/8),h+.504*r*sin(i*PI/8),v)
    for(let k=0;k<16;k++){
      panel(pt(d,h,.152),oval(k,1,.152),oval(k+1,1,.152),null,0x657586)
      panel(oval(k,1,.152),oval(k,1.144,.152),oval(k+1,1.144,.152),oval(k+1,1,.152),trim)
    }
    face(d-.013,d+.013,h-.488,h+.488,.157,trim)
    face(d-.244,d+.244,h-.015,h+.015,.157,trim)
  }
  // Raised combinations in these photographs sit above a full second story.
  // Centers and height vary independently of the openings below.
  function roofLight(u,y,v,w,h,lights,form,skin,finish){
    if(!middle)return
    const l=u-w*.5,q=u+w*.5,H=y+h,V=v+.164,back=v-(form==='mansard'||form==='arch'?1.733:3.69)
    box(l,q,y,H,v,skin,back,siding)
    if(form==='arch'){
      for(let j=0;j<10;j++){
        const alpha=PI*j/10,beta=PI*(j+1)/10
        const x=u+(w*.5+.022)*cos(beta),X=u+(w*.5+.022)*cos(alpha),Y=H+.461*sin(beta),y=H+.461*sin(alpha)
        panel(pt(x,Y,V),pt(X,y,V),pt(X,y,back),pt(x,Y,back),roof,shingle)
        panel(pt(u,H,V),pt(X,y,V),pt(x,Y,V),null,skin)
        batten(x,Y,X,y,V+.046,.119,finish)
      }
    }else{
      box(l-.127,q+.127,H,H+.106,V,finish,back)
      const crest=H+(form==='pointed'?.948:form==='mansard'?.224:.529)
      if(form==='mansard')panel(pt(l-.127,H+.106,V),pt(q+.127,H+.106,V),pt(q+.127,crest,back),pt(l-.127,crest,back),roof,shingle)
      else {
        const z=form==='pointed'?V:V-1.21
        panel(pt(l-.127,H+.106,V),pt(q+.127,H+.106,V),pt(u,crest,z),null,form==='pointed'?skin:roof,form==='pointed'?siding:shingle)
        panel(pt(l-.127,H+.106,V),pt(u,crest,z),pt(u,crest,back),pt(l-.127,H+.106,back),roof,shingle)
        panel(pt(u,crest,z),pt(q+.127,H+.106,V),pt(q+.127,H+.106,back),pt(u,crest,back),roof,shingle)
        if(form==='pointed'){
          batten(l-.154,H+.093,u,crest,V+.027,.113,finish)
          batten(u,crest,q+.154,H+.093,V+.027,.113,finish)
        }
      }
    }
    const p=w*(form==='mansard'?.73:.633)/lights
    for(let i=0;i<lights;i++){
      const x=u+(i-lights*.5)*p
      face(x-.012,x+p+.012,y+.077,H-.054,v+.033,finish)
      face(x+.044,x+p-.044,y+.144,H-.119,v+.054,white,sash)
    }
    box(l-.04,q+.04,y+.015,y+.107,v+.105,finish,v-.039)
  }
  if(id===7185){
    for(const slot of bays(r,a,b,true))roofLight(slot.u,height+.118,-.217,1.424,2.14,1,'mansard',trim,trim)
    if(middle){
      for(const slot of bays(r,a,b,true))box(slot.u-.746,slot.u+.746,step+5.132,step+5.297,.183,trim,-.034)
      for(const y of [height,t]){
        box(A-.296,B+.281,y-.202,y+.012,y===t?depth+.345:.354,trim,-.029)
        for(const u of [.061*b,.313*b,.651*b,.948*b])for(const x of [u-.081,u+.081])box(x-.048,x+.048,y-.486,y-.19,y===t?depth+.263:.285,trim,y===t?depth-.04:-.02)
      }
    }
  }
  if(id===5022){
    for(const x of [.478,.828])roofLight(x*b,height+.174,-.278,1.635,1.743,1,'arch',trim,accent)
    roofLight(.135*b,step+3.225,-.248,1.329,1.386,1,'arch',trim,accent)
    if(middle){
      box(.267*b,b,height-.214,height+.047,.357,accent,-.027)
      for(let x=.283*b;x<b-.11;x+=.421)box(x-.061,x+.061,height-.396,height-.203,.269,trim,.012)
      for(const u of [.055*b,.13*b,.204*b])glazing({u,width:.866,type:'w'},step+.737,step+2.211,0)
      const y=step+2.243
      for(let k=0;k<12;k++){
        const alpha=k*PI/12,beta=(k+1)*PI/12
        batten(d+1.082*cos(alpha),y+.519*sin(alpha),d+1.082*cos(beta),y+.519*sin(beta),.194,.193,0x514e4c)
      }
      face(d-.586,d+.586,y-.164,y+.164,.107,0x332f2f)
    }
  }
  if(id===3787){
    intersect(.02*b,.558*b,2.237,trim,.555)
    roofLight(.744*b,height+.04,-.328,1.876,1.492,2,'pointed',trim,trim)
  }
  if(id===1984)roofLight(.315*b,height+.03,-.364,2.027,1.102,2,'pointed',wall,accent)
  if([1805,4937,7193,4717,2835,4669,1316,3674,5392,2711,1130].includes(id)){
    const twin=[1805,4937,4717,3674,5392,2711,1130].includes(id)
    const w=id===4669?3.218:id===2835?3.438:twin?2.522:2.889
    const h=id===4669?1.462:id===1316?1.438:id===7193?.989:1.152
    const skin=id===2835?0x9b9288:id===5392?0x67514c:id===4669?wall:trim
    roofLight(id===3674?.374*b:.5*b,height+.194,-.947,w,h,id===4669||id===7193?1:twin?2:3,id===4669?'pointed':'hip',skin,trim)
    if(middle&&id===3674){
      const x=b-.657,y=height+.247
      box(x-2.116,x,y,y+1.218,-3.814,trim,-6.141,siding)
      box(x-2.294,x+.161,y+1.215,y+1.349,-3.668,trim,-6.296)
      for(const q of [-4.251,-5.161])panel(pt(x+.036,y+.161,q),pt(x+.036,y+.161,q-.792),pt(x+.036,y+1.042,q-.792),pt(x+.036,y+1.042,q),white,sash)
    }
  }
  if(middle&&[6258,57,1984].includes(id)){
    // Polygonal glazing and a continuous pitched cap for the corner tower.
    const right=id===57,x=id===6258?.113*b:right?.848*b:.123*b
    const y=id===6258?step-.042:right?t+.035:step+2.605,Y=height+(right?.15:id===6258?.378:.673)
    const v=right?.398:.046,R=right?1.261:id===6258?1.145:1.219,n=id===1984?8:12
    const point=(a,y,r,z=v)=>pt(x+r*cos(a),y,z+r*sin(a))
    for(let k=0;k<n;k++){
      const a=(k-.5)*PI*2/n,A=a+PI*2/n
      panel(point(A,y,R),point(a,y,R),point(a,Y,R),point(A,Y,R),wall,siding)
      panel(point(A,Y-.149,R+.134),point(a,Y-.149,R+.134),point(a,Y,R+.134),point(A,Y,R+.134),id===1984?accent:trim)
      panel(point(A,Y,R+.186),point(a,Y,R+.186),pt(x,Y+(right?2.87:id===6258?1.376:1.012),v),null,roof,shingle)
      if(k===n/4||id===1984&&k===n/4-1){
        for(const h of id===6258?[step+.69,step+3.512]:[step+3.517]){
          panel(point(A,h,R+.032),point(a,h,R+.032),point(a,h+1.773,R+.032),point(A,h+1.773,R+.032),white,sash)
        }
      }
    }
    if(right)box(x-.036,x+.036,Y+2.763,Y+3.13,v+.036,roof,v-.036,plain,true)
  }
  if(middle&&[3100,6258,1984,57,3787,5094].includes(id)){
    const x=id===57?.416*b:id===3787?.289*b:id===5094?.5*b:(crossL+crossR)*.5
    const v=id===57||id===5094?.035:id===3787?.592:crossDepth+.041
    const y=height+(id===3100?.587:.273)
    const pair=[1984,57,3787].includes(id),w=pair?1.338:id===6258?.784:.688
    glazing({u:x,width:w,type:pair?'ww':'w'},y,y+(id===6258?1.269:.697),v,true)
  }

  // Stoops and covered galleries are dimensioned about the photographed entry.
  const landing=grade(d,depth+.46),stairs=id===457?A+.945:id===763?B-1.49:d
  const wood=[351,6208,3176,457,6831,2103,150,5663,3735,3166,188,5155,1214,6550,2772,4165,4622,1650,3028].includes(id)
  const railing=[6427,6606,3056,6038,1810,5991,3203,6071,3212,6948,4186,1439,6317,6884,5049,1566,2221,960,3648,767,5950,894].includes(id)?0x393938:id===78?0x363435:[5349,613,2772,4165,1668,4622,4520,6933,3028,3309,290,754,6940,150,3107,3166,457,5155,6974,188,1214,6550,4877].includes(id)?accent:trim
  if(middle&&depth>.2){
    const brickBase=[508,4411,6989,4972,6865].includes(id)
    const slab=wood?accent:0xd2c6af
    box(A,B,landing-.32,step-.057,depth,wood?accent:brickBase?0xe5d3c1:apron||0x9b958a,-.027,brickBase?33:plain)
    // Back edge darkens against the wall. The drop beneath the nosing catches indirect light.
    face(A,B,landing-.12,step-.063,depth+.01,wood?accent:apron||0xa69b86,wood?47:plain,wood?1.05:.58,wood?1.64:.94)
    face(A-.034,B+.034,step-.064,step,depth+.056,slab,plain,.53,1)
    for(const side of [A-.034,B+.034]){
      const [l,q]=side<A?[-.04,depth+.056]:[depth+.056,-.04]
      panel(pt(side,step-.064,l),pt(side,step-.064,q),pt(side,step,q),pt(side,step,l),slab,plain,.53,.91)
    }
    panel(pt(A-.034,step,depth+.056),pt(B+.034,step,depth+.056),pt(B+.034,step,-.04),pt(A-.034,step,-.04),slab,wood?47:plain,wood?1.84:1,wood?1.01:cover?.41:.74)
    const count=house.shallow?1:clamp(Math.ceil((step-landing)/.183),1,6)
    for(let i=1;i<count;i++){
      const y=step-(step-landing)*i/count
      const v=depth+.284*i,c=wood?accent:0xbbae99
      box(stairs-.77,stairs+.77,landing-.24,y,v,c,v-.284)
      if(!low)face(stairs-.78,stairs+.78,y-.043,y+.007,v+.024,c,plain,.63,1.21)
    }
  }
  function lattice(l,q,y,h,v,c){
    for(const [start,end] of [[l,q],[q,l]]){
      if(start<end)batten(start,y,end,h,v,.055,c)
      else batten(end,h,start,y,v,.055,c)
    }
  }
  if(id===351&&close&&!low){
    for(const [l,q] of [[A,d-.78],[d+.78,B]]){
      const n=Math.ceil((q-l)/.313)
      for(let i=0;i<n;i++)lattice(l+(q-l)*i/n,l+(q-l)*(i+1)/n,step-.613,step-.082,depth+.016,0xede4cb)
    }
  }
  const pier=[1805,2835,2485,1316,1007,3140,6170,6606,7193,6414,1559,185,3271,714,3544,3576,2391,3600,1911,7144,726,3456,900,3674,3263].includes(id)
  const pierTile=[2391,900,726,3674].includes(id)?34:33
  const pierTone=id===6606?accent:id===900?0xa8a6a2:id===3674?0xe6e6dd:id===726?0xe2c59c:0xe8d0c3
  if(cover&&depth>.2){
    const peakPorch=id!==900&&([5858,57,2837,2103,5498,3309,6038,6940,5632].includes(id)||r.pediment),mid=(A+B)*.5
    if(middle){
      box(A-.10,B+.10,t-.132,t,depth+.19,trim,-.03,plain,true)
      if(peakPorch){
        const y=t+(id===2837?.78:id===5498?2.249:id===3309?1.4:.68)
        panel(pt(A-.10,t,depth+.19),pt(B+.10,t,depth+.19),pt(mid,y,depth+.19),null,id===5498?wall:trim,id===5498?siding:plain,1,.87,[0,0,1,0,.5,1])
        panel(pt(A-.2,t,depth+.24),pt(mid,y+.06,depth+.24),pt(mid,y+.06,-.11),pt(A-.2,t,-.11),roof,shingle)
        panel(pt(mid,y+.06,depth+.24),pt(B+.2,t,depth+.24),pt(B+.2,t,-.11),pt(mid,y+.06,-.11),roof,shingle)
        batten(A-.2,t,mid,y+.06,depth+.249,.131,trim)
        batten(mid,y+.06,B+.2,t,depth+.249,.131,trim)
      }else{
        panel(pt(A-.16,t,depth+.23),pt(B+.16,t,depth+.23),pt(B+.16,t+.37,-.032),pt(A-.16,t+.37,-.032),roof,shingle)
        panel(pt(A-.09,t,-.03),pt(A-.09,t,depth+.2),pt(A-.09,t+.34,-.03),null,trim)
        panel(pt(B+.09,t,depth+.2),pt(B+.09,t,-.03),pt(B+.09,t+.34,-.03),null,trim)
      }
    }
    if(enclosed){
      if(middle){
        box(A,B,step,t-.14,depth,wall,-.02,wallTile)
        if(r.lowerWall)face(A,B,step,step+min(.688,lowerHeight),depth+.015,color(r.lowerWall,accent),id===7191?34:siding,.817,.926)
        panel(pt(A-.036,step+.69,.12),pt(A-.036,step+.69,depth-.16),pt(A-.036,t-.25,depth-.16),pt(A-.036,t-.25,.12),white,picture)
        panel(pt(B+.036,step+.69,depth-.16),pt(B+.036,step+.69,.12),pt(B+.036,t-.25,.12),pt(B+.036,t-.25,depth-.16),white,picture)
      }
    }else{
      const col=[4698,45,6884,901,5950,1495,1551,6303,109,166,6070,894].includes(id)?0x443937:id===4937?0x254f3f:id===754?0xcdb374:[3783,4144,290,2414,3309,6831,902,6865,7189,4411].includes(id)?accent:trim
      const w=[1805,4937,2711].includes(id)?.217:id===3056?.151:id===3783?.045:id===2837?.087:id===2454?.044:.086
      for(const u of posts){
        if(id===23)continue // turned porch columns above
        const scroll=[4698,45,6884,901,5950,1495,1551,6303,109,166,6070,5498,1057,4069,6865,6989,7189,4411,3956,1562,86,2527].includes(id)
        if(scroll){
          const v=depth-.039
          if(middle)for(const x of [u-.139,u+.139])box(x-.019,x+.019,step,t-.129,v,col,v-.045,plain,true)
          if(close){
            const H=(t-.132-step)/5
            for(let j=0;j<5;j++){
              const h=step+j*H
              if(id===1057)lattice(u-.131,u+.131,h,h+H,v+.01,col)
              else{
                batten(u-.124,h,u+.124,h+H,v+.01,.025,col)
                if(!low)for(let k=0;k<7;k++){
                  const x=k*.83,y=x+.83
                  batten(u+.076*cos(x),h+.5*H+.074*sin(x),u+.076*cos(y),h+.5*H+.074*sin(y),v+.016,.019,col)
                }
              }
            }
          }
          continue
        }
        if(middle){
          box(u-w,u+w,step,t-.13,depth-.01,col,depth-.01-w*2,plain,true)
          if(pier){
            box(u-.196,u+.196,step,step+.936,depth+.102,pierTone,depth-.301,pierTile,true)
            box(u-.224,u+.224,step+.935,step+1.023,depth+.121,0xc5b8aa,depth-.32,plain,true)
          }
        }
        if(close){
          box(u-w-.043,u+w+.043,step,step+.112,depth+.033,col,depth-.053-w*2,plain,true)
          box(u-w-.039,u+w+.039,t-.244,t-.129,depth+.028,col,depth-.051-w*2,plain,true)
        }
      }
      if(close&&([4937,1805,2485,4987,4669,5950,1316,2711,894,4144,3309,290,754,763,1873,3094,6940,3328,3166,3107,188,6848,307,4328,139,5143,3760,4642,6087,4877,1214,6550,1814,2391,6903,900,6178].includes(id)||r.rails)){
        for(const [l,q] of [[A+.17,stairs-.814],[stairs+.814,B-.17]]){
          if(q-l<.1||row&&l<stairs&&id!==-51231)continue
          for(const h of [.14,.93])box(l,q,step+h,step+h+.066,depth-.033,railing,depth-.132,plain,true)
          if(id!==-51232)for(let i=l+.09;i<q;i+=.145)face(i-.023,i+.023,step+.16,step+.94,depth-.051,railing)
        }
      }
      if(id===1716&&close){
        // White lattice fills the rightmost bay. The ramp rises from the left.
        const l=B-(B-A)/3+.14,q=B-.21
        for(let i=0;i<5;i++)for(let k=0;k<5;k++)lattice(l+(q-l)*i/5,l+(q-l)*(i+1)/5,step+k*.43,step+(k+1)*.43,depth-.018,trim)
        const y=grade(A,depth+1.08)
        panel(pt(A,y,depth+1.27),pt(d+.74,step,depth+1.27),pt(d+.74,step,depth+.028),pt(A,y,depth+.028),0xbbae94)
      }
    }
  }
  // The porch continues around the photographed corner. The short return
  // has a separate roof fall, piers and a rail anchored at the outer posts.
  if(r.porch==='wrap'&&middle){
    const sides=id===953?[-1,1]:[3852,1814,3674,900,6178,6903].includes(id)?[1]:[-1]
    for(const side of sides){
      const right=side===1,span=id===953?1.92:id===3852?1.13:1.53
      const end=right?B:A,out=end+side*span,u=out-side*.14
      const l=min(end,out),q=max(end,out),back=id===3544?-6.63:id===572?-2.52:-4.12
      const wood=[1214,6550].includes(id),color=wood?accent:0xd2c6af
      box(l,q,grade(u,0)-.31,step-.069,depth-.006,wood?accent:0x938e86,back,plain,true)
      box(l,q,step-.069,step-.003,depth+.051,color,back,plain,true)
      box(l,q,t-.129,t-.004,depth+.18,trim,back,plain,true)
      const leftRoof=right?t+.359:t,rightRoof=right?t:t+.359
      panel(pt(l,t,depth+.215),pt(q,t,depth+.215),pt(q,rightRoof,0),pt(l,leftRoof,0),roof,shingle)
      panel(pt(l,leftRoof,0),pt(q,rightRoof,0),pt(q,rightRoof,back),pt(l,leftRoof,back),roof,shingle)
      panel(pt(q,t,back),pt(l,t,back),pt(end,t+.359,back),null,trim)
      for(const v of [depth-.094,back*.49,back+.161]){
        box(u-.088,u+.088,step-.008,t-.12,v+.084,trim,v-.084,plain,true)
        box(u-.133,u+.133,t-.231,t-.126,v+.135,trim,v-.133,plain,true)
        if(pier){
          box(u-.188,u+.188,step-.016,step+.948,v+.189,pierTone,v-.189,pierTile,true)
          box(u-.218,u+.218,step+.945,step+1.014,v+.219,0xc5b8aa,v-.219,plain,true)
        }
      }
      if(id===3674){
        box(u-.112,u+.112,step,step+.882,depth-.063,0xdddbcb,back,34,true)
        for(const [l,q] of [[A+.17,stairs-.814],[stairs+.814,B-.17]])box(l,q,step,step+.87,depth+.015,0xe4e1d4,depth-.22,34,true)
      }else if(wood||id===4877||id===1814||r.rails){
        for(const h of [.14,.93])box(u-.055,u+.055,step+h,step+h+.066,depth-.05,railing,back,plain,true)
      }
    }
  }
  // The two corners of Elm and Avenue C have different three-storey towers.
  // 10 South is octagonal. 12 North has square walls and a truncated cap.
  if((id===459||id===5500)&&middle){
    const south=id===459,n=south?8:4,radius=south?1.49:1.94
    const u=south?1.57:1.63,v=south?.75:.601,Y=height+(south?2.16:2.37)
    const ring=(j,r,y)=>pt(u+r*sin(j*2*PI/n),y,v+r*cos(j*2*PI/n))
    const strip=(j,r,y,H,c,t=plain,start=-.5,end=.5)=>{
      panel(ring(j+start,r,y),ring(j+end,r,y),ring(j+end,r,H),ring(j+start,r,H),c,t)
    }
    const rise=south?2.22:2.33
    for(let j=0;j<n;j++){
      strip(j,radius,-.58,step,accent,34)
      for(const [y,h] of [[step,step+2.86],[step+2.86,height],[height,Y]]){
        strip(j,radius,y,h,wall,siding)
        strip(j,radius+.061,y,y+.103,trim)
        strip(j,radius+.056,h-.123,h,trim)
        if(j<2||j===n-1){
          const count=south?1:y===height?3:y===step?1:2
          const gap=south?.138:count===1?.213:.128/count
          for(let k=0;k<count;k++){
            const l=-.5+k/count+gap,q=-.5+(k+1)/count-gap
            const sill=y+(y===height?.274:.63),lintel=h-.343
            strip(j,radius+.045,sill-.075,lintel+.075,trim,plain,l-.036,q+.036)
            strip(j,radius+.083,sill,lintel,white,sash,l,q)
          }
        }
      }
      strip(j,radius+.164,Y-.206,Y,trim)
      const k=j-.5,R=radius+.234
      panel(ring(k,R,Y),ring(k+1,R,Y),ring(k+1,south?.048:.33,Y+rise),ring(k,south?.048:.33,Y+rise),south?roof:0x995441,shingle)
    }
    box(u-.26,u+.26,Y+rise-.036,Y+rise+.031,v+.26,roof,v-.26)
    if(south)box(u-.033,u+.033,Y+rise,Y+rise+.449,v+.033,trim,v-.033)
    if(!south)for(const dx of [-.591,0,.591]){
      const mid=(crossL+crossR)*.5+dx
      face(mid-.237,mid+.237,height+.212,height+1.16,.324,trim)
      face(mid-.183,mid+.183,height+.27,height+1.08,.349,white,sash)
    }
  }
  if([459,4857,4759].includes(id)&&middle){
    // A small entrance gable sits on top of each long porch, over the stair.
    const mid=id===4759?.55*b:d,L=id===4759?1.87:1.39,V=depth+.297,H=t+(id===4759?.87:.468)
    panel(pt(mid-L,t,V),pt(mid+L,t,V),pt(mid,H,V),null,id===4857?wall:trim,siding)
    panel(pt(mid-L,t,V),pt(mid,H,V),pt(mid,H,-.017),pt(mid-L,t,-.017),roof,shingle)
    panel(pt(mid,H,V),pt(mid+L,t,V),pt(mid+L,t,-.017),pt(mid,H,-.017),roof,shingle)
    batten(mid-L,t,mid,H,V+.024,.125,trim)
    batten(mid,H,mid+L,t,V+.024,.125,trim)
    if(id===4857){
      for(const u of [...posts,d-1.07,d+1.07]){
        box(u-.229,u+.229,step,step+.956,depth+.133,accent,depth-.309,34,true)
        box(u-.254,u+.254,step+.956,step+1.047,depth+.168,0xc5b6a8,depth-.322)
        box(u-.113,u+.113,step+1.047,t-.129,depth+.033,trim,depth-.218,plain,true)
      }
      face(A,B,landing-.106,step-.07,depth+.038,accent,34)
    }
    if(id===4759)for(const [l,q] of [[A,stairs-1.11],[stairs+1.11,B]]){
      const N=Math.max(1,Math.round((q-l)/1.07))
      for(let j=0;j<N;j++){
        const x=l+j*(q-l)/N,X=l+(j+1)*(q-l)/N
        face(x,X,step+.133,step+.961,depth+.024,trim)
        face(x+.067,X-.067,step+.213,step+.876,depth+.046,0x9f9866)
      }
    }
  }
  if((id===4785||id===1725)&&middle){
    // The two foursquares have different proportions of dormer and vent.
    const u=b*(id===4785?.345:.5),w=id===4785?.903:1.52,v=-1.082,Y=height+1.21
    box(u-w,u+w,height,Y,v,wall,-3.957,siding)
    box(u-w-.11,u+w+.11,Y-.111,Y+.024,v+.111,trim,-3.96)
    panel(pt(u-w-.14,Y+.024,v+.14),pt(u+w+.14,Y+.024,v+.14),pt(u,Y+.698,v-1.21),null,roof,shingle)
    panel(pt(u-w-.14,Y+.024,-3.97),pt(u-w-.14,Y+.024,v+.14),pt(u,Y+.698,v-1.21),null,roof,shingle)
    panel(pt(u+w+.14,Y+.024,v+.14),pt(u+w+.14,Y+.024,-3.97),pt(u,Y+.698,v-1.21),null,roof,shingle)
    face(u-.353,u+.353,Y-.684,Y-.218,v+.034,trim)
    face(u-.278,u+.278,Y-.624,Y-.29,v+.043,0x403c38)
  }
  if(id===2530&&close){
    face(A,B,t-.475,t-.421,depth+.011,trim)
    for(let x=A+.078;x<B-.026;x+=.153)face(x-.023,x+.023,t-.424,t-.128,depth+.014,trim)
    if(!low)for(let x=A;x<B-.37;x+=.374)lattice(x,x+.37,step-.6,step-.089,depth+.041,trim)
  }
  if(id===3149&&middle){
    // Red Tudor chimney beside the arched entry at 37 North.
    const u=.254*b
    box(u-.741,u+.741,-.41,height+1.34,.594,wall,-.16,34)
    box(u-.591,u+.591,height+1.34,height+2.98,.54,wall,-.454,34)
    box(u-.644,u+.644,height+2.91,height+3.04,.588,wall,-.498)
    for(const x of [u-.286,u+.286])box(x-.115,x+.115,height+3.04,height+3.31,.23,0x704034,-.043)
    intersect(d-1.744,d+1.744,1.71,wall,.506)
    for(const x of [d-.974,d+.974])box(x-.233,x+.233,step-.07,step+1.76,.555,wall,.099,34)
    for(let j=0;j<16;j++){
      const arc=(a,r)=>pt(d+cos(a)*r,step+1.76+sin(a)*r,.557)
      const l=j*PI/16,q=(j+1)*PI/16
      panel(arc(l,.75),arc(l,1.209),arc(q,1.209),arc(q,.75),wall,34)
    }
  }

  if(id===6178&&middle){
    // On 326 W Olive the right turret grows out of the porch roof.
    // The faceted wall and conical roof share one ring at the cornice.
    const u=.849*b,v=.615,y=t+.324,Y=height-.167,R=1.179
    const round=(alpha,y,r)=>pt(u+r*cos(alpha),y,v+r*sin(alpha))
    for(let j=0;j<12;j++){
      const l=(j-.5)*PI/6,q=l+PI/6
      panel(round(q,y,R),round(l,y,R),round(l,Y,R),round(q,Y,R),trim,siding)
      panel(round(q,Y-.162,R+.127),round(l,Y-.162,R+.127),round(l,Y,R+.127),round(q,Y,R+.127),trim)
      panel(round(q,Y,R+.168),round(l,Y,R+.168),pt(u,Y+1.963,v),null,roof,shingle)
      if(j===3||j===1||j===5)panel(round(q,y+.335,R+.043),round(l,y+.335,R+.043),round(l,Y-.351,R+.043),round(q,Y-.351,R+.043),white,sash)
    }
    box(u-.043,u+.043,Y+1.784,Y+2.197,v+.043,accent,v-.043)
    const mid=(crossL+crossR)*.5
    for(const dx of [-.595,0,.595]){
      const x=mid+dx
      face(x-.278,x+.278,height+.087,height+.811,.327,trim)
      face(x-.217,x+.217,height+.149,height+.75,.353,white,sash)
    }
    face(.097*b,.553*b,step+2.853,step+2.998,.074,trim)
    for(let j=0;j<14;j++){
      const p=j*PI/7,q=p+PI/7,h=step+1.398
      panel(pt(d,h,.122),pt(d+.254*cos(p),h+.254*sin(p),.122),pt(d+.254*cos(q),h+.254*sin(q),.122),null,0x292222)
      batten(d+.258*cos(p),h+.258*sin(p),d+.258*cos(q),h+.258*sin(q),.146,.086,trim)
    }
  }
  if(id===900){
    // Central entrance pediment and an open second-story gallery.
    const l=d-2.27,q=d+2.27,v=depth+.573,y=t+.236,Y=y+1.126
    if(middle){
      for(const u of [l+.265,q-.265]){
        box(u-.231,u+.231,step,y,v-.04,0x9a968e,depth-.12,34,true)
        box(u-.278,u+.278,t-.131,y,v+.024,trim,depth-.179,plain,true)
      }
      box(l,q,t-.063,y,v,trim,-.051,plain,true)
      panel(pt(l,y,v),pt(q,y,v),pt(d,Y,v),null,wall)
      batten(l,y,d,Y,v+.052,.135,trim)
      batten(d,Y,q,y,v+.052,.135,trim)
      for(const u of [d-1.632,d+1.632]){
        box(u-.107,u+.107,t+.217,height-.145,depth-.094,trim,depth-.316,plain,true)
        for(const dir of [-1,1])batten(u,height-.875,u+dir*.542,height-.153,depth-.088,.078,trim)
      }
      box(d-1.74,d+1.74,height-.238,height-.058,depth-.051,trim,-.028,plain,true)
      box(d-1.751,d+1.751,t+.853,t+.939,depth-.078,trim,depth-.218,plain,true)
    }
    if(close)for(const sign of [-1,1])for(let k=0;k<16;k++){
      const x=k*.48,X=x+.48,r=.288-.013*k,R=r-.013
      batten(d+sign*(.412+r*cos(x)),y+.363+r*sin(x),d+sign*(.412+R*cos(X)),y+.363+R*sin(X),v+.048,.051,trim)
    }
  }
  if(id===2391&&middle){
    const x=(crossL+crossR)*.5
    face(x-.273,x+.273,height+.16,height+.84,.348,trim)
    face(x-.204,x+.204,height+.21,height+.791,.364,white,sash)
  }
  if(id===3308||id===726){
    const y=height+.815
    if(id===3308){
      const u=b*.737
      if(middle)for(let j=0;j<14;j++){
        const p=j*PI/7,q=p+PI/7
        panel(pt(u,y,.354),pt(u+.274*cos(p),y+.274*sin(p),.354),pt(u+.274*cos(q),y+.274*sin(q),.354),null,0x383937)
        batten(u+.273*cos(p),y+.273*sin(p),u+.273*cos(q),y+.273*sin(q),.366,.077,trim)
      }
    }else if(middle)for(const h of [-.47,0,.47]){
      face(b*.5+h-.154,b*.5+h+.154,y-.219,y+.219,.021,trim)
      face(b*.5+h-.115,b*.5+h+.115,y-.17,y+.17,.039,0x585854)
    }
  }
  if(id===1814){
    // 214 W Pine — two round-headed dormers and the forward balcony.
    if(middle){
      for(const u of [.303*b,.744*b]){
        const y=height+1.13,v=-.83
        box(u-.898,u+.898,height,y,v,wall,-4.32,siding)
        face(u-.513,u+.513,height+.128,y,v+.039,white,sash)
        for(let j=0;j<9;j++){
          const alpha=PI*j/9,beta=PI*(j+1)/9
          const l=u+.897*cos(beta),q=u+.897*cos(alpha),Y=y+.863*sin(beta),H=y+.863*sin(alpha)
          panel(pt(l,Y,v),pt(q,H,v),pt(q,H,-4.32),pt(l,Y,-4.32),roof,shingle)
          panel(pt(u,y,v),pt(q,H,v),pt(l,Y,v),null,trim)
          const lip=theta=>pt(u+.489*cos(theta),y+.413*sin(theta),v+.057)
          panel(pt(u,y,v+.057),lip(alpha),lip(beta),null,0x3b3939)
          batten(l,Y,q,H,v+.058,.13,accent)
        }
      }
      const U=d-1.725,V=d+1.725
      box(U,V,t-.181,t+.381,depth+.415,trim,.03,plain,true)
      for(const u of [U+.18,U+.437,V-.437,V-.18])box(u-.087,u+.087,step,t-.17,depth+.32,trim,depth+.115,plain,true)
      box(U,V,t+1.224,t+1.319,depth+.386,accent,depth+.274,plain,true)
      for(let j=0;j<12;j++){
        const x=j*PI/12,X=(j+1)*PI/12
        batten(d+1.246*cos(x),t-.531+.362*sin(x),d+1.246*cos(X),t-.531+.362*sin(X),depth+.419,.13,trim)
      }
    }
    if(close)for(let u=d-1.661;u<d+1.691;u+=.145)face(u-.033,u+.033,t+.377,t+1.231,depth+.33,trim)
  }
  if(row){
    // Three different porch treatments photographed together on W Walnut.
    const stain=id===-51230?0xa6533b:id===-51231?0x86543b:0x5c3b34
    const level=grade(d,depth+1.12),p=d+.812,q=B-.08
    if(middle){
      const upper=bays(r,a,b,true)[0]
      const stone=id===-51232?0xbcb1a2:0xe2dac8
      box(upper.u-.723,upper.u+.723,step+5.169,step+5.37,.137,stone,-.011)
      box(d-.704,d+.704,step+2.184,step+2.33,.104,stone,-.03)
      // The concrete stair, taller timber stair and dark stair have different weathering.
      const count=clamp(Math.ceil((step-landing)/.183),1,6)
      const tread=id===-51230?0xab9280:id===-51231?0x79594d:0x513f34
      for(let k=1;k<count;k++){
        const y=step-(step-landing)*k/count,v=depth+.284*k
        face(d-.763,d+.763,y-(step-landing)/count,y,v+.043,tread,plain,.68,1.1)
        panel(pt(d-.766,y+.012,v+.048),pt(d+.766,y+.012,v+.048),pt(d+.766,y+.012,v-.241),pt(d-.766,y+.012,v-.241),tread)
      }
      face(A,B,level-.09,step-.057,depth+.037,0x372b28,plain,.67,.86)
      for(const u of [A+.136,d-.904,d+.925,B-.136]){
        box(u-.141,u+.141,level-.2,step-.063,depth+.092,stain,depth-.092,34,true)
      }
      box(A-.043,B+.043,step-.121,step+.006,depth+.092,stain,depth+.042)
      // Low curb along the lawn, interrupted at each walk. These segments
      // follow the grade and stop short of the road and the shared sidewalk.
      const v=id===-51230?4.39:id===-51231?4.185:4.052
      for(const [l,h] of [[-.58,d-.799],[d+.799,b+.577]]){
        const y=grade(l,v),Y=grade(h,v),lip=id===-51230?.264:id===-51231?.342:.287
        const tone=id===-51230?0xc6b4a2:id===-51231?0xb7a08d:0xa99a87
        panel(pt(l,y-.187,v),pt(h,Y-.184,v),pt(h,Y+lip,v),pt(l,y+lip,v),tone,plain,.47,.98)
        panel(pt(l,y+lip,v),pt(h,Y+lip,v),pt(h,Y+lip,v-.247),pt(l,y+lip,v-.247),tone)
        panel(pt(h,Y-.191,v-.247),pt(l,y-.19,v-.247),pt(l,y+lip,v-.247),pt(h,Y+lip,v-.247),tone)
        panel(pt(l,y-.176,v-.247),pt(l,y-.176,v),pt(l,y+lip,v),pt(l,y+lip,v-.247),tone)
        panel(pt(h,Y-.176,v),pt(h,Y-.176,v-.247),pt(h,Y+lip,v-.247),pt(h,Y+lip,v),tone)
      }
      const z=grade(d,v)
      for(let k=0;k<2;k++)box(d-.804,d+.804,z-.133,z+.221-k*.108,v+.21*k,tread,v+.21*k-.274)
    }
    if(close){
      const latticeColor=id===-51232?0x9d7056:id===-51231?0xbea38b:0xb9654e
      const lower=max(level,step-.843),rows=low?2:3,cols=low?10:15
      for(let k=0;k<rows;k++)for(let j=0;j<cols;j++){
        const a=lower+(step-lower-.12)*k/rows,b=lower+(step-lower-.12)*(k+1)/rows
        lattice(p+(q-p)*j/cols,p+(q-p)*(j+1)/cols,a,b,depth+.052,latticeColor)
      }
      if(id===-51232)for(let k=0;k<11;k++){
        const a=p+(q-p)*k/11,b=p+(q-p)*(k+1)/11
        lattice(a,b,step+.14,step+.529,depth+.042,0xc7ac93)
        lattice(a,b,step+.529,step+.931,depth+.042,0xc7ac93)
      }
    }
  }
  if(id===3056||id===6350||id===7193){
    // Elevated galleries under the colonnade and the two screened bays.
    const colonial=id===3056,screen=id===7193
    const l=colonial?A:screen?.446*b:.536*b,q=colonial?B:b-.126,y=step+2.875,H=height-.146
    const v=depth-.037
    if(middle){
      box(l,q,y-.241,y,v+.067,trim,-.03,plain,true)
      box(l,q,y+.831,y+.911,v+.041,trim,v-.129,plain,true)
      for(const u of [l+.088,q-.088]){
        box(u-.104,u+.104,y,H,v+.037,trim,v-.171,plain,true)
        box(u-.143,u+.143,H-.169,H,v+.084,trim,v-.197,plain,true)
      }
      if(screen){
        box(l,q,y-.039,y+.843,v,wall,v-.131,siding)
        for(const u of [l+.207,(l+q)/2])face(u,u+(q-l)/2-.236,y+.843,H-.109,v-.123,0x404443)
        box((l+q)/2-.039,(l+q)/2+.039,y+.838,H-.065,v,trim,v-.132)
        box(l-.092,q+.128,H-.086,H+.171,v+.138,trim,-.059)
      }else if(!colonial){
        box(l-.127,q+.12,H-.036,H+.135,v+.175,trim,-.054)
        const mid=(l+q)*.5
        intersect(l,q,crossH+.102,wall,v+.077)
        face(mid-.633,mid+.633,height+.124,height+.869,v+.135,trim)
        for(const x of [mid-.549,mid+.045])face(x,x+.502,height+.183,height+.798,v+.16,white,sash)
        for(const u of [mid-.145,mid+.145])box(u-.058,u+.058,y,H,v,trim,v-.128)
      }else{
        box(A,B,landing-.081,step-.087,depth+.091,0xeab9a4,depth-.14,33,true)
        face(.006*b,.996*b,-.11,step-.036,.023,0xeab9a4,33)
      }
    }
    if(close&&!screen)for(let x=l+.206;x<q-.184;x+=.143)face(x-.03,x+.03,y,y+.847,v-.048,trim)
  }
  if(id===5950){
    if(middle){
      for(const slot of [...front,...bays(r,a,b,true)]){
        const {u,width}=slot
        if(slot.type==='d')continue
        const h=step+(front.includes(slot)?2.196:5.114),w=width*.5+.223,v=pushed(u)+.167
        for(const x of [u-w,u+w])box(x-.067,x+.067,h-.36,h+.131,v,accent,v-.117)
        for(let k=0;k<6;k++){
          const j=k/3-1,J=(k+1)/3-1
          batten(u+w*j,h+.139+.187*(1-j*j),u+w*J,h+.139+.187*(1-J*J),v+.027,.166,accent)
        }
      }
    }
    if(close){
      const mid=(crossL+crossR)*.5
      for(const dir of [-1,1]){
        const f=(j,y)=>[mid+dir*(crossR-crossL)*.49*j,height+crossH*(1-j)-y]
        for(let k=0;k<7;k++){
          const [x,y]=f((k+.086)/7,.107),[X,Y]=f((k+.945)/7,.107),[m,h]=f((k+.5)/7,.432)
          batten(x,y,m,h,crossDepth+.078,.046,trim)
          batten(m,h,X,Y,crossDepth+.078,.046,trim)
        }
      }
      box(mid-.049,mid+.049,height+crossH-.743,height+crossH+.264,crossDepth+.096,trim,crossDepth-.012)
    }
  }
  if(id===5482&&middle){
    for(let i=0;i<posts.length-1;i++){
      const l=posts[i]+.053,q=posts[i+1]-.053
      if(q-l<.18)continue
      face(l,q,step+.055,t-.153,depth-.161,0x4f504f,plain,.48,.82)
      face(l,q,step+.915,step+.975,depth-.127,0xe8e5d8)
    }
  }
  if(id===4987&&close){
    const x=(crossL+crossR)*.5,H=height+crossH-.672
    for(const side of [-1,1])for(let k=0;k<14;k++){
      const u=k*.556,U=u+.556,R=.323-.016*k
      batten(x+side*(.365+R*cos(u)),H+R*sin(u),x+side*(.365+(R-.016)*cos(U)),H+(R-.016)*sin(U),crossDepth+.062,.068,trim)
    }
  }
  if(id===3100&&middle){
    face(d-.54,d+.54,step+2.152,step+2.429,.118,0x323433)
    box(d-.627,d+.627,step+2.416,step+2.502,.146,trim,.017)
    for(const x of [A+.161,A+.398,max(A+.976,d-.819),B-.157])box(x-.064,x+.064,step,t-.119,depth+.013,trim,depth-.117,plain,true)
    face(A,B,-.116,step-.105,depth+.035,0x3c3029)
    for(const x of [A+.136,d-.841,B-.144])box(x-.159,x+.159,-.159,step-.073,depth+.068,0xaca498,depth-.161,34,true)
  }
  if(id===5858&&middle){
    const [u,v]=loc(p[1]),[U,V]=loc(p[2]),len=U-u
    const z=x=>v+(V-v)*(x-u)/len+.074
    const center=u+.261*len
    for(const fraction of [.13,.389,.775]){
      const x=u+len*fraction
      panel(pt(x-1.421,-.08,z(x-1.421)),pt(x+1.421,-.08,z(x+1.421)),pt(x+1.421,2.335,z(x+1.421)),pt(x-1.421,2.335,z(x-1.421)),trim,garage)
    }
    const x=u+len*.927
    entry({u:x,type:'d',width:.843},z(x))
    panel(pt(u,height,v),pt(u+.524*len,height,z(u+.524*len)),pt(center,height+1.187,z(center)),null,wall,siding)
    for(const sign of [-1,1]){
      const x=center+sign*.276*len
      batten(center,height+1.198,x,height-.097,z(center)+.138,.151,trim)
    }
    for(let j=0;j<13;j++){
      const angle=PI*2*j/13
      batten(center+.113*cos(angle),height+.416+.113*sin(angle),center+.386*cos(angle),height+.416+.386*sin(angle),z(center)+.164,.079,trim)
    }
    const [l,F]=loc(p[5]),[q,G]=loc(p[6])
    glazing({u:l+.413*(q-l),width:1.75,type:'p'},step+.911,step+2.025,F+.413*(G-F))
  }

  if(id===2454&&close){
    // Individually mounted, descending numerals to the left of the screen door.
    const ink=0x231e1d
    function arc(u,h,w,H,s=0,S=PI*2,n=10){
      for(let k=0;k<n;k++){
        const a=s+(S-s)*k/n,b=s+(S-s)*(k+1)/n
        batten(u+w*cos(a),h+H*sin(a),u+w*cos(b),h+H*sin(b),.054,.046,ink)
      }
    }
    const u=d-1.78,h=step+1.526
    arc(u,h+.063,.087,.069,-PI*.5,PI*.86,7)
    arc(u,h-.061,.087,.069,-PI*.86,PI*.5,7)
    arc(u+.273,h-.112,.083,.13)
    arc(u+.553,h-.283,.083,.07)
    arc(u+.553,h-.153,.074,.063)
  }
  // Short uncovered stairs and decks with visible handrails.
  const openRail=[7191,6606,3100,3056,6038,1810,5991,3203,6071,3212,6948,4186,1439,6317,6884,5049,1566,2221,960,3648,767,5155,6974,5349,613,2772,6489,4165,1668,4622,757,1650,4520,6933,3028,78].includes(id)||r.porch==='stoop'&&r.rails
  if(openRail&&middle){
    const railWidth=[3056,6038,1810,5991,3203,6071,3212,6948,4186,1439,6317,6884,5049,1566,2221,960,3648,767,5349,613,6933,78,6974].includes(id)?.022:.038
    const span=clamp((B-A)*.46,.7,.844)
    const h=id===1668?1.127:id===757?.72:.88
    const run=depth+.284*(clamp(Math.ceil((step-landing)/.183),1,6)-1)
    for(const side of [-1,1]){
      const x=stairs+side*span,l=x-railWidth,q=x+railWidth,V=max(run,depth+.12)
      box(l,q,step,step+h,depth,railing,depth-railWidth*2,plain,true)
      box(l,q,landing-.187,landing+h,V,railing,V-railWidth*2,plain,true)
      panel(pt(l,landing+h,V),pt(q,landing+h,V),pt(q,step+h,depth),pt(l,step+h,depth),railing)
      for(const u of [l,q]){
        const [a,A,b,B]=u===l?[step+h,depth,landing+h,V]:[landing+h,V,step+h,depth]
        panel(pt(u,a-.069,A),pt(u,b-.069,B),pt(u,b,B),pt(u,a,A),railing)
      }
    }
  }
  if(id===457||id===150||openRail&&id!==3056){
    for(const [l,q] of [[A+.05,stairs-.803],[stairs+.803,B-.05]]){
      if(q-l<.15)continue
      if(middle){
        for(const x of [l,q])box(x-.061,x+.061,step,step+.998,depth-.02,railing,depth-.15,plain,true)
        box(l-.08,q+.08,step+.923,step+1.01,depth-.016,railing,depth-.163,plain,true)
      }
      if(close)for(let x=l+.18;x<q;x+=.138)face(x-.032,x+.032,step+.035,step+.925,depth-.075,railing)
    }
  }
  if(id===2837){
    // 261 W Vine · open west carport with X-shaped trellis piers, ribbed
    // burgundy fascia and crossed rails, and a small dark eagle in the pediment.
    if(middle){
      box(.064,a+.01,2.75,3.22,.06,accent,-6.65,plain,true)
      box(.064,a+.01,3.22,3.37,.09,trim,-6.65,plain,true)
      for(const u of [.45,4.79])for(const v of [-.41,-6.25]){
        box(u-.315,u+.315,-.23,.63,v+.16,trim,v-.18,plain,true)
        box(u-.315,u+.315,2.31,2.76,v+.16,trim,v-.18,plain,true)
        for(const x of [u-.32,u+.32])box(x-.043,x+.043,.61,2.35,v+.15,trim,v-.17,plain,true)
        for(let j=0;j<2;j++)lattice(u-.32,u+.32,.62+j*.844,1.46+j*.844,v+.163,trim)
      }
      box(.128,a-.064,3.79,3.85,.06,trim,-.041,plain,true)
      for(let i=0;i<5;i++){
        const u=.128+(a-.192)*i/4
        box(u-.031,u+.031,3.34,3.82,.06,trim,-.056)
        if(i<4)lattice(u,u+(a-.192)/4,3.35,3.8,.073,trim)
      }
      for(const u of [d-.697,d+.697]){
        for(const v of [depth,depth+.74])box(u-.023,u+.023,-.02,step+.68,v+.028,trim,v-.028)
        box(u-.035,u+.035,step+.67,step+.726,depth+.84,trim,depth-.12)
      }
      const v=depth+.227,ink=0x292721
      for(const side of [-1,1]){
        const p=(x,y)=>pt(d+x*side,t+y,v)
        const wing=[p(.014,.238),p(.422,.423),p(.13,.452)]
        if(side===-1)wing.reverse()
        panel(...wing,null,ink)
        batten(d,t+.25,d+side*.21,t+.17,v+.014,.055,ink)
        for(let i=0;i<4;i++)batten(d+side*(.12+i*.061),t+.39,d+side*(.27+i*.057),t+.33+.033*i,v+.023,.046,ink)
      }
      face(d-.043,d+.043,t+.182,t+.5,v+.03,ink)
      face(d-.087,d+.027,t+.448,t+.49,v+.036,ink)
    }
    if(close){
      // Continuous ribbed metal sample avoids high-frequency slat shimmer.
      face(.082,a-.013,2.765,3.207,.086,0xf24c57,48,1.33,1.75)
      face(.089,a-.019,2.757,2.809,.09,0x762834)
      face(.089,a-.019,3.177,3.213,.09,0xb64b53)
      for(const u of [.45,4.79])for(let i=-2;i<=2;i++){
        face(u+.105*i-.012,u+.105*i+.012,.024,.62,-.237,0x897e75)
        face(u+.105*i-.012,u+.105*i+.012,2.34,2.74,-.237,0x897e75)
      }
    }
  }
  if([5251,2090,5953,2448,4294,5922,6492].includes(id)&&middle){
    const tone=({5251:0x345244,2090:0x445e86,5953:0x5f5348,2448:0x535862,5922:0x398057})[id]||0x888a8d
    for(const {type,u,width} of front){
      if(type==='d'||type==='g'||type==='-'||id===2090&&u<d||id===5922&&u>d)continue
      const y=step+2.219,n=[5953,2448,2090,5922].includes(id)?9:1,w=width+.25
      for(let j=0;j<n;j++){
        const l=u-w*.5+w*j/n,q=l+w/n,c=j%2?trim:tone
        panel(pt(l,y-.294,.619),pt(q,y-.294,.619),pt(q,y+.068,.039),pt(l,y+.068,.039),c)
        face(l,q,y-.389,y-.294,.619,c)
      }
    }
  }
  if((id===6391||id===6601)&&middle){
    box(-.724,.014,-.229,height-.127,-3.23,wall,-6.594,siding,true)
    box(-.829,.014,height-.13,height+.077,-3.15,trim,-6.665,plain,true)
    for(const y of [step+.69,step+3.563]){
      panel(pt(-.76,y,-5.719),pt(-.76,y,-4.1),pt(-.76,y+1.431,-4.1),pt(-.76,y+1.431,-5.719),white,picture)
    }
  }
  if(id===7154&&middle){
    // East-facing extension, with a flat, open carport in the notch.
    box(b,b+4.24,2.42,2.64,-.18,trim,-8.09,plain,true)
    for(const v of [-.38,-7.71])box(b+3.91,b+4.06,-.47,2.43,v,accent,v-.16,plain,true)
  }
  if(middle&&(id===1094||id===1643||r.carport&&id!==2837)){
    const left=r.carport==='left',l=left?a-3.43:b,q=left?a:b+3.43
    box(l,q,2.456,2.611,-.372,trim,-6.29,plain,true)
    const x=left?l+.155:q-.155
    for(const v of [-.58,-5.938])box(x-.056,x+.056,grade(x,v)-.156,2.47,v+.055,trim,v-.055,plain,true)
  }
  if(middle&&id===599)for(const [l,q] of [[A+.164,A+1.279],[B-1.279,B-.164]]){
    for(let i=0;i<3;i++)for(let j=0;j<6;j++){
      lattice(l+(q-l)*i/3,l+(q-l)*(i+1)/3,step+j*.381,step+(j+1)*.381,depth-.013,trim)
    }
  }
  if(id===290&&close){
    for(let u=a+.24;u<b-.13;u+=.337)box(u-.013,u+.013,step,height-.158,.028,wall)
  }
  if([6208,3176,5950,3493,6831,2103,6391,4939,150,6940,6601].includes(id)&&close&&depth>.2){
    for(let u=A+.017;u<B-.24;u+=.255)lattice(u,u+.255,landing,step-.07,depth+.03,[4939,150,6940].includes(id)?accent:trim)
  }
  if(id===701&&middle){
    const u=A+.18
    box(u-.221,u+.221,step,step+.78,depth+.07,0xf5d6bc,depth-.351,33,true)
    for(let i=0;i<5;i++)lattice(u-.137,u+.137,step+.78+i*.3,step+1.08+i*.3,depth+.08,0x3f4149)
  }
  if([6208,894,1936,3963,1007,744,4186,4931,3140,166,1684,6865,339,185,5922,-51230].includes(id)&&middle){
    const x=peak==='cross'?(crossL+crossR)*.5:(wallStart+wallFront)*.5
    const h=height+(half?1.931:peak==='cross'?crossH*.386:id===-51230?.53:.74)
    const v=peak==='cross'?crossDepth+.042:.042
    face(x-.193,x+.193,h,h+.28,v,0x837d6e,1)
    for(let i=0;i<5;i++)face(x-.168,x+.168,h+.033+i*.046,h+.053+i*.046,v+.014,trim)
  }
  if([3493,3203,5631,4702,6081,6089,6940,4584,4054,1995,4537,3798].includes(id)&&middle){
    const x=peak==='cross'?(crossL+crossR)*.5:(wallStart+wallFront)*.5
    const h=height+(half?2.08:peak==='cross'?crossH*.445:.755)
    const v=peak==='cross'?crossDepth+.048:.048
    const n=[3203,5631,6081,4584,4054,6940,3798].includes(id)?16:8
    for(let k=0;k<n;k++){
      const a=(k+.5)*PI*2/n,b=a+PI*2/n
      const p=(d,a)=>pt(x+cos(a)*d,h+sin(a)*d,v)
      panel(pt(x,h,v),p(.168,a),p(.168,b),null,0x6e6863)
      panel(p(.168,a),p(.236,a),p(.236,b),p(.168,b),trim)
    }
  }
}
