// Generate a QA build in an isolated copy. Never deploy this instrumented build.
import { readFileSync, writeFileSync } from "node:fs";
import { cpSync, mkdirSync, existsSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
const dir = resolve("qa-local");
if (existsSync(dir)) throw Error("Move aside qa-local before re-running.");
mkdirSync(dir);
for (const f of [
  "src",
  "public",
  "index.html",
  "tsconfig.json",
  "package.json",
])
  cpSync(f, dir + "/" + f, { recursive: true });
const main = dir + "/src/main.ts";
const source = readFileSync(main, "utf8");
if (!source.includes("const k = (s: string)"))
  throw Error("Use a clean, formatted copy of main.ts");
const setup = `
const log:{x:number,z:number,ms:number,loaded:number,visible:number,draws:number,failed:number,disposed:number}[]=[]
let started=0,prev=0,point=0,waitFrames=0,done=false,report:any
const shots:{label:string,image:string}[]=[]
const points=[[2.8,14.5],[-24.2,14],[-17.96,68.74],[-27.44,73.51],[-96.98,74.73],[-164.23,73.84],[-230.89,73.95],[-297.54,73.51],[-343,74]]
points.push(...points.slice(0,-1).reverse())
const button=document.createElement('button')
button.style.cssText='position:fixed;left:10px;bottom:25px'
button.textContent='Preparing walk'
document.body.append(button)
button.onclick=()=>{
 if(!done)return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({report,shots,log})],{type:'application/json'}));a.download='Canton-walk.json';a.click()
}
function snapshot(label:string){shots.push({label,image:canvas.toDataURL('image/jpeg',.94)})}
`;
const before = `
if(started&&!done){
 if(point<points.length){
 let [X,Z]=points[point]
 if(Math.hypot(X-x,Z-z)<1.3)point++
 }
 keys.clear()
 if(point<points.length){
 const [X,Z]=points[point]
 yaw=Math.atan2(X-x,z-Z);pitch=.075
 keys.add('KeyW');keys.add('ShiftLeft')
 }else{yaw=-.19;pitch=.125}
}
`;
const after = `
if(!done&&rendered&&(!started?city.stats()[0]===city.stats()[1]:true)){
 const now=performance.now()
 if(!started){
 if(++waitFrames>=4){
 snapshot('first arrival');point=1;started=prev=performance.now();waitFrames=0
 }
 }else{
 const [loaded,target,disposed]=city.stats()
 let visible=0
 const active=scene.getActiveMeshes()
 for(let j=0;j<active.length;j++)if(active.data[j].name==='Ground')visible++
 log.push({x,z,ms:now-prev,draws:engine._drawCalls.current,visible,loaded,disposed,failed:city.failed.size})
 prev=now
 button.textContent='Running '+point+' / '+points.length+' · '+Math.round(x)+' E · '+Math.round(z)+' S'
 if(point===4&&shots.length===1)snapshot('commercial corridor')
 if(point===8&&shots.length===2)snapshot('residential block')
 if(point>=points.length&&++waitFrames>=3||log.length>1800){
 done=true;snapshot('return')
 const times=log.map(s=>s.ms).sort((a,b)=>a-b)
 report={complete:point===points.length,renderer:engine.isWebGPU?'WebGPU':'WebGL2',viewport:[innerWidth,innerHeight],quality:q,seconds:(now-started)/1000,frames:log.length,p95:times[Math.ceil(.95*times.length)-1],worst:Math.max(...times),cityErrors:[...city.failed],failedRequests:performance.getEntriesByType('resource').filter((r:any)=>r.responseStatus>=400).map(r=>r.name)}
 button.textContent='Download route QA'
 }
 }
}
`;
writeFileSync(
  main,
  source
    .replace("const gl =", "const gl =")
    .replace('gl = opt.has("gl")', "gl = true")
    .replace("const k = (s: string)", setup + "\nconst k = (s: string)")
    .replace(
      "    if (!map.open && !prefs.open) {",
      before + "\n    if (!map.open && !prefs.open) {",
    )
    .replace("    scene.render();", "    scene.render();" + after),
);

execFileSync(
  process.execPath,
  [resolve("node_modules/vite/bin/vite.js"), "build"],
  { cwd: dir, stdio: "inherit" },
);
renameSync(dir + "/dist/index.html", dir + "/dist/walk.html");
writeFileSync(
  dir + "/dist/index.html",
  '<!doctype html><meta charset="utf-8"><title>West Elm • Walking benchmark</title><body style="background:#172329"><iframe title="Canton route" src="walk.html" width="704" height="480" style="margin:80px auto;display:block;border:0"></iframe>',
);
