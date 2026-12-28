// Generate a QA build in an isolated copy. Never deploy this instrumented build.
import { readFileSync, writeFileSync } from "node:fs";
import { cpSync, mkdirSync, existsSync } from "node:fs";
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
execFileSync(process.execPath, [
  "--experimental-strip-types",
  "tools/census.mjs",
  dir + "/census.json",
]);
const cameras = Object.values(
  JSON.parse(readFileSync(dir + "/census.json", "utf8")).samples,
).map((v) => v.camera);
const tour = JSON.parse(readFileSync("tools/qa/views.json")).map((v) => [
  v.x,
  v.z,
  v.yaw,
  v.pitch,
  +!!v.fly,
  v.name,
]);
const route = JSON.parse(readFileSync("tools/qa/routes.json"))["west-elm"]
  .points;
const setup = `
const log:any[]=[]
const views=opt.has("views")
if(opt.has("night")){const input=document.querySelector("#sun") as HTMLInputElement;input.value="0";input.dispatchEvent(new Event("input"))}
const fixed=opt.has("shops")?${JSON.stringify(JSON.parse(readFileSync("tools/qa/shops.json")))}.slice(Number(opt.get("from")||0),Number(opt.get("to")||100)):opt.has("arrivals")?${JSON.stringify(JSON.parse(readFileSync("tools/qa/arrivals.json")))}.slice(0,Number(opt.get("to")||28)):opt.has("tour")?${JSON.stringify(tour)}.slice(Number(opt.get('from')||0),Number(opt.get('to')||42)):opt.has("focus")?[[-365,335,Math.PI,.21],[116,-1228,-1.57,.107],[-346,74,-.09,.28],[-352,334,-3,.215]]:opt.has("homes")?${JSON.stringify(cameras)}:opt.has("extra")?[[-13,42,-1.72,.127],[-20,-27,-1.58,.125],[-23,-146,-1.38,.18],[-345,74,-.03,.26],[-352,334,-3,.215],[303,69,0,.082],[109,-1218,-1.541,.087],[-414,74,-3.14,.10],[-540,-718,1.589,.086],[119,-795,1.57,.08],[239,-367,-1.599,.129],[-94,-2068,1.498,.11],[756,-1096,1.56,.1],[-45,1790,3.14,.085],[229,-2830,0,.095]]:[[2.8,14.5,-.19,.125],[-28,73.51,-1.55,.075],[-297.54,73.51,-1.56,.075],[-320,74,-.22,.095],[-109,74,1.56,.09],[-4,14,-1.92,.105]]
const startHeap=(performance as any).memory?.usedJSHeapSize
let sim=0,collision=0,drawBreakdown:any={},shadowDraws=0,shadowPass=false
const orig=city.blocked
city.blocked=(x,z)=>{const t=performance.now(),v=orig(x,z);collision+=performance.now()-t;return v}
const gpu=!!engine.getCaps().timerQuery && !!engine.captureGPUFrameTime && !!engine.getGPUFrameTimeCounter
if(gpu)engine.captureGPUFrameTime(true)
shadows.getShadowMap()?.onBeforeRenderObservable.add(()=>shadowPass=true)
shadows.getShadowMap()?.onAfterRenderObservable.add(()=>shadowPass=false)
const draw=engine.drawElementsType.bind(engine)
engine.drawElementsType=(...args:any[])=>{
 let name=scene.getCachedMaterial()?.name||"other"
 if(shadowPass)shadowDraws++
 drawBreakdown[name]=(drawBreakdown[name]||0)+1
 return draw(...args)
}

let started=0,prev=0,point=0,waitFrames=0,done=false,report:any
const shots:{label:string,image:string}[]=[]
const points=${JSON.stringify(route)}
const button=document.createElement('button')
button.style.cssText='position:fixed;left:10px;bottom:25px'
button.textContent='Preparing walk'
document.body.append(button)
button.onclick=()=>{
 if(!done)return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({report,shots,log})],{type:'application/json'}));a.download='Canton-walk.json';a.click()
}
function snapshot(label:string){shots.push({label,x,z,renderer:engine.isWebGPU?"WebGPU":"WebGL2",active:scene.getActiveMeshes().data.slice(0,scene.getActiveMeshes().length).map(m=>m.name),failed:[...city.failed],image:canvas.toDataURL('image/jpeg',.94)})}
`;
const before = `
if(views&&!done){
 ;[x,z,yaw,pitch]=fixed[point];fly=!!fixed[point][4];raised=fly?95:0
}else if(started&&!done){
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
const endDraw=performance.now()
if(views&&!done&&rendered&&city.ready(x,z)&&city.stats()[0]===city.stats()[1]&&!city.pending.size){
 waitFrames++
 if(opt.has('sample')){
 if(waitFrames>14){
 if(waitFrames>15)log.push({pose:fixed[point][5],ms:endDraw-prev,draws:engine._drawCalls.current,loaded:city.stats()[0],meshes:scene.getActiveMeshes().length,triangles:scene.getActiveIndices()/3})
 prev=endDraw
 if(waitFrames===55){
 point++;waitFrames=0
 if(point===fixed.length){
 done=true
 report={adapter:engine.isWebGPU?engine.adapterInfo:engine.getGlInfo(),quality:q,viewport:[innerWidth,innerHeight],canvas:[engine.getRenderWidth(),engine.getRenderHeight()],failed:[...city.failed],errors:performance.getEntriesByType("resource").filter((r:any)=>r.responseStatus>=400).map(r=>r.name)}
 button.textContent="Download timings"
 }
 }
 }
 }else{
 if(waitFrames===8)engine.setHardwareScalingLevel(1)
 if(waitFrames>10){
 snapshot(fixed[point][5]||'view '+point);button.textContent='Captured '+(point+1)
 point++;waitFrames=0;engine.setHardwareScalingLevel(2.2)
 if(point>=fixed.length){done=true;button.textContent="Download views"}
 }
 }
}else if(!views&&!done&&rendered&&(!started?city.stats()[0]===city.stats()[1]:true)){
 const now=performance.now()
 if(!started){
 if(++waitFrames>=4){point=1;started=prev=performance.now();waitFrames=0}
 }else{
 const [loaded,target,disposed,cache,builds]=city.stats()
 let visible=0,vertices=0,triangles=0
 const geo:any={}
 const active=scene.getActiveMeshes()
 for(let j=0;j<active.length;j++){
 const m=active.data[j],group=m.name
 if(group==='Ground')visible++
 vertices+=m.getTotalVertices()
 const tris=(m.subMeshes?.reduce((n,s)=>n+s.indexCount,0)??m.getTotalIndices())/3
 triangles+=tris
 geo[group]=(geo[group]||0)+tris
 }
 log.push({x,z,ms:now-prev,sim:preDraw-beginFrame,render:endDraw-preDraw,collision,gpu:gpu?engine.getGPUFrameTimeCounter().current/1e6:null,draws:engine._drawCalls.current,drawBreakdown,shadowDraws,visible,loaded,disposed,cache,builds,meshes:active.length,vertices,triangles,geo,heap:(performance as any).memory?.usedJSHeapSize,failed:city.failed.size})
 prev=now
 if(log.length%15===1)button.textContent='Running '+point+' / '+points.length+' · '+Math.round(x)+' E · '+Math.round(z)+' S'
 if(point>=points.length&&++waitFrames>=3||now-started>180000){
 done=true
 const times=log.map(s=>s.ms).sort((a,b)=>a-b)
 report={geometryBytes:scene.geometries.reduce((n,g)=>n+g.getVerticesDataKinds().reduce((b,k)=>b+(g.getVertexBuffer(k)?.getData()?.byteLength||0),0)+g.getTotalIndices()*(g.getTotalVertices()>65535?4:2),0),textureEstimate:engine.getLoadedTexturesCache().reduce((n,t)=>n+t.width*t.height*(t.depth||1)*4*(t.generateMipMaps?4/3:1),0),complete:point===points.length,renderer:engine.isWebGPU?'WebGPU':'WebGL2',gpu,startHeap,adapter:engine.isWebGPU?engine.adapterInfo:engine.getGlInfo(),threads:navigator.hardwareConcurrency,viewport:[innerWidth,innerHeight],canvas:[engine.getRenderWidth(),engine.getRenderHeight()],quality:q,seconds:(now-started)/1000,frames:log.length,p95:times[Math.ceil(.95*times.length)-1],worst:Math.max(...times),cityErrors:[...city.failed],failedRequests:performance.getEntriesByType('resource').filter((r:any)=>r.responseStatus>=400).map(r=>r.name)}
 button.textContent='Download route QA'
 console.info("Benchmark",JSON.stringify(report))
 }
 }
}
`;
writeFileSync(
  main,
  'import "@babylonjs/core/Engines/AbstractEngine/abstractEngine.timeQuery";import "@babylonjs/core/Engines/Extensions/engine.query";\n' +
    source
      .replace(
        "engine.runRenderLoop(() => {",
        "engine.runRenderLoop(() => {const beginFrame=performance.now(); collision=0;shadowDraws=0;drawBreakdown={};",
      )
      .replace(
        "let q = innerWidth < 720 ? 0 : 1",
        'let q = Number(opt.get("tier")||0)',
      )
      .replace('gl = opt.has("gl")', 'gl = !opt.has("auto")')
      .replace("const k = (s: string)", setup + "\nconst k = (s: string)")
      .replace(
        "    if (!map.open && !prefs.open) {",
        before + "\n    if (!map.open && !prefs.open) {",
      )
      .replace(
        "    scene.render();",
        "    const preDraw=performance.now();scene.render();" + after,
      ),
);

execFileSync(
  process.execPath,
  [resolve("node_modules/vite/bin/vite.js"), "build"],
  { cwd: dir, stdio: "inherit" },
);
const index = dir + "/dist/index.html";
const html = readFileSync(index, "utf8");
writeFileSync(
  index,
  html.replace(
    "</head>",
    "<style>#game{width:704px!important;height:480px!important}</style></head>",
  ),
);
writeFileSync(
  dir + "/dist/phone.html",
  '<iframe width="390" height="844" src="walk.html"></iframe>',
);
writeFileSync(dir + "/dist/walk.html", html);
