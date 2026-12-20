// Optional source migration. The application and Blender build read committed
// buildings.json directly. Re-import into a staging directory to preserve edits.
// Run only against the trusted v16 source revision documented in buildings.md.
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const [baseline, design, output] = process.argv.slice(2)
if (!output) throw Error('Usage: node author/buildings_import.mjs <v16 root> <design root> <output file>')
const dist = resolve(baseline,'dist')
const data = f => JSON.parse(read(resolve(dist,f),'utf8'))
const load = name => import(pathToFileURL(resolve(dist,name+'.js')).href)
const {exteriors} = await load('exteriors')
const {removed} = await load('reconcile')
const {planes} = await load('roof-planes')
const {roofProfiles} = await load('roof-profiles')
const {deckFeatures} = await load('roof-units')
// Some v16 modules bind this global on import. No legacy geometry is invoked.
globalThis.BABYLON = {}
const {districtHeights} = await load('districts')
const tones = read(resolve(dist,'roof-tones.bin'))
const input = data('houses.json')
const mass = JSON.parse(read(resolve(design,'build/massing.json'),'utf8')).features
if (mass.length!==7783 || input.length!==8005 || planes.length!==40025) {
  throw Error('Unexpected source inventory')
}
const rows=[]
const retired=new Map(JSON.parse(read(new URL('../cities/canton/buildings-retired.json',import.meta.url))).map(b=>[b.id,b]))
const square={2678:10.62,3537:11.7,1613:11.6,3179:11.5,6557:8.5,1843:10.5,1979:11.5,4032:6.1,5413:6.1,4109:14.92}

const extras=data('reference/locust-new.json')
const round=x=>Math.round(x*1000)/1000
const rect=(x,y,X,Y)=>[[x,y],[X,y],[X,Y],[x,Y]]
const post=(x,y,w,d=w)=>rect(x-w/2,y-d/2,x+w/2,y+d/2).map(v=>v.map(round))
const shape=(x,y,u,v,a,w,d)=>post(u,v,w,d).map(([s,t])=>[round(x+s*Math.cos(a)-t*Math.sin(a)),round(y+s*Math.sin(a)+t*Math.cos(a))])
for(const e of extras) {
  const id=input.length
  districtHeights[id]=e.heightMetres
  exteriors[id]=e
  input.push([100*e.heightMetres,e.edge,...rect(...e.boundsMetres).flat().map(n=>n*100)])
}
const extra={
  791:['Memorial Stadium · stands',1,'https://schools.dev.snap.app/canton/facilities'],
  7759:['Canton Lake · bathhouse',2,'https://www.cantonillinois.org/city-of-canton/lake-canton/'],
  860:['Cook Polymer · West hall',0,'https://www.cantonillinois.org/city-of-canton/canton-history/'],
  1002:['Historic Depot',2,'https://www.cantonillinois.org/city-of-canton/canton-historic-depot/',true],
  3227:['Parlin-Ingersoll Library',8,'https://www.parliningersoll.org/hours-location/'],
  2948:['Graham Hospital',24,'https://pjhoerr.com/projects/all-projects/profile/graham-hospital-surgery-renovation-and-addition',true],
  4483:['Alice Ingersoll Gymnasium',12,'https://schools.dev.snap.app/canton/facilities'],
  1614:['Canton High School',9,'https://www.cantonusd.org/contact-information.html'],
  1478:['Ingersoll Middle School',4,'https://www.cantonusd.org/contact-information.html'],
  1266:['Eastview Elementary',5,'https://www.cantonusd.org/contact-information.html'],
  706:['Westview Elementary',7,'https://www.cantonusd.org/contact-information.html'],
  3603:['Lincoln Elementary',0,'https://www.cantonusd.org/contact-information.html'],
  5670:['Hy-Vee',11,'https://www.hy-vee.com/stores/1047'],
  5157:['McDonald’s',2,'https://www.mcdonalds.com/us/en-us/location/il/canton/10-e-sycamore/4791.html'],
  2307:['Walmart',0,'https://www.walmart.com/store-directory/il/canton'],
  2565:['Donaldson Community Center',2,'https://cantonpark.org/park-facilities/'],
  2946:['Big Creek Park',15,'https://cantonpark.org/park-facilities/'],
  3469:['Cook Medical',7,'https://www.cantonillinois.org/city-of-canton/canton-history/',true],
  3782:['Casey’s · pump canopy',1,'https://www.caseys.com/'],
  1843:['City Hall',0,'https://www.cantonillinois.org/city-of-canton/']
}
// Local offsets in metres, constrained by legacy street clearance tests.
const roadCuts={
  1420:[618.922,501.951,618.077,473.190,5.4],
  1979:[-96.65,0,-96.65,1,6.35],
  6888:[620.657,-1013.706,558.567,-1026.926,5.4],
  115:[1149.309,-384.128,1167.435,-383.792],
  2355:[-1455.375,271.204,-1439.947,346.823],
  2680:[32.444,-1181.632,32.698,-1205.396],
  2778:[562.194,-823.491,561.769,-807.389],
  2966:[563.375,-759.195,563.373,-726.992],
  3066:[816.337,1277.956,815.239,1245.752],
  3815:[32.953,-1258.809,31.343,-1317.552],
  4048:[-2568.717,145.578,-2557.537,144.353],
  4900:[504.491,-559.096,626.209,-548.093],
  5445:[668.972,-1360.829,669.052,-1312.858],
  5815:[434.033,653.737,409.473,653.736],
  5845:[41.334,-340.354,39.217,-468.722],
  5900:[812.644,971.581,812.563,936.934],
  7125:[813.976,1180.902,813.811,1141.369],
  7695:[5407.659,1247.889,5420.298,1219.582]
}
function cut(r,[x,y,u,v,width=3.6]){
 const a=(v-y)/Math.hypot(u-x,v-y),b=(x-u)/Math.hypot(u-x,v-y)
 return [-1,1].map(s=>{
   const poly=[]
   let P=r.at(-1)
   const signed=p=>s*((p[0]-x)*a+(p[1]-y)*b)-width
   for(const Q of r) {
     const d=signed(P),e=signed(Q)
     if((d<0)!=(e<0))poly.push(P.map((t,i)=>round(t+(Q[i]-t)*d/(d-e))))
     if(e>=0)poly.push(Q)
     P=Q
   }
   return poly
 }).filter(p=>p.length>=3)
}
for(let id=0;id<input.length;id++){
 if(removed.has(id))continue
 const [height,front,...pts]=input[id]
 const p=Array.from({length:pts.length/2},(_,i)=>[round(pts[i*2]/100),round(pts[i*2+1]/100)])
 const evidence=exteriors[id]
 const r=extra[id]
 const roof=Array.from(planes.slice(id*5,id*5+5),q=>q.charCodeAt(0))
 const color=Array.from(tones.slice(id*4,id*4+3))
 const h=districtHeights[id]??(id===860?8.15:evidence?.eaves??(evidence?.levels?round((evidence.floor??.41)+({1:2.94,1.5:3.77,2:5.75})[evidence.levels]):roof[3]?round(Math.max(2.48,roof[0]*.05)):height/100))
 const row={id,p,h,status:(evidence?.photo||r?.[3]?'photo':evidence||r?'location':'inferred'),name:evidence?.label??r?.[0],front:evidence?.edge??r?.[1]??front}
 if(id===860 || id===3252)row.parts=[rect(id===860?409.71:441.3,-409.35,id===860?441.3:472.82,-367.79)]
 if(roadCuts[id]){row.parts=cut(p,roadCuts[id]); row.clearance=4.55; row.h=Math.max(h,5.83)}
 if(id===29)row.parts=[-8,0,8].map(x=>post(-565.63+x,190.57,1.38,5.8))
 if(id===3782)row.parts=[-3.32,3.32].map(x=>shape(-115.555,3805.9275,x,0,-.1223,1.44,9.36))
 if(id===4109)row.parts=[[[-71.96,139.31],[-40.56,139.31],[-40.56,162.24],[-50.3,162.24],[-50.3,169],[-65,169],[-65,162.24],[-73.46,162.24],[-73.46,148.7],[-71.96,148.7]], ...[-59.53,-50.91].flatMap(x=>[170.29,179.36].map(y=>post(x,y,.94)))]
 if(id===2201)row.parts=[p,post(-176.59,97.99,6.83),rect(-178.1,91.1,-175.08,94.58),rect(-173.18,96.46,-169.69,99.52)]
 if(id===1642)row.parts=[p,rect(268.83,51.68,274.13,56.35),rect(269.46,56.35,273.5,58.7)]
 if(id===1002)row.parts=[rect(489.4,-13.55,499.4,22.8),rect(487.95,3.9,489.4,9.55),rect(499.4,3.9,500.85,9.55),post(494.18,47.65,2.46,6.94)]
 if(id===3469)row.parts=[rect(425,-196.86,487,-134.97),rect(439.11,-134.97,471.4,-119.48),...[-7.98,-2.66,2.66,7.98].map(dx=>post(455.25+dx,-115.8,1.26)),post(455.68,-109.48,5.44,.66)]
 if(id===4616)row.parts=Array.from({length:9},(_,i)=>post(574.57,-938.52+i*4.214,8.84,.21)).concat([post(574.57,-923.77,8.84,4.24)])
 if(id===3540)row.parts=[rect(-117.4,-316.55,-75.9,-270.2),rect(-75.9,-286.39,-69.7,-273.4),...[-285.68,-280,-274.1].map(y=>post(-62.1,y,.66))]
 if(id===7894) {
   // Keep the old survey rectangle and fit. The Blender mesh and collision
   // also include the projection documented in cities/canton/spot-checks.md.
   row.parts=[p,rect(-338.5,-563.6,-328.8,-554.5)]
   row.roofStudy={eaves:4.65,ridge:6.2,rim:6.65,well:[-333.3,-578.7,-318.5,-571.4]}
   row.note='North wing, tiles 88–89. The 2025 NAIP roof and processed 2022 3DEP heights support a projection. Its extent, enclosure, roof transitions, vents and facade are estimates. See spot-checks.md.'
 }
 if(square[id]) row.h=square[id]
 if(mass[id]) {
   const {id:sourceId,district,tile,basis,height}=mass[id]
   row.origin=[sourceId,district,tile,basis,height]
 }
 if(row.front>=p.length)throw new Error(id+' edge')
 if(roof[3]) row.fit=roof
 if(color.some(Number))row.tone=color
 if(roofProfiles[id])row.profile=roofProfiles[id]
 if(deckFeatures[id])row.deck=deckFeatures[id]
 if(evidence||r)row.source=evidence?.source??r[2]
 if(evidence){
  const {label,source,street,match,edgeLengthM,footprintM2,edge,photo,note,boundsMetres,heightMetres,target,id:alias,plants,...spec}=evidence
  if(Object.keys(spec).length)row.facade=spec
  if(note)row.note=note
  if(alias)row.alias=alias
 }
 if(id===1614) {
   // Keep the 31-vertex Microsoft outline intact. The extra 2025 roof meets
   // the east edge of the north wing and rejoins the ring on edge 27.
   const infill=[...p.slice(23,28).reverse(),[96.4,1404.8],[76.9,1412.5],[72.9,1404.1],[67.31709484,1404.1]]
   row.parts=[p,infill]
   row.h=7.4
   row.roofStudy={
     tile:65,gridYear:2022,aerialYear:2025,buildingNodes:4553,interiorNodes:4798,
     medianM:7.4,maximumM:12.2,
     zoneMediansM:{northwest:7.4,southwest:11,southLink:7.8,north:3.8,central:9.4,
       east:4.4,eastExtension:5.2,southeastSouthToNorth:[9.6,8.4,7.4],eastStrip:4.2},
     infill:{areaM2:909.42,buildingNodes:46,interiorNodes:405,coreBuildingNodes:0,coreNodes:160,inferredHeightM:4.4}
   }
   row.note='Canton High School. The 2022 USGS 3DEP grid supports several roof heights. The added northeast area follows 2025 USDA NAIP imagery. Its perimeter, height and enclosure are inferred. Street elevations, materials and entrance placement remain estimates. See school.md.'
 }
 if(id===1946) Object.assign(row,{
   h:13.08,status:'drawing',name:'Redcrest · 345 W Elm St',front:9,
   source:'https://www.loc.gov/pictures/item/il0896/',
   note:'HABS IL-1209, item il0896 measured drawings (2000). The south elevation has orthographic evidence. Height, site alignment, exterior finishes and present condition remain interpretive. Original footprint retained for collision. See redcrest.md.'
 })
 const prior=retired.get(id)
 if(prior) {
   if(JSON.stringify(row)!==JSON.stringify(prior)) throw Error('Retired source record changed '+id)
 } else rows.push(row)
}
console.log(rows.length,rows.filter(r=>r.parts?.length===0),Object.fromEntries(Object.entries(Object.groupBy(rows,b=>b.status)).map(([k,a])=>[k,a.length])))
write(output,'[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n')
