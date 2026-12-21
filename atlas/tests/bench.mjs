// Run with Node 22+, Chromium and playwright-core on Linux. See docs/bench.md.
// Observe both unmodified game distributions through their actual entry points.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, realpathSync, readdirSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { chromium } from 'playwright-core'

const [tag, test, distribution, output = '.cache/bench'] = process.argv.slice(2)
assert(['v22','atlas'].includes(tag) && ['route','touch','stills','motion'].includes(test),
  'node tests/bench.mjs v22|atlas route|touch|stills|motion path/to/dist [output]')
const old = tag === 'v22'
const phone = test === 'touch'
const dist = realpathSync(distribution)
const out = resolve(output, tag, test)
mkdirSync(out, {recursive:true})
const viewport = phone ? { width:390, height:844 } : { width:1140, height:690 }
const hash = b => createHash('sha256').update(b).digest('hex')
const files = {}
function scan(dir) {
  for (const f of readdirSync(dir,{withFileTypes:true})) {
    const path = resolve(dir,f.name)
    if (f.isDirectory()) scan(path)
    else if (f.isFile()) files[path.slice(dist.length+1)] = hash(readFileSync(path))
  }
}
scan(dist)
const digest = hash(JSON.stringify(Object.entries(files).sort()))
const release = files['release.json'] ? JSON.parse(readFileSync(resolve(dist,'release.json'))) : {}
if (old) {
  assert.equal(release.version,'45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4')
  assert.equal(release.proof,false)
} else {
  assert.equal(release.schema,'atlas.release/1')
  assert(!release.pilot || process.env.ALLOW_PILOT==='1','Use a complete release')
}
assert.equal(release.content,hash(JSON.stringify(release.files)))
for(const [file,sha] of Object.entries(release.files)) assert.equal(files[file],sha)
const mime = {
  '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript',
  '.json':'application/json', '.css':'text/css', '.wasm':'application/wasm',
  '.glb':'model/gltf-binary', '.svg':'image/svg+xml', '.webp':'image/webp',
  '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2'
}
const errors = []
const server = createServer((req,res) => {
  const key = decodeURI(new URL(req.url,'http://localhost').pathname).slice(1) || 'index.html'
  const path = resolve(dist,key)
  if (!Object.hasOwn(files,key) || !path.startsWith(dist+sep)) {
    res.writeHead(404).end()
    return
  }
  const data = readFileSync(path)
  if (hash(data)!==files[key]) errors.push('Artifact changed during run: '+key)
  res.writeHead(200,{'Content-Type':mime[extname(key)] || 'application/octet-stream',
    'Cache-Control':'private,max-age=3600','Content-Length':data.length}).end(data)
})
await new Promise(done => server.listen(0,'127.0.0.1',done))
const origin = 'http://127.0.0.1:'+server.address().port
const args = ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args})
const page = await browser.newPage({viewport,deviceScaleFactor:1,isMobile:phone,hasTouch:phone})
page.setDefaultTimeout(100_000)
const cdp = await page.context().newCDPSession(page)
const system = await browser.newBrowserCDPSession()
const report = {tag, test, digest, release:release.content, browser:browser.version(), args,
  viewport, deviceScaleFactor:1, touchEmulation:phone, errors, passages:[], captures:[]}
const save = () => writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n')
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})

// Process RSS includes browser infrastructure, shared mappings (counted more than once)
// and SwiftShader. Report separately from JS heap samples, never as dedicated VRAM.
const memory = []
let sampling = false
let sampler
async function measure() {
  if (sampling) return
  sampling = true
  try {
    const {processInfo} = await system.send('SystemInfo.getProcessInfo')
    const row = {ms:Math.round(performance.now()-start),rss:0,renderer:0,gpu:0}
    for (const {id,type} of processInfo) {
      let status
      try {status = readFileSync('/proc/'+id+'/status','utf8')} catch {continue}
      const kib = +(/VmRSS:\s+(\d+)/.exec(status)?.[1] || 0)
      row.rss += kib
      if (type.toLowerCase().includes('renderer')) row.renderer += kib
      if (type.toLowerCase().includes('gpu')) row.gpu += kib
    }
    memory.push(row)
  } finally {sampling=false}
}
function observe(old) {
  const frames = [], inputs = [], events = []
  const log = window.bench = {frames,inputs,events}
  let calls = 0, tris = 0, upload = 0, pos = []
  const proto = WebGL2RenderingContext.prototype
  for (const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','bufferData','bufferSubData']) {
    const native = proto[name], indexed = name.startsWith('drawElements'), instanced = name.endsWith('Instanced')
    proto[name] = function (...a) {
      if (this.canvas.id==='scene') {
        if (name.startsWith('buffer')) {
          const data = a[name==='bufferData'?1:2]
          upload += data?.byteLength || 0
        } else {
          calls++
          if (a[0]===4) tris += a[indexed?1:2]/3*(instanced?a.at(-1):1)
        }
      }
      return Reflect.apply(native,this,a)
    }
  }
  const event = (tile,phase,tier) => {
    if (!tile || !phase) return
    events.push({tile,phase,tier,t:performance.now(),x:log.last?.x,y:log.last?.y})
    log.lastEvent = performance.now()
  }
  if (old) {
    const locations = new WeakSet(), lookup = proto.getUniformLocation, send = proto.uniform3fv
    proto.getUniformLocation = function (...a) {
      const loc = Reflect.apply(lookup,this,a)
      if (loc && a[1]==='foot') locations.add(loc)
      return loc
    }
    proto.uniform3fv = function (...a) {
      if (locations.has(a[0])) pos = [a[1][0],-a[1][2]]
      return Reflect.apply(send,this,a)
    }
    window.Worker = class extends Worker {
      postMessage(...a) {
        event(a[0]?.key,'request')
        return super.postMessage(...a)
      }
      constructor(...a) {
        super(...a)
        this.addEventListener('message',({data})=>event(data.key,data.error?'error':'decoded'))
      }
    }
  } else addEventListener('atlas:tile', e=>event(e.detail.tile,e.detail.phase,e.detail.tier))
  function watch() {
    const t = performance.now()
    const c = document.getElementById('scene')
    if (c) {
      const d = c.dataset
      const atlas = old ? null : window.atlas?.snapshot?.()
      const ready = (old? d.state==='ready' : atlas?.ready) && !!document.querySelector('#loading')?.hidden
      const f = {t,calls,tris,upload,ready:!!ready,tile:old?d.tile:atlas?.tile,
        active:old?undefined:atlas?.active?.includes(atlas.tile), camera:d.camera,
        x:old?pos[0]:Number(d.x),y:old?pos[1]:Number(d.y),detail:d.detail,
        w:c.width,h:c.height,heap:performance.memory?.usedJSHeapSize}
      if (ready && calls && !log.ready) log.ready = t
      log.last=f
      frames.push(f)
    }
    calls=tris=upload=0
    requestAnimationFrame(watch)
  }
  requestAnimationFrame(watch)
  for (const name of ['keydown','keyup','pointerdown','pointerup','pointercancel']) {
    addEventListener(name,e=>{
      if ((e.code==='KeyW'&&!e.repeat)||e.target.closest?.('#stick'))
        inputs.push({t:performance.now(),name,trusted:e.isTrusted})
    },true)
  }
}
const round = n => Math.round(n*100)/100
function distStats(a) {
  if (!a.length) return null
  const s = [...a].sort((a,b)=>a-b)
  const q = p => round(s[Math.ceil(p*s.length)-1])
  return {n:s.length,mean:round(s.reduce((a,b)=>a+b)/s.length),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}
}
function cadence(frames) {
  const ms = frames.slice(1).map((f,i)=>f.t-frames[i].t)
  assert(ms.length)
  return {...distStats(ms),fps:round(1000*ms.length/(frames.at(-1).t-frames[0].t)),
    over50:ms.filter(t=>t>50).length,over100:ms.filter(t=>t>100).length}
}
const activate = id => phone ? page.locator('#'+id).tap() : page.locator('#'+id).click()
const sample = () => page.evaluate(()=>window.bench.last)
const settled = async pose => {
  await page.waitForFunction(({pose,old})=>{
    const {last:f,lastEvent} = window.bench
    return f?.ready && (old ? f.detail==='full' : !window.atlas.view.fast && !window.atlas.snapshot().pending) && (!pose || Math.hypot(f.x-pose[0],f.y-pose[1])<.03) &&
      performance.now()-(lastEvent||0)>600
  },{pose,old})
  await page.evaluate(async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)})
}
async function restore(pose) {
  await page.evaluate(({key,pose})=>localStorage.setItem(key,JSON.stringify(pose)),{key:old?'mcl:canton':'atlas:canton:pin',pose})
  await activate('help')
  await activate('restore')
  await settled(pose)
}
async function capture(name) {
  const from = await sample()
  const image = await page.screenshot({path:resolve(out,name+'.jpg'),type:'jpeg',quality:91,scale:'css'})
  const to = await sample()
  assert(from.ready && to.ready, 'unready '+name)
  report.captures.push({name,from,to,sha256:hash(image)})
  console.log(name,from.x,from.y,from.camera)
  save()
}
const pass = (axis,target) => page.waitForFunction(([a,t])=>window.bench.last[a]<t,[axis,target])
const startPose = [-11.5,-13.5,Math.PI]
const jones = [-.65,-13.5,.14]
const square = [16.5,-18,1.82]
const pine = [-341,-201,2.45]
const chestnut = [-198,79,-2.43]
const views = {
  jones,square,chestnut,pine,elm:[-385,-73,-2.56],first:[110,-411,1.1],third:[390,167,-1],
  spruce:[-393,349,-.7],retail:[22,1073,1.38],industry:[562,-798,-1.26],
  civic:[25.4,1322.7,.42],wallace:[-949,-345,-2.74],lakeland:[-1497,2312,2.7],
  marina:[4566.8,1247.4,-2.99],breeze:[4698.073,2103.016,-1.9],shore:[4653.1,1950,-2.23],
  // Independent sample. Project each stratum's first observation in the frozen
  // fidelity.py sample onto the nearest named road and face its area centroid.
  d00:[-23.1683,155.387,-1.5749], d01:[368.4907,343.4654,-.0208],
  d02:[-2231.234,-1485.6093,2.7228], d03:[-2929.1621,116.6531,-1.5704],
  d04:[-3693.4525,1131.1592,1.5884], d05:[-1355.859,3076.864,-1.2889],
  d06:[-373.3893,1644.7423,.0499], d07:[-97.5342,2779.3251,-1.4794],
  d08:[964.3086,609.0028,1.5824], d09:[2320.7611,-54.0177,-1.5235],
  d10:[4902.8673,1811.224,-.6307], d11:[681.1122,-1249.8941,3.1415],
  d12:[-6.175,-1954.1956,.0068], d13:[157.8712,-1146.9465,-3.1384]
}
const heroes = {
  marquee:[-33,15,-.73], plaza:[26,10.5,1.57], tea:[51,-66,2.58],
  redcrest:[-672,-72.1,0], library:[-324.13,88.298048,0], inn:[-49,208,-3], depot:[465,-10,1.04],
  lookout:[4653.1,1950,-1.43],
}
async function candidateStills(poses,suffix='',matched=false) {
  if(matched) await page.keyboard.press('h')
  for(const [name,pose] of Object.entries(poses)) {
    // Saved-pose visits in the same game, without the menu animation. Avoid
    // issuing any QA pose changes during timed or motion passes.
    await page.evaluate(p=>window.atlas.goto(p),pose)
    await settled(pose)
    assert((await sample()).w>=viewport.width,'unsettled resolution at '+name)
    await capture(name+suffix)
    const saved=await page.evaluate(()=>{
      const {x,y,yaw}=window.atlas.ui.player
      return [x,y,yaw]
    })
    assert(saved.every((x,i)=>Math.abs(x-pose[i])<1e-5),'camera mismatch at '+name)
  }
  if(matched) await page.keyboard.press('h')
}
async function begin() {
  return page.evaluate(()=>({index:window.bench.inputs.length,from:window.bench.last}))
}
async function record(label,{index,from}) {
  await page.evaluate(async()=>{for(let i=0;i<2;i++)await new Promise(requestAnimationFrame)})
  const {inputs,frames} = await page.evaluate(index=>{
    const {frames,inputs}=window.bench
    const [a,b] = inputs.slice(index)
    const i = frames.findLastIndex(f=>f.t<=a.t), j = frames.findIndex(f=>f.t>=b.t)
    return {inputs:[a,b],frames:frames.slice(Math.max(0,i),j+1)}
  },index)
  assert(inputs.every(e=>e.trusted))
  const drawn = frames.filter(f=>f.calls)
  const to = drawn.at(-1)
  const metres = round(Math.hypot(to.x-from.x,to.y-from.y))
  assert(metres>.25,'insufficient movement '+label)
  const result = {label,from,to,metres,inputs,raf:cadence(frames),submitted:cadence(drawn),
    unready:frames.filter(f=>!f.ready || f.active===false).length,
    draws:distStats(drawn.map(f=>f.calls)),triangles:distStats(drawn.map(f=>f.tris)),
    sizes:[...new Set(drawn.map(f=>f.w+'x'+f.h))],tiles:[...new Set(frames.map(f=>f.tile))]}
  report.passages.push(result)
  console.log(label,metres,result.submitted.fps,result.submitted.p95,result.unready)
  save()
}
async function trip(passName) {
  await restore(startPose)
  const motion = test==='motion'
  const origin = await sample()
  await page.keyboard.down('Shift')
  const a = await begin()
  await page.keyboard.down('w')
  if(motion){await pass('y',-18);await capture('park')}
  await pass('y',-72.7)
  await page.keyboard.up('w')
  if(!motion) await record(passName+' park',a)
  await page.mouse.move(700,350)
  await page.mouse.down()
  await page.mouse.move(386,350,{steps:4})
  await page.mouse.up()
  const b = await begin()
  await page.keyboard.down('w')
  if(motion){await pass('x',-31);await capture('square')}
  await pass('x',-63)
  await page.keyboard.up('Shift')
  await page.keyboard.press('f')
  if(motion){await pass('x',-126);await capture('elm');await pass('x',-368);await capture('neighborhood')}
  await pass('x',-425)
  await page.keyboard.up('w')
  if(!motion) await record(passName+' square and drive',b)
  const {crossings,events} = await page.evaluate(t=>{
    const {events,frames} = window.bench
    const trip = frames.filter(f=>f.t>=t)
    return {crossings:trip.filter((f,i)=>trip[i-1]?.tile!==f.tile),events:events.filter(e=>e.t>t)}
  },origin.t)
  report[passName] = {origin,crossings,events}
  save()
  assert.equal((await sample()).camera,'car')
  assert(crossings.length>=3 && crossings.every(f=>f.ready && f.active!==false),'crossed without ready tile')
  if(passName==='cold') {
    const arrivals = []
    for(const f of crossings.slice(1)) {
      const tileEvents=events.filter(e=>e.tile===f.tile && e.t<=f.t)
      // The far mesh may already be in view at spawn. Check the newly streamed
      // level that completes the tile at driving speed, not an old far request.
      const ready=tileEvents.findLast(e=>e.phase===(old?'decoded':'ready') && e.tier!=='canopy')
      const first=tileEvents.find(e=>e.phase==='request' && e.tier===ready?.tier)
      if(first && ready && first.t<=ready.t && f.camera==='car')
        arrivals.push({tile:f.tile,tier:ready.tier,request:first.t,available:ready.t,enter:f.t,leadMs:round(f.t-ready.t)})
    }
    report.arrivals=arrivals
    assert(arrivals.length>0,'no newly requested and loaded tile on route')
  }
  save()
}
async function touchSegment(name,pose) {
  await restore(pose)
  const target = await page.locator('#stick').boundingBox()
  assert(target && target.x>=0 && target.y+target.height<=viewport.height)
  const point = {x:target.x+target.width/2,y:target.y+target.height/2}
  const a = await begin()
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y-39}]})
  await Promise.all([page.waitForTimeout(3200),page.evaluate(async()=>{
    for(let i=0;i<10;i++)await new Promise(requestAnimationFrame)
  })])
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await record(name,a)
}
// Independent on-foot passage on the public library sidewalk. Keep the
// building closed. The clearance test uses a 0.1 m sample spacing offline.
async function sidewalk() {
  await restore([-374.1,88.1,Math.PI/2-.004])
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.bench.last.x>-357)
  await capture('sidewalk')
  await page.waitForFunction(()=>window.bench.last.x>-324.5)
  await page.keyboard.up('w')
  await settled()
  const finish=await sample()
  assert(Math.abs(finish.y-88.298)<.15 && Math.abs(finish.x+324.13)<1.5)
  assert(finish.ready && finish.camera===(old?'walk':'foot'))
  report.sidewalkEnd=finish
}
const start = performance.now()
try {
  await page.addInitScript(observe,old)
  if(test==='route'||phone) {
    await measure()
    sampler = setInterval(()=>measure().catch(e=>errors.push(e.message)),300)
  }
  await page.goto(origin+'/?qa')
  await page.waitForFunction(()=>window.bench.ready)
  report.coldStart = await page.evaluate(()=>{
    const gl=document.getElementById('scene').getContext('webgl2')
    return {toReadyDraw:window.bench.ready,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      context:gl.getContextAttributes(),coarse:matchMedia('(pointer: coarse)').matches,dpr:devicePixelRatio}
  })
  console.log(report.coldStart)
  save()
  assert.match(report.coldStart.renderer,/swiftshader/i)
  if ((await sample()).camera==='follow') await activate('cam')
  await settled()
  if(test==='stills') {
    if(old) for(const [name,pose] of Object.entries(views)) {
      await restore(pose)
      await page.keyboard.press('h')
      await page.waitForTimeout(550)
      await settled(pose)
      await capture(name)
      await page.keyboard.press('h')
      await activate('help')
      await activate('save')
      const saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),old?'mcl:canton':'atlas:canton:pin')
      assert(saved.every((x,i)=>Math.abs(x-pose[i])<1e-5),'camera mismatch at '+name)
    }
    if(!old) {
      await candidateStills(heroes)
      await candidateStills(views,'',true)
      await activate('help')
      await page.locator('#time').selectOption('dusk')
      await page.locator('#controls .close').click()
      await candidateStills({jones,square,pine,breeze:views.breeze},'-dusk')
    }
  } else if(phone) {
    for (const [name,pose] of Object.entries({jones,square,repeat:jones,chestnut,pine})) {
      await touchSegment(name,pose)
    }
    await settled()
    await capture('pine')
  } else {
    await trip('cold')
    if(test==='route') await trip('warm')
    else await sidewalk()
  }
  assert.deepEqual(errors,[])
  report.complete = true
} catch(e) {
  const frame = await sample().catch(()=>null)
  console.error(frame)
  await page.screenshot({path:resolve(out,'failure.png')}).catch(()=>null)
  errors.push(e.message)
  throw e
} finally {
  clearInterval(sampler)
  const log = await page.evaluate(()=>window.bench).catch(()=>null)
  report.peakJSHeapMiB = round(Math.max(...(log?.frames||[]).map(f=>f.heap || 0),0)/1048576)
  if(memory.length) report.peakSampledRSSMiB = Object.fromEntries(['rss','renderer','gpu'].map(key=>[key,round(Math.max(...memory.map(s=>s[key]))/1024)]))
  writeFileSync(resolve(out,'trace.json'),JSON.stringify({memory,log}))
  save()
  await browser.close()
  server.close()
}
