import {mkdirSync,readFileSync,writeFileSync,existsSync,copyFileSync,rmSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
const proof=process.argv.includes('--proof')
const folder='cities/'+(process.env.CITY||'canton')
const read=(file,fallback)=>fallback!==undefined&&!existsSync(folder+'/'+file+'.json')?fallback:JSON.parse(readFileSync(folder+'/'+file+'.json'))
const dest='dist/'
mkdirSync(dest+'chunks',{recursive:true})
if(!process.argv.includes('--web')){
  rmSync(dest+'chunks',{recursive:true})
  execFileSync(process.env.BLENDER||'blender',['-b','-t','3','--factory-startup','--python-exit-code','1','-P','author/main.py','--',proof?'proof-export':'export',folder],{stdio:'inherit'})
}
const json=f=>JSON.parse(readFileSync(f))
const index=json(dest+'chunks/index.json'),land=read('land'),shell=read('habitat'),houses=read('buildings')
const game=read('city'),landmarks=read('landmarks',{}),square=read('square',{}),life=read('life-obstacles',{})
if(proof)game.start=game.checkStart
const rooms=read('rooms').filter(r=>index.chunks['room_'+r.id])
const version=process.env.RELEASE_SHA||(existsSync('.git')?execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim():'local')
const world={check:{drive:read("drive-check",null),walk:read("square-walk",null)},...game,proof,version,...index,spawns:[...game.spawns,...(landmarks.spawns||[]),...rooms.map(r=>({name:r.name,pose:r.doors[0].outside,description:r.address}))],
 hull:shell.hull,grid:land.terrain,roads:land.roads.map(({id,p,name,w,a,b})=>({id,p,name,w,a,b})),water:land.water,city:land.city,
 buildings:houses.map(({id,p,parts,h,status,name})=>({id,p,parts,h,status,name})),
 obstacles:[square,life,landmarks].flatMap(s=>s.obstacles||[]),decks:square.decks||[],rooms,sound:read('life-sound',[])}
if(!proof){
 if(!index.chunks.car||!index.chunks.shell||rooms.length!==read('rooms').length||Object.keys(index.outlines).length!==houses.length||houses.some(h=>!(h.id in index.outlines)))throw Error('Incomplete Blender export')
 for(const [k,e] of Object.entries(index.chunks))for(let name of Object.keys(e.instances))if(!index.chunks['model_'+name.replaceAll(' ','_')])throw Error('Missing instance source '+name+' in '+k)
}
const hash=b=>createHash('sha256').update(b).digest('hex')
const payload=gzipSync(JSON.stringify(world),{mtime:0})
writeFileSync(dest+'city.mcl',payload)
for(const file of ['region.jpg','land.bin','life.webp'])copyFileSync(folder+'/'+file,dest+file)
for(const file of ['index.html','style.css','matt.glb','worker.js','credits.html'])if(existsSync('src/'+file))copyFileSync('src/'+file,dest+file)
copyFileSync('node_modules/three/LICENSE',dest+'THREE.txt')
await build({entryPoints:['src/main.js'],bundle:true,format:'esm',target:'es2022',minify:true,outfile:dest+'game.js'})
const files=['city.mcl','game.js','index.html','worker.js','style.css','land.bin','matt.glb','life.webp','region.jpg','credits.html','THREE.txt','chunks/index.json',...Object.values(index.chunks).map(e=>'chunks/'+e.file)]
const integrity=Object.fromEntries(files.filter(f=>existsSync(dest+f)).map(f=>[f,hash(readFileSync(dest+f))]))
writeFileSync(dest+'release.json',JSON.stringify({version,city:game.id,proof,world:hash(payload),content:hash(JSON.stringify(integrity)),files:integrity}))
console.log('Assembled',game.title,version,Object.keys(integrity).length,'assets')
