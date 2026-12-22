from playwright.sync_api import sync_playwright
import os,threading,http.server,functools,json
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('BROWSER','/tmp/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
 p.goto('http://127.0.0.1:%s/'%server.server_port)
 p.wait_for_function("localStorage.getItem('survey.1.canton')",timeout=60000)
 session=p.context.new_cdp_session(p)
 def touch(action,positions):
  session.send('Input.dispatchTouchEvent',{'type':action,'touchPoints':[{'id':i,'x':x,'y':z}for i,(x,z) in enumerate(positions)]})
 def pose():return json.loads(p.evaluate("localStorage.getItem('survey.1.canton')"))
 start=pose()
 touch('touchStart',[(68,706)])
 touch('touchMove',[(68,658)])
 p.wait_for_function('z=>JSON.parse(localStorage.getItem("survey.1.canton")).z<z-2',arg=start['z'],timeout=30000)
 touch('touchEnd',[])
 print('Start and after pad',start,pose(),flush=True)
 touch('touchStart',[(210,400)])
 touch('touchMove',[(336,400)])
 touch('touchEnd',[])
 p.screenshot(path='qa/touch-orbit.jpg')
 p.tap('#center');p.tap('#drive');p.tap('#openMap');p.tap('#closeMap')
 assert p.inner_text('#drive')=='Walk'
 p.screenshot(path='qa/touch-recenter.jpg')
 b.close()
