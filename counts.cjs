// Run from a site checkout after node survey.mjs, or pass its root as the first arg.
// Node >=22.15. Read-only instrumentation exposes the game's private building index.
const {registerHooks}=require('node:module'),{readFileSync}=require('node:fs')
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const file=name=>resolve(process.argv[2]||'.','dist',name)
const load=name=>require(file(name))
const js=pathToFileURL(file('buildings.js')).href
global.BABYLON=load('babylon.js')
registerHooks({load(url,context,next){
 if(url!==js)return next(url,context)
 return {format:'module',shortCircuit:true,source:readFileSync(file('buildings.js'),'utf8')+'\nexport {index as collect,landmark as special};\n'}
}})
const {collect,special}=load('buildings.js'),{evidence,slots}=load('evidence.js')
const {districtHeights}=load('districts.js'),{removed}=load('reconcile.js')
const raw=load('houses.json'),blocks=load('blocks.json')
const data=readFileSync(file('roof-patches.bin'))
const {levels}=collect(raw,()=>0,readFileSync(file('roof-tones.bin')),new DataView(data.buffer,data.byteOffset,data.byteLength))
const buildings=new Map([...(levels[0].groups||levels[0]).values()].flatMap(cell=>cell.houses.map(h=>[h.id,h])))
const {inferExterior}=load('inferred.js');for(const h of buildings.values())if(h.guess===undefined)h.guess=inferExterior(h)
function blank(){return {total:0,documented:0,siteReferences:0,estimates:0,dedicated:0,noCoverage:0}}
const counts={oneMile:blank(),wholeMap:blank(),bothFrontAndRoadWithinMile:blank()}
const keys=new Set(),gaps=[],dedicatedIDs=[]
const miles=(x,z)=>Math.hypot(x,z)<=160934.4
function add(r,type){r.total++;r[type]++}
for(const [id,x,z,u,v,part=''] of Object.values(blocks).flat()){
 const key=id+':'+part
 assert(!keys.has(key),'duplicate stop '+key)
 keys.add(key)
 const ref=evidence(id,part),h=buildings.get(id)
 const type=ref?.photo?'documented':ref?'siteReferences':h?.guess?'estimates':
     id===860||id>=7783||special[id]||districtHeights[id]?'dedicated':'noCoverage'
 add(counts.wholeMap,type)
 if(miles(u,v)){
   add(counts.oneMile,type)
   if(miles(x,z))add(counts.bothFrontAndRoadWithinMile,type)
 }
 if(type==='noCoverage')gaps.push(key)
 if(type==='dedicated')dedicatedIDs.push(id)
}
let expected=0
for(let i=0;i<raw.length;i++)if(!removed.has(i)){
 for(const k of slots(i)){
   expected++
   assert(keys.has(i+':'+k),'missing '+i+':'+k+' from blocks.json. Rebuild with node survey.mjs')
 }
}
assert.equal(expected,keys.size,'obsolete stops. Rebuild with node survey.mjs')
console.log(JSON.stringify({...counts,dedicatedIDs,gaps},null,2))
