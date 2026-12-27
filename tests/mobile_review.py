"""Run from repo root. Set REVIEW_URL for the deployed site, otherwise serve locally."""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
import os,sys,json,subprocess
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
url=os.getenv('REVIEW_URL')
if not url:
 srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
 Thread(target=srv.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{srv.server_port}/'
pw=sync_playwright().start()
opts={'executable_path':os.environ['CHROME_BIN']} if os.getenv('CHROME_BIN') else {'channel':'chrome'}
if os.getenv('REVIEW_URL') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
b=pw.chromium.launch(**opts)
def scan(name):
 r=p.evaluate("""()=>{const q=document.querySelector('dialog[open]')||document.body,a=[];
 if(document.documentElement.scrollWidth>innerWidth+1)a.push('document');
 for(let e of q.querySelectorAll('button,select,label,h2,h3,small,p,.atlasMini')){
 const r=e.getBoundingClientRect();if(!r.width||!r.height||e.closest('[hidden]')||e.matches('.cell')||!e.checkVisibility())continue;
 if(r.left< -1||r.right>innerWidth+1||e.clientWidth&&e.scrollWidth>e.clientWidth+2||e.clientHeight&&e.scrollHeight>e.clientHeight+2)a.push([e.id||e.className,e.innerText.slice(0,13),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight,Math.round(r.x)]);
 }return a.slice(0,6)}""")
 assert not r,(name,r)
def bottom(name):
 scan(name)
 r=p.evaluate("""()=>{let d=document.querySelector('dialog[open]');if(!d)return 'board';
 let m=d.querySelector('#modalBody,#detailsBody,.scrollList,#salonBody')||d;m.scrollTo({top:m.scrollHeight,behavior:'instant'});
 let e=[...m.querySelectorAll('button,select,input,summary')].filter(x=>x.checkVisibility()&&x.offsetWidth&&!x.disabled).pop();
 if(!e)return 'text';e.scrollIntoView({block:'end',behavior:'instant'});let r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
 return [e.id||e.innerText.slice(0,14),e.contains(t),Math.round(r.bottom),Math.round(m.getBoundingClientRect().bottom)]}""")
 assert not isinstance(r,list) or r[1],(name,r)
 print(name,r)
def close():
 if L('#codexBook').is_visible():L('#codexBook .scrollList button').last.tap();L('#codexBook .closeLabel').tap()
 if L('#salon').is_visible():L('#salon .modalhead button').first.tap()
 if L('#modal').is_visible():T('closeModal')
def match():
 scan('home');T('matchMe');T('autoMatch');scan('start');T('startGame');T('hint')
 L('#hintNextLab').wait_for(timeout=50000);scan('hint1');print('idea',L('#modalBody').inner_text()[:65]);T('hintNextLab');print('piece',L('#hintPieceLab').inner_text());T('hintNextLab');print('hint',L('#hintPanel').inner_text()[:95]);scan('hint3')
 for i in range(2):
  C(56);C(47);p.wait_for_function("document.querySelector('#boardLast').innerText.includes('2手目')",timeout=20000)
  print('AI',L('#boardLast').inner_text())
  if not i:T('undo');T('undoAccept');assert '平手' in B()
 T('resign');T('confirmResign');L('#fullReview').wait_for(timeout=12000);scan('end');T('fullReview');L('#pt1').wait_for(timeout=35000);scan('graph');T('pt1');assert '1手目' in B()
 T('reviewPrev');T('reviewNext');T('graphReturn');T('bookLab');L('#lineName').fill('検証');T('lineSave')
 p.get_by_text('検証',exact=True).tap();T('labHelp')
 for i in [56,47]:L(f'#modalBody [data-square="{i}"]').tap()
 assert '正解' in L('#modalBody').inner_text();scan('practice');T('closeModal');T('statsNav');T('openStats');scan('stats');T('closeModal');T('statsNav')
 L('#gameQuery').fill('xxxx');assert not L('.savedgame:visible').count()
 L('#gameQuery').fill('20級');scan('records');L('.savedgame').first.tap();T('openDetails');T('first');T('autoReplay');p.wait_for_timeout(3500);print('replay',L('#boardLast').inner_text());scan('drawer')
 if not L('#detailsDrawer').is_visible():T('openDetails')
 T('export')
 with p.expect_download() as dl:T('saveJSON')
 print('save',dl.value.path().stat().st_size)
 close()
 if L('#detailsDrawer').is_visible():T('closeDetails')
 T('reviewAnalyze');L('#reviewResult').wait_for(timeout=50000);bottom('review');T('replayBest');p.wait_for_timeout(900);T('reviewBack');print('return',L('#boardLast').inner_text())
def promote():
 T('matchMe');T('customMatch');L('#mode').select_option(index=1);scan('custom');T('startGame')
 for i in [56,47,24,33,64,16]:C(i)
 scan('promote');L('#moveChoice button').nth(1).tap();print(L('#boardLast').inner_text());T('undo');T('undoAccept');C(64);C(16);L('#moveChoice button').nth(2).tap();print(L('#boardLast').inner_text());assert '角成' in B()
def menus():
 T('pageMe')
 for j,keys in enumerate([['albumMe','profileRank','awardMe','shelfMe'],['faceMe','artMe','setMe','roomMe'],['soundMe','moreMe','copyMe']]):
  for key in keys:
   L('.myTabs button').nth(j).tap();T(key);p.wait_for_timeout(450);bottom(key)
   if key=='artMe':L('[id^=artPick]').last.tap();scan('preview')
   if key=='soundMe':T('demoStart');p.wait_for_timeout(350)
   if key=='moreMe':
    L('#nickname').fill('確認用');T('commitP');T('moreMe');assert L('#nickname').input_value()=='確認用'
   close()
 T('dockLearn');T('catProverb')
 for i in range(6):L('[data-pcat]').nth(i).tap();bottom('proverb'+str(i))
 T('provBack');T('catAtlas')
 for i in range(L('#groupB option').count()):
  L('#groupB').select_option(index=i);bottom('atlas'+str(i));L('#modalBody [id^=info]').last.tap();bottom('article');T('backList')
 close()
 for key in ['catCastle','catAttack','catLesson','techQuiz','readNow','myLessons']:
  T('dockLearn' if L('#dockLearn').is_visible() else 'learnNav');T(key);p.wait_for_timeout(480);bottom(key)
  if key in ('catCastle','catAttack'):
   L('[data-castle]:visible,[data-branch]:visible').last.tap();T('topicEnd');T('topicList')
  if key=='myLessons':
   T('editNew');bottom('editor');L('#posName').fill('検討用');T('storePos');p.get_by_text('検討用',exact=True).tap();T('runP');scan('trial')
  close()
def puzzles():
 T('dockLearn');scan('study')
 for j,g in enumerate(json.loads(subprocess.check_output(['node','tests/mate_audit.cjs','--json']))):
  row=L('.depthRow').nth(j);row.locator('summary').tap();scan('list'+str(j))
  row.locator('button').last.tap();print('last',L('#status').inner_text());T('chooseDepth')
  L('.depthGo').nth(j).tap()
  L('#handBottom [data-drop="'+str([5,7,4][j])+'"]').tap();C(76)
  assert '正解！' not in L('#mateInfo').inner_text()
  if j==0:T('saveWeak')
  T('againPuzzle')
  for m in g[0][1][0][::2]:
   if m['from']<0:L(f'#handBottom [data-drop="{m["drop"]}"]').tap()
   else:C(m['from'])
   C(m['to'])
   if L('#moveChoice button:visible').count():L('#moveChoice button').nth(2 if m['promote'] else 1).tap()
  assert '正解！' in L('#mateInfo').inner_text()
  assert L('#mateInfo').evaluate('(e)=>{let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
  scan('solved');T('mateInfo');scan('answer');T('closeModal');T('chooseDepth')
 T('closeModal');p.reload(wait_until='domcontentloaded',timeout=60000)
 T('pageMe');L('.myTabs button').last.tap();T('copyMe');L('#backupSave').wait_for();scan('backup')
 with p.expect_download() as d:T('backupSave')
 path=d.value.path()
 print('backup size',path.stat().st_size)
 T('closeModal');T('dockLearn');T('weakStudy');L('[data-remove-weak]').tap()
 assert '0問' in L('#weakStudy').inner_text()
 T('closeModal');T('copyMe')
 with p.expect_file_chooser() as f:T('backupLoad')
 f.value.set_files(path);L('#backupApply').wait_for();scan('restore')
 with p.expect_navigation(wait_until='domcontentloaded',timeout=60000):T('backupApply')
 T('dockLearn');T('weakStudy');assert '金で仕留める' in L('#modalBody').inner_text()
def icons():
 def enter():
  T('pageMe');L('.myTabs button').nth(1).tap();T('faceMe')
 def photo(name):
  if os.getenv('SCREEN'):p.screenshot(path='../'+name+str(w)+'.png')
 enter()
 gallery=L('#faceGallery button')
 assert gallery.count()==24
 print(L('.faceFilters>div').inner_text())
 photo('pick');scan('pick')
 gallery.nth(2).tap();T('confirmFace');chosen=L('#facePreview b').inner_text()
 L('#faceGenre').select_option('all')
 available=set(gallery.evaluate_all('es=>es.map(e=>e.dataset.face)'))
 scan('ready');gallery.last.tap()
 T('faceLocked');scan('locked');photo('locked')
 locked=set(gallery.evaluate_all('es=>es.map(e=>e.dataset.face)'))
 assert not available&locked and len(available|locked)==559
 assert L('#confirmFace').is_disabled()
 gallery.last.tap();assert L('#confirmFace').is_disabled()
 print('groups',len(available),len(locked),L('#facePreview').inner_text())
 T('faceReady');assert L('#facePreview b').inner_text()==chosen
 p.reload(wait_until='domcontentloaded',timeout=60000);enter()
 assert L('#facePreview b').inner_text()==chosen and L('#confirmFace').is_disabled()
 print('retained',chosen)
for w in [int(sys.argv[2])] if len(sys.argv)>2 else [390,540]:
 p=b.new_page(viewport=dict(width=w,height=820),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(7000)
 p.goto(url,wait_until='domcontentloaded',timeout=60000)
 L=p.locator
 T=lambda s:L('#'+s).tap()
 C=lambda n:L(f'#board [data-i="{n}"]').tap()
 B=lambda:L('body').inner_text()
 print(w,L('meta[name=application-version]').get_attribute('content'))
 globals()[sys.argv[1]]()
 assert not errors,errors
 print('PASS',sys.argv[1],w)
 p.context.close()
b.close()
pw.stop()
