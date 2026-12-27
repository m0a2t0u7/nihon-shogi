"""Run from the project root with Python Playwright and installed Chromium."""
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%s/' % server.server_port
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for width, height in [(320, 568), (390, 844), (540, 915), (1280, 900)]:
        mobile = width < 760
        context = browser.new_context(viewport=dict(width=width, height=height), has_touch=mobile, is_mobile=mobile)
        p = context.new_page()
        p.set_default_timeout(6000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(url)

        def tap(selector):
            target = p.locator(selector).first
            target.tap() if mobile else target.click()

        def gold(index):
            tap('#handBottom [data-drop="5"]')
            tap('#board [data-i="%d"]' % index)

        def check(pin, automatic):
            assert str(pin)+'問' in p.locator('#weakStudy').inner_text()
            assert str(automatic)+'問' in p.locator('#retryStudy').inner_text()

        assert p.evaluate("""()=>{
          const item=$('personal'), r=item.getBoundingClientRect();
          return item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }""")
        # Opening this second tab before pinning catches stale writes from another session.
        second = p.context.new_page()
        second.goto(url)
        second.locator('#dockLearn').click()
        tap('#dockLearn')
        tap('.depthGo')
        gold(31)
        tap('#saveWeak')
        expect(p.locator('#saveWeak')).to_have_attribute('aria-pressed', 'true')
        second.wait_for_function("document.querySelector('#weakStudy').innerText.includes('1問')")
        second.locator('.depthGo').first.click()
        second.locator('#handBottom [data-drop="5"]').click()
        second.locator('#board [data-i="31"]').click()
        second.close()
        tap('#againPuzzle')
        gold(13)
        assert '正解' in p.locator('#mateInfo').inner_text()
        expect(p.locator('#saveWeak')).to_have_attribute('aria-pressed', 'true')
        tap('#chooseDepth')
        check(1, 0)
        p.reload()
        tap('#dockLearn')
        check(1, 0)
        tap('#weakStudy')
        tap('[data-open-weak="0"]')
        gold(13)
        tap('#saveWeak')
        p.reload()
        tap('#dockLearn')
        check(0, 0)
        assert not errors, errors
        print(width, 'PASS save, retry, correct, reload, remove, second tab')
        p.context.close()
    browser.close()
server.shutdown()
