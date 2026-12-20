import {chestnutPlaces} from './landmark-pass.js'
import {studies} from './street-studies.js'
import {locustPlaces} from "./locust.js"
import {itinerary} from './myroute.js'
import {southPlaces} from "./south-corridor.js"
import {lakePlaces} from "./lakefront.js"
import {outlying} from './waypoints.js'
import {northPlaces} from './north-corridor.js'
// In-world challenges. Save only local game state. No location services.
import {evidence} from './evidence.js'
const {hypot,atan2,PI,min,max}=Math
const $=id=>document.getElementById(id)
const name='cook.land.mile.1'
function read(){try{return JSON.parse(localStorage.getItem(name))||{}}catch{return {}}}
const format=t=>Math.floor(t/60)+'m '+String(Math.floor(t%60)).padStart(2,'0')+'s'
const location=(name,x,z,angle=0,pitch=-.076)=>({name,x,z,angle,pitch,id:'site-'+name,exact:true})
const gaz=location('Gazebo steps',1.7,-2.53), ramp=location('North ramp',1.7,19.85,PI), stone=location('War memorial',1.35,-35.7,-.068,.053),sign=location('Jones Park sign',8.71,-41.68,-.177,.052),clock=location('Millennium clock',1.69,-24.74)
export const angles=[
 location('Gazebo',-1.89,-13.34,.174,-.123),clock,sign,stone,ramp,
 location('Majestic',-20.5,30.5,-1.571,-.12),location('City Hall',-20.1,-40.5,-1.876,-.125),
 location('Randolph Building',16.85,-48.56,1.816,-.219),
 location('East Elm',14.1,-58.3,PI,-.141),location('Harvester Inn',-54,204,PI,-.181),location('Fulton Square',.35,38,.013,-.05),
 location('North Main',-23.2,-22,.004,-.05),
 location('East Side shops',23.3,-22.8,PI/2,-.174),location('Opera House Plaza',19.7,10.3,PI/2,-.112),
 location('Fulton murals',58.25,62.64,.19,-.122),location('Cup of Canton',57.29,-63.34,PI-.13,-.168),
 location('Canton High School',-75,1381,1.44,-.095),location('Memorial Stadium',129,1258,1.59,-.045),
 location('Historic Depot',518,7,-1.57,-.108),location('Graham Hospital',-374,-332,-2.98,-.18),
 location('West Vine',-389.37,733.6,-.041,-.075),location('West Walnut',-519.3,-344.29,-.011,-.07),
 location('East Ash',258.82,468.48,.027,-.089),location('South Fourth',502.53,-682.15,1.559,-.075)]
angles.push(...outlying.map(q=>location(...q)),...northPlaces.filter(p=>p.name!=="Casey's").map(p=>location(p.name,p.x,p.z,p.angle,-.073)))
angles.push(...[...lakePlaces,...southPlaces].map(p=>location(p.name,p.x,p.z,p.angle,p.pitch??-.09)),location("Cook Medical",456,-79,Math.PI,-.08),location("Whitcomb switcher",500.9,53.8,-2.31,-.062))
angles.push(...locustPlaces.map(p=>location(p.name,p.x,p.z,p.angle,p.name.startsWith("St Mary")?-.3:-.09)))
const detailViews=[["Clock scrollwork",-.60,-20.70,.755,-.474],["Coppini relief",.48,-27.69,2.73,-.081],["Gazebo gallery",.15,1.41,.555,-.501],["Whitcomb siding",488.65,55.76,2.61,-.049],["Depot entry lamps",481.24,4.6,1.263,-.204],["Brick drive to Cook",478.62,21.2,2.929,-.045],["Cook monument",450.26,-101.85,2.71,-.139],["Depot ticket bay",506.12,.77,-.743,-.149]]
angles.push(...detailViews.map(q=>location(...q)))
angles.push(...studies.map(([name,x,z,heading])=>({...location(name,x,z,heading*PI/180,0),comparison:true})))
angles.push(...chestnutPlaces.map(p=>location(p.name,p.x,p.z,p.angle,p.pitch)))
export function journal({places,note,clear,go,aim,readState,look,ring,travel,driveTo,roofs}){
 const p=read(),visited=new Set(p.visited),cards=new Set(p.cards),streets=new Set(p.streets)
 const best=p.best||{},placesByID=Object.fromEntries(places.map(a=>[a.id,a]))
 let active=null,roads=[],count=0,records=[],saved=true,random=[]
 const save=()=>{try{localStorage.setItem(name,JSON.stringify({visited:[...visited],cards:[...cards],streets:[...streets],best,active:active&&{id:active.id,index:active.index,time:active.time,keys:active.keys}}))}catch{saved=false}}
 const byRoad=new Map(),nearby=new Map()
 const cell=(x,z)=>Math.floor(x/64)+256*Math.floor(z/64)
 const pins=q=>q.map(i=>angles[i])
 let tab='Views'
 const missions=[
 ['The morning walk','Visit the sign, memorial, clock, gazebo steps and ramp. Walk or run between them.',[sign,stone,clock,gaz,ramp],'walk'],
 ['Around the square','Reach City Hall, the Majestic, Fulton Square and Opera House Plaza.',['P03','P02',angles[10],'P20'],'any'],
 ['Friday night lights','Start at the gym and head north to the high school and Memorial Stadium.',['D12','D09','D01','D02'],'any'],
 ['Main Street run','Drive the northbound checkpoints. Beat your time and finish at the school.',['P02','P04','NM1','NM7','NM14','D01'],'car'],
 ['The depot loop','Visit the depot, Cook Medical, the water tower and return to the park.',['P05','D04','D18','P01'],'any'],
 ['Across Canton','Find the library, hospital, Wallace Park and South Park.',['D13','D03','P08','D17'],'any'],
 ['Seven stops','Take a different trip each time. Seven photographed buildings within a mile of the park.',[],'mix'],
 ['The storefronts','Walk from East Elm to the Randolph, then past the shops to the plaza. Finish at the Fulton murals.',[8,7,12,13,14].map(i=>angles[i]),'walk'],
 ['Vine to Walnut','Follow the west side through Vine, the library, Walnut, the hospital and City Hall.',[angles[20],'D13',angles[21],'D03','P03'],'any'],
 ['East side circuit','Take a car to East Ash, the old depot, South Fourth and back to East Elm.',[angles[22],'P05',angles[23],angles[15]],'car']
 ,['North to the car lots','Take Main past the high school and Lincoln, then continue north to the showrooms.',pins([11,16,37,48,50,55]),'any'],
 ['The varsity circuit','Find the gym, Athletic Park, home stands, stadium and high school.',pins([42,32,33,17,16]),'any'],
 ['Cross town','Follow West Locust into Canton. Visit the square, the depot and East Myrtle before the lake.',pins([45,6,0,43,46,26]),'any'],
 ['Park collector','Find the distinctive signs and ballfields from South Park to Lakeland.',pins([31,30,0,32,28,29,27]),'any'],
 ['From the apron','Walk from the planes at Ingersoll to the end of Runway 36.',pins([24,25]),'walk'],
 ['District 66','Visit the three elementary schools, Ingersoll Middle School and Canton High.',pins([35,37,34,36,16]),'any'],
 ['The south grid','Look for the shift from town streets to the long drives of Hickory Road.',pins([19,21,44,47,31,23]),'any'],
 ['Showroom row','Find the dealerships, canopy, church entrance and Farm King sign.',pins([48,50,39,51,52,53,54,55]),'any'],
 ['East to west','Head from the east schools to the tracks, the library and Westview.',pins([34,36,18,41,35]),'any'],
 ['The long way home','Start by Canton Lake. Cross the whole city and return to Jones Park.',pins([26,46,22,28,45,24,30,47,40,0]),'any']
 ,["The two landings","Start at the trailhead and reach both launches. Head to the campground, pavilion and slips.",pins([56,57,58,59,60,61]),"any"],
 ["South Fifth","Pass the tire shop, auto works, sawmill, grill and car wash on the way to Linn.",pins([65,66,67,68,69,70,71,73,72]),"any"],
 ["Industry and rail","Meet the Whitcomb at the depot, then continue to Cook Medical and Cook Polymer.",pins([43,75,74,64]),"any"]
 ,["West to east on Locust","From the west end of the corridor, find both church towers by way of the shops.",pins([76,77,78,79,80,81,83,82]),"any"]
 ,["Bronze and brass","Look up at the clock face, find the north relief and step inside the gazebo.",pins([84,85,86]),"walk"],
 ["Depot details","Find the locomotive, ticket bay, entry lamps and brick drive. Walk on to the Cook monument.",pins([87,91,88,89,90]),"walk"]
 ,['Chestnut landmarks','Follow Chestnut past Wesley, the historic Parlin Library and Trinity Lutheran.',chestnutPlaces.map(p=>p.id),'any']
 ].map(([title,desc,stops,type],id)=>({title,desc,stops:stops.map(s=>typeof s==='string'?placesByID[s]:s),type,id}))
 function resume(id,index=0,time=0,keys){
   let m=missions[id]
   if(typeof id==='string'&&id.startsWith('street/')){
     const road=id.slice(7),q=byRoad.get(road)
     if(!q?.tour.length)return
     m={title:road,id,stops:q.tour,type:'street'}
   }
   if(typeof id==='string'&&id.startsWith('custom/'))m=personal.mission(id)
   if(!m)return
   if(m.type==='mix'){
     const mile=records.filter(r=>hypot(r.x,r.z)<=1609.344&&r.inner)
     if(mile.length<7){note('Building the stop list…');return}
     random=keys?keys.map(k=>records.find(r=>r.id===k)).filter(Boolean):[]
     const used=new Set(random.map(r=>r.id))
     while(random.length<7){
       const r=mile[Math.floor(Math.random()*mile.length)]
       if(!used.has(r.id)){used.add(r.id);random.push(r)}
     }
     m={...m,stops:random}
   }
   if(!m.stops[index])return
   active={...m,index,time,keys:m.type==='mix'?m.stops.map(r=>r.id):undefined}
   save()
   target()
 }
 function target(){
   const q=active.stops[active.index]
   go({...q,name:(active.index+1)+'/'+active.stops.length+' · '+q.name,mission:true})
 }
 function cancel(){if(aim()?.mission)go(null);active=null;save();$('discover').textContent='Explore'}
 function scan(x,z,dt,drive,road){
  {
    let changed=false
    for(const point of places)if(!visited.has(point.id)&&hypot(point.x-x,point.z-z)<24){visited.add(point.id);changed=true}
    if(road&&!streets.has(road)&&roads.includes(road)){streets.add(road);changed=true}
    const k=cell(x,z)
    for(const ix of [-1,0,1])for(const iz of [-256,0,256])for(const q of nearby.get(k+ix+iz)||[]){
      if(Math.abs(q.x-x)<11&&Math.abs(q.z-z)<11&&hypot(q.x-x,q.z-z)<11&&!cards.has(q.id)){cards.add(q.id);changed=true}
    }
    if(changed)save()
  }
  if(!active||!aim()?.mission){if($('discover').textContent!=='Explore')$('discover').textContent='Explore';return}
  active.time+=dt
  const {stops,index,type}=active,q=stops[index]
  $('discover').textContent=(index+1)+' / '+stops.length
  if(type==='walk'&&drive||type==='car'&&!drive)return
  if(hypot(q.x-x,q.z-z)>(type==='car'?34:type==='walk'?2.72:type==='mix'||type==='street'||type==='custom'?13:21))return
  ring();active.index++
  if(active.index>=stops.length){
   const record=best[active.id]==null||best[active.id]>active.time
   if(record)best[active.id]=active.time
   const message=active.title+' · '+format(active.time)+(record?' · Personal best':' · Complete')
   cancel();note(message)
  }else{save();target()}
 }
 const put=(e,tag,text,cls)=>{const t=document.createElement(tag);t.textContent=text;if(cls)t.className=cls;e.append(t);return t}
 const dialog=$('trips')
 const personal=itinerary({put,show:()=>{tab='My route';sheet()},dialog,readState,resume,travel,driveTo,go,aim,cancel,active:()=>active})
 function sheet(){
   clear()
   const ui=$('chapters');ui.replaceChildren()
   const tally=places.length
   const done=(items,pred)=>items.filter(pred).length
   const stats=put(ui,'div','','totals')
   for(const [val,title] of [[done(places,v=>visited.has(v.id))+'/'+tally,'Landmarks'],[done(records,v=>cards.has(v.id))+'/'+count,'Photo stops'],[done(roads,v=>streets.has(v))+'/'+roads.length,'Streets']]){
    const n=put(stats,'div','');put(n,'b',val);put(n,'small',title)
   }
   const tabs=$('journeyTabs')
   tabs.replaceChildren()
   for(const t of ['Views','Trips','Streets','Nearby','My route']){
    const btn=put(tabs,'button',t)
    btn.setAttribute('aria-pressed',String(tab===t))
    btn.onclick=()=>{tab=t;sheet();tabs.children[['Views','Trips','Streets','Nearby','My route'].indexOf(t)].focus()}
   }
   if(!saved)put(ui,'p','Browser storage unavailable. Progress is temporary.')
   if(active){
     const current=put(ui,'section','','current')
     put(current,'strong',active.title+' · '+format(active.time))
     put(current,'p','Next · '+active.stops[active.index].name)
     const buttons=put(current,'div','','row')
     put(buttons,'button','Resume','primary').onclick=()=>{dialog.close();target()}
     put(buttons,'button','End trip').onclick=()=>{cancel();sheet()}
   }
   if(tab==='My route'){personal.build(ui)}else if(tab==='Trips'){
   put(ui,'p','Follow the gold route to each checkpoint. Times and completed trips save on this device.')
   for(const m of missions){
     const el=put(ui,'button','','routeChoice')
     put(el,'strong',m.title);put(el,'em',best[m.id]==null?m.type==='mix'?'7 stops':m.stops.length+' stops':'Best '+format(best[m.id]))
     put(el,'small',m.desc)
     el.onclick=()=>{dialog.close();resume(m.id)}
   }
   }else if(tab==='Views'){
   put(ui,'p','Choose a view to travel there. Your address bar updates with a link to that camera.')
   const groups=[
    ['Jones Park', [0,1,2,3,4,84,85,86]],
    ['Street View comparisons',[92,93,94,95,96]],
    ['Across Canton',[43,24,26,27,30,32,35,39,45,46,47,44]],
    ['Around the square',[5,6,7,8,9,10,11,12,13,14,15,40,41]],
    ['Parks & schools',[16,17,28,29,31,33,34,36,37,42]],
    ['North Main',[38,48,49,50,51,52,53,54,55]],
    ['Lake Canton',[56,57,58,59,60,61]],
    ['South Main and Fifth Avenue',[62,63,64,65,66,67,68,69,70,71,72,73]],
    ["Chestnut landmarks",[97,98,99]],
    ["Locust and Chestnut",[76,77,78,79,80,81,82,83]],
    ['East Elm industry and rail',[74,75,87,88,89,90,91]],
    ['Neighborhoods & landmarks',[18,19,20,21,22,23,25]]
   ]
   for(const [title,ids] of groups){
     if(title==='Street View comparisons'){
       const more=put(ui,'a','Open the paired street views','compareLink')
       more.href='compare.html';more.target='_blank';more.rel='noopener'
     }
     put(ui,'h2',title)
     const choices=put(ui,'div','','presets')
     for(const i of ids){
       const a=angles[i],el=put(choices,'button',a.name)
       el.onclick=()=>{dialog.close();look(a,i)}
     }
   }
   }else if(tab==='Streets'){
    const query=put(ui,'input','')
    query.placeholder='Find a street or address';query.type='search';query.setAttribute('aria-label','Find a street or address')
    const unvisited=put(ui,'button','Unvisited streets','unseen')
    unvisited.setAttribute('aria-pressed','false')
    const result=put(ui,'p','')
    const list=put(ui,'div','')
    let unseen=false
    function redraw(){
     const s=query.value.trim().toLowerCase().replace(/[^a-z0-9]/g,'')
     let n=0
     list.replaceChildren()
     for(const [name,r] of byRoad){
       if(unseen&&streets.has(name))continue
       const street=name.toLowerCase().replace(/[^a-z0-9]/g,'').includes(s)
       const match=!street&&r.items.find(q=>q.k.includes(s))
       if(!street&&!match)continue
       n++
       const a=put(list,'details','','streetTrip')
       const title=put(a,'summary',(streets.has(name)?'✓ ':'')+(match?match.name:name))
       put(title,'small',r.items.length+' views · '+r.photos+' photo')
       a.ontoggle=()=>{
         if(!a.open||a.childElementCount>1)return
         const u=match||r.tour[0]||r.origin
         const rec=best['street/'+name]
         put(a,'p',name+' · '+(r.tour.length?r.tour.length+' checkpoints':'Road access')+(rec!=null?' · Best '+format(rec):''))
         const tools=put(a,'div','','presets')
         const click=(title,fn)=>put(tools,'button',title).onclick=()=>{dialog.close();fn()}
         click('Go there',()=>travel(u));click('Directions',()=>go(u));click('Drive there',()=>driveTo(u))
         if(r.tour.length)click('Start street tour',()=>resume('street/'+name))
         personal.offer(tools,u)
         if(u.ring!=null)click('Fly over',()=>roofs('ring-'+u.ring+(u.key||'')))
       }
     }
     result.textContent=n+(n===1?' street':' streets')+' · Select a row to travel, drive or start a tour.'
    }
    query.oninput=redraw
    unvisited.onclick=()=>{unseen=!unseen;unvisited.setAttribute('aria-pressed',String(unseen));redraw()}
    redraw()
   }else{
   put(ui,'p','Approach within 24 m of a landmark or 11 m of a photo stop to record your visit. Progress saves on this device.')
   put(ui,'h2','Nearby photo stops')
   const {x,z}=readState()
   for(const q of [...records].sort((a,b)=>hypot(x-a.x,z-a.z)-hypot(x-b.x,z-b.z)).slice(0,8)){
    const item=put(ui,'button','','routeChoice')
    put(item,'strong',(cards.has(q.id)?'✓ ':'')+q.name);put(item,'em',Math.round(hypot(q.x-x,q.z-z))+' m')
    put(item,'small',q.road+' · Set route');item.onclick=()=>{dialog.close();go(q)}
   }
   }
   if(!dialog.open)dialog.showModal()
   $('chapters').scrollTop=0
 }
 $('discover').onclick=sheet
 $('accessTrips').onclick=()=>{$('prefs').close();sheet()}
 let frontIndex=new Map()
 const load=async()=>{
   const blocks=await (await fetch('blocks.json')).json()
   for(const [road,rows] of Object.entries(blocks).sort(([a],[b])=>a.localeCompare(b))){
     const r={items:[],tour:[],photos:0,origin:travel(null,road)}
     if(!r.origin&&!rows.length)continue
     byRoad.set(road,r)
     roads.push(road)
     for(const [id,x,z,u,v,key] of rows){
       const a=evidence(id,key),label=a?.label||road+' · '+id
       const q={id:'front-'+id+(key||''),kind:'Building',name:label,k:label.toLowerCase().replace(/[^a-z0-9]/g,''),ring:id,key,x:x/100,z:z/100,angle:atan2(u-x,v-z),road,look:[u*.01,v*.01,id],inner:hypot(u,v)<=160934.4}
       r.items.push(q);frontIndex.set(id+(key?"-"+key:""),q)
       const prev=r.tour.at(-1)
       if(!prev||hypot(prev.x-q.x,prev.z-q.z)>33)r.tour.push(q)
       if(!a?.photo)continue
       r.photos++;records.push(q)
       const n=cell(q.x,q.z)
       if(!nearby.has(n))nearby.set(n,[])
       nearby.get(n).push(q)
     }
     if(r.tour.length>12){
       const seq=r.tour
       r.tour=Array.from({length:12},(_,i)=>seq[Math.round((seq.length-1)*i/11)])
     }

   }
   count=records.length
   if(p.active&&!active&&!locationHash())resume(p.active.id,p.active.index,p.active.time,p.active.keys)
   if(dialog.open)sheet()
 }
 const locationHash=()=>window.location.hash
 const ready=load().catch(()=>note('Nearby stop list unavailable'))
 async function walk(key){
  await ready
  const p=frontIndex.get(key)
  if(!p){note('This frontage is no longer indexed. Open Streets to find a nearby view.');return}
  travel(p)
 }
 return {scan,sheet,save,angles,walk}
}
