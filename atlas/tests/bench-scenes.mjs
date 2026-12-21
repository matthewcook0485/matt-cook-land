// Real gameplay field study. The four player-facing scenes use unmodified
// controls, rendering and HUD. Capture and time passes are intentionally separate.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve,extname} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright-core'

const [distribution='dist',output='.cache/bench/atlas/field',...args] = process.argv.slice(2)
const dist=resolve(distribution), out=resolve(output)
const scout=args.includes('--scout'), only=args.find(s=>s.startsWith('--only='))?.slice(7)
if(only)assert(scout && ['park','road','lake'].includes(only))
const viewport=scout?{width:960,height:540}:{width:1600,height:900}
const quality=args.includes('--high')?'high':'auto'
mkdirSync(out,{recursive:true})
const sha=b=>createHash('sha256').update(b).digest('hex')
const release=JSON.parse(readFileSync(resolve(dist,'release.json')))
assert(!release.pilot || (scout && process.env.ALLOW_PILOT==='1'))
assert.equal(sha(JSON.stringify(release.files)),release.content)
const url='https://atlas.test/'
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp'}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport,deviceScaleFactor:1})
page.setDefaultTimeout(100_000)
const report={browser:browser.version(),release:release.content,viewport,quality,scout,pilot:release.pilot,errors:[],captures:[]}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error' || /GL_INVALID|INVALID_OPERATION/.test(m.text()))report.errors.push(m.text())})
const click=selector=>page.locator(selector).click()
const write=()=>writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n')
async function settled() {
  await page.waitForFunction(()=>{
    const a=window.atlas, s=a?.snapshot?.()
    if(s?.failed)throw Error(document.querySelector('#progress').textContent)
    return s?.ready && !s.pending && !a.view.fast && s.active.includes(s.tile)
  })
  await page.waitForTimeout(340)
  await page.evaluate(async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)})
}
async function state(){
  return page.evaluate(()=>{
    const {x,y,yaw,pitch,speed,stride}=window.atlas.ui.player
    const a=window.atlas.snapshot(), cam=window.atlas.view.cam
    return {x,y,yaw,pitch,speed,stride,camera:document.querySelector('#scene').dataset.camera,
      hud:!document.querySelector('#hud').hidden,fov:cam.fov*180/Math.PI,eye:cam.position.asArray(),
      ready:a.ready,tile:a.tile,actor:a.actor,width:a.width,height:a.height,renderer:a.software?'software':'GPU reported'}
  })
}
async function capture(name) {
  const from=await state()
  const bytes=await page.screenshot({path:resolve(out,name+'.jpg'),type:'jpeg',quality:94,scale:'css'})
  const to=await state()
  console.log(name,from.x,from.y,from.camera,from.speed,from.width,from.height)
  assert(from.hud && to.hud && from.ready && to.ready)
  report.captures.push({name,from,to,sha256:sha(bytes)})
  write()
}
async function visit(name,pose,camera,dragY=0) {
  await page.evaluate(p=>window.atlas.goto(p),pose)
  if(camera==='car')await page.keyboard.press('f')
  else if((await state()).camera!==camera)await page.keyboard.press('c')
  if(dragY){
    const x=viewport.width*.68,y=viewport.height*.5
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x,y+dragY,{steps:3})
    await page.mouse.up()
  }
  await settled()
  if(camera==='follow') await page.waitForFunction(()=>window.atlas.snapshot().actor==='Idle')
  await page.locator('#toast').waitFor({state:'hidden'})
  assert.equal((await state()).camera,camera)
  await capture(name)
  if(scout)return
  const start=await state()
  await page.keyboard.down('w')
  await page.waitForFunction(({x,y})=>{
    const p=window.atlas.ui.player
    return Math.hypot(p.x-x,p.y-y)>.42 && p.speed>0
  },start,{timeout:25000})
  await capture(name+'-moving')
  await page.keyboard.up('w')
  const {from,to}=report.captures.at(-1)
  assert(from.speed>0 && Math.hypot(to.x-from.x,to.y-from.y)>.005)
  if(camera==='follow')assert.equal(from.actor,'Walk')
}
const walk='follow', car='car', foot='foot'
const study=[
  ['park-a',[-6,-7.9,1.34],walk],['park-b',[-2.8,-6.2,1.21],walk],
  ['park-c',[-7.4,-3.8,1.56],walk],['park-d',[-1,-8.5,1.06],walk],
  ['road-a',[-175,77.6,-1.57],car],['road-b',[-233,77,1.57],car],
  ['road-c',[-484,80,-1.57],car],['road-d',[-580,78,1.57],car],
  ['road-e',[-186,77.5,-1.57],car],['road-f',[-277,80,1.57],car],
  ['road-g',[-432,78.5,-1.57],car],['road-h',[-395,80,-1.57],car],
  ['road-i',[-625,77,1.57],car],['road-j',[-650,77,1.57],car],
  ['road-k',[-662,79,-1.57],car],
  ['lake-g',[4653.1,1950,-1.43],foot,-37],['lake-h',[4653.1,1950,-1.8],foot,-37],
  ['lake-a',[4123,1988,1.45],foot,-50],['lake-b',[4172,1979,.51],foot,-50],
  ['lake-c',[4574,1263,-2.75],foot,-50],['lake-d',[4551,1256,-2.64],foot,-50],
  ['lake-e',[4113,2007,.8],foot,-50],['lake-f',[4560,1257,2.3],foot,-50],
]
const itinerary=[
  ['park',[-7.4,-3.3,1.56],walk],
  ['road',[-432,78.5,-1.57],car],
  ['lake',[4653.1,1950,-1.43],foot,-37],
  ['marina',[4560,1257,2.3],foot,-50],
]
try {
  await page.context().route(url+'**',async request=>{
    const key=new URL(request.request().url()).pathname.slice(1)||'index.html'
    if(!Object.hasOwn(release.files,key))return request.fulfill({status:404})
    const body=readFileSync(resolve(dist,key))
    assert.equal(sha(body),release.files[key])
    await request.fulfill({body,contentType:mime[extname(key)]||'application/octet-stream'}).catch(()=>{})
  })
  await page.goto(url+'?qa')
  await settled()
  await click('#help')
  await page.locator('#profile').selectOption(quality)
  if(await page.locator('#bubble').isVisible())await page.locator('#bubble').check()
  await click('#controls .close')
  report.settings=await page.evaluate(()=>window.atlas.settings)
  assert.equal(report.settings.profile,quality)
  assert(report.settings.shell && !report.settings.dusk)
  const route=scout?study.filter(([name])=>!only||name.startsWith(only)):itinerary
  for(const entry of route)await visit(...entry)
  assert.deepEqual(report.errors,[])
  report.complete=true
} catch(e) {
  report.errors.push(e.message)
  await page.screenshot({path:resolve(out,'failure.png')}).catch(()=>{})
  throw e
} finally {
  write()
  await browser.close()
}
