// Locally saved itinerary. Stored coordinates are game positions only.
const allowed=p=>p&&typeof p.name==='string'&&Number.isFinite(p.x+p.z+p.angle)&&Math.hypot(p.x-575,p.z-675)<5246
const clean=q=>({id:String(q.id),name:q.name.slice(0,80),x:q.x,z:q.z,angle:q.angle,exact:true,pitch:Number.isFinite(q.pitch)?q.pitch:-.076})
export function itinerary({put,show,dialog,readState,resume,travel,driveTo,go,aim,cancel,active}){
 const key='canton.myroute.1'
 let data={title:'My Canton',points:[]},temporary=false
 try{
  const a=JSON.parse(localStorage.getItem(key))
  if(a&&Array.isArray(a.points))data={title:String(a.title||'My Canton').slice(0,52),points:a.points.filter(allowed).map(clean)}
 }catch{temporary=true}
 const {points}=data
 const id=()=> 'custom/'+points.map(p=>Math.round(p.x*10)+'_'+Math.round(p.z*10)).join('.')
 function store(modified=true){
  if(modified&&active()?.type==='custom')cancel()
  try{localStorage.setItem(key,JSON.stringify(data))}catch{temporary=true}
 }
 function add(q){
  if(!allowed(q)||points.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<1.1))return false
  points.push(clean(q));store();return true
 }
 function offer(parent,q){
  const b=put(parent,'button','Add to my route')
  if(points.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<1.1))b.textContent='View my route'
  b.onclick=()=>{add(q);show()}
 }
 function mission(request){
   if(!points.length||request!==id())return
   return {id:id(),title:data.title,stops:[...points],type:'custom'}
 }
 function build(ui){
   const heading=put(ui,'h2','My route · '+points.length+(points.length===1?' stop':' stops'))
   const input=put(ui,'input','');input.setAttribute('aria-label','Route name');input.placeholder='Route name';input.value=data.title;input.maxLength=52
   input.oninput=()=>{data.title=input.value.trim()||'My Canton';store(false)}
   const s=readState(),q={name:s.road||'Canton',id:'spot-'+Date.now(),x:s.x,z:s.z,angle:s.yaw,pitch:s.pitch}
   put(ui,'p','Add your current spot, saved map pins or a result in Streets. Visits count within 13 m. Editing the stop list ends an active personal trip.')
   const row=put(ui,'div','','presets')
   offer(row,q);row.lastChild.textContent='Add current spot'
   if(points.some(a=>Math.hypot(a.x-q.x,a.z-q.z)<1.1)){row.lastChild.disabled=true;row.lastChild.textContent='Current spot added'}
   if(points.length){
    const start=put(row,'button','Start my route','primary')
    start.onclick=()=>{dialog.close();resume(id())}
    if(points.length>1)put(row,'button','Reverse').onclick=()=>{points.reverse();store();show()}
   }
   for(const [i,p] of points.entries()){
    const el=put(ui,'section','','routeStop')
    const title=put(el,'input','')
    title.setAttribute('aria-label','Stop '+(i+1)+' name');title.maxLength=80;title.value=p.name
    title.oninput=()=>{p.name=title.value.trim()||'Stop '+(i+1);store(false)}
    const bar=put(el,'div','','presets')
    const click=(label,fn)=>{put(bar,'button',label).onclick=()=>{dialog.close();fn(p)}}
    click('Visit',travel);click('Drive',driveTo)
    if(i>0)put(bar,'button','Move up').onclick=()=>{[points[i-1],points[i]]=[points[i],points[i-1]];store();show()}
    put(bar,'button','Remove').onclick=()=>{points.splice(i,1);store();show()}
   }
   try{
    const pins=JSON.parse(localStorage.getItem('canton.sights.1')||'[]').filter(allowed)
    if(pins.length)put(ui,'h2','Saved on the map')
    for(const p of pins){
     const bar=put(ui,'div','','presets')
     put(bar,'p',p.name);offer(bar,p)
    }
   }catch{}
   put(ui,'p',temporary?'Only available until this session ends.':'Saved on this browser. Your route stays on your device.')
 }
 return {build,offer,mission,add}
}
