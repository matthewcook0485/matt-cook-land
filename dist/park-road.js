// Jones Park perimeter, E/N in local metres. 2025 USDA NAIP and city records.
// Shared with the terrain worker. No Babylon imports or per-frame allocation.
const {sin,cos,hypot,PI,min,max,abs,ceil}=Math
const west=[-23.69,46.83],east=[27.58,46.62]
const main=[[-24.731,-6.441],[-24.21,-15.1],[-22.54,-23.7],[-19.38,-31.63],[-18.03,-39.05],[-17.65,-56.6],[-17.956,-68.737]]
const side=[[28.712,-70.07],[27.16,-59.12],[26.84,-37.2],[26.78,2.4],[26.95,34.7],east]
const chest=[east,[15.6,46.29],[-9.4,46.67],west]
const curve=[[37.944,56.966],[34.3,53.52],[31.36,50.67],east]
export function alignParkStreets(g){
 // Break N Main where E Chestnut actually meets it, south of W Chestnut.
 // Move the northeast elbow to the Y. The source file stays untouched.
 const E=g.edges,nw='square-NW',ne='45750678',north='15573922-0-1',ext='square-Main-N'
 if(E[ext]||!E[north]||!E['15554289-0-0'])return
 const old=E[north]
 g.nodes[nw]=west;g.nodes[ne]=east
 E[ext]={...old,id:ext,u:nw}
 old.v=nw
 E['15554289-0-0'].v=nw
 const line=(id,xz)=>{
   const e=E[id]
   e.xz=xz
   e.city_m=e.length_m=xz.reduce((d,[x,z],i)=>i?d+hypot(x-xz[i-1][0],z-xz[i-1][1]):0,0)
 }
 line(north,[...old.xz.slice(0,-1),west])
 line(ext,[west,g.nodes[E[ext].v]])
 line('15554289-0-0',chest)
 line('15554305-0-0',[...E['15554305-0-0'].xz.slice(0,-1),...curve])
 line('15554345-0-0',side)
 line('15573921-0-0',main.slice().reverse())
 for(const r of g.routes||[]){
   const i=r.segment_ids.indexOf(north)
   if(i>=0){
     const d=r.directions[i]
     r.segment_ids.splice(i+(d>0?1:0),0,ext);r.directions.splice(i,0,d);r.segments++
   }
   if(i>=0||r.segment_ids.includes('15573921-0-0')){
     r.length_m=r.segment_ids.reduce((d,k)=>d+E[k].length_m,0)
     r.city_m=r.segment_ids.reduce((d,k)=>d+E[k].city_m,0)
   }
 }
}
// Row centres are also used for parked vehicle transforms. Keep the civic
// entrances, the Majestic's marquee and the plaza's ramp free of vehicles.
const rows=[
 // x, first stall z, count, yaw (zero north), pitch, half stripe
 [-32.6,3.2,7,-2.13,3.45,3.23],[-32.6,36.6,8,-2.13,3.45,3.23],
 [-16.88,3.08,7,2.10,3.45,3.10],
 [20.03,-37.09,5,-1.0,3.45,3.14],[20.03,-15.95,4,-1.0,3.45,3.14],
 [20.03,.72,1,-1.0,3.45,3.14],[20.03,13.02,5,-1.0,3.45,3.14],
 [33.57,-54.12,17,1.02,3.42,3.01],[33.57,13.73,6,1.02,3.42,3.01],[33.57,41.5,2,1.02,3.42,3.01]
]
export const parkStalls=rows.flatMap(([x,z,n,a,d])=>Array.from({length:n},(_,i)=>[x,z+d*i,a])).concat(
 [-4.5,-1.57,1.36,4.29].map(x=>[x,-44.84,0]),[-4.5,-1.57,1.36,4.29,7.22,10.15,13.08].map(x=>[x,-57.72,PI]))
export const parkBay=(x,z)=>
 (x> -36.3&&x< -29.5&&z>-.9&&z<65.7)||(x> -19.8&&x< -13.2&&z>-.6&&z<34)||
 (x>16.86&&x<23.43&&z> -40.84&&z<31)||(x>30.7&&x<36.8&&z> -58.5&&z<48)
// Clockwise edges around the building side, counterclockwise around the
// inner island. Breaks in the outer path are the six through streets and
// the narrow service cut. The same coordinates drive asphalt, kerbs and joints.
function trace(...points){
 const out=[]
 for(const t of points){
   if(t.length===2){out.push(t);continue}
   const [u,v,x,z,n=6]=t,[a,b]=out.at(-1)
   for(let j=1;j<=n;j++){
     const f=j/n,g=1-f
     out.push([g*g*a+2*g*f*u+f*f*x,g*g*b+2*g*f*v+f*f*z])
   }
 }
 return out
}
const outside=[
 trace([-19.28,66.8],[-19.02,56.86],[-18.96,51.76,-14.04,51.61],[14.8,51.28],
   [20.22,51.28,24.1,54.47],[34.7,62.64],[39,65.72,46.95,65.9],[54.4,66.15]),
 trace([54.4,56.72],[46.85,56.44],[42.87,56.36,39.13,52.02],[36.55,49.65,36.55,44.34],
   [36.55,14.12],[36.55,12,35.25,11.25,4],[33.65,10.38,33.65,8.15,4],
   [33.65,6.84],[33.65,5.55,34.94,4.76,4],[36.55,3.8,36.55,1.62,4],
   [36.55,-58.12],[36.55,-66.36,44.9,-66.72,9],[54.5,-66.96]),
 trace([54.5,-76.41],[49.7,-76.23],[45.67,-76.04,45.63,-80.1],[45.59,-84]),
 trace([36.18,-84],[36.21,-80.63],[36.21,-75.59,31.2,-75.48],[-18.3,-74.16],
   [-22.54,-74.1,-22.64,-81.2],[-22.81,-87.6]),
 trace([-32.27,-87.6],[-32.23,-83.57],[-32.16,-78.42,-37.18,-78.65],[-54.85,-79.35]),
 trace([-54.85,-69.93],[-34.24,-69.14],[-24.38,-68.67,-24.4,-58.4,9],[-24.48,-36.65],
   [-24.48,-28.57,-31.58,-28.41,8],[-34.2,-28.33],[-35.88,-28.33,-35.88,-26.3],
   [-35.88,-10.54],[-35.88,-8.19,-39.2,-8.19],[-46.4,-8.37]),
 trace([-46.4,-5.03],[-38.7,-4.9],[-35.88,-4.81,-35.88,-2.46],[-35.88,24.74],
   [-35.88,26.61,-33.79,27.54,4],[-30.54,28.7,-30.54,30.94,5],
   [-30.54,33.19,-33.76,34.22,5],[-35.88,34.9,-35.88,36.94,4],
   [-35.88,60.84],[-35.88,63.6,-32.67,64.05],[-28.92,64.55,-28.83,66.8])
]
const island=trace([-14,28.8],[-14,-41.96],[-14,-43.74,-12.76,-48.12],[-12.76,-56.35],
 [-12.76,-63.66,-6.94,-63.75,8],[15.4,-64.27],[22.84,-64.45,22.88,-56.96,9],
 [22.88,-42.42],[22.88,-41.07,20.1,-40.8,4],[17.15,-40.66,17.15,-38.2],
 [17.15,28.17],[17.15,29.82,19.3,30.33],[22.7,31.19,22.7,34.98],
 [22.7,41.45,15.4,41.45,10],[-10,41.45],[-17.3,41.45,-17.3,35,10],
 [-17.3,32.1,-15.2,31.33,5],[-14,30.72,-14,28.8,5])
const curbs=[...outside,island]
// Raw 0.75 m pixels do not resolve small hardware. Drains and materials
// are model detail. Crossings follow broad light bars and footway landings.
const grates=[
 [-35.62,25.6],[-35.56,52.8],[-35.54,-12.55],[-24.14,-55.27],
 [-14.31,16.84],[17.46,21.4],[17.46,-20.2],[23.22,-50.6],
 [36.22,20.56],[36.22,-41.76],[36.22,-16.76],[-13.07,-53.68],
 [10.4,41.78,PI/2],[6.4,51.09,PI/2],[12.9,-64.54,PI/2]
]
const drains=[[-21.53,9.3],[-25.88,41.84],[-19.63,-49.32],[11.5,47.8],
 [27.4,27.15],[24.98,-7.26],[28.5,-49.4],[1.36,-52.12],[8.9,-71.3]]
const pad=[[-12.92,-56.52],[-24.4,-56.52],[-9.11,41.53],[-9.11,51.56],
 [16.77,41.44],[16.77,51.26],[22.67,36.51],[36.55,36.51],
 [-14.34,30.1],[-30.56,30.1],[17.15,8.01],[33.7,8.01]]
const planters=[[-.33,-62.36],[8.69,-62.48],[17.76,-62.55]]
export function parkStreetPaint(c,X,Z,S,size){
 if(X>55||X+S< -56||Z>70||Z+S< -88)return
 const near=size>=1024,mid=size>=256
 const mark='#ebe7d4',fade='#d7d2bc'
 let state=824624
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 function path(p){
   c.moveTo(...p[0])
   for(let i=1;i<p.length;i++)c.lineTo(...p[i])
 }
 function stroke(p,color,w){
   c.beginPath();path(p);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function line(x,z,u,v,w,color=mark){stroke([[x,z],[u,v]],color,w)}
 function rect(x,z,w,h,color){c.fillStyle=color;c.fillRect(x,z,w,h)}
 function ellipse(x,z,a,b,color,rot=0){
   c.beginPath();c.ellipse(x,z,a,b,rot,0,PI*2);c.fillStyle=color;c.fill()
 }
 function polygon(p,color){c.beginPath();path(p);c.closePath();c.fillStyle=color;c.fill()}
 function jointed(p,depth,offset=0){
   let next=1.36
   for(let i=1;i<p.length;i++){
     const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,d=hypot(dx,dz)
     if(!d)continue
     for(;next<d;next+=1.63){
       const u=x+(dx*next-dz*offset)/d,v=z+(dz*next+dx*offset)/d
       line(u,v,u-dz/d*depth,v+dx/d*depth,.06,'#a39c8d')
     }
     next-=d
   }
 }
 c.save()
 c.lineJoin='round';c.lineCap='butt';c.setLineDash([])
 // Erase the generic curb lines left by offset roads, except where this
 // patch joins them. Leave the park's central grass and footway kit alone.
 for(const p of outside){
   stroke(p,'#a39b8d',6.1);stroke(p,'#c7bdab',5.96)
   if(near){jointed(p,3.03);stroke(p,'#d6cdb8',.94)}
 }
 rect(-14,-42,31.1,6.21,'#c9bbab')
 polygon([[-13.9,-41.72],[17.15,-41.72],[17.15,-38.8],[22.82,-42.54],[22.82,-59.9],[17.65,-64.2],[-9.88,-63.72],[-14.26,-58]],'#cbbfa9')
 polygon([[-17.3,35],[-13.6,29.3],[-13.6,35],[17.15,35],[17.15,29.2],[22.68,32.34],[22.7,41.45],[-17.3,41.45]],'#cdbfa6')
 polygon([[-11.8,34.99],[14.3,34.99],[14.3,38.99],[3.48,38.99],[3.48,37.84],[-.81,37.84],[-.81,39.02],[-11.8,39.02]],'#8a9c52')
 // The curved ends have small planted triangles outside the path.
 polygon([[-17.26,34.81],[-16.64,38.1],[-15.2,39.41],[-13.73,39],[-13.73,31.1]],'#88994f')
 polygon([[17.19,31.13],[22.5,33.14],[22.5,37.24],[19.4,39.2],[17.21,39.2]],'#879953')
 if(near){
   for(let x=-11.7;x<15.34;x+=1.45)line(x,39,x,41.45,.05,'#a79e8b')
   for(let z=31.25;z<40;z+=1.45){
     line(-13.61,z,-11.86,z,.051,'#a79e8b')
     line(14.42,z,17.11,z,.051,'#a79e8b')
   }
   for(let x=-11;x<20;x+=1.7)line(x,-63.91,x,-60.88,.058,'#a69c8b')
   line(-10.6,-61.21,20,-61.76,.09,'#afa58f')
 }
 // Southern turnaround with opposing perpendicular banks. The aerial
 // also shows a strongly contrasting strip near the eastern end.
 c.save();c.beginPath();path(island);c.closePath();c.clip()
 rect(-14.1,-60.84,37.1,18.91,'#85827c')
 rect(-14.1,-55.22,37.1,7.7,'#777675')
 rect(-12.8,-60.94,35.7,.58,'#c1b9a6')
 if(mid){
   for(const z of [-60.34,-47.35]){
     const last=z< -50?16.51:6.38
     for(let x=-5.97;x<last;x+=2.93)line(x,z,x,z+5.22,.124,fade)
   }
   rect(-9.73,-60.12,3.61,4.87,'#a9a18e')
   for(let d=0;d<4;d++)line(-9.74,-60+d*.84,-6.11,-57.84+d*.84,.105,fade)
   for(const x of [-4.5,-1.57,1.36,4.29,7.22,10.15,13.08]){
     rect(x-.81,-60.08,1.62,.2,'#d0cabb')
     if(x<6)rect(x-.81,-42.65,1.62,.2,'#d0cabb')
   }
 }
 for(const [x,z] of planters){
   ellipse(x+.1,z+.1,.92,.81,'#776f58')
   ellipse(x,z,.78,.775,'#b5a78c');ellipse(x,z,.56,.56,'#55513a')
 }
 c.restore()
 // Keep the ground texture continuous across the worker's 160 m cell edge.
 c.save();c.beginPath();path(outside.flat());c.closePath();path(island);c.closePath()
 c.clip('evenodd')
 rect(-64,-90,124,164,'#737376')
 // Traffic-polished strips are curved to the adjusted routes.
 const travel=[
   [...main.slice().reverse(),[-24.692,.148],[-24.647,7.662],[-23.546,39.532],west,[-24.308,76.177]],
   side,chest,[...curve.slice().reverse(),[42.941,58.854],[47.514,61.186],[59.88,61.741]],
   [[-60,-74.96],[-27.44,-73.51],[-17.96,-68.74],[2,-69.18],[28.71,-70.07],[41,-71.4],[59,-71.75]],
   [[-27.44,-73.5],[-27.9,-112]],[[41,-71.4],[40.65,-112]]
 ]
 for(const p of travel){
   stroke(p,'#6a6b6e',9.24)
   for(const d of [-2.17,2.17]){
     const shift=q=>p.map(([x,z],i)=>{
       const a=p[max(i-1,0)],b=p[min(i+1,p.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1
       return [x-dz/l*q,z+dx/l*q]
     })
     stroke(shift(d),'#646569',2.84)
     if(near)for(const o of [-.78,.78])stroke(shift(d+o),'rgba(38,40,42,.09)',.56)
   }
 }
 // Patches near each frontage, tar seams and compressed tire marks are
 // decorative. Repeatable seeds keep the same marks after tile changes.
 if(near){
   for(const [x,z,w,h] of [[-26,1.5,2.61,6.1],[-26.85,36,3.9,2.2],[6.5,45,6.1,2.3],[19.8,47.42,2.7,1.29],
    [-23,-47.8,3.62,5.13],[22.18,-27.52,2.7,3.61],[29.7,19.6,2.1,3.72],[-8.83,-71.37,4.31,2.53]]){
     rect(x,z,w,h,'rgba(31,31,34,.21)');rect(x+.097,z+.078,w-.18,h-.17,'rgba(152,151,147,.24)')
   }
   for(let i=0;i<96;i++){
     let x=-38+random()*78,z=-72+random()*133
     const a=random()*PI,p=[[x,z]]
     for(let j=0;j<8;j++){
       x+=.32*cos(a)+(random()-.5)*.23;z+=.32*sin(a)+(random()-.5)*.23
       p.push([x,z])
     }
     stroke(p,'rgba(29,27,26,.43)',.054+random()*.058)
   }
   for(let i=0;i<520;i++){
     const x=random()*80-40,z=random()*143-74,r=.04+.21*random()
     ellipse(x,z,r,r*.67,i%2?'rgba(12,14,17,.12)':'rgba(197,187,165,.11)',random()*PI)
   }
 }
 // Public square parking is angled in four different directions.
 if(mid){
   for(const [x,z,n,a,d,r] of rows){
     const dx=r*sin(a),dz=r*cos(a)
     if(near)for(let i=0;i<n;i++){
       if(random()<.19)continue
       const v=z+d*i
       ellipse(x,v,2.11+random()*.45,1.06,'rgba(36,32,30,.066)',PI/2-a)
       for(let k=0;k<3;k++)ellipse(x+dx*.37+random()*.48-.24,v+dz*.37+random()*.62-.31,
         .54,.31,'rgba(35,27,19,.083)',PI/2-a)
     }
     for(let i=0;i<=n;i++){
       const b=z+(i-.5)*d
       line(x-dx,b-dz,x+dx,b+dz,.118,'#dddacb')
     }
   }
   // Parallel box on the north curb. Narrow return lines at the ends.
   line(-7.71,42.13,-7.71,45.37,.13);line(-7.71,45.37,-1.57,45.37,.13)
   line(-1.57,45.37,-1.57,42.05,.13)
   line(-1.57,44.28,15.74,44.12,.094,fade)
   // Lower-contrast broken whites on the visible north/south axes.
   c.setLineDash([2.96,5.8])
   for(const p of [
     [[-23.6,62.63],[-23.69,54.44]],[[-23.65,39.1],[-24.68,7.9],[-24.69,.15],...main.slice(0,-1)],
     [side[1],side[2],side[3],side[4]]
   ])stroke(p,'#c8c6b8',.133)
   c.setLineDash([])
   // White Ct channelization and the north return at East Side Square.
   const hatch=(p,spacing=1.48)=>{
     c.save();c.beginPath();path(p);c.closePath();c.clip()
     for(let x=p[0][0]-20;x<p[0][0]+32;x+=spacing)line(x,p[0][1]+9,x+14,p[0][1]-9,.185,'#d7d5c9')
     c.restore();stroke(p,'#dad9c9',.177)
   }
   hatch([[29.6,-65.13],[36.17,-69.47],[38.46,-69.4],[34.9,-66.06],[29.6,-65.13]])
   hatch([[20.27,42.68],[25.66,42.76],[25.73,45.68],[20.27,42.68]],1.37)
   for(const x of [10.1,12.86,15.61,18.33,21,23.82,26.65])line(x,-74.8,x-3,-71.44,.154,fade)
   // Two-line crossings where an approach and a landing align. Stop bars
   // are interpreted from the brightest broad returns, not turning advice.
   function across(x,z,u,v,w){
     const len=hypot(u-x,v-z),a=(v-z)/len*w*.5,b=(x-u)/len*w*.5
     for(const s of [-1,1])line(x+s*a,z+s*b,u+s*a,v+s*b,.184,'#e0ddcc')
   }
   across(-24.36,-56.47,-12.83,-56.47,2.36)
   across(-30.7,30.48,-13.72,30.05,2.16)
   across(-9.16,41.66,-9.16,51.62,2.06)
   across(16.86,41.56,16.87,51.37,2.03)
   across(22.67,36.23,36.44,36.23,2.48)
   across(17.21,8.02,33.77,8.02,2.35)
   line(-24.7,-62.49,-8.7,-62.49,.435)
   line(-8.98,-68.67,-8.98,-64.05,.396)
   line(-11.1,41.78,-11.1,51.65,.41)
   line(22.36,39.16,30.22,39.16,.32)
 }
 // Raised curb faces receive a thin shadow in the gutter, also visible
 // from above the distance at which the actual curb mesh disappears.
 for(const p of curbs){
   stroke(p,'#555354',1.64);stroke(p,'#908c82',1.42)
   stroke(p,'#746e61',.69);stroke(p,'#464442',.42)
 }
 c.restore()
 for(const p of curbs)stroke(p,'#cec6b4',.28)
 // The south courts open onto Main and East Side at the ends of the aisle.
 for(const x of [-12.79,22.86]){
   rect(x-1.04,-55.12,2.08,6.89,'#84817e')
   if(near)for(const z of [-55.12,-52.83,-50.59,-48.38])line(x-.99,z,x+.98,z,.056,'#686461')
 }
 if(near){
   for(const [x,z,a=0] of grates){
     c.save();c.translate(x,z);c.rotate(a)
     rect(-.283,-.532,.566,1.064,'#3f3d37')
     for(let i=0;i<8;i++)rect(-.218,-.44+i*.114,.436,.049,'#8a877d')
     c.restore()
   }
   for(const [x,z] of drains){
     for(const [r,color] of [[.57,'#494846'],[.47,'#938e82'],[.41,'#343535'],[.347,'#67655d']])ellipse(x,z,r,r,color)
   }
 }
 c.restore()
}
// One static draw. The ground atlas carries distant markings, wheel wear
// and shadows. Close up, a rolled curb, cast iron, curb ramps and exposed
// aggregate planters have actual profiles and are lit by the scene.
export function parkRoad(scene,ground,low){
 const B=BABYLON,P=[],N=[],C=[],I=[]
 function face(a,b,c,d,k,l=1){
   const n=P.length/3
   const r=(k>>16)*l/255,g=(k>>8&255)*l/255,u=(k&255)*l/255
   for(const q of [a,b,c,d]){P.push(...q);C.push(r,g,u,1)}
   I.push(n,n+1,n+2,n,n+2,n+3)
 }
 function loc(x,z,a=0){
   const dx=cos(a),dz=sin(a)
   return (s,t,h)=>{
     const X=x+s*dx-t*dz,Z=z+s*dz+t*dx
     return [X,ground(X,Z)+h,Z]
   }
 }
 function plane(q,u,v,x,z,h,color){
   face(q(u,v,h),q(x,v,h),q(x,z,h),q(u,z,h),color)
 }
 function ring(q,n,r0,h0,r1,h1,k,j=0){
   const at=(i,r,h)=>q(r*cos(i*2*PI/n),r*sin(i*2*PI/n),h)
   for(let i=0;i<n;i++)face(at(i,r0,h0),at(i+1,r0,h0),at(i+1,r1,h1),at(i,r1,h1),k,1-j*(i%3))
 }
 // Curb profile vertices use the same miter at the end of one block
 // and the beginning of the next. Lower the lip at each pedestrian landing.
 const height=(x,z)=>{
   let H=.092
   for(const [u,v] of pad)H=min(H,.028+.064*max(0,hypot(x-u,z-v)-1.02))
   if(abs(x)<15&&z< -45&&z> -55)H=.026
   return H
 }
 for(const p of curbs){
   const section=[]
   for(let j=1;j<p.length;j++){
     const [x,z]=p[j-1],[u,v]=p[j],nx=u-x,nz=v-z,len=hypot(nx,nz)
     const n=ceil(len/(low?2.1:1.47))
     for(let i=0;i<n;i++)section.push([x+nx*i/n,z+nz*i/n])
   }
   section.push(p.at(-1))
   const last=section.length-1
   const verts=section.map(([x,z],i)=>{
     const a=section[i-1]||(p===island?section[last-1]:[x,z])
     const b=section[i+1]||(p===island?section[1]:[x,z])
     const norm=(u,v)=>(u||v)?[u/hypot(u,v),v/hypot(u,v)]:[0,0]
     const [u,v]=norm(x-a[0],z-a[1]),[f,g]=norm(b[0]-x,b[1]-z)
     const den=1+u*f+v*g
     const h=height(x,z)
     const q=(d,y)=>{
       const ax=x-d*(v+g)/den,az=z+d*(u+f)/den
       return [ax,ground(ax,az)+y,az]
     }
     return [q(-.115,-.023),q(-.096,h-.019),q(-.07,h),q(.163,h),q(.354,-.014)]
   })
   for(let i=1;i<verts.length;i++){
     const [x,z]=section[i],[u,v]=section[i-1]
     if(p===island&&(z+v)*.5> -55.12&&(z+v)*.5< -48.23)continue
     const l=verts[i-1],r=verts[i],t=.91+.04*cos(i*24.7)+.037*sin(i*2.125)
     const band=(a,b,k)=>face(l[a],r[a],r[b],l[b],k,t)
     if(low)band(0,2,0xa69d89)
     else {band(0,1,0x9e9482);band(1,2,0xe2d6ba)}
     band(2,3,0xd0c8b3);band(3,4,0xbeb5a1)
   }
 }
 for(const [x,z] of pad){
   const onChest=z>40,a=onChest?(z>47?PI:0):(x>30||x> -19&&x<0)?PI/2:-PI/2
   const q=loc(x,z,a)
   plane(q,-.848,-.75,.848,-.1,.034,0x875f33)
   plane(q,-.819,-.72,.819,-.123,.037,0xc89447)
   if(!low)for(let i=0;i<13;i++)for(let j=0;j<4;j++){
     const u=-.755+.119*i,v=-.642+.14*j
     plane(q,u,v,u+.052,v+.051,.043,0xe3bc68)
   }
 }
 for(const [x,z,a=0] of grates){
   const q=loc(x,z,a)
   plane(q,-.228,-.509,.228,.51,.021,0x5d5951)
   plane(q,-.19,-.46,.19,.46,.027,0x272728)
   for(let i=0;i<10;i++){
     const v=-.421+.091*i
     plane(q,-.201,v,.201,v+.04,.037,i%2?0x77736c:0x8a8477)
   }
   plane(q,-.018,-.464,.018,.46,.042,0x69635c)
 }
 for(const [x,z] of drains){
   const q=loc(x,z,x+z),n=low?12:24
   ring(q,n,.476,.014,.41,.021,0x6d6860,.033)
   ring(q,n,.396,.022,0,.022,0x424241)
   ring(q,n,.357,.031,.334,.031,0x888276)
   if(!low){
     for(let i=-3;i<4;i++){
       const w=Math.sqrt(.097-(i*.081)**2)
       plane(q,-w,i*.081-.016,w,i*.081+.016,.034,0x68655e)
       plane(q,i*.081-.014,-w,i*.081+.014,w,.038,0x6d6960)
     }
   }
 }
 // Three dark circular features are separately visible on the south apron.
 // Their modeled planting, material and heights are interpretive.
 for(const [x,z] of planters){
   const q=loc(x,z),n=low?10:16
   for(const [r,h,R,H,k] of [[.45,-.09,.49,.115,0x797260],[.49,.115,.59,.53,0xb3a690],
     [.59,.53,.65,.54,0x867a65],[.65,.54,.65,.641,0xbdaf98],[.65,.641,.545,.654,0xd1c9b4],
     [.545,.654,.53,.58,0x8b826d],[.53,.58,0,.58,0x4b3927]])ring(q,n,r,h,R,H,k,.035)
   for(let j=0;j<(low?34:76);j++){
     const a=j*2.399,r=.12+.451*(j%9)/8,h=.76+.23*cos(3.2*j)
     const u=r*cos(a),v=r*sin(a),d=.14*cos(a+.75),e=.14*sin(a+.75)
     face(q(0,0,.61),q(u+d,v+e,h-.066),q(1.14*u,1.14*v,h),q(u-d,v-e,h-.118),[0x4c6527,0x769134,0x5d7c29][j%3])
     if(j%4===0)face(q(u-.08,v,h),q(u,v-.07,h+.089),q(u+.08,v,h),q(u,v+.07,h+.072),j%8?0xf9ca49:0xcd4f40)
   }
 }
 B.VertexData.ComputeNormals(P,I,N)
 const vd=new B.VertexData()
 Object.assign(vd,{positions:P,colors:C,normals:N,indices:I})
 const m=new B.Mesh('Public square • cut curbs, cast iron and terrace bowls',scene)
 vd.applyToMesh(m)
 m.material=new B.StandardMaterial('Canton • curb stone and castings',scene)
 m.material.backFaceCulling=false;m.material.twoSidedLighting=true
 m.material.specularColor=new B.Color3(.057,.054,.051)
 m.isPickable=false;m.receiveShadows=true;m.addLODLevel(low?128:174,null);m.freezeWorldMatrix()
 return {blocked:(x,z,r=.34)=>planters.some(([u,v])=>(x-u)**2+(z-v)**2<(r+.71)**2)}
}
