// List relevant street roof surfaces from the actual loaded building index.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
globalThis.BABYLON=createRequire(import.meta.url)(resolve('dist/babylon.js'))
const url=pathToFileURL(resolve('dist/buildings.js'))
const script=fs.readFileSync(url,'utf8').replace(/from (['"])(\.\/.+?)\1/g,(_,q,path)=>'from '+q+new URL(path,url).href+q)
const inspect=script+'\nexport {index,surveyed,districtHeights,portal,setback,addedRoof};\n'
const {index,surveyed,districtHeights,portal,setback,addedRoof}=await import('data:text/javascript;base64,'+Buffer.from(inspect).toString('base64'))
const raw=JSON.parse(fs.readFileSync('dist/houses.json'))
const {levels}=index(raw,()=>0)
const out=[]
for(const group of levels[0].groups.values())for(const house of group.houses){
  const {id,p,area,top,fit,gabled,access,commercial}=house
  if(access||!commercial||area<225||addedRoof(id)||surveyed(id)||fit>=3||gabled||portal[id]||setback[id])continue
  // Include the broad district shells with unmodified flat roof decks.
  // Omit sites with dedicated crests, towers, solar arrays or helipad.
  const broad=[1614,5670,5157,3603,1266,1478,2307,2565,2946,4483,3227,706,4032,5413]
  if(districtHeights[id]&&!broad.includes(id))continue
  out.push({id,p,top,area,district:!!districtHeights[id]})
}
process.stdout.write(JSON.stringify(out.sort((a,b)=>a.id-b.id)))
