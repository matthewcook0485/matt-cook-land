import {within,center} from './boundary.js'
import {streetCircuit} from './circuit.js'
const limits=new Path2D()
let route
import {laneStops,drives} from './local-lanes.js'
import {roadNetwork} from './nav.js'
import {cityStreets} from './reconcile.js'
import {streetLink} from './atlas.js'
import {evidence} from './evidence.js'
import {planes} from './roof-planes.js'
const $=id=>document.getElementById(id)
const {max,min,hypot,floor,round,atan2,PI}=Math,canvas=$('world'),ctx=canvas.getContext('2d')
const colors=['#93a5b8','#ffda7d','#52e4c2'],kinds=['Unverified exterior','Location only','Exterior photo']
const token='canton.field.v1'
let W,H,x=0,z=0,s=1,scale=1,idle,photos=false,storage=true,book={}
try{book=JSON.parse(localStorage.getItem(token)||'{}')}catch{storage=false}
const base=new Image(),sheets=new Map(),all=[],byRing=new Map(),network=new Path2D(),frame=new Path2D()
const pointers=new Map()
let net,rays={},comparing=false
const widths=new Map()
let list=[],chosen=null,position=-1,highlight=new Set(),filtering=false
const inMile=1609.344
const norm=q=>q.toLowerCase().replace(/\b(north|east|south|west|street|avenue|road|drive|lane|place|court|fourth|fifth|sixth)\b/g,u=>({street:'st',avenue:'ave',road:'rd',drive:'dr',lane:'ln',place:'pl',court:'ct',fourth:'4th',fifth:'5th',sixth:'6th'}[u]||u[0])).replace(/[^0-9a-z]+/g,'').trim()
const num=n=>n.toLocaleString('en-US')
const view=(u,v)=>[W/2+(u-x)*s,H/2+(z-v)*s]
const world=(u,v)=>[x+(u-W/2)/s,z-(v-H/2)/s]
function refresh(){if(!idle)idle=requestAnimationFrame(draw)}
function sync(){
 W=canvas.clientWidth;H=canvas.clientHeight;scale=min(2.2,devicePixelRatio||1)
 canvas.width=round(W*scale);canvas.height=round(H*scale);refresh()
}
function goto(X,Z,S){x=max(-4825,min(5975,X));z=max(-4725,min(6075,Z));s=max(.025,min(10,S));refresh()}
function zoom(m,u=W/2,v=H/2){
 const [a,b]=world(u,v),n=max(.025,min(10,s*m))
 goto(a-(u-W/2)/n,b+(v-H/2)/n,n)
}
function icon(X,Z,r,color,edge){
 ctx.beginPath();ctx.arc(...view(X,Z),r,0,2*PI);ctx.fillStyle=color;ctx.fill()
 if(edge){ctx.lineWidth=2;ctx.strokeStyle=edge;ctx.stroke()}
}
function air(){
 if(!base.src){base.onload=refresh;base.src='air/region.jpg'}
 if(base.naturalWidth)ctx.drawImage(base,...view(-4825,6075),10800*s,10800*s)
 if(s<.27)return
 for(let k=0;k<144;k++){
  const [a,b]=view(-4825+k%12*900,6075-floor(k/12)*900)
  if(a>W||b>H||a<-s*900||b<-s*900)continue
  let img=sheets.get(k)
  if(!img){
    img=new Image();img.decoding='async';img.onload=refresh;img.src='air/'+k+'.webp'
  }
  sheets.delete(k);sheets.set(k,img)
  if(sheets.size>32)sheets.delete(sheets.keys().next().value)
  if(img.naturalWidth)ctx.drawImage(img,a,b,s*900+.45,s*900+.45)
 }
}
function draw(){
 idle=null;ctx.setTransform(scale,0,0,scale,0,0)
 ctx.fillStyle='#0a1c26';ctx.fillRect(0,0,W,H)
 const cut=W*Number($('split').value)*.01
 ctx.save()
 if(comparing){
   air();ctx.beginPath();ctx.rect(cut,0,W-cut,H);ctx.clip()
   ctx.fillStyle='#0a1c26';ctx.fillRect(0,0,W,H)
 }else if(photos){air();ctx.fillStyle='#08192258';ctx.fillRect(0,0,W,H)}
 ctx.save();ctx.translate(W/2-x*s,H/2+z*s);ctx.scale(s,-s)
 ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=photos&&!comparing?'#f9f7eb77':'#385565'
 if(s<.28){ctx.lineWidth=max(1.1/s,4.9);ctx.stroke(network)}
 else for(const [width,path] of widths){
    ctx.lineWidth=width;ctx.stroke(path)
 }
 ctx.strokeStyle='#63e6c8cc';ctx.lineWidth=1.6/s;ctx.setLineDash([6/s,3/s]);ctx.stroke(limits)
 ctx.beginPath();ctx.arc(0,0,inMile,0,2*PI);ctx.strokeStyle='#f6cc71bb';ctx.lineWidth=1.2/s;ctx.setLineDash([4/s,5/s]);ctx.stroke();ctx.setLineDash([])
 const dx=W/2/s,dz=H/2/s
 if(!photos&&s<.9){ctx.fillStyle='#45606f44';ctx.fill(frame)}
 for(const group of byRing.values()){
   const {X,Z,path,half,kind,id}=group
   if(Math.abs(X-x)>dx+half||Math.abs(Z-z)>dz+half)continue
   const active=!filtering||highlight.has(id)
   if(!active&&photos&&!comparing)continue
   ctx.globalAlpha=active?photos&&!comparing?.42:1:.14
   ctx.fillStyle=colors[kind]
   if(half*s<1.7){const r=active?1.24/s:.65/s;ctx.fillRect(X-r,Z-r,2*r,2*r)}
   else ctx.fill(path)
   if(active&&photos&&s>.65){ctx.globalAlpha=1;ctx.strokeStyle=colors[kind];ctx.lineWidth=1.5/s;ctx.stroke(path)}
 }
 ctx.globalAlpha=1
 if(chosen){
   ctx.strokeStyle='#ffdf8d';ctx.lineWidth=3/s;ctx.stroke(byRing.get(chosen.id).path)
   const alt=rays[chosen.key]
   if(alt){
     ctx.strokeStyle='#64e0cd';ctx.setLineDash([5/s,3/s])
     ctx.beginPath();ctx.moveTo(alt[0]*.01,alt[1]*.01);ctx.lineTo(chosen.u,chosen.v);ctx.stroke();ctx.setLineDash([])
     ctx.fillStyle='#64e0cd';ctx.beginPath();ctx.arc(alt[0]*.01,alt[1]*.01,4/s,0,2*PI);ctx.fill()
   }
   ctx.strokeStyle=alt===null?'#f39486':'#ffdf8d'
   ctx.beginPath();ctx.moveTo(chosen.x,chosen.z);ctx.lineTo(chosen.u,chosen.v);ctx.stroke()
 }
 ctx.restore()
 ctx.font='600 12px system-ui'
 if(s>=.24){
   const cells=[]
   for(const r of labels){
    const [a,b]=view(r.x,r.z)
    if(a<40||a>W-50||b<50||b>H-12)continue
    const half=ctx.measureText(r.n).width/2+10
    if(a<half||a>W-half||cells.some(c=>Math.abs(c.y-b)<24&&Math.abs(c.x-a)<half+c.w||c.n===r.n&&hypot(a-c.x,b-c.y)<345))continue
    if(chosen&&hypot(a-view(chosen.u,chosen.v)[0],b-view(chosen.u,chosen.v)[1])<47)continue
    cells.push({x:a,y:b,w:half,n:r.n});ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle='#112733ea';ctx.fillStyle='#e0eaf0';ctx.textAlign='center'
    ctx.strokeText(r.n,a,b);ctx.fillText(r.n,a,b)
   }
 }
 icon(0,0,4,'#ffd369','#142736')
 if(chosen){icon(chosen.u,chosen.v,7,'#ffd369','#152937');if(s>.35)icon(chosen.x,chosen.z,4.5,'white','#112530')}
 ctx.restore()
 if(comparing){
   ctx.fillStyle='#ffdb80';ctx.fillRect(cut-1,0,2,H)
   if(chosen)icon(chosen.u,chosen.v,6,'#ffdb80','#152937')
 }
 const bar=[1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(a=>a*s<92).at(-1)||1
 $('measure').innerHTML='<i style="width:'+bar*s+'px"></i>'+num(bar)+' m'
}
const labels=[]
function save(){
 if(!chosen)return
 const value=$('memo').value.trim()
 if(value)book[chosen.key]={stop:chosen.key,street:chosen.road,x:round(100*chosen.u)/100,z:round(100*chosen.v)/100,note:value}
 else delete book[chosen.key]
 try{localStorage.setItem(token,JSON.stringify(book));storage=true}catch{storage=false}
 $('status').textContent=(storage?'Saved in this browser. ':'Temporary until this session ends. ')+Object.keys(book).length+' notes.'
}
function link(label,url,cls=''){
 const el=document.createElement('a');el.textContent=label;el.href=url;el.className=cls;el.target='_blank';el.rel='noopener noreferrer';$('links').append(el)
}
function select(a,focus=true){
 if(chosen&&$('memo').value.trim()!==(book[chosen.key]?.note||''))save()
 chosen=a;position=list.indexOf(a)
 $('links').replaceChildren()
 $('roadInfo').textContent=''
 $('notes').hidden=!a
 $('previous').disabled=$('next').disabled=!list.length
 $('ids').textContent=a?(position+1)+' of '+num(list.length):''
 if(!a){
  $('title').textContent=list.length?'Choose a building':'No matching views'
  $('kind').textContent='Canton, Illinois';$('kind').style.color=colors[2];$('meta').textContent=''
  $('detail').textContent=list.length?'Select any colored footprint or search an address. Step along each street with Previous and Next.':'Clear your search or change the evidence filter.'
  refresh();return
 }
 const b=byRing.get(a.id)
 if(focus)goto((a.x+b.X)/2,(a.z+b.Z)/2,min(4,max(.45,min(W,H)/(60+2*b.half+hypot(a.u-a.x,a.v-a.z)))))
 $('kind').textContent=kinds[a.kind]+' · #'+a.key
 $('kind').style.color=colors[a.kind]
 $('title').textContent=a.ev?.label||a.road
 $('meta').textContent=(a.ev?a.road+' · ':'')+num(round(hypot(a.u,a.v)))+' m from Jones Park · '+(b.city?'Within city limits':'Surroundings')
 $('detail').textContent=(a.ev?.note||'No exterior image is on file. The front and wall finish are estimated.')+' '+(a.id>=7783?'Recovered outline. ':'')+'Roof evidence • '+a.roof+'. '+a.fit+'.'
 const road=net.snap([a.x,a.z]).edge
 const marks=[]
 if(laneStops[a.id])marks.push('View from a side lane, outside the driving network')
 else if(road.halfWidth)marks.push('Estimated pavement width '+Number((road.halfWidth*2).toFixed(1))+' m')
 if(!laneStops[a.id]&&road.walk?.some(n=>n>0))marks.push('Separate sidewalk inferred')
 if(rays[a.key]===null)marks.push('Another building crosses this sightline')
 else if(rays[a.key])marks.push('Two viewing angles')
 $('roadInfo').textContent=marks.join(' · ')
 link('Walk here','./#walk-'+a.key,'cta primary')
 if(rays[a.key])link('Other angle','./#angle-'+a.key,'cta')
 link('Fly over','./#building-'+a.key,'cta')
 link('Tour this road','./#circuit-'+round(route.nearest(a.x,a.z)),'cta')
 link('Street View ↗',streetLink(a.x,a.z,atan2(a.u-a.x,a.v-a.z)))
 const alt=rays[a.key]
 if(alt)link('Street View 2 ↗',streetLink(alt[0]*.01,alt[1]*.01,atan2(a.u-alt[0]*.01,a.v-alt[1]*.01)))
 if(a.ev?.source)link('Source ↗',a.ev.source)
 if(a.id>=7783)link('Laser review',(a.id>=7883?'reference/structures-2025.html#r':'reference/added-structures.html#r')+a.id)
 $('memo').value=book[a.key]?.note||''
 $('status').textContent=(storage?'Notes stay in this browser.':'Session storage only.')+' Export a copy to keep it.'
 refresh()
}
function filter(focus=false){
 const q=$('q').value.trim(),term=norm(q),t=$('filter').value
 const area=$('scope').value
 list=all.filter(a=>(!area||byRing.get(a.id).city===(area==='city'))&&(!t||t==='3'&&a.id>=7783||t==='5'&&rays[a.key]||t==='6'&&rays[a.key]===null||t==='4'&&book[a.key]||String(a.kind)===t)&&(!q||(q.startsWith('#')?a.key===q.slice(1):a.search.includes(term))))
 highlight=new Set(list.map(a=>a.id));filtering=!!q||!!t||!!area
 const nPhoto=list.filter(r=>r.kind===2).length
 $('stats').textContent=num(list.length)+(list.length===1?' stop · ':' stops · ')+num(nPhoto)+(nPhoto===1?' photo reference':' photo references')
 select((q||t)&&focus?list[0]:null,focus)
}
function pick(a,b){
 if(!list.length)return
 const [u,v]=world(a,b)
 if(!filtering&&s<.24){goto(u,v,min(1.1,s*3.8));return}
 let best=Infinity,stop
 for(const r of list){
   const g=byRing.get(r.id)
   if(Math.abs(u-g.X)>g.half+30/s||Math.abs(v-g.Z)>g.half+30/s)continue
   const d=hypot(r.u-u,r.v-v),inside=ctx.isPointInPath(g.path,...view(u,v).map(n=>n*scale))
   const score=inside?d*.0001:min(d,hypot(g.X-u,g.Z-v))+.1
   if(score<best){best=score;stop=r}
 }
 if(stop&&best*s<40)select(stop,s<.8)
}
$('save').onclick=()=>{save();if($('filter').value==='4'&&!book[chosen?.key])filter(true)}
$('memo').onchange=save
$('download').onclick=()=>{
 save()
 const blob=new Blob([JSON.stringify({title:'Matt Cook Land · Canton corrections',origin_lonlat:[-90.034846,40.556415],axes:['east m','north m'],notes:Object.values(book)},null,2)],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Canton-field-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('next').onclick=()=>list.length&&select(list[(position+1)%list.length])
$('previous').onclick=()=>list.length&&select(list[(position<0?list.length-1:position+list.length-1)%list.length])
$('find').onsubmit=e=>{e.preventDefault();filter(true)}
$('q').onsearch=()=>filter(true)
$('filter').onchange=()=>filter(true)
$('scope').onchange=()=>{filter(true);if(!chosen)$('town').click()}
$('plus').onclick=()=>zoom(1.7)
$('minus').onclick=()=>zoom(1/1.7)
function compare(on){
 comparing=on;$('alignment').hidden=!on
 $('compareFit').setAttribute('aria-pressed',String(on))
 $('compareFit').textContent=on?'Done':'Compare'
 $('air').setAttribute('aria-pressed',String(!on&&photos))
 if(on&&s<.45)goto(x,z,1.1)
 refresh()
}
$('split').oninput=refresh
$('compareFit').onclick=()=>compare(!comparing)
$('air').onclick=()=>{if(comparing){compare(false);photos=false}photos=!photos;$('air').setAttribute('aria-pressed',String(photos));refresh()}
$('park').onclick=()=>goto(0,0,min(W,H)/230)
$('mile').onclick=()=>goto(0,0,min(W,H)/3550)
$('town').onclick=()=>goto(575,675,min(W,H)/10500)
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-max(-320,min(320,e.deltaY))*.0022),e.offsetX,e.offsetY)}
canvas.onkeydown=e=>{
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
 if(d){e.preventDefault();goto(x+90*d[0]/s,z+90*d[1]/s,s)}
 if('+-='.includes(e.key))zoom(e.key==='-'?.7:1.4)
}
const relative=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
let drag=false
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,relative(e));drag=pointers.size>1
}
canvas.onpointermove=e=>{
 const last=pointers.get(e.pointerId);if(!last)return
 const [a,b]=relative(e),dx=a-last[0],dy=b-last[1]
 if(!drag&&hypot(dx,dy)<4)return
 drag=true
 if(pointers.size===2){
   const [u,v]=[...pointers.values()].find(p=>p!==last)
   const l=hypot(last[0]-u,last[1]-v)
   if(l>6)zoom(hypot(a-u,b-v)/l,u,v)
 }else goto(x-dx/s,z+dy/s,s)
 pointers.set(e.pointerId,[a,b])
}
canvas.onpointerup=e=>{pointers.delete(e.pointerId);if(!drag)pick(...relative(e))}
canvas.onpointercancel=e=>pointers.delete(e.pointerId)
new ResizeObserver(sync).observe(canvas);sync();$('town').click()
async function init(){
 const json=name=>fetch(name+'.json').then(r=>r.json())
 const [raw,stops,graph,patches]=await Promise.all([json('houses'),json('blocks'),json('street_graph'),fetch('roof-patches.bin').then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b))])
 net=roadNetwork(cityStreets(graph));route=streetCircuit(net)
 const {city}=await json('navdata')
 for(const ring of city.flat()){
   limits.moveTo(...ring[0]);for(const p of ring.slice(1))limits.lineTo(...p)
   limits.closePath()
 }
 rays=await json('sightlines').catch(()=>({}))
 for(const e of net.edges){
   const width=2*(e.halfWidth??(e.class==='secondary'?6.3:e.class==='local'?5.2:e.class==='ramp'?3.8:2))
   if(!widths.has(width))widths.set(width,new Path2D())
   const path=widths.get(width)
   path.moveTo(...e.xz[0]);for(const p of e.xz.slice(1))path.lineTo(...p)
   network.moveTo(...e.xz[0]);for(const p of e.xz.slice(1))network.lineTo(...p)
   if(e.name&&e.len>53){
    const k=floor((e.xz.length-2)/2),[u,v]=e.xz[k],[a,b]=e.xz[k+1]
    labels.push({x:(u+a)/2,z:(v+b)/2,n:e.name,len:e.len})
   }
 }
 for(const {w,p} of drives){
   if(!widths.has(w*2))widths.set(w*2,new Path2D())
   const path=widths.get(w*2);path.moveTo(...p[0]);for(const pt of p.slice(1))path.lineTo(...pt)
 }
 for(const [road,rows] of Object.entries(stops))for(const [id,x,z,u,v,key] of rows){
   const ev=evidence(id,key),kind=ev?.photo?2:ev?1:0
   let r=byRing.get(id)
   if(!r){
    const p=new Path2D(),f=raw[id],xs=[],zs=[]
    for(let i=2;i<f.length;i+=2){
     const a=f[i]/100,b=f[i+1]/100
     if(i===2)p.moveTo(a,b);else p.lineTo(a,b)
     xs.push(a);zs.push(b)
    }
    p.closePath();frame.addPath(p)
    r={id,path:p,kind,X:(min(...xs)+max(...xs))/2,Z:(min(...zs)+max(...zs))/2,half:max(max(...xs)-min(...xs),max(...zs)-min(...zs))/2}
    r.city=within(city,...center(f))
    byRing.set(id,r)
   }
   r.kind=max(r.kind,kind)
   const roof=['no patch','aerial image','partial aerial image','laser intensity'][patches[id*6+4]]
   const fit=[([1642,2201,4775].includes(id)?'Custom elevation':'No automatic height fit'),'Height envelope','Flat roof fit','Pitched roof fit','Hip roof fit'][planes.charCodeAt(id*5+3)]
   all.push({id,key:id+(key?'-'+key:''),ev,x:x*.01,z:z*.01,u:u*.01,v:v*.01,search:norm(road+' '+(ev?.label||'')),road,kind,roof,fit})
 }
 labels.sort((a,b)=>b.len-a.len)
 const q=new URLSearchParams(location.search)
 $('q').value=q.get('q')||''
 if(q.get('scope'))$('scope').value=q.get('scope')
 if(q.get('filter'))$('filter').value=q.get('filter')
 filter(true)
 if(q.get('compare')==='1')compare(true)
}
init().catch(()=>{$('stats').textContent='The map data could not load. Refresh to retry.'})
