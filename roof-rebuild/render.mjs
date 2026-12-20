// Inspect the same nominal roof and wall geometry used on a street.
// Run with Node.js from the repository root. Nothing is written to dist/.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
globalThis.BABYLON=createRequire(import.meta.url)(resolve('dist/babylon.js'))
const url=pathToFileURL(resolve('dist/buildings.js'))
let script=fs.readFileSync(url,'utf8')
  .replace(/from (['"])(\.\/.+?)\1/g,(_,q,path)=>'from '+q+new URL(path,url).href+q)
// Allow the generator to inspect a previous fit without touching the live files.
if(process.argv.includes('--baseline')){
  const original=JSON.parse(fs.readFileSync('roof-rebuild/original-fits.json','utf8'))
  const bytes=Buffer.from((await import('../dist/roof-planes.js')).planes,'latin1')
  for(const [id,row] of Object.entries(original))bytes.set(row,id*5)
  script=script.replace(/^import \{planes\}.*$/m,"const planes=atob('"+bytes.toString('base64')+"')")
               .replace(/^import \{roofProfiles,wideFits\}.*$/m,'const roofProfiles={},wideFits=new Set()')
}
const inspect=script+'\nexport {index,geometry,Buffer,surveyed,inferExterior,districtHeights,portal,setback};\n'
const {index,geometry,Buffer:Buf,surveyed,inferExterior,districtHeights,portal,setback}=await import('data:text/javascript;base64,'+Buffer.from(inspect).toString('base64'))
const raw=JSON.parse(fs.readFileSync('dist/houses.json'))
const samples=fs.readFileSync('dist/roof-tones.bin')
const bytes=fs.readFileSync('dist/roof-patches.bin')
const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
const dem=fs.readFileSync('dist/relief.bin')
const h=new Int16Array(dem.buffer,dem.byteOffset,dem.byteLength/2)
const source=fs.readFileSync('dist/terrain.js','utf8')
const ground=Function('h','return '+source.match(/function ground\(x,z\)\{[\s\S]*?\n  }/)[0])(h)
const {levels}=index(raw,ground,samples,data)
const {exteriors}=await import(new URL('./exteriors.js',url))
const out=[]
for(const group of levels[0].groups.values())for(const house of group.houses){
  const id=house.id
  const larger=house.commercial&&!house.core&&!house.land&&!districtHeights[id]&&!portal[id]&&!setback[id]&&!exteriors[id]&&Math.hypot((house.west+house.east)/2,(house.south+house.north)/2)>250
  if((!house.access&&!larger)||house.id>=7783||surveyed(house.id))continue
  house.guess=inferExterior(house)
  const a=new Buf()
  const tri=[]
  a.roof=(_,p,q,r,s)=>{tri.push([p,q,r]); if(s)tri.push([p,r,s])}
  geometry(a,house,ground,0,false)
  out.push({id:house.id,base:house.base,eave:house.top-house.base,garage:!!house.access?.garage,larger,area:house.area,
    p:house.p,fit:house.fit,rise:house.rise,axis:house.axis,ridge:house.ridge,tri})
}
process.stdout.write(JSON.stringify(out.sort((a,b)=>a.id-b.id)))
