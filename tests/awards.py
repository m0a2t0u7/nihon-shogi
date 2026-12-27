"""Chromium interaction checks. Only temporary browser profiles are used.
Run from the repository root with Python Playwright and installed Chromium."""
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%s/' % server.server_port
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    p = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    p.set_default_timeout(5500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    p.goto(url)
    js = p.evaluate
    tap = lambda selector: p.locator(selector).first.tap()
    tap('#matchMe')
    p.locator('#mode').select_option('human')
    tap('#startGame')
    for width, height in [(320, 568), (390, 844), (540, 915), (1280, 900)]:
        p.set_viewport_size(dict(width=width, height=height))
        p.wait_for_timeout(200)
        hit_count = js("""()=>[...document.querySelectorAll('#board .cell')].filter(c=>{
          const r=c.getBoundingClientRect();
          return c.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }).length""")
        assert hit_count == 81 and js("document.documentElement.scrollWidth<=innerWidth"), (width, hit_count)
    p.set_viewport_size(dict(width=390, height=844))
    p.reload()
    tap('#pageMe')
    tap('#albumMe')
    assert p.locator('.scrollList button').count() == 155
    assert js("new Set(Scroll.rows.map(x=>x.name)).size") == 155
    js("document.querySelectorAll('.scrollList button').forEach(b=>b.click())")
    assert js("!localStorage.getItem('nihon-shogi-scroll-v1')")
    tap('#codexBook .closeLabel')
    tap('[data-page="1"]')
    tap('#roomMe')
    assert p.locator('[data-stage]').count() == 51
    js("document.querySelectorAll('[data-stage]').forEach(b=>b.click())")
    js("document.querySelector('[data-stage=\"7\"]').click()")
    tap('#useRoom')
    p.reload()
    assert js("document.body.dataset.theme") == 'fan'
    tap('#pageMe')
    tap('[data-page="1"]')
    tap('#faceMe')
    assert p.locator('[data-face]').count() == 559
    assert p.locator('[data-face]:enabled').count() == 208
    assert p.locator('[data-face="279"]').is_disabled()
    js("document.querySelector('[data-face=\"279\"]').click()")
    assert js("localStorage['nihon-shogi-mine']!=='279'")
    js("$('salon').close()")
    # Simulate consecutive certified ranks, including ranks without a separate reward.
    for rank in range(1, 28):
        actual, expected = js("""n=>{
          badges.best=n;ranked=[];Salon.unlock();
          return [+localStorage['nihon-shogi-best-rank'],
             E.ordered.slice(0,n).filter(p=>p.id<=12).length]
        }""", rank)
        assert actual == expected, (rank, actual, expected)
    js("badges.best=0; Salon.unlock()")
    assert js("localStorage['nihon-shogi-best-rank']") == '12'
    # The 24 milestone awards and 155 illustrated awards have independent rules.
    for count in [0, 1, 5, 10, 20, 49, 50, 150, 199, 200]:
        js("""n=>{stats={1:{win:n,lose:0,draw:0}};Salon.myIcon()}""", count)
        assert js("""()=>Salon.milestones.every((n,i)=>
          document.querySelector('[data-face="'+(280+i)+'"]').disabled===(Salon.played()<n))""")
        if count < 200:
            js("$('salon').close()")
    assert p.locator('[data-face]:enabled').count() == 559
    # Inspect every unlocked preview without committing a change until confirmation.
    assert js("""()=>[...document.querySelectorAll('[data-face]')].every(b=>{
      b.click();
      const x=$('facePreview');
      return !!x.querySelector('b').textContent && getComputedStyle(x.querySelector('i')).backgroundImage!=='none'
    })""")
    js("document.querySelector('[data-face=\"279\"]').click()")
    tap('#confirmFace')
    p.reload()
    assert js("localStorage['nihon-shogi-mine']") == '279'
    assert js("localStorage['nihon-shogi-best-rank']") == '12'
    assert js("document.body.dataset.theme") == 'fan'
    assert not errors, errors
    print('PASS 81 cells, 155 entries, 51 rooms, 27 promotions, 559 portraits, selection and reload')
    browser.close()
server.shutdown()
