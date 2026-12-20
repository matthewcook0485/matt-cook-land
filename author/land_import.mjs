// Optional one-time source importer, run from the repository root with Node 24.
// Inputs are the v16 release checkout at d2145707 and Canton World Design.
// The normalized, editable outputs are committed. Reimporting replaces them.
// Preserve data attribution in SOURCES.md and the credits in land.json.
import {readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const [baseline, design] = process.argv.slice(2)
if (!design) throw Error('Usage: node author/land_import.mjs <v16 root> <Canton design root>')
const dist = resolve(baseline,'dist')
const load = s=>JSON.parse(readFileSync(s,'utf8'))
const moduleAt = name=>import(pathToFileURL(resolve(dist,name+'.js')).href)
const out = file=>resolve('cities/canton',file)
const orig = resolve(design,'build')
const {layers} = load(resolve(orig,'layers_xz.json'))
const source = readFileSync(resolve(orig,'terrain','terrain.f32'))
const grid = Buffer.alloc(577*577*2)
for (let j=0;j<577;j++) for(let i=0;i<577;i++) {
  const z=source.readFloatLE(8*(1153*j+i))
  grid.writeInt16LE(Math.round(100*z),2*(577*j+i))
}
writeFileSync(out('land.bin'),grid)
const {cityStreets, removed} = await moduleAt('reconcile')
const {roadNetwork} = await moduleAt('nav')
const {stopAt,signalNodes} = await moduleAt('pavement')
const {lots} = await moduleAt('parking-rows')
const {strips} = await moduleAt('drive-fits')
const {drives} = await moduleAt('local-lanes')
const {sections} = await moduleAt('street-sections')
const g=cityStreets(load(resolve(dist,'street_graph.json')))
const geo=load(resolve(dist,'landscape.json'))
const nav=load(resolve(dist,'navdata.json'))
const graph=roadNetwork(g).edges
const round=(n)=>Math.round(1000*n)/1000
const xy=([x,y])=>[round(x),round(y)]
const roads=graph.map(e=>{
  const {name,id,xz:p,u:a,v:b}=e
  const w=e.halfWidth??({local:5.2,secondary:6.3,ramp:3.8}[e.class]??2)
  const urban=e.city_m>0&&['local','secondary'].includes(e.class)
  const stop=(node,[x,y],[u,v])=>stopAt(node,x-u,y-v)
  const controls=(stop(a,p[0],p[1])?1:0)|(stop(b,p.at(-1),p.at(-2))?2:0)
  return {id,a:String(a),b:String(b),p:p.map(xy),name,w,
    class:e.class,walk:urban?(e.walk||[0,0]):[-1,-1],controls,
    fitted:!!sections[id],tone:e.tone||0}
})
// Only traced curb stations, parking offsets, crossing coordinates and fixture
// anchors are extracted from these two v16 modules. The new model is in land.py.
const traces = readFileSync(resolve(dist,'park-road.js'),'utf8').split('export function parkStreetPaint')[0]
const {outside,island,rows,pad,grates,drains}=await import('data:text/javascript;base64,'+
  Buffer.from(traces+'\nexport {outside,island,rows,pad,grates,drains}').toString('base64'))
const crossings = JSON.parse(readFileSync(resolve(dist,'rails.js'),'utf8')
  .split('const crossings=')[1].split('\n]')[0].replace(/\/\/.*$/gm,'').trim().slice(0,-1)+']')
const data={
  format:1,origin:g.origin_lonlat,projection:g.projection,
  terrain:{west:-5120,north:6400,step:20,width:577,scale:0.01,
    source:'USGS 3DEP, NAVD88 minus 200 m',sha256:createHash('sha256').update(source).digest('hex')},
  credits:[geo.credit,'Roads and city limits: U.S. Census Bureau TIGER/Line 2026, GEOID 1711007',
    'Fitted road sections and parking interpretations from USDA NAIP 2025',
    'Signals and stop approaches from IDOT District 4 and Canton municipal code, see source register'],
  city:layers.city_limits.items[0].xz,park:nav.park,water:geo.water,rail:geo.rail,roads,
  paths:geo.paths,covers:geo.covers,crossings,signals:Object.keys(signalNodes),
  otherRoads:Object.values(g.edges).filter(e=>!e.playable).map(e=>({p:e.xz,w:e.halfWidth||2})).concat(drives),
  aprons:Object.entries(strips).filter(([id])=>!removed.has(+id)).map(([,s])=>s),
  lots:Object.values(lots),square:{outside:outside.map(p=>p.map(xy)),island:island.map(xy),rows,pad,grates,drains}
}
if(roads.length!==1598 || data.city.length!==2) throw RangeError('Unexpected source set')
writeFileSync(out('land.json'),JSON.stringify(data)+'\n')
console.log('Connected roads',roads.length,'km',graph.reduce((a,b)=>a+b.len,0)/1000)
