import {doors} from './inside/places.js'
import {evidence} from './evidence.js'
import {removed} from './reconcile.js'
// City atlas. Every point, label and streamed aerial tile uses the same
// Jones Park local metric coordinates as the street graph and the 3D scene.
const {min,max,floor,hypot,cos,sin,PI,atan2}=Math
const clamp=(v,l,h)=>max(l,min(h,v))
const $=id=>document.getElementById(id)
export const lengthText=m=>m<160?Math.round(m*3.28084)+' ft':(m/1609.344).toFixed(m<1609?2:1)+' mi'
const norm=s=>s.toLowerCase().replace(/[’'.,]/g,'').replace(/\b(north|south|west|east|avenue|street|road|drive|first|second|third|fourth|fifth)\b/g,v=>({avenue:'ave',street:'st',road:'rd',drive:'dr',first:'1st',second:'2nd',third:'3rd',fourth:'4th',fifth:'5th'})[v]||v[0]).trim().replace(/\s+/g,' ')
// Second order inverse of the ellipsoidal azimuthal equidistant projection.
export function streetLink(x,z,yaw){
 const r=Math.PI/180,phi=40.556415*r,e2=.00669437999014,h=1-e2*sin(phi)**2
 const N=6378137/Math.sqrt(h),M=N*(1-e2)/h
 const lat=phi+(z-x*x*Math.tan(phi)/(2*N))/M-1.5*e2*sin(phi)*cos(phi)/h*(z/M)**2
 const lon=-90.034846+x*(1+z*Math.tan(phi)/N)/(r*N*cos(phi))
 return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+(lat/r).toFixed(6)+'%2C'+lon.toFixed(6)+'&heading='+((yaw/r%360+360)%360).toFixed(1)+'&pitch=0&fov=79'
}
export function roadIndex(edges){
 const groups=new Map(),junctions=new Map(),result=[]
 for(const e of edges){
   if(!e.name)continue
   if(!groups.has(e.name))groups.set(e.name,[])
   groups.get(e.name).push(e)
   for(const n of [e.u,e.v]){
     if(!junctions.has(n))junctions.set(n,new Set())
     junctions.get(n).add(e.name)
   }
 }
 for(const [name,es] of groups){
   const nodes=es.flatMap(e=>[e.xz[0],e.xz.at(-1)])
   const X=nodes.reduce((s,v)=>s+v[0],0)/nodes.length,Z=nodes.reduce((s,v)=>s+v[1],0)/nodes.length
   let best=Infinity,point,angle
   for(const e of es)for(let j=1;j<e.xz.length;j++){
     const [a,b]=e.xz[j-1],[c,d]=e.xz[j],x=(a+c)/2,z=(b+d)/2
     const dist=hypot(x-X,z-Z)+max(0,40-hypot(a-c,b-d))
     if(dist<best){point=[x,z];best=dist;angle=atan2(c-a,d-b)}
   }
   result.push({id:'road-'+name,kind:'Street',name,x:point[0],z:point[1],angle,es})
 }
 const crossings=[]
 for(const [id,names] of junctions){
   const a=[...names]
   for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
     if(a[i].slice(2)===a[j].slice(2))continue
     const e=groups.get(a[i]).find(e=>e.u===id||e.v===id),p=e.u===id?e.xz[0]:e.xz.at(-1)
     crossings.push({id:'cross-'+id+'-'+i+j,kind:'Junction',name:a[i]+' & '+a[j],x:p[0],z:p[1]})
   }
 }
 return {roads:result.sort((p,q)=>p.name.localeCompare(q.name)),crossings}
}
export function cityMap(graph,places,nav,getPosition,visit,route,clear,ride,fly){
 const m=$('map'),ctx=m.getContext('2d'),box=$('atlas'),search=$('find'),list=$('list')
 const {edges,snap}=nav.network,{roads,crossings}=roadIndex(edges)
 // Search, walking routes, car arrivals and the door prompt share one coordinate.
 const entryPins=doors.map((d,i)=>({id:'entry-'+i,name:d.name+(d.spawn?d.id==='wesley'?' · Avenue A':d.spawn[0]<0?' · NE platform':' · SE platform':''),
   exact:true,door:i,kind:'Entrance',address:d.address,x:d.x,z:d.z,angle:d.angle}))
 const sites=[...entryPins.filter(p=>!doors[p.door].spawn),...places.filter(p=>!entryPins.some(d=>d.name===p.name))]
 const index=[...sites,...entryPins.filter(p=>doors[p.door].spawn),...roads,...crossings]
 const fronts=new Map(),lookup=new Map(),addresses=[]
 // Reuse the same measured stops as Explore and Fly Canton. A bare footprint
 // number is never presented as a street address.
 fetch('blocks.json').then(r=>r.json()).then(data=>{
   for(const [street,rows] of Object.entries(data))for(const [ring,X,Z,U,V,part] of rows){
     const ref=evidence(ring,part),code=ring+(part?'-'+part:'')
     const p={id:'ring-'+ring+(part||''),kind:'Building',street,code,ring,
       x:X*.01,z:Z*.01,look:[U*.01,V*.01,ring],angle:atan2(U-X,V-Z),
       name:ref?.label||street+' · #'+ring}
     if(!fronts.has(ring))fronts.set(ring,[])
     fronts.get(ring).push(p);lookup.set('#'+code,p)
     if(ref?.label)addresses.push(p)
   }
   if(box.open&&search.value)populate()
 }).catch(()=>{})
 const key='canton.sights.1'
 let saved=[],memoryOnly=false
 try{
   const data=JSON.parse(localStorage.getItem(key)||'[]')
   saved=data.filter(p=>Number.isFinite(p?.x+p.z+p.angle)&&hypot(p.x-575,p.z-675)<5246&&typeof p.name==='string'&&p.kind==='Saved')
 }catch{memoryOnly=true}
 function store(){
   try{localStorage.setItem(key,JSON.stringify(saved))}catch{memoryOnly=true}
   $('scope').textContent=memoryOnly?'Saved for this session':'Saved on this browser'
 }
 function remember(){
   const p=choice||{x:player.x,z:player.z,angle:player.yaw,exact:true,name:snap([player.x,player.z]).edge.name||'Canton'}
   const existing=saved.find(q=>q.id===p.id)
   $('nickname').value=existing?.name||p.name
   $('forget').hidden=!existing
   $('scope').textContent=memoryOnly?'This session only':'On this browser only'
   $('bookmark').showModal();$('nickname').select()
   const done=()=>{
     $('bookmark').close()
     search.value='';populate();select(saved.find(q=>q.id===p.id)||saved[0]||null,false)
   }
   $('saveForm').onsubmit=e=>{
     e.preventDefault()
     const name=$('nickname').value.trim()
     if(!name)return
     if(existing)existing.name=name
     else saved.unshift({id:'mark-'+Date.now(),name,x:p.x,z:p.z,angle:p.angle??player.yaw,kind:'Saved',exact:!!p.exact,look:p.look})
     store();done()
     $('distance').textContent=$('scope').textContent+' · '+$('distance').textContent
   }
   $('forget').onclick=()=>{
     saved=saved.filter(q=>q!==existing);store();done()
     select(null,false)
   }
 }
 $('remember').onclick=remember
 // Hit-test the mapped polygon, independent of the stylized roof and porch meshes.
 function roofAt(x,z){
   x*=100;z*=100
   for(let id=0;id<nav.footprints.length;id++){
     if(removed.has(id))continue
     const row=nav.footprints[id]
     let hit=false
     for(let i=2,j=row.length-2;i<row.length;j=i,i+=2){
       const a=row[i],b=row[i+1],c=row[j],d=row[j+1]
       if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
     }
     if(hit)return id
   }
   return -1
 }
 let x=0,z=0,s=.12,w,h,preview=null,choice=null,player,air=true,pins=[],pending=false
 const images=new Map(),bg=new Image(),active=new Map(),tau=PI*2
 let touched=false
 function drawLater(){if(!pending&&box.open){pending=true;requestAnimationFrame(()=>{pending=false;if(box.open)paint()})}}
 function image(key){
   let img=images.get(key)
   if(img){images.delete(key);images.set(key,img);return img}
   img=new Image();img.decoding='async';img.onload=drawLater;img.src='air/'+key+'.webp'
   images.set(key,img)
   if(images.size>24)images.delete(images.keys().next().value)
   return img
 }
 const uv=(a,b)=>[w*.5+(a-x)*s,h*.5-(b-z)*s]
 const xy=(a,b)=>[x+(a-w*.5)/s,z-(b-h*.5)/s]
 const line=(a,c,f)=>{ctx.strokeStyle=c;ctx.lineWidth=f;ctx.stroke(a)}
 const clip=(left,top,width,height)=>left<w&&left+width>0&&top<h&&top+height>0
 const disk=(a,b,r,c,out='#102130',width=2)=>{
   ctx.beginPath();ctx.arc(a,b,r,0,tau);ctx.fillStyle=c;ctx.fill()
   if(out){ctx.strokeStyle=out;ctx.lineWidth=width;ctx.stroke()}
 }
 const path=(p,pts)=>{let q=uv(...pts[0]);p.moveTo(...q);for(let i=1;i<pts.length;i++)p.lineTo(...uv(...pts[i]))}
 function paint(){
   const dpr=min(2.5,max(1.5,devicePixelRatio))
   w=m.clientWidth;h=m.clientHeight
   if(!w||!h)return
   if(m.width!==Math.round(w*dpr)||m.height!==Math.round(h*dpr)){m.width=Math.round(w*dpr);m.height=Math.round(h*dpr)}
   ctx.setTransform(dpr,0,0,dpr,0,0)
   ctx.fillStyle='#0c1b22';ctx.fillRect(0,0,w,h)
   const [A,B]=uv(575,675)
   ctx.save();ctx.beginPath();ctx.arc(A,B,s*5250,0,tau);ctx.clip()
   ctx.fillStyle='#253743';ctx.fillRect(0,0,w,h)
   if(air){
     if(bg.complete&&bg.naturalWidth)ctx.drawImage(bg,...uv(-4825,6075),10800*s,10800*s)
     if(s>.245){
       for(let j=0;j<12;j++)for(let i=0;i<12;i++){
         const [u,v]=uv(-4825+i*900,6075-j*900)
         if(!clip(u,v,s*900,s*900))continue
         const img=image(j*12+i)
         if(img.complete&&img.naturalWidth)ctx.drawImage(img,u,v,s*900+.35,s*900+.35)
       }
     }
     ctx.fillStyle=s<.26?'rgba(4,18,29,.39)':'rgba(4,16,27,.17)'
     ctx.fillRect(0,0,w,h)
   }else{
     for(const [key,c] of [['city','#334856'],['park','#27574a'],['water','#157797']]){
       ctx.fillStyle=c
       for(const polygon of nav.data[key]){
         const p=new Path2D()
         for(const ring of polygon){path(p,ring);p.closePath()}
         ctx.fill(p,'evenodd')
       }
     }
     if(s>.33){
       ctx.fillStyle='#415662'
       for(let id=0;id<nav.footprints.length;id++){
         if(removed.has(id))continue
         const row=nav.footprints[id]
         const [u,v]=uv(row[2]*.01,row[3]*.01)
         if(!clip(u-150*s,v-150*s,300*s,300*s))continue
         ctx.beginPath();ctx.moveTo(u,v)
         for(let i=4;i<row.length;i+=2)ctx.lineTo(...uv(row[i]*.01,row[i+1]*.01))
         ctx.fill()
       }
     }
   }
   const paths=[new Path2D(),new Path2D()],labels=[],profiles=new Map()
   for(const e of edges){
     const [u,v]=uv(e.minX,e.maxZ)
     if(!clip(u,v,(e.maxX-e.minX)*s,(e.maxZ-e.minZ)*s))continue
     const big=e.class==='secondary'
     if(!air&&s>.49){
       const width=2*(e.halfWidth??(big?6.3:e.class==='local'?5.2:2))
       const key=(big?'h':'r')+width
       if(!profiles.has(key))profiles.set(key,{p:new Path2D(),big,width})
       path(profiles.get(key).p,e.xz)
     }else path(paths[+big],e.xz)
     if((big||s>.4)&&e.name)labels.push(e)
   }
   ctx.lineJoin=ctx.lineCap='round'
   for(let i=0;i<2;i++){
     const lw=air?i?2.15:1:clamp((i?9:6)*s,i?3:1.4,26)
     const a=air?clamp(1.025-s,.12,.66):1
     ctx.globalAlpha=a
     line(paths[i],'#0e1a22',lw+(air?1:2))
     line(paths[i],i?'#f5d48e':air?'#eef5fa':'#9bb0ba',lw)
     ctx.globalAlpha=1
   }
   for(const {p,width} of profiles.values())line(p,'#0e1a22',width*s+1.6)
   for(const {p,big,width} of profiles.values())line(p,big?'#f5d48e':'#9bb0ba',width*s)
   if(choice?.look){
     const [a,b,id]=choice.look,row=nav.footprints[id]
     if(row){
       const onto=new Path2D()
       onto.moveTo(...uv(row[2]*.01,row[3]*.01))
       for(let i=4;i<row.length;i+=2)onto.lineTo(...uv(row[i]*.01,row[i+1]*.01))
       onto.closePath();ctx.fillStyle='#ffc82655';ctx.fill(onto);line(onto,'#ffcd47',2)
       const sight=new Path2D();sight.moveTo(...uv(choice.x,choice.z));sight.lineTo(...uv(a,b))
       ctx.setLineDash([3,4]);line(sight,'#ffda73',2);ctx.setLineDash([])
     }
   }
   if(choice?.es){let p=new Path2D();for(const e of choice.es)path(p,e.xz);line(p,'#fff1c8',5)}
   if(preview?.length>1){let p=new Path2D();path(p,preview);line(p,'#382d23',6);line(p,'#ffbb37',3.5)}
   ctx.restore()
   ctx.beginPath();ctx.arc(A,B,s*5250,0,tau);ctx.lineWidth=1;ctx.strokeStyle='#abc5c9';ctx.stroke()
   const [px,py]=uv(player.x,player.z)
   const busy=[[px-15,py-15,px+15,py+15],[4,5,216,51],[w-58,5,w,h-4],[0,h-50,130,h]]
   const space=(l,t,r,b)=>l>3&&t>4&&r<w-4&&b<h-4&&!busy.some(([f,g,i,j])=>l<i&&f<r&&t<j&&g<b)
   pins=[]
   const marks=[...(choice?[choice]:[]),...[...saved,...(s>1.25?entryPins.filter(p=>doors[p.door].spawn):[]),...sites].filter(p=>p.id!==choice?.id)]
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 13px system-ui'
   for(const p of marks){
     const [u,v]=uv(p.x,p.z),sel=p===choice
     if(!clip(u-12,v-12,24,24))continue
     const d=s<.28?10:15
     if(!sel&&pins.some(k=>hypot(k.u-u,k.v-v)<d))continue
     pins.push({u,v,p});busy.push([u-6,v-6,u+6,v+6])
   }
   for(const k of pins){
     const {u,v,p}=k,sel=p===choice,L=ctx.measureText(p.name).width+16
     disk(u,v,sel||p.kind==='Entrance'?8:4.5,sel?'#ffc24d':p.kind==='Entrance'?'#7cf4db':p.kind==='Saved'?'#63e4bb':'#f6fffb')
     if(!sel&&p.kind==='Entrance'){
       ctx.strokeStyle='#11332d';ctx.lineWidth=1.45
       ctx.strokeRect(u-2.9,v-4.1,5.8,8.2)
       ctx.fillStyle='#11332d';ctx.fillRect(u+.15,v-.65,1.6,1.6)
     }
     if(sel)disk(u,v,3,'#1c2a2d',null)
     if(!sel&&s<.18&&p.id[0]==='D')continue
     for(const [a,b] of [[u,v-22],[u,v+22],[u+L/2+10,v],[u-L/2-10,v]]){
       const rect=[a-L/2,b-12,a+L/2,b+12]
       if(space(...rect)){
         k.rect=rect;busy.push(rect);ctx.fillStyle=sel?'#ffc248':'rgba(7,20,27,.91)'
         ctx.beginPath();ctx.roundRect(a-L/2,b-11,L,22,6);ctx.fill()
         ctx.fillStyle=sel?'#111f28':'#fff';ctx.fillText(p.name,a,b)
         break
       }
     }
   }
   let placed=[]
   ctx.font='600 12px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#172935';ctx.fillStyle='#f3f6f2'
   for(const e of labels.sort((p,q)=>q.len-p.len)){
     let k=Math.floor(e.xz.length/2)
     const [a,b]=uv(...e.xz[k-1]),[c,d]=uv(...e.xz[k]),u=(a+c)/2,v=(b+d)/2
     const ang=atan2(d-b,c-a),L=ctx.measureText(e.name).width/2
     const W=absCos(ang)*L+9,H=Math.abs(sin(ang))*L+9
     if(e.len*s<2*L||!space(u-W,v-H,u+W,v+H)||placed.some(k=>k.name===e.name&&hypot(k.u-u,k.v-v)<275))continue
     placed.push({u,v,name:e.name});busy.push([u-W,v-H,u+W,v+H])
     ctx.save();ctx.translate(u,v);ctx.rotate(ang+(c<a?PI:0));ctx.strokeText(e.name,0,0);ctx.fillText(e.name,0,0);ctx.restore()
   }
   ctx.save();ctx.translate(px,py);ctx.rotate(player.yaw)
   disk(0,0,16,'rgba(77,194,255,.3)',null)
   ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(8,9);ctx.lineTo(0,6);ctx.lineTo(-8,9);ctx.closePath()
   ctx.fillStyle='#009cff';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.restore()
   const length=[10,25,50,100,200,400,800,1600,3200].find(v=>v*s>40)||3200
   ctx.fillStyle='#0e1c25de';ctx.beginPath();ctx.roundRect(9,h-42,length*s+16,34,6);ctx.fill()
   ctx.fillStyle='#fff';ctx.font='600 12px system-ui';ctx.textAlign='left';ctx.fillText(length>=1000?length/1000+' km':length+' m',16,h-29)
   ctx.fillRect(16,h-20,length*s,2)
 }
 const absCos=a=>Math.abs(cos(a))
 function zoom(k,u=w/2,v=h/2){
   const [a,b]=xy(u,v)
   s=clamp(s*k,min(w,h)/11300,4)
   x=clamp(a-(u-w/2)/s,-4625,5775);z=clamp(b+(v-h/2)/s,-4525,5875)
   drawLater()
 }
 function select(p,center=true){
   box.classList.remove('compact')
   choice=p;preview=p?nav.preview(p):null
   $('remember').textContent=p?.kind==='Saved'?'Edit spot':p?'Save spot':'Save here'
   $('selected').textContent=p?.name||'Choose a destination'
   $('visit').textContent=p?.kind==='Entrance'?'At the door':'Visit now'
   const dist=preview?.reduce((f,v,i)=>i?f+hypot(v[0]-preview[i-1][0],v[1]-preview[i-1][1]):0,0)
   const snapTo=p?snap([p.x,p.z]):null
   $('distance').textContent=p?lengthText(dist)+' by game route'+(p.kind==='Entrance'?' · '+p.address:p.look?' · Facing building':p.kind?'':' · '+(snapTo.edge.name||'Nearest road')):'Tap a street, rooftop or landmark'
   $('rideTo').disabled=$('routeTo').disabled=$('visit').disabled=!p
   $('compare').href=streetLink(p?.x??player.x,p?.z??player.z,p?.angle??player.yaw)
   $('compare').textContent=p?'Street View near destination':'Street View here'
   if(p&&center){x=p.x;z=p.z;s=p.es?clamp(min(w,h)/max(340,...p.es.flatMap(e=>e.xz.map(([a,b])=>2.34*hypot(a-x,b-z)))),.103,1.25):.74}
   for(const b of list.children)b.classList.toggle('selected',b.item===p)
   drawLater()
 }
 function populate(){
   const q=norm(search.value),terms=q.split(/[ &\/]+/).filter(Boolean)
   list.replaceChildren()
   const pool=q.startsWith('#')?[lookup.get(q)].filter(Boolean):[...saved,...index,...addresses]
   const candidates=q?pool.filter(p=>q.startsWith('#')||terms.every(t=>norm(p.kind==='Entrance'?p.name+' '+p.address+' entrance inside door':p.name).includes(t))).sort((a,b)=>{
     const score=p=>(norm(p.name)===q?-2:norm(p.name).startsWith(q)?-1:0)+(p.kind==='Junction'?3:0)
     return score(a)-score(b)||(a.kind==='Building'?1:0)-(b.kind==='Building'?1:0)
   }):[...saved,...sites,...roads]
   for(const p of candidates.slice(0,q?90:candidates.length)){
     const b=document.createElement('button');b.item=p
     const sub=document.createElement('small')
     sub.textContent=p.code?'#'+p.code:p.kind||lengthText(hypot(p.x-player.x,p.z-player.z))
     b.append(p.name,sub);b.onclick=()=>{select(p);search.blur()}
     b.classList.toggle('selected',p===choice);list.appendChild(b)
   }
   if(!candidates.length){const tip=document.createElement('p');tip.textContent='Try a street name or two crossing streets, such as Main & Locust.';list.appendChild(tip)}
   list.scrollTop=0
 }
 function open(aim){
   clear();player=getPosition();box.showModal();w=m.clientWidth;h=m.clientHeight
   if(!bg.src){bg.onload=drawLater;bg.src='air/region.jpg'}
   x=player.x;z=player.z;s=clamp(min(w,h)/2000,.14,.45)
   search.value='';populate();select(aim,false)
   if(aim){
     x=(player.x+aim.x)*.5;z=(player.z+aim.z)*.5
     s=min(w/(Math.abs(player.x-aim.x)*1.3+240),h/(Math.abs(player.z-aim.z)*1.3+240),.8)
   }
   paint()
 }
 function roadFront([x,z]){
   let best=null,limit=75
   for(const edge of edges){
     if(!edge.name||x<edge.minX-limit||x>edge.maxX+limit||z<edge.minZ-limit||z>edge.maxZ+limit)continue
     for(let i=1;i<edge.xz.length;i++){
       const [u,v]=edge.xz[i-1],[a,b]=edge.xz[i],dx=a-u,dz=b-v,t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1),0,1)
       const point=[u+dx*t,v+dz*t],gap=hypot(x-point[0],z-point[1])
       if(gap<limit){limit=gap;best={point,edge,gap}}
     }
   }
   return best
 }
 const pointer=e=>{let r=m.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 m.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.004),...pointer(e))}
 m.onpointerdown=e=>{m.setPointerCapture(e.pointerId);active.set(e.pointerId,pointer(e));touched=active.size>1}
 m.onpointermove=e=>{
   const last=active.get(e.pointerId);if(!last)return
   let p=pointer(e),dx=p[0]-last[0],dy=p[1]-last[1]
   if(!touched&&hypot(dx,dy)<4)return
   touched=true;active.set(e.pointerId,p)
   if(active.size===2){
     const [u,v]=[...active.values()].find(q=>q!==p)
     zoom(hypot(p[0]-u,p[1]-v)/max(1,hypot(last[0]-u,last[1]-v)),(u+p[0])/2,(v+p[1])/2)
   }else {x=clamp(x-dx/s,-4625,5775);z=clamp(z+dy/s,-4525,5875);drawLater()}
 }
 m.onpointercancel=m.onlostpointercapture=e=>active.delete(e.pointerId)
 m.onpointerup=e=>{
   active.delete(e.pointerId);if(touched)return
   let [a,b]=pointer(e)
   const pin=pins.find(({p,u,v,rect:r})=>hypot(a-u,b-v)<13||r&&r[0]<=a&&r[1]<=b&&r[2]>=a&&r[3]>=b)
   if(pin)return select(pin.p,false)
   let [u,v]=xy(a,b),near=snap([u,v]),[U,V]=near.point
   const id=s>.37?roofAt(u,v):-1
   let look=id>=0&&near.gap>3?[u,v,id]:null
   if(look&&fronts.has(id)){
     const cost=p=>hypot(p.look[0]-u,p.look[1]-v)
     return select(fronts.get(id).reduce((a,b)=>cost(a)<cost(b)?a:b),false)
   }
   if(look&&!near.edge.name){
     const named=roadFront([u,v])
     if(named&&named.gap<min(75,near.gap+32)){near=named;[U,V]=near.point}
   }
   const end=near.edge.xz.at(-1),start=near.edge.xz[0]
   const angle=look?atan2(u-U,v-V):atan2(end[0]-start[0],end[1]-start[1])
   select({id:'pin',kind:'Pin',name:near.edge.name||'Dropped pin',x:U,z:V,angle,look},false)
 }
 $('aerial').onclick=()=>{air=!air;$('aerial').textContent=air?'Street map':'Aerial photo';drawLater()}
 $('plus').onclick=()=>zoom(1.72);$('minus').onclick=()=>zoom(.58)
 $('whole').onclick=()=>{x=575;z=675;s=min(w,h)/10850;drawLater()}
 $('locate').onclick=()=>{x=player.x;z=player.z;s=1;drawLater()}
 $('skyMap').onclick=()=>{box.close();fly(choice||{x,z,angle:0,kind:'Pin',name:snap([x,z]).edge.name||'Canton'})}
 $('routeTo').onclick=()=>{if(choice){route(choice);box.close()}}
 $('rideTo').onclick=()=>{if(choice){box.close();ride(choice)}}
 $('visit').onclick=()=>{if(choice){box.close();visit(choice)}}
 $('clearRoute').onclick=()=>{route(null);select(null);$('clearRoute').hidden=true}
 const small=matchMedia('(max-width:760px) and (orientation:portrait)')
 // Keep the rows in place between pointerdown and click as the keyboard hides.
 // Selecting a row, selecting the map or closing restores the full controls.
 search.onfocus=()=>{if(small.matches)box.classList.add('compact')}
 search.oninput=()=>{if(small.matches)box.classList.add('compact');populate()}
 box.addEventListener('close',()=>{box.classList.remove('compact');active.clear()})
 search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();list.querySelector('button')?.click()}}
 new ResizeObserver(drawLater).observe(m)
 return aim=>{$('clearRoute').hidden=!aim;open(aim)}
}
