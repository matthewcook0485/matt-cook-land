from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import json,os,threading,sys,statistics
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('BROWSER','/tmp/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':900,'height':540})
 p.on('pageerror',lambda e:print('ERROR',e,flush=True))
 p.add_init_script("""let calls=0,tri=0,gl=WebGL2RenderingContext.prototype;
 for(let name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
 const fn=gl[name]; gl[name]=function(...args){calls++;tri+=(name.includes('Elements')?args[1]:args[2])*(name.includes('Instanced')?args.at(-1):1)/3;return fn.apply(this,args)}}
 let old=requestAnimationFrame,prev=0;window.samples=[];
 window.requestAnimationFrame=cb=>old(t=>{let a=performance.now();cb(t);if(calls){samples.push([Math.round(t-prev),calls,Math.round(tri),Math.round((performance.now()-a)*10)/10]);prev=t;calls=tri=0}})
 """)
 p.goto('http://127.0.0.1:%s/'%server.server_port)
 p.wait_for_function('samples.length>=30',timeout=90000)
 print('first ms',p.evaluate("performance.getEntriesByName('first-world')[0].startTime"),flush=True)
 for stage in ['walk','drive']:
  if stage=='drive':p.click('#drive')
  p.keyboard.down('w');p.evaluate('samples.length=0')
  p.wait_for_function('samples.length>=48',timeout=90000)
  p.keyboard.up('w')
  rows=p.evaluate('samples.slice(0,48)')
  print(stage,'median and p95 for interval ms, calls, triangles, callback ms',[(statistics.median(x),sorted(x)[45]) for x in zip(*rows)],flush=True)
  print(p.evaluate('localStorage.getItem("survey.1.canton")'),flush=True)
  p.screenshot(path='qa/'+sys.argv[1]+'-'+stage+'.jpg')
  if stage=='walk':
   p.mouse.move(420,280);p.mouse.down();p.mouse.move(580,265,steps=6);p.mouse.up();p.keyboard.press('c')
 b.close()
