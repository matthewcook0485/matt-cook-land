from playwright.sync_api import sync_playwright
import threading,http.server,functools,json,math,os
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory='dist'))
threading.Thread(target=http.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('BROWSER','/tmp/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':900,'height':540})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
 p.goto('http://127.0.0.1:%s/'%http.server_port)
 p.wait_for_function("localStorage.getItem('survey.1.canton')",timeout=90000)
 def pose():return json.loads(p.evaluate("localStorage.getItem('survey.1.canton')"))
 for i,(label,x,z,yaw) in enumerate(json.load(open('public/canton/routes.json'))):
  if os.environ.get('ONLY_DEPOT') and i!=6:continue
  p.click('#openMap');p.select_option('#landmark',label=label);p.click('#go')
  p.wait_for_function("document.getElementById('note').textContent===''",timeout=45000)
  p.wait_for_timeout(1350)
  if i in [0,2,3]:
   p.keyboard.down('Shift');p.keyboard.down('w')
   p.wait_for_function("([x,z])=>{let q=JSON.parse(localStorage.getItem('survey.1.canton'));return Math.hypot(q.x-x,q.z-z)>4}",arg=[x,z],timeout=15000)
   p.keyboard.up('w');p.keyboard.up('Shift')
  p.screenshot(path='qa/route-'+str(i)+'.jpg')
  a=pose();print(label,'motion m',round(math.hypot(a['x']-x,a['z']-z),2),flush=True)
  if i==4:
   p.keyboard.down('Shift');p.keyboard.down('w');p.wait_for_timeout(6200)
   p.keyboard.up('w');p.keyboard.up('Shift');p.wait_for_timeout(1300)
   a=pose();print('Theater wall x',a['x'],flush=True);assert -42.2<a['x']<-32
   p.mouse.move(480,270);p.mouse.down();p.mouse.move(35,270,steps=10);p.mouse.up()
   p.screenshot(path='qa/occlusion.jpg');p.keyboard.press('c')
 assert not errors,errors
 b.close()
