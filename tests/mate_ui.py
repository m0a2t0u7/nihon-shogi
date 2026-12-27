"""Run from repository root with Chrome and Playwright. Click through every published line."""
import os,subprocess
import json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
srv=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 options={'executable_path':os.environ['CHROME_BIN']} if 'CHROME_BIN' in os.environ else {'channel':'chrome'}
 b=pw.chromium.launch(**options)
 for j,group in enumerate(json.loads(subprocess.check_output(['node','tests/mate_audit.cjs','--json']))):
  p=b.new_page(viewport=dict(width=390,height=820),has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{srv.server_port}')
  p.locator('#dockLearn').tap()
  p.locator('.depthGo').nth(j).tap()
  count=0
  for k,(name,lines) in enumerate(group):
   for l,line in enumerate(lines):
    result=p.evaluate("""([next,seq])=>{
     const q=s=>document.querySelector(s);
     if(next)q(next).click();
     for(let i=0;i<seq.length;i+=2){
      const m=seq[i],cell=x=>q('#board [data-i="'+x+'"]');
      (m.from<0?q('#handBottom [data-drop="'+m.drop+'"]'):cell(m.from))?.click();
      cell(m.to).click();
      const buttons=q('#moveChoice').querySelectorAll('button');
      if(buttons.length)buttons[m.promote?2:1].click();
     }
     return document.body.innerText.includes('✓ クリア')?'ok':document.body.innerText.slice(-240)
    }""",['#againPuzzle' if l else '#sameDepth' if k else '',line])
    assert result=='ok',(k,name,l,result)
    count+=1
  print(j,len(group),count,flush=True)
  assert not errors, errors
  p.context.close()
