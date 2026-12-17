'use strict';
const Plus=window.Plus=(()=>{
const key='nihon-shogi-extra';
let data={};
try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
if(!Array.isArray(data.records))data.records=[];
if(!Array.isArray(data.notes))data.notes=[];
const store=()=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{toast('保存容量を確認してください')}};
const name=()=>String(data.name||'あなた').slice(0,12);
const points=()=>Object.values(solvedProblems).filter(Boolean).length;
const reward=id=>id>=100&&id<136&&points()>=id-99;
const btn=(id,t)=>'<button class="outline full" id="'+id+'">'+t+'</button>';
const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
const choose=(id,label,items)=>'<label for="'+id+'">'+label+'</label><select id="'+id+'">'+items.map((t,i)=>'<option value="'+i+'">'+esc(t)+'</option>').join('')+'</select>';
const close=()=>$('modal').close();
const home=()=>document.body.classList.contains('inLobby');
const opt=['kids','dots','contrast','reduce','voice','buzz'];
const labels=['こどもモード（やさしい表示）','入門用の方向マーク','高コントラスト','動きを減らす','着手を読む（日本語の端末内音声のみ）','操作ミスで振動'];
function apply(){
 for(const k of opt)document.body.classList.toggle('plus-'+k,!!data[k]);
 document.body.style.setProperty('--sizeP',data.kids?'1.12':data.size==='小'?'0.85':data.size==='大'?'1.1':'1');
 $('coachStart').textContent='お手本5手';$('hint').textContent='最善手';$('openDetails').textContent='棋譜・設定';$('confirmMode').textContent=confirmMove?'確認 ON':'確認 OFF';
 $('learnNav').textContent=data.kids?'まなぶ':'学ぶ';
 $('undo').textContent=data.kids?'もどす':'待った';
 $('resign').textContent=data.kids?'まけました':'投了';
}
function settings(done){
 modal('プロフィールと表示','<label>名前<input id="nickname" maxlength="12" value="'+esc(name())+'"></label>'+choose('sizeP','駒の大きさ',['標準','大','小'])+opt.map((k,i)=>'<label class="toggleP"><input type="checkbox" id="opt'+k+'" '+(data[k]?'checked':'')+'>'+labels[i]+'</label>').join('')+'<p class="muted">着手の読み上げには音 ON と端末内の日本語音声が必要です。</p>'+btn('commitP','変更を保存'));
 $('sizeP').value=String(Math.max(0,['標準','大','小'].indexOf(data.size)));
 bind('commitP',()=>{
  data.name=$('nickname').value.trim()||'あなた';
  data.size=['標準','大','小'][+$('sizeP').value];
  for(const k of opt)data[k]=$('opt'+k).checked;
  store();apply();close();render();done();
  if(data.voice&&!localVoice())toast('端末内の日本語音声が見つかりません');
 });
}
function localVoice(){return window.speechSynthesis?.getVoices().find(v=>v.localService&&v.lang.startsWith('ja'))}
const plans=['おまかせ','四間飛車','矢倉','美濃囲い','穴熊','船囲い','中飛車','三間飛車'];
const lines=['','77-76 67-66 28-68',castleDefs[1][1],castleDefs[0][1],castleDefs[2][1],castleDefs[3][1],'57-56 28-58','77-76 67-66 28-78'];
const clocks=[[0,0],[600,0],[300,30],[0,30],[0,10]];
const clean=p=>({clock:clocks[p.clock]&&Number.isInteger(p.clock)?p.clock:0,plan:Number.isInteger(p.plan)&&lines[p.plan]?p.plan:0,three:p.three===true,story:Number.isInteger(p.story)&&E.ladder[p.story-1]?p.story:0,left:[0,1].map(i=>Math.max(-(clocks[p.clock]?.[1]||0),Math.min(630,Number(p.left?.[i])||0)))});
if(game.prefs)game.prefs=clean(game.prefs);
function setup(){
 $('startGame').insertAdjacentHTML('beforebegin',choose('clockP','持ち時間',['時間無制限','10分切れ負け','5分＋秒読み30秒','1手30秒','1手10秒'])+'<div id="aiPrefs">'+choose('planP','AIの序盤（指せない手から自由対局）',plans)+choose('threeP','指し方',['通常','候補から選ぶ3択練習'])+'<p class="muted">戦型指定・3択・途中のレベル変更は棋力推定の対象外です。</p></div>');
 $('mode').addEventListener('change',()=>{$('aiPrefs').hidden=$('mode').value==='human'});
 queueMicrotask(()=>{if($('aiPrefs'))$('aiPrefs').hidden=$('mode').value==='human'});
}
function options(){
 const ai=$('mode').value==='ai',clock=+$('clockP').value;
 return clean({clock,left:Array(2).fill(clocks[clock][0]),plan:ai?+$('planP').value:0,three:ai&&$('threeP').value==='1',story:+$('startGame').dataset.story});
}
let last=performance.now(),moves=null,choosing=false;
function start(){document.dispatchEvent(new Event('shogi-record-opened'));last=performance.now();moves=null}
function enabled(){return !home()&&!lesson&&review===null&&!game.result&&!document.hidden}
const index=()=>game.state.turn===1?0:1;
const seconds=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
function tick(commit=false){
 const p=game.prefs;
 if(!p?.clock||!enabled()){last=performance.now();return true}
 const t=performance.now(),elapsed=(t-last)/1000,i=index(),rem=p.left[i]-elapsed,extra=clocks[p.clock][1];
 $('fxShortcut').textContent=(rem>0?seconds(Math.ceil(rem)):'秒読 '+Math.ceil(Math.max(0,extra+rem)));
 if(rem+extra<=0){
  if($('modal').open)close();
  result(game.state.turn===1?'後手の勝ち':'先手の勝ち',-game.state.turn,'時間切れ');render();return false;
 }
 if(commit){p.left[i]=Math.max(0,rem);last=t}
 return true;
}
setInterval(()=>tick(),150);
function pause(){
 const p=game.prefs;if(p?.clock&&!lesson&&review===null&&!game.result&&!home()){
  const i=index();p.left[i]=Math.max(-clocks[p.clock][1],p.left[i]-(performance.now()-last)/1000);save()
 }
 last=performance.now();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else last=performance.now()});
function before(m){
 if(!tick(true))return false;
 moves=null;
 if(data.voice&&sound){
  const voice=localVoice();
  if(voice){
   const numbers=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];const u=new SpeechSynthesisUtterance(numbers[9-m.to%9]+'、'+numbers[Math.floor(m.to/9)+1]+['','ふ','きょう','けい','ぎん','きん','かく','ひしゃ','ぎょく','ときん','なりきょう','なりけい','なりぎん','','うま','りゅう'][m.drop||Math.abs(game.state.b[m.from])]+(m.promote?'なり':m.drop?'うち':''));
   u.voice=voice;u.lang='ja-JP';speechSynthesis.cancel();speechSynthesis.speak(u);
  }
 }
 return true;
}
const legalPlan=()=>{
 const p=game.prefs,s=game.state;
 const line=lines[p?.plan];if(!line)return;
 const earlier=game.moves.filter((_,i)=>game.states[i].turn===s.turn);
 const at=x=>s.turn===1?sq(x):80-sq(x);
 for(const [i,pair] of line.split(' ').entries()){
  const [a,b]=pair.split('-').map(at);
  const test=m=>m.from===a&&m.to===b&&!m.promote;
  if(i===earlier.length)return E.legal(s).find(test);
  if(!test(earlier[i]))return;
 }
};
function three(){return game.prefs?.three&&!lesson&&review===null&&!game.result&&game.state.turn===game.human}
function turn(){
 if(game.mode!=='ai'||lesson||review!==null||game.result||home())return false;
 if(game.state.turn===game.human){
  if(three())queueMicrotask(()=>{if(three()&&enabled()&&!busy)offer()});
  return false;
 }
 const m=legalPlan();if(!m)return false;
 stopAI();const ticket=requestId;busy=true;thinkingKind='move';render();
 setTimeout(()=>{if(ticket===requestId&&enabled()){busy=false;thinkingKind=null;makeMove(m)}},420);
 return true;
}
function offer(){
 if(!three()||busy)return;
 const s=game.state;
 const out=E.search(s,{ms:170,depth:3,level:9});
 const list=(out.candidates||[]).map(x=>x.move);
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const m of E.legal(s)){if(list.length>=3)break;if(!list.some(v=>eq(v,m)))list.push(m)}
 moves=list;
 modal('候補から一手を選ぶ','<p class="muted">「閉じる」で盤を確認できます。候補は「3択」から再表示できます。</p>'+list.map((m,i)=>btn('pick'+i,notation(s,m,true)+'　'+movePoint(s,m))).join(''));
 list.forEach((m,i)=>bind('pick'+i,()=>{close();if(s===game.state&&three()){choosing=true;try{makeMove(m)}finally{choosing=false}}}));
}
function restrict(m){if(!choosing&&three()&&!moves?.some(v=>JSON.stringify(v)===JSON.stringify(m))){offer();return true}return false}
function block(i){
 if(three()){offer();return true}
 if(data.buzz&&playable()&&!legal.some(m=>selected?m.from===selected.from&&m.to===i:m.from===i))navigator.vibrate?.(25);
 return false;
}
function paint(){
 $('newGame').textContent=three()?'3択':'対局設定';
 $('fxShortcut').textContent='演出・音';
 if(!lesson&&game.mode==='ai'){
  const player=document.querySelectorAll('.table .player')[flipped===(game.human===1)?0:1];
  player.querySelector('strong').textContent=name();
  const label=player.querySelector('span:not(.turnmark)');
  label.textContent=standing(ranked).replace('（暫定）','*');
 }
 if(data.kids){$('coachStart').textContent='おてほん';$('hint').textContent='ヒント';$('openDetails').textContent='きろく';$('confirmMode').textContent=confirmMove?'かくにん○':'かくにん×';$('newGame').textContent=three()?'3たく':'せってい'}
 if(data.dots||data.kids){
  const dirs=['','↑','↑','↖↗','↖↑↗ ↙↘','↖↑↗ ←↓→','⤢⤡','↕↔','✳','金','金','金','金','','斜＋','直＋'];
  for(const cell of $('board').children){
   const p=cell.querySelector('.piece');if(!p)continue;
   p.dataset.dir=dirs[Math.abs(display().b[cell.dataset.i])];
  }
 }
 if(!lesson&&!game.result&&review===null&&game.prefs?.clock)tick();
}
function menu(){
 modal('対局と検討',btn('againP','新しい対局')+(three()?btn('optP','3択を表示'):'')+
 (game.mode==='ai'&&!game.result&&!lesson&&review===null&&!game.prefs?.story?choose('lvP','AIレベル（変更後は棋力推定対象外）',E.ladder.map((v,i)=>'Lv.'+(i+1)+'　'+v.rank))+btn('switchP','レベルを変更して続ける'):'')+
 (lesson?'':btn('reviewP','一括解析・次の一手')+btn('memoP','局面メモ・しおり')+btn('saveP','棋譜の書き出し'))+btn('extraP','演出と音の設定'));
 bind('againP',newGameDialog);bind('optP',offer);bind('reviewP',analyze);bind('memoP',notes);bind('saveP',saveRecordDialog);
 bind('extraP',()=>{close();$('fxShortcut').click()});
 if($('lvP')){$('lvP').value=String(game.level-1);bind('switchP',()=>{stopAI();game.level=+$('lvP').value+1;game.unrated=true;save();close();render();maybeAI()})}
}
$('newGame').onclick=menu;
function story(){
 const lv=Math.min(12,1+(Number(data.story)||0));
 modal('十二人の棋士', '<p>勝てば次の相手へ。ヒント・待ったなしで挑戦。</p>'+E.ladder.map((v,i)=>'<button class="outline full" data-stage-p="'+(i+1)+'" '+(i>=lv?'disabled':'')+'>'+(i<(data.story||0)?'✓ ':'')+'第'+(i+1)+'局　'+esc(Salon.rivalName(i))+'　'+v.rank+'</button>').join(''));
 document.querySelectorAll('[data-stage-p]').forEach(b=>b.onclick=()=>{
  newGameDialog();$('mode').value='ai';$('level').value=String(+b.dataset.stageP);$('level').onchange();
  $('startGame').dataset.story=b.dataset.stageP;
  $('planP').value=$('threeP').value='0';$('startGame').click();
 });
}
function record(g){
 let type='未分類',checks=0,caps=0,prom=0,guards=0,turns=0;
 for(let i=0;i<g.moves.length;i++){
  const s=g.states[i],n=g.states[i+1],m=g.moves[i];if(s.turn!==g.human)continue;
  turns++;if(E.check(n))checks++;if(s.b[m.to])caps++;if(m.promote)prom++;if(E.check(s))guards++;
  if(i<55){const hits=Scroll.detect(E,s,n,m,g.moves.slice(0,i+1));for(const k of hits.keys())if([1,2,3].includes(Scroll.lookup.get(k)?.group))type=k}
 }
 return {type,checks,caps,prom,guards,turns};
}
function finish(win){
 if(game.mode!=='ai'||game.practice||!game.moves.length)return;
 if(game.prefs?.story&&win===game.human&&!game.assisted&&!game.usedHelp)data.story=Math.max(+data.story||0,game.prefs.story);
 const r=record(game);data.records.unshift({...r,won:win===game.human,level:game.level});data.records.length=Math.min(200,data.records.length);store();
}
function awards(){
 const rs=data.records, wins=rs.filter(r=>r.won).length;
 const title=data.story>=12?'十二人抜き':wins>=10?'勝負師':points()>=5?'詰めの達人':wins?'初陣の星':'挑戦者';
 const total=k=>rs.reduce((a,r)=>a+(Number(r[k])||0),0),n=Math.max(1,total('turns'));
 const values=[total('checks')*10/n,total('caps')*4/n,total('prom')*20/n,total('guards')*12/n,wins/Math.max(1,rs.length)];
 const point=(i,v)=>[150+Math.sin(i*1.25664)*v,125-Math.cos(i*1.25664)*v];
 const poly=(vals,fill)=>'<polygon stroke="#edc17a" fill="'+fill+'" points="'+vals.map((v,i)=>point(i,Math.min(1,v)*87).join(',')).join(' ')+'"/>';
 const types=[...new Set(rs.map(r=>r.type))];
 modal('称号・棋風','<h3>'+title+'　'+esc(standing(ranked))+'</h3><p>初勝利で初陣の星、学び5件で詰めの達人、10勝で勝負師、物語制覇で十二人抜き。</p><svg viewBox="0 0 300 248" width="100%">'+poly(values.map(()=>1),'none')+poly(values,'#48c1a777')+['王手','駒取り','成り','王手回避','勝率'].map((t,i)=>'<text text-anchor="middle" fill="#fff" x="'+point(i,111)[0]+'" y="'+(point(i,111)[1]+5)+'">'+t+'</text>').join('')+'</svg><p>更新後の直近'+rs.length+'局の傾向。自分の10手あたり王手1回、駒取り2.5回、成り0.5回、王手回避0.83回、勝率100%で外周。</p>'+types.map(t=>{const a=rs.filter(r=>r.type===t);return '<p>'+esc(t)+'　'+a.filter(r=>r.won).length+'勝 / '+a.length+'局</p>'}).join('')+'<canvas id="cert" width="900" height="600" style="width:100%"></canvas>'+btn('pngP','画像を保存'));
 const c=$('cert'),ctx=c.getContext('2d');ctx.fillStyle='#f8ebcc';ctx.fillRect(0,0,900,600);ctx.strokeStyle='#9e753a';ctx.lineWidth=6;ctx.strokeRect(26,26,848,548);ctx.textAlign='center';ctx.fillStyle='#372614';
 ['日本将棋　棋力認定証',name()+' 殿',standing(ranked),title,new Date().toLocaleDateString('ja-JP')+'　ゲーム内の推定棋力'].forEach((v,i)=>{ctx.font=[46,40,84,40,25][i]+'px serif';ctx.fillText(v,450,130+i*92,800)});
 bind('pngP',()=>c.toBlob(blob=>download(blob,'NihonShogi.png','image/png')));
}
function library(){
 $('openStats').parentElement.insertAdjacentHTML('afterend',btn('readKif','KIFを読み込む')+'<input id="kifFile" type="file" hidden>'+btn('studyGame','表示中の対局を解析・クイズ')+btn('bookmarks','局面メモ・しおり'));
 bind('readKif',()=>$('kifFile').click());bind('studyGame',analyze);bind('bookmarks',notes);
 $('kifFile').onchange=async e=>{
  try{
   const f=e.target.files[0];if(!f)return;if(f.size>1000000)throw Error('1MBまでです');
   const buf=await f.arrayBuffer();let s=new TextDecoder().decode(buf);if(s.includes('�'))s=new TextDecoder('shift_jis').decode(buf);
   const g=parseKif(s);openSavedGame(g);
   archive=[ShogiSession.compact(g),...archive].slice(0,20);localStorage.setItem('nihon-shogi-archive',JSON.stringify(archive));
  }catch(e){modal('読み込みエラー','<p>'+esc(e.message)+'</p><p>平手のKIF本譜に対応しています。</p>')}
 };
}
function parseKif(text){
 let s=E.initial(),moves=[],previous;
 for(let line of text.normalize('NFKC').split(/\r?\n/)){
  if(/^手合割\s*:(?!\s*平手)/.test(line))throw Error('平手専用です');
  if(/^変化/.test(line))break;
  const l=line.match(/^\s*(\d+)\s+(.+)/);if(!l)continue;
  const v=l[2].replace(/\s|[▲△]/g,'');if(/^(投了|中断|詰み|切れ負け|千日手|反則|持将棋|入玉勝ち)/.test(v))break;
  const a=v.match(/^(同|[1-9][一二三四五六七八九])(成銀|成桂|成香|[歩香桂銀金角飛玉王と杏圭全馬龍竜])(不成|成|打)?(\(([1-9]{2})\))?/);
  const fail=()=>{throw Error(l[1]+'手目を確認してください')};
  if(!a||+l[1]!==moves.length+1)fail();
  const to=a[1]==='同'?previous:sq(a[1][0]+(JP.indexOf(a[1][1])+1)),t=({竜:15,王:8,全:12,杏:10,圭:11})[a[2]]||E.names.indexOf(a[2]);
  const list=E.legal(s).filter(m=>m.to===to&&(m.drop||Math.abs(s.b[m.from]))===t&&!!m.promote===(a[3]==='成')&&(a[3]==='打'?m.from<0:a[5]?m.from===sq(a[5]):m.from>=0));
  if(list.length!==1)fail();moves.push(list[0]);previous=to;s=E.apply(s,list[0]);
 }
 if(!moves.length)throw Error('指し手がありません');
 return ShogiSession.restore({moves,mode:'human',human:1,level:1,started:new Date().toISOString(),unrated:true});
}
function go(i){close();document.dispatchEvent(new Event('shogi-record-opened'));if($('detailsDrawer').open)$('detailsDrawer').close();lesson=null;navigate(i)}
function notes(){
 const i=review??game.moves.length,k=game.started;
 const rows=data.notes.filter(x=>x.id===k&&x.n<=game.moves.length);
 modal('局面メモ・しおり','<p>'+i+'手目の局面。空欄でもしおりになります。</p><textarea maxlength="240" id="memoText" style="width:100%;min-height:86px">'+esc(rows.find(x=>x.n===i)?.text||'')+'</textarea>'+btn('markP','しおりを保存')+btn('delP','このしおりを削除')+rows.map((r,j)=>btn('jumpP'+j,r.n+'手目　'+esc(r.text))).join(''));
 function update(add){data.notes=data.notes.filter(x=>x.id!==k||x.n!==i);if(add)data.notes.unshift({id:k,n:i,text:$('memoText').value});data.notes.length=Math.min(300,data.notes.length);store();notes()}
 bind('markP',()=>update(true));bind('delP',()=>update(false));rows.forEach((r,j)=>bind('jumpP'+j,()=>go(r.n)));
}
async function analyze(){
 if(!game.moves.length||lesson)return modal('一括解析','棋譜を開いてから対局設定で解析してください。');
 if(!game.result){game.unrated=true;if(game.prefs?.story)game.assisted=true;save()}
 if(busy){toast('AIの応手後に解析してください');return}
 stopAI();modal('一括解析','<p id="progressP">端末内で解析中。閉じると中止します。</p>');
 const el=$('progressP'),g=game,scores=[],results=[];
 for(let i=0;i<g.states.length;i++){
  if(!el.isConnected||!$('modal').open||game!==g)return;
  const s=g.states[i],r=E.search(s,{ms:75,depth:3,level:9});
  results.push(r);scores.push(Math.max(-3000,Math.min(3000,(r.move?r.score:E.check(s)?-3000:0)*s.turn)));
  el.textContent='解析中 '+i+' / '+g.moves.length+' 手　閉じると中止';
  await new Promise(ok=>setTimeout(ok,8));
 }
 if(!el.isConnected||!$('modal').open)return;
 const rows=g.moves.map((m,i)=>({i,m,loss:Math.round((scores[i]-scores[i+1])*g.states[i].turn),r:results[i]})).filter(v=>v.r.move&&(g.mode==='human'||g.states[v.i].turn===g.human)).sort((a,b)=>b.loss-a.loss);
 const graph=scores.map((v,i)=>i*300/g.moves.length+','+(60-v/52)).join(' ');
 modal('形勢と勝負どころ','<p>上が先手優勢、下が後手優勢</p><svg viewBox="0 0 300 120" width="100%" style="background:#101b17"><path d="M0 60H300" stroke="#899"/><polyline points="'+graph+'" stroke="#ecc27b" fill="none" stroke-width="2"/></svg><p class="muted">短時間の推定。歩1枚≒100。評価低下150以上を疑問手、350以上を悪手とします。読みの揺れを含みます。</p><div id="quizP"></div>'+rows.map(({i,m,loss,r})=>btn('pos'+i,(i+1)+'手目 '+notation(g.states[i],m)+'　'+(loss>=350?'悪手':loss>=150?'疑問手':'')+' '+(loss>0?'−':'+')+Math.abs(loss)+' ／ 候補 '+notation(g.states[i],r.move))).join('')+btn('memoNext','しおりを見る'));
 bind('memoNext',notes);rows.forEach(({i})=>bind('pos'+i,()=>go(i)));
 let q=0;
 function quiz(){
  const box=$('quizP'),item=rows[q++];if(!item){box.textContent='復習終了';return}
  const {i,r}=item,s=g.states[i];
  const a=[...r.candidates];if(!a.length)a.push({move:r.move});
  for(const m of E.legal(s)){if(a.length>=3)break;if(!a.some(v=>JSON.stringify(v.move)===JSON.stringify(m)))a.push({move:m})}
  const shift=i%a.length;a.push(...a.splice(0,shift));
  box.innerHTML='<h3>次の一手　'+(i+1)+'手目</h3>'+diagram(s)+a.map(({move},j)=>btn('guess'+j,notation(s,move,true))).join('')+'<p id="answerP"></p>'+btn('nextP','次の局面');
  a.forEach(({move},j)=>bind('guess'+j,()=>{$('answerP').textContent=(JSON.stringify(move)===JSON.stringify(r.move)?'正解！':'推奨 '+notation(s,r.move)+'。')+movePoint(s,r.move)}));
  bind('nextP',quiz);
 }
 quiz();
}
function diagram(s){
 return '<div class="diagramP">'+s.b.map((p,i)=>'<button data-square="'+i+'" class="'+(p<0?'reverseP':'')+'">'+(E.names[Math.abs(p)]||'')+'</button>').join('')+'</div>'+[1,-1].map(o=>'<small>'+(o===1?'先手':'後手')+(s.turn===o?'番':'')+'　'+s.h[o].map((v,t)=>v?E.names[t]+v:'').join(' ')+'</small><br>').join('');
}
const day=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)};
const lessons=[
 ['反則','同じ筋に自分の成っていない歩があるとき、さらに歩を打てる？','打てない','打てる','二歩は反則。と金は数えません。'],
 ['入玉','相手陣に玉が入った瞬間に勝ち？','まだ勝ちではない','すぐ勝ち','このゲームの宣言勝ちには王手を受けておらず、敵陣に玉以外10枚以上、敵陣の駒と持ち駒が先手28点・後手27点以上必要です。'],
 ['千日手','盤面・持ち駒・手番が同じ局面が何回で千日手？','4回','3回','通常は引き分け。連続王手を続けた側は負けです。'],
 ['駒の価値','持将棋の点数で飛車1枚は歩何枚分？','5枚','3枚','飛車と角が5点、玉以外の小駒は1点。実戦の価値は局面で変わります。'],
 ['歩の手筋','歩を打って即詰みにしてよい？','反則','勝ち','打ち歩詰めは反則。盤上の歩を進める突き歩詰めは合法です。'],
 ...Object.keys(pieceHelp).map(t=>[E.names[t]+'の動き',E.names[t]+'の動きは？',pieceHelp[t],pieceHelp[t==='1'?2:1],pieceHelp[t]])
];
function academy(){
 const idx=day()%puzzleDefs.length;
 modal('毎日の学び',btn('dailyP','今日の1手詰め　'+puzzleDefs[idx][0])+btn('endingP','終盤道場　今日の勝ち切り')+btn('editP','自由な局面を作る')+lessons.map(([title],i)=>btn('lessonP'+i,(solvedProblems['学習'+title]?'✓ ':'')+title)).join(''));
 bind('dailyP',()=>{document.dispatchEvent(new Event('shogi-record-opened'));openPuzzle(idx)});
 bind('endingP',()=>{
  const s=E.initial(),shift=day()%7+1;
  s.b.fill(0);s.b[shift]=-8;s.b[76]=8;s.b[shift+18]=[4,5,5,4,5][day()%5];
  for(const [t,v] of [0,18,4,4,4,4,2,2].entries())if(t){s.h[-1][t]=t>=6?0:Math.floor(v/2);s.h[1][t]=v-s.h[-1][t]-Number(t===s.b[shift+18])}
  practicePosition(s);
 });
 bind('editP',editor);
 lessons.forEach(([title,q,a,b,t],i)=>bind('lessonP'+i,()=>{
  const good=(i+day())%2;
  modal(title,'<p>'+q+'</p>'+btn('aP',good?b:a)+btn('bP',good?a:b)+'<p id="replyP"></p>'+btn('learnBack','課題に戻る'));
  ['aP','bP'].forEach((id,j)=>bind(id,()=>{
   if(j===good){solvedProblems['学習'+title]=true;localStorage.setItem('nihon-shogi-learning',JSON.stringify(solvedProblems))}
   $('replyP').textContent=(j===good?'正解！ ':'もう一度。')+t;
  }));bind('learnBack',academy);
 }));
}
function editor(){
 const s=E.clone(game.state);
 let side=1,piece=1;
 function draw(){
  modal('局面エディタ','<p>置く駒を選び、マスをタップ。残りは後手の持ち駒へ。先手の持ち駒は数を指定します。</p>'+choose('colorP','配置する側',['先手','後手'])+choose('typeP','駒',E.names.map((t,i)=>i===0?'消す':t||'－'))+diagram(s)+choose('turnP','手番',['先手','後手'])+'<div class="handsP">'+[1,2,3,4,5,6,7].map(i=>'<label>'+E.names[i]+'<input type="number" min="0" max="18" id="hP'+i+'" value="'+s.h[1][i]+'"></label>').join('')+'</div>'+btn('runP','この局面から練習・検討')+btn('emptyP','盤を空にする')+'<p id="errP"></p>');
  $('colorP').value=side===1?'0':'1';$('typeP').value=String(piece);$('turnP').value=s.turn===1?'0':'1';
  function sync(){
   s.turn=+$('turnP').value?-1:1;
   for(let i=1;i<=7;i++){s.h[1][i]=+$('hP'+i).value;s.h[-1][i]=[0,18,4,4,4,4,2,2][i]-s.h[1][i]-s.b.filter(p=>p&&E.base(Math.abs(p))===i).length}
  }
  document.querySelectorAll('[data-square]').forEach(b=>b.onclick=()=>{
   piece=+$('typeP').value;side=+$('colorP').value?-1:1;
   if(piece===13)return;
   s.b[b.dataset.square]=piece*side;sync();draw();
  });
  bind('emptyP',()=>{s.b.fill(0);s.h[1].fill(0);for(let i=1;i<=7;i++)$('hP'+i).value=0;sync();draw()});
  bind('runP',()=>{
   try{sync();ShogiSession.restore({base:s,mode:'ai',moves:[],human:1,level:1});
    if(E.check({...s,turn:-s.turn})||!E.legal(s).length)throw Error('手番または王手の状態を確認してください');
    practicePosition(s)
   }catch(e){$('errP').textContent=e.message}
  });
 }
 draw();
}
document.addEventListener('click',e=>{if(e.target.closest('#academy'))academy()});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!home()&&!document.querySelector('dialog[open]')&&playable()){
  e.preventDefault();modal('指し手入力','<p>移動 7776　成り 8822+　持ち駒 P*55（歩香桂銀金角飛＝PLNSGBR）</p><input id="kbdP" maxlength="5" autocomplete="off"><p id="kbdError"></p>');
  const input=$('kbdP');input.focus();
  input.onkeydown=ev=>{
   if(ev.key!=='Enter')return;
   const value=input.value.toUpperCase();
   const m=E.legal(game.state).find(v=>((v.from<0?' PLNSGBR'[v.drop]+'*':digits(v.from))+digits(v.to)+(v.promote?'+':''))===value);
   function digits(i){return String(9-i%9)+(1+Math.floor(i/9))}
   if(!m||!playable()){$('kbdError').textContent='指せない手です';return}
   close();requestMove(m)
  }
 }
});
const board=$('board');
let dist=0,zoom=1;
const gap=e=>Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY);
board.addEventListener('touchstart',e=>{if(e.touches.length===2)dist=gap(e)/zoom},{passive:true});
board.addEventListener('touchmove',e=>{if(e.touches.length===2&&dist){e.preventDefault();zoom=Math.min(2.5,Math.max(1,gap(e)/dist));board.style.width=board.style.height=zoom*100+'%';board.parentElement.classList.toggle('lensP',zoom>1)}},{passive:false});
for(const [a,b,c] of puzzleDefs.slice()){
 for(let x=-3;x<=3;x++)if(x){
  const pieces=b.map(([v,t])=>[String(+v+x*10),t]);if(pieces.some(([v])=>v.length!==2||+v<11||+v>99))continue;
  const entry=[a+'・'+(x+4),pieces,c,'王手をかけ、すべての逃げ道をふさぎます。'];
  const s=puzzle(...entry).states[0];
  if(!puzzleDefs.some(d=>E.key(puzzle(...d).states[0])===E.key(s))&&!E.check({...s,turn:-1})&&E.legal(s).some(m=>{const n=E.apply(s,m);return E.check(n)&&!E.legal(n).length}))puzzleDefs.push(entry);
 }
}
apply();
return {startClock:()=>{last=performance.now()},pause,kids:()=>!!data.kids,clean,name,points,reward,settings,setup,options,start,before,turn,restrict,block,paint,finish,library,analyze,awards,story,parseKif,academy,editor,legalPlan};
})();
