"""Check the local atlas in Chrome. Run from the repository root."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel='chrome')
    failed = []
    for width in (320, 390, 540, 1280):
        page = chrome.new_page(viewport={'width': width, 'height': 720}, has_touch=True)
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.locator('#dockLearn').tap()
        page.locator('#catAtlas').tap()
        for group, name, phrase in [
            (0, "流れ矢倉", "左銀を中央の５七"),
            (0, "ミレニアム", "桂を７七に跳ね、"),
            (0, "金開き", "左右の金を７八と"),
            (0, "早囲い", "矢倉へ急ぐ組み順"),
            (0, "アヒル囲い", "５八玉を６八銀・"),
            (0, "冒険王", "アプリ内の呼称。"),
            (3, "アヒル戦法", "飛車を２六に浮か"),
            (3, "端角戦法", "９六歩で空けた９"),
            (3, "右玉地下鉄飛車", "アプリ内の呼称。"),
            (3, "中飛車大作戦", "アプリ内の呼称。"),
            (3, "九間飛車", "飛車を９筋に振る"),
            (3, "金上がり向かい飛車", "アプリ内の呼称。"),
            (1, '原始棒銀', '玉を初期位置'),
            (1, '早繰り銀', '教材では'),
            (2, '早石田', '８八角の利き'),
            (2, 'ダイレクト向かい飛車', '経由せず'),
            (4, '継ぎ歩', '突き捨て'),
            (4, '飛車先の歩交換', '持ち歩'),
            (0, '松尾流穴熊', '７八金が６七金'),
            (0, 'ビッグ４', '８七銀・７七銀'),
            (1, '引き飛車', '２三に歩'),
            (1, '右四間腰掛け銀', '４五へ'),
            (3, '嬉野流', '初手'),
            (3, 'パックマン', '△４四歩'),
            (3, '角頭歩戦法', '▲８六歩'),
            (3, '新石田流', '７四歩')
        ]:
            page.locator('#groupB').select_option(str(group))
            page.get_by_role('button', name=name, exact=True).tap()
            body = page.locator('#modalBody')
            assert phrase in body.inner_text(), (name, body.inner_text())
            assert body.locator('.atlasBoard .cell').count() == (81 if group < 4 else 0), name
            assert body.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth'), name
            page.locator('#backList').tap()
        rows = page.evaluate("Scroll.rows.map(r=>[r.group,r.name,r.tip,!!r.shapes])")
        assert len(rows) == 155
        failures = []
        for i, (group, name, tip, diagram) in enumerate(rows):
            page.locator('#groupB').select_option(str(group))
            page.locator(f'#info{i}').tap()
            body = page.locator('#modalBody')
            if page.locator('#modalTitle').inner_text() != name:
                failures.append((name, 'title'))
            if tip not in body.inner_text():
                failures.append((name, 'tip'))
            if body.locator('.atlasBoard .cell').count() != (81 if diagram else 0):
                failures.append((name, 'diagram'))
            if not body.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth'):
                failures.append((name, 'overflow'))
            page.locator('#backList').tap()
        print(width, '155 checked', failures, flush=True)
        assert not errors, errors
        if failures: failed.extend(failures)
        if not failures: print(width, '155 atlas entries passed', flush=True)
        page.close()
    chrome.close()
    assert not failed, failed
