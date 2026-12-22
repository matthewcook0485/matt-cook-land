import threading,http.server,functools
server=http.server.ThreadingHTTPServer(("127.0.0.1",8181),functools.partial(http.server.SimpleHTTPRequestHandler,directory="dist"))
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
import time,sys,json,os
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.environ.get('BROWSER','/tmp/chromium' if os.path.exists('/tmp/chromium') else None),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 mobile='mobile' in sys.argv
 p=browser.new_page(viewport={'width':390 if mobile else 900,'height':844 if mobile else 540},has_touch=mobile)
 p.on('pageerror',lambda err:print('ERROR',err,flush=True))
 p.on('console',lambda msg:print(msg.text[:300],flush=True) if msg.type=='error' else None)
 pilot='pilot' in sys.argv
 start=time.monotonic()
 p.goto('http://127.0.0.1:8181/'+('?pilot' if pilot else ''))
 p.wait_for_function("document.querySelector('#note').textContent==='' ",timeout=50000)
 p.wait_for_function("Object.keys(localStorage).length>0",timeout=60000)
 print('first render ms',p.evaluate("performance.getEntriesByName('first-world')[0].startTime"),'12 frames',time.monotonic()-start,flush=True)
 def shot(label):
  p.screenshot(timeout=90000,path='../'+label+'.jpg',quality=85)
  print(label,p.locator('#street').inner_text(),p.evaluate('JSON.stringify(localStorage)')[:400],flush=True)
 shot('pilot' if pilot else 'mobile' if mobile else 'city')
 print(p.evaluate("""async()=>{let ts=[];for(let i=0;i<24;i++)ts.push(await new Promise(requestAnimationFrame));return ts.slice(1).map((v,i)=>Math.round(v-ts[i])).sort((a,b)=>a-b)}"""),flush=True)
 if mobile:
  p.tap('#info');assert 'visited' in p.inner_text('#fact');p.tap('#closeMap');p.tap('#drive');p.tap('#openMap');p.tap('#closeMap');shot('touch');browser.close();quit()
 p.keyboard.down('w');p.wait_for_timeout(2600);p.keyboard.up('w');p.click('#drive')
 p.keyboard.down('w');p.wait_for_timeout(5200);p.keyboard.up('w');p.wait_for_timeout(1500);shot('intersection')
 if not pilot:
  for id in ['cuba','canton']:
   p.click('#openMap');p.select_option('#level',id)
   p.wait_for_function("document.querySelector('#note').textContent==='' ")
   p.wait_for_timeout(3000);shot(id)
   assert p.inner_text('#place').lower().startswith(id)
   assert p.inner_text('#drive')==('Walk' if id=='canton' else 'Drive')
   assert len(p.evaluate('Object.keys(localStorage)'))==2
  names=p.locator('#landmark option').all_text_contents()
  for name in ['Graham Hospital','Walmart','Wallace Park','Canton Lake','Majestic Theatre of Canton','Canton High School']:
   if name not in names:print('missing',name);continue
   p.click('#openMap');p.select_option('#landmark',label=name);p.click('#go');p.wait_for_timeout(2500);p.keyboard.down('w');p.wait_for_timeout(950);p.keyboard.up('w');shot(name.replace(' ','_'))
 browser.close()
