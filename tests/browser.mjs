// Run with npm run browser after npm run build. Serve only local distribution
// bytes to a clean, isolated browser via synthetic responses. No test server.
import {chromium} from 'playwright-core'
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve,extname} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve(process.env.MCL_DIST||'dist'),shots=process.env.MCL_SHOTS||'.cache/screens'
const mobile=process.argv.includes('--mobile'),quick=process.argv.includes('--quick')
const release=JSON.parse(readFileSync(dir+'/release.json'))
mkdirSync(shots,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1140,height:690},isMobile:mobile,hasTouch:mobile})
 const errors=[]
 page.on('pageerror',e=>{console.log('pageerror',e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'}
 await page.context().route('**/*',async r=>{
   const u=new URL(r.request().url())
   if(u.hostname!=='mcl.test')return r.abort()
   const f=resolve(dir,'.'+(u.pathname==='/'?'/index.html':u.pathname))
   if(!f.startsWith(dir+'/')||!existsSync(f))return r.fulfill({status:404})
   return r.fulfill({path:f,contentType:mime[extname(f)]||'application/octet-stream'}).catch(()=>{})
 })
 await page.goto('https://mcl.test/')
 const capture=async name=>page.screenshot({path:shots+'/'+(mobile?'touch-':'')+name+'.png',timeout:30000})
 try{await page.locator('#loading').waitFor({state:'hidden',timeout:60000})}
 catch(e){console.log(await page.locator('body').innerText());await capture('failed');throw e}
 await capture('start')
 console.log(await page.locator('body').innerText())
 await page.locator('#help').click()
 await page.locator('#bench').click()
 await page.locator('#report').waitFor({timeout:300000})
 const text=await page.locator('#results').innerText()
 console.log(text)
 writeFileSync(shots+'/results'+(mobile?'-touch':'')+'.txt',text)
 assert.match(text,/Sign copies 1/)
 assert.match(text,/Walked out/)
 if(!release.proof){assert.match(text,/Warm/);assert.match(text,/Cold/)}
 await page.locator('#report .close').click()
 if(!quick){
   const camera=async v=>page.locator('#scene[data-state="ready"][data-camera="'+v+'"]').waitFor({timeout:30000})
   const visit=async (name,file)=>{
      await page.locator('#open').click()
      await page.getByRole('button',{name,exact:true}).click()
      await page.locator('#toast').waitFor({state:'hidden',timeout:15000})
      await capture(file)
   }
   await visit('Cup of Canton','entry')
   await page.locator('#interact').click()
   await page.locator('#toast').waitFor({state:'hidden'})
   await capture('interior')
   await page.locator('#interact').click()
   if(!release.proof){
     await visit('Jones Park','park')
     await page.locator('#cam').click()
     await page.locator('#toast').waitFor({state:'hidden'})
     await camera('follow');await capture('avatar')
     await page.locator('#cam').click()
     await visit('East Side Square','square')
     await visit('North Main Street','main')
     await page.locator('#drive').click()
     await page.locator('#mode').getByText('Walk').or(page.getByText('Walk',{exact:true})).first().waitFor({state:'visible'})
     await camera('car');await capture('drive')
     await page.locator('#cam').click()
     await page.locator('#toast').waitFor({state:'hidden'})
     await camera('cockpit');await capture('cockpit')
     await visit('Lake Breeze Drive','detached')
     await visit('Memorial Stadium','stadium')
     await page.locator('#open').click()
     await capture('map')
   }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
