// Additional compatibility check on Linux WebKit with simulated touch input.
// Never treat Linux WPE as a physical iPhone or a Safari frame-rate result.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve,extname} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {webkit} from 'playwright-core'

const [distribution='dist',output='.cache/bench'] = process.argv.slice(2)
const dist=resolve(distribution)
const out=resolve(output,'atlas/webkit')
mkdirSync(out,{recursive:true})
const sha=data=>createHash('sha256').update(data).digest('hex')
const release=JSON.parse(readFileSync(resolve(dist,'release.json')))
assert(!release.pilot || process.env.ALLOW_PILOT==='1')
assert.equal(sha(JSON.stringify(release.files)),release.content)
const url='https://atlas.test/'
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp'}
const browser=await webkit.launch({executablePath:webkit.executablePath()})
const portrait={width:390,height:844}, landscape={width:844,height:390}
const page=await browser.newPage({viewport:portrait,deviceScaleFactor:1,isMobile:true,hasTouch:true})
page.setDefaultTimeout(60_000)
const report={browser:'Playwright Linux WebKit '+browser.version(),emulation:true,release:release.content,
  pilot:release.pilot,errors:[],captures:[]}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
const tap=selector=>page.locator(selector).tap()
const ready=async(tile=null)=>{
  await page.waitForFunction(expected=>{
    const s=window.atlas?.snapshot?.()
    return s?.failed || (s?.ready && s.active.includes(s.tile) && (!expected || s.tile===expected))
  },tile)
  const state=await page.evaluate(()=>window.atlas.snapshot())
  assert(state.ready && !state.failed && state.active.includes(state.tile))
}
async function capture(name) {
  const data=await page.screenshot({type:'jpeg',quality:91,path:resolve(out,name+'.jpg'),scale:'css'})
  const layout=await page.evaluate(()=>{
    const rect=selector=>{
      const {left,top,width,height}=document.querySelector(selector).getBoundingClientRect()
      return {left,top,width,height}
    }
    const selectors=['#drive','#stick','#run','#audio','#cam','#help','#open']
    return {width:innerWidth,height:innerHeight,buttons:Object.fromEntries(selectors.map(s=>[s,rect(s)]))}
  })
  for(const [id,{left,top,width,height}] of Object.entries(layout.buttons)){
    assert(width>=32 && height>=32 && left>=0 && top>=0 && left+width<=layout.width+1 && top+height<=layout.height+1,'Offscreen or small control '+id)
  }
  report.captures.push({name,sha256:sha(data),layout})
  console.log(name,layout.width,layout.height)
}
try {
  await page.context().route(url+'**',async request=>{
    const u=new URL(request.request().url())
    const key=u.pathname.slice(1)||'index.html'
    if (u.origin+'/'!==url || !Object.hasOwn(release.files,key)) {
      report.errors.push('Unexpected resource '+u.pathname)
      return request.abort()
    }
    const body=readFileSync(resolve(dist,key))
    assert.equal(sha(body),release.files[key])
    await request.fulfill({body,contentType:mime[extname(key)]||'application/octet-stream'}).catch(()=>{})
  })
  // Connect a non-passthrough analyser branch only at the game master output.
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(...args) {
      const result=Reflect.apply(connect,this,args)
      if(args[0]===this.context.destination){
        window.audioProbe=this.context.createAnalyser()
        Reflect.apply(connect,this,[window.audioProbe])
      }
      return result
    }
  })
  await page.goto(url+'?qa')
  await ready()
  report.backend=await page.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl2')
    return {coarse:matchMedia('(pointer: coarse)').matches,version:gl.getParameter(gl.VERSION),
      renderer:gl.getParameter(gl.RENDERER),dpr:devicePixelRatio}
  })
  assert(report.backend.coarse)
  await page.waitForFunction(()=>!window.atlas.snapshot().pending)
  await page.waitForTimeout(500)
  await capture('portrait')
  report.initialCamera=await page.locator('#scene').getAttribute('data-camera')
  await tap('#cam')
  await page.waitForFunction(before=>document.querySelector('#scene').dataset.camera!==before,report.initialCamera)
  report.camera=await page.locator('#scene').getAttribute('data-camera')
  assert.deepEqual([report.camera,report.initialCamera].sort(),['follow','foot'])
  await tap('#cam')
  await page.waitForFunction(before=>document.querySelector('#scene').dataset.camera===before,report.initialCamera)
  await tap('#audio')
  await page.waitForFunction(()=>window.audioProbe?.context.state==='running')
  await page.waitForTimeout(750)
  report.audioRMS=await page.evaluate(()=>{
    const a=new Float32Array(window.audioProbe.fftSize)
    window.audioProbe.getFloatTimeDomainData(a)
    return Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)
  })
  assert(report.audioRMS>0 && report.audioRMS<1)
  await tap('#audio')
  await tap('#help')
  await page.locator('#profile').selectOption('eco')
  await tap('#controls .close')
  assert.equal(await page.evaluate(()=>window.atlas.settings.profile),'eco')
  await tap('#open')
  await page.locator('#search').fill('West Pine Street')
  await page.locator('#places button').filter({hasText:'West Pine Street'}).first().tap()
  await page.waitForFunction(()=>+document.querySelector('#scene').dataset.x===-341)
  await ready('-1_-1')
  await tap('#drive')
  await page.waitForFunction(()=>document.querySelector('#scene').dataset.camera==='car')
  await page.setViewportSize(landscape)
  await ready()
  await page.waitForTimeout(500)
  await capture('landscape')
  await tap('#drive')
  await page.waitForFunction(()=>document.querySelector('#scene').dataset.mode==='foot')
  await ready()
  report.final=await page.evaluate(()=>window.atlas.snapshot())
  assert.deepEqual(report.errors,[])
  report.complete=true
} catch(error) {
  report.errors.push(error.message)
  const status=await page.locator('#progress').textContent().catch(()=>null)
  console.error(report.errors,status)
  await page.screenshot({path:resolve(out,'failure.png')}).catch(()=>{})
  throw error
} finally {
  writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
