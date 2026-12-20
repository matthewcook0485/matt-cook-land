import {parkingLayout,fittedSpaces} from './parking-fit.js'
// Canton daytime traffic. The directional lanes, tempos and walkers are game
// choreography. Coordinates follow the site's street graph in metres.
import {laneOffset,signalAt,stopAt,squareParking} from './roadside.js'
const {sin,cos,atan2,min,max,sqrt,abs,hypot,PI,floor}=Math
const clamp=(n,a,b)=>max(a,min(b,n)), tau=2*PI, sq=n=>n*n
const turn=(a,b,w)=>a+atan2(sin(b-a),cos(b-a))*w
const paints=[0xb5bbc3,0x181e28,0x9d171d,0xe8e6de,0x4e6473,0x173f6b,0xb3a690,0x203833,0x565d67,0x541827,0x7a848e]
const shirts=[0x474275,0x375567,0x235957,0x9a503f,0xa09371,0x232c37,0xca9d52,0x74334b,0xc9d0d1]
const rgb=h=>[(h>>16)/255,(h>>8&255)/255,(h&255)/255]

function roads(graph) {
 const arms=new Map(), incoming=new Map(), cells=new Map(), key=(i,j)=>256*j+i
 const put=(map,id,v)=>{if(!map.has(id))map.set(id,[]);map.get(id).push(v)}
 for (const r of Object.values(graph.edges)) {
  if(!r.playable||!r.name||r.class==='alley'||r.class==='private_service'||r.length_m<1)continue
  const major=r.class==='secondary', core=/Main St|Side Sq|Elm St|Chestnut St|1st Ave|Locust St|Walnut St|N 4th Ave|11th Ave|Vine St|Ash St|Hickory St/.test(r.name)
  for(const dir of [1,-1]){
   const pts=dir===1?r.xz:r.xz.slice().reverse(), p=[], u=dir===1?r.u:r.v, v=dir===1?r.v:r.u
   let len=0
   for(const [x,z] of pts){
    if(p.length){
     const a=p.at(-1),d=hypot(a.x-x,a.z-z)
     if(d<.1)continue
     len+=d;a.dx=(x-a.x)/d;a.dz=(z-a.z)/d
    }
    p.push({x,z,len})
   }
   if(!len)continue
   const a=p[0],b=p.at(-2), trim=min(8,len*.31)
   const e={u,v,p,len,trim,dx:b.dx,dz:b.dz,ax:a.dx,az:a.dz,name:r.name,road:r,
    offset:laneOffset(r),priority:major?4:core?2:1,
    pace:major?13.5:core?10.5:8.8}
   put(arms,u,e);put(incoming,v,e)
   if(len>29){
    for(let s=14;s<len-12;s+=40){
     const at=lane(e,s)
     put(cells,key(floor(at.x/160),floor(at.z/160)),{e,s,x:at.x,z:at.z})
    }
   }
  }
 }
 // Only revisit inbound streets when their outbound route becomes a dead
 // end. Removing entries in place keeps the original seeded turn order.
 const dead=[]
 for(const list of arms.values())for(const e of list){
  e.options=(arms.get(e.v)||[]).filter(a=>a.v!==e.u&&e.dx*a.ax+e.dz*a.az>-.56)
  if(!e.options.length)dead.push(e)
 }
 while(dead.length){
  const end=dead.pop()
  for(const e of incoming.get(end.u)||[]){
   const i=e.options.indexOf(end)
   if(i===-1)continue
   e.options.splice(i,1)
   if(!e.options.length)dead.push(e)
  }
 }
 return (x,z,r)=>{
  let choices=[]
  for(let i=floor((x-r)/160);i<=floor((x+r)/160);i++)
   for(let j=floor((z-r)/160);j<=floor((z+r)/160);j++){
    const group=cells.get(key(i,j))
    if(group)for(const a of group)if(a.e.options.length&&sq(a.x-x)+sq(a.z-z)<r*r)choices.push(a)
   }
  return choices
 }
}

// Average the tangent either side of noisy vertices before offsetting the lane.
function lane(e,s,ofs=e.offset){
 // The three samples are in increasing distance order. Walk the polyline
 // once without allocating coordinate arrays for each sample.
 const p=e.p
 let i=1,X,Z
 function at(d){
  while(i<p.length-1&&p[i].len<d)i++
  const a=p[i-1],u=clamp(d-a.len,0,p[i].len-a.len)
  X=a.x+a.dx*u;Z=a.z+a.dz*u
 }
 at(s-2.5)
 const u=X,v=Z
 at(s)
 const x=X,z=Z
 at(s+2.5)
 const n=hypot(X-u,Z-v)||1
 const dx=(X-u)/n,dz=(Z-v)/n
 return {x:x+dz*ofs,z:z-dx*ofs,dx,dz}
}

function path(start,s,rand){
 let cursor=0,e=start,here=s
 const pts=[],marks=[]
 function add(p){
  const last=pts.at(-1)
  if(last){
   const d=hypot(p.x-last.x,p.z-last.z)
   if(d<.02)return
   cursor+=d
  }
  pts.push({x:p.x,z:p.z,d:cursor,pace:e.pace})
 }
 function extend(){
  let next,highest=-1
  for(const o of e.options){
   const score=(e.name===o.name?6:e.dx*o.ax+e.dz*o.az>.8?4:1)*(.7+rand()*1.4)*(.3+rand())
   if(score>highest){highest=score;next=o}
  }
  const a=lane(e,e.len-e.trim),b=lane(next,next.trim)
  for(let i=here;i<e.len-e.trim;i+=3.6)add(lane(e,i))
  add(a)
  const h=hypot(b.x-a.x,b.z-a.z),angle=a.dx*b.dx+a.dz*b.dz
  const mark={d:cursor+e.trim,id:e.v,dx:e.dx,dz:e.dz,turn:angle<.82,direction:Math.sign(a.dz*b.dx-a.dx*b.dz),
    stop:stopAt(e.v,e.dx,e.dz),cross:e.options.length>1,served:false,wait:0}
  marks.push(mark)
  // Quadratic blends for sharp turns follow the corner exactly up to
  // offset. Hermite endpoint tangents avoid a steering snap at the join.
  const k=angle>.7?h*.32:h*.39
  for(let i=1;i<=9;i++){
   const t=i/9,q=1-t,w=t*t*(3-2*t)
   add({x:a.x+(b.x-a.x)*w+3*k*q*t*(q*a.dx-t*b.dx),
        z:a.z+(b.z-a.z)*w+3*k*q*t*(q*a.dz-t*b.dz)})
  }
  mark.d=(cursor+mark.d-e.trim)*.5
  e=next;here=next.trim
 }
 function ensure(at){
  while(cursor<at+52)extend()
  while(pts.length>2&&pts[1].d<at-5)pts.shift()
  while(marks.length&&marks[0].d<at-8)marks.shift()
 }
 function sample(at){
  let i=1
  while(i<pts.length-1&&pts[i].d<at)i++
  const a=pts[i-1],b=pts[i],w=clamp((at-a.d)/(b.d-a.d),0,1)
  return {x:a.x+(b.x-a.x)*w,z:a.z+(b.z-a.z)*w,pace:a.pace}
 }
 ensure(0)
 return {ensure,sample,marks}
}

export function makeTraffic(scene,terrain,graph,houses,low,street){
 const B=BABYLON
 if(!scene.getEngine().getCaps().instancedArrays)return Object.assign(()=>null,{blocked:()=>false,movingHit:()=>false})
 const around=roads(graph),render=fleet(scene,low),parked=parking(terrain,houses,street,low)
 const cars=[],people=[],range=low?170:230,slots=low?9:16
 let seed=1711007,last,rx=1e6,rz=1e6,next=0
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const pick=a=>a[floor(a.length*rand())]
 const occupied=(x,z,r)=>houses.blocked(x,z,r)||terrain.blocked(x,z,r)
 function fill(x,z,reset,cx,cz){
  const near=around(x,z,range),town=hypot(x,z)<365
  if(!near.length)return
  const npcs=min(slots,Math.ceil(near.length*.34))
  const walkers=min(low?4:8,town?8:near.some(a=>a.e.priority>1)?4:2)
  const candidates=[]
  for(const a of near){
   const d=hypot(a.x-x,a.z-z)
   if(d<range-8&&d>(reset?15:range*.70))candidates.push({a,d,score:rand()*a.e.priority/(reset?.3+d/range:1)})
  }
  candidates.sort((a,b)=>b.score-a.score)
  for(const {a:{e,s}} of candidates){
   if(cars.length>=npcs)break
   const at=clamp(s+rand()*14-7,9,e.len-12),p=lane(e,at)
   if(hypot(p.x-x,p.z-z)<11||hypot(p.x-cx,p.z-cz)<11||occupied(p.x,p.z,1.12))continue
   if(cars.some(c=>hypot(c.x-p.x,c.z-p.z)<(reset?27:19)))continue
   const track=path(e,at,rand),type=pick([0,0,0,1,1,2,2,3])
   const ahead=track.sample(2.5),yaw=atan2(ahead.x-p.x,ahead.z-p.z)
   cars.push({track,x:p.x,z:p.z,d:0,yaw,sin:sin(yaw),cos:cos(yaw),type,speed:min(6,e.pace*.6),
    paint:rgb(type===3&&rand()<.6?0xf6f2e9:pick(paints)),speedFactor:.81+.22*rand(),
    brake:0,avoid:0,steer:0,spin:0,height:type===2?.39:.343})
  }
  if(people.length>=walkers)return
  const pool=near.filter(a=>a.e.road.city_m&&hypot(a.x-x,a.z-z)<(low?90:132)&&a.e.len>45)
  pool.sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))
  for(const {e,s} of pool){
   if(people.length>=walkers)break
   if(!reset&&hypot(lane(e,s).x-x,lane(e,s).z-z)<(low?61:85))continue
   const walk=e.road.walk?.[e.u===e.road.u?0:1]
   if(walk===-1)continue
   const ofs=e.road.halfWidth?e.road.halfWidth+(walk?walk*.1:1.08):e.priority===4?7.48:6.38
   const safe=d=>{
    const p=lane(e,d,ofs)
    if(occupied(p.x,p.z,.43)||parked.blocked(p.x,p.z,.38)||street?.blocked(p.x,p.z,.42)||terrain.surface(p.x,p.z)!=='concrete')return false
    if(p.x>-13.5&&p.x<16.5&&p.z>-38&&p.z<41)return false
    return true
   }
   if(!safe(s))continue
   let a=s,b=s
   while(a>14&&s-a<30&&safe(a-1.4))a-=1.4
   while(b<e.len-14&&b-s<30&&safe(b+1.4))b+=1.4
   if(b-a<12)continue
   const d=a+(b-a)*(.22+rand()*.56),p=lane(e,d,ofs)
   if(hypot(x-p.x,z-p.z)<8||people.some(c=>c.e===e||hypot(c.x-p.x,c.z-p.z)<8))continue
   const dir=rand()<.5?1:-1
   people.push({x:p.x,z:p.z,d,a,b,e,ofs,dir,wait:0,yaw:atan2(p.dx*dir,p.dz*dir),speed:1.14+rand()*.32,
    paint:rgb(pick(shirts)),tone:rand(),hair:rand(),size:.9+rand()*.16,pace:rand()*tau})
  }
 }
 function step(dt,x,z,drive,cx,cz,clock){
  // Yield to pedestrians, waiting traffic, and whichever vehicle first
  // entered the gap at a crossing. Stops are scheduled in physical metres.
  for(const c of cars){
   const {track,d}=c
   track.ensure(d)
   let cap=track.sample(d).pace*c.speedFactor,offset=0,hard=1000
   const stop=(gap,other=0)=>{
    cap=min(cap,sqrt(max(0,other*other+9.2*max(0,gap))))
    hard=min(hard,max(0,gap)+other*dt)
   }
   c.blink=0
   for(const m of track.marks){
    const gap=m.d-d
    if(gap>41)break
    if(m.turn){
     cap=min(cap,sqrt(20+9.8*max(0,gap-9)))
     if(!c.blink&&gap<29)c.blink=m.direction
    }
    if(gap<3)continue
    const signal=signalAt(m.id,m.dx,m.dz,clock)
    const left=gap-12.8
    if(!m.served){
     if(signal){
      if(signal==='green'&&left<.8||signal==='amber'&&left<c.speed*c.speed/8||left<-.1)m.served=true
      else if(signal!=='green')stop(left)
     }else if(m.stop){
      if(left<.2&&c.speed<.35)m.wait+=dt
      if(m.wait>.95||left<-.1)m.served=true
      else stop(left)
     }
    }
    if(m.cross&&gap<25&&gap>10){
     for(const o of cars)if(o!==c&&abs(c.sin*o.sin+c.cos*o.cos)<.86){
      const other=o.track.marks.find(k=>k.id===m.id)
      if(!other)continue
      const ahead=other.d-o.d
      if(ahead>-7&&(ahead<10||(!signal&&ahead<gap&&o.speed>.65&&ahead/max(.1,o.speed)<3)))stop(gap-10)
     }
    }
   }
   function watch(X,Z,r,v=0,parked=false){
    const dx=X-c.x,dz=Z-c.z,a=dx*c.sin+dz*c.cos,b=dx*c.cos-dz*c.sin
    if(a<0||a>38||abs(b)>=r)return
    if(parked&&b>1&&a<24){offset=min(offset,-min(1.5,r+.48-b)*clamp((24-a)/14,0,1));return}
    const clear=a-(r<1.6?4:6)
    stop(clear-v*.47,min(max(0,v),max(0,v+clear*1.8)))
   }
   watch(x,z,drive?2.03:1.42)
   if(!drive)watch(cx,cz,2.12,0,true)
   for(const o of cars)if(o!==c)watch(o.x,o.z,2.1,max(0,(c.sin*o.sin+c.cos*o.cos)*o.speed))
   const prev=c.speed
   c.speed=max(0,min(prev+dt*2.45,max(prev-dt*6.5,cap),hard/dt))
   c.brake+=(Number(prev-c.speed>dt*.7||c.speed<.5)-c.brake)*min(1,dt*12)
   const nextD=c.d+c.speed*dt
   const p=track.sample(nextD),q=track.sample(nextD+1.72),b=track.sample(nextD-1.72)
   const a=atan2(q.x-b.x,q.z-b.z),delta=atan2(sin(a-c.yaw),cos(a-c.yaw))
   const heading=turn(c.yaw,a,1-Math.exp(-dt*20)),sn=sin(heading),cs=cos(heading)
   const avoid=c.avoid+(offset-c.avoid)*min(1,dt*4.2)
   const nx=p.x+avoid*cs,nz=p.z-avoid*sn
   // Two turns may converge on a single outgoing lane. Check the swept
   // front of each body as well as its centre before committing a move.
   let yieldNow=false
   for(const o of cars){
    const dx=o.x-nx,dz=o.z-nz
    if(o===c||dx*dx+dz*dz>44||dx*sn+dz*cs<0)continue
    const dot=abs(cs*o.cos+sn*o.sin),cross=abs(cs*o.sin-sn*o.cos)
    const len=c.type>=2?2.87:2.47,other=o.type>=2?2.87:2.47
    if(abs(dx*cs-dz*sn)>1.02*(1+dot)+other*cross||abs(dx*sn+dz*cs)>len+other*dot+1.02*cross)continue
    if(abs(dx*o.cos-dz*o.sin)>1.02*(1+dot)+len*cross||abs(dx*o.sin+dz*o.cos)>other+len*dot+1.02*cross)continue
    yieldNow=true;break
   }
   if(yieldNow){c.speed=0;c.brake=1;continue}
   c.d=nextD
   c.spin=(c.spin+c.speed*dt/c.height)%tau
   c.steer=clamp(delta*2,-.4,.4)
   c.yaw=heading;c.sin=sn;c.cos=cs
   c.avoid=avoid;c.x=nx;c.z=nz
  }
  for(const w of people){
   const p=lane(w.e,w.d,w.ofs),a=atan2(w.dir*p.dx,w.dir*p.dz)
   const hold=hypot(x-w.x,z-w.z)<(drive?3.1:1.25)||hypot(cx-w.x,cz-w.z)<2.8
   w.yaw=turn(w.yaw,a,min(1,dt*5))
   w.x=p.x;w.z=p.z
   if(hold||w.wait>0){w.wait=max(0,w.wait-dt);w.stride=0;continue}
   w.d+=dt*w.speed*w.dir;w.pace=(w.pace+dt*w.speed*4.58)%tau;w.stride=1
   if(w.d>=w.b||w.d<=w.a){w.dir*=-1;w.wait=1.6+rand()*2.8;w.d=clamp(w.d,w.a+.01,w.b-.01)}
  }
 }
 function update(time,x,z,drive,cx=1e6,cz=1e6){
  const reset=last===undefined||hypot(x-rx,z-rz)>70
  if(reset){cars.length=people.length=0}
  const dt=reset?0:clamp(time-last,0,.27)
  last=time;rx=x;rz=z
  if(reset||time>=next){
   for(const group of [cars,people])for(let i=group.length-1;i>=0;i--){
    const p=group[i],far=group===cars?range+10:low?106:155
    if(sq(p.x-x)+sq(p.z-z)>far*far)group.splice(i,1)
   }
   fill(x,z,reset,cx,cz);next=time+.46
  }
  const steps=Math.ceil(dt*19),clock=performance.now()*.001
  for(let k=0;k<steps;k++)step(dt/steps,x,z,drive,cx,cz,clock)
  let nearest=null,limit=65
  render.begin()
  for(const c of cars){
   const {x:u,z:v,sin:s,cos:a}=c,d=hypot(x-u,z-v)
   const h=(f,r)=>terrain.ground(u+f*s+r*a,v+f*a-r*s)
   const {y,pitch,roll}=wheelPlane(h,c.type)
   render.actor(c.type,c,u,y,v,pitch,roll,1,[c.spin,c.steer,c.brake,time%.76<.38?c.blink||0:0])
   if(d<limit){nearest=c;limit=d}
  }
  for(const w of people)render.actor(4,w,w.x,terrain.ground(w.x,w.z)+.028,w.z,0,0,w.size,[w.pace,w.stride||0,w.tone,w.hair])
  parked.draw(render,x,z)
  render.end(scene)
  return nearest
 }
 // Conservative bumper gap for the assisted car. Only follow cars that
 // share the current direction, so opposing traffic can clear an intersection.
 update.ahead=(x,z,a,v)=>{
   const s=sin(a),c=cos(a)
   let cap=100,hard=100
   for(const o of cars){
     const dx=o.x-x,dz=o.z-z,d=dx*s+dz*c,f=o.sin*s+o.cos*c
     if(d<.75||d>48||f<.58||abs(dx*c-dz*s)>1.98)continue
     const gap=max(0,d-(o.type>=2?6.4:5.9)),speed=max(0,o.speed*f)
     hard=min(hard,gap);cap=min(cap,sqrt(speed*speed+9*max(0,gap-v*.6)))
   }
   return [cap,hard]
 }
 update.movingHit=(x,z,r)=>cars.some(o=>{
   const u=x-o.x,w=z-o.z
   return abs(u*o.cos-w*o.sin)<.95+r&&abs(u*o.sin+w*o.cos)<(o.type>=2?2.62:2.23)+r
 })
 update.blocked=parked.blocked
 return update
}

// Fit the wheel contact plane to the actual DEM below all four tyres.
function wheelPlane(h,type){
 const a=type===2?1.72:type===3?1.68:1.435,w=type>=2?.877:type===1?.84:.798
 const fr=h(a,w),fl=h(a,-w),br=h(-a,w),bl=h(-a,-w)
 const pitch=Math.atan((br+bl-fr-fl)/(4*a)),roll=Math.atan((fr+br-fl-bl)/(4*w))
 return {y:(fr+fl+br+bl)*.25+.003,pitch,roll}
}
// One draw per visible body style and distance band, with instanced running gear.
// Colour.w encodes material and uv holds a local joint pivot.
const materialVertex=`
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
attribute vec2 uv;
attribute vec3 coat;
attribute vec4 motion;
#include<instancesDeclaration>
uniform mat4 viewProjection;
varying vec3 wp;
varying vec3 wn;
varying vec4 albedo;
varying vec3 panel;
vec2 spin(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
void main(){
 #include<instancesVertex>
 vec3 p=position,n=normal;
 float m=color.a;
 vec3 base=color.rgb;
 panel=p;
 if(m==1.0||m==12.0)base*=coat;
 if(m==11.)panel=vec3(abs(p.x),p.yz-uv);
 // Round the shoulders of the sheet metal and bow the windscreen normals
 // slightly toward the corners. This keeps reflections coherent between panels.
 if(m==2.||m==1.||m==12.){
   float side=smoothstep(.4,.92,abs(n.x));
   float up=smoothstep(.65,.98,abs(n.y));
   vec3 grade=vec3(p.x*(m==2.?.175:.084),.19*(p.y-.52),p.z*.046);
   grade.y+=side*.061*sin(11.*p.y);
   grade.x+=up*.042*sign(p.x);
   n=normalize(n+grade*sign(dot(n,vec3(p.x,p.y-.4,p.z*.36))));
 }
 if(m==3.0)base+=vec3(.52,.075,.012)*motion.z;
 if(m==9.0&&motion.w*p.x>0.)base=vec3(1.2,.64,.04);
 if(m==6.0)base*=coat;
 if(m==7.0)base*=mix(vec3(.45,.25,.145),vec3(1.,.824,.688),motion.z);
 if(m==8.0)base*=mix(vec3(.105,.077,.069),vec3(.52,.364,.19),motion.w);
 if(uv.x>0.){
  p.yz=uv+spin(p.yz-uv,motion.x);
  n.yz=spin(n.yz,motion.x);
  if(uv.y>0.){
   vec2 pivot=vec2(sign(p.x)*.83,uv.y);
   p.xz=pivot+spin(p.xz-pivot,-motion.y);
   n.xz=spin(n.xz,-motion.y);
  }
 }
 if(uv.x<0.){
  p.x*=.87+.26*motion.w;
  if(m==8.&&p.z<0.&&motion.w<.54)p.y-=max(0.,1.69-p.y)*1.72;
  if(m==8.&&motion.w>.78)p.z+=max(.0,p.z-.066)*1.1;
  float phase=motion.x+(uv.y<0.?3.141593:0.);
  bool leg=uv.x< -1.5;
  float swing=sin(phase)*motion.y;
  float pivot=leg?.91:1.43;
  if(leg&&p.y<.53){
   float knee=.52*max(0.,cos(phase))*motion.y;
   p.yz=spin(p.yz-vec2(.505,0.),knee)+vec2(.505,0.);
   n.yz=spin(n.yz,knee);
  }
  if(abs(uv.y)>.5){
   float angle=(leg?-.35:.32)*swing;
   p.yz=spin(p.yz-vec2(pivot,0.),angle)+vec2(pivot,0.);
   n.yz=spin(n.yz,angle);
  }
  p.y+=.015*cos(motion.x*2.)*motion.y;
 }
 vec4 pt=finalWorld*vec4(p,1.);
 wp=pt.xyz;
 wn=mat3(finalWorld)*n;
 albedo=vec4(base,m);
 gl_Position=viewProjection*pt;
}`
const materialPixel=`
precision highp float;
uniform vec3 eye;
uniform vec3 mist;
uniform float haze;
varying vec3 wp;
varying vec3 wn;
varying vec4 albedo;
varying vec3 panel;
void main(){
 vec3 v=normalize(eye-wp),n=normalize(wn);
 if(dot(v,n)<0.)n=-n;
 vec3 sun=normalize(vec3(-.48,.84,-.33));
 float m=floor(albedo.a+.5);
 float light=max(dot(n,sun),0.);
 float depth=distance(wp,eye);
 vec3 c=albedo.rgb*(vec3(.54,.585,.65)+.142*n.y+vec3(.63,.55,.46)*light);
 if(m==1.||m==2.||m==4.||m==10.||m==12.){
   vec3 r=reflect(-v,n);
   float edge=pow(1.-clamp(dot(n,v),0.,1.),4.);
   float az=atan(r.z,r.x);
   float drift=az+.009*wp.x+.009*wp.z;
   float roof=.19+.044*sin(drift*8.)+.061*sin(az*19.+.13*wp.z)+.017*sin(drift*51.);
   float block=floor(az*4.+wp.x*.15-wp.z*.09);
   float town=1.-smoothstep(62.,155.,length(wp.xz));
   float horizon=mix(roof,.205+.085*sin(block*4.),town);
   float lightband=smoothstep(horizon-.024,horizon+.024,r.y);
   vec3 skyline=mix(vec3(.127,.183,.159),vec3(.269,.218,.181),town);
   float pane=step(.45,fract(drift*17.))*(1.-smoothstep(.043,.066,abs(.094-r.y)));
   skyline+=town*pane*vec3(.129,.164,.211);
   vec3 sky=mix(skyline,vec3(.78,.884,.994),lightband);
   sky=mix(sky,vec3(.315,.563,.796),smoothstep(.27,.93,r.y));
   sky=mix(vec3(.18,.171,.168),sky,smoothstep(-.23,.007,r.y));
   sky+=vec3(.18,.168,.13)*smoothstep(-.15,-.105,r.y)*(1.-smoothstep(-.11,-.082,r.y));
   float highlight=max(dot(r,sun),0.);
   float sunspot=pow(highlight,156.);
   if(m==1.||m==12.){
     float fleck=fract(sin(dot(floor(panel.xy*661.+panel.z*368.),vec2(18.73,51.81)))*2319.);
     float coat=m==12.?.178:.099;
     float shine=coat+.411*edge;
     c=mix(c,sky,shine)+sunspot*.96+pow(highlight,22.)*.102;
     c*=.74+.26*smoothstep(.16,.61,panel.y);
     c+=.032*(fleck-.47)*(1.-smoothstep(2.,12.,depth));
   }else if(m==2.){
     float band=smoothstep(1.13,1.48,panel.y);
     float stripe=.033*smoothstep(.72,.96,sin(panel.y*108.))*(1.-smoothstep(3.,17.,depth));
     vec3 tint=mix(vec3(.045,.078,.099),vec3(.098,.172,.178),band);
     c=mix(tint,sky,(.277+.47*edge)*(.93+.07*n.y))+.5*sunspot;
     if(panel.z<-.79)c=c*.89+stripe;
     float banding=smoothstep(.073,.1,r.y)*(1.-smoothstep(.115,.126,r.y));
     c+=.072*banding*vec3(.694,.827,.963);
     vec3 lowSky=vec3(.137,.221,.31)*(.64+.36*light);
     c=mix(c,lowSky,.142);
   }else if(m==10.){
     c=mix(c,sky,.295+.17*edge)+.84*sunspot+.095*pow(highlight,17.);
   }else c=sky*.78+.3*c+sunspot;
 }else if(m==11.){
   float tyreR=length(panel.yz);
   float tread=sin(atan(panel.z,panel.y)*52.+10.*abs(panel.x));
   float grain=.036*smoothstep(.38,.63,tread)*(1.-smoothstep(4.,15.,depth));
   float ring=.009*sin(tyreR*347.)*(1.-smoothstep(5.,19.,depth));
   c*=.82+.21*smoothstep(.1,.41,tyreR);c+=ring-grain;
   c+=.043*pow(max(0.,dot(reflect(-v,n),sun)),11.);
 }else if(m==3.||m==5.||m==9.){
   float rib=smoothstep(.0,.88,sin(317.*panel.x))*(1.-smoothstep(4.,18.,depth));
   c=albedo.rgb*(.84+.15*rib+.07*light)+.047*pow(max(0.,1.-abs(dot(n,v))),2.);
 }
 vec3 d=(wp-eye)*haze;
 gl_FragColor=vec4(mix(mist,c,exp(-dot(d,d))),1.);
}`
const shadowVertex=`
precision highp float;
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;
varying vec2 p;
void main(){
 #include<instancesVertex>
 p=position.xz;
 gl_Position=viewProjection*finalWorld*vec4(position,1.);
}`
const shadowPixel=`
precision highp float;
varying vec2 p;
void main(){
 vec2 q=abs(p);
 float w=length(q*q);
 float center=1.-smoothstep(.225,.938,w);
 float tire=1.-smoothstep(.058,.204,length((q-vec2(.576,.473))*vec2(.975,1.51)));
 gl_FragColor=vec4(.036,.042,.052,min(.84,.728*center+.22*tire));
}`
function fleet(scene,low){
 const B=BABYLON,V=B.Vector3
 const shader=new B.ShaderMaterial('Enamel and glass',scene,{vertexSource:materialVertex,fragmentSource:materialPixel},
  {attributes:['position','normal','color','uv','coat','motion'],uniforms:['world','viewProjection','eye','mist','haze']})
 const shadow=new B.ShaderMaterial('Rolling contact',scene,{vertexSource:shadowVertex,fragmentSource:shadowPixel},
  {attributes:['position'],uniforms:['world','viewProjection'],needAlphaBlending:true})
 shader.backFaceCulling=false;shadow.backFaceCulling=false;shadow.disableDepthWrite=true
 const fast=!!scene.metadata?.fast&&low
 // The shared vehicle shell needs 13 vertex attributes. Keep the regular
 // type-specific models on hardware with fewer attribute slots.
 const merged=fast&&(scene.getEngine().getCaps().maxVertexAttribs||16)>=13
 const mesh=(name,vd,limit,shade=false)=>{
  const m=new B.Mesh(name,scene)
  vd.applyToMesh(m)
  m.material=shade?shadow:shader
  m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.doNotSyncBoundingInfo=true;m.layerMask=1
  const matrix=new Float32Array(limit*16),coat=new Float32Array(limit*3),motion=new Float32Array(limit*4)
  m.thinInstanceSetBuffer('matrix',matrix,16,false)
  if(!shade){m.thinInstanceSetBuffer('coat',coat,3,false);m.thinInstanceSetBuffer('motion',motion,4,false)}
  m.setEnabled(false)
  return {m,matrix,coat,motion,n:0,shade,previous:new Array(limit),dirty:false}
 }
 const models=['Sedans','Crossovers','Farm pickups','Delivery vans','Neighbors'].map((name,i)=>
  mesh(name,i===4?pedestrian():vehicle(i,low),i===4?8:92))
 let small=null
 if(merged){
   const variants=smallFleet(),shapes=['crossover','pickup','van']
   const group=mesh('Canton • rolling traffic',variants[0],92)
   shapes.forEach((name,i)=>group.m.setVerticesData(name,variants[i+1].positions,false,3))
   small=group.m.material=new B.ShaderMaterial('Street reflections',scene,
      {vertexSource:trafficVertex,fragmentSource:trafficFragment},
      {attributes:['position','normal','color','uv','coat','motion',...shapes],uniforms:['world','viewProjection','eye','mist','haze']})
   small.backFaceCulling=false
   models.push(group)
 }else for(let i=0;i<4;i++)models.push(mesh('Distant traffic '+i,distant(i),92))
 if(!low)for(let i=0;i<4;i++)models.push(mesh('Midrange traffic '+i,vehicle(i,true),92))
 const data=new B.VertexData()
 data.positions=[-1,0,1,1,0,1,1,0,-1,-1,0,-1];data.indices=[0,1,2,0,2,3]
 const shadows=mesh('Traffic shadows',data,100,true),all=[...models,shadows]
 const pos=new V(),scale=new V(),rot=new B.Quaternion(),xf=new B.Matrix()
 const planes=B.Frustum.GetPlanes(B.Matrix.Identity())
 const engine=scene.getEngine()
 let cx=0,cy=0,cz=0,px=0,py=0,pz=1,focal=0
 function visible(x,y,z,r){
   for(let i=0;i<6;i++){
     const p=planes[i],n=p.normal
     if(n.x*x+n.y*y+n.z*z+p.d < -r)return false
   }
   return true
 }
 function write(group,index,cache,src){
   if(cache&&group.previous[index]===cache)return
   group.previous[index]=cache
   group.dirty=true
   if(cache&&cache[src])group.matrix.set(cache[src],index*16)
   else{
     B.Matrix.ComposeToRef(scale,rot,pos,xf)
     xf.copyToArray(group.matrix,index*16)
     if(cache)cache[src]=group.matrix.slice(index*16,index*16+16)
   }
 }
 return {
  begin(){
    for(const a of all){a.n=0;a.dirty=false}
    const camera=scene.activeCamera,eye=camera.position
    cx=eye.x;cy=eye.y;cz=eye.z
    const view=camera.getViewMatrix(),proj=camera.getProjectionMatrix()
    B.Frustum.GetPlanesToRef(camera.getTransformationMatrix(),planes)
    px=view.m[2];py=view.m[6];pz=view.m[10]
    focal=.5*engine.getRenderHeight()*Math.abs(proj.m[5])
  },
  actor(type,who,x,y,z,pitch,roll,s,motion){
   // Test the 3D frustum, including a guard for roof, bumpers and contact patch.
   const walker=type===4,heavy=type===2||type===3
   if(!visible(x,y+(walker?.91:heavy?1.07:.83),z,walker?1.31:heavy?4.11:3.68))return
   let model=type
   if(!walker){
     const dx=x-cx,dy=y-cy,dz=z-cz,d=dx*dx+dy*dy+dz*dz
     if(fast){
       // Preserve the close mesh through 19 m and when zooming in or
       // rendering to a larger display. Use projected height in pixels.
       const depth=px*dx+py*dy+pz*dz
       if(d>361 && depth*55>focal*(heavy?2.03:type===1?1.74:1.46))model=merged?5:type+5
     }else if(d>sq(low?43:84))model=type+5
     else if(!low&&d>sq(37))model=type+9
   }
   const group=models[model],j=group.n++,k=shadows.n++
   const parked=who.len?who:null
   const changed=!parked||group.previous[j]!==parked
   if(!changed&&shadows.previous[k]===parked)return
   pos.set(x,y,z);scale.setAll(s)
   if(!parked||!parked.bodyMatrix||!parked.shadowMatrix)
      B.Quaternion.RotationYawPitchRollToRef(who.yaw,pitch,roll,rot)
   if(changed){
     write(group,j,parked,'bodyMatrix')
     group.coat.set(who.paint,j*3);group.motion.set(motion,j*4)
     if(merged&&model===5)group.motion[j*4+3]+=4*type
   }
   if(walker){scale.set(.38,1,.52);pos.y+=.02}
   else{scale.set(1.45,1,heavy?3.45:3.05);pos.y+=.017;pos.x+=.138;pos.z+=.104}
   write(shadows,k,parked,'shadowMatrix')
  },
  end(scene){
   function light(material){
    material.setVector3('eye',scene.activeCamera.position)
    material.setColor3('mist',scene.fogColor)
    material.setFloat('haze',scene.fogDensity)
   }
   light(shader)
   if(small)light(small)
   for(const a of all){
    const m=a.m
    if(!a.n){if(m.isEnabled())m.setEnabled(false);continue}
    if(!m.isEnabled())m.setEnabled(true)
    m.thinInstanceCount=a.n
    if(!a.dirty)continue
    m.thinInstanceBufferUpdated('matrix')
    if(!a.shade){
     m.thinInstancePartialBufferUpdate('coat',a.n,0)
     m.thinInstancePartialBufferUpdate('motion',a.n,0)
    }
   }
  }
 }
}

function builder(){
 const B=BABYLON,p=[],f=[],uv=[],col=[]
 let a=0,b=0
 function joint(x,z){a=x;b=z}
 function face(tint,m,...points){
  const n=p.length/3,[r,g,h]=rgb(tint)
  for(const v of points){p.push(...v);uv.push(a,b);col.push(r,g,h,m)}
  for(let i=2;i<points.length;i++)f.push(n,n+i-1,n+i)
 }
 function box(tint,m,x,y,z,w,h,d){
  const l=x-w/2,r=x+w/2,u=y+h/2,v=y-h/2,t=z-d/2,b=z+d/2
  for(const a of [l,r])face(tint,m,[a,v,t],[a,v,b],[a,u,b],[a,u,t])
  for(const a of [v,u])face(tint,m,[l,a,t],[r,a,t],[r,a,b],[l,a,b])
  for(const a of [t,b])face(tint,m,[l,v,a],[r,v,a],[r,u,a],[l,u,a])
 }
 function finish(){
  const vd=new B.VertexData(),normals=[]
  B.VertexData.ComputeNormals(p,f,normals)
  Object.assign(vd,{positions:p,normals,colors:col,uvs:uv,indices:f})
  return vd
 }
 return {joint,face,box,finish}
}
function vehicle(type,low,far=false){
 const {joint,face,box,finish}=builder(),van=type===3,truck=type===2,suv=type===1
 const ext=van||truck,W=ext?1:suv?.956:.92,H=van?2.18:truck?1.86:suv?1.74:1.46
 const L=van?2.69:truck?2.78:suv?2.36:2.29, A=truck?1.72:van?1.68:1.435,R=truck?.39:.343,Y=truck?1.135:van?1.02:suv?.985:.914
 const dark=0x10151c,trim=0x293138,chrome=0xbec8d4,glass=0x1b2d39,white=0xffffff
 const ring=(w,y,l,r,c=.158)=>[[w-c,y,r],[w,y,r-c],[w,y,l+c],[w-c,y,l],[-w+c,y,l],[-w,y,l+c],[-w,y,r-c],[-w+c,y,r]]
 function belt(a,b,m,col){
  for(let i=0;i<8;i++)face(col,m,a[i],a[(i+1)%8],b[(i+1)%8],b[i])
  return b
 }
 let base=ring(W-.21,.19,-L+.13,L-.13)
 face(dark,0,...base)
 base=belt(base,ring(W-.119,.335,-L+.05,L-.032),0,trim)
 base=belt(base,ring(W-.116,Y-.17,-L,L),1,0xe6e6e6)
 base=belt(base,ring(W,Y-.102,-L,L),1,white)
 base=belt(base,ring(W-.034,Y-.02,-L+.01,L-.04),1,0xe3e3e3)
 base=belt(base,ring(W-.095,Y+.01,-L+.08,L-.11),1,white)
 face(white,1,...base)
 const rear=truck?-.59:van?-L+.09:suv?-L+.17:-1.76
 const front=van?1.97:truck?1.48:1.31
 const fr=front-(van?.61:truck?.42:suv?.63:.815),bk=rear+(van?.07:truck?.08:suv?.27:.66)
 const U=W-.10,T=U-(van?.04:truck?.08:.122)
 let roof=ring(U,Y+.012,rear,front,.075)
 roof=belt(roof,ring(U-.01,Y+.051,rear+.015,front-.02,.07),0,dark)
 roof=belt(roof,ring(T,H-.085,bk,fr,.07),2,glass)
 roof=belt(roof,ring(T+.012,H-.064,bk,fr,.07),0,trim)
 roof=belt(roof,ring(T-.013,H-.016,bk+.016,fr-.038,.08),1,white)
 roof=belt(roof,ring(T-.121,H,bk+.085,fr-.093,.08),1,0xfdfdfd)
 face(white,1,...roof)
 // Reveal beneath windscreen, painted hood pressing and a shallow rear deck.
 if(!far){
  const paneZ=(h)=>front-.02+(fr-front+.02)*h
  const paneY=(h)=>Y+.051+(H-.085-Y-.051)*h
  const at=(x,h,offset=.01)=>[x,paneY(h),paneZ(h)+offset]
  const foot=U-.092
  const brow=T-.075
  face(0x1b242e,0,at(-foot,0),at(foot,0),at(foot-.016,.094),at(-foot+.016,.094))
  face(0x1d3342,2,at(-brow-.008,.92),at(brow+.008,.92),at(brow,1),at(-brow,1))
  face(dark,0,at(-.048,.89,.018),at(.048,.89,.018),at(.045,.98,.018),at(-.045,.98,.018))
  face(0x161d26,0,at(-.101,.798,.016),at(.101,.798,.016),at(.101,.897,.016),at(-.101,.897,.016))
  for(const s of [-1,1]){
   const start=s<0?-.017:.619,end=start-.569
   face(0x171c23,0,at(start,.071,.022),at(end,.139,.022),at(end,.157,.022),at(start,.089,.022))
   face(0x363a3e,0,at(start,.02,.024),at(start-.267,.106,.024),at(start-.283,.106,.024),at(start-.014,.02,.024))
   const width=W-.207
   const crease=(u,t,y)=>[s*(u+(width-u)*t),Y+y,front+(L-.239-front)*(1-t)]
   const k=van?.42:truck?.414:.311
   face(0xe7e7e7,12,crease(k,0,.011),crease(k+.124,0,.011),crease(k+.125,.92,.04),crease(k,.965,.047))
   face(0xcccccc,1,crease(k+.124,0,.011),crease(k+.168,0,.011),crease(k+.195,.974,.011),crease(k+.125,.92,.04))
   face(0xf5f5f5,1,crease(k,0,.011),crease(k,.965,.047),crease(k-.105,.992,.011),crease(k-.08,0,.011))
   face(dark,0,crease(k+.191,0,.013),crease(k+.202,0,.013),crease(k+.201,.98,.014),crease(k+.193,.98,.014))
   if(!ext){
    face(0xdddddd,1,[s*.2,Y+.011,-L+.159],[s*.47,Y+.027,-L+.173],[s*.682,Y+.029,rear+.07],[s*.37,Y+.011,rear+.07])
   }
  }
  if(suv||van)box(0xececec,12,0,H-.049,bk-.031,2*T-.065,.051,.186)
  if(!van){
   const z=.55*bk+.45*fr
   box(0x181e24,0,0,H+.002,z,T*1.54,.015,(fr-bk)*.44)
   box(0x374652,2,0,H+.013,z,T*1.49,.009,(fr-bk)*.422)
  }
 }

 if(truck){
  box(0x292d31,0,0,Y+.024,(-L+rear)*.5,1.70,.025,L+rear-.14)
  if(!far)for(let i=-5;i<=5;i++)box(0x40454a,0,i*.14,Y+.041,(-L+rear)*.5,.047,.012,L+rear-.18)
 }
 if(van){
  box(white,1,0,(Y+H)/2,-1.15,1.81,H-Y-.03,2.92)
  for(const side of [-1,1]){
   box(0xdbdbdb,1,.911*side,1.606,-1.18,.019,.801,2.53)
   box(trim,0,.924*side,1.632,-1.921,.016,.86,.018)
   box(0xc0c0c0,1,.923*side,1.227,-1.18,.022,.036,2.512)
   box(trim,0,.933*side,1.318,-.11,.036,.051,.19)
   box(dark,0,.919*side,1.59,.276,.02,1.12,.02)
  }
  box(trim,0,0,1.436,-L+.064,.027,1.34,.055)
 }
 for(const side of [-1,1]){
  const X=k=>side*k
  const stile=(col,m,z0,z1,h,k)=>face(col,m,[X(U-.005),Y+.05,z0],[X(U-.005),Y+.05,z0+h],
   [X(T+.007),H-.083,z1+k],[X(T+.007),H-.083,z1])
  stile(white,1,rear+.056,bk+.043,.17,.13)
  stile(white,1,front-.2,fr-.173,.15,.102)
  stile(dark,0,van?.4:truck?.195:-.32,van?.41:truck?.19:-.36,.113,.118)
  if(suv)stile(trim,0,-1.42,-1.362,.10,.104)
  function wheels(z){
   joint(R,z)
   const N=far?12:low?12:20
   const spokeCount=van?8:truck?6:suv?5:7
   const P=(a,r,d)=>[X(W+d),R+r*R*sin(a),z+r*R*cos(a)]
   function ring(r,d,t,w,tint,m=0){
    for(let j=0;j<N;j++){
     const a=j*tau/N,b=(j+1)*tau/N
     if(t===0)face(tint,m,P(a,r,d),P(b,r,d),P(0,0,w))
     else face(tint,m,P(a,r,d),P(b,r,d),P(b,t,w),P(a,t,w))
    }
   }
   if(far){
    ring(1,-.207,1,-.015,0x181a1c)
    ring(1,-.015,.649,.009,0x202427)
    ring(.65,.009,0,.009,0x42494d)
    for(let j=0;j<spokeCount;j++){
     const t=j*tau/spokeCount
     face(0x90999e,0,P(t-.139,.617,.011),P(t+.139,.617,.011),P(t,.075,.014))
    }
    return
   }
   // A black well isolates the rotating rubber from the light lower doors.
   ring(.993,-.188,0,-.188,0x111318)
   ring(1,-.201,1,-.049,0x16191b,11)
   ring(1,-.049,.947,-.016,0x202124,11)
   ring(.947,-.016,.823,.004,0x28292b,11)
   ring(.823,.004,.671,.001,0x1e1f20,11)
   ring(.671,.001,.625,.01,0xb9bbb9,10)
   ring(.625,.01,.594,-.019,0x6e747a,10)
   ring(.594,-.019,.571,-.057,0x333a40)
   ring(.571,-.057,0,-.057,0x171920)
   if(!low){
    ring(.473,-.054,.332,-.053,0x56595c,10)
    ring(.343,-.053,.194,-.053,0x36383c)
    ring(.786,.005,.763,.005,0x25262b)
    ring(1.003,-.111,1.003,-.099,0x0b0d0f)
   }
   const width=van?.208:truck?.133:suv?.131:.095
   for(let j=0;j<spokeCount;j++){
    const t=j*tau/spokeCount+.147
    const b=.51*PI/spokeCount
    const outer=van?.012:truck?-.061:.073
    const k=truck?0x888f93:0xc0c4c6
    const a=P(t-b,.181,.015),d=P(t+b,.181,.015)
    const u=P(t+outer-width,.62,.006),v=P(t+outer+width,.62,.006)
    face(k,10,a,d,v,u)
    if(!low){
     face(0x585e60,10,a,u,P(t+outer-width-.047,.603,-.032),P(t-b-.044,.205,-.027))
     face(0x40464c,10,d,v,P(t+outer+width+.04,.603,-.032),P(t+b+.052,.208,-.027))
     if(!van&&!truck){
      face(0x3c4147,0,P(t+outer,.599,.008),P(t+outer+.04,.599,.008),P(t,.323,.014))
     }
    }
   }
   ring(.222,.013,.175,.024,0x909699,10)
   ring(.177,.024,0,.024,0x606669,10)
   if(!low){
    for(let j=0;j<(truck?6:5);j++){
     const a=j*tau/(truck?6:5)
     face(0x24272b,0,P(a-.156,.103,.025),P(a+.156,.103,.025),P(a+.13,.159,.026),P(a-.13,.159,.026))
    }
    ring(.085,.026,0,.03,0xadb3b8,10)
   }
  }
  if(far){
   box(0xd9d9d9,1,X(W-.048),Y*.591,0,.078,Y-.278,A*2-R*2)
   box(chrome,4,X(W+.002),Y-.15,-.19,.041,.059,.2)
   for(const k of [-1,1]){
    wheels(k*A);joint(0,0)
    box(k>0?0xe6e6d7:0xb8110f,k>0?5:3,X(W*.685),Y-.197,k*(L+.015),.342,.111,.039)
    face(k>0?0xba711c:0x951d0e,9,[X(W-.135),Y-.131,k*(L+.013)],[X(W-.006),Y-.126,k*(L-.148)],[X(W-.012),Y-.228,k*(L-.181)],[X(W-.135),Y-.237,k*(L+.013)])
   }
   if(side>0){
    box(dark,0,0,Y-.248,L+.012,.85,.278,.051)
    box(0xcbd2d1,0,0,Y-.283,-L-.021,.36,.138,.035)
    box(dark,0,0,.321,-L+.006,1.61,.171,.081)
   }
   continue
  }
  // Black window rubber, brightwork, a waist reveal and a rocker kick-up.
  const zL=rear+.107,zR=front-.127
  face(trim,0,[X(U+.01),Y+.024,zL],[X(U+.01),Y+.024,zR],[X(U+.002),Y+.084,zR-.026],[X(U+.002),Y+.084,zL+.032])
  face(0xb8bab8,10,[X(U+.016),Y+.019,zL],[X(U+.016),Y+.019,zR],[X(U+.016),Y+.034,zR],[X(U+.016),Y+.034,zL])
  const doorLine=(y,k,z)=>[X(W+k),y,z]
  face(0xc4c4c4,12,doorLine(Y-.084,-.004,-A),doorLine(Y-.084,-.004,A),doorLine(Y-.119,.006,A),doorLine(Y-.119,.006,-A))
  if(suv||truck)box(0x595d5e,10,X(W+.027),.25,0,.106,.037,A*2-R*2-.089)

  if(suv||van)box(dark,0,X(T-.067),H+.029,(fr+bk)/2,.055,.058,(fr-bk)*.81)
  if(truck)box(trim,0,X(W-.092),Y+.058,(-L+rear)*.5,.126,.055,L+rear)
  // Rolled lower door skin and rocker, matching the tangent at each arch.
  const cross=[[.226,W-.081],[.31,W-.033],[.39,W-.019],[Y*.663,W-.002],[Y-.167,W-.012],[Y-.094,W-.008]]
  const span=A-R-.052
  for(let i=1;i<cross.length;i++){
   const [y,a]=cross[i-1],[v,b]=cross[i]
   face([0,0x9c9c9c,0xcacaca,0xededed,0xf5f5f5,0xffffff][i],1,[X(a),y,-span],[X(a),y,span],[X(b),v,span],[X(b),v,-span])
  }
  for(const z of van?[.36,-.32]:truck?[.19]:[-.956,-.31,.922]){
   for(let i=2;i<cross.length;i++){
    const [y,a]=cross[i-1],[v,b]=cross[i]
    face(0x42474d,0,[X(a+.004),y,z],[X(a+.004),y,z+.009],[X(b+.004),v,z+.009],[X(b+.004),v,z])
   }
  }
  box(dark,0,X(W-.048),.241,0,.105,.093,A*2-R*2-.08)
  box(chrome,4,X(W-.009),.303,0,.017,.022,A*2-R*2-.15)
  for(const k of [-1,1]){
   const d=L-A-R-.121
   box(0xdedede,1,X(W-.095),Y*.52,k*(L-.128-d*.5),.133,Y*.61,d)
  }
  for(const z of van?[.54,-.219]:truck?[.33]:[-.891,-.192]){
   box(chrome,4,X(W+.002),Y-.143,z,.036,.035,.187)

  }
  box(dark,0,X(W-.008),Y+.11,front-.355,.23,.071,.08)
  box(0xf0f0f0,1,X(W+.085),Y+.161,front-.341,.162,.116,.129)
  box(chrome,4,X(W+.085),Y+.165,front-.409,.146,.091,.009)
  // Lens, turn signal, headlight edge and rear marker.
  box(dark,0,X(.646),Y-.19,L+.006,.358,.146,.038)
  face(0xc0741b,9,[X(.818),Y-.142,L+.022],[X(W-.006),Y-.134,L-.126],[X(W-.009),Y-.212,L-.169],[X(.818),Y-.212,L+.022])
  face(0xad2317,9,[X(.826),Y-.148,-L-.022],[X(W-.003),Y-.119,-L+.185],[X(W-.004),Y-.212,-L+.171],[X(.816),Y-.232,-L-.026])
  // Recessed projectors, a segmented light guide and a side reflector.
  box(0x717a85,10,X(.634),Y-.178,L+.031,.334,.112,.016)
  box(0x253240,0,X(.634),Y-.174,L+.045,.296,.084,.016)
  for(const h of [.565,.686]){
   const lamp=(a,r,d)=>[X(h+r*cos(a)),Y-.174+r*sin(a),L+d]
   for(let i=0,N=low?6:10;i<N;i++){
    let a=tau*i/N,b=tau*(i+1)/N
    face(0xe4e8e8,10,lamp(a,.048,.05),lamp(b,.048,.05),lamp(b,.032,.06),lamp(a,.032,.06))
    face(h<.6?0xbfd3dc:0xfff4d8,5,lamp(a,.032,.06),lamp(b,.032,.06),lamp(0,0,.068))
   }
  }
  box(0xf9f9ef,5,X(.633),Y-.117,L+.048,.323,.015,.012)
  box(0xeae8de,5,X(.48),Y-.151,L+.047,.018,.065,.014)
  box(0x171d21,0,X(.591),.477,L+.024,.316,.125,.048)
  if(!low)for(const t of [.443,.519])box(trim,0,X(.591),t,L+.053,.313,.021,.016)
  box(0x8e999d,4,X(.687),.479,L+.062,.092,.045,.013)

  box(0xd07c18,9,X(.786),Y-.217,L+.031,.044,.044,.014)
  box(0x5d140f,0,X(.637),Y-.19,-L-.012,.413,.189,.031)
  for(let j=0;j<2;j++)box(0xaa100b,3,X(.64),Y-.15-.067*j,-L-.033,.37,.044,.014)
  box(0xbc281c,9,X(.797),Y-.187,-L-.051,.051,.102,.01)
  if(ext)box(0x9d1410,3,X(.768),Y-.283,-L-.03,.088,.36,.019)
  for(const z of [-A,A]){
   // Arched fenders and tires with separately animated two-tone spokes.
   const P=(i,r,a)=>[X(a),R+r*sin(i),z+r*cos(i)]
   const n=low?12:18
   for(let j=0;j<n/2;j++){
    const a=j*tau/n,b=(j+1)*tau/n
    const up=Y-.106
    const F=(ang)=>[X(W-.01),up,z+(R+.071)*cos(ang)]
    face(0xf8f8f8,1,P(a,R+.071,W+.013),P(b,R+.071,W+.013),F(b),F(a))
    face(suv||truck?trim:0xdddddd,suv||truck?0:1,P(a,R+.015,W+.019),P(b,R+.015,W+.019),P(b,R+.071,W+.013),P(a,R+.071,W+.013))
    face(dark,0,P(a,R+.017,W-.119),P(b,R+.017,W-.119),P(b,R+.017,W+.018),P(a,R+.017,W+.018))
   }
   for(const j of [-1,1]){
    const a=z+j*(R+.015),b=z+j*(R+.071)
    face(truck||suv?trim:0xcfcfcf,truck||suv?0:1,[X(W+.019),R,a],[X(W+.013),R,b],[X(W-.021),.216,b],[X(W-.012),.215,a])
   }
   wheels(z)
   joint(0,0)
  }
 }
 if(far)return finish()
 const barY=Y-.269
 box(dark,0,0,barY,L+.02,.903,.336,.044)
 for(let i=-2;i<=2;i++)box(chrome,4,0,barY+i*.059,L+.044,.88,.014,.01)
 box(chrome,4,0,barY,L+.063,.123,.089,.033)
 for(const s of [-1,1]){
  box(truck?chrome:dark,truck?4:0,0,.345,s*L,2*W-.21,.126,.085)
  box(chrome,4,0,.402,s*(L+.052),2*W-.32,.022,.015)
  box(0xe4e7db,0,0,.552,s*(L+.066),.313,.151,.022)
  box(0x6088aa,0,0,.604,s*(L+.08),.308,.028,.007)
  for(let i=-3;i<=3;i++)box(0x253347,0,i*.036,.54,s*(L+.082),.014,.051,.005)
 }
 for(let j=-4;j<=4;j++)box(0x4a5560,10,j*.094,barY,L+.046,.011,.297,.019)
 box(chrome,4,0,barY+.164,L+.061,.935,.018,.011)
 box(dark,0,0,barY,L+.083,.096,.05,.016)
 box(0x9fa8ae,10,0,barY,L+.095,.048,.023,.013)
 box(0xd9d9d9,12,0,Y-.041,-L+.003,1.04,.052,.06)
 box(0x141a22,0,0,.317,-L-.039,1.41,.064,.026)
 for(const s of [-1,1]){
  box(0xe4e3d4,5,s*.497,Y-.228,-L-.045,.063,.024,.014)
  box(0x991715,3,s*.569,.37,-L-.061,.202,.034,.018)
  box(0x86888a,10,s*.601,.267,-L-.022,.129,.069,.094)
  box(dark,0,s*.601,.267,-L-.076,.11,.05,.018)
 }

 box(0x95100f,3,0,H-.056,bk-.011,.34,.038,.018)
 box(0x20272d,0,0,.495,-L-.017,.417,.264,.018)
 box(chrome,4,0,.79,-L-.014,.121,.067,.032)
 if(van||suv){
  box(trim,0,0,.848,-L-.009,1.61,.053,.02)
  box(chrome,4,0,.881,-L-.006,1.56,.016,.024)
 }
 if(truck)box(dark,0,0,Y-.134,-L-.018,.32,.091,.025)
 return finish()
}

function pedestrian(){
 const {joint,face,box,finish}=builder()
 const denim=0x344558,shoe=0x3a3b3b,skin=0xf6ded4,white=0xffffff
 function shape(tint,m,x,profile,n=9){
  const layer=([y,w,d,z=0])=>Array.from({length:n},(_,j)=>[x+w*sin(tau*j/n),y,z+d*cos(tau*j/n)])
  let prev=layer(profile[0])
  for(const ring of profile.slice(1)){
   const a=layer(ring)
   for(let j=0;j<n;j++)face(tint,m,prev[j],prev[(j+1)%n],a[(j+1)%n],a[j])
   prev=a
  }
  face(tint,m,...prev)
 }
 joint(-1,0)
 shape(denim,0,0,[[.765,.12,.098],[.82,.163,.113],[.96,.166,.116]])
 shape(white,6,0,[[.885,.172,.123],[.927,.186,.135],[.963,.169,.114],[1.17,.168,.12],[1.336,.21,.116],[1.408,.204,.096],[1.468,.091,.069]])
 shape(skin,7,0,[[1.42,.064,.065],[1.53,.061,.062]])
 shape(0xc5c5c5,6,0,[[1.436,.135,.082],[1.469,.095,.072],[1.477,.076,.069]])
 shape(skin,7,0,[[1.497,.05,.067,.04],[1.524,.074,.097,.028],[1.61,.097,.104,.012],[1.682,.093,.101,.007],[1.727,.073,.068]])
 shape(white,8,0,[[1.589,.086,.057,-.055],[1.647,.103,.112],[1.712,.099,.118],[1.751,.057,.072],[1.765,.006,.008]])
 shape(skin,7,0,[[1.567,.019,.022,.116],[1.58,.017,.021,.12],[1.614,.012,.012,.11]],5)
 box(0x433029,0,0,1.545,.126,.043,.004,.006)
 for(const s of [-1,1]){
  joint(-1,0)
  box(0x312522,0,.039*s,1.612,.109,.024,.008,.008)
  box(0x352a26,0,.04*s,1.626,.108,.035,.006,.012)
  shape(skin,7,.091*s,[[1.56,.006,.011],[1.598,.018,.018],[1.624,.011,.015]],5)
  joint(-1,s)
  shape(0xdfdfdf,6,.21*s,[[1.162,.055,.063],[1.284,.061,.072],[1.376,.057,.066],[1.415,.024,.034]],7)
  shape(skin,7,.219*s,[[.791,.028,.034,.077],[.836,.041,.049,.081],[.905,.03,.036,.076],[1.068,.047,.051,.017],[1.19,.046,.05]],7)
  joint(-2,s)
  shape(denim,0,.089*s,[[.081,.072,.068],[.156,.061,.064],[.312,.068,.075],[.507,.066,.071],[.634,.081,.086],[.838,.091,.102],[.899,.078,.092]],8)
  shape(shoe,0,.089*s,[[.019,.064,.142,.05],[.068,.064,.142,.052],[.105,.066,.081,.026],[.127,.06,.07]],8)
  shape(0xd8d6ca,0,.089*s,[[.009,.067,.146,.051],[.035,.067,.146,.051]],8)
 }
 return finish()
}

// Use the same centre coordinates as the parking striping in terrain.js.
// The aerial reference confirms active curb parking near the Majestic.
// The make, occupancy and paint of each parked car are fictional.
function parking(terrain,houses,street,low){
 const visible=[],cells=new Map(),drawCells=new Map(),key=(i,j)=>i+256*j
 let seed=38095,count=0,cacheX=Infinity,cacheZ=Infinity
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 function add(x,z,yaw,type,marked=false){
  const s=sin(yaw),c=cos(yaw),len=[2.31,2.38,2.81,2.71][type]
  const point=(f,h)=>[x+f*s+h*c,z+f*c-h*s]
  for(const a of [-len+1,0,len-1]){
   const [u,v]=point(a,0)
   if(houses.blocked(u,v,1.26)||terrain.blocked(u,v,1.19)||street?.blocked(u,v,1.21))return
   // The surveyed bays are painted on asphalt. The general parking-lot
   // exclusion only applies to inferred spaces outside the public square.
   if(!marked)for(const b of [-1,1])if(terrain.surface(...point(a,b))==='asphalt')return
  }
  // The collision grid pads each car by 6 m, wider than the 2.72 m
  // spacing test. One bucket includes every candidate, even on a seam.
  const close=cells.get(key(floor(x/32),floor(z/32)))
  if(close)for(const o of close)if(sq(o.x-x)+sq(o.z-z)<7.4)return
  const h=(f,k)=>terrain.ground(...point(f,k))
  const {y,pitch,roll}=wheelPlane(h,type)
  if(abs(pitch)>.079||abs(roll)>.075)return
  const item={x,z,y,pitch,roll,order:count++,dist:0,
    s,c,yaw,type,len,paint:rgb(type===3?0xe7e5e0:paints[floor(rand()*paints.length)])}
  // Store each car once for rendering. A sight circle crosses at most
  // nine of these larger cells; collision cells overlap and would duplicate.
  const bin=key(floor(x/160),floor(z/160))
  if(!drawCells.has(bin))drawCells.set(bin,[])
  drawCells.get(bin).push(item)
  for(let i=floor((x-6)/32);i<=floor((x+6)/32);i++)for(let j=floor((z-6)/32);j<=floor((z+6)/32);j++){
   const id=key(i,j)
   if(!cells.has(id))cells.set(id,[])
   cells.get(id).push(item)
  }
 }
 function inside(x,z,rings){
  let odd=false
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [u,v]=ring[i],[a,b]=ring[j]
   if((z>v)!==(z>b)&&x<(a-u)*(z-v)/(b-v)+u)odd=!odd
  }
  return odd
 }
 // West curb, avoiding the Jones Park gate and theatre forecourt.
 for(const [x,z,yaw] of squareParking){
  if(rand()<.47||abs(z)<6)continue
  const k=rand()
  add(x,z,yaw,k<.392?1:k>.886&&z>0?2:0,true)
 }
 for(const [tag,rings] of terrain.covers||[]){
  if(tag!=='parking')continue
  const layout=parkingLayout(rings),spots=layout?fittedSpaces(layout,rings,rand):[]
  if(!layout){
   const xs=rings[0].map(p=>p[0]),zs=rings[0].map(p=>p[1])
   const east=max(...xs),north=max(...zs),south=16*floor(min(...zs)/16)
   for(let i=3*floor(min(...xs)/3);i<east;i+=3)
    for(let j=south;j<north;j+=16)
     for(const k of [2.5,7.5]){
      const x=i+1.5,z=j+k
      if(abs(x)<20&&z<0&&z>-80)continue
      if(!inside(x-1.12,z-2.38,rings)||!inside(x-1.12,z+2.38,rings)||
         !inside(x+1.12,z-2.38,rings)||!inside(x+1.12,z+2.38,rings))continue
      spots.push({x,z,yaw:k===2.5?0:PI,rank:rand()})
     }
  }
  spots.sort((a,b)=>b.rank-a.rank)
  const start=count,goal=min(20,Math.ceil(spots.length*.102))
  for(const p of spots){
   if(count-start>=goal)break
   const k=rand(),type=layout?(k>.5?1:0):k>.94?3:k>.72?2:k>.36?1:0
   const yaw=(p.yaw+(rand()<.17?PI:0))+(rand()-.5)*.092
   if(layout)add(p.x,p.z,p.yaw+(rand()<.17?PI:0),type)
   else add(p.x+(rand()-.5)*.19,p.z+(rand()-.5)*.23-(type>1?.28:0)*cos(p.yaw),yaw,type)
  }
 }
 for(const car of [[-76.5,191.5,0,1],[-68.1,191.5,3.14,0],[-44.3,191.5,0,0],[-65.3,179.2,3.14,1],[-82.5,156.4,1.57,0],[-82.5,183.6,-1.57,1]])add(...car)
 function blocked(x,z,r=.3){
  const list=cells.get(key(floor(x/32),floor(z/32)))
  if(!list)return false
  for(const o of list){
   const dx=x-o.x,dz=z-o.z
   if(abs(dx*o.c-dz*o.s)<.98+r&&abs(dx*o.s+dz*o.c)<o.len+r)return true
  }
  return false
 }
 const idle=[0,0,0,0],radius=low?101:151,limit=low?38:74
 const nearest=(a,b)=>a.dist-b.dist||a.order-b.order
 function draw(render,x,z){
  if(sq(cacheX-x)+sq(cacheZ-z)>25){
   cacheX=x;cacheZ=z
   visible.length=0
   for(let i=floor((x-radius)/160);i<=floor((x+radius)/160);i++)
    for(let j=floor((z-radius)/160);j<=floor((z+radius)/160);j++){
     const group=drawCells.get(key(i,j))
     if(group)for(const o of group){
      o.dist=sq(o.x-x)+sq(o.z-z)
      if(o.dist<radius*radius)visible.push(o)
     }
    }
   visible.sort(nearest)
   if(visible.length>limit)visible.length=limit
  }
  for(const p of visible){
   render.actor(p.type,p,p.x,p.y,p.z,p.pitch,p.roll,1,idle)
  }
 }
 return {blocked,draw}
}

// Match body and wheel hard points at distance. Preserve pickup beds, cab
// profiles, lamps and glass as vehicles transition to the lower mesh.
function distant(type=0){return vehicle(type,true,true)}

// Geometry under roughly 50 screen pixels in Performance mode. Every body
// shares one index pattern. We supply all four outlines as static positions
// and select the right outline in the vertex shader. One draw for the street,
// including both moving and parked traffic. No model changes in High.
function smallFleet(){
 const shapes=[0,1,2,3].map(style=>{
  const {face,joint,finish}=builder()
  const W=[.92,.956,1,1][style],H=[1.46,1.74,1.86,2.18][style]
  const L=[2.29,2.36,2.78,2.69][style],A=[1.435,1.435,1.72,1.68][style]
  const R=style===2?.39:.343,Y=[.914,.985,1.135,1.02][style]
  const F=[1.31,1.31,1.48,1.97][style],G=F-[.815,.63,.42,.61][style]
  const K=[-1.76,-2.19,-.59,-2.60][style],D=K+[.66,.27,.08,.07][style]
  const U=W-.1,T=U-(style===3?.04:style===2?.08:.122)
  const ink=0x141c21,glass=0x152735,body=0xffffff,trim=0x424d54
  const box=(w,y,r,f,h)=>[[w-h,y,f],[w,y,f-h],[w,y,r+h],[w-h,y,r],[-w+h,y,r],[-w,y,r+h],[-w,y,f-h],[-w+h,y,f]]
  const band=(a,b,tint,m)=>{
   for(let i=0;i<8;i++)face(tint,m,a[i],a[(i+1)%8],b[(i+1)%8],b[i])
   return b
  }
  let r=box(W-.088,.21,-L+.095,L-.095,.15)
  r=band(r,box(W-.007,Y-.094,-L,L,.143),0xe7e7e7,1)
  r=band(r,box(W-.091,Y+.01,-L+.088,L-.114,.12),body,1)
  face(body,1,...r)
  r=band(box(U,Y+.012,K,F,.066),box(T,H-.066,D,G,.063),glass,2)
  r=band(r,box(T-.043,H,D+.034,G-.046,.08),body,1)
  face(body,1,...r)
  const deckZ=(K-L)*.5
  face(0x373c40,13,[-U,Y+.022,-L+.135],[U,Y+.022,-L+.135],[U,Y+.022,deckZ+.44*(L+K)],[-U,Y+.022,deckZ+.44*(L+K)])
  for(const side of [-1,1]){
   const X=k=>side*k
   const sill=(lo,hi,u,w,m,tint)=>face(tint,m,[X(U+.004),Y+.018,lo],[X(U+.004),Y+.018,lo+u],
     [X(T+.011),H-.067,hi+w],[X(T+.011),H-.067,hi])
   sill(K+.054,D+.046,.151,.146,1,body)
   sill(F-.187,G-.155,.132,.095,1,body)
   const center=style===2?.18:style===3?.36:-.315
   sill(center,center-.037,.113,.11,0,ink)
   sill(K+.109,D+.084,center-K-.055,center-D-.051,14,glass)
   face(ink,0,[X(W-.06),.211,-A],[X(W-.06),.211,A],[X(W-.025),.304,A],[X(W-.025),.304,-A])
   for(const dir of [-1,1]){
    const end=(a,h)=>[X(a),h,dir*(L+.012)]
    face(dir>0?0xeee9d4:0xad1511,dir>0?5:3,end(.469,Y-.119),end(.799,Y-.119),end(.799,Y-.239),end(.469,Y-.239))
    face(dir>0?0xc17a1c:0x86110f,9,end(.789,Y-.119),[X(W),Y-.139,dir*(L-.231)],[X(W),Y-.223,dir*(L-.231)],end(.788,Y-.239))
    joint(R,dir*A)
    const t=(j,k,d)=>[X(W+d),R+k*R*sin(j*tau/10),dir*A+k*R*cos(j*tau/10)]
    // Solid tyre shoulder, recessed face and five visibly separate spokes.
    for(let j=0;j<10;j++)face(0x17191c,0,t(j,1,-.218),t(j+1,1,-.218),t(j+1,1,.009),t(j,1,.009))
    face(0x1e2225,0,...Array.from({length:10},(_,j)=>t(j,1,.009)))
    for(let j=0;j<10;j+=2){
     face(0x959da3,10,t(j-.351,.636,.014),t(j+.351,.636,.014),t(j+1,.09,.021),t(j-1,.09,.021))
    }
    joint(0,0)
   }
  }
  face(ink,0,[-.457,Y-.096,L+.019],[.457,Y-.096,L+.019],[.457,Y-.415,L+.019],[-.457,Y-.415,L+.019])
  for(const d of [-1,1]){
   const z=(L+.026)*d
   face(trim,0,[-W+.126,.294,z],[W-.126,.294,z],[W-.126,.396,z],[-W+.126,.396,z])
   face(0xc7cac8,0,[-.172,.461,z],[.172,.461,z],[.172,.592,z],[-.172,.592,z])
  }
  return finish()
 })
 return shapes
}
const trafficVertex=`
precision highp float;
attribute vec3 position, normal, crossover, pickup, van;
attribute vec4 color;
attribute vec2 uv;
attribute vec3 coat;
attribute vec4 motion;
#include<instancesDeclaration>
uniform mat4 viewProjection;
uniform vec3 eye,mist;
uniform float haze;
varying vec3 shade;
void main(){
 #include<instancesVertex>
 float style=floor((motion.w+1.5)*.25);
 vec3 p=style<.5?position:style<1.5?crossover:style<2.5?pickup:van;
 if(uv.x>0. && motion.x!=0.){
    vec2 axle=vec2(style==2.?.39:.343,sign(uv.y)*(style==2.?1.72:style==3.?1.68:1.435));
    float c=cos(motion.x),s=sin(motion.x);
    p.yz=axle+mat2(c,s,-s,c)*(p.yz-axle);
 }
 vec4 pt=finalWorld*vec4(p,1.);
 gl_Position=viewProjection*pt;
 vec3 d=eye-pt.xyz;
 vec3 v=normalize(d),n=mat3(finalWorld)*normal;
 if(dot(v,n)<0.)n=-n;
 float m=color.w;
 vec3 paint=color.rgb;
 if(m==13.&&style!=2.)paint=coat;
 if(m==14.){if(style==3.){m=1.;paint=vec3(.94);}else m=2.;}
 if(m==1.)paint*=coat;
 vec3 sun=normalize(vec3(-.48,.84,-.33));
 float light=max(0.,dot(n,sun));
 vec3 c=paint*(vec3(.54,.585,.65)+.142*n.y+vec3(.63,.55,.46)*light);
 if(m==1.||m==2.){
   vec3 r=reflect(-v,n);
   float k=1.-clamp(dot(v,n),0.,1.);
   float edge=k*k*k*k;
   vec3 sky=mix(vec3(.165,.174,.191),vec3(.75,.859,.959),smoothstep(.03,.32,r.y));
   sky=mix(sky,vec3(.31,.53,.76),smoothstep(.3,.89,r.y));
   if(m==1.)c=mix(c,sky,.107+.371*edge);
   else c=mix(vec3(.061,.12,.15),sky,.264+.466*edge);
 }
 if(m==3.)c=paint+vec3(.50,.075,.014)*motion.z;
 if(m==5.)c=paint;
 if(m==9.&&(motion.w-style*4.)*p.x>0.)c=vec3(1.17,.63,.06);
 shade=mix(mist,c,exp(-dot(d,d)*haze*haze));
}`
const trafficFragment=`
precision mediump float;
varying vec3 shade;
void main(){gl_FragColor=vec4(shade,1.);}`
