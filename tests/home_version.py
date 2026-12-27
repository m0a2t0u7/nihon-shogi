"""Check the version in the home banner after navigation and redraw."""
import os
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
url=os.getenv('REVIEW_URL')
if not url:
 server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
 Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROME_BIN']} if os.getenv('CHROME_BIN') else {'channel':'chrome'}
 if os.getenv('REVIEW_URL') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
 b=pw.chromium.launch(**opts)
 for w in (320,390,540,1280):
  p=b.new_page(viewport=dict(width=w,height=780),has_touch=True)
  p.set_default_timeout(6000)
  p.goto(url,wait_until='domcontentloaded',timeout=60000)
  v=p.locator('meta[name=application-version]').get_attribute('content')
  def check():
   badge=p.locator('.homeVersion')
   assert badge.inner_text()=='v'+v
   assert badge.evaluate("""e=>{let r=e.getBoundingClientRect(),t=e.parentElement.querySelector('b')?.getBoundingClientRect(),h=e.parentElement.getBoundingClientRect();return r.y>=0&&r.bottom<=Math.min(h.bottom,innerHeight)&&r.x>=h.x&&r.right<=h.right&&(!t||t.bottom<=r.y)&&document.documentElement.scrollWidth<=innerWidth}""")
  check()
  if os.getenv('SCREEN'):p.locator('.fujiWrap .dawn').screenshot(path=f'../home{w}.png')
  p.locator('#quickSound').tap();check()
  p.locator('#pageMe').tap()
  assert 'v'+v in p.locator('.myVersion').inner_text()
  p.locator('#toFront').tap();check()
  print(w,v,'pass',flush=True)
  p.context.close()
 b.close()
