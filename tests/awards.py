"""Run from repository root using Python Playwright and installed Chromium."""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
import shutil
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch()
 print(b.version,flush=True)
 for path,total in [('index.html',216)]:
  from pathlib import Path
  if not Path(path).exists(): continue
  p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('response',lambda r:errors.append(str(r.url)) if r.status>=400 else None)
  js=p.evaluate
  p.goto(url+path)
  print('startup',path,errors,flush=True)
  p.set_default_timeout(3500)
  for w,h in [(320,568),(360,640),(390,844),(412,915),(1280,900)]:
   p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(210)
   hits=js('''()=>[document.documentElement.scrollWidth-innerWidth,...[0,72].map(k=>[...document.querySelectorAll('#board .cell')].slice(k).filter(c=>{let r=c.getBoundingClientRect();return c.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}).length)]''')
   print(w,h,hits,flush=True)
   assert hits==[0,81,9],hits
  p.set_viewport_size(dict(width=320,height=568));p.wait_for_timeout(140)
  def openme():p.locator('.table .player .avatar').last.tap()
  def tier(n):p.locator('.awardPick select').select_option(str(n))
  openme()
  assert p.locator('.rewards button:enabled').count()==36
  for i in range(1,8):
   tier(i)
   assert js("document.querySelector('#salonBody').scrollWidth<=document.querySelector('#salonBody').clientWidth")
   if i==(7):
    assert p.locator('[data-face]:enabled').count()==52
   else: assert p.locator('[data-face]:enabled').count()==0
  tier(6)
  js("document.querySelector('[data-face=\"279\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
  assert js("localStorage['nihon-shogi-mine']!=='279'")
  tier(7)
  p.locator('[data-face="35"]').tap()
  p.reload(); assert js("localStorage['nihon-shogi-mine']")=='35'
  js("document.querySelector('#stageButton').click()");assert p.locator('[data-stage]').count()==30
  p.locator('[data-stage="7"]').tap();p.reload()
  assert js('document.body.dataset.theme')=='fan'
  js("document.querySelector('#bookLink').click()")
  assert p.locator('.scrollList button').count()==155
  assert js("new Set(Scroll.rows.map(x=>x.name)).size")==155
  js("document.querySelectorAll('.scrollList button').forEach(b=>b.click())")
  assert js("!localStorage.getItem('nihon-shogi-scroll-v1')")
  js("document.querySelector('#codexBook').close()")
  js('game.mode="human";render()')
  p.locator('[data-i="70"]').tap();p.locator('[data-i="66"]').tap();p.wait_for_timeout(80)
  assert js('game.moves.length===1')
  print('live',js("localStorage['nihon-shogi-scroll-v1']"),flush=True)
  assert js("document.querySelector('.boardframe .scrollArt b')?.textContent")== '四間飛車'
  js("document.querySelector('#fxCut').click()")
  assert js("!document.querySelector('.boardframe .scrollArt')&&document.getElementById('moveSeal').hidden")
  p.reload()
  assert js('!fx.cutin')
  js('game.mode="human";render()')
  js("makeMove(E.legal(game.state).find(m=>m.from===10&&m.to===14))")
  assert js("!document.querySelector('.boardframe .scrollArt')&&document.getElementById('moveSeal').hidden")
  for flag in ['assisted','practice','unrated','valid']:
   js("""flag=>{game.mode='ai';game.counted=false;game.level=1;game.assisted=flag==='assisted';game.practice=flag==='practice';game.unrated=flag==='unrated';game.rated=true;result('テスト',game.human,'テスト')}""",flag)
   assert js('ranked.length')==(1 if flag=='valid' else 0)
  p.reload()
  assert js("localStorage['nihon-shogi-best-rank']")=='1'
  for lev in range(1,13):
   js("level=>{ranked=[{level,score:1}];Salon.unlock();}",lev)
   openme()
   assert js("document.querySelector('.prize strong').textContent")==f'新作 {min(total,36+min(9,lev)*12+(36 if lev>=10 else 0)+(24 if lev>=11 else 0)+(12 if lev==12 else 0))} / {total}'
   if lev==12:
    tier(6)
    p.locator('[data-face="%s"]'%(63+total)).tap()
   else:js("document.getElementById('salon').close()")
  js("ranked=[{level:1,score:1}];Salon.unlock()")
  p.reload()
  assert js("localStorage['nihon-shogi-best-rank']")=='12'
  assert js("localStorage['nihon-shogi-mine']")==str(63+total)
  assert js("document.body.dataset.theme")=='fan'
  assert js("!fx.cutin")
  openme()
  assert js("document.querySelector('.rewards [aria-pressed=true]').dataset.face")==str(63+total)
  assert not errors,errors
  print(path,'passed',flush=True)
  p.close()
 b.close()
server.shutdown()
