'use strict';
const Plus=window.Plus=(()=>{
const key='nihon-shogi-extra';
let data={};
try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
if(!Array.isArray(data.records))data.records=[];
if(!Array.isArray(data.notes))data.notes=[];
// An unrelated change in another open tab must not undo a saved bookmark.
function syncPins(){
 const previous=JSON.parse(localStorage.getItem(key)||'{}');
 if(Array.isArray(previous?.weakPins))data.weakPins=previous.weakPins;
}
const store=(writingPins=false)=>{try{if(writingPins!==true)syncPins();localStorage.setItem(key,JSON.stringify(data));return true}catch{toast('保存容量を確認してください');return false}};
const name=()=>String(data.name||'あなた').slice(0,12);
const points=()=>Object.values(solvedProblems).filter(Boolean).length;
const target=id=>id<136?id-99:36+(id-135)*3;
const reward=id=>id>=100&&id<280&&points()>=target(id);
const btn=(id,t)=>'<button class="outline full" id="'+id+'">'+t+'</button>';
const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
const choose=(id,label,items)=>'<label for="'+id+'">'+label+'</label><select id="'+id+'">'+items.map((t,i)=>'<option value="'+i+'">'+esc(t)+'</option>').join('')+'</select>';
const close=()=>$('modal').close();
const home=()=>document.body.classList.contains('inLobby');
const opt=['kids','dots','contrast','reduce','buzz'];
const labels=['こどもモード（やさしい表示）','入門用の方向マーク','高コントラスト','動きを減らす','操作ミスで振動'];
function apply(){
 for(const k of opt)document.body.classList.toggle('plus-'+k,!!data[k]);
 document.body.style.setProperty('--sizeP',data.kids?'1.12':data.size==='小'?'0.85':data.size==='大'?'1.1':'1');
 $('coachStart').textContent='お手本5手';$('hint').textContent='最善手';$('openDetails').textContent='棋譜・設定';$('confirmMode').textContent=confirmMove?'確認 ON':'確認 OFF';
 $('learnNav').textContent=data.kids?'けいこ':'稽古';
 $('undo').textContent=data.kids?'もどす':'待った';
 $('resign').textContent=data.kids?'まけました':'投了';
}
function settings(done){
 modal('プロフィールと表示','<label>名前<input id="nickname" maxlength="12" value="'+esc(name())+'"></label>'+choose('sizeP','駒の大きさ',['標準','大','小'])+opt.map((k,i)=>({0:'<h3>遊び方</h3>',2:'<h3>見やすさ</h3>',4:'<h3>振動</h3>'}[i]||'')+'<label class="toggleP"><input type="checkbox" id="opt'+k+'" '+(data[k]?'checked':'')+'>'+labels[i]+'</label>').join('')+'<p class="muted">大きな字の略字：王/玉＝王将・玉将、と＝と金、杏＝成香、圭＝成桂、全＝成銀、馬＝龍馬、龍＝龍王。</p><p class="muted">将棋日和 v'+esc(document.querySelector('meta[name="application-version"]')?.getAttribute('content')||'2.16.2')+'</p>'+btn('commitP','変更を保存'));
 $('sizeP').value=String(Math.max(0,['標準','大','小'].indexOf(data.size)));
 bind('commitP',()=>{
  data.name=$('nickname').value.trim()||'あなた';
  data.size=['標準','大','小'][+$('sizeP').value];
  for(const k of opt)data[k]=$('opt'+k).checked;
  store();apply();close();render();done();

 });
}
function localVoice(){try{return window.speechSynthesis?.getVoices().find(v=>v.localService&&v.lang.startsWith('ja'))}catch{return null}}
const readRate=$('readRate'),readVolume=$('readVolume'),readMove=$('readMove');
readMove.checked=!!data.voice;
readRate.value=String([.8,1,1.25].includes(data.readRate)?data.readRate:1);
readVolume.value=Number.isInteger(data.readVolume)?data.readVolume:100;
function voiceStatus(){
 $('readValue').textContent=readVolume.value+'%';
 $('readStatus').textContent=localVoice()?'例：７六歩。端末の日本語音声を使います。':'日本語の端末内音声が見つかりません。技名の声は使えます。';
}
function speakMove(u,voice){
 u.voice=voice;u.lang='ja-JP';u.rate=+readRate.value;u.volume=+readVolume.value/100;
 try{speechSynthesis.cancel();speechSynthesis.speak(u)}catch{$('readStatus').textContent='端末で音声を再生できませんでした。'}
}
readMove.onchange=()=>{data.voice=readMove.checked;if(!data.voice)window.speechSynthesis?.cancel();store();voiceStatus()};
readRate.onchange=()=>{data.readRate=+readRate.value;store()};
readVolume.oninput=voiceStatus;
readVolume.onchange=()=>{data.readVolume=+readVolume.value;store()};
$('readSample').onclick=()=>{
 const voice=localVoice();
 voiceStatus();
 if(voice&&+readVolume.value)speakMove(new SpeechSynthesisUtterance('なな、ろく、ふ'),voice);
 else if(!+readVolume.value)$('readStatus').textContent='着手の音量が0%です。';
};
window.speechSynthesis?.addEventListener?.('voiceschanged',voiceStatus);
voiceStatus();
const plans=['おまかせ','四間飛車','矢倉','美濃囲い','穴熊','船囲い','中飛車','三間飛車'];
const lines=['','77-76 67-66 28-68',castleDefs[1][1],castleDefs[0][1],castleDefs[2][1],castleDefs[3][1],'57-56 28-58','77-76 67-66 28-78'];
castleDefs.push(...[["片美濃囲い","28-68 59-48 48-38 38-28 39-38","左金を囲いに使わず、３八銀と４九金で守る。"],["高美濃囲い","28-68 59-48 48-38 38-28 39-38 69-58 47-46 58-47","５八金を４七へ上げ、４六の歩と３七の地点を守る。"],["銀冠","28-68 59-48 48-38 38-28 39-38 69-58 47-46 58-47 27-26 38-27 49-38","２七銀を３八金で支える。高美濃とは銀の位置が違う。"],["銀冠穴熊","28-68 59-48 48-38 38-28 39-38 69-58 47-46 58-47 27-26 38-27 49-38 17-16 19-18 28-19 38-28 47-48 48-38","銀冠から玉を隅へ移す。教材は振り飛車側の例。"],["木村美濃","28-68 59-48 48-38 38-28 39-38 17-16 47-46 38-47 49-38","３八金と４七銀で前方を支える。"],["金美濃","28-58 59-48 48-38 39-48 38-28 49-38 17-16","玉の隣に３八金、中央寄りに４八銀を置く。"],["左美濃","77-76 88-77 79-78 49-58 59-68 68-79 79-88","居飛車で玉を左辺の美濃に収める。"],["天守閣美濃","77-76 39-48 57-56 59-68 68-78 48-57 49-58 97-96 87-86 78-87 79-78","８八角の上に玉を置き、角筋から外す。"],["四枚美濃","77-76 39-48 57-56 59-68 68-78 48-57 49-58 97-96 87-86 78-87 79-78 57-66 88-79 66-77 67-66 58-67","天守閣美濃から７七銀と６七金を加える。"],["ダイヤモンド美濃","28-68 59-48 48-38 38-28 39-38 69-58 17-16 67-66 79-78 78-67 67-56 47-46 56-47","３八銀・４七銀・５八金・４九金がひし形に並ぶ。"],["坊主美濃","27-26 26-25 69-78","２筋の自分の歩がない形。玉頭の弱さに注意。"],["銀矢倉","77-76 79-68 67-66 69-78 68-77 57-56 39-48 48-57 57-68 68-67 88-79 79-68 59-69 69-79 79-88","金の代わりに銀を使い、斜めの利きを生かす。"],["片矢倉","77-76 79-68 67-66 68-77 49-58 58-67 69-68 59-69 69-78","玉を七八に置き、角の打ち込みを警戒する。"],["総矢倉","77-76 79-68 67-66 69-78 68-77 49-58 58-67 88-79 79-68 59-69 69-79 79-88 57-56 39-48 48-57","右銀も中央の守備に回す厚い矢倉。"],["矢倉穴熊","77-76 79-68 67-66 69-78 68-77 49-58 58-67 88-79 79-68 59-69 69-79 79-88 97-96 99-98 88-99 77-88","矢倉の上部の厚みを残して玉を隅へ移す。"],["カニ囲い","79-68 69-78 49-58 59-69","金銀を横に並べて矢倉への足場を作る。"],["雁木","77-76 67-66 79-68 68-67 69-78 57-56 39-48 48-57 49-58","二枚の銀を並べて中央を押さえる。"],["金無双","28-78 59-48 48-38 39-28 49-48 69-58","二枚の金を並べる相振り飛車の守り。"],["中住まい","59-58 69-78 49-38","玉を一段上げて左右の金を広げる。"],["中原囲い","77-76 69-78 39-48 59-69 49-59","６九玉と５九金を下段に置き、７八金と４八銀で支える。"],["エルモ囲い","77-76 27-26 39-48 57-56 59-68 68-78 26-25 48-57 97-96 79-68 69-79 49-59","７八玉の下を７九金、横を６八銀で守る。"],["居飛車穴熊","77-76 88-77 59-68 68-78 78-88 99-98 88-99 79-88 69-78","９八香で隅を空け、９九玉を８八銀と７八金で守る。"],["向かい飛車","77-76 88-77 28-88","先手の飛車を８八に振る。後手が８二飛なら、両者の飛車が８筋に並ぶ。"],["棒銀","27-26 26-25 39-38 38-27 27-26","飛車先に銀を進めて突破を狙う。"],["早繰り銀","37-36 39-38 38-37 37-46","４六銀と３六歩で３五歩の仕掛けを狙う。教材では銀を３七から進める。"],["腰掛け銀","47-46 39-48 48-47 47-56","５七歩のすぐ前に５六銀を置き、４五と６五の両方に利かせる。"],["袖飛車","37-36 28-38","飛車を三筋に移し、歩の前進を支える。"],["右四間飛車","47-46 28-48","四筋に飛車を回して一点突破を狙う。"],["石田流","77-76 76-75 28-78 78-76 97-96 88-97 89-77","７五歩の後ろに７六飛を置き、７七桂で８五と６五を狙う。"],["ゴキゲン中飛車","57-56 28-58 77-76 56-55","角道を開け中央の位を取る積極策。"],["嬉野流","79-68 88-79 57-56 68-57","初手▲６八銀で７九を空け、７七歩を動かさずに角を引く。"],["早石田","77-76 76-75 28-78","７五歩で７筋の位を取り、８八角の利きを通したまま７八飛と振る。"],["地下鉄飛車","17-16 19-18 37-36 29-37 28-29 29-19","下段を通して飛車を端へ送る。"],["四間飛車","77-76 67-66 28-68 79-78 78-67","六筋に飛車を振り、相手の攻めを受けて反撃する。"],["三間飛車","77-76 67-66 28-78 79-68 68-67","七筋から角と飛車を連携させる。"],["中飛車","57-56 28-58 79-68 68-57","中央の五筋に飛車を据える。"],["原始棒銀","27-26 26-25 39-38 38-27 27-26 26-15","囲いを後回しにして銀を急いで繰り出す。"]]);
for(const [label,line] of castleDefs.slice(4))if(!plans.includes(label)){plans.push(label);lines.push(line)}
const clocks=[[0,0],[600,0],[300,30],[0,30],[0,10]];
const clean=p=>({clock:clocks[p.clock]&&Number.isInteger(p.clock)?p.clock:0,plan:Number.isInteger(p.plan)&&lines[p.plan]?p.plan:0,three:p.three===true,story:Number.isInteger(p.story)&&p.story>=1&&p.story<=36?p.story:0,left:[0,1].map(i=>Math.max(-(clocks[p.clock]?.[1]||0),Math.min(630,Number(p.left?.[i])||0)))});
if(game.prefs)game.prefs=clean(game.prefs);
function setup(){
 $('startGame').insertAdjacentHTML('beforebegin',choose('clockP','持ち時間',['時間無制限','10分切れ負け','5分＋秒読み30秒','1手30秒','1手10秒'])+'<div id="aiPrefs">'+choose('planP','AIの戦法・囲い',plans)+choose('threeP','指し方',['通常','候補から選ぶ3択練習'])+'<p class="muted">戦型指定・3択・途中の段級位変更は棋力推定の対象外です。</p></div>');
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
 const t=performance.now(),elapsed=Math.max(0,(t-last)/1000),i=index(),rem=p.left[i]-elapsed,extra=clocks[p.clock][1];
 const disp=rem>0?seconds(Math.ceil(rem)):(extra>0?'秒読 '+Math.ceil(Math.max(0,extra+rem)):'0:00');
 if($('fxShortcut')&&$('fxShortcut').textContent!==disp)$('fxShortcut').textContent=disp;
 if(rem+extra<=0){
  p.left[i]=0;
  if($('modal').open)close();
  result(game.state.turn===1?'後手の勝ち':'先手の勝ち',-game.state.turn,'時間切れ負け');
  if($('fxShortcut'))$('fxShortcut').textContent='時間切れ';
  render();return false;
 }
 if(commit){p.left[i]=Math.max(0,rem);last=t}
 return true;
}
let clockTimer;
function clockPulse(){
 clearTimeout(clockTimer);
 if(game.prefs?.clock&&enabled()){
  if(tick())clockTimer=setTimeout(clockPulse,150);
 }
}
clockPulse();
function pause(){
 const p=game.prefs;if(p?.clock&&!lesson&&review===null&&!game.result&&!home()){
  const i=index();p.left[i]=Math.max(-clocks[p.clock][1],p.left[i]-(performance.now()-last)/1000);save()
 }
 last=performance.now();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{last=performance.now();clockPulse()}});
function before(m){
 if(!tick(true))return false;
 moves=null;
 if(data.voice&&sound){
  const voice=localVoice();
  if(voice){
   const numbers=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];const u=new SpeechSynthesisUtterance(numbers[9-m.to%9]+'、'+numbers[Math.floor(m.to/9)+1]+['','ふ','きょう','けい','ぎん','きん','かく','ひしゃ','ぎょく','ときん','なりきょう','なりけい','なりぎん','','うま','りゅう'][m.drop||Math.abs(game.state.b[m.from])]+(m.promote?'なり':m.drop?'うち':''));
   speakMove(u,voice);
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
 const origin=game.state;
 function replyWhenVisible(){
  if(ticket!==requestId||game.state!==origin)return;
  if(document.hidden){
   document.addEventListener('visibilitychange',replyWhenVisible,{once:true});
   return
  }
  busy=false;thinkingKind=null;
  if(enabled()&&game.state.turn!==game.human)makeMove(m)
 }
 setTimeout(replyWhenVisible,420);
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
 $('fxShortcut').textContent='サウンド';
 if(!lesson&&game.mode==='ai'){
  const player=document.querySelectorAll('.table .player')[flipped===(game.human===1)?0:1];
  player.querySelector('strong').textContent=name();
  const label=player.querySelector('span:not(.turnmark)');
  label.title=standing(ranked);
  label.textContent=!ranked.length?'未対局':label.title.replace('（暫定）','*').replace('データ不足','不足').replace('（初勝利から推定）','');
 }
 if(data.kids){$('coachStart').textContent='おてほん';$('hint').textContent='ヒント';$('openDetails').textContent='きろく';$('confirmMode').textContent=confirmMove?'かくにん○':'かくにん×';$('newGame').textContent=three()?'3たく':'せってい'}
 if(data.dots||data.kids||extras.easy){
  const dirs=['','↑','↑','↖↗','↖↑↗ ↙↘','↖↑↗ ←↓→','⤢⤡','↕↔','✳','金','金','金','金','','斜＋','直＋'];
  for(const cell of $('board').children){
   const p=cell.querySelector('.piece');if(!p)continue;
   p.dataset.dir=dirs[Math.abs((lesson?.feedback?.n||display()).b[cell.dataset.i])];
  }
 }
 if(!lesson&&!game.result&&review===null&&game.prefs?.clock)clockPulse();
}
function menu(){
 modal('対局と検討',btn('againP','新しい対局')+(three()?btn('optP','3択を表示'):'')+
 (game.mode==='ai'&&!game.result&&!lesson&&review===null&&!game.prefs?.story?choose('lvP','AIの段級位（変更後は棋力推定対象外）',E.ordered.map((v,i)=>v.rank))+btn('switchP','段級位を変更して続ける'):'')+
 (lesson?'':btn('reviewP','一括解析・次の一手')+btn('memoP','局面メモ・しおり')+btn('saveP','棋譜の書き出し'))+btn('extraP','演出と音の設定'));
 bind('againP',newGameDialog);bind('optP',offer);bind('reviewP',analyze);bind('memoP',notes);bind('saveP',saveRecordDialog);
 bind('extraP',()=>{close();$('fxShortcut').click()});
 if($('lvP')){$('lvP').value=String(E.lv(game.level)-1);bind('switchP',()=>{stopAI();game.level=E.orderIds[+$('lvP').value];game.unrated=true;save();close();render();maybeAI()})}
}
$('newGame').onclick=menu;
 const stages=Array.from({length:36},(_,i)=>({lv:i<12?i+1:i<24?5+Math.floor((i-12)*7/11):7+Math.floor((i-24)*5/11),plan:i<12?0:i<24?[3,8,9,10,11,12,13,2,4,5,20,21][i-12]:[1,7,6,30,31,32,33,34,35,36,37,38][i-24]}));
function nextStage(){
 const n=game.prefs?.story;
 return n&&n<36&&data.story>=n&&game.result?.winner===game.human&&!game.assisted&&!game.usedHelp&&game.moves.length?stages[n]:null;
}
function story(){
 const cleared=Number(data.story)||0;

 const chapters=[['第1〜12局','相手を選んで対局しましょう。'],['第13〜24局','囲いが完成する前に攻めるか、弱点を探すか。'],['第25〜36局','相手の得意戦法を受け切ろう。']];
 modal('AI連戦　'+cleared+' / 36','<p>ヒント・待ったなしの勝利で次の局へ。相手は指定の序盤を優先します。</p>'+chapters.map(([title,intro],c)=>'<details '+(Math.min(2,Math.floor(cleared/12))===c?'open':'')+'><summary style="padding:15px 0">'+title+'</summary><p>'+intro+'</p>'+stages.slice(c*12,c*12+12).map(({lv,plan},j)=>{
 const n=c*12+j+1;
 return '<button class="outline full" data-stage-p="'+n+'" '+(n>cleared+1?'disabled':'')+'>'+(n<=cleared?'✓ ':'')+n+'　'+esc(Salon.rivalName(lv-1))+' ・ '+E.ladder[lv-1].rank+(plan?'　'+plans[plan]:'')+'</button>'
 }).join('')+'</details>').join(''));
 document.querySelectorAll('[data-stage-p]').forEach(b=>b.onclick=()=>{
  const n=+b.dataset.stageP,{lv,plan}=stages[n-1];
  if(n>cleared+1)return;
  newGameDialog();$('mode').value='ai';$('level').value=String(lv);$('level').onchange();
  $('startGame').dataset.story=n;
  $('planP').value=String(plan);$('threeP').value='0';$('startGame').click();
 });
}
function record(g){
 let type='未分類',checks=0,caps=0,prom=0,guards=0,turns=0;
 for(let i=0;i<g.moves.length;i++){
  const s=g.states[i],n=g.states[i+1],m=g.moves[i];if(s.turn!==g.human)continue;
  turns++;if(E.check(n))checks++;if(s.b[m.to])caps++;if(m.promote)prom++;if(E.check(s))guards++;
  if(i<55){const hits=Scroll.detect(E,s,n,m,g.moves.slice(0,i+1),g.states[i-1]);for(const k of hits.keys())if([1,2,3].includes(Scroll.lookup.get(k)?.group))type=k}
 }
 return {type,checks,caps,prom,guards,turns};
}
function finish(win){
 trackRival(win);
 if(game.mode!=='ai'||game.practice||game.base||!game.moves.length)return;
 if(game.prefs?.story&&win===game.human&&!game.assisted&&!game.usedHelp)data.story=Math.max(+data.story||0,game.prefs.story);
 store();
}
function awards(){
 const rows=ranked, wins=rows.filter(r=>r.score===1).length;
 const rs=rows.filter(r=>r.detail&&typeof r.detail.type==='string'&&['turns','caps','checks','prom','guards'].every(k=>Number.isSafeInteger(r.detail[k])&&r.detail[k]>=0)).map(r=>r.detail);
 const title=wins>=10?'勝負師':wins?'初陣の星':'挑戦者';
 const extra=data.story>=36?'峰の覇者':data.story>=24?'城攻めの達人':data.story>=12?'十二人抜き':'';
 const total=k=>rs.reduce((a,r)=>a+r[k],0),n=Math.max(1,total('turns'));
 const values=[total('checks')*10/n,total('caps')*4/n,total('prom')*20/n,total('guards')*12/n,wins/Math.max(1,rows.length)];
 const point=(i,v)=>[150+Math.sin(i*1.25664)*v,125-Math.cos(i*1.25664)*v];
 const poly=(vals,fill)=>'<polygon stroke="#edc17a" fill="'+fill+'" points="'+vals.map((v,i)=>point(i,Math.min(1,v)*87).join(',')).join(' ')+'"/>';
 const groups=new Map();
 for(const r of rows){
  const key=rs.includes(r.detail)?r.detail.type:'詳細なし（旧記録）';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(r);
 }
 const status=!rows.length?'データ不足':rows.length<5?'暫定':'';
 const graph=rs.length!==rows.length||!total('turns')?'<p>グラフはデータ不足です。詳細あり '+rs.length+' / '+rows.length+'局。欠けた記録はゼロとして扱いません。</p>':
 '<svg viewBox="0 0 300 248" width="100%">'+poly(values.map(()=>1),'none')+poly(values,'#48c1a777')+['王手','駒取り','成り','王手回避','勝率'].map((t,i)=>'<text text-anchor="middle" fill="#fff" x="'+point(i,111)[0]+'" y="'+(point(i,111)[1]+5)+'">'+t+'</text>').join('')+'</svg><p>自分の10手あたり王手1回、駒取り2.5回、成り0.5回、王手回避0.83回、勝率100%で外周。</p>';
 modal('称号・棋風',progressLab()+'<h3>'+title+'　'+esc(standing(rows))+'</h3><p>推定対象 '+rows.length+'局　'+wins+'勝　'+status+'</p><p>直近30局までの推定対象AI戦。待った・ヒント・解析・お手本の使用局、練習、AI連戦などは除外。対象内で初勝利は初陣の星、10勝で勝負師。</p>'+graph+
 '<h3>戦法別</h3>'+([...groups].map(([k,a])=>'<p>'+esc(k)+'　'+a.filter(r=>r.score===1).length+'勝 / '+a.length+'局'+(a.length<5?'（暫定）':'')+'</p>').join('')||'<p>データ不足</p>')+
 '<h3>学習・AI連戦の実績</h3><p>'+([points()>=5?'詰めの達人':'',extra].filter(Boolean).join('・')||'未獲得')+'</p><canvas id="cert" width="900" height="600" style="width:100%"></canvas>'+btn('pngP','画像を保存'));
 const c=$('cert'),ctx=c.getContext('2d');ctx.fillStyle='#f8ebcc';ctx.fillRect(0,0,900,600);ctx.strokeStyle='#9e753a';ctx.lineWidth=6;ctx.strokeRect(26,26,848,548);ctx.textAlign='center';ctx.fillStyle='#372614';
 ['将棋日和　棋力認定証',name()+' 殿',standing(ranked),title,new Date().toLocaleDateString('ja-JP')+'　ゲーム内の推定棋力'].forEach((v,i)=>{ctx.font=[46,40,84,40,25][i]+'px serif';ctx.fillText(v,450,130+i*92,800)});
 bind('pngP',()=>c.toBlob(async blob=>toast(fileMessage(await download(blob,'NihonShogi.png','image/png')))));
}
function library(){
 $('openStats').parentElement.insertAdjacentHTML('afterend',btn('readKif','KIFを読み込む')+'<input id="kifFile" type="file" hidden>'+btn('studyGame','表示中の対局を解析・クイズ')+btn('bookmarks','局面メモ・しおり'));
 $('bookmarks').after(Object.assign(document.createElement('button'),{id:'saveOpeningLab',className:'outline full',textContent:'今の棋譜を定跡に登録',onclick:()=>saveLine(game)}));
 bind('readKif',()=>$('kifFile').click());bind('studyGame',analyze);bind('bookmarks',notes);
 $('kifFile').onchange=async e=>{
  try{
   const f=e.target.files[0];if(!f)return;if(f.size>1000000)throw Error('1MBまでです');
   const buf=await f.arrayBuffer();let s=new TextDecoder().decode(buf);if(s.includes('�'))s=new TextDecoder('shift_jis').decode(buf);
   const g=parseKif(s);openSavedGame(g);
   archive=[ShogiSession.compact(g),...archive];localStorage.setItem('nihon-shogi-archive',JSON.stringify(archive));
  }catch(e){modal('読み込みエラー','<p>'+esc(e.message)+'</p><p>平手のKIF本譜に対応しています。</p>')}
 };
}
function parseKif(text){
 let s=E.initial(),moves=[],previous,ending;
 for(let line of text.normalize('NFKC').split(/\r?\n/)){
  if(/^手合割\s*:(?!\s*平手)/.test(line))throw Error('平手専用です');
  if(/^変化/.test(line))break;
  const l=line.match(/^\s*(\d+)\s+(.+)/);if(!l)continue;
  const v=l[2].replace(/\s|[▲△]/g,'');const end=v.match(/^(投了|中断|詰み|切れ負け|千日手|反則負け|反則勝ち|持将棋|入玉勝ち)/);
  if(end){if(+l[1]!==moves.length+1)throw Error('終局手数を確認してください');ending=end[1];break}
  const a=v.match(/^(同|[1-9][一二三四五六七八九])(成銀|成桂|成香|[歩香桂銀金角飛玉王と杏圭全馬龍竜])(不成|成|打)?(\(([1-9]{2})\))?/);
  const fail=()=>{throw Error(l[1]+'手目を確認してください')};
  if(!a||+l[1]!==moves.length+1)fail();
  const to=a[1]==='同'?previous:sq(a[1][0]+(JP.indexOf(a[1][1])+1)),t=({竜:15,王:8,全:12,杏:10,圭:11})[a[2]]||E.names.indexOf(a[2]);
  const list=E.legal(s).filter(m=>m.to===to&&(m.drop||Math.abs(s.b[m.from]))===t&&!!m.promote===(a[3]==='成')&&(a[3]==='打'?m.from<0:a[5]?m.from===sq(a[5]):m.from>=0));
  if(list.length!==1)fail();moves.push(list[0]);previous=to;s=E.apply(s,list[0]);
 }
 if(!moves.length)throw Error('指し手がありません');
 let result=null;
 if(ending&&ending!=='中断'){
  const draw=ending==='千日手'||ending==='持将棋';
  const winner=draw?0:ending.endsWith('勝ち')?s.turn:-s.turn;
  const text=draw?ending+'・引き分け':(winner===1?'先手':'後手')+'の勝ち';
  result={text,reason:ending+'（KIFの記録）',winner}
 }
 return ShogiSession.restore({moves,result,mode:'human',human:1,level:1,started:new Date().toISOString(),unrated:true});
}
function go(i){close();document.dispatchEvent(new Event('shogi-record-opened'));if($('detailsDrawer').open)$('detailsDrawer').close();lesson=null;navigate(i)}
function notes(){
 const i=review??game.moves.length,k=game.started;
 const rows=data.notes.filter(x=>x.id===k&&x.n<=game.moves.length);
 modal('局面メモ・しおり','<p>'+i+'手目の局面。空欄でもしおりになります。</p><textarea maxlength="240" id="memoText" style="width:100%;min-height:86px">'+esc(rows.find(x=>x.n===i)?.text||'')+'</textarea>'+btn('markP','しおりを保存')+btn('delP','このしおりを削除')+rows.map((r,j)=>btn('jumpP'+j,r.n+'手目　'+esc(r.text))).join(''));
 function update(add){data.notes=data.notes.filter(x=>x.id!==k||x.n!==i);if(add)data.notes.unshift({id:k,n:i,text:$('memoText').value});data.notes.length=Math.min(300,data.notes.length);store();toast(add?'しおりを保存しました':'しおりを削除しました');notes()}
 bind('markP',()=>update(true));bind('delP',()=>{if(!rows.some(x=>x.n===i))return toast('この手目にしおりはありません');if(typeof confirm==='function'&&!confirm(i+'手目のしおりを削除しますか？'))return;update(false)});rows.forEach((r,j)=>bind('jumpP'+j,()=>go(r.n)));
}
const finalReviews=new WeakMap();
function trend(g,scores){
 const n=g.moves.length,flags=[],xy=[],points=[];
 for(let i=0;i<=n;i++){
  const x=5+90*i/n,y=50-scores[i]/80;
  xy.push(x+','+y);
  const loss=i?Math.round((scores[i-1]-scores[i])*g.states[i-1].turn):0;
  const mark=loss>=350?'×':loss>=150?'?':'';
  const label=i?i+'手目 '+notation(g.states[i-1],g.moves[i-1]):'初期局面';
  if(mark)flags.push('<button data-flag="'+i+'">'+mark+' '+label+'　'+(loss>=350?'悪手':'疑問手')+' −'+loss+'</button>');
  points.push('<button type="button" id="pt'+i+'" data-ply="'+i+'" aria-label="'+label+' 評価 '+scores[i]+'" style="left:'+x+'%;top:'+y+'%"><b class="'+(mark==='×'?'loss':mark?'warn':'')+'">'+mark+'</b><small>'+i+'</small></button>');
 }
 const overview=n<=6?'':'<svg id="overview" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 50H100" stroke="#809488" vector-effect="non-scaling-stroke"/><polyline points="'+xy.join(' ')+'" stroke="#ffce86" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
 return '<section id="trend"><strong>先手優勢 ↑　↓ 後手優勢</strong><p>点を押すとその手の直後へ移動します。'+(overview?'上は全体、下は横にスクロールできます。':'')+'</p>'+overview+'<div class="plotScroll"><div class="plot" style="min-width:'+Math.max(300,n*44+48)+'px"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 50H100" stroke="#809488" vector-effect="non-scaling-stroke"/><polyline points="'+xy.join(' ')+'" stroke="#edcb87" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>'+points.join('')+'</div></div><p>× 悪手　? 疑問手　／　数字は手数</p><p>先手から見た評価　'+(review??n)+'手目　'+(scores[review??n]>0?'+':'')+scores[review??n]+'</p><div class="flags">'+(flags.join('')||'該当する手はありません')+'</div></section>';
}
async function analyze(){
 if(!game.moves.length||lesson)return modal('一括解析','棋譜を開いてから対局設定で解析してください。');
 if(!game.result){game.unrated=true;if(game.prefs?.story)game.assisted=true;save()}
 if(busy){toast('AIの応手後に解析してください');return}
 stopAI();modal('一括解析','<p id="progressP">端末内で解析中。閉じると中止します。</p>');
 const el=$('progressP'),g=game,cached=g.result&&finalReviews.get(g),scores=cached?.scores||[],results=cached?.results||[];
 for(let i=scores.length;i<g.states.length;i++){
  if(!el.isConnected||!$('modal').open||game!==g)return;
  const s=g.states[i],r=E.search(s,{ms:260,depth:3,level:22,study:true});
  results.push(r);scores.push(Math.max(-3000,Math.min(3000,(r.move?r.score:E.check(s)?-3000:0)*s.turn)));
  el.textContent='解析中 '+i+' / '+g.moves.length+' 手　閉じると中止';
  await new Promise(ok=>setTimeout(ok,8));
 }
 if(!el.isConnected||!$('modal').open)return;
 if(game!==g)return;
 if(g.result)finalReviews.set(g,{scores,results});
 const lastCand={1:'',[-1]:''},reasonByPly={};
 for(let i=0;i<g.moves.length;i++){
  const st=g.states[i],r=results[i],mv=r?.move;
  if(!mv)continue;
  const key=mv.from+':'+mv.to+':'+(mv.drop||0)+':'+(mv.promote?1:0);
  const notes=[];
  if(lastCand[st.turn]===key)notes.push('前と同じ候補：未対応の有力手・継続');
  if((r.depth||0)<2)notes.push((r.depth||1)+'手読み：時間上限のため浅い読み');
  reasonByPly[i]=notes.join('／');
  lastCand[st.turn]=key;
 }
 const avgDepth=results.length?(results.reduce((a,r)=>a+(r.depth||0),0)/results.length).toFixed(1):'0';
 const rows=g.moves.map((m,i)=>({i,m,loss:Math.round((scores[i]-scores[i+1])*g.states[i].turn),r:results[i],why:reasonByPly[i]||''})).filter(v=>v.r.move&&(g.mode==='human'||g.states[v.i].turn===g.human)).sort((a,b)=>b.loss-a.loss);
 const graph=scores.map((v,i)=>i*300/g.moves.length+','+(60-v/52)).join(' ');
 modal('形勢と勝負どころ',(g.result?trend(g,scores):'<p>上が先手優勢、下が後手優勢</p><svg viewBox="0 0 300 120" width="100%" style="background:#101b17"><path d="M0 60H300" stroke="#899"/><polyline points="'+graph+'" stroke="#ecc27b" fill="none" stroke-width="2"/></svg>')+'<p class="muted">平均 '+avgDepth+'手読み・歩1枚≒100。評価低下150以上を疑問手、350以上を悪手とします。同じ候補が続く場合は理由を表示します。</p><div id="quizP"></div>'+rows.map(({i,m,loss,r,why})=>btn('pos'+i,(i+1)+'手目 '+notation(g.states[i],m)+'　'+(loss>=350?'悪手':loss>=150?'疑問手':'')+' '+(loss>0?'−':'+')+Math.abs(loss)+' ／ 候補 '+notation(g.states[i],r.move)+(why?' <small>（'+why+'）</small>':''))).join('')+btn('memoNext','しおりを見る'));
 if(g.result){
  $('modalBody').scrollTop=0;
  const keyMove=rows.find(v=>v.loss>=150&&notation(g.states[v.i],v.m)!==notation(g.states[v.i],v.r.move));
  if(keyMove){
   const {i,r,m,loss}=keyMove,st=g.states[i],next=g.states[i+1],reply=g.moves[i+1];
   const cause=reply&&next.b[reply.to]?'直後に'+E.names[Math.abs(next.b[reply.to])]+'を取られました。':reply&&E.check(g.states[i+2])?'直後に王手を受けました。':'候補手との違いを盤上で比較しましょう。';
   const finish=g.result.winner!==0&&g.mode==='ai'&&g.result.winner!==g.human?'敗局の振り返り　'+esc(g.result.reason)+'<br>':'';
   const alt=r.pv?.[1],altText=alt?'　相手の応手例 '+notation(E.apply(st,r.move),alt):'';
   $('modalBody').insertAdjacentHTML('afterbegin','<section class="hy">'+finish+'<h3>見直したい一手　'+(i+1)+'手目</h3><p>'+notation(st,m)+' で評価が約 '+loss+' 低下。'+cause+'</p><p>代わりの候補　'+notation(st,r.move)+altText+"　"+movePoint(st,r.move)+'</p><small>短時間の解析による目安です。</small>'+btn('retryHy','指す前の局面を見る')+'</section>');
   bind('retryHy',()=>go(i));
  }else $('modalBody').insertAdjacentHTML('afterbegin','<p>今回の解析では評価が150以上下がり、別の候補がある手はありません。</p>');
  coachReview(g,rows,scores,go);
  $('trend').onclick=e=>{
   const b=e.target.closest('button');
   if(b)go(Number(b.dataset.ply??b.dataset.flag));
   else if(e.target.closest('#overview')){
    const r=$('overview').getBoundingClientRect();
    go(Math.max(0,Math.min(g.moves.length,Math.round(((e.clientX-r.left)/r.width-.05)*g.moves.length/.9))));
   }
  };
  if(review!==null){
   const pt=$('pt'+review);
   if(pt){pt.setAttribute('aria-current','step');pt.parentNode.parentNode.scrollLeft=pt.offsetLeft-pt.parentNode.parentNode.clientWidth/2}
  }
 }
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
const lessons=[...[["棒銀を受ける","相手の銀が端に出た。最初に数えるのは？","突破点に利く駒の数","自分が動かした駒の数","端歩を取られた後の香と飛車の利きまで数えます。"],["四間飛車に備える","相手の飛車がこちらの4筋を狙う。何を確認する？","4筋の歩を交換された後の侵入口","反対側の香の位置だけ","飛車が成れる空間を残さないように金銀の利きを確認します。"],["石田流の受け","浮き飛車の横利きを止めるには？","飛車と目標の間に駒を置く","飛車の後ろに歩を打つ","間に置いた駒を取られても取り返せるか確認しましょう。"],["矢倉の弱点","矢倉の金をはがされそう。優先して調べるのは？","玉の斜め前への打ち込み","相手の持ち時間だけ","金が動いた後の空きマスに角や銀が利いていないか確認します。"],["美濃の端攻め","端に香と桂が集まった。どこに逃げ道を作る？","中央側","相手の香の正面","端から遠ざかる退路を確保し、桂の利きも外します。"],["穴熊の守り","隅の玉を守る銀を動かす前に何を確認する？","空いた入口への王手","飛車の初期位置","隅は逃げ道が少なく、入口に金を打たれると危険です。"],["両取りを受ける","二枚を同時に狙われた。両方守れる可能性があるのは？","一方を逃げながら他方に利かせる","必ず安い駒を捨てる","両取りをかけた駒自体を取れるかも確認します。"],["両王手","同時に二枚から王手。合駒だけでしのげる？","しのげない","しのげる","玉を動かし、二枚の利きから同時に外します。"],["桂の王手","桂の王手を間に駒を置いて防げる？","防げない","防げる","跳び越える桂に合駒は効きません。取るか逃げます。"],["飛車の王手","遠くからの飛車の王手を止める方法は？","間に駒を打つ","飛車と玉の線の外に歩を打つ","合駒を取られた後の王手まで読みます。"],["角の王手","斜めに離れた角の王手。どこに合駒する？","角と玉を結ぶ斜線上","角と同じ筋ならどこでも","隣接した角の王手には合駒できません。"],["底歩","金の真後ろに歩を打って支えるのは？","底歩","垂れ歩","最下段から前へ利かせます。二歩には注意。"],["退路の確保","玉の逃げ道を自分の駒がふさぐ。何を検討する？","安全なうちに退路を開ける","常に玉の周りを全て埋める","退路に相手の長い利きが通っていないか確認します。"],["と金の受け","迫ると金を取ると自分の持ち駒は？","歩","金","成り駒は元の駒に戻ります。安い駒で早めに受けるのが理想です。"],["王手飛車取り","王手と飛車取りが同時に来た。最優先は？","王手を解く","飛車だけ逃がす","飛車を動かして王手も防げる手がないか探しましょう。"],["香の田楽刺し","一直線に金と銀が並ぶ。香を打たれる前の備えは？","片方を別の筋へ動かす","同じ筋に高い駒を重ねる","串刺しを避けるには狙われる駒を一直線に並べないこと。"],["割り打ちの銀","横に一マス空けて金が二枚。警戒する持ち駒は？","銀","香","二枚の金の間の一段ずれた地点に銀を打ち込まれる筋を見ます。"],["歩切れ","持ち歩がないときに使えない受け方は？","歩を打つ合駒","盤上の銀を動かす合駒","持ち駒がなくても盤上の駒を動かす移動合があります。"],["早逃げ","次に詰めろが予想される。王手の前に玉を動かしてよい？","よい","王手を待つ必要がある","一手早く危険な場所から離れると相手の狙いを消せます。"],["駒のひも","守りの銀が浮いているとは？","味方の駒が銀の位置に利いていない","銀が成った","銀を取られたとき取り返せるように、金などで支えましょう。"]],
 ['反則','同じ筋に自分の成っていない歩があるとき、さらに歩を打てる？','打てない','打てる','二歩は反則。と金は数えません。'],
 ['入玉','相手陣に玉が入った瞬間に勝ち？','まだ勝ちではない','すぐ勝ち','このゲームの宣言勝ちには王手を受けておらず、敵陣に玉以外10枚以上、敵陣の駒と持ち駒が先手28点・後手27点以上必要です。'],
 ['千日手','盤面・持ち駒・手番が同じ局面が何回で千日手？','4回','3回','通常は引き分け。連続王手を続けた側は負けです。'],
 ['駒の価値','持将棋の点数で飛車1枚は歩何枚分？','5枚','3枚','飛車と角が5点、玉以外の小駒は1点。実戦の価値は局面で変わります。'],
 ['歩の手筋','歩を打って即詰みにしてよい？','反則','勝ち','打ち歩詰めは反則。盤上の歩を進める突き歩詰めは合法です。'],
 ...Object.keys(pieceHelp).map(t=>[E.names[t]+'の動き',E.names[t]+'の動きは？',pieceHelp[t],pieceHelp[t==='1'?2:1],pieceHelp[t]])
];
function academy(mode="end"){
 const t=todaySet(),idx=t.left[0]??t.list[0];
 const endPool=[...practiceIds[3],...practiceIds[5]].map(i=>puzzleDefs[i]);
 const endPick=endPool[day()%endPool.length];
 modal(mode==='end'?'終盤練習':'ルール・基本',(mode==='end'?btn('dailyP','今日の'+(puzzleDefs[idx][4]?.length||1)+'手詰め　'+puzzleDefs[idx][0])+btn('endingP','終盤道場　'+endPick[0]+'（局面練習）')+btn('editP','自由な局面を作る'):lessons.map(([title],i)=>({0:'<h3>受けの考え方　20問</h3>',20:'<h3>ルールと手筋</h3>',25:'<h3>駒の動き</h3>'}[i]||'')+btn('lessonP'+i,(solvedProblems['学習'+title]?'✓ ':'')+title)).join(''))+btn('backHub','稽古に戻る'));
 bind('backHub',studyHub);
 bind('dailyP',()=>{document.dispatchEvent(new Event('shogi-record-opened'));openPuzzle(idx)});
 bind('endingP',()=>{
  const s=puzzle(...endPick).states[0];
  s.b[76]=8;
  practicePosition(s,'終盤道場　'+endPick[0]+'（局面練習）');
 });
 bind('editP',()=>editor());
 lessons.forEach(([title,q,a,b,t],i)=>bind('lessonP'+i,()=>{
  const good=Math.floor(Math.random()*2);
  modal(title,'<p>'+q+'</p>'+btn('aP',good?b:a)+btn('bP',good?a:b)+'<p id="replyP"></p>'+btn('learnBack','課題に戻る'));
  ['aP','bP'].forEach((id,j)=>bind(id,()=>{
   if(j===good){solvedProblems['学習'+title]=true;localStorage.setItem('nihon-shogi-learning',JSON.stringify(solvedProblems))}
   $('replyP').textContent=(j===good?'正解！ ':'もう一度。')+t;
  }));bind('learnBack',()=>academy('basic'));
 }));
}
const studioKey='nihon-shogi-workbook';
let bookData={positions:[],lines:[],mates:[],rivals:{},titles:[]};
try{Object.assign(bookData,JSON.parse(localStorage.getItem(studioKey)||'{}'))}catch{}
function saveBook(){
 try{localStorage.setItem(studioKey,JSON.stringify(bookData));return true}
 catch{toast('空き容量が足りません。保存できませんでした');return false}
}
function addPage(group,item){
 const list=bookData[group];
 if(list.length>=40){toast('40件まで保存できます。不要な項目を削除してください');return false}
 list.unshift(item);if(saveBook())return true;
 list.shift();return false
}
const isSame=(a,b)=>a&&b&&a.from===b.from&&a.to===b.to&&!!a.promote===!!b.promote&&(a.drop||0)===(b.drop||0);
function mateChoices(s){
 return E.legal(s).filter(m=>{const n=E.apply(s,m);return E.check(n)&&!E.legal(n).length})
}
async function findMisses(g,status){
 const found=[];
 for(let i=0;i<g.moves.length;i++){
  if(!status.isConnected||!$('modal').open)return;
  const s=g.states[i];
  if(g.mode==='ai'&&s.turn!==g.human)continue;
  const mates=mateChoices(s);
  if(mates.length===1&&!isSame(mates[0],g.moves[i])){
   const k=E.key(s);
   if(![...bookData.mates,...found].some(x=>E.key(x.base)===k))found.push({name:dateLabel(g)+'・'+(i+1)+'手目',base:E.clone(s),moves:mates});
  }
  status.textContent='詰みを検証中　'+(i+1)+' / '+g.moves.length;
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 const room=Math.max(0,40-bookData.mates.length),items=found.slice(0,room);
 bookData.mates.unshift(...items);
 if(items.length&&!saveBook()){bookData.mates.splice(0,items.length);status.textContent='保存できませんでした';return}
 status.textContent='新しい一手詰め '+items.length+'問を保存。別解がある局面と登録済みの局面は除外。'+(found.length>room?'保存枠がいっぱいです。':'');
}
function dateLabel(g){
 const d=new Date(g.started);
 return Number.isFinite(+d)?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):'日付なし'
}
function workbook(){
 const section=(key,title,info)=>'<h3>'+title+'　'+bookData[key].length+'件</h3><small>'+info+'</small>'+bookData[key].map((x,i)=>'<div class="hySet"><button data-pagekey="'+key+'" data-pageindex="'+i+'">'+esc(x.name)+'</button><button data-remove="'+key+'" data-index="'+i+'">削除</button></div>').join('');
 modal('自分の教材','<div class="hy">'+btn('editNew','局面を作る')+btn('addLine','今の棋譜を定跡に登録')+section('mates','実戦からの一手詰め','終局後の「一局の評価グラフ」で見逃した詰みを探せます。')+section('lines','自分の定跡帳','棋譜の冒頭から好きな手数まで登録し、盤上で手順を練習。')+section('positions','保存した局面','開いて編集、またはAIと練習。')+'</div>');
 bind('editNew',()=>editor());
 bind('addLine',()=>saveLine(game));
 document.querySelectorAll('[data-pagekey]').forEach(b=>b.onclick=()=>{
  const key=b.dataset.pagekey,item=bookData[key][+b.dataset.pageindex];
  if(key==='positions')editor(item.base);else rehearse(item,key==='mates')
 });
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
  if(b.textContent==='削除'){b.textContent='削除確定';return}
  const list=bookData[b.dataset.remove],i=+b.dataset.index,item=list.splice(i,1)[0];
  if(!saveBook())list.splice(i,0,item);workbook()
 });
}
function saveLine(g){
 if(!g.moves.length){toast('棋譜を開いてから登録してください');return}
 const max=Math.min(120,g.moves.length);
 modal('定跡に登録','<label>名前<input id="lineName" maxlength="32" value="'+dateLabel(g)+' の手順"></label><label>初手から何手目まで<input id="lineEnd" type="number" min="1" max="'+max+'" value="'+Math.min(max,review||16)+'"></label><p>この棋譜は最大 '+max+' 手まで登録できます。</p>'+btn('lineSave','登録する'));
 bind('lineSave',()=>{
  const n=+$('lineEnd').value;
  if(!Number.isInteger(n)||n<1||n>max){toast('手数を確認してください');return}
  if(addPage('lines',{name:$('lineName').value.trim()||'定跡',base:E.clone(g.states[0]),moves:g.moves.slice(0,n)}))workbook()
 })
}
function rehearse(item,mate){
 let s=E.clone(item.base),i=0,choice=null;
 if(mate){const answers=mateChoices(s);if(answers.length!==1||!isSame(answers[0],item.moves[0])){toast('正解を再確認できませんでした');return}}
 function draw(){
  const m=item.moves[i],hand=s.h[s.turn];
  modal(mate?'実戦の一手詰め':'手順を練習','<div class="lessonLab"><b>'+esc(item.name)+'</b><p id="labFeedback" role="status">'+(!m?'正解！　最後まで指せました。':(s.turn===1?'先手':'後手')+'の番　'+(i+1)+' / '+item.moves.length+' 手')+'</p>'+diagram(s)+'<div class="labHands">'+(m?hand.map((n,t)=>n?'<button data-handpiece="'+t+'">'+E.names[t]+' × '+n+'</button>':'').join(''):'')+'</div><div id="promoteLab"></div>'+(m?btn('labHelp','次の手を見る'):btn('againLab','もう一度'))+btn('myPages','教材一覧に戻る')+'</div>');
  bind('myPages',workbook);bind('againLab',()=>rehearse(item,mate));
  if(!m)return;
  const feedback=$('labFeedback');
  bind('labHelp',()=>feedback.textContent=notation(s,m));
  function pick(button,c){
   document.querySelectorAll('.lessonLab .picked').forEach(x=>x.classList.remove('picked'));
   button.classList.add('picked');choice=c;$('promoteLab').replaceChildren();feedback.textContent='移動先を選んでください'
  }
  function check(answer){
   const tried=mate?E.apply(s,answer):null;
   if(!isSame(answer,m)&&!(tried&&E.check(tried)&&!E.legal(tried).length)){feedback.textContent=mate?'詰みません。もう一度考えましょう。':'登録した手順とは違います。もう一度。';return}
   s=E.apply(s,answer);i++;choice=null;draw()
  }
  document.querySelectorAll('[data-handpiece]').forEach(b=>b.onclick=()=>pick(b,{from:-1,drop:+b.dataset.handpiece}));
  document.querySelectorAll('.lessonLab [data-square]').forEach(b=>b.onclick=()=>{
   const to=+b.dataset.square;
   if(s.b[to]*s.turn>0)return pick(b,{from:to});
   if(!choice){feedback.textContent='動かす駒を選んでください';return}
   const opts=E.legal(s).filter(v=>v.to===to&&v.from===choice.from&&(v.drop||0)===(choice.drop||0));
   $('promoteLab').replaceChildren();
   if(!opts.length){feedback.textContent='そこには指せません';return}
   if(opts.length===1)return check(opts[0]);
   opts.forEach(v=>{const b=document.createElement('button');b.textContent=v.promote?'成る':'成らない';b.onclick=()=>check(v);$('promoteLab').append(b)})
  })
 }
 draw()
}
function coachReview(g,rows,scores,go){
 const best=rows.filter(x=>isSame(x.m,x.r.move)).sort((a,b)=>b.r.depth-a.r.depth)[0];
 const weak=rows.find(x=>x.loss>=150&&!isSame(x.m,x.r.move));
 const key=weak?.i??Math.max(0,g.moves.length-(g.mode==='ai'&&g.states.at(-2).turn!==g.human?2:1));
 const moments=[];
 if(best)moments.push([best.i,'推奨手と一致']);
 for(let i=0;i<g.moves.length;i++)if(scores[i]*scores[i+1]<0&&Math.abs(scores[i]-scores[i+1])>=150)moments.push([i,'優勢が交代']);
 for(const r of rows.filter(r=>r.loss>=350).slice(0,3))moments.push([r.i,'悪手候補']);
 const summary=best?(best.i+1)+'手目の'+notation(g.states[best.i],best.m)+'はAIの推奨手と一致。'+movePoint(g.states[best.i],best.m):'今回は推奨手と一致した手がありません。';
 $('modalBody').insertAdjacentHTML('afterbegin','<section class="hy" id="teacherLab"><h3>AI師匠の振り返り</h3><p>'+summary+'</p><p>'+(weak?'次は'+(weak.i+1)+'手目を指し直してみましょう。':'大きな評価低下は見つかりませんでした。')+'</p>'+btn('replayLab','もしも対局　'+(key+1)+'手目から')+btn('missLab','見逃した一手詰めを探す')+'<p role="status" id="missState"></p>'+btn('workLab','自分の教材を開く')+btn('bookLab','この棋譜を定跡に登録')+'<details><summary>対局ハイライト　'+moments.length+'件</summary>'+moments.map(([i,label])=>'<button class="outline full" data-jumpmove="'+i+'">'+label+'　'+(i+1)+'手目 '+notation(g.states[i],g.moves[i])+'</button>').join('')+'</details></section>');
 bind('replayLab',()=>practicePosition(g.states[key],'もしも対局'));
 bind('workLab',workbook);bind('bookLab',()=>saveLine(g));
 bind('missLab',async()=>{const b=$('missLab');b.disabled=true;try{await findMisses(g,$('missState'))}finally{b.disabled=false}});
 document.querySelectorAll('[data-jumpmove]').forEach(b=>b.onclick=()=>go(+b.dataset.jumpmove+1))
}
function progressLab(){
 const metrics=['攻め','受け','終盤','駒取り','成り'];
 const details=ranked.filter(x=>x.detail?.turns>0);
 const late=details.filter(x=>x.detail.turns>=30);
 const sum=k=>details.reduce((n,r)=>n+(+r.detail[k]||0),0);
 const turns=sum('turns')||1;
 const values=[sum('checks')/turns,sum('guards')/turns,late.length?late.filter(r=>r.score===1).length/late.length:0,sum('caps')/turns,sum('prom')/turns].map(v=>Math.min(1,v));
 const point=(k,f)=>[156+Math.sin(k*2*Math.PI/5)*f*88,124-Math.cos(k*2*Math.PI/5)*f*88];
 const poly=v=>metrics.map((_,k)=>point(k,typeof v==='number'?v:v[k]).join(',')).join(' ');
 const rivals=Object.entries(stats).filter(([id,r])=>E.ladder[id-1]&&r.win+r.lose+r.draw>0).sort((a,b)=>E.lv(+a[0])-E.lv(+b[0]));
 const wins=rivals.reduce((n,[,r])=>n+r.win,0);
 const titles=[['初陣',rivals.length>0,'AIと対局'],['常勝への一歩',wins>=5,'AIに5勝'],['詰みの探究者',bookData.mates.length>0,'実戦の詰みを保存'],['研究家',bookData.lines.length>=3,'定跡を3件登録'],['挑戦者',rivals.length>=5,'5段階のAIと対局'],['三連の星',Object.values(bookData.rivals).some(r=>r.best>=3),'同じ級のAIに3連勝']];
 for(const [name,on] of titles)if(on&&!bookData.titles.includes(name))bookData.titles.push(name);
 saveBook();
 return '<section class="hy"><h3>棋風レーダー</h3>'+(details.length?'<svg viewBox="0 0 312 244" aria-label="棋風の割合">'+[1,.75,.5,.25].map(f=>'<polygon points="'+poly(f)+'" fill="none" stroke="#709084"/>').join('')+'<polygon points="'+poly(values.map(v=>Math.sqrt(v)))+'" fill="#4edaba66" stroke="#f7d681" stroke-width="3"/>'+metrics.map((m,k)=>{const [x,y]=point(k,1.22);return '<text x="'+x+'" y="'+y+'" fill="white" font-size="13" text-anchor="middle">'+m+' '+(k===2&&!late.length?'—':Math.round(values[k]*100)+'%')+'</text>'}).join('')+'</svg><small>推定対象のうち記録のある'+details.length+'局。攻めは王手、受けは王手への対応、駒取り・成りは各着手の割合。終盤は自分が30手以上指した局の勝率。小さい値を見やすく拡大した傾向図です。</small>':'記録のあるAI対局で表示します。')+
 '<h3>ライバル別の戦績</h3>'+rivals.map(([id,r])=>{const run=bookData.rivals[id];return '<p>'+esc(Salon.rivalNameFor(+id))+'　'+rankName(+id)+'<br>'+r.win+'勝 '+r.lose+'敗 '+r.draw+'分　連勝 '+(run?.now||0)+' / 最高 '+(run?.best||0)+'</p>'}).join('')+'<small>連勝は更新後の通常AI対局で集計します。</small><h3>称号コレクション</h3><div class="hyMedals">'+titles.map(([t,,rule])=>'<span class="'+(bookData.titles.includes(t)?'won':'')+'">'+(bookData.titles.includes(t)?'★ ':'☆ ')+t+' · '+rule+'</span>').join('')+'</div></section>'
}
function trackRival(win){
 if(game.counted||game.mode!=='ai'||game.practice||game.base||!game.moves.length)return;
 const r=bookData.rivals[game.level]||{now:0,best:0};
 r.now=win===game.human?r.now+1:0;r.best=Math.max(r.best,r.now);
 bookData.rivals[game.level]=r;saveBook()
}
function searchGames(list){
 const buttons=[...document.querySelectorAll('.savedgame[data-saved]')];
 const filters=document.createElement('div');filters.className='hy';
 filters.innerHTML='<label>棋譜検索<input id="gameQuery" type="search" placeholder="相手・級・戦法・日付"></label><label>結果<select id="gameOutcome"><option value="">すべて</option><option>勝ち</option><option>負け</option><option>引き分け</option><option>途中</option></select></label><small id="gameCount" role="status"></small>';
 $('modalBody').prepend(filters);
 const rows=list.map(g=>({who:g.mode==='ai'?Salon.rivalNameFor(g.level)+' '+rankName(g.level):'ふたり対局',date:dateLabel(g),out:!g.result?'途中':!g.result.winner?'引き分け':g.result.winner===g.human?'勝ち':'負け',names:''}));
 function filter(){
  const q=$('gameQuery').value.normalize('NFKC').trim().toLowerCase().replaceAll('/','-'),out=$('gameOutcome').value;
  let shown=0;
  buttons.forEach(b=>{const r=rows[+b.dataset.saved],ok=(!out||out===r.out)&&[r.who,r.names,r.date,r.out].join(' ').toLowerCase().includes(q);
   b.hidden=!ok;if(ok)shown++});
  $('gameCount').textContent=shown+' / '+rows.length+'局　日付は年-月-日。ふたり対局は先手基準。'
 }
 $('gameQuery').oninput=filter;$('gameOutcome').onchange=filter;filter();
 let idx=0;
 function scan(){
  if(!filters.isConnected||idx>=list.length)return;
  const g=list[idx],names=new Set();let prior,s=g.base?E.clone(g.base):E.initial();
  try{for(let i=0;i<Math.min(55,g.moves.length);i++){
   const m=g.moves[i],next=E.apply(s,m);
   for(const k of Scroll.detect(E,s,next,m,g.moves.slice(0,i+1),prior).keys())if(Scroll.lookup.get(k)?.group<=3)names.add(k);
   prior=s;s=next
  }}catch{}
  const row=rows[idx];row.names=[...names].join(' ');
  const b=buttons.find(b=>+b.dataset.saved===idx);
  if(b){const caption=document.createElement('small');caption.textContent=row.who+' '+row.date+' '+row.names;b.querySelector('strong')?.after(caption)}
  idx++;filter();setTimeout(scan,10)
 }
 scan()
}

function editor(source){
 const s=E.clone(source?.b?source:game.state);
 let title='';
 let side=1,piece=1;
 function draw(){
  modal('局面エディタ','<p>置く駒を選び、マスをタップ。残りは後手の持ち駒へ。先手の持ち駒は数を指定します。</p>'+choose('colorP','配置する側',['先手','後手'])+choose('typeP','駒',E.names.map((t,i)=>i===0?'消す':t||'－'))+diagram(s)+choose('turnP','手番',['先手','後手'])+'<div class="handsP">'+[1,2,3,4,5,6,7].map(i=>'<label>'+E.names[i]+'<input type="number" min="0" max="18" id="hP'+i+'" value="'+s.h[1][i]+'"></label>').join('')+'</div>'+btn('runP','この局面から練習・検討')+'<label>局面名<input id="posName" maxlength="32" value="'+esc(title)+'"></label>'+btn('storePos','局面を保存')+btn('posList','自分の教材を開く')+btn('emptyP','盤を空にする')+'<p id="errP"></p>');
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
  $('posName').oninput=e=>title=e.target.value;
  bind('posList',workbook);
  bind('storePos',()=>{
   try{sync();ShogiSession.restore({base:s,mode:'ai',moves:[],human:1,level:1});
    if(E.check({...s,turn:-s.turn})||!E.legal(s).length)throw Error('手番か玉の位置を確認してください');
    if(addPage('positions',{base:E.clone(s),name:title.trim()||'研究局面 '+(bookData.positions.length+1)}))workbook()
   }catch(e){$('errP').textContent=e.message}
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
const attacks={"向かい飛車": ["先手の飛車を８八に振る。後手が８二飛なら、両者の飛車が８筋に並ぶ。", ["7776", "3334", "6766", "8384", "8877", "8485", "2888"]], "棒銀": ["飛車先に銀を進めて突破を狙う。", ["2726", "8384", "2625", "8485", "3938", "3334", "3827", "2233", "2726"]], "早繰り銀": ["４六銀と３六歩で３五歩の仕掛けを狙う。教材では銀を３七から進める。", ["2726", "8384", "7776", "3334", "3736", "4344", "3938", "3132", "3837", "3243", "3746"]], "腰掛け銀": ["５七歩のすぐ前に５六銀を置き、４五と６五の両方に利かせる。", ["7776", "3334", "2726", "4344", "4746", "8384", "3948", "7162", "4847", "5142", "4756"]], "袖飛車": ["飛車を三筋に移し、歩の前進を支える。", ["7776", "3334", "6766", "8384", "3736", "7162", "2838"]], "右四間飛車": ["四筋に飛車を回して一点突破を狙う。", ["7776", "3334", "4746", "4344", "3948", "3132", "4847", "3243", "4756", "5142", "2848"]], "石田流": ["７五歩の後ろに７六飛を置き、７七桂で８五と６五を狙う。", ["7776", "3334", "7675", "4344", "2878", "8384", "7876", "8485", "9796", "5142", "8897", "4232", "8977"]], "ゴキゲン中飛車": ["角道を開け中央の位を取る積極策。", ["5756", "3334", "2858", "8384", "7776", "4344", "5655"]], "嬉野流": ["初手▲６八銀で７九を空け、７七歩を動かさずに角を引く。", ["7968", "3334", "8879"]], "早石田": ["７五歩で７筋の位を取り、８八角の利きを通したまま７八飛と振る。", ["7776", "3334", "7675", "8384", "2878"]], "地下鉄飛車": ["下段を通して飛車を端へ送る。", ["1716", "3334", "1615", "1314", "1918", "8384", "3736", "8485", "2937", "5142", "2829", "4232", "2919"]], "四間飛車": ["六筋に飛車を振り、相手の攻めを受けて反撃する。", ["7776", "3334", "6766", "8384", "2868"]], "三間飛車": ["七筋から角と飛車を連携させる。", ["7776", "3334", "6766", "8384", "2878"]], "中飛車": ["中央の五筋に飛車を据える。", ["5756", "3334", "2858"]], "原始棒銀": ["囲いを後回しにして銀を急いで繰り出す。", ["2726", "8384", "2625", "8485", "3938", "3334", "3827", "2233", "2726", "7162", "2615"]]};
function example(i){
 const [title,seq,tip]=castleDefs[i];
 const exchange=title==='坊主美濃';
 if(!attacks[title]&&!exchange)return {...castle(title,seq,tip),demo:true,topic:i};
 const [aim,line]=exchange?[tip,["2726", "8384", "2625", "8485", "6978", "4132", "2524", "2324", "2824", "P*23", "2426", "7172", "3938", "1314", "1716", "3334", "7776", "8586", "8786", "8286", "P*87", "8682", "5948", "6364", "4839", "7263", "3928"]]:[tip,attacks[title][1]],states=[E.initial()],moves=[],notes=['局面例。'+aim];
 for(const token of line){
  const s=states.at(-1),m=E.legal(s).find(v=>(token.startsWith('P*')?v.from<0&&v.drop===1:v.from===sq(token.slice(0,2)))&&v.to===sq(token.slice(2))&&!v.promote);
  if(!m)throw Error(title+' '+token);
  moves.push(m);states.push(E.apply(s,m));
  notes.push((s.turn===1?'▲':'△')+notation(s,m)+'　'+aim);
 }
 return {kind:'castle',demo:true,branch:!exchange,topic:i,title,states,moves,index:0,notes};
}
function branchChoice(i){
 lastTopic=i;
 const line=example(i);
 const options=line.states.map((s,k)=>s.turn===1?
  '<option value="'+k+'">'+(k?k+'手目の後　△'+notation(line.states[k-1],line.moves[k-1]):'初期局面')+'</option>':'').join('');
 modal(line.title+'・分岐練習','<p>'+esc(castleDefs[i][2])+'</p><p>あなたは先手です。後手番の局面からは直前の先手番に戻ります。どの合法手からでも続けられます。相手は毎回局面を読みます。別の手は「待った」で試せます。</p>'+
 '<label for="branchStart">開始局面</label><select id="branchStart">'+options+'</select>'+
 '<label for="branchRank">相手の強さ</label><select id="branchRank">'+E.ordered.map(r=>'<option value="'+r.id+'">'+r.rank+'</option>').join('')+'</select>'+
 '<p>練習は成績に含みません。進行中の対局は棋譜に残ります。</p><button class="primary full" id="beginPractice">この局面から指す</button>'+btn('watchOpening','形まで再生')+btn('backBranch','稽古に戻る'));
 $('branchStart').value=String(line.moves.length-line.moves.length%2);
 $('branchRank').value=String(game.level);
 bind('beginPractice',()=>startPractice(E.clone(line.states[+$('branchStart').value]),1,+$('branchRank').value));
 bind('watchOpening',()=>watchTopic(i));
 bind('backBranch',studyHub);
}
let lastTopic=-1;
function watchTopic(i,final=false){
 const line=example(i);
 stopAutoplay();stopAI();coach=null;lastTopic=i;lesson=line;
 selected=null;hintLine=null;hintMarks=[];flipped=false;close();
 if(final)lesson.index=lesson.moves.length;
 render();if(!final)startAutoplay();
}
function topicBar(){
 const bar=$('topicBar'),i=lesson?.topic;
 const practice=lesson?.kind==='puzzle';
 let strip=$('puzzleStrip');
 if(!strip){
  strip=document.createElement('div');strip.id='puzzleStrip';
  strip.innerHTML='<button id="chooseDepth">問題一覧</button><button id="againPuzzle">もう一度</button><button id="sameDepth"></button>';
  bar.after(strip);
 }
 strip.hidden=!practice;
 if(practice){
  const depth=lesson.depth,idx=lesson.problemIndex;
  $('sameDepth').textContent=lesson.course?'次の実戦形 ›':'次の'+depth+'手詰め ›';
  $('sameDepth').onclick=()=>nextPuzzle(true);
  const change=lesson.solved&&lesson.variations?.length>1;
  $('againPuzzle').textContent=change?'別の応手':'もう一度';
  $('againPuzzle').onclick=()=>{if(lesson.feedback&&!lesson.solved){delete lesson.feedback;render()}else openPuzzle(idx,{drill:lesson.drill,course:lesson.course,variation:lesson.variation+(change?1:0)})};
  $('chooseDepth').onclick=()=>{
   studyHub();
   const b=$('modalBody').querySelector('[data-puzzle="'+idx+'"].learncard');
   if(b){b.closest('details').open=true;b.setAttribute('aria-current','true');requestAnimationFrame(()=>b.scrollIntoView({block:'center'}))}
  };
 }
 bar.hidden=!Number.isInteger(i);
 $('playDock').classList.toggle('learning',practice||!bar.hidden);
 if(bar.hidden){$('boardLast').title='';return}
 const item=castleDefs[i];
 $('topicPrev').disabled=i===0;$('topicNext').disabled=i===castleDefs.length-1;
 $('topicPrev').onclick=()=>watchTopic(i-1);
 $('topicNext').onclick=()=>watchTopic(i+1);
 $('topicList').onclick=()=>studyHub();
 const end=lesson.index===lesson.moves.length;
 $('topicEnd').textContent=end?'解説':'形を見る';
 $('topicEnd').onclick=()=>{
  stopAutoplay();
  if(!end){navigate(lesson.moves.length);return}
  const shape=Scroll.lookup.get(item[0]).shapes.find(a=>a.every(([v,p])=>lesson.states.at(-1).b[sq(String(v))]===p));
  const key=shape?.filter(([,p])=>p>0).map(([v,p])=>coord(sq(String(v)))+E.names[Math.abs(p)]).join('・')||'';
  modal(item[0],'<p>'+esc(item[2])+'</p><p>先手の目印　'+esc(key)+'</p><p>'+(i===14?'歩交換を含む配置例。末尾5手は資料の補足例です。':lesson.branch?'双方の着手例です。分岐では先手番から別の手も試せます。':'後手の着手を省いた組み方の例です。')+'</p>'+btn('resumeTopic','盤に戻る')+btn('nextTopicInfo','次の教材へ'));
  bind('resumeTopic',close);$('nextTopicInfo').disabled=i===castleDefs.length-1;bind('nextTopicInfo',()=>watchTopic(i+1));
 };
 $(flipped?'selfName':'opponentName').textContent=lesson.branch||i===14?'後手の例':'手順省略';
 $(flipped?'opponentName':'selfName').textContent=lesson.branch?'戦法の例':'囲いの例';
 $('boardLast').title=item[2];
 if(lesson.index===lesson.moves.length)$('boardLast').textContent='配置例 · '+notation(lesson.states.at(-2),lesson.moves.at(-1));
}
function studyHub(){
 if(Number.isInteger(lesson?.topic))stopAutoplay();
 const section=(label,body)=>'<details><summary style="padding:14px 4px;color:inherit;cursor:pointer">'+label+'</summary><div class="choicegrid">'+body+'</div></details>';
 const catalog=[1,3,5].map(d=>{
  const group=practiceIds[d].map(i=>({c:puzzleDefs[i],i}));
  const cleared=group.filter(({c})=>solvedProblems[c[0]]).length;
  const todo=group.find(({c})=>!solvedProblems[c[0]])||group[0];
  return '<div class="depthRow"><button class="depthGo" data-puzzle="'+todo.i+'"><span><strong>'+d+'手詰め</strong>　全'+group.length+'問<small>正解 '+cleared+'問　'+Math.floor(100*cleared/group.length)+'%</small><progress max="'+group.length+'" value="'+cleared+'"></progress></span><b>'+(cleared===group.length?'復習する':cleared?'続きから':'始める')+' ›</b></button>'+section('問題を選ぶ',group.map(({c,i},j)=>'<button class="learncard '+(solvedProblems[c[0]]?"cleared":"")+'" data-puzzle="'+i+'">'+(solvedProblems[c[0]]?'✓ ':'')+'第'+(j+1)+'問<small>'+esc(c[0])+'</small>'+(c.variations?'<small>応手別に'+c.variations.length+'通り</small>':'')+(spareIds.has(i)?'<small class="spareTag">実戦練習・駒余り</small>':'')+'</button>').join(''))+'</div>';
 }).join('');
 const examples=(a,b)=>castleDefs.slice(a,b).map(([name,line],i)=>attacks[name]?'<button class="learncard" data-branch="'+(a+i)+'">'+name+'<small>再生 ▶ 盤下で分岐</small></button>':'<button class="learncard" data-castle="'+(a+i)+'">'+name+'<small>'+(attacks[name]?.[1].length||(name==='坊主美濃'?27:line.split(' ').length))+'手 ▶ 自動再生</small></button>').join('');
 const tr=training();
 const misses=mistakes();
 const topics=[1,3,5].map(depth=>({depth,ids:misses.filter(i=>practiceIds[depth].includes(i))})).sort((a,b)=>b.ids.length-a.ids.length);
 const focus=topics[0],pickId=focus.ids[0]??todaySet().left[0]??todaySet().list[0];
 const advice=focus.ids.length?focus.depth+'手詰めに再挑戦　未復習 '+focus.ids.length+'問':'今日のおすすめ　'+(puzzleDefs[pickId][4]?.length||1)+'手詰め';
 const fiveLeft=fiveCourse.filter(i=>!solvedProblems[puzzleDefs[i][0]]);
 const pick=(id,title,sub)=>'<button id="'+id+'" class="learnChoice">'+title+'<small>'+sub+'</small></button>';
 const cats='<div class="studyCats">'+pick('catCastle','囲いを覚える','玉の守り方 26種類')+pick('catAttack','戦法を学ぶ','攻め方 '+(castleDefs.length-26)+'種類')+pick('catAtlas','戦術図鑑','全'+Scroll.rows.length+'項目')+pick('catLesson','ルール・基本','受け・反則・駒の動き')+pick('techQuiz','手筋クイズ',Scroll.rows.length+'問')+pick('catProverb','将棋の格言',proverbsList.length+'件')+pick('readNow','解説を読む','読了 '+tr.books+' / 36')+pick('academy','終盤練習','日替わり・盤面編集')+'</div>';
 modal('稽古','<div id="studyStart"><button class="primary full" id="suggestHy" data-puzzle="'+pickId+'">'+advice+' ›</button><div class="studyJump"><button id="jumpMate">詰将棋</button><button id="jumpStudy">囲い・戦法・基本 ↓</button></div><div class="learnHead" id="secPuzzle">詰将棋 <small>全'+Object.values(practiceIds).flat().length+'問</small></div><p>「応手」の問題は、詰ませた後に「別の応手」で同じ局面を解き直せます。</p>'+catalog+
 '<button id="fiveStart">実戦形だけを解く　'+(50-fiveLeft.length)+' / 50問<small>5手詰め167問のうち50問　›</small></button>'+
 '<details class="tsumeRules"><summary>練習のルールと駒余りについて</summary><p>先手が続けて王手をかけ、表示の手数で詰ませます。玉方は残りの駒を合駒に使えます。応手が複数ある場合は一例を再生します。</p><p>うち88問は詰めたときに持ち駒が残る実戦練習です。問題一覧に「駒余り」と表示しています。</p></details>'+
 '<div id="learnGoals" class="learnHead">目的から選ぶ</div>'+cats+
 '<div id="shapes"><h3 id="secCastle">囲い・戦法の配置例</h3><p>囲いは先手の手だけを示します。坊主美濃は歩交換を含む双方の例で、末尾5手は資料の補足例です。戦法は双方の一例です。定跡や最善手の保証はありません。</p>'+section('囲い　26通り',examples(0,26))+section('攻めの形　'+(castleDefs.length-26)+'通り',examples(26))+'</div></div>');
 $('modalBody').scrollTop=0;
 const saved=pinned().length;
 $('suggestHy').insertAdjacentHTML('afterend','<div class="reviewChoices">'+
 '<button id="weakStudy"><span>苦手に保存</span><b>'+saved+'問 ›</b><small>解除するまで残す</small></button>'+
 '<button id="retryStudy"><span>自動復習</span><b>'+tr.retry+'問 ›</b><small>正解したら外す</small></button></div>');
 $('learnGoals').insertAdjacentHTML('afterend',btn('myLessons','自分の教材　詰み・定跡・局面'));bind('myLessons',workbook);
 bind('jumpMate',()=>$('secPuzzle').scrollIntoView({block:'start'}));
 bind('jumpStudy',()=>$('learnGoals').scrollIntoView({block:'start'}));
 bind('fiveStart',()=>{if(home())document.dispatchEvent(new Event('shogi-record-opened'));openPuzzle(fiveLeft[0]??fiveCourse[0],{course:true})});
 bind('weakStudy',weakList);
 bind('retryStudy',()=>{
  if(mistakes().length)return drill('retry');
  modal('自動復習','<p>今は復習待ちの問題がありません。間違えた問題は自動でここに入り、正解すると外れます。</p>'+btn('retryBack','稽古に戻る'));
  bind('retryBack',studyHub)
 });
 bind('readNow',shelf);bind('techQuiz',quizMenu);bind('proverbsBtn',()=>showProverbs());
 bind('catCastle',()=>{const d=$('shapes').querySelectorAll('details')[0];if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}});
 bind('catAttack',()=>{const d=$('shapes').querySelectorAll('details')[1];if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}});
 bind('catAtlas',()=>atlas(0));

 bind('catLesson',()=>academy('basic'));
 bind('catProverb',()=>showProverbs());
 document.querySelectorAll('[data-branch]').forEach(b=>b.onclick=()=>watchTopic(+b.dataset.branch));
 document.querySelectorAll('[data-castle]').forEach(b=>b.onclick=()=>watchTopic(+b.dataset.castle));
 const active=$('modalBody').querySelector('[data-castle="'+lastTopic+'"],[data-branch="'+lastTopic+'"]');
 if(active&&lesson?.topic===lastTopic){
  active.closest('details').open=true;
  active.setAttribute('aria-current','true');
  requestAnimationFrame(()=>{if(active.isConnected&&$('modal').open)active.scrollIntoView?.({block:'center',behavior:'instant'})});
 }
 document.querySelectorAll('[data-puzzle]').forEach(b=>b.onclick=()=>openPuzzle(+b.dataset.puzzle));
}
function quizMenu(){
 modal('技の名前を当てよう',Scroll.groups.map((g,i)=>{
 const list=Scroll.rows.filter(r=>r.group===i);
 return btn('cat'+i,g+'　'+list.filter(r=>solvedProblems['技問'+r.name]).length+' / '+list.length);
 }).join('')+btn('toStudy','稽古に戻る'));
 bind('toStudy',studyHub);
 Scroll.groups.forEach((g,i)=>bind('cat'+i,()=>{
 const list=Scroll.rows.filter(r=>r.group===i);
 function ask(idx){
 const item=list[idx],rest=list.filter(v=>v!==item);
 for(let n=rest.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[rest[n],rest[j]]=[rest[j],rest[n]]}
 const opts=[item,...rest.slice(0,3)];
 for(let n=opts.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[opts[n],opts[j]]=[opts[j],opts[n]]}
 modal(g+'　'+(idx+1)+' / '+list.length,'<p>'+esc(item.tip.replaceAll(item.name,'この技'))+'</p>'+opts.map((r,j)=>btn('ans'+j,r.name)).join('')+'<p id="reportQ" role="status"></p><div id="proceedQ"></div>'+btn('categories','分野を選ぶ'));
 bind('categories',quizMenu);
 opts.forEach((r,j)=>bind('ans'+j,()=>{
 if(item!==r){$('ans'+j).disabled=true;$('reportQ').textContent=r.name+'は「'+r.tip+'」です。もう一度選んでください。';return}
 solvedProblems['技問'+item.name]=true;try{localStorage.setItem('nihon-shogi-learning',JSON.stringify(solvedProblems))}catch{}
 opts.forEach((_,k)=>$('ans'+k).disabled=true);
 $('reportQ').textContent='正解！ '+item.name+'　'+item.tip;
 $('proceedQ').innerHTML=btn('nextQ','次の問題へ');
 bind('nextQ',()=>idx+1===list.length?quizMenu():ask(idx+1))
 }))
 }
 ask(Math.max(0,list.findIndex(r=>!solvedProblems['技問'+r.name])))
 }))
}
function playLine(m){
 const seq=lesson.solution,at=lesson.index,match=seq[at];
 const next=E.apply(display(),m);
 if(!E.check(next)||!E.legal(next).length)return false;
 selected=null;hintMarks=[];
 if(m.from!==match.from||m.to!==match.to||m.drop!==match.drop||m.promote!==match.promote||at+1>=seq.length){
  attempt(false);puzzleFeedback(next,m);render();return true
 }
 const reply=seq[at+1],end=E.apply(next,reply);
 lesson.moves.push(m,reply);lesson.states.push(next,end);lesson.index+=2;lesson.hintShown=false;
 render();markMove(next,end,reply,false);toast('正解！ 相手は'+notation(next,reply)+'。あと'+(seq.length-lesson.index)+'手です。');return true
}

const bank=[[[["31",5],["33",-3],["35",7],["41",-2],["51",-8],["54",-3],["74",14]],[[5,1]],[{"from":-1,"to":13,"drop":5,"promote":false}]],[[["11",-5],["12",-8],["24",5],["25",-3],["31",-2],["33",15]],[[7,1]],[{"from":24,"to":25,"promote":false}]],[[["11",-8],["14",-1],["21",-3],["24",7],["25",7],["32",-4],["35",5]],[[5,1]],[{"from":34,"to":16,"promote":true}]],[[["11",-8],["13",14],["14",-2],["15",6],["21",-2]],[[5,1]],[{"from":-1,"to":17,"drop":5,"promote":false}]],[[["71",9],["83",14],["91",-8],["93",-5],["95",9]],[[4,1]],[{"from":-1,"to":10,"drop":4,"promote":false}]],[[["32",-2],["33",5],["43",5],["51",-8],["63",14],["65",-3],["71",-5]],[],[{"from":21,"to":13,"promote":false}]],[[["33",14],["41",-8],["42",-3],["55",-4],["62",15],["63",-1]],[],[{"from":12,"to":14,"promote":false}]],[[["75",-4],["83",9],["85",15],["91",-8],["92",-4],["94",-4],["95",6]],[[3,1]],[{"from":19,"to":10,"promote":false}]],[[["13",-8],["15",3],["23",-4],["32",-3],["33",15]],[],[{"from":24,"to":25,"promote":false}]],[[["14",-1],["21",6],["31",-8],["41",4],["51",-4],["54",-1]],[[4,1]],[{"from":5,"to":15,"promote":true}]],[[["22",9],["32",-3],["33",6],["41",-8],["45",9],["62",5],["65",-1]],[[6,1]],[{"from":12,"to":4,"promote":false}]],[[["12",-1],["13",5],["21",-8],["22",-2],["24",3],["42",-1],["43",3]],[[6,1]],[{"from":26,"to":17,"promote":false}]],[[["71",9],["82",-1],["92",-4],["93",-8],["94",-5],["95",15]],[[5,1]],[{"from":-1,"to":28,"drop":5,"promote":false}]],[[["73",14],["81",-8],["84",4],["91",-3],["93",15],["94",-4]],[],[{"from":18,"to":0,"promote":false}]],[[["62",15],["63",14],["72",-2],["73",-3],["81",-8],["93",7],["95",-1]],[[4,1]],[{"from":12,"to":11,"promote":false}]],[[["11",-8],["13",3],["14",-1],["15",-3],["25",7],["32",15],["35",14]],[[4,1]],[{"from":15,"to":16,"promote":false}]],[[["74",5],["81",-3],["85",-3],["92",-3],["93",-8],["94",3],["95",5]],[[7,1]],[{"from":-1,"to":19,"drop":7,"promote":false}]],[[["73",4],["81",-3],["83",14],["91",-8],["93",6],["94",-1],["95",3]],[[3,1]],[{"from":18,"to":10,"promote":false}]],[[["34",14],["44",15],["45",7],["51",-8],["64",-2],["72",-2],["73",-1]],[[5,1]],[{"from":32,"to":14,"promote":false}]],[[["11",-8],["12",6],["14",5],["23",15],["25",-1],["33",5],["34",-1]],[[6,1]],[{"from":17,"to":7,"promote":true}]],[[["11",-8],["13",4],["15",6],["21",-1],["25",-3],["34",14]],[],[{"from":26,"to":17,"promote":true}]],[[["72",-2],["83",7],["84",-1],["85",4],["91",4],["92",-8],["94",5],["95",-5]],[],[{"from":0,"to":10,"promote":true}]],[[["11",-8],["12",-4],["13",15],["14",-3],["21",4],["33",-5]],[[5,1]],[{"from":7,"to":17,"promote":false}]],[[["12",14],["13",-2],["14",9],["25",-2],["31",-8],["33",3],["34",3],["53",-3]],[[3,1]],[{"from":17,"to":7,"promote":false}]],[[["71",-2],["81",9],["84",7],["92",-8],["93",-2],["94",14]],[],[{"from":1,"to":10,"promote":false}]],[[["11",-8],["13",9],["15",-5],["25",-2],["31",-3],["33",3],["35",15]],[[7,1]],[{"from":-1,"to":7,"drop":7,"promote":false}]],[[["52",7],["61",-8],["73",9],["74",-3],["75",-2],["82",14],["84",14]],[[5,1]],[{"from":13,"to":12,"promote":true}]],[[["32",15],["41",6],["44",14],["51",-8],["52",-1],["73",-1]],[],[{"from":5,"to":13,"promote":true}]],[[["11",5],["12",6],["13",-8],["22",9],["25",-1]],[[3,1]],[{"from":17,"to":25,"promote":true}]],[[["61",-8],["63",4],["65",-3],["82",9],["83",-1],["84",3],["85",-3]],[[5,1]],[{"from":-1,"to":12,"drop":5,"promote":false}]],[[["51",-4],["62",-4],["65",-3],["71",-8],["73",4],["81",6],["84",4]],[[6,1]],[{"from":1,"to":11,"promote":true}]],[[["11",-8],["14",3],["15",-4],["24",-2],["32",15]],[[5,1]],[{"from":15,"to":16,"promote":false}]],[[["71",15],["83",-1],["84",5],["91",-2],["92",-8],["94",6],["95",-4]],[],[{"from":27,"to":19,"promote":false}]],[[["81",-1],["84",4],["91",-8],["93",5],["94",-2]],[[3,1]],[{"from":-1,"to":19,"drop":3,"promote":false}]],[[["51",4],["64",7],["65",-4],["71",-8],["81",-2],["91",9],["94",-1]],[[7,1]],[{"from":30,"to":12,"promote":true}]],[[["51",-4],["52",-2],["61",-8],["63",3],["73",4],["83",-2]],[[5,1]],[{"from":-1,"to":2,"drop":5,"promote":false}]],[[["43",3],["54",-3],["61",-8],["63",14],["65",3],["73",-1],["75",-5]],[[7,1]],[{"from":-1,"to":4,"drop":7,"promote":false}]],[[["11",6],["13",-8],["14",-5],["22",5],["25",4]],[[7,1]],[{"from":-1,"to":17,"drop":7,"promote":false}]],[[["71",-1],["74",-2],["83",4],["84",14],["91",-8],["92",-2],["94",15],["95",15]],[],[{"from":19,"to":9,"promote":true}]],[[["84",15],["85",14],["91",-8],["92",-4],["93",-5],["95",5]],[[4,1]],[{"from":-1,"to":10,"drop":4,"promote":false}]],[[["12",15],["13",-3],["23",7],["31",-8],["52",5],["53",-1]],[[6,1]],[{"from":13,"to":14,"promote":false}]],[[["72",14],["73",9],["82",-2],["91",-8],["92",-2],["93",-3]],[[3,1]],[{"from":11,"to":10,"promote":false}]],[[["11",-8],["13",5],["14",6],["15",-3],["22",7]],[],[{"from":16,"to":17,"promote":true}]],[[["72",15],["81",-2],["91",-8],["92",-4],["93",15],["94",-5]],[],[{"from":11,"to":9,"promote":false}]],[[["72",9],["73",15],["74",-1],["84",-5],["91",-8],["93",-5],["95",6]],[[4,1]],[{"from":11,"to":10,"promote":false}]],[[["62",14],["64",14],["72",7],["81",-8],["91",-4],["93",15],["94",-2]],[],[{"from":11,"to":2,"promote":false}]],[[["51",15],["61",-3],["64",14],["71",-8],["74",-1],["82",-4],["93",9]],[[3,1]],[{"from":18,"to":10,"promote":false}]],[[["32",5],["34",-2],["45",15],["51",-8],["53",3],["62",-2],["73",-3]],[[3,1]],[{"from":15,"to":14,"promote":false}]],[[["11",-8],["12",-4],["13",14],["15",9],["35",-3]],[[4,1]],[{"from":-1,"to":16,"drop":4,"promote":false}]],[[["63",-1],["64",5],["73",-1],["81",-8],["91",6],["92",-3],["93",6]],[[3,1]],[{"from":0,"to":10,"promote":true}]],[[["23",9],["34",7],["41",-8],["53",4],["55",-4],["61",-4],["63",4]],[[5,1]],[{"from":-1,"to":14,"drop":5,"promote":false}]],[[["11",4],["13",-8],["15",-4],["22",-3],["31",7],["32",-3],["33",14],["34",6]],[[4,1]],[{"from":24,"to":25,"promote":false}]],[[["13",-5],["15",7],["23",-1],["31",-8],["33",14],["34",7],["55",-4]],[],[{"from":24,"to":15,"promote":false}]],[[["72",15],["84",-2],["85",-3],["91",-8],["93",5]],[[4,1]],[{"from":11,"to":10,"promote":false}]],[[["12",7],["13",-2],["14",-4],["15",5],["21",-8],["23",9],["33",-2]],[[3,1]],[{"from":17,"to":16,"promote":true}]],[[["81",5],["82",-1],["92",-8],["93",6]],[],[{"from":18,"to":10,"promote":true}]],[[["11",-8],["13",14],["15",-4],["31",5],["32",7],["34",-5]],[],[{"from":15,"to":16,"promote":true}]],[[["74",6],["91",-1],["93",-8],["94",-5],["95",3]],[[7,1]],[{"from":29,"to":19,"promote":true}]],[[["11",-8],["12",-2],["13",6],["14",15],["21",4],["25",-1]],[[4,1]],[{"from":-1,"to":16,"drop":4,"promote":false}]],[[["72",14],["75",-5],["91",-8],["92",-1],["93",15]],[],[{"from":11,"to":10,"promote":false}]],[[["12",7],["13",-1],["21",-8],["23",14],["33",-5],["44",6],["45",4]],[[4,1]],[{"from":17,"to":16,"promote":true}]],[[["72",5],["75",9],["82",-5],["83",15],["91",-8],["92",-4]],[[7,1]],[{"from":11,"to":10,"promote":false}]],[[["54",5],["63",-3],["71",-8],["73",9],["75",6],["81",-4],["95",-4]],[[4,1]],[{"from":-1,"to":12,"drop":4,"promote":false}]],[[["11",-8],["12",-3],["13",-4],["14",7],["15",3],["32",15],["33",-3]],[],[{"from":44,"to":25,"promote":false}]],[[["52",15],["55",-2],["63",-1],["71",-8],["73",5],["82",-3],["93",7],["95",14]],[[5,1]],[{"from":13,"to":11,"promote":false}]],[[["74",14],["84",3],["91",-8],["93",5],["94",-1],["95",-3]],[[5,1]],[{"from":18,"to":9,"promote":false}]],[[["34",3],["45",-3],["51",-8],["55",6],["64",7],["72",4],["75",-5]],[[7,1]],[{"from":30,"to":3,"promote":true}]],[[["72",-1],["74",15],["83",-2],["84",3],["91",5],["92",-1],["93",-8]],[],[{"from":28,"to":9,"promote":true}]],[[["43",6],["52",-3],["53",4],["54",-5],["61",-8],["71",-1],["74",3],["75",7]],[[4,1]],[{"from":22,"to":12,"promote":true}]],[[["53",-2],["65",15],["71",-8],["81",-2],["92",15],["93",-1]],[[5,1]],[{"from":9,"to":12,"promote":false}]],[[["13",-2],["22",7],["24",-4],["31",-8],["43",6],["45",4],["53",-2]],[[5,1]],[{"from":16,"to":15,"promote":true}]],[[["83",7],["84",15],["91",-8],["92",-2],["93",-4],["95",-2]],[],[{"from":19,"to":1,"promote":false}]],[[["72",4],["75",-3],["91",-8],["92",-1],["93",6],["95",7]],[[4,1]],[{"from":-1,"to":10,"drop":4,"promote":false}]],[[["31",-1],["34",-5],["42",-1],["43",6],["51",-8],["73",4]],[[5,1]],[{"from":-1,"to":13,"drop":5,"promote":false}]],[[["25",-2],["33",5],["41",-8],["43",5],["44",9],["62",-3]],[],[{"from":23,"to":14,"promote":false}]],[[["12",-4],["13",-8],["15",-3],["22",-1],["25",7],["31",6],["34",7]],[[5,1]],[{"from":6,"to":16,"promote":false}]],[[["53",-4],["63",4],["71",-8],["83",-3],["85",15],["92",-5]],[[5,1]],[{"from":-1,"to":11,"drop":5,"promote":false}]],[[["11",-8],["12",-2],["13",6],["31",-3],["32",5],["33",3],["35",-1]],[[5,1]],[{"from":15,"to":7,"promote":false}]],[[["11",6],["12",-2],["13",-8],["14",-3],["15",3],["25",7],["32",4]],[[7,1]],[{"from":8,"to":16,"promote":false}]],[[["53",7],["54",6],["65",-1],["71",-8],["83",4],["95",-5]],[[7,1]],[{"from":19,"to":11,"promote":true}]],[[["11",-8],["12",6],["13",4],["14",-2],["15",-3],["22",-5],["33",4]],[],[{"from":24,"to":16,"promote":false}]],[[["34",6],["43",6],["44",3],["51",-8],["64",-2],["65",-3],["71",-1],["74",7]],[[3,1]],[{"from":23,"to":13,"promote":true}]],[[["72",9],["82",7],["91",-2],["92",6],["93",-8],["95",5]],[[3,1]],[{"from":9,"to":19,"promote":true}]],[[["23",-4],["35",-5],["41",-8],["45",6],["55",14],["62",7]],[[5,1]],[{"from":-1,"to":14,"drop":5,"promote":false}]],[[["34",14],["51",-8],["53",-2],["61",4],["64",6],["71",-3]],[],[{"from":3,"to":13,"promote":true}]],[[["31",14],["34",7],["51",-8],["54",3],["55",-4],["71",9],["73",-5]],[[6,1]],[{"from":6,"to":14,"promote":false}]],[[["44",5],["53",9],["55",3],["61",-8],["65",-4],["82",-2],["85",14]],[[5,1]],[{"from":-1,"to":12,"drop":5,"promote":false}]],[[["11",14],["15",-1],["24",14],["31",-8],["42",-1],["52",5],["55",-1]],[[4,1]],[{"from":13,"to":14,"promote":false}]],[[["11",-8],["13",-4],["14",-5],["15",4],["22",7],["32",-1],["34",3]],[[3,1]],[{"from":-1,"to":25,"drop":3,"promote":false}]],[[["21",-3],["23",7],["34",7],["35",-2],["41",-8],["43",14],["51",-5]],[],[{"from":33,"to":15,"promote":true}]],[[["43",15],["44",-4],["45",6],["53",7],["55",-1],["61",-8],["83",-2],["84",14]],[],[{"from":22,"to":4,"promote":false}]],[[["64",-2],["65",3],["72",-3],["81",-8],["83",9],["91",6],["94",4],["95",-5]],[[6,1]],[{"from":0,"to":10,"promote":true}]],[[["22",15],["41",-8],["43",-1],["52",-4],["61",-4]],[[4,1]],[{"from":-1,"to":14,"drop":4,"promote":false}]],[[["12",-5],["21",-8],["22",-5],["34",-3],["42",5],["45",5]],[[7,1]],[{"from":-1,"to":6,"drop":7,"promote":false}]],[[["62",9],["65",9],["73",-1],["75",-5],["81",-8],["93",5],["94",-2],["95",14]],[[7,1]],[{"from":-1,"to":2,"drop":7,"promote":false}]],[[["45",-3],["53",5],["54",14],["61",-8],["62",-2],["65",6],["71",-2],["73",4]],[],[{"from":20,"to":12,"promote":false}]],[[["11",-2],["12",4],["15",3],["31",-8],["42",-2],["43",6],["44",7]],[[7,1]],[{"from":-1,"to":7,"drop":7,"promote":false}]],[[["15",-1],["21",-8],["41",9],["42",15],["44",-3],["45",4]],[[5,1]],[{"from":-1,"to":16,"drop":5,"promote":false}]],[[["43",-5],["61",-8],["65",-5],["72",7],["74",3],["75",9],["84",-5]],[[5,1]],[{"from":11,"to":12,"promote":true}]],[[["23",3],["32",-4],["35",-4],["41",-8],["45",9],["54",3],["62",-3]],[[5,1]],[{"from":-1,"to":14,"drop":5,"promote":false}]],[[["62",15],["81",-8],["82",-4],["91",-2],["93",15],["94",9],["95",-3]],[[4,1]],[{"from":12,"to":10,"promote":false}]],[[["11",4],["12",-1],["13",-8],["25",-1],["31",7],["32",7],["33",6]],[[5,1]],[{"from":-1,"to":34,"drop":5,"promote":false}]],[[["11",-8],["14",6],["15",-5],["24",-3],["31",14],["32",15]],[],[{"from":6,"to":16,"promote":false}]],[[["63",4],["72",7],["74",-1],["81",-8],["85",-2],["91",-5],["93",14],["95",3]],[[3,1]],[{"from":11,"to":2,"promote":false}]],[[["73",9],["84",15],["91",-8],["92",-3],["93",6],["94",4]],[],[{"from":18,"to":10,"promote":true}]],[[["71",-8],["73",9],["81",-4],["91",7],["92",6],["93",-3],["94",14]],[[5,1]],[{"from":0,"to":1,"promote":false}]],[[["53",5],["55",-4],["63",6],["71",-8],["93",-1],["94",6]],[[5,1]],[{"from":21,"to":11,"promote":true}]],[[["71",-1],["72",6],["84",-4],["91",6],["92",4],["93",-8],["94",-3]],[[3,1]],[{"from":9,"to":19,"promote":true}]],[[["71",-2],["82",-3],["85",-1],["91",-8],["93",14],["94",7]],[[5,1]],[{"from":18,"to":9,"promote":false}]],[[["11",-8],["12",-5],["14",7],["15",14],["22",-2],["23",15],["34",-3]],[[5,1]],[{"from":25,"to":17,"promote":false}]],[[["75",-2],["91",-8],["92",-5],["93",15],["95",15]],[[3,1]],[{"from":18,"to":9,"promote":false}]],[[["12",-1],["14",-4],["21",-8],["25",6],["35",7],["42",9]],[[5,1]],[{"from":42,"to":6,"promote":true}]],[[["51",5],["54",-4],["61",-3],["71",-8],["73",6],["92",15],["94",-3]],[],[{"from":9,"to":10,"promote":false}]],[[["51",-5],["62",-2],["65",14],["71",-8],["72",-1],["73",4],["83",4],["94",9]],[],[{"from":19,"to":11,"promote":false}]],[[["72",4],["74",-1],["84",7],["85",-4],["91",4],["92",-8],["94",5]],[[4,1]],[{"from":0,"to":10,"promote":true}]],[[["72",5],["84",6],["91",-8],["92",-4],["93",-5],["94",-4]],[[6,1]],[{"from":-1,"to":10,"drop":6,"promote":false}]],[[["11",4],["12",6],["13",-8],["22",-2],["25",4],["31",-2],["32",-2],["33",14]],[[5,1]],[{"from":24,"to":16,"promote":false}]],[[["11",9],["13",-8],["21",7],["25",15],["34",-2],["35",-3]],[],[{"from":7,"to":16,"promote":true}]],[[["43",-2],["44",7],["54",5],["55",-3],["61",-8],["62",-1],["63",9],["73",6]],[[5,1]],[{"from":20,"to":12,"promote":true}]],[[["73",5],["83",14],["85",-4],["91",-8],["94",-1],["95",-3]],[[5,1]],[{"from":19,"to":10,"promote":false}]],[[["11",9],["31",-8],["33",14],["34",4],["41",-1],["52",14],["54",-5]],[[7,1]],[{"from":-1,"to":7,"drop":7,"promote":false}]],[[["12",-2],["13",-8],["14",-3],["15",-2],["24",7],["34",9]],[],[{"from":33,"to":25,"promote":false}]],[[["13",-1],["15",-4],["21",-8],["31",4],["34",7],["42",7],["45",4]],[[3,1]],[{"from":6,"to":16,"promote":true}]],[[["11",4],["12",-8],["14",-4],["15",-5],["22",-3],["25",4],["33",14]],[[5,1]],[{"from":24,"to":16,"promote":false}]],[[["11",-8],["13",9],["14",5],["22",-2],["23",-1],["32",9]],[],[{"from":15,"to":16,"promote":false}]],[[["11",-3],["14",14],["15",-2],["21",-8],["32",-3],["41",14],["45",5]],[],[{"from":5,"to":15,"promote":false},{"from":7,"to":17,"promote":false},{"from":-1,"to":34,"drop":3,"promote":false}]],[[["11",-5],["13",7],["15",4],["21",-8],["24",3],["41",-1],["42",-3]],[[7,1]],[{"from":26,"to":8,"promote":true},{"from":7,"to":8,"promote":false},{"from":-1,"to":17,"drop":5,"promote":false}]],[[["12",-3],["14",-5],["21",-8],["23",4],["42",9],["45",4]],[],[{"from":14,"to":15,"promote":false},{"from":7,"to":8,"promote":false},{"from":15,"to":16,"promote":false}]],[[["53",-4],["55",6],["61",-8],["71",6],["72",7],["75",-2]],[[5,1]],[{"from":-1,"to":12,"drop":5,"promote":false},{"from":22,"to":12,"promote":false},{"from":2,"to":12,"promote":true}]],[[["41",4],["42",7],["43",15],["61",-8],["65",-4],["74",-4],["75",-2]],[[3,1]],[{"from":23,"to":13,"promote":false},{"from":3,"to":2,"promote":false},{"from":13,"to":11,"promote":false}]],[[["13",-8],["15",6],["21",-4],["22",-5],["31",7],["33",14]],[[7,1]],[{"from":-1,"to":35,"drop":7,"promote":false},{"from":26,"to":35,"promote":false},{"from":24,"to":34,"promote":false}]],[[["75",4],["83",4],["91",-8],["94",-5],["95",-3]],[[7,1]],[{"from":-1,"to":9,"drop":7,"promote":false},{"from":0,"to":1,"promote":false},{"from":9,"to":10,"promote":true}]],[[["72",9],["74",-1],["91",-8],["95",-2]],[[7,1]],[{"from":-1,"to":1,"drop":7,"promote":false},{"from":0,"to":9,"promote":false},{"from":1,"to":10,"promote":true}]],[[["42",5],["44",-5],["55",-4],["61",-8],["65",5],["73",7]],[[4,1]],[{"from":-1,"to":11,"drop":4,"promote":false},{"from":3,"to":12,"promote":false},{"from":20,"to":21,"promote":true}]],[[["41",-8],["42",6],["43",-2],["44",-3],["51",-2],["53",6],["55",4],["65",7]],[],[{"from":14,"to":6,"promote":true},{"from":5,"to":13,"promote":false},{"from":6,"to":14,"promote":false}]],[[["21",-1],["23",5],["41",-8],["52",-3],["55",3],["62",5],["64",-5]],[[4,1]],[{"from":-1,"to":15,"drop":4,"promote":false},{"from":5,"to":14,"promote":false},{"from":40,"to":23,"promote":true}]],[[["11",15],["12",-4],["13",-8],["15",6],["25",6],["35",-1]],[[7,1]],[{"from":-1,"to":35,"drop":7,"promote":false},{"from":26,"to":25,"promote":false},{"from":8,"to":17,"promote":false}]],[[["63",-4],["73",9],["81",-8],["85",-1],["93",-1],["94",9],["95",5]],[[4,1]],[{"from":-1,"to":10,"drop":4,"promote":false},{"from":1,"to":9,"promote":false},{"from":20,"to":19,"promote":false}]],[[["23",9],["24",-3],["34",6],["41",-8],["45",9],["55",-3],["63",15]],[],[{"from":21,"to":13,"promote":false},{"from":5,"to":6,"promote":false},{"from":13,"to":15,"promote":false}]],[[["11",-3],["12",-8],["21",-4],["25",5],["32",14]],[[3,1]],[{"from":-1,"to":34,"drop":3,"promote":false},{"from":17,"to":26,"promote":false},{"from":43,"to":35,"promote":false}]],[[["11",-8],["13",5],["14",6],["21",-1],["22",-4],["32",14]],[],[{"from":15,"to":16,"promote":false},{"from":7,"to":16,"promote":false},{"from":-1,"to":17,"drop":4,"promote":false}]],[[["11",-8],["14",-2],["15",9],["23",4],["33",-5]],[[7,1]],[{"from":-1,"to":17,"drop":7,"promote":false},{"from":8,"to":7,"promote":false},{"from":17,"to":16,"promote":true}]],[[["72",9],["85",-4],["91",-8],["92",-5],["93",9],["94",-1],["95",4]],[[6,1]],[{"from":-1,"to":10,"drop":6,"promote":false},{"from":9,"to":10,"promote":false},{"from":11,"to":10,"promote":false}]],[[["11",4],["12",-8],["13",-3],["15",-2],["32",6],["33",-1]],[[7,1]],[{"from":-1,"to":16,"drop":7,"promote":false},{"from":17,"to":8,"promote":false},{"from":15,"to":7,"promote":true}]],[[["52",-4],["53",14],["62",-3],["71",-8],["84",14],["92",4]],[[4,1]],[{"from":22,"to":12,"promote":false},{"from":2,"to":10,"promote":false},{"from":28,"to":19,"promote":false}]],[[["63",7],["71",-3],["73",7],["81",-8],["83",5],["92",-1],["95",-5]],[],[{"from":20,"to":11,"promote":true},{"from":1,"to":0,"promote":false},{"from":11,"to":10,"promote":false}]],[[["41",-2],["61",-8],["63",3],["65",3],["74",-4],["82",6]],[[6,1]],[{"from":10,"to":2,"promote":true},{"from":3,"to":13,"promote":false},{"from":39,"to":22,"promote":true}]],[[["11",-3],["12",4],["13",-8],["24",7],["33",4]],[],[{"from":34,"to":16,"promote":true},{"from":26,"to":35,"promote":false},{"from":16,"to":34,"promote":false}]],[[["23",5],["24",-1],["41",-8],["44",9],["54",-4],["64",14]],[[7,1]],[{"from":-1,"to":6,"drop":7,"promote":false},{"from":5,"to":13,"promote":false},{"from":30,"to":22,"promote":false}]],[[["11",-3],["12",-8],["13",-3],["15",15],["33",15]],[],[{"from":44,"to":26,"promote":false},{"from":17,"to":7,"promote":false},{"from":24,"to":16,"promote":false}]],[[["61",14],["62",4],["65",-5],["73",-5],["81",-8],["92",-1]],[[7,1]],[{"from":3,"to":2,"promote":false},{"from":1,"to":0,"promote":false},{"from":-1,"to":1,"drop":7,"promote":false}]],[[["55",9],["62",-1],["63",9],["71",-8],["81",-5],["85",-4],["91",14],["95",3]],[[5,1]],[{"from":36,"to":19,"promote":false},{"from":2,"to":3,"promote":false},{"from":-1,"to":13,"drop":5,"promote":false}]],[[["81",6],["83",6],["93",-8],["94",-3],["95",-4]],[[3,1]],[{"from":1,"to":9,"promote":true},{"from":18,"to":28,"promote":false},{"from":19,"to":29,"promote":true}]],[[["12",-8],["13",-1],["14",-2],["15",7],["32",5]],[[7,1]],[{"from":-1,"to":16,"drop":7,"promote":false},{"from":17,"to":8,"promote":false},{"from":15,"to":7,"promote":false}]],[[["72",6],["91",-2],["92",-8],["93",6],["95",-2]],[[7,1]],[{"from":-1,"to":10,"drop":7,"promote":false},{"from":9,"to":18,"promote":false},{"from":10,"to":19,"promote":true}]],[[["12",-8],["14",6],["15",-4],["22",-4],["32",15],["35",-5]],[],[{"from":35,"to":25,"promote":true},{"from":17,"to":8,"promote":false},{"from":15,"to":16,"promote":false}]],[[["33",9],["35",-4],["42",-4],["45",15],["51",-8],["64",14],["73",-1]],[[7,1]],[{"from":41,"to":14,"promote":false},{"from":4,"to":3,"promote":false},{"from":-1,"to":11,"drop":4,"promote":false}]],[[["11",-2],["12",-8],["13",-2],["14",-5],["15",5],["33",9]],[[4,1]],[{"from":-1,"to":25,"drop":4,"promote":false},{"from":17,"to":7,"promote":false},{"from":24,"to":15,"promote":false}]],[[["22",6],["41",-8],["45",-4],["53",14],["55",-4],["64",-2]],[[4,1]],[{"from":16,"to":6,"promote":true},{"from":5,"to":4,"promote":false},{"from":-1,"to":12,"drop":4,"promote":false}]],[[["41",9],["55",-4],["61",-8],["62",-5],["64",9],["74",-4],["81",9],["85",15]],[[7,1]],[{"from":-1,"to":4,"drop":7,"promote":false},{"from":3,"to":11,"promote":false},{"from":1,"to":2,"promote":false}]],[[["21",-5],["22",-5],["25",6],["41",-8],["44",6],["54",7],["55",-3],["64",3]],[[7,1]],[{"from":31,"to":13,"promote":true},{"from":5,"to":6,"promote":false},{"from":-1,"to":5,"drop":7,"promote":false}]],[[["61",-8],["64",14],["65",7],["72",7],["75",-5],["82",-1],["85",14]],[],[{"from":11,"to":13,"promote":true},{"from":3,"to":2,"promote":false},{"from":30,"to":10,"promote":false}]],[[["12",-5],["13",-8],["15",4],["22",9],["23",-5],["32",14]],[],[{"from":15,"to":25,"promote":false},{"from":17,"to":25,"promote":false},{"from":-1,"to":17,"drop":5,"promote":false}]],[[["21",-8],["24",9],["31",-2],["34",14],["42",5]],[[4,1]],[{"from":-1,"to":17,"drop":4,"promote":false},{"from":7,"to":16,"promote":false},{"from":33,"to":25,"promote":false}]],[[["75",-5],["81",-8],["83",6],["93",14],["94",-1],["95",-5]],[[3,1]],[{"from":-1,"to":20,"drop":3,"promote":false},{"from":1,"to":0,"promote":false},{"from":18,"to":9,"promote":false}]],[[["21",-8],["23",9],["32",-2],["42",-2],["43",15]],[],[{"from":23,"to":15,"promote":false},{"from":7,"to":8,"promote":false},{"from":15,"to":16,"promote":false}]],[[["41",-3],["43",15],["52",-4],["61",-8],["63",9],["73",-4],["74",3]],[[6,1]],[{"from":23,"to":13,"promote":false},{"from":3,"to":2,"promote":false},{"from":13,"to":11,"promote":false}]],[[["11",-4],["12",6],["13",-8],["15",-3],["22",-1],["34",15]],[[5,1]],[{"from":-1,"to":25,"drop":5,"promote":false},{"from":16,"to":25,"promote":false},{"from":17,"to":25,"promote":true}]],[[["73",7],["74",9],["83",-2],["92",-8],["94",-1]],[[6,1]],[{"from":20,"to":19,"promote":true},{"from":9,"to":0,"promote":false},{"from":-1,"to":9,"drop":2,"promote":false}]],[[["74",14],["75",-5],["91",-8],["93",-1],["94",6]],[[7,1]],[{"from":-1,"to":9,"drop":7,"promote":false},{"from":0,"to":1,"promote":false},{"from":27,"to":11,"promote":true}]],[[["32",-1],["42",-1],["44",15],["45",15],["51",-8],["53",6],["55",14],["72",-4]],[],[{"from":32,"to":14,"promote":false},{"from":4,"to":3,"promote":false},{"from":14,"to":12,"promote":false}]],[[["11",-3],["13",-8],["21",7],["34",-1],["35",15]],[],[{"from":42,"to":34,"promote":false},{"from":26,"to":17,"promote":false},{"from":7,"to":16,"promote":false}]],[[["33",3],["41",-5],["43",4],["51",-8],["55",-2],["64",7],["75",14]],[[3,1]],[{"from":24,"to":5,"promote":true},{"from":4,"to":5,"promote":false},{"from":-1,"to":14,"drop":5,"promote":false}]],[[["62",6],["75",-4],["81",-8],["92",-3],["93",6],["94",5],["95",-1]],[],[{"from":12,"to":2,"promote":true},{"from":1,"to":0,"promote":false},{"from":2,"to":10,"promote":false}]],[[["21",5],["24",-4],["25",14],["41",-8],["52",-5],["55",-4],["63",4]],[[7,1]],[{"from":-1,"to":6,"drop":7,"promote":false},{"from":5,"to":14,"promote":false},{"from":21,"to":13,"promote":true}]],[[["12",15],["25",-3],["31",-8],["32",6],["44",-3],["54",-3]],[[4,1]],[{"from":15,"to":7,"promote":true},{"from":6,"to":5,"promote":false},{"from":-1,"to":13,"drop":4,"promote":false}]],[[["12",4],["15",6],["23",6],["31",-8],["32",-2],["41",-1],["53",7],["54",-1]],[],[{"from":25,"to":15,"promote":true},{"from":6,"to":15,"promote":false},{"from":22,"to":24,"promote":true}]],[[["52",-1],["71",-8],["72",6],["74",5],["83",-2],["92",15],["94",-3]],[[3,1]],[{"from":9,"to":1,"promote":false},{"from":2,"to":12,"promote":false},{"from":11,"to":21,"promote":true}]],[[["12",-8],["13",3],["14",14],["15",3],["21",-1],["33",-4],["34",15]],[[3,1]],[{"from":33,"to":25,"promote":false},{"from":17,"to":8,"promote":false},{"from":25,"to":7,"promote":false}]],[[["31",4],["43",15],["45",-2],["51",-8],["62",-3],["64",6],["72",-4]],[],[{"from":23,"to":5,"promote":false},{"from":4,"to":5,"promote":false},{"from":6,"to":14,"promote":true}]],[[["51",6],["55",-1],["64",-1],["71",-8],["85",15],["94",3],["95",-2]],[],[{"from":37,"to":10,"promote":false},{"from":2,"to":3,"promote":false},{"from":4,"to":12,"promote":true}]],[[["54",9],["62",-5],["71",-8],["83",7],["91",-1]],[[7,1]],[{"from":-1,"to":1,"drop":7,"promote":false},{"from":2,"to":11,"promote":false},{"from":19,"to":10,"promote":true}]],[[["43",3],["52",-4],["53",15],["61",-8],["62",-5],["73",7],["83",-2]],[],[{"from":22,"to":12,"promote":false},{"from":3,"to":12,"promote":false},{"from":-1,"to":11,"drop":5,"promote":false}]],[[["33",9],["35",-1],["42",-5],["51",-8],["53",6],["54",-4],["65",6],["74",5]],[],[{"from":24,"to":14,"promote":false},{"from":4,"to":3,"promote":false},{"from":-1,"to":2,"drop":5,"promote":false}]],[[["11",-8],["13",-2],["14",-4],["34",3],["35",14]],[[4,1]],[{"from":-1,"to":16,"drop":4,"promote":false},{"from":8,"to":17,"promote":false},{"from":42,"to":26,"promote":false}]],[[["11",-8],["13",-1],["14",-3],["24",15],["25",9]],[[4,1]],[{"from":-1,"to":16,"drop":4,"promote":false},{"from":8,"to":17,"promote":false},{"from":34,"to":26,"promote":false}]],[[["11",-2],["13",-8],["15",-5],["21",14],["32",7]],[[7,1]],[{"from":15,"to":16,"promote":true},{"from":26,"to":35,"promote":false},{"from":-1,"to":34,"drop":7,"promote":false}]],[[["11",-8],["15",5],["23",-2],["32",9],["34",-3]],[[7,1]],[{"from":-1,"to":7,"drop":7,"promote":false},{"from":8,"to":17,"promote":false},{"from":7,"to":16,"promote":true}]],[[["44",-2],["45",-3],["53",9],["61",-8],["75",7],["82",-3],["83",9]],[],[{"from":38,"to":11,"promote":true},{"from":3,"to":4,"promote":false},{"from":11,"to":13,"promote":false}]],[[["45",15],["52",-4],["61",-8],["63",6],["65",14],["71",-5],["81",7],["84",-1]],[],[{"from":1,"to":2,"promote":true},{"from":3,"to":2,"promote":false},{"from":-1,"to":11,"drop":5,"promote":false}]],[[["61",-2],["74",7],["81",-8],["83",3],["91",4],["93",-5],["94",-3]],[],[{"from":29,"to":2,"promote":true},{"from":1,"to":9,"promote":false},{"from":0,"to":10,"promote":true}]],[[["53",4],["65",-5],["71",-8],["73",-2],["91",9],["92",14],["94",-1]],[[4,1]],[{"from":9,"to":1,"promote":false},{"from":2,"to":3,"promote":false},{"from":-1,"to":12,"drop":4,"promote":false}]],[[["15",4],["21",-8],["32",-3],["35",7],["41",14],["43",3]],[[4,1]],[{"from":42,"to":15,"promote":true},{"from":7,"to":8,"promote":false},{"from":-1,"to":25,"drop":3,"promote":false}]],[[["64",-1],["74",6],["81",-8],["82",-3],["83",15],["95",-3]],[[5,1]],[{"from":-1,"to":11,"drop":5,"promote":false},{"from":1,"to":0,"promote":false},{"from":11,"to":10,"promote":false}]],[[["11",-8],["12",-3],["13",14],["15",-2]],[[3,1]],[{"from":-1,"to":25,"drop":3,"promote":false},{"from":8,"to":7,"promote":false},{"from":26,"to":6,"promote":false}]],[[["72",-4],["73",-4],["75",15],["85",9],["91",9],["93",-8],["95",-1]],[[7,1]],[{"from":-1,"to":9,"drop":7,"promote":false},{"from":18,"to":19,"promote":false},{"from":37,"to":27,"promote":false}]],[[["71",4],["74",-4],["91",-3],["92",-8],["93",-1],["94",15],["95",15]],[],[{"from":27,"to":18,"promote":false},{"from":9,"to":1,"promote":false},{"from":2,"to":10,"promote":true}]],[[["63",-4],["71",-8],["72",-4],["73",9],["83",6],["92",-5],["94",7]],[[4,1]],[{"from":-1,"to":12,"drop":4,"promote":false},{"from":2,"to":1,"promote":false},{"from":19,"to":9,"promote":true}]],[[["45",5],["55",-5],["61",-8],["63",-5],["72",7],["75",-5],["81",9]],[[4,1]],[{"from":1,"to":2,"promote":false},{"from":3,"to":4,"promote":false},{"from":-1,"to":14,"drop":4,"promote":false}]],[[["12",-8],["13",-1],["14",5],["23",7],["35",-4]],[[3,1]],[{"from":35,"to":26,"promote":false},{"from":17,"to":8,"promote":false},{"from":25,"to":16,"promote":true}]],[[["61",15],["63",9],["64",-4],["71",-3],["81",-8],["84",-1],["85",5]],[[7,1]],[{"from":3,"to":11,"promote":false},{"from":1,"to":0,"promote":false},{"from":-1,"to":1,"drop":7,"promote":false}]],[[["11",-8],["13",5],["31",-3],["35",-5]],[[7,1]],[{"from":-1,"to":17,"drop":7,"promote":false},{"from":8,"to":7,"promote":false},{"from":17,"to":16,"promote":true}]],[[["11",14],["12",-5],["13",-8],["15",-4],["22",-4],["34",14]],[],[{"from":8,"to":17,"promote":false},{"from":26,"to":35,"promote":false},{"from":-1,"to":43,"drop":5,"promote":false}]],[[["84",7],["91",-1],["93",-8],["95",14]],[],[{"from":36,"to":27,"promote":false},{"from":18,"to":9,"promote":false},{"from":28,"to":19,"promote":true}]],[[["11",4],["13",-8],["15",-5],["31",-4],["34",9]],[[5,1]],[{"from":-1,"to":25,"drop":5,"promote":false},{"from":26,"to":35,"promote":false},{"from":25,"to":34,"promote":false}]],[[["51",-2],["71",-8],["73",-3],["82",-2],["83",5],["91",14],["92",15]],[[4,1]],[{"from":9,"to":10,"promote":false},{"from":2,"to":3,"promote":false},{"from":10,"to":11,"promote":false}]],[[["11",-4],["13",-8],["15",-5],["22",9],["24",-1],["34",9]],[[6,1]],[{"from":16,"to":25,"promote":false},{"from":26,"to":35,"promote":false},{"from":25,"to":34,"promote":false}]],[[["55",-3],["63",-4],["71",-8],["81",6],["92",7]],[[5,1]],[{"from":-1,"to":11,"drop":5,"promote":false},{"from":21,"to":11,"promote":false},{"from":1,"to":11,"promote":true}]],[[["73",9],["82",-5],["84",7],["85",-3],["91",14],["93",-8],["95",-4]],[[3,1]],[{"from":28,"to":10,"promote":true},{"from":18,"to":27,"promote":false},{"from":10,"to":19,"promote":false}]],[[["74",6],["91",-5],["92",6],["93",-8],["94",-4]],[[5,1]],[{"from":-1,"to":19,"drop":5,"promote":false},{"from":27,"to":19,"promote":false},{"from":9,"to":19,"promote":true}]],[[["73",7],["74",-3],["91",-1],["92",-8],["94",3],["95",-5]],[[4,1]],[{"from":-1,"to":18,"drop":4,"promote":false},{"from":9,"to":1,"promote":false},{"from":18,"to":10,"promote":true}]],[[["12",-5],["13",15],["14",15],["15",-3],["21",-8],["34",5]],[[4,1]],[{"from":26,"to":17,"promote":false},{"from":7,"to":6,"promote":false},{"from":-1,"to":14,"drop":4,"promote":false}]],[[["44",6],["45",-1],["51",-8],["54",-1],["62",-5],["73",15]],[[4,1]],[{"from":20,"to":12,"promote":false},{"from":4,"to":5,"promote":false},{"from":-1,"to":15,"drop":4,"promote":false}]],[[["21",-3],["23",5],["31",-3],["34",15],["41",-8],["44",-3],["65",15]],[[6,1]],[{"from":33,"to":15,"promote":false},{"from":5,"to":4,"promote":false},{"from":39,"to":12,"promote":false}]],[[["41",4],["42",-4],["51",-1],["61",-8],["64",9],["73",5],["85",-3]],[[7,1]],[{"from":-1,"to":12,"drop":7,"promote":false},{"from":3,"to":2,"promote":false},{"from":12,"to":11,"promote":true}]],[[["63",5],["65",14],["75",15],["81",-8],["82",-1],["84",5],["92",-5],["95",-3]],[[4,1]],[{"from":38,"to":2,"promote":false},{"from":1,"to":2,"promote":false},{"from":-1,"to":11,"drop":4,"promote":false}]],[[["11",-8],["15",-3],["22",-1],["23",9],["25",14]],[[7,1]],[{"from":-1,"to":17,"drop":7,"promote":false},{"from":8,"to":7,"promote":false},{"from":17,"to":16,"promote":true}]],[[["11",-1],["12",-8],["13",-4],["15",-5],["33",14]],[[4,1]],[{"from":-1,"to":25,"drop":4,"promote":false},{"from":17,"to":7,"promote":false},{"from":24,"to":15,"promote":false}]],[[["25",4],["34",-5],["41",-8],["43",6],["54",6],["63",-1],["64",-5]],[[5,1]],[{"from":-1,"to":13,"drop":5,"promote":false},{"from":5,"to":6,"promote":false},{"from":23,"to":15,"promote":true}]],[[["73",6],["93",-8],["94",-3],["95",3]],[[7,1]],[{"from":-1,"to":19,"drop":7,"promote":false},{"from":18,"to":9,"promote":false},{"from":19,"to":10,"promote":true}]],[[["11",-8],["13",3],["15",-2],["23",-4],["25",6],["32",-3],["34",5]],[[7,1]],[{"from":-1,"to":7,"drop":7,"promote":false},{"from":8,"to":17,"promote":false},{"from":33,"to":25,"promote":false}]],[[["72",-4],["73",-5],["74",4],["81",4],["82",-2],["91",-8],["93",6]],[[7,1]],[{"from":-1,"to":9,"drop":7,"promote":false},{"from":0,"to":1,"promote":false},{"from":9,"to":10,"promote":true}]],[[["13",-8],["14",6],["15",-5],["21",-3],["35",5]],[[5,1]],[{"from":-1,"to":25,"drop":5,"promote":false},{"from":26,"to":35,"promote":false},{"from":25,"to":34,"promote":false}]],[[["41",6],["45",-1],["55",-4],["61",-8],["64",4],["82",9],["84",7]],[[4,1]],[{"from":-1,"to":13,"drop":4,"promote":false},{"from":3,"to":12,"promote":false},{"from":30,"to":21,"promote":true}]],[[["65",-4],["74",15],["81",-8],["83",14],["93",-3],["94",5],["95",5]],[],[{"from":29,"to":11,"promote":false},{"from":1,"to":0,"promote":false},{"from":11,"to":10,"promote":false}]],[[["52",6],["53",9],["64",-2],["71",-8],["84",-5],["85",-1],["91",14]],[[4,1]],[{"from":-1,"to":12,"drop":4,"promote":false},{"from":2,"to":11,"promote":false},{"from":13,"to":3,"promote":false}]],[[["83",5],["91",-8],["93",-3],["94",-3],["95",3]],[[7,1]],[{"from":-1,"to":9,"drop":7,"promote":false},{"from":0,"to":1,"promote":false},{"from":9,"to":10,"promote":true}]],[[["12",-3],["14",7],["15",15],["21",-8],["35",-2],["45",-3]],[[4,1]],[{"from":35,"to":17,"promote":true},{"from":7,"to":6,"promote":false},{"from":-1,"to":14,"drop":4,"promote":false}]],[[["63",-2],["71",-8],["72",-1],["73",15],["83",-1],["93",15]],[],[{"from":18,"to":10,"promote":false},{"from":2,"to":3,"promote":false},{"from":20,"to":11,"promote":false},{"from":3,"to":4,"promote":false},{"from":11,"to":13,"promote":false}]],[[["32",-2],["34",3],["44",6],["51",-8],["55",-3],["62",-1],["73",14]],[],[{"from":20,"to":12,"promote":false},{"from":4,"to":5,"promote":false},{"from":-1,"to":14,"drop":1,"promote":false},{"from":5,"to":6,"promote":false},{"from":32,"to":16,"promote":true}]],[[["13",-5],["14",5],["31",-8],["32",-1],["33",6],["34",15],["41",-4]],[[6,1]],[{"from":-1,"to":16,"drop":6,"promote":false},{"from":6,"to":7,"promote":false},{"from":16,"to":8,"promote":true},{"from":7,"to":6,"promote":false},{"from":8,"to":16,"promote":false}]],[[["11",-8],["13",-4],["14",-2],["23",9]],[[7,1]],[{"from":-1,"to":17,"drop":7,"promote":false},{"from":8,"to":7,"promote":false},{"from":17,"to":15,"promote":true},{"from":7,"to":8,"promote":false},{"from":15,"to":17,"promote":false}]],[[["13",-4],["15",-4],["25",3],["31",-8],["33",-1],["43",15],["52",9]],[],[{"from":23,"to":14,"promote":false},{"from":6,"to":7,"promote":false},{"from":43,"to":26,"promote":false},{"from":7,"to":8,"promote":false},{"from":-1,"to":17,"drop":4,"promote":false}]],[[["73",3],["74",15],["75",-1],["85",14],["91",-3],["92",4],["93",-8]],[],[{"from":29,"to":28,"promote":false},{"from":18,"to":9,"promote":false},{"from":28,"to":1,"promote":false},{"from":9,"to":18,"promote":false},{"from":37,"to":28,"promote":false}]],[[["12",-8],["13",-4],["14",7],["15",7]],[],[{"from":35,"to":26,"promote":true},{"from":17,"to":7,"promote":false},{"from":26,"to":17,"promote":false},{"from":7,"to":6,"promote":false},{"from":-1,"to":14,"drop":4,"promote":false}]],[[["12",-8],["13",-4],["14",-2],["21",-2],["24",6],["33",6],["35",5]],[[7,1]],[{"from":-1,"to":8,"drop":7,"promote":false},{"from":17,"to":25,"promote":false},{"from":8,"to":26,"promote":true},{"from":25,"to":15,"promote":false},{"from":24,"to":14,"promote":true}]],[[["72",9],["74",-2],["75",3],["83",-2],["92",-8],["93",-5],["95",9]],[[6,1]],[{"from":-1,"to":1,"drop":6,"promote":false},{"from":9,"to":0,"promote":false},{"from":38,"to":19,"promote":false},{"from":18,"to":19,"promote":false},{"from":-1,"to":9,"drop":2,"promote":false}]],[[["11",-8],["12",-5],["23",4],["25",-5],["31",5],["34",15]],[],[{"from":6,"to":7,"promote":false},{"from":8,"to":7,"promote":false},{"from":33,"to":15,"promote":false},{"from":7,"to":8,"promote":false},{"from":15,"to":17,"promote":false}]],[[["73",15],["83",3],["92",-8],["95",-1]],[[4,1]],[{"from":19,"to":0,"promote":true},{"from":9,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false},{"from":0,"to":9,"promote":false},{"from":20,"to":18,"promote":false}]],[[["11",4],["12",-8],["14",-3],["15",9],["22",-4],["23",-2],["33",4]],[],[{"from":8,"to":16,"promote":true},{"from":17,"to":26,"promote":false},{"from":-1,"to":34,"drop":4,"promote":false},{"from":25,"to":34,"promote":false},{"from":44,"to":34,"promote":false}]],[[["33",15],["43",5],["51",-8],["54",-1],["64",4],["73",-5]],[[4,1]],[{"from":24,"to":14,"promote":false},{"from":4,"to":3,"promote":false},{"from":14,"to":13,"promote":false},{"from":3,"to":2,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],[[["11",6],["12",-2],["13",-8],["14",-2],["15",9],["24",-3]],[[6,1]],[{"from":-1,"to":16,"drop":6,"promote":false},{"from":26,"to":25,"promote":false},{"from":16,"to":24,"promote":true},{"from":25,"to":26,"promote":false},{"from":8,"to":16,"promote":false}]],[[["12",-8],["15",-3],["21",-4],["23",-1],["24",15],["34",5]],[],[{"from":33,"to":25,"promote":false},{"from":17,"to":8,"promote":false},{"from":-1,"to":17,"drop":1,"promote":false},{"from":7,"to":17,"promote":false},{"from":25,"to":16,"promote":false}]],[[["11",-8],["13",-4],["15",5],["23",7],["32",-5],["33",-1],["35",6]],[[4,1]],[{"from":-1,"to":17,"drop":4,"promote":false},{"from":8,"to":17,"promote":false},{"from":42,"to":26,"promote":true},{"from":17,"to":8,"promote":false},{"from":-1,"to":17,"drop":4,"promote":false}]],[[["14",5],["15",7],["21",-1],["24",3],["31",-8],["32",-4],["44",15],["55",-4]],[],[{"from":34,"to":15,"promote":true},{"from":6,"to":15,"promote":false},{"from":-1,"to":24,"drop":4,"promote":false},{"from":15,"to":6,"promote":false},{"from":32,"to":14,"promote":false}]]];
const num={1:0,3:0,5:0};
for(const [pieces,hand,line] of bank){
 const depth=line.length;
 puzzleDefs.push([depth+'手詰め・実戦形 '+(++num[depth]),pieces,hand,'逃げ道をふさぎましょう。',line]);
}
// Append only: old indices identify saved retry and daily entries.

puzzleDefs.push(...[
["一手の稽古 001",[["61",-8],["32",14],["63",1],["94",-2],["74",-4]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":12,"drop":5,"promote":false}]],
["一手の稽古 002",[["41",-4],["11",-8],["22",2],["23",15],["34",-5]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":16,"to":7,"promote":true}]],
["一手の稽古 003",[["92",-8],["82",4],["72",-2],["93",-5],["63",15],["95",-5]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":21,"to":18,"promote":false}]],
["一手の稽古 004",[["91",-8],["82",-4],["62",6],["83",15],["84",1],["74",15]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":9,"drop":5,"promote":false}]],
["一手の稽古 005",[["92",-8],["82",4],["73",14],["94",-5],["95",-4],["75",6],["65",-3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":10,"to":0,"promote":true}]],
["一手の稽古 006",[["31",7],["22",-8],["53",15],["54",-1],["44",-2],["14",6],["45",-5],["15",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":35,"to":15,"promote":true}]],
["一手の稽古 007",[["61",-8],["42",7],["83",4],["73",-1],["94",-5],["84",6]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":12,"drop":4,"promote":false}]],
["一手の稽古 008",[["91",-4],["92",-8],["82",6],["72",4],["83",-5],["73",-4],["84",5],["74",7]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":28,"to":19,"promote":false}]],
["一手の稽古 009",[["11",-4],["42",2],["12",-3],["23",4],["13",-8],["25",5],["46",-4]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":43,"to":35,"promote":false}]],
["一手の稽古 010",[["82",-2],["72",14],["93",-8],["63",1],["95",4],["85",5]],[[2,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":27,"drop":2,"promote":false}]],
["一手の稽古 011",[["92",-8],["62",-1],["73",-2],["84",7],["85",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":28,"to":10,"promote":true}]],
["一手の稽古 012",[["11",-8],["42",-3],["23",1],["24",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":25,"to":16,"promote":true}]],
["一手の稽古 013",[["61",-8],["41",6],["42",7],["93",3],["43",-4],["33",5]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":12,"drop":5,"promote":false}]],
["一手の稽古 014",[["91",-8],["71",14],["72",-1],["93",3],["84",-5],["74",7]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":2,"to":1,"promote":false}]],
["一手の稽古 015",[["32",6],["12",-8],["33",3],["23",-5],["44",-2],["34",5],["45",-3],["25",3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":15,"to":7,"promote":true}]],
["一手の稽古 016",[["41",6],["12",-8],["13",-2],["14",6],["35",-4],["25",2]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":16,"drop":5,"promote":false}]],
["一手の稽古 017",[["31",-1],["11",4],["12",-8],["44",14],["24",-4],["15",1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":32,"to":16,"promote":false}]],
["一手の稽古 018",[["61",6],["72",7],["62",7],["93",-8],["73",-3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":11,"to":10,"promote":true}]],
["一手の稽古 019",[["41",6],["33",-3],["13",-8],["44",5],["24",3],["46",14],["16",-4]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":17,"drop":7,"promote":false}]],
["一手の稽古 020",[["13",-8],["45",6],["35",3],["46",-5],["36",-5]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":41,"to":25,"promote":true}]],
["一手の稽古 021",[["41",-3],["21",15],["13",-8],["25",5],["26",4]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":43,"to":34,"promote":false}]],
["一手の稽古 022",[["61",4],["92",-8],["82",4],["83",-1],["84",1],["75",7]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":18,"drop":4,"promote":false}]],
["一手の稽古 023",[["51",-8],["62",2],["33",-3],["54",3],["44",2],["24",-1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":32,"to":14,"promote":true}]],
["一手の稽古 024",[["31",5],["11",4],["12",-8],["43",-4],["45",4],["25",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":43,"to":16,"promote":false}]],
["一手の稽古 025",[["61",7],["32",-8],["12",4],["53",7],["44",-3]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":24,"drop":4,"promote":false}]],
["一手の稽古 026",[["92",-8],["73",3],["94",-4],["84",7],["74",3],["65",6]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":28,"to":10,"promote":true}]],
["一手の稽古 027",[["41",6],["11",-8],["22",2],["12",-2],["43",2],["23",15],["14",-1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":16,"to":7,"promote":true}]],
["一手の稽古 028",[["91",-8],["61",6],["83",2],["63",-5],["94",1],["84",4]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":10,"drop":5,"promote":false}]],
["一手の稽古 029",[["41",-8],["72",-4],["62",4],["52",-2],["73",5],["43",3],["34",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":33,"to":6,"promote":false}]],
["一手の稽古 030",[["71",6],["92",-8],["62",-3],["74",-4],["95",-5],["85",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":2,"to":10,"promote":true}]],
["一手の稽古 031",[["71",-8],["82",-2],["72",-1],["52",6],["42",1],["83",6]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":3,"drop":7,"promote":false}]],
["一手の稽古 032",[["81",-1],["92",-8],["62",14],["83",7],["73",7],["74",-3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":19,"to":18,"promote":true}]],
["一手の稽古 033",[["22",-1],["23",6],["13",-8],["34",7],["35",-5],["25",-2],["15",3],["16",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":33,"to":35,"promote":false}]],
["一手の稽古 034",[["72",-8],["53",-5],["84",15],["64",7]],[[2,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":20,"drop":2,"promote":false}]],
["一手の稽古 035",[["51",6],["41",-4],["31",-2],["11",14],["32",-8],["53",-2],["64",1],["15",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":4,"to":24,"promote":true}]],
["一手の稽古 036",[["81",-8],["61",5],["51",-2],["92",-1],["93",7],["73",7],["63",-4],["54",14]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":20,"to":2,"promote":true}]],
["一手の稽古 037",[["51",-8],["63",-4],["53",-3],["43",6],["54",3]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":14,"drop":5,"promote":false}]],
["一手の稽古 038",[["81",15],["62",1],["93",-8],["64",-5],["85",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":1,"to":19,"promote":false}]],
["一手の稽古 039",[["92",-8],["93",-2],["83",3],["73",4],["74",4],["64",6],["85",-3],["65",-1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":20,"to":10,"promote":true}]],
["一手の稽古 040",[["71",-8],["61",6],["73",-4],["94",-1],["64",4],["54",7]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":11,"drop":5,"promote":false}]],
["一手の稽古 041",[["91",4],["92",-8],["72",-2],["62",-5],["73",14],["94",-4],["85",4],["75",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":20,"to":10,"promote":false}]],
["一手の稽古 042",[["31",14],["11",-1],["12",-8],["13",3],["25",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":6,"to":16,"promote":false}]],
["一手の稽古 043",[["11",-8],["42",-2],["32",4],["12",-5],["23",-3],["24",14]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":7,"drop":7,"promote":false}]],
["一手の稽古 044",[["91",-8],["62",5],["83",-1],["73",5],["74",-5],["64",6]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":20,"to":10,"promote":false}]],
["一手の稽古 045",[["31",-3],["13",-8],["14",3],["25",15],["46",2],["26",3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":43,"to":16,"promote":false}]],
["一手の稽古 046",[["41",-5],["11",15],["32",-8],["53",6],["23",3],["34",-1],["24",5],["55",-3]],[[6,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":7,"drop":6,"promote":false}]],
["一手の稽古 047",[["93",-8],["83",-3],["63",7],["84",-3],["74",5],["76",5],["66",7]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":21,"to":19,"promote":true}]],
["一手の稽古 048",[["82",1],["62",-2],["93",-8],["84",-4],["95",3],["85",-1],["65",6],["86",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":39,"to":19,"promote":true}]],
["一手の稽古 049",[["51",-8],["42",7],["53",-3],["84",3]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":13,"drop":5,"promote":false}]],
["一手の稽古 050",[["21",-8],["52",15],["32",-5],["23",14],["13",-2],["44",6],["24",4]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":13,"to":15,"promote":false}]],
["一手の稽古 051",[["11",-2],["12",-8],["33",14],["23",1],["44",2],["34",7]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":24,"to":16,"promote":false}]],
["一手の稽古 052",[["71",-8],["92",5],["62",-3],["84",3],["74",1],["44",5]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":11,"drop":4,"promote":false}]],
["一手の稽古 053",[["82",-8],["52",6],["74",6],["95",7],["85",-1],["75",7],["65",-5]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":29,"to":9,"promote":true}]],
["一手の稽古 054",[["41",-8],["31",-3],["72",-4],["62",5],["73",15],["23",1],["54",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":31,"to":13,"promote":false}]],
["一手の稽古 055",[["81",-8],["61",-5],["72",2],["73",-3],["63",-2],["94",5],["74",3]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":10,"drop":5,"promote":false}]],
["一手の稽古 056",[["91",-8],["92",6],["93",-5],["73",3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":9,"to":1,"promote":true}]],
["一手の稽古 057",[["91",-8],["81",-4],["71",5],["61",14],["82",1],["72",14],["74",-2],["64",-1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":11,"to":1,"promote":false}]],
["一手の稽古 058",[["51",-8],["82",-2],["42",2],["63",6],["84",2],["34",-4]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":13,"drop":5,"promote":false}]],
["一手の稽古 059",[["61",-5],["51",-8],["64",6],["44",7]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":32,"to":14,"promote":true}]],
["一手の稽古 060",[["92",4],["82",-8],["72",2],["53",-4],["94",5],["64",-2],["54",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":27,"to":19,"promote":false}]],
["一手の稽古 061",[["81",-8],["71",4],["51",5],["93",-3],["94",1]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":10,"drop":5,"promote":false}]],
["一手の稽古 062",[["71",5],["92",-8],["62",-2],["73",14],["95",-3],["75",3],["65",-2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":38,"to":19,"promote":true}]],
["一手の稽古 063",[["21",14],["12",-1],["43",14],["33",4],["13",-8],["44",-3],["15",1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":7,"to":16,"promote":false}]],
["一手の稽古 064",[["92",-8],["83",-3],["73",14],["74",7],["64",-3],["95",-1]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":0,"drop":7,"promote":false}]],
["一手の稽古 065",[["31",7],["42",-2],["23",4],["13",-8],["24",3],["25",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":34,"to":17,"promote":true}]],
["一手の稽古 066",[["71",-4],["61",-3],["92",-8],["82",1],["83",7],["84",4],["65",-4]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":19,"to":18,"promote":true}]],
["一手の稽古 067",[["11",-8],["42",5],["12",-3],["33",4],["23",-1]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":16,"drop":4,"promote":false}]],
["一手の稽古 068",[["61",-8],["72",-5],["42",14],["32",6],["53",15],["74",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":22,"to":4,"promote":false}]],
["一手の稽古 069",[["41",-8],["52",7],["12",-2],["53",1],["23",-2],["54",-2],["44",3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":32,"to":15,"promote":true}]],
["一手の稽古 070",[["41",-8],["32",-4],["12",5],["33",14]],[[5,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":14,"drop":5,"promote":false}]],
["一手の稽古 071",[["41",14],["11",-1],["12",-8],["25",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":43,"to":25,"promote":false}]],
["一手の稽古 072",[["51",-8],["63",6],["53",-4],["74",14]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":21,"to":13,"promote":true}]],
["一手の稽古 073",[["91",5],["93",-8],["83",-1],["94",-4],["74",4],["95",5]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":9,"drop":7,"promote":false}]],
["一手の稽古 074",[["41",6],["33",5],["13",-8],["34",-2],["45",-2],["35",3],["16",-2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":5,"to":25,"promote":true}]],
["一手の稽古 075",[["91",-4],["81",-8],["72",-5],["52",15],["83",14],["94",6],["64",-3]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":13,"to":11,"promote":false}]],
["一手の稽古 076",[["91",-8],["61",5],["82",-1],["73",-2],["84",3]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":9,"drop":4,"promote":false}]],
["一手の稽古 077",[["91",-1],["51",15],["92",1],["82",-8],["52",-4],["84",14],["74",7]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":4,"to":0,"promote":false}]],
["一手の稽古 078",[["91",6],["71",7],["92",-8],["82",-1],["73",3],["94",4]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":2,"to":1,"promote":true}]],
["一手の稽古 079",[["81",-8],["61",6],["51",-3],["72",7],["64",-3]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":9,"drop":4,"promote":false}]],
["一手の稽古 080",[["71",-4],["41",-8],["72",-1],["52",7],["22",5],["53",1],["74",-2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":16,"to":15,"promote":false}]],
["一手の稽古 081",[["61",-3],["21",-4],["32",-8],["63",-4],["43",1],["44",2],["24",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":23,"to":14,"promote":true}]],
["一手の稽古 082",[["21",-8],["43",-2],["33",-5],["23",4],["13",-1],["44",5],["24",6]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":16,"drop":4,"promote":false}]],
["一手の稽古 083",[["31",14],["11",-8],["23",-3],["13",3],["34",4]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":6,"to":7,"promote":false}]],
["一手の稽古 084",[["81",6],["62",-1],["93",-8],["84",7],["85",2],["66",4]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":28,"to":19,"promote":true}]],
["一手の稽古 085",[["41",5],["21",-8],["42",-1],["43",15],["23",4],["54",-3],["34",-3]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":6,"drop":7,"promote":false}]],
["一手の稽古 086",[["61",-8],["63",-5],["53",6],["43",-5],["74",-3],["54",7],["44",6]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":22,"to":2,"promote":true}]],
["一手の稽古 087",[["21",-8],["53",2],["23",-2],["13",14],["34",15]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":33,"to":6,"promote":false}]],
["一手の稽古 088",[["71",14],["61",15],["92",-8],["72",-2],["63",-4],["95",-4]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":18,"drop":7,"promote":false}]],
["一手の稽古 089",[["61",-8],["32",14],["83",-1],["63",5],["43",-3],["74",-5],["64",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":21,"to":12,"promote":false}]],
["一手の稽古 090",[["51",4],["21",-8],["11",-2],["33",2],["13",14],["34",1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":24,"to":6,"promote":true}]],
["一手の稽古 091",[["61",4],["92",-8],["72",14],["93",-5],["83",3],["84",-2],["74",1],["64",-2]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":1,"drop":4,"promote":false}]],
["一手の稽古 092",[["91",-8],["71",-4],["62",2],["93",1],["94",2],["84",-1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":18,"to":9,"promote":true}]],
["一手の稽古 093",[["81",-3],["61",6],["62",-2],["93",-8],["73",-4],["75",3],["65",5]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":3,"to":19,"promote":true}]],
["一手の稽古 094",[["51",-1],["21",-8],["53",1],["23",5],["54",-2],["34",6]],[[4,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":16,"drop":4,"promote":false}]],
["一手の稽古 095",[["91",-8],["81",-1],["71",6],["72",14],["73",5],["94",-2],["84",2],["64",-5]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":11,"to":1,"promote":false}]],
["一手の稽古 096",[["11",-1],["13",-8],["35",5],["25",7],["26",2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":43,"to":25,"promote":true}]],
["一手の稽古 097",[["42",-2],["33",14],["13",-8],["24",-2],["45",1],["25",6]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":35,"drop":7,"promote":false}]],
["一手の稽古 098",[["61",-8],["72",-5],["42",14],["73",2],["74",7],["44",-2]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":20,"to":11,"promote":true}]],
["一手の稽古 099",[["61",14],["93",-8],["63",6],["75",3],["86",-1]],[],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":3,"to":19,"promote":false}]],
["一手の稽古 100",[["22",-2],["13",-8],["34",15],["45",4]],[[7,1]],"王手のあと、玉が逃げられる場所と王手を外す応手が残らないか考えましょう。",[{"from":-1,"to":35,"drop":7,"promote":false}]]
]);
puzzleDefs.push(...[
["実戦形の5手詰め 01",[["81",-3],["41",9],["82",-8],["72",-4],["62",-5],["93",1],["83",-1],["73",-1],["63",-1],["95",7]],[[5,2]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":18,"to":9,"promote":true},{"from":10,"to":2,"promote":false},{"from":-1,"to":10,"drop":5,"promote":false},{"from":2,"to":3,"promote":false},{"from":-1,"to":4,"drop":5,"promote":false}]],
["実戦形の5手詰め 02",[["91",-2],["81",-3],["51",4],["82",-8],["72",-4],["52",15],["42",4],["93",-1],["83",-1],["73",-1]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":13,"to":11,"promote":false},{"from":10,"to":11,"promote":false},{"from":-1,"to":12,"drop":7,"promote":false},{"from":11,"to":2,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 03",[["91",-2],["81",-3],["51",4],["82",-8],["72",-4],["42",15],["93",-1],["83",-1],["73",-1],["85",3]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":14,"to":11,"promote":false},{"from":10,"to":11,"promote":false},{"from":-1,"to":12,"drop":7,"promote":false},{"from":11,"to":2,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 04",[["91",-8],["81",-3],["92",-2],["82",-4],["72",14],["62",9],["93",-1],["83",-1],["73",-1]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":11,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":11,"drop":7,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 05",[["91",-2],["81",-3],["82",-8],["72",-4],["62",15],["93",-1],["83",-1],["73",-1],["53",4],["85",3]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":12,"to":11,"promote":false},{"from":10,"to":11,"promote":false},{"from":-1,"to":12,"drop":7,"promote":false},{"from":11,"to":2,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 06",[["61",-5],["72",-8],["93",-1],["83",-1],["63",-1],["64",15],["95",14]],[[2,1],[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":30,"to":20,"promote":false},{"from":11,"to":1,"promote":false},{"from":-1,"to":10,"drop":7,"promote":false},{"from":1,"to":0,"promote":false},{"from":-1,"to":9,"drop":2,"promote":false}]],
["実戦形の5手詰め 07",[["41",15],["82",-8],["72",-5],["93",-1],["83",-4],["73",-5],["63",-1],["53",9],["64",9]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":1,"drop":5,"promote":false},{"from":10,"to":9,"promote":false},{"from":1,"to":0,"promote":false},{"from":9,"to":10,"promote":false},{"from":5,"to":1,"promote":false}]],
["実戦形の5手詰め 08",[["81",-3],["71",-4],["61",-5],["41",7],["72",-8],["62",1],["93",-1],["73",-1],["63",-1],["74",4]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":5,"to":3,"promote":true},{"from":11,"to":10,"promote":false},{"from":-1,"to":19,"drop":5,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":9,"drop":5,"promote":false}]],
["実戦形の5手詰め 09",[["91",-2],["81",-3],["71",-4],["61",-5],["72",-8],["93",-1],["73",-1],["63",-1],["43",9],["75",9],["65",6]],[[4,2]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":4,"promote":false},{"from":11,"to":12,"promote":false},{"from":-1,"to":22,"drop":4,"promote":false},{"from":12,"to":4,"promote":false},{"from":23,"to":14,"promote":false}]],
["実戦形の5手詰め 10",[["81",-3],["71",-4],["61",-5],["51",7],["72",-8],["32",9],["93",-1],["73",-1],["63",-1],["85",15]],[[4,1],[6,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":4,"promote":false},{"from":11,"to":12,"promote":false},{"from":-1,"to":22,"drop":6,"promote":false},{"from":12,"to":4,"promote":false},{"from":15,"to":14,"promote":false}]],
["実戦形の5手詰め 11",[["91",-8],["81",-3],["92",-2],["82",-4],["72",14],["62",14],["93",-1],["83",-1],["73",-1],["95",1]],[[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":11,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":2,"drop":4,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 12",[["91",-2],["81",-3],["31",7],["82",-8],["72",-4],["62",14],["52",-5],["83",-1],["73",-1]],[[4,1],[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":12,"to":2,"promote":false},{"from":10,"to":9,"promote":false},{"from":-1,"to":18,"drop":4,"promote":false},{"from":1,"to":18,"promote":false},{"from":-1,"to":10,"drop":7,"promote":false}]],
["実戦形の5手詰め 13",[["91",-2],["81",-3],["61",-5],["51",9],["82",-8],["52",-5],["93",-1],["63",-1],["84",14],["55",4]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":5,"promote":false},{"from":10,"to":2,"promote":false},{"from":4,"to":3,"promote":false},{"from":2,"to":3,"promote":false},{"from":-1,"to":11,"drop":5,"promote":false}]],
["実戦形の5手詰め 14",[["91",-2],["81",-3],["71",-4],["61",-5],["31",14],["72",-8],["93",-1],["73",-1],["63",-1],["94",9]],[[5,2]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":5,"promote":false},{"from":11,"to":12,"promote":false},{"from":-1,"to":22,"drop":5,"promote":false},{"from":12,"to":4,"promote":false},{"from":6,"to":14,"promote":false}]],
["実戦形の5手詰め 15",[["91",-2],["81",-3],["71",-4],["61",-5],["41",6],["72",-8],["93",-1],["73",-1],["63",-1],["74",4],["55",9]],[[3,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":5,"to":21,"promote":true},{"from":11,"to":10,"promote":false},{"from":-1,"to":19,"drop":1,"promote":false},{"from":10,"to":9,"promote":false},{"from":-1,"to":28,"drop":3,"promote":false}]],
["実戦形の5手詰め 16",[["91",-2],["71",-4],["61",-5],["41",5],["72",-8],["93",-1],["73",-1],["84",15],["95",1]],[[4,1],[6,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":1,"drop":6,"promote":false},{"from":11,"to":12,"promote":false},{"from":-1,"to":21,"drop":4,"promote":false},{"from":12,"to":22,"promote":false},{"from":28,"to":31,"promote":false}]],
["実戦形の5手詰め 17",[["91",-8],["81",-3],["92",-2],["82",-4],["62",9],["93",15],["83",-1],["73",-1],["85",3]],[[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":18,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":2,"drop":4,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 18",[["91",-2],["81",-3],["71",-4],["61",-5],["72",-8],["93",-1],["63",-1],["43",15],["85",7]],[[3,1],[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":5,"promote":false},{"from":11,"to":12,"promote":false},{"from":-1,"to":31,"drop":3,"promote":false},{"from":12,"to":4,"promote":false},{"from":23,"to":14,"promote":false}]],
["実戦形の5手詰め 19",[["91",-2],["81",-3],["51",15],["31",9],["72",-8],["62",4],["93",-1],["63",-1]],[[5,1],[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":4,"to":2,"promote":false},{"from":11,"to":19,"promote":false},{"from":-1,"to":10,"drop":7,"promote":false},{"from":19,"to":27,"promote":false},{"from":-1,"to":37,"drop":5,"promote":false}]],
["実戦形の5手詰め 20",[["91",-8],["81",-3],["51",4],["92",-2],["93",-1],["73",-1],["94",15]],[[3,1],[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":3,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":2,"drop":4,"promote":false},{"from":10,"to":11,"promote":false},{"from":4,"to":12,"promote":true}]],
["実戦形の5手詰め 21",[["91",-2],["81",-3],["71",-4],["61",-5],["51",15],["72",-8],["83",-1],["73",-1],["63",-1],["74",3],["64",9]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":10,"drop":7,"promote":false},{"from":2,"to":10,"promote":false},{"from":4,"to":3,"promote":false},{"from":11,"to":3,"promote":false},{"from":-1,"to":12,"drop":5,"promote":false}]],
["実戦形の5手詰め 22",[["91",-2],["81",-3],["71",-4],["61",-5],["72",-8],["63",-1],["64",6],["54",9],["95",3]],[[4,1],[6,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":6,"promote":false},{"from":11,"to":12,"promote":false},{"from":31,"to":22,"promote":false},{"from":12,"to":4,"promote":false},{"from":-1,"to":14,"drop":4,"promote":false}]],
["実戦形の5手詰め 23",[["91",-2],["81",-3],["61",-5],["82",-8],["72",6],["52",-5],["42",9],["93",-1],["73",-1],["63",-1],["55",4]],[[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":19,"drop":4,"promote":false},{"from":10,"to":2,"promote":false},{"from":11,"to":3,"promote":true},{"from":2,"to":3,"promote":false},{"from":-1,"to":11,"drop":5,"promote":false}]],
["実戦形の5手詰め 24",[["91",-8],["81",-3],["92",-2],["72",-5],["93",-1],["83",14],["73",5]],[[3,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":19,"to":9,"promote":false},{"from":0,"to":9,"promote":false},{"from":-1,"to":28,"drop":3,"promote":false},{"from":9,"to":0,"promote":false},{"from":-1,"to":9,"drop":2,"promote":false}]],
["実戦形の5手詰め 25",[["91",-2],["81",-3],["41",15],["82",-8],["83",-4],["73",-5],["63",-1],["53",14]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":22,"to":2,"promote":false},{"from":10,"to":9,"promote":false},{"from":-1,"to":18,"drop":5,"promote":false},{"from":1,"to":18,"promote":false},{"from":2,"to":1,"promote":false}]],
["実戦形の5手詰め 26",[["91",-8],["61",14],["92",-2],["82",-4],["93",-1],["73",-1],["43",4],["84",15]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":28,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":19,"drop":7,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 27",[["91",-8],["92",-2],["82",-4],["72",-5],["93",-1],["83",-1],["73",7],["74",15]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":1,"drop":5,"promote":false},{"from":0,"to":1,"promote":false},{"from":20,"to":11,"promote":true},{"from":1,"to":0,"promote":false},{"from":-1,"to":1,"drop":5,"promote":false}]],
["実戦形の5手詰め 28",[["91",-2],["81",-3],["71",-4],["61",-5],["72",-8],["93",-1],["73",-1],["63",-1],["53",7],["74",9]],[[3,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":22,"to":21,"promote":true},{"from":11,"to":10,"promote":false},{"from":-1,"to":19,"drop":1,"promote":false},{"from":10,"to":9,"promote":false},{"from":-1,"to":28,"drop":3,"promote":false}]],
["実戦形の5手詰め 29",[["91",-8],["81",-3],["92",-2],["82",-4],["62",14],["93",9],["83",-1],["73",-1],["94",1]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":18,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":11,"drop":7,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 30",[["91",-8],["81",-3],["51",14],["92",-2],["82",-4],["72",-5],["93",-1],["94",9],["84",3]],[[3,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":28,"to":9,"promote":true},{"from":0,"to":9,"promote":false},{"from":-1,"to":28,"drop":3,"promote":false},{"from":9,"to":0,"promote":false},{"from":-1,"to":9,"drop":2,"promote":false}]],
["実戦形の5手詰め 31",[["91",-2],["61",-5],["72",-8],["62",4],["93",-1],["83",-1],["73",-1],["74",7],["65",1]],[[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":29,"to":20,"promote":true},{"from":11,"to":1,"promote":false},{"from":-1,"to":10,"drop":1,"promote":false},{"from":1,"to":9,"promote":false},{"from":-1,"to":1,"drop":4,"promote":false}]],
["実戦形の5手詰め 32",[["91",-2],["81",-3],["61",14],["82",-8],["62",-5],["93",-1],["83",-1],["63",-1],["75",7]],[[3,1],[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":38,"to":2,"promote":true},{"from":10,"to":9,"promote":false},{"from":-1,"to":28,"drop":3,"promote":false},{"from":19,"to":28,"promote":false},{"from":-1,"to":19,"drop":4,"promote":false}]],
["実戦形の5手詰め 33",[["51",15],["82",-8],["72",-5],["93",-1],["83",-4],["63",-1],["65",3]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":1,"drop":5,"promote":false},{"from":10,"to":9,"promote":false},{"from":1,"to":0,"promote":false},{"from":9,"to":10,"promote":false},{"from":4,"to":1,"promote":false}]],
["実戦形の5手詰め 34",[["31",15],["82",-8],["72",-5],["93",-1],["83",-4],["73",-5],["63",-1],["64",4],["65",9]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":1,"drop":5,"promote":false},{"from":10,"to":9,"promote":false},{"from":1,"to":0,"promote":false},{"from":9,"to":10,"promote":false},{"from":6,"to":1,"promote":false}]],
["実戦形の5手詰め 35",[["91",-8],["92",-2],["82",-4],["72",-5],["32",9],["93",-1],["83",-1],["73",9],["74",7]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":1,"drop":7,"promote":false},{"from":0,"to":1,"promote":false},{"from":20,"to":11,"promote":false},{"from":1,"to":0,"promote":false},{"from":-1,"to":1,"drop":5,"promote":false}]],
["実戦形の5手詰め 36",[["91",-8],["81",-3],["82",-4],["72",15],["62",9],["93",-1],["83",-1],["73",-1],["53",1]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":11,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":11,"drop":7,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":9,"drop":4,"promote":false}]],
["実戦形の5手詰め 37",[["91",-8],["81",-3],["61",4],["92",-2],["82",-4],["62",15],["32",9],["93",-1],["83",-1]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":12,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":11,"drop":5,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 38",[["91",-8],["81",-3],["92",-2],["82",-4],["93",-1],["83",-1],["73",9],["75",15],["65",3]],[[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":20,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":2,"drop":4,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 39",[["81",-3],["71",-4],["61",-5],["72",-8],["93",-1],["73",-1],["74",9],["54",9],["95",6]],[[5,1],[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":31,"to":21,"promote":false},{"from":11,"to":10,"promote":false},{"from":-1,"to":19,"drop":5,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":9,"drop":7,"promote":false}]],
["実戦形の5手詰め 40",[["91",-8],["81",-3],["82",-4],["93",-1],["83",-1],["43",9],["94",3],["75",15]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":27,"to":10,"promote":true},{"from":0,"to":10,"promote":false},{"from":-1,"to":11,"drop":7,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":9,"drop":4,"promote":false}]],
["実戦形の5手詰め 41",[["91",-2],["81",-3],["61",14],["41",15],["82",-8],["72",-4],["62",-5],["83",-1],["73",-1],["63",-1],["55",1]],[[4,1],[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":3,"to":2,"promote":false},{"from":10,"to":9,"promote":false},{"from":-1,"to":18,"drop":4,"promote":false},{"from":1,"to":18,"promote":false},{"from":-1,"to":10,"drop":5,"promote":false}]],
["実戦形の5手詰め 42",[["81",-3],["71",-4],["61",-5],["72",-8],["93",-1],["84",15],["74",14]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":28,"to":19,"promote":false},{"from":11,"to":12,"promote":false},{"from":29,"to":21,"promote":false},{"from":12,"to":4,"promote":false},{"from":-1,"to":5,"drop":7,"promote":false}]],
["実戦形の5手詰め 43",[["91",-2],["81",-3],["71",-4],["61",-5],["72",-8],["93",6],["83",-1],["73",-1],["43",15]],[[3,2]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":30,"drop":3,"promote":false},{"from":11,"to":12,"promote":false},{"from":-1,"to":31,"drop":3,"promote":false},{"from":12,"to":4,"promote":false},{"from":23,"to":14,"promote":false}]],
["実戦形の5手詰め 44",[["91",-8],["81",-3],["92",-2],["72",6],["93",-1],["73",-1],["63",9],["64",4]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":11,"to":1,"promote":true},{"from":0,"to":1,"promote":false},{"from":-1,"to":11,"drop":5,"promote":false},{"from":1,"to":0,"promote":false},{"from":-1,"to":19,"drop":3,"promote":false}]],
["実戦形の5手詰め 45",[["91",-8],["81",-3],["31",15],["92",-2],["32",9],["93",-1],["73",-1],["94",14]],[[5,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":6,"to":1,"promote":false},{"from":0,"to":1,"promote":false},{"from":-1,"to":11,"drop":5,"promote":false},{"from":1,"to":0,"promote":false},{"from":-1,"to":19,"drop":3,"promote":false}]],
["実戦形の5手詰め 46",[["91",-8],["81",-3],["61",15],["31",4],["92",-2],["82",-4],["52",15],["93",-1],["83",-1],["73",-1]],[[4,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":13,"to":10,"promote":false},{"from":0,"to":10,"promote":false},{"from":-1,"to":2,"drop":4,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["実戦形の5手詰め 47",[["91",-2],["81",-3],["61",-5],["72",-8],["32",4],["93",-1],["83",-1],["63",-1],["53",3],["55",6]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":10,"drop":7,"promote":false},{"from":11,"to":2,"promote":false},{"from":22,"to":3,"promote":true},{"from":2,"to":3,"promote":false},{"from":-1,"to":12,"drop":5,"promote":false}]],
["実戦形の5手詰め 48",[["91",-2],["81",-3],["82",-8],["72",-4],["52",-5],["93",-1],["83",-1],["73",-1],["63",5],["74",9],["54",14]],[[3,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":21,"to":11,"promote":false},{"from":10,"to":9,"promote":false},{"from":-1,"to":28,"drop":3,"promote":false},{"from":19,"to":28,"promote":false},{"from":-1,"to":19,"drop":4,"promote":false}]],
["実戦形の5手詰め 49",[["41",15],["82",-8],["72",-4],["83",-1],["73",-1],["63",-1],["94",1],["74",9]],[[2,1],[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":9,"drop":7,"promote":false},{"from":10,"to":9,"promote":false},{"from":-1,"to":18,"drop":2,"promote":false},{"from":9,"to":10,"promote":false},{"from":5,"to":0,"promote":false}]],
["実戦形の5手詰め 50",[["91",-2],["81",-3],["61",-5],["82",-8],["52",-5],["42",6],["93",-1],["83",-1],["73",1],["63",-1],["74",15]],[[7,1]],"持ち駒を使い切り、連続王手で詰ませましょう。",[{"from":-1,"to":11,"drop":7,"promote":false},{"from":3,"to":11,"promote":false},{"from":20,"to":11,"promote":true},{"from":10,"to":9,"promote":false},{"from":-1,"to":10,"drop":5,"promote":false}]]
]);
puzzleDefs.push(...[
["1手詰め 練習 001",[["62",-4],["32",-1],["53",-8],["43",-1],["64",-2],["34",4],["45",7],["66",9]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":41,"to":23,"promote":true}]],
["1手詰め 練習 002",[["21",15],["32",-1],["23",-3],["13",-8],["24",-1],["14",-1],["46",15]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":16,"drop":4,"promote":false}]],
["1手詰め 練習 003",[["91",-3],["81",-1],["71",5],["61",9],["92",-8],["82",-2],["94",1],["74",-2]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":18,"drop":5,"promote":false}]],
["1手詰め 練習 004",[["51",14],["62",-1],["12",7],["63",2],["43",-8],["33",-3],["23",-4],["54",-1],["34",-2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":17,"to":14,"promote":true}]],
["1手詰め 練習 005",[["41",-1],["31",-3],["21",-8],["11",-5],["42",9],["32",-1],["23",-2],["13",-1],["54",15],["24",3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":14,"to":15,"promote":false}]],
["1手詰め 練習 006",[["61",7],["92",-2],["72",14],["93",-8],["83",-2],["94",-5],["84",-4],["74",1],["85",5],["75",-1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":4,"promote":false}]],
["1手詰め 練習 007",[["11",9],["23",-4],["13",-1],["34",4],["24",-8],["14",-2],["25",-5],["36",15]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":51,"to":43,"promote":false}]],
["1手詰め 練習 008",[["41",4],["31",-1],["21",-8],["11",-1],["42",-1],["32",7],["22",-1],["12",-5],["24",5]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":24,"drop":3,"promote":false}]],
["1手詰め 練習 009",[["22",14],["53",2],["43",-4],["33",-2],["23",-2],["44",-5],["34",-8],["14",14],["35",-1],["47",5]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":16,"to":25,"promote":false}]],
["1手詰め 練習 010",[["61",-4],["92",15],["62",-1],["73",-8],["84",-1],["74",-1],["64",1],["85",-4],["56",3]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":19,"drop":7,"promote":false}]],
["1手詰め 練習 011",[["91",5],["81",-2],["82",-5],["93",7],["83",-1],["73",-8],["84",-2],["65",15]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":21,"drop":5,"promote":false}]],
["1手詰め 練習 012",[["11",15],["32",9],["33",-1],["23",5],["13",-1],["24",-1],["14",-8],["25",-4]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":8,"to":26,"promote":false}]],
["1手詰め 練習 013",[["51",-2],["41",-8],["31",-1],["62",7],["52",-3],["42",-1],["22",5],["33",9],["64",9]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":22,"drop":3,"promote":false}]],
["1手詰め 練習 014",[["52",-5],["63",-8],["53",-1],["43",-4],["54",-3],["44",3],["75",15],["65",-2]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":30,"drop":2,"promote":false}]],
["1手詰め 練習 015",[["21",15],["22",-1],["33",6],["23",-2],["13",-8],["14",-1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":7,"to":16,"promote":false}]],
["1手詰め 練習 016",[["23",7],["74",9],["54",-8],["44",-1],["34",-4],["65",-2],["55",-1],["36",3]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":21,"drop":6,"promote":false}]],
["1手詰め 練習 017",[["91",-3],["71",15],["61",6],["92",-8],["82",-1],["62",2],["93",-1],["73",1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":1,"drop":4,"promote":false}]],
["1手詰め 練習 018",[["21",-5],["11",4],["22",-4],["12",-4],["23",-3],["13",-8],["35",9],["46",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":42,"to":34,"promote":false}]],
["1手詰め 練習 019",[["51",-1],["31",-8],["21",-5],["11",-5],["32",-1],["22",-3],["53",2],["43",-4],["33",4],["44",1]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":14,"drop":5,"promote":false}]],
["1手詰め 練習 020",[["61",-8],["82",4],["72",-4],["62",-2],["52",-1],["63",3],["53",1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":10,"to":2,"promote":true}]],
["1手詰め 練習 021",[["91",-1],["71",-8],["51",9],["82",-1],["72",-3],["62",-2],["73",-4],["53",1],["84",6]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":3,"drop":7,"promote":false}]],
["1手詰め 練習 022",[["61",-8],["51",-2],["62",-1],["52",-1],["63",4],["34",7]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":11,"drop":5,"promote":false}]],
["1手詰め 練習 023",[["63",-2],["23",2],["54",-8],["65",-2],["55",-1],["66",-5],["56",3],["26",3]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":32,"drop":5,"promote":false}]],
["1手詰め 練習 024",[["71",-8],["61",-1],["51",4],["82",7],["72",-1],["62",-3],["52",-1],["94",3],["44",6]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":1,"drop":5,"promote":false}]],
["1手詰め 練習 025",[["71",-2],["61",-2],["51",-1],["82",6],["62",-8],["42",-1],["32",14],["73",-1],["54",4]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":21,"drop":5,"promote":false}]],
["1手詰め 練習 026",[["91",7],["81",-1],["71",-8],["51",-3],["92",9],["82",-2],["62",-1],["64",1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":0,"to":1,"promote":true}]],
["1手詰め 練習 027",[["31",-2],["21",-5],["22",-5],["12",-2],["13",-8],["44",5],["34",15],["14",-2],["45",6],["36",4]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":34,"drop":6,"promote":false}]],
["1手詰め 練習 028",[["91",14],["61",-8],["51",-1],["72",-1],["52",-3],["83",-4],["53",5],["54",9]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":12,"drop":5,"promote":false}]],
["1手詰め 練習 029",[["52",14],["22",-2],["12",15],["33",-3],["44",-8],["65",-3],["55",-1],["45",-1],["56",1],["46",5]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":33,"drop":7,"promote":false}]],
["1手詰め 練習 030",[["32",14],["33",-1],["34",-4],["24",-8],["25",-2],["46",-1],["16",-1],["47",3],["17",6]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":35,"drop":5,"promote":false}]],
["1手詰め 練習 031",[["21",-8],["11",-5],["42",5],["32",-1],["22",-5],["12",-4],["53",3],["13",-1],["14",4]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":6,"drop":7,"promote":false}]],
["1手詰め 練習 032",[["91",-2],["81",-8],["71",-1],["72",-3],["52",2],["93",9],["83",-1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":4,"promote":false}]],
["1手詰め 練習 033",[["83",-1],["73",-3],["63",-4],["94",6],["74",-8],["54",3],["65",7],["77",4]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":38,"drop":5,"promote":false}]],
["1手詰め 練習 034",[["91",-1],["81",-2],["71",14],["92",-8],["83",-1],["74",-1],["64",6]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":18,"drop":4,"promote":false}]],
["1手詰め 練習 035",[["52",5],["63",-3],["43",-8],["33",-1],["54",-2],["44",-4],["45",5]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":14,"drop":7,"promote":false}]],
["1手詰め 練習 036",[["71",-8],["61",-3],["51",-1],["72",-3],["62",-1],["73",15],["44",3]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":5,"promote":false}]],
["1手詰め 練習 037",[["51",9],["31",-1],["21",-8],["52",9],["32",-5],["22",-1],["33",-3],["23",-4],["13",15],["34",14]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":8,"drop":7,"promote":false}]],
["1手詰め 練習 038",[["81",-3],["71",-8],["61",-1],["82",-1],["63",14],["53",-2],["44",9]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":11,"drop":2,"promote":false}]],
["1手詰め 練習 039",[["71",-5],["61",-8],["72",7],["62",-5],["52",-4],["42",9],["73",5]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":4,"drop":5,"promote":false}]],
["1手詰め 練習 040",[["61",-8],["41",14],["72",-1],["62",-1],["52",-1],["63",5]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":4,"drop":7,"promote":false}]],
["1手詰め 練習 041",[["32",-1],["23",-1],["13",-1],["44",5],["14",-8],["35",14],["25",-2],["36",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":42,"to":43,"promote":false}]],
["1手詰め 練習 042",[["81",14],["61",5],["92",-4],["93",-8],["83",-3],["73",6],["94",-1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":1,"to":10,"promote":false}]],
["1手詰め 練習 043",[["71",-1],["61",-8],["41",-1],["72",-2],["52",-4],["32",1],["83",-1],["73",9],["33",3],["84",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":20,"to":12,"promote":false}]],
["1手詰め 練習 044",[["81",-2],["92",-4],["82",-4],["72",1],["93",-8],["83",4],["73",-5],["84",-1],["65",6],["86",14]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":27,"drop":4,"promote":false}]],
["1手詰め 練習 045",[["51",-4],["41",-8],["31",-2],["62",6],["32",-1],["73",6],["63",-3],["23",5]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":12,"to":4,"promote":true}]],
["1手詰め 練習 046",[["21",-1],["11",-2],["32",1],["12",-8],["23",-2],["24",-5],["14",9],["15",2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":35,"to":26,"promote":false}]],
["1手詰め 練習 047",[["41",-2],["31",-5],["21",-8],["11",-1],["42",-4],["22",-1],["53",9],["33",-5],["23",14],["24",7]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":26,"drop":3,"promote":false}]],
["1手詰め 練習 048",[["81",-5],["71",-1],["92",-1],["72",-8],["52",5],["83",2],["63",-1],["53",-1],["74",4]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":3,"drop":6,"promote":false}]],
["1手詰め 練習 049",[["92",-1],["82",-5],["93",-8],["84",-4],["64",1],["75",2],["76",14]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":27,"drop":4,"promote":false}]],
["1手詰め 練習 050",[["51",-4],["41",-1],["31",-8],["21",-5],["32",-1],["22",-5],["33",4],["34",15]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":23,"drop":3,"promote":false}]],
["1手詰め 練習 051",[["81",9],["92",-8],["82",-3],["93",-1],["83",-3],["73",-2],["84",-1],["75",6],["65",3]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":0,"drop":7,"promote":false}]],
["1手詰め 練習 052",[["71",15],["42",-2],["53",-8],["43",-3],["44",-1],["85",6],["55",1]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":31,"drop":7,"promote":false}]],
["1手詰め 練習 053",[["41",-2],["31",-8],["21",-1],["42",-1],["22",-2],["12",4],["53",-1],["33",4],["13",14],["44",15]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":25,"drop":3,"promote":false}]],
["1手詰め 練習 054",[["31",-3],["22",-4],["12",-1],["23",-1],["13",-8],["34",5],["25",14]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":35,"drop":4,"promote":false}]],
["1手詰め 練習 055",[["81",-2],["92",-8],["93",-1],["83",-1],["94",7],["95",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":27,"to":18,"promote":true}]],
["1手詰め 練習 056",[["21",-8],["11",-1],["32",-1],["12",-4],["33",15],["14",1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":16,"drop":4,"promote":false}]],
["1手詰め 練習 057",[["81",15],["92",-1],["93",-8],["83",-1],["84",-3],["85",5],["66",15]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":6,"promote":false}]],
["1手詰め 練習 058",[["61",-2],["51",-1],["62",-4],["52",-8],["73",4],["64",5],["55",9],["45",15]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":5,"drop":6,"promote":false}]],
["1手詰め 練習 059",[["11",15],["22",-1],["43",5],["33",-1],["23",-8],["34",-4],["14",-1],["35",4]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":34,"drop":2,"promote":false}]],
["1手詰め 練習 060",[["71",-1],["61",4],["51",-4],["82",-1],["62",-8],["52",-1],["43",9],["75",3],["45",2]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":21,"drop":7,"promote":false}]],
["1手詰め 練習 061",[["82",14],["73",-1],["94",-1],["84",-8],["74",-2],["76",6]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":37,"drop":7,"promote":false}]],
["1手詰め 練習 062",[["12",-4],["33",6],["23",-1],["13",-8],["14",-1],["35",3],["46",14],["26",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":42,"to":25,"promote":true}]],
["1手詰め 練習 063",[["22",-1],["43",15],["33",-3],["23",-8],["14",-1],["35",6],["15",9]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":26,"drop":7,"promote":false}]],
["1手詰め 練習 064",[["71",-4],["61",-8],["51",-4],["72",-5],["52",-3],["83",1],["63",4],["44",7],["34",5]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":22,"drop":3,"promote":false}]],
["1手詰め 練習 065",[["81",-2],["71",-8],["92",-5],["82",-1],["72",-1],["52",-2],["73",7],["53",-1],["74",15]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":20,"to":11,"promote":true}]],
["1手詰め 練習 066",[["63",-3],["53",-1],["64",-1],["54",-8],["46",15],["36",4],["67",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":50,"to":41,"promote":false}]],
["1手詰め 練習 067",[["81",-5],["92",-8],["82",-2],["62",5],["83",-1],["63",6],["94",-1],["84",15],["74",-1]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":18,"drop":2,"promote":false}]],
["1手詰め 練習 068",[["71",-8],["61",-1],["92",14],["72",-5],["62",-5],["73",2]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":4,"promote":false}]],
["1手詰め 練習 069",[["51",-1],["62",15],["32",-1],["22",-1],["33",-8],["13",-1],["44",-1],["24",-2],["45",9],["35",1],["66",2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":41,"to":33,"promote":false}]],
["1手詰め 練習 070",[["61",15],["51",-5],["41",-8],["31",-2],["32",-1],["22",-1],["53",-2],["33",15],["23",4],["74",5]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":14,"drop":2,"promote":false}]],
["1手詰め 練習 071",[["91",-2],["92",-8],["82",-1],["72",15],["93",-5],["75",14]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":1,"drop":4,"promote":false}]],
["1手詰め 練習 072",[["11",-3],["42",15],["22",-3],["12",-4],["33",4],["23",-2],["13",-8],["14",-1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":14,"to":16,"promote":false}]],
["1手詰め 練習 073",[["53",7],["33",-1],["23",6],["13",7],["24",-8],["14",-5],["35",-3],["15",-1],["46",1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":26,"to":35,"promote":true}]],
["1手詰め 練習 074",[["53",-1],["33",9],["44",-8],["34",-1],["24",-1],["55",-4],["25",15],["46",4],["36",5]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":43,"to":33,"promote":false}]],
["1手詰め 練習 075",[["71",-2],["92",-4],["82",-2],["93",-8],["94",-1],["84",7],["96",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":45,"to":27,"promote":false}]],
["1手詰め 練習 076",[["71",6],["61",-1],["51",-1],["41",-8],["31",-3],["21",-1],["32",-1],["22",14],["63",-4],["53",5]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":14,"drop":4,"promote":false}]],
["1手詰め 練習 077",[["81",-5],["92",-8],["82",-1],["83",-3],["84",6],["75",14]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":18,"drop":2,"promote":false}]],
["1手詰め 練習 078",[["71",-2],["92",-3],["82",-8],["93",-2],["83",6],["63",9],["84",-5],["64",-1],["85",7],["65",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":19,"to":9,"promote":true}]],
["1手詰め 練習 079",[["81",-3],["71",-8],["61",-4],["92",4],["62",-1],["73",5],["84",6],["74",6]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":19,"drop":3,"promote":false}]],
["1手詰め 練習 080",[["21",-8],["11",-1],["42",15],["32",-5],["22",-3],["23",14],["13",-3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":14,"to":15,"promote":false}]],
["1手詰め 練習 081",[["92",-1],["82",7],["93",-8],["73",-1],["84",-1],["95",4],["85",7],["96",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":10,"to":28,"promote":true}]],
["1手詰め 練習 082",[["81",-3],["71",-8],["61",-4],["72",-1],["62",-5],["93",-1],["73",14],["53",-3],["94",15],["64",9]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":6,"promote":false}]],
["1手詰め 練習 083",[["12",6],["53",15],["23",-5],["13",-1],["24",-8],["14",-5],["15",-2],["17",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":22,"to":25,"promote":false}]],
["1手詰め 練習 084",[["21",-8],["11",-2],["32",-1],["12",-3],["53",9],["33",15],["13",-3],["44",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":24,"to":16,"promote":false}]],
["1手詰め 練習 085",[["41",4],["31",-8],["21",-1],["42",-1],["22",-3],["33",3],["34",1]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":15,"drop":2,"promote":false}]],
["1手詰め 練習 086",[["92",-2],["72",-2],["62",-4],["93",1],["83",4],["73",-8],["94",3],["74",-2],["96",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":19,"to":29,"promote":true}]],
["1手詰め 練習 087",[["81",15],["72",14],["73",-1],["53",-3],["94",3],["74",-8],["64",-5],["85",-1],["65",-1],["96",-5],["76",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":1,"to":37,"promote":false}]],
["1手詰め 練習 088",[["81",9],["92",-1],["72",4],["93",-8],["73",-1],["63",1],["94",-3],["84",-1],["75",-4]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":6,"promote":false}]],
["1手詰め 練習 089",[["71",-1],["61",-8],["82",-1],["72",-2],["62",-2],["42",-2],["53",4],["44",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":22,"to":12,"promote":true}]],
["1手詰め 練習 090",[["12",9],["43",-1],["13",6],["44",-2],["34",-8],["45",-4],["25",-2],["15",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":26,"to":34,"promote":true}]],
["1手詰め 練習 091",[["92",-3],["72",-2],["93",-1],["83",-8],["63",6],["84",-1],["64",-1],["75",2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":21,"to":11,"promote":true}]],
["1手詰め 練習 092",[["32",-1],["22",5],["13",-5],["24",-1],["14",-8],["15",-1],["36",4]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":52,"drop":3,"promote":false}]],
["1手詰め 練習 093",[["71",-2],["61",-8],["72",-4],["52",-2],["93",14],["73",-1],["63",3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":18,"to":2,"promote":false}]],
["1手詰め 練習 094",[["22",1],["13",-1],["44",1],["34",4],["24",-1],["14",-8],["15",-3]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":25,"drop":6,"promote":false}]],
["1手詰め 練習 095",[["42",14],["22",-1],["12",-3],["13",-8],["34",5],["14",-1],["15",14],["26",3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":44,"to":35,"promote":false}]],
["1手詰め 練習 096",[["62",-1],["83",-5],["84",-5],["74",-8],["85",-1],["75",-5],["65",1],["55",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":40,"to":30,"promote":false}]],
["1手詰め 練習 097",[["21",-5],["52",14],["42",-2],["32",-8],["12",6],["23",-1],["44",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":32,"to":14,"promote":true}]],
["1手詰め 練習 098",[["71",-3],["61",-8],["51",-4],["41",5],["52",-3],["73",14],["54",9]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":5,"to":4,"promote":false}]],
["1手詰め 練習 099",[["81",6],["92",-4],["82",-4],["93",-8],["94",-1],["74",14],["65",4]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":1,"to":9,"promote":true}]],
["1手詰め 練習 100",[["91",-1],["81",-8],["92",-4],["82",-1],["72",-1],["62",14],["52",15],["63",-1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":12,"to":11,"promote":false}]],
["1手詰め 練習 101",[["41",-8],["31",-2],["42",-5],["32",-1],["22",9],["63",9],["43",15]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":21,"to":13,"promote":false}]],
["1手詰め 練習 102",[["71",14],["21",-3],["62",15],["63",14],["43",-8],["33",-1],["54",-5],["44",-4],["34",-3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":12,"to":13,"promote":false}]],
["1手詰め 練習 103",[["91",-1],["71",7],["92",-8],["82",-3],["72",6],["93",-4],["94",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":2,"to":1,"promote":true}]],
["1手詰め 練習 104",[["92",-4],["83",-4],["94",-8],["95",-1],["85",-1],["96",15],["97",2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":45,"to":36,"promote":false}]],
["1手詰め 練習 105",[["91",-3],["81",-8],["92",-1],["82",-3],["72",-5],["62",9],["52",7],["63",-5],["94",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":12,"to":11,"promote":false}]],
["1手詰め 練習 106",[["31",-3],["21",-8],["11",-1],["42",15],["32",-1],["33",1],["34",9]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":14,"to":15,"promote":false}]],
["1手詰め 練習 107",[["51",14],["72",-3],["52",-1],["42",-1],["32",14],["53",-8],["44",-2],["34",-1],["65",4]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":15,"to":31,"promote":false}]],
["1手詰め 練習 108",[["61",-8],["51",-2],["82",15],["72",-4],["52",-1],["63",3],["53",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":10,"to":2,"promote":false}]],
["1手詰め 練習 109",[["12",6],["33",4],["13",-1],["44",15],["24",-2],["14",-8],["25",-3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":32,"to":34,"promote":false}]],
["1手詰め 練習 110",[["83",7],["33",1],["64",-1],["54",-8],["44",-3],["34",15],["65",-2],["55",-1],["56",-2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":19,"to":23,"promote":true}]],
["1手詰め 練習 111",[["31",-8],["21",-4],["42",-1],["32",-2],["22",-5],["43",1],["64",2],["44",15]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":23,"to":14,"promote":true}]],
["1手詰め 練習 112",[["91",6],["92",-4],["83",-8],["73",-3],["94",-3],["74",-3],["54",5],["85",3],["65",9]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":0,"to":20,"promote":true}]],
["1手詰め 練習 113",[["41",15],["31",-1],["22",-8],["12",-5],["43",-1],["33",2],["23",-1],["13",-1],["14",15]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":5,"to":6,"promote":false}]],
["1手詰め 練習 114",[["61",5],["51",-5],["41",-8],["52",-4],["32",-3],["53",-1],["33",2],["34",15]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":24,"to":15,"promote":true}]],
["1手詰め 練習 115",[["71",7],["51",-5],["82",-1],["62",-8],["52",-1],["73",-2],["53",3],["64",6],["34",1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":2,"to":20,"promote":true}]],
["1手詰め 練習 116",[["92",15],["72",-4],["62",-1],["73",-8],["63",-4],["84",-4],["74",-1],["95",-5],["75",6]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":6,"promote":false}]],
["1手詰め 練習 117",[["93",-5],["83",-1],["63",6],["94",-8],["74",1],["95",-5],["96",2],["86",5]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":46,"to":36,"promote":false}]],
["1手詰め 練習 118",[["21",14],["42",9],["63",-1],["43",-5],["54",-8],["45",-2],["76",3],["56",9]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":7,"to":23,"promote":false}]],
["1手詰め 練習 119",[["41",-1],["31",-4],["21",-8],["32",-1],["12",-4],["53",6],["43",-2],["13",4],["54",4],["14",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":26,"to":17,"promote":true}]],
["1手詰め 練習 120",[["82",-4],["93",-8],["83",-3],["94",-1],["84",7],["74",-2],["95",14],["85",7],["75",-5],["65",5]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":28,"to":27,"promote":false}]],
["1手詰め 練習 121",[["41",-5],["21",-1],["32",4],["22",-8],["12",-3],["23",-4],["13",-1],["54",6],["44",15],["14",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":15,"to":7,"promote":true}]],
["1手詰め 練習 122",[["61",-1],["51",-4],["41",-1],["62",-5],["52",-8],["74",2],["44",7],["34",4],["35",3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":32,"to":23,"promote":true}]],
["1手詰め 練習 123",[["23",-3],["13",-3],["24",-1],["14",-8],["15",-2],["46",6],["36",5]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":52,"drop":3,"promote":false}]],
["1手詰め 練習 124",[["81",-3],["71",-8],["51",-1],["82",-2],["62",-1],["52",-4],["63",6],["54",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":21,"to":11,"promote":true}]],
["1手詰め 練習 125",[["71",-1],["61",-8],["51",-4],["62",-1],["52",-1],["63",15],["43",-1],["84",4]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":20,"drop":3,"promote":false}]],
["1手詰め 練習 126",[["82",6],["93",3],["63",14],["94",-3],["84",-8],["85",-1],["75",-1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":21,"to":20,"promote":false}]],
["1手詰め 練習 127",[["61",4],["92",-4],["93",-1],["83",-2],["94",-8],["84",-1],["86",14],["77",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":46,"to":36,"promote":false}]],
["1手詰め 練習 128",[["91",-3],["81",-8],["71",-4],["92",-1],["82",-1],["52",7],["93",5],["94",9],["64",6]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":20,"drop":3,"promote":false}]],
["1手詰め 練習 129",[["21",-1],["11",-3],["42",15],["22",-3],["12",-8],["24",5]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":26,"drop":2,"promote":false}]],
["1手詰め 練習 130",[["21",-4],["11",-4],["22",-1],["12",-8],["33",-1],["23",-3],["13",-1],["14",7],["25",6]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":34,"drop":3,"promote":false}]],
["1手詰め 練習 131",[["62",-1],["83",-4],["53",14],["43",5],["84",-5],["74",-8],["85",-2],["66",2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":22,"to":30,"promote":false}]],
["1手詰め 練習 132",[["41",-8],["31",-3],["21",9],["52",-1],["42",-5],["53",2],["43",15],["23",-5]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":22,"to":13,"promote":true}]],
["1手詰め 練習 133",[["91",4],["71",-1],["72",-4],["62",-8],["63",-1],["53",7],["33",14],["44",9]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":24,"to":4,"promote":false}]],
["1手詰め 練習 134",[["22",14],["33",5],["34",-1],["14",-8],["25",-1],["15",-1],["47",5]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":16,"to":25,"promote":false}]],
["1手詰め 練習 135",[["92",14],["82",-3],["62",-1],["73",-8],["74",6],["64",-3],["66",2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":9,"to":19,"promote":false}]],
["1手詰め 練習 136",[["21",15],["52",9],["43",-1],["33",-1],["23",-3],["13",-5],["24",-8],["14",-1],["45",4],["26",14]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":42,"drop":6,"promote":false}]],
["1手詰め 練習 137",[["92",-5],["93",-1],["83",-8],["73",4],["63",-1],["94",-4],["74",-1],["95",15],["65",2],["66",3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":36,"to":28,"promote":false}]],
["1手詰め 練習 138",[["52",-2],["42",-5],["22",2],["73",4],["53",-8],["43",-1],["65",5],["76",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":39,"to":31,"promote":false}]],
["1手詰め 練習 139",[["41",-5],["21",-8],["52",6],["32",-5],["22",-1],["12",-2],["43",14],["33",-1],["23",1],["24",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":25,"to":16,"promote":true}]],
["1手詰め 練習 140",[["51",5],["31",-1],["42",-1],["32",-8],["22",-1],["12",14],["44",-3],["24",4]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":7,"drop":6,"promote":false}]],
["1手詰め 練習 141",[["43",-4],["33",-2],["34",-8],["35",-4],["25",7],["36",9],["47",6]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":51,"to":42,"promote":false}]],
["1手詰め 練習 142",[["62",1],["53",-2],["33",-2],["54",4],["44",-8],["55",-1],["35",-1],["25",-1],["56",4]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":49,"to":41,"promote":false}]],
["1手詰め 練習 143",[["81",15],["82",-1],["52",-1],["83",4],["73",-8],["94",-1],["84",-2],["64",-1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":1,"to":11,"promote":false}]],
["1手詰め 練習 144",[["12",-2],["33",4],["23",-1],["13",-8],["14",-1],["15",7],["26",3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":44,"to":35,"promote":false}]],
["1手詰め 練習 145",[["61",7],["52",-8],["42",-3],["63",-4],["53",-1],["44",5],["65",5]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":23,"drop":6,"promote":false}]],
["1手詰め 練習 146",[["71",9],["61",6],["82",-1],["62",1],["73",-8],["74",-3],["64",-1],["95",15]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":3,"to":11,"promote":true}]],
["1手詰め 練習 147",[["41",-2],["31",-8],["21",-2],["42",-1],["12",9],["33",4],["13",-4],["54",7]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":15,"drop":2,"promote":false}]],
["1手詰め 練習 148",[["51",-2],["41",-8],["31",-1],["62",-1],["52",-1],["32",-4],["73",2],["53",6],["33",-2]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":14,"drop":2,"promote":false}]],
["1手詰め 練習 149",[["41",6],["52",6],["33",-1],["13",-1],["24",-8],["15",-4],["26",1]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":13,"to":43,"promote":true}]],
["1手詰め 練習 150",[["91",-2],["81",-5],["92",-8],["82",-1],["73",2],["94",9],["74",9]],[[2,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":18,"drop":2,"promote":false}]],
["1手詰め 練習 151",[["61",6],["92",-5],["93",-3],["73",-3],["53",14],["94",-4],["84",-8],["74",-3],["95",-4],["76",4]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":22,"to":38,"promote":false}]],
["1手詰め 練習 152",[["41",-3],["31",-5],["21",-8],["32",-2],["22",-2],["23",6],["34",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":25,"to":17,"promote":true}]],
["1手詰め 練習 153",[["91",6],["61",5],["92",6],["93",-8],["83",-1],["94",-3],["84",-4],["74",3],["95",-2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":0,"to":10,"promote":true}]],
["3手詰め 練習 001",[["81",-2],["61",15],["92",-3],["82",-8],["72",2],["93",-3],["83",-1],["73",-2]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":3,"to":2,"promote":false},{"from":10,"to":0,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["3手詰め 練習 002",[["32",-1],["12",14],["14",-8],["25",-1],["15",-1],["36",4],["17",2]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":26,"drop":5,"promote":false},{"from":35,"to":34,"promote":false},{"from":17,"to":25,"promote":false}]],
["3手詰め 練習 003",[["12",-2],["13",-2],["44",3],["34",7],["24",-1],["14",-8],["15",-2],["16",4]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":43,"drop":4,"promote":false},{"from":35,"to":25,"promote":false},{"from":33,"to":15,"promote":true}]],
["3手詰め 練習 004",[["71",-1],["92",6],["82",-2],["72",-8],["83",-5],["54",15]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":21,"drop":5,"promote":false},{"from":11,"to":3,"promote":false},{"from":31,"to":13,"promote":false}]],
["3手詰め 練習 005",[["32",5],["83",7],["54",-8],["44",-5],["65",-2],["45",-1],["46",1],["47",9]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":22,"drop":7,"promote":false},{"from":31,"to":30,"promote":false},{"from":19,"to":20,"promote":true}]],
["3手詰め 練習 006",[["11",-1],["42",4],["32",4],["12",-8],["33",3],["23",-1],["13",-4],["35",2]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":15,"to":7,"promote":false},{"from":17,"to":16,"promote":false},{"from":-1,"to":15,"drop":5,"promote":false}]],
["3手詰め 練習 007",[["31",7],["11",-5],["32",6],["22",-1],["12",-5],["23",4],["13",-8],["24",-5],["35",-1]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":43,"drop":3,"promote":false},{"from":34,"to":43,"promote":false},{"from":25,"to":35,"promote":true}]],
["3手詰め 練習 008",[["91",-2],["81",-8],["92",-4],["82",-1],["72",-1],["62",-1],["52",6],["93",2],["63",14],["84",4]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":20,"drop":3,"promote":false},{"from":1,"to":2,"promote":false},{"from":13,"to":3,"promote":true}]],
["3手詰め 練習 009",[["61",-1],["51",4],["41",-5],["52",-8],["42",-1],["73",9],["44",-5],["65",15]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":22,"drop":7,"promote":false},{"from":13,"to":22,"promote":false},{"from":39,"to":21,"promote":false}]],
["3手詰め 練習 010",[["61",7],["51",4],["92",-4],["82",-8],["93",-4],["73",-1],["63",-1],["94",-3],["74",15]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":0,"drop":4,"promote":false},{"from":10,"to":11,"promote":false},{"from":4,"to":12,"promote":true}]],
["3手詰め 練習 011",[["21",14],["53",-5],["33",-1],["54",-4],["44",-8],["24",-1],["66",5],["37",15]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":42,"drop":4,"promote":false},{"from":32,"to":41,"promote":false},{"from":60,"to":50,"promote":false}]],
["3手詰め 練習 012",[["61",-1],["82",-1],["72",-2],["62",-8],["83",-5],["73",-2],["43",9],["94",1],["64",1],["95",15]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":22,"drop":6,"promote":false},{"from":12,"to":4,"promote":false},{"from":23,"to":14,"promote":false}]],
["3手詰め 練習 013",[["42",5],["73",-2],["84",2],["74",-8],["64",-1],["54",7],["95",-3],["85",-1],["86",5]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":38,"drop":5,"promote":false},{"from":29,"to":21,"promote":false},{"from":31,"to":13,"promote":true}]],
["3手詰め 練習 014",[["91",-2],["71",-3],["92",-5],["82",-8],["62",-1],["84",4],["74",7],["95",7]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":28,"to":20,"promote":true},{"from":10,"to":1,"promote":false},{"from":20,"to":11,"promote":false}]],
["3手詰め 練習 015",[["91",9],["82",5],["93",-2],["94",-8],["84",-2],["74",14],["95",-3]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":37,"drop":5,"promote":false},{"from":28,"to":37,"promote":false},{"from":29,"to":19,"promote":false}]],
["3手詰め 練習 016",[["71",9],["92",-1],["62",14],["83",-8],["84",-3],["74",-5]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":12,"to":11,"promote":false},{"from":19,"to":18,"promote":false},{"from":-1,"to":27,"drop":5,"promote":false}]],
["3手詰め 練習 017",[["51",14],["43",-3],["74",4],["54",-3],["44",-8],["45",-1],["36",7]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":4,"to":24,"promote":false},{"from":32,"to":22,"promote":false},{"from":-1,"to":21,"drop":5,"promote":false}]],
["3手詰め 練習 018",[["91",-1],["61",15],["92",-3],["82",-8],["83",-5],["94",7],["95",6],["75",3]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":38,"to":19,"promote":true},{"from":10,"to":19,"promote":false},{"from":-1,"to":18,"drop":5,"promote":false}]],
["3手詰め 練習 019",[["21",-5],["11",-1],["22",-2],["12",-8],["33",9],["23",-2],["25",15],["15",5]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":26,"drop":5,"promote":false},{"from":17,"to":26,"promote":false},{"from":43,"to":35,"promote":false}]],
["3手詰め 練習 020",[["41",4],["32",5],["13",-3],["24",-8],["55",6],["35",-1],["25",-2]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":40,"to":24,"promote":true},{"from":34,"to":35,"promote":false},{"from":-1,"to":44,"drop":5,"promote":false}]],
["3手詰め 練習 021",[["72",-4],["83",-4],["73",-2],["63",-4],["43",2],["74",-8],["85",3],["75",-1],["96",15],["76",15]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":39,"drop":4,"promote":false},{"from":29,"to":28,"promote":false},{"from":45,"to":18,"promote":false}]],
["3手詰め 練習 022",[["61",15],["51",4],["63",-1],["43",-5],["84",4],["54",-8],["65",-4],["56",5]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":40,"drop":4,"promote":false},{"from":31,"to":22,"promote":false},{"from":3,"to":12,"promote":false}]],
["3手詰め 練習 023",[["31",-1],["21",-3],["52",14],["42",-1],["32",-8],["13",9]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":25,"drop":4,"promote":false},{"from":15,"to":24,"promote":false},{"from":13,"to":33,"promote":false}]],
["3手詰め 練習 024",[["41",-1],["21",-3],["11",-1],["32",-8],["22",-1],["53",5],["33",-1],["13",-3],["34",6],["15",2]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":22,"to":23,"promote":false},{"from":15,"to":6,"promote":false},{"from":-1,"to":15,"drop":5,"promote":false}]],
["3手詰め 練習 025",[["51",15],["32",-1],["22",-8],["23",-1],["13",-2],["34",2],["14",-1],["25",1]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":7,"drop":7,"promote":false},{"from":16,"to":17,"promote":false},{"from":7,"to":8,"promote":true}]],
["3手詰め 練習 026",[["82",15],["83",-1],["53",15],["94",-2],["74",-8],["64",-5],["85",-4]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":10,"to":20,"promote":false},{"from":29,"to":39,"promote":false},{"from":-1,"to":49,"drop":5,"promote":false}]],
["3手詰め 練習 027",[["32",7],["23",-2],["34",-1],["24",-8],["14",-1],["45",15]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":24,"drop":6,"promote":false},{"from":34,"to":26,"promote":false},{"from":15,"to":16,"promote":true}]],
["3手詰め 練習 028",[["71",-1],["61",-1],["72",-8],["52",-1],["83",-1],["94",-1],["64",6],["95",9],["55",1]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":20,"drop":5,"promote":false},{"from":11,"to":1,"promote":false},{"from":20,"to":10,"promote":false}]],
["3手詰め 練習 029",[["61",15],["31",-3],["52",-1],["42",-8],["73",6],["53",-2],["43",-1],["13",5],["54",9]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":20,"to":4,"promote":true},{"from":14,"to":15,"promote":false},{"from":-1,"to":16,"drop":5,"promote":false}]],
["3手詰め 練習 030",[["91",-1],["81",-8],["92",-5],["82",-1],["83",6],["94",4]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":20,"drop":3,"promote":false},{"from":1,"to":2,"promote":false},{"from":19,"to":3,"promote":true}]],
["3手詰め 練習 031",[["81",-8],["71",-1],["61",14],["92",2],["82",-1],["72",-3],["63",-4],["94",9],["74",14]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":9,"to":0,"promote":true},{"from":1,"to":0,"promote":false},{"from":-1,"to":9,"drop":4,"promote":false}]],
["3手詰め 練習 032",[["71",-1],["61",-8],["51",-1],["82",-1],["72",-3],["42",-1],["83",7],["54",4]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":12,"drop":7,"promote":false},{"from":3,"to":12,"promote":false},{"from":19,"to":21,"promote":true}]],
["3手詰め 練習 033",[["31",6],["43",9],["34",-3],["24",-8],["14",-5],["35",-2],["25",-1],["15",-1],["36",4]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":24,"drop":4,"promote":false},{"from":34,"to":25,"promote":false},{"from":6,"to":16,"promote":true}]],
["3手詰め 練習 034",[["93",-1],["83",-1],["94",-8],["95",-4],["65",9],["96",4],["77",1]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":37,"drop":6,"promote":false},{"from":27,"to":28,"promote":false},{"from":39,"to":29,"promote":false}]],
["3手詰め 練習 035",[["22",5],["12",4],["24",-3],["14",-8],["25",-4],["15",-1],["36",9],["26",-1]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":17,"to":25,"promote":false},{"from":35,"to":26,"promote":false},{"from":-1,"to":17,"drop":5,"promote":false}]],
["3手詰め 練習 036",[["81",-1],["82",-8],["62",9],["93",-1],["83",-5],["73",1],["53",7],["74",-1],["64",14]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":20,"to":11,"promote":true},{"from":10,"to":9,"promote":false},{"from":-1,"to":0,"drop":5,"promote":false}]],
["3手詰め 練習 037",[["31",-5],["21",-4],["52",2],["32",-8],["22",-3],["53",-3],["34",4],["25",14],["15",3]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":33,"to":23,"promote":true},{"from":15,"to":5,"promote":false},{"from":-1,"to":4,"drop":7,"promote":false}]],
["3手詰め 練習 038",[["51",-1],["41",-5],["31",5],["52",-8],["42",-1],["63",-1],["54",14],["34",1],["35",14]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":31,"to":22,"promote":false},{"from":13,"to":3,"promote":false},{"from":22,"to":12,"promote":false}]],
["3手詰め 練習 039",[["92",15],["72",-2],["62",-5],["73",-8],["53",4],["84",-1],["95",-3],["55",2],["66",14]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":30,"drop":4,"promote":false},{"from":20,"to":29,"promote":false},{"from":48,"to":38,"promote":false}]],
["3手詰め 練習 040",[["31",9],["52",6],["42",-2],["22",-1],["12",-1],["33",-1],["23",-8],["35",-2],["15",1],["36",6]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":35,"drop":4,"promote":false},{"from":25,"to":34,"promote":false},{"from":13,"to":43,"promote":true}]],
["3手詰め 練習 041",[["51",15],["41",-5],["31",-8],["32",-1],["22",-2],["12",-2],["53",9],["23",-2],["13",2]],[],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":4,"to":5,"promote":false},{"from":6,"to":5,"promote":false},{"from":-1,"to":14,"drop":5,"promote":false}]],
["3手詰め 練習 042",[["53",-1],["64",-8],["54",-3],["85",4],["55",-5],["96",7],["67",3]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":29,"drop":5,"promote":false},{"from":30,"to":39,"promote":false},{"from":29,"to":38,"promote":false}]],
["3手詰め 練習 043",[["22",14],["34",-2],["24",-8],["35",-1],["25",-5],["15",-1],["16",-2],["17",6]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":25,"drop":5,"promote":false},{"from":34,"to":35,"promote":false},{"from":16,"to":26,"promote":false}]],
["3手詰め 練習 044",[["32",1],["13",-2],["44",14],["24",2],["14",-8],["35",-1],["25",-1],["15",-1],["36",7]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":25,"drop":4,"promote":false},{"from":35,"to":34,"promote":false},{"from":32,"to":33,"promote":false}]],
["3手詰め 練習 045",[["71",-1],["61",-1],["51",6],["82",-4],["72",-8],["93",7],["64",2]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":28,"drop":3,"promote":false},{"from":11,"to":1,"promote":false},{"from":18,"to":9,"promote":true}]],
["3手詰め 練習 046",[["71",-8],["61",-5],["82",2],["72",-1],["62",-3],["83",-1],["53",-4],["84",3],["64",6]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":10,"to":1,"promote":true},{"from":2,"to":1,"promote":false},{"from":-1,"to":10,"drop":4,"promote":false}]],
["3手詰め 練習 047",[["61",7],["41",7],["42",-4],["32",-4],["12",1],["33",-8],["23",-2],["34",-2],["35",14]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":32,"drop":5,"promote":false},{"from":24,"to":16,"promote":false},{"from":5,"to":8,"promote":true}]],
["3手詰め 練習 048",[["91",-4],["71",7],["92",-8],["93",-4],["83",-2],["85",7]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":1,"drop":4,"promote":false},{"from":9,"to":10,"promote":false},{"from":2,"to":11,"promote":true}]],
["3手詰め 練習 049",[["61",-2],["51",-5],["72",-5],["62",-4],["52",-8],["63",2],["74",-1],["64",-2],["65",6],["55",3]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":39,"to":23,"promote":true},{"from":13,"to":5,"promote":false},{"from":-1,"to":15,"drop":5,"promote":false}]],
["3手詰め 練習 050",[["61",7],["11",14],["62",-3],["52",-5],["42",-8],["53",-4],["43",-3],["33",-1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":6,"drop":4,"promote":false},{"from":14,"to":15,"promote":false},{"from":8,"to":16,"promote":false}]],
["3手詰め 練習 051",[["82",4],["72",-3],["62",4],["52",-8],["42",-1],["73",14],["63",-3],["43",-3],["74",3],["54",-4]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":12,"to":4,"promote":true},{"from":13,"to":22,"promote":false},{"from":-1,"to":12,"drop":6,"promote":false}]],
["3手詰め 練習 052",[["21",6],["22",6],["44",-1],["34",-3],["24",-8],["14",1],["25",-1],["15",-1],["36",-1],["26",-2]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":16,"to":26,"promote":true},{"from":34,"to":24,"promote":false},{"from":-1,"to":23,"drop":7,"promote":false}]],
["3手詰め 練習 053",[["82",-2],["93",-3],["83",-1],["63",15],["94",-5],["84",-8],["64",14],["75",-3],["76",-1]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":30,"to":29,"promote":false},{"from":28,"to":36,"promote":false},{"from":-1,"to":45,"drop":5,"promote":false}]],
["3手詰め 練習 054",[["71",6],["41",-2],["31",-4],["52",-3],["42",-8],["32",-2],["73",2],["34",15]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":31,"drop":3,"promote":false},{"from":14,"to":4,"promote":false},{"from":2,"to":12,"promote":true}]],
["3手詰め 練習 055",[["62",5],["93",-2],["53",4],["94",6],["84",-8],["74",-3],["95",-1],["75",-1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":37,"drop":4,"promote":false},{"from":28,"to":20,"promote":false},{"from":27,"to":11,"promote":true}]],
["3手詰め 練習 056",[["31",-1],["21",-1],["32",-8],["22",-5],["33",3],["23",-3],["13",-3],["45",15]],[[7,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":14,"drop":7,"promote":false},{"from":15,"to":24,"promote":false},{"from":41,"to":32,"promote":false}]],
["3手詰め 練習 057",[["61",5],["72",-8],["93",3],["83",-3],["73",-2],["63",-1],["94",2]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":2,"drop":5,"promote":false},{"from":11,"to":10,"promote":false},{"from":18,"to":1,"promote":true}]],
["3手詰め 練習 058",[["51",-4],["41",-1],["52",-8],["42",-2],["32",-2],["73",4],["33",-1],["84",5],["54",5]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":21,"drop":6,"promote":false},{"from":13,"to":3,"promote":false},{"from":20,"to":11,"promote":true}]],
["3手詰め 練習 059",[["11",15],["42",5],["32",-1],["23",-8],["34",-3],["24",-1],["14",-4],["45",5],["16",1]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":42,"drop":3,"promote":false},{"from":25,"to":24,"promote":false},{"from":14,"to":23,"promote":false}]],
["3手詰め 練習 060",[["93",-1],["83",-1],["94",-8],["84",-4],["96",4],["86",6],["76",3]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":37,"drop":5,"promote":false},{"from":28,"to":37,"promote":false},{"from":45,"to":36,"promote":false}]],
["3手詰め 練習 061",[["81",-1],["71",-8],["41",5],["72",-2],["62",-1],["83",14],["73",-1],["53",14]],[[3,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":21,"drop":3,"promote":false},{"from":2,"to":3,"promote":false},{"from":5,"to":4,"promote":false}]],
["3手詰め 練習 062",[["51",-1],["72",-4],["52",-8],["22",2],["63",-2],["53",6],["43",-2],["54",3],["25",1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":22,"to":14,"promote":true},{"from":13,"to":3,"promote":false},{"from":-1,"to":12,"drop":4,"promote":false}]],
["5手詰め 練習 001",[["82",9],["93",-1],["83",-5],["94",-8],["84",-1],["95",-5],["75",15],["96",6],["97",14]],[[5,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":38,"to":36,"promote":false},{"from":27,"to":36,"promote":false},{"from":-1,"to":46,"drop":5,"promote":false},{"from":36,"to":27,"promote":false},{"from":-1,"to":36,"drop":5,"promote":false}]],
["5手詰め 練習 002",[["51",-1],["31",-5],["21",-1],["32",-8],["63",14],["53",15],["33",-1],["23",-2],["13",15],["44",-5]],[[6,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":5,"drop":6,"promote":false},{"from":6,"to":5,"promote":false},{"from":21,"to":5,"promote":false},{"from":15,"to":5,"promote":false},{"from":-1,"to":14,"drop":5,"promote":false}]],
["5手詰め 練習 003",[["91",4],["71",9],["93",-8],["83",-5],["73",7],["63",4],["94",-1],["84",-1]],[[4,1]],"王手のあとに残る逃げ道と、駒を取られる可能性を確認しましょう。",[{"from":-1,"to":10,"drop":4,"promote":false},{"from":18,"to":9,"promote":false},{"from":20,"to":19,"promote":true},{"from":9,"to":19,"promote":false},{"from":-1,"to":18,"drop":5,"promote":false}]]
]);
// Keep saved IDs, titles and the order of the underlying bank stable.
// Practice order spaces out matching first pieces, king positions and tactics.
// Keep the daily selection on its previous cycle for already-started days.
const dailyIds={"1": [0, 76, 109, 376, 365, 138, 409, 574, 1, 373, 330, 191, 517, 408, 400, 474, 597, 535, 324, 564, 350, 560, 399, 369, 519, 321, 512, 414, 504, 334, 11, 86, 522, 555, 595, 543, 383, 103, 570, 356, 582, 558, 511, 548, 355, 83, 538, 614, 601, 567, 603, 108, 590, 394, 352, 527, 580, 562, 480, 82, 473, 396, 163, 391, 602, 537, 327, 186, 348, 554, 384, 587, 585, 363, 489, 549, 169, 515, 142, 478, 485, 583, 577, 505, 613, 358, 477, 620, 615, 610, 571, 491, 141, 569, 410, 608, 612, 561, 559, 586, 487, 164, 475, 552, 604, 533, 581, 607, 484, 520, 588, 565, 482, 417, 578, 379, 609, 378, 333, 471, 556, 388, 483, 336, 568, 171, 575, 611, 342, 594, 382, 372, 544, 499, 390, 381, 4, 600, 405, 481, 398, 337, 328, 516, 514, 160, 185, 111, 331, 486, 127, 325, 541, 492, 550, 361, 353, 130, 340, 476, 137, 579, 402, 508, 411, 364, 605, 591, 198, 540, 606, 470, 488, 346, 596, 621, 592, 387, 589, 493, 510, 349, 167, 406, 584, 599, 418, 354, 176, 495, 322, 563, 542, 576, 79, 531, 551, 357, 566, 125, 360, 123, 547, 573, 338, 622, 370, 75, 345, 133, 553, 375, 479, 618, 87, 343, 397, 326, 339, 347, 534, 386, 367, 528, 572, 335, 593, 114, 415, 539, 412, 148, 393, 147, 490, 616, 366, 496, 158, 403, 401, 190, 362, 507, 526, 351, 161, 498, 557, 344, 168, 598, 509, 151, 392, 501, 532, 617, 404, 78, 91, 371, 500, 536, 506, 174, 385, 523, 320, 524, 413, 329, 359, 2, 545, 546, 332, 416, 525, 374, 619, 521, 395, 389, 529, 513, 502, 419, 341, 368, 530, 518, 494, 407, 380, 503, 497, 377, 323, 472], "3": [200, 623, 201, 624, 204, 625, 205, 626, 207, 627, 208, 628, 210, 629, 214, 630, 215, 631, 221, 632, 222, 633, 225, 634, 226, 635, 227, 636, 235, 637, 236, 638, 237, 639, 243, 640, 244, 641, 247, 642, 250, 643, 251, 644, 256, 645, 257, 646, 259, 647, 260, 648, 261, 649, 262, 650, 264, 651, 269, 652, 270, 653, 273, 654, 277, 655, 278, 656, 280, 657, 288, 658, 290, 659, 292, 660, 295, 661, 298, 662, 302, 663, 664, 665, 666, 667, 668, 669, 670, 671, 672, 673, 674, 675, 676, 677, 678, 679, 680, 681, 682, 683, 684], "5": [303, 304, 305, 307, 308, 309, 310, 311, 313, 314, 315, 317, 318, 319, 685, 686, 687, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 435, 436, 437, 438, 439, 440, 441, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469]};
const previousIds={"1": [0, 390, 479, 400, 576, 111, 325, 414, 584, 373, 540, 352, 507, 349, 491, 403, 519, 76, 475, 138, 374, 565, 362, 593, 395, 164, 340, 537, 142, 488, 613, 409, 492, 512, 351, 563, 477, 415, 582, 329, 542, 551, 602, 174, 556, 1, 499, 589, 588, 361, 508, 345, 398, 391, 604, 147, 553, 601, 360, 501, 579, 335, 333, 169, 130, 545, 476, 554, 367, 600, 378, 609, 586, 386, 385, 603, 332, 515, 350, 567, 605, 376, 599, 621, 176, 591, 516, 578, 137, 622, 158, 535, 365, 550, 561, 127, 528, 125, 529, 191, 497, 343, 504, 354, 505, 366, 496, 417, 569, 502, 364, 503, 618, 171, 357, 548, 590, 595, 347, 612, 321, 511, 334, 490, 570, 87, 326, 531, 407, 575, 323, 527, 473, 83, 546, 389, 541, 506, 358, 103, 4, 198, 114, 543, 320, 495, 341, 369, 521, 514, 359, 402, 555, 377, 109, 523, 387, 536, 328, 168, 483, 574, 79, 388, 532, 363, 547, 382, 524, 371, 185, 494, 470, 344, 331, 520, 393, 577, 404, 339, 594, 399, 190, 481, 2, 324, 616, 379, 592, 322, 509, 611, 148, 573, 167, 336, 522, 411, 564, 330, 525, 384, 493, 544, 617, 559, 413, 571, 108, 614, 418, 161, 572, 597, 487, 368, 566, 471, 408, 381, 419, 562, 557, 355, 598, 568, 549, 397, 482, 518, 530, 86, 513, 580, 353, 141, 480, 348, 533, 585, 160, 401, 484, 380, 486, 560, 539, 82, 534, 163, 372, 75, 186, 517, 596, 123, 327, 606, 405, 392, 474, 615, 133, 587, 91, 346, 620, 416, 151, 412, 610, 338, 583, 394, 472, 608, 538, 342, 552, 375, 607, 498, 11, 410, 500, 396, 489, 485, 370, 337, 78, 406, 526, 558, 619, 478, 581, 356, 510, 383], "3": [200, 656, 636, 257, 680, 259, 669, 302, 628, 652, 678, 277, 633, 201, 626, 677, 215, 631, 250, 675, 260, 658, 637, 262, 659, 629, 668, 270, 632, 204, 642, 661, 225, 679, 288, 644, 647, 247, 624, 280, 645, 261, 226, 666, 653, 214, 643, 227, 256, 638, 664, 671, 655, 244, 648, 298, 650, 235, 625, 273, 681, 295, 660, 210, 674, 676, 222, 649, 640, 208, 684, 665, 237, 634, 657, 683, 623, 207, 635, 278, 627, 290, 662, 243, 630, 641, 251, 672, 236, 667, 663, 651, 269, 646, 654, 673, 682, 264, 292, 639, 205, 221, 670], "5": [303, 430, 450, 465, 442, 447, 305, 455, 451, 429, 464, 317, 466, 304, 686, 448, 426, 685, 458, 454, 421, 462, 443, 420, 308, 441, 467, 436, 440, 431, 449, 425, 432, 457, 313, 428, 445, 469, 434, 307, 452, 459, 461, 311, 319, 468, 456, 433, 444, 318, 427, 424, 314, 446, 438, 687, 310, 463, 437, 422, 309, 439, 460, 315, 435, 423, 453]};
// Append only. Older records, bookmarks and progress refer to numeric indices.
// Each item is a single position with all verified defending continuations.
const variationBank=[
["3手・応手 001",[["35",6],["16",-8],["27",-3]],[[6,1],[7,1]],[[[-1,33,6,0],[-1,43,1,0],[-1,62,7,0]],[[-1,33,6,0],[53,44,0,0],[-1,53,7,0]],[[-1,33,6,0],[-1,43,2,0],[-1,62,7,0]],[[-1,33,6,0],[-1,43,3,0],[-1,62,7,0]],[[-1,33,6,0],[-1,43,4,0],[-1,62,7,0]],[[-1,33,6,0],[-1,43,5,0],[-1,62,7,0]],[[-1,33,6,0],[-1,43,7,0],[-1,62,7,0]]]],
["3手・応手 002",[["53",7],["35",-8],["36",-5],["67",-2],["27",7]],[[5,1]],[[[22,40,0,1],[-1,41,1,0],[-1,43,5,0]],[[22,40,0,1],[42,33,0,0],[-1,32,5,0]],[[22,40,0,1],[-1,41,2,0],[-1,43,5,0]],[[22,40,0,1],[-1,41,3,0],[-1,43,5,0]],[[22,40,0,1],[-1,41,4,0],[-1,43,5,0]],[[22,40,0,1],[-1,41,5,0],[-1,43,5,0]],[[22,40,0,1],[-1,41,6,0],[-1,43,5,0]]]],
["3手・応手 003",[["54",-2],["45",-1],["25",15],["46",-8],["57",2],["39",6]],[[5,1]],[[[43,52,0,0],[-1,51,1,0],[-1,60,5,0]],[[43,52,0,0],[50,59,0,0],[-1,68,5,0]],[[43,52,0,0],[-1,51,2,0],[-1,60,5,0]],[[43,52,0,0],[-1,51,3,0],[-1,60,5,0]],[[43,52,0,0],[-1,51,4,0],[-1,60,5,0]],[[43,52,0,0],[-1,51,5,0],[-1,60,5,0]],[[43,52,0,0],[-1,51,6,0],[-1,60,5,0]],[[43,52,0,0],[-1,51,7,0],[-1,60,5,0]]]],
["3手・応手 004",[["52",-2],["22",9],["43",7],["34",-8],["24",-5],["55",5],["47",5]],[[6,1]],[[[-1,53,6,0],[-1,43,1,0],[23,32,0,1]],[[-1,53,6,0],[33,42,0,0],[23,50,0,1]],[[-1,53,6,0],[-1,43,2,0],[23,32,0,1]],[[-1,53,6,0],[-1,43,3,0],[23,32,0,1]],[[-1,53,6,0],[-1,43,4,0],[23,32,0,1]],[[-1,53,6,0],[-1,43,5,0],[23,32,0,1]],[[-1,53,6,0],[-1,43,6,0],[23,32,0,1]],[[-1,53,6,0],[-1,43,7,0],[23,32,0,1]],[[-1,53,6,0],[34,43,0,0],[23,32,0,1]]]],
["3手・応手 005",[["51",-8],["21",-1],["52",6],["83",-1],["64",3],["34",7]],[[7,1]],[[[33,6,0,1],[-1,5,1,0],[-1,3,7,0]],[[33,6,0,1],[4,12,0,0],[-1,21,7,0]],[[33,6,0,1],[-1,5,2,0],[-1,3,7,0]],[[33,6,0,1],[-1,5,3,0],[-1,3,7,0]],[[33,6,0,1],[-1,5,4,0],[-1,3,7,0]],[[33,6,0,1],[-1,5,5,0],[-1,3,7,0]],[[33,6,0,1],[-1,5,6,0],[-1,3,7,0]]]],
["3手・応手 006",[["53",14],["85",-8],["56",15],["89",12]],[[5,1]],[[[49,46,0,0],[37,27,0,0],[-1,28,5,0]],[[49,46,0,0],[37,29,0,0],[-1,30,5,0]]]],
["3手・応手 007",[["84",-3],["96",-8],["86",-2],["67",6],["99",3],["89",11]],[[4,1],[5,1]],[[[-1,37,4,0],[45,36,0,0],[-1,27,5,0]],[[-1,37,4,0],[45,54,0,0],[-1,63,5,0]]]],
["3手・応手 008",[["54",4],["65",14],["86",-8],["66",-3],["87",6],["68",-2]],[[7,1]],[[[39,47,0,0],[46,36,0,0],[-1,27,7,0]],[[39,47,0,0],[46,54,0,0],[-1,63,7,0]]]],
["3手・応手 009",[["25",-8],["15",-1],["46",6],["17",-4],["38",-5],["28",9],["19",3]],[[5,1]],[[[-1,42,5,0],[43,35,0,0],[42,34,0,0]],[[-1,42,5,0],[43,52,0,0],[70,61,0,0]],[[-1,42,5,0],[43,53,0,0],[70,61,0,0]]]],
["3手・応手 010",[["92",-8],["85",3],["75",7]],[[2,1]],[[[38,11,0,1],[-1,10,1,0],[-1,18,2,0]],[[38,11,0,1],[9,0,0,0],[-1,9,2,0]],[[38,11,0,1],[-1,10,2,0],[-1,18,2,0]],[[38,11,0,1],[-1,10,3,0],[-1,18,2,0]],[[38,11,0,1],[-1,10,4,0],[-1,18,2,0]],[[38,11,0,1],[-1,10,5,0],[-1,18,2,0]],[[38,11,0,1],[-1,10,6,0],[-1,18,2,0]],[[38,11,0,1],[-1,10,7,0],[-1,18,2,0]]]],
["3手・応手 011",[["34",5],["15",-8],["36",5],["47",2],["19",6]],[[6,1],[7,1]],[[[-1,52,6,0],[44,35,0,0],[-1,44,7,0]],[[-1,52,6,0],[44,53,0,0],[-1,62,7,0]]]],
["3手・応手 012",[["11",7],["22",-5],["43",-8],["64",4],["24",5],["15",-3],["67",-1]],[[4,1],[5,1]],[[[-1,33,4,0],[23,13,0,0],[-1,22,5,0]],[[-1,33,4,0],[23,14,0,0],[-1,23,5,0]],[[-1,33,4,0],[23,15,0,0],[-1,23,5,0]],[[-1,33,4,0],[23,31,0,0],[-1,40,5,0]],[[-1,33,4,0],[23,32,0,0],[-1,41,5,0]]]],
["3手・応手 013",[["31",-1],["22",-8],["24",14]],[[2,1],[5,1]],[[[-1,25,2,0],[16,15,0,0],[-1,14,5,0]],[[-1,25,2,0],[16,17,0,0],[-1,16,5,0]],[[-1,25,2,0],[16,8,0,0],[-1,16,5,0]]]],
["3手・応手 014",[["64",3],["24",6],["25",5],["15",15],["36",-8],["37",6]],[[5,1]],[[[44,52,0,0],[51,41,0,0],[-1,40,5,0]],[[44,52,0,0],[51,59,0,0],[-1,68,5,0]]]],
["3手・応手 015",[["63",-8],["43",11],["33",6],["94",-1],["64",6],["96",7],["86",3],["66",5],["46",11]],[[5,1]],[[[-1,20,5,0],[21,30,0,0],[24,40,0,1]],[[-1,20,5,0],[21,31,0,0],[30,22,0,1]]]],
["3手・応手 016",[["62",4],["94",-8],["75",9]],[[2,1],[5,1]],[[[-1,45,2,0],[-1,36,1,0],[-1,28,5,0]],[[-1,45,2,0],[27,19,0,0],[-1,20,5,0]],[[-1,45,2,0],[-1,36,2,0],[-1,28,5,0]],[[-1,45,2,0],[-1,36,3,0],[-1,28,5,0]],[[-1,45,2,0],[-1,36,4,0],[-1,28,5,0]],[[-1,45,2,0],[-1,36,5,0],[-1,28,5,0]],[[-1,45,2,0],[-1,36,6,0],[-1,28,5,0]],[[-1,45,2,0],[-1,36,7,0],[-1,28,5,0]]]],
["3手・応手 017",[["43",4],["24",5],["55",-8],["26",-2],["58",14],["28",-5],["59",4]],[[5,1],[7,1]],[[[-1,31,7,0],[40,39,0,0],[-1,47,5,0]],[[-1,31,7,0],[40,41,0,0],[-1,51,5,0]],[[-1,31,7,0],[40,48,0,0],[-1,47,5,0]],[[-1,31,7,0],[40,50,0,0],[-1,51,5,0]]]],
["3手・応手 018",[["63",6],["54",-5],["75",-8],["45",12],["76",6],["46",5],["99",5]],[[7,1]],[[[21,37,0,1],[38,30,0,0],[-1,21,7,0]],[[21,37,0,1],[38,48,0,0],[-1,57,7,0]]]],
["3手・応手 019",[["74",-1],["44",11],["56",6],["46",-8],["58",11],["48",14]],[[7,1]],[[[32,41,0,0],[50,49,0,0],[-1,40,7,0]],[[32,41,0,0],[50,51,0,0],[-1,52,7,0]]]],
["3手・応手 020",[["33",-8],["13",4],["46",7],["17",-3]],[[4,1],[5,1]],[[[-1,34,4,0],[24,15,0,0],[-1,16,5,0]],[[-1,34,4,0],[24,33,0,0],[-1,42,5,0]]]],
["3手・応手 021",[["92",-1],["62",-8],["32",-4],["74",11]],[[5,2]],[[[-1,21,5,0],[12,2,0,0],[-1,11,5,0]],[[-1,21,5,0],[12,3,0,0],[-1,12,5,0]],[[-1,21,5,0],[12,4,0,0],[-1,13,5,0]]]],
["3手・応手 022",[["46",3],["36",-4],["16",-8],["28",7]],[[4,1],[7,1]],[[[-1,62,4,0],[53,44,0,0],[-1,53,7,0]],[[-1,62,4,0],[53,62,0,0],[-1,71,7,0]]]],
["3手・応手 023",[["51",-8],["82",15],["84",-1]],[[3,1],[6,1]],[[[-1,23,3,0],[4,3,0,0],[-1,13,6,0]],[[-1,23,3,0],[4,5,0,0],[-1,15,6,0]]]],
["3手・応手 024",[["71",7],["51",4],["62",-1],["63",4],["53",-8],["24",5],["55",-2],["35",4],["77",-5]],[[7,1]],[[[-1,31,7,0],[22,21,0,0],[2,29,0,1]],[[-1,31,7,0],[22,23,0,0],[31,13,0,1]]]],
["3手・応手 025",[["31",-8],["53",15],["13",-2],["44",6]],[[5,1]],[[[22,4,0,0],[-1,5,1,0],[-1,16,5,0]],[[22,4,0,0],[6,15,0,0],[-1,24,5,0]],[[22,4,0,0],[-1,5,2,0],[-1,16,5,0]],[[22,4,0,0],[-1,5,3,0],[-1,16,5,0]],[[22,4,0,0],[-1,5,4,0],[-1,16,5,0]],[[22,4,0,0],[-1,5,5,0],[-1,16,5,0]],[[22,4,0,0],[-1,5,6,0],[-1,16,5,0]],[[22,4,0,0],[-1,5,7,0],[-1,16,5,0]]]],
["3手・応手 026",[["83",-8],["74",7],["54",4],["95",6],["66",-3]],[[7,1]],[[[36,20,0,1],[19,18,0,0],[-1,27,7,0]],[[36,20,0,1],[19,9,0,0],[-1,0,7,0]]]],
["3手・応手 027",[["22",-8],["53",5],["24",4],["45",3]],[[5,1]],[[[41,24,0,1],[16,17,0,0],[-1,16,5,0]],[[41,24,0,1],[16,6,0,0],[-1,15,5,0]],[[41,24,0,1],[16,7,0,0],[-1,16,5,0]],[[41,24,0,1],[16,8,0,0],[-1,16,5,0]]]],
["3手・応手 028",[["33",5],["23",4],["54",-1],["35",-8],["37",5],["27",-4],["38",10],["28",5]],[[5,1]],[[[24,33,0,0],[42,41,0,0],[-1,50,5,0]],[[24,33,0,0],[42,43,0,0],[-1,52,5,0]]]],
["3手・応手 029",[["94",-1],["75",14],["65",14],["96",-8],["98",-5]],[[7,1]],[[[-1,46,7,0],[45,36,0,0],[38,37,0,0]],[[-1,46,7,0],[45,54,0,0],[39,55,0,0]]]],
["3手・応手 030",[["21",-8],["22",-2],["14",7],["25",6]],[[7,1]],[[[43,23,0,1],[-1,15,1,0],[-1,8,7,0]],[[43,23,0,1],[7,6,0,0],[-1,7,7,0]],[[43,23,0,1],[-1,15,2,0],[-1,8,7,0]],[[43,23,0,1],[-1,15,3,0],[-1,8,7,0]],[[43,23,0,1],[-1,15,4,0],[-1,8,7,0]],[[43,23,0,1],[-1,15,5,0],[-1,8,7,0]],[[43,23,0,1],[-1,15,6,0],[-1,8,7,0]]]],
["3手・応手 031",[["43",10],["23",-8],["13",-5],["35",-3],["15",14],["46",-5]],[[7,1]],[[[44,24,0,0],[25,17,0,0],[-1,8,7,0]],[[44,24,0,0],[25,35,0,0],[-1,44,7,0]]]],
["3手・応手 032",[["43",-5],["44",-3],["35",14],["15",-8],["27",-1]],[[7,1]],[[[-1,43,7,0],[44,35,0,0],[42,34,0,0]],[[-1,43,7,0],[44,53,0,0],[42,52,0,0]]]],
["3手・応手 033",[["61",-4],["62",-8],["94",-1],["54",10],["55",6],["96",14]],[[7,1]],[[[45,21,0,0],[12,2,0,0],[-1,1,7,0]],[[45,21,0,0],[12,4,0,0],[-1,5,7,0]]]],
["3手・応手 034",[["53",6],["23",9],["54",10],["34",-8],["65",1],["16",2]],[[7,1]],[[[22,32,0,1],[33,25,0,0],[-1,16,7,0]],[[22,32,0,1],[33,43,0,0],[-1,52,7,0]]]],
["3手・応手 035",[["41",-4],["12",-8],["43",-1],["33",4],["35",4],["26",6]],[[2,1],[5,1]],[[[-1,35,2,0],[-1,26,1,0],[-1,16,5,0]],[[-1,35,2,0],[17,25,0,0],[-1,34,5,0]],[[-1,35,2,0],[-1,26,2,0],[-1,16,5,0]],[[-1,35,2,0],[-1,26,3,0],[-1,16,5,0]],[[-1,35,2,0],[-1,26,4,0],[-1,16,5,0]],[[-1,35,2,0],[-1,26,5,0],[-1,16,5,0]],[[-1,35,2,0],[-1,26,6,0],[-1,16,5,0]],[[-1,35,2,0],[-1,26,7,0],[-1,16,5,0]],[[-1,35,2,0],[17,7,0,0],[-1,16,5,0]]]],
["3手・応手 036",[["41",-8],["22",5],["12",-4],["33",4],["54",6]],[[7,1]],[[[31,21,0,1],[-1,13,1,0],[-1,6,7,0]],[[31,21,0,1],[5,4,0,0],[-1,5,7,0]],[[31,21,0,1],[-1,13,2,0],[-1,6,7,0]],[[31,21,0,1],[-1,13,3,0],[-1,6,7,0]],[[31,21,0,1],[-1,13,4,0],[-1,6,7,0]],[[31,21,0,1],[-1,13,5,0],[-1,6,7,0]],[[31,21,0,1],[-1,13,6,0],[-1,6,7,0]],[[31,21,0,1],[-1,13,7,0],[-1,6,7,0]]]],
["3手・応手 037",[["72",9],["54",-8],["25",3],["66",7],["57",6],["47",15]],[[4,1]],[[[-1,23,4,0],[31,22,0,0],[48,12,0,1]],[[-1,23,4,0],[31,40,0,0],[59,50,0,0]]]],
["3手・応手 038",[["83",-8],["64",14],["65",15],["56",2],["87",9],["77",-5]],[[7,1]],[[[39,29,0,0],[19,18,0,0],[-1,27,7,0]],[[39,29,0,0],[19,9,0,0],[-1,0,7,0]]]],
["3手・応手 039",[["82",7],["63",-8],["84",7],["95",-2],["75",4],["66",14],["56",-3],["47",4]],[],[[[28,30,0,0],[21,20,0,0],[30,12,0,1]],[[28,30,0,0],[21,22,0,0],[48,32,0,0]]]],
["3手・応手 040",[["54",7],["45",3],["25",-8],["46",-3],["26",-1],["16",-5],["38",-1]],[[5,1],[6,1]],[[[-1,35,6,0],[43,42,0,0],[-1,51,5,0]],[[-1,35,6,0],[43,44,0,0],[-1,43,5,0]]]],
["3手・応手 041",[["92",1],["93",-8],["84",2],["86",9],["76",3]],[[2,1],[3,1]],[[[-1,37,3,0],[18,27,0,0],[-1,36,2,0]],[[-1,37,3,0],[18,9,0,0],[-1,18,2,0]]]],
["3手・応手 042",[["22",-8],["34",2],["24",9],["26",-3]],[[5,1]],[[[33,24,0,1],[16,17,0,0],[-1,16,5,0]],[[33,24,0,1],[16,6,0,0],[-1,15,5,0]],[[33,24,0,1],[16,7,0,0],[-1,16,5,0]],[[33,24,0,1],[16,8,0,0],[-1,16,5,0]]]],
["3手・応手 043",[["42",-8],["22",-3],["13",6],["64",-4],["14",6],["56",7]],[[7,1]],[[[26,34,0,1],[-1,24,1,0],[-1,5,7,0]],[[26,34,0,1],[14,23,0,0],[-1,14,7,0]],[[26,34,0,1],[-1,24,2,0],[-1,5,7,0]],[[26,34,0,1],[-1,24,3,0],[-1,5,7,0]],[[26,34,0,1],[-1,24,4,0],[-1,5,7,0]],[[26,34,0,1],[-1,24,5,0],[-1,5,7,0]],[[26,34,0,1],[14,6,0,0],[-1,5,7,0]]]],
["3手・応手 044",[["53",-5],["95",10],["75",-8],["46",-4],["77",-4],["88",-2],["68",15],["79",11],["69",5]],[[7,1]],[[[-1,37,7,0],[38,29,0,0],[36,28,0,0]],[[-1,37,7,0],[38,47,0,0],[66,39,0,0]]]],
["3手・応手 045",[["73",-4],["94",-8],["96",1],["87",15]],[[5,1]],[[[45,36,0,0],[27,18,0,0],[-1,19,5,0]],[[45,36,0,0],[27,36,0,0],[-1,37,5,0]]]],
["3手・応手 046",[["53",14],["34",-3],["24",-8],["15",7],["57",5]],[[7,1]],[[[22,14,0,0],[-1,24,1,0],[-1,43,7,0]],[[22,14,0,0],[34,25,0,0],[-1,34,7,0]],[[22,14,0,0],[-1,24,2,0],[-1,43,7,0]],[[22,14,0,0],[-1,24,3,0],[-1,43,7,0]],[[22,14,0,0],[-1,24,4,0],[-1,43,7,0]],[[22,14,0,0],[-1,24,5,0],[-1,43,7,0]],[[22,14,0,0],[-1,24,6,0],[-1,43,7,0]]]],
["3手・応手 047",[["92",-8],["85",15],["86",9]],[[4,1]],[[[-1,19,4,0],[9,0,0,0],[19,10,0,1]],[[-1,19,4,0],[9,18,0,0],[37,27,0,0]],[[-1,19,4,0],[9,1,0,0],[19,10,0,1]]]],
["3手・応手 048",[["81",5],["51",-8],["82",-1],["83",6],["33",7],["23",5],["34",-4],["24",-1]],[[7,1]],[[[24,22,0,1],[-1,13,1,0],[-1,3,7,0]],[[24,22,0,1],[4,5,0,0],[-1,4,7,0]],[[24,22,0,1],[-1,13,2,0],[-1,3,7,0]],[[24,22,0,1],[-1,13,3,0],[-1,3,7,0]],[[24,22,0,1],[-1,13,4,0],[-1,3,7,0]],[[24,22,0,1],[-1,13,5,0],[-1,3,7,0]],[[24,22,0,1],[-1,13,6,0],[-1,3,7,0]]]],
["3手・応手 049",[["61",-2],["62",-8],["33",15],["95",-3],["55",5],["96",-5],["66",3],["56",3]],[[5,1]],[[[48,29,0,0],[12,11,0,0],[-1,10,5,0]],[[48,29,0,0],[12,13,0,0],[-1,14,5,0]],[[48,29,0,0],[12,2,0,0],[-1,10,5,0]],[[48,29,0,0],[12,4,0,0],[-1,14,5,0]]]],
["3手・応手 050",[["31",5],["21",-3],["11",-3],["42",14],["23",-8],["46",6],["37",4]],[[5,1]],[[[14,15,0,0],[25,17,0,0],[-1,16,5,0]],[[14,15,0,0],[25,33,0,0],[-1,42,5,0]]]],
["3手・応手 051",[["16",-8],["49",12],["39",5],["29",7]],[[6,1],[7,1]],[[[-1,43,6,0],[53,44,0,0],[-1,35,7,0]],[[-1,43,6,0],[53,62,0,0],[-1,53,7,0]]]],
["3手・応手 052",[["21",-8],["52",7],["24",-1]],[[3,1],[4,1]],[[[-1,24,3,0],[7,6,0,0],[-1,16,4,0]],[[-1,24,3,0],[7,8,0,0],[-1,17,4,0]]]],
["3手・応手 053",[["41",-8],["63",7],["43",-1],["23",9],["15",-2]],[[5,1]],[[[21,3,0,1],[-1,4,1,0],[-1,15,5,0]],[[21,3,0,1],[5,14,0,0],[-1,13,5,0]],[[21,3,0,1],[-1,4,2,0],[-1,15,5,0]],[[21,3,0,1],[-1,4,3,0],[-1,15,5,0]],[[21,3,0,1],[-1,4,4,0],[-1,15,5,0]],[[21,3,0,1],[-1,4,5,0],[-1,15,5,0]],[[21,3,0,1],[-1,4,6,0],[-1,15,5,0]],[[21,3,0,1],[-1,4,7,0],[-1,15,5,0]]]],
["3手・応手 054",[["22",-8],["55",-5],["25",3],["46",-3]],[[5,2]],[[[-1,24,5,0],[16,17,0,0],[-1,16,5,0]],[[-1,24,5,0],[16,6,0,0],[-1,15,5,0]],[[-1,24,5,0],[16,7,0,0],[-1,16,5,0]],[[-1,24,5,0],[16,8,0,0],[-1,16,5,0]]]],
["3手・応手 055",[["32",7],["14",-8],["45",15],["27",-5]],[[2,1]],[[[-1,44,2,0],[35,25,0,0],[41,33,0,0]],[[-1,44,2,0],[35,34,0,0],[15,33,0,1]]]],
["3手・応手 056",[["93",-8],["73",6],["85",4]],[[7,1]],[[[37,28,0,0],[18,27,0,0],[-1,36,7,0]],[[37,28,0,0],[18,9,0,0],[-1,0,7,0]]]],
["3手・応手 057",[["61",-3],["51",15],["32",-8],["14",3],["46",15]],[[5,1]],[[[4,7,0,0],[15,24,0,0],[-1,34,5,0]],[[4,7,0,0],[15,7,0,0],[-1,16,5,0]]]],
["3手・応手 058",[["52",-1],["93",6],["83",5],["63",-8],["53",-5],["74",-2],["56",7],["77",-3]],[[5,1],[6,1]],[[[-1,11,6,0],[21,12,0,0],[-1,3,5,0]],[[-1,11,6,0],[21,30,0,0],[-1,40,5,0]]]],
["3手・応手 059",[["62",7],["52",-4],["32",4],["63",-1],["33",-8],["36",5],["57",6],["27",7]],[[5,1]],[[[61,25,0,1],[24,14,0,0],[-1,5,5,0]],[[61,25,0,1],[24,32,0,0],[-1,41,5,0]]]],
["3手・応手 060",[["33",7],["13",12],["74",-3],["65",-5],["45",-8],["68",-4],["58",2],["79",4]],[[2,1],[5,1]],[[[-1,59,2,0],[-1,50,1,0],[-1,42,5,0]],[[-1,59,2,0],[-1,50,2,0],[-1,42,5,0]],[[-1,59,2,0],[-1,50,3,0],[-1,42,5,0]],[[-1,59,2,0],[-1,50,4,0],[-1,42,5,0]],[[-1,59,2,0],[-1,50,5,0],[-1,42,5,0]],[[-1,59,2,0],[-1,50,6,0],[-1,42,5,0]],[[-1,59,2,0],[-1,50,7,0],[-1,42,5,0]]]],
["3手・応手 061",[["31",-8],["42",-5],["63",-3],["23",15],["64",1],["45",6]],[[3,1],[5,1]],[[[-1,23,3,0],[14,23,0,0],[-1,15,5,0]],[[-1,23,3,0],[6,5,0,0],[-1,4,5,0]]]],
["3手・応手 062",[["42",-8],["53",1],["65",-1],["45",3]],[[4,1],[5,1]],[[[-1,24,4,0],[14,23,0,0],[-1,32,5,0]],[[-1,24,4,0],[14,4,0,0],[-1,13,5,0]],[[-1,24,4,0],[14,5,0,0],[-1,14,5,0]],[[-1,24,4,0],[14,6,0,0],[-1,15,5,0]]]],
["3手・応手 063",[["64",-4],["34",2],["95",15],["55",5],["86",-2],["66",-8],["78",-4],["38",15],["49",-5]],[[5,1]],[[[69,66,0,0],[-1,57,1,0],[-1,56,5,0]],[[69,66,0,0],[-1,57,2,0],[-1,56,5,0]],[[69,66,0,0],[-1,57,3,0],[-1,56,5,0]],[[69,66,0,0],[-1,57,4,0],[-1,56,5,0]],[[69,66,0,0],[-1,57,5,0],[-1,56,5,0]],[[69,66,0,0],[-1,57,6,0],[-1,56,5,0]],[[69,66,0,0],[48,47,0,0],[-1,56,5,0]],[[69,66,0,0],[65,57,0,0],[-1,56,5,0]],[[69,66,0,0],[65,57,0,1],[-1,56,5,0]]]],
["3手・応手 064",[["91",-3],["92",-8],["73",4],["65",-4]],[[4,1],[5,1]],[[[-1,1,4,0],[9,1,0,0],[-1,10,5,0]],[[-1,1,4,0],[9,18,0,0],[-1,28,5,0]],[[-1,1,4,0],[9,19,0,0],[-1,28,5,0]]]],
["3手・応手 065",[["14",-8],["26",5],["17",9],["28",2]],[[7,1]],[[[52,44,0,0],[35,26,0,0],[-1,35,7,0]],[[52,44,0,0],[35,44,0,0],[-1,53,7,0]]]],
["3手・応手 066",[["83",-8],["74",7],["64",12],["54",-4],["76",12]],[[5,1]],[[[29,20,0,1],[19,27,0,0],[-1,37,5,0]],[[29,20,0,1],[19,9,0,0],[-1,10,5,0]]]],
["3手・応手 067",[["71",-8],["42",15],["75",3]],[[6,1]],[[[38,19,0,0],[2,1,0,0],[-1,9,6,0]],[[38,19,0,0],[2,3,0,0],[-1,11,6,0]]]],
["3手・応手 068",[["92",4],["94",-8],["75",6],["87",-3],["67",-2]],[[6,1],[7,1]],[[[-1,47,6,0],[-1,37,1,0],[-1,18,7,0]],[[-1,47,6,0],[27,36,0,0],[-1,27,7,0]],[[-1,47,6,0],[-1,37,2,0],[-1,18,7,0]],[[-1,47,6,0],[-1,37,3,0],[-1,18,7,0]],[[-1,47,6,0],[-1,37,4,0],[-1,18,7,0]],[[-1,47,6,0],[-1,37,5,0],[-1,18,7,0]],[[-1,47,6,0],[-1,37,7,0],[-1,18,7,0]]]],
["3手・応手 069",[["41",-8],["62",-5],["43",14],["24",-1]],[[2,1],[7,1]],[[[-1,14,2,0],[5,4,0,0],[-1,5,7,0]],[[-1,14,2,0],[5,6,0,0],[-1,7,7,0]]]],
["3手・応手 070",[["12",-8],["33",7],["46",6],["26",9]],[[2,1]],[[[24,15,0,1],[-1,16,1,0],[-1,26,2,0]],[[24,15,0,1],[17,8,0,0],[-1,17,2,0]],[[24,15,0,1],[-1,16,2,0],[-1,26,2,0]],[[24,15,0,1],[-1,16,3,0],[-1,26,2,0]],[[24,15,0,1],[-1,16,4,0],[-1,26,2,0]],[[24,15,0,1],[-1,16,5,0],[-1,26,2,0]],[[24,15,0,1],[-1,16,6,0],[-1,26,2,0]],[[24,15,0,1],[-1,16,7,0],[-1,26,2,0]]]],
["3手・応手 071",[["62",-8],["32",2],["93",-1],["73",-1],["54",5],["55",-4]],[[4,1],[5,1]],[[[-1,21,4,0],[12,2,0,0],[-1,11,5,0]],[[-1,21,4,0],[12,3,0,0],[-1,12,5,0]],[[-1,21,4,0],[12,4,0,0],[-1,13,5,0]]]],
["3手・応手 072",[["21",-8],["53",5],["23",5],["54",5]],[[2,1],[3,1]],[[[-1,24,3,0],[7,6,0,0],[-1,15,2,0]],[[-1,24,3,0],[7,8,0,0],[-1,17,2,0]]]],
["3手・応手 073",[["51",-4],["11",-1],["22",-8],["55",-4],["35",1],["25",3]],[[5,2]],[[[-1,24,5,0],[16,17,0,0],[-1,16,5,0]],[[-1,24,5,0],[16,6,0,0],[-1,15,5,0]],[[-1,24,5,0],[16,7,0,0],[-1,16,5,0]]]],
["3手・応手 074",[["81",-8],["92",-3],["72",1],["63",14],["94",-5],["54",-1]],[[7,2]],[[[-1,19,7,0],[-1,10,1,0],[-1,2,7,0]],[[-1,19,7,0],[1,0,0,0],[-1,1,7,0]],[[-1,19,7,0],[-1,10,2,0],[-1,2,7,0]],[[-1,19,7,0],[-1,10,3,0],[-1,2,7,0]],[[-1,19,7,0],[-1,10,4,0],[-1,2,7,0]],[[-1,19,7,0],[-1,10,5,0],[-1,2,7,0]],[[-1,19,7,0],[-1,10,6,0],[-1,2,7,0]]]],
["3手・応手 075",[["31",-4],["32",-8],["53",7],["44",12],["56",5]],[[3,1],[5,1]],[[[-1,34,3,0],[15,14,0,0],[-1,13,5,0]],[[-1,34,3,0],[15,16,0,0],[-1,17,5,0]],[[-1,34,3,0],[15,5,0,0],[-1,13,5,0]],[[-1,34,3,0],[15,7,0,0],[-1,17,5,0]]]],
["3手・応手 076",[["84",9],["96",-8],["68",5],["89",15]],[[2,1]],[[[-1,63,2,0],[-1,54,1,0],[73,37,0,0]],[[-1,63,2,0],[-1,54,2,0],[73,37,0,0]],[[-1,63,2,0],[-1,54,3,0],[73,37,0,0]],[[-1,63,2,0],[-1,54,4,0],[73,37,0,0]],[[-1,63,2,0],[-1,54,5,0],[73,37,0,0]],[[-1,63,2,0],[-1,54,6,0],[73,37,0,0]],[[-1,63,2,0],[-1,54,7,0],[73,37,0,0]]]],
["3手・応手 077",[["72",-1],["83",-1],["63",-1],["74",-8],["76",14],["97",4],["77",11],["57",10]],[[5,1],[7,1]],[[[-1,38,7,0],[29,28,0,0],[-1,27,5,0]],[[-1,38,7,0],[29,30,0,0],[-1,31,5,0]]]],
["3手・応手 078",[["73",-3],["84",11],["95",-8],["75",-4],["97",-2],["77",-3],["98",5]],[[4,1],[5,1]],[[[-1,27,5,0],[36,45,0,0],[-1,55,4,0]],[[-1,27,5,0],[36,46,0,0],[-1,55,4,0]]]],
["3手・応手 079",[["51",6],["83",-8],["53",-3],["74",7],["97",6],["87",-2]],[[7,1]],[[[4,20,0,1],[19,18,0,0],[-1,27,7,0]],[[4,20,0,1],[19,9,0,0],[-1,0,7,0]]]],
["3手・応手 080",[["81",-1],["92",-8],["73",5],["63",6],["66",2]],[[4,1],[7,1]],[[[-1,19,4,0],[9,0,0,0],[-1,9,7,0]],[[-1,19,4,0],[9,18,0,0],[-1,27,7,0]]]],
["3手・応手 081",[["61",-2],["82",5],["72",5],["62",-5],["93",-8],["75",7],["67",-3]],[[5,1]],[[[38,36,0,0],[-1,27,1,0],[-1,19,5,0]],[[38,36,0,0],[18,28,0,0],[-1,37,5,0]],[[38,36,0,0],[-1,27,2,0],[-1,19,5,0]],[[38,36,0,0],[-1,27,3,0],[-1,19,5,0]],[[38,36,0,0],[-1,27,4,0],[-1,19,5,0]],[[38,36,0,0],[-1,27,6,0],[-1,19,5,0]],[[38,36,0,0],[-1,27,7,0],[-1,19,5,0]]]],
["3手・応手 082",[["11",-8],["14",3],["15",3]],[[3,1],[7,1]],[[[-1,25,3,0],[8,17,0,0],[-1,8,7,0]],[[-1,25,3,0],[8,7,0,0],[-1,16,7,0]]]],
["3手・応手 083",[["64",4],["44",14],["36",-8],["67",14],["47",3],["28",2],["29",3]],[],[[[32,52,0,0],[51,50,0,0],[52,60,0,0]],[[32,52,0,0],[51,59,0,0],[52,60,0,0]]]],
["3手・応手 084",[["43",9],["13",-8],["44",1],["45",6],["35",5],["46",11]],[[5,1],[6,1]],[[[-1,6,6,0],[-1,16,1,0],[-1,34,5,0]],[[-1,6,6,0],[26,35,0,0],[-1,43,5,0]],[[-1,6,6,0],[-1,16,2,0],[-1,34,5,0]],[[-1,6,6,0],[-1,16,3,0],[-1,34,5,0]],[[-1,6,6,0],[-1,16,4,0],[-1,34,5,0]],[[-1,6,6,0],[-1,16,5,0],[-1,34,5,0]],[[-1,6,6,0],[-1,16,7,0],[-1,34,5,0]]]],
["3手・応手 085",[["52",-3],["73",7],["43",-5],["54",-8],["85",4],["75",-1],["25",3],["46",5],["87",5]],[[7,1]],[[[-1,40,7,0],[31,30,0,0],[20,29,0,1]],[[-1,40,7,0],[31,32,0,0],[50,41,0,0]]]],
["3手・応手 086",[["42",-8],["32",4],["45",14],["35",-2],["15",-2],["66",3],["36",-4]],[[4,1],[5,1]],[[[-1,23,4,0],[14,22,0,0],[-1,21,5,0]],[[-1,23,4,0],[14,24,0,0],[-1,25,5,0]],[[-1,23,4,0],[14,4,0,0],[-1,13,5,0]]]],
["3手・応手 087",[["51",-2],["52",-8],["74",-1],["44",10],["76",-5],["66",1]],[[5,2]],[[[-1,22,5,0],[13,3,0,0],[-1,12,5,0]],[[-1,22,5,0],[13,5,0,0],[-1,14,5,0]]]],
["3手・応手 088",[["94",5],["86",-8],["77",-3],["68",7],["99",15]],[[5,1]],[[[72,36,0,0],[46,47,0,0],[-1,46,5,0]],[[72,36,0,0],[46,55,0,0],[-1,46,5,0]]]],
["3手・応手 089",[["31",-1],["21",-8],["12",2],["33",-3],["23",3],["54",3],["35",3]],[[7,1]],[[[17,8,0,1],[7,15,0,0],[-1,14,7,0]],[[17,8,0,1],[7,16,0,0],[-1,17,7,0]]]],
["3手・応手 090",[["51",-8],["62",1],["44",12]],[[5,1],[7,1]],[[[-1,3,7,0],[4,13,0,0],[-1,22,5,0]],[[-1,3,7,0],[4,14,0,0],[-1,23,5,0]]]],
["3手・応手 091",[["73",-3],["94",-8],["84",-1],["74",12],["87",14]],[[3,1],[5,1]],[[[-1,46,3,0],[27,18,0,0],[-1,19,5,0]],[[-1,46,3,0],[27,36,0,0],[-1,45,5,0]],[[-1,46,3,0],[27,37,0,0],[-1,45,5,0]]]],
["3手・応手 092",[["92",10],["52",1],["73",-8],["54",4],["45",-2],["87",15]],[[5,1]],[[[55,10,0,0],[20,29,0,0],[-1,39,5,0]],[[55,10,0,0],[20,30,0,0],[-1,39,5,0]]]],
["3手・応手 093",[["41",15],["31",4],["33",-8],["14",12]],[[2,1]],[[[-1,42,2,0],[-1,33,1,0],[5,14,0,0]],[[-1,42,2,0],[-1,33,2,0],[5,14,0,0]],[[-1,42,2,0],[-1,33,3,0],[5,14,0,0]],[[-1,42,2,0],[-1,33,4,0],[5,14,0,0]],[[-1,42,2,0],[-1,33,5,0],[5,14,0,0]],[[-1,42,2,0],[-1,33,6,0],[5,14,0,0]],[[-1,42,2,0],[-1,33,7,0],[5,14,0,0]]]],
["3手・応手 094",[["71",-8],["72",-2],["53",-4],["74",3],["65",-5]],[[3,1],[5,1]],[[[-1,21,3,0],[2,1,0,0],[-1,10,5,0]],[[-1,21,3,0],[2,3,0,0],[-1,4,5,0]]]],
["3手・応手 095",[["43",-1],["33",4],["23",-8],["14",-3],["15",14]],[[7,1]],[[[-1,16,7,0],[25,26,0,0],[44,34,0,0]],[[-1,16,7,0],[25,33,0,0],[16,43,0,1]]]],
["3手・応手 096",[["32",-2],["12",-8],["44",-3],["35",9],["26",2]],[[4,1]],[[[-1,25,4,0],[17,26,0,0],[42,34,0,0]],[[-1,25,4,0],[17,7,0,0],[25,16,0,1]],[[-1,25,4,0],[17,8,0,0],[25,16,0,1]]]],
["3手・応手 097",[["81",-2],["82",14],["72",6],["62",-8],["73",-4],["64",1],["95",2]],[[7,1]],[[[11,21,0,1],[12,3,0,0],[-1,2,7,0]],[[11,21,0,1],[12,4,0,0],[-1,5,7,0]]]],
["3手・応手 098",[["31",7],["22",-8],["12",-5],["14",-1],["45",-1],["26",-2]],[[4,1],[5,1]],[[[-1,24,4,0],[16,25,0,0],[-1,34,5,0]],[[-1,24,4,0],[16,6,0,0],[-1,15,5,0]],[[-1,24,4,0],[16,26,0,0],[-1,34,5,0]]]],
["3手・応手 099",[["92",-8],["73",6]],[[5,1],[6,1]],[[[-1,1,6,0],[9,1,0,0],[-1,10,5,0]],[[-1,1,6,0],[9,18,0,0],[-1,28,5,0]],[[-1,1,6,0],[9,19,0,0],[-1,28,5,0]]]],
["3手・応手 100",[["25",9],["15",-5],["46",-8],["77",15],["59",2]],[[5,1]],[[[56,58,0,0],[50,41,0,0],[-1,42,5,0]],[[56,58,0,0],[50,51,0,0],[-1,42,5,0]]]],
["5手・応手 001",[["72",7],["62",7],["83",-8],["66",-3]],[[2,1],[3,1]],[[[11,10,0,1],[19,27,0,0],[-1,45,2,0],[-1,36,1,0],[-1,46,3,0]],[[11,10,0,1],[19,29,0,0],[-1,47,2,0],[-1,38,1,0],[-1,46,3,0]],[[11,10,0,1],[19,27,0,0],[-1,45,2,0],[-1,36,2,0],[-1,46,3,0]],[[11,10,0,1],[19,27,0,0],[-1,45,2,0],[-1,36,3,0],[-1,46,3,0]],[[11,10,0,1],[19,27,0,0],[-1,45,2,0],[-1,36,4,0],[-1,46,3,0]],[[11,10,0,1],[19,27,0,0],[-1,45,2,0],[-1,36,5,0],[-1,46,3,0]],[[11,10,0,1],[19,27,0,0],[-1,45,2,0],[-1,36,6,0],[-1,46,3,0]],[[11,10,0,1],[19,29,0,0],[-1,47,2,0],[-1,38,2,0],[-1,46,3,0]],[[11,10,0,1],[19,29,0,0],[-1,47,2,0],[-1,38,3,0],[-1,46,3,0]],[[11,10,0,1],[19,29,0,0],[-1,47,2,0],[-1,38,4,0],[-1,46,3,0]],[[11,10,0,1],[19,29,0,0],[-1,47,2,0],[-1,38,5,0],[-1,46,3,0]],[[11,10,0,1],[19,29,0,0],[-1,47,2,0],[-1,38,6,0],[-1,46,3,0]]]],
["5手・応手 002",[["31",-4],["43",-8],["74",-4],["44",3],["75",14],["35",12]],[[4,1],[6,1]],[[[-1,33,4,0],[23,31,0,0],[-1,11,6,0],[-1,21,1,0],[42,41,0,0]],[[-1,33,4,0],[23,31,0,0],[-1,11,6,0],[31,40,0,0],[11,41,0,1]],[[-1,33,4,0],[23,31,0,0],[-1,11,6,0],[-1,21,2,0],[42,41,0,0]],[[-1,33,4,0],[23,31,0,0],[-1,11,6,0],[-1,21,3,0],[42,41,0,0]],[[-1,33,4,0],[23,31,0,0],[-1,11,6,0],[-1,21,5,0],[42,41,0,0]],[[-1,33,4,0],[23,31,0,0],[-1,11,6,0],[-1,21,7,0],[42,41,0,0]],[[-1,33,4,0],[23,31,0,0],[-1,11,6,0],[29,21,0,0],[42,41,0,0]]]],
["5手・応手 003",[["42",14],["33",14],["23",-1],["34",-1],["14",-8],["18",-5]],[[2,1]],[[[24,44,0,0],[35,26,0,0],[14,6,0,0],[-1,16,2,0],[-1,35,2,0]],[[24,44,0,0],[35,26,0,0],[14,6,0,0],[26,17,0,0],[-1,26,2,0]],[[24,44,0,0],[35,26,0,0],[14,6,0,0],[-1,16,3,0],[-1,35,2,0]],[[24,44,0,0],[35,26,0,0],[14,6,0,0],[-1,16,4,0],[-1,35,2,0]],[[24,44,0,0],[35,26,0,0],[14,6,0,0],[-1,16,5,0],[-1,35,2,0]],[[24,44,0,0],[35,26,0,0],[14,6,0,0],[-1,16,7,0],[-1,35,2,0]]]],
["5手・応手 004",[["81",-8],["51",14],["92",-1],["74",-1],["64",15],["54",-4]],[[3,1],[5,1]],[[[30,3,0,0],[-1,2,2,0],[-1,11,5,0],[1,0,0,0],[-1,19,3,0]],[[30,3,0,0],[1,10,0,0],[-1,27,3,0],[10,18,0,0],[-1,28,5,0]],[[30,3,0,0],[-1,2,3,0],[-1,11,5,0],[1,0,0,0],[-1,19,3,0]],[[30,3,0,0],[-1,2,4,0],[-1,11,5,0],[1,0,0,0],[-1,19,3,0]],[[30,3,0,0],[-1,2,5,0],[-1,11,5,0],[1,0,0,0],[-1,19,3,0]],[[30,3,0,0],[-1,2,6,0],[-1,11,5,0],[1,0,0,0],[-1,19,3,0]],[[30,3,0,0],[-1,2,7,0],[-1,11,5,0],[1,0,0,0],[-1,19,3,0]],[[30,3,0,0],[1,10,0,0],[-1,27,3,0],[10,19,0,0],[-1,28,5,0]]]],
["5手・応手 005",[["51",-2],["52",-8],["43",2],["65",3],["26",11]],[[5,1],[7,1]],[[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[-1,12,1,0],[-1,11,5,0]],[[-1,22,7,0],[13,12,0,0],[22,20,0,1],[12,13,0,0],[-1,12,5,0]],[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[-1,12,2,0],[-1,11,5,0]],[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[-1,12,3,0],[-1,11,5,0]],[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[-1,12,4,0],[-1,11,5,0]],[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[-1,12,5,0],[-1,11,5,0]],[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[-1,12,6,0],[-1,11,5,0]],[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[-1,12,7,0],[-1,11,5,0]],[[-1,22,7,0],[13,12,0,0],[22,20,0,1],[12,3,0,0],[-1,12,5,0]],[[-1,22,7,0],[13,3,0,0],[22,21,0,1],[3,2,0,0],[-1,11,5,0]]]],
["5手・応手 006",[["51",15],["63",-8],["95",14],["35",-4],["46",3],["36",10]],[[6,1]],[[[4,12,0,0],[21,29,0,0],[-1,49,6,0],[-1,39,1,0],[12,20,0,0]],[[4,12,0,0],[21,29,0,0],[-1,49,6,0],[29,38,0,0],[12,39,0,0]],[[4,12,0,0],[21,29,0,0],[-1,49,6,0],[-1,39,2,0],[12,20,0,0]],[[4,12,0,0],[21,29,0,0],[-1,49,6,0],[-1,39,3,0],[12,20,0,0]],[[4,12,0,0],[21,29,0,0],[-1,49,6,0],[-1,39,4,0],[12,20,0,0]],[[4,12,0,0],[21,29,0,0],[-1,49,6,0],[-1,39,5,0],[12,20,0,0]],[[4,12,0,0],[21,29,0,0],[-1,49,6,0],[-1,39,7,0],[12,20,0,0]]]],
["5手・応手 007",[["53",-4],["33",-1],["64",-8],["75",7],["76",-2],["66",-5],["98",3],["38",14]],[[4,1],[6,1]],[[[69,29,0,0],[30,31,0,0],[-1,15,6,0],[-1,23,1,0],[-1,41,4,0]],[[69,29,0,0],[30,31,0,0],[-1,15,6,0],[31,32,0,0],[-1,42,4,0]],[[69,29,0,0],[30,31,0,0],[-1,15,6,0],[-1,23,2,0],[-1,41,4,0]],[[69,29,0,0],[30,31,0,0],[-1,15,6,0],[-1,23,3,0],[-1,41,4,0]],[[69,29,0,0],[30,31,0,0],[-1,15,6,0],[-1,23,4,0],[-1,41,4,0]],[[69,29,0,0],[30,31,0,0],[-1,15,6,0],[-1,23,5,0],[-1,41,4,0]],[[69,29,0,0],[30,31,0,0],[-1,15,6,0],[-1,23,7,0],[-1,41,4,0]]]],
["5手・応手 008",[["96",1],["86",-8],["98",15],["78",11],["68",-1],["58",15],["79",-5]],[[5,1]],[[[63,55,0,0],[46,38,0,0],[67,40,0,0],[-1,39,2,0],[-1,37,5,0]],[[63,55,0,0],[46,38,0,0],[67,40,0,0],[38,29,0,0],[-1,30,5,0]],[[63,55,0,0],[46,38,0,0],[67,40,0,0],[-1,39,3,0],[-1,37,5,0]],[[63,55,0,0],[46,38,0,0],[67,40,0,0],[-1,39,4,0],[-1,37,5,0]],[[63,55,0,0],[46,38,0,0],[67,40,0,0],[-1,39,5,0],[-1,37,5,0]],[[63,55,0,0],[46,38,0,0],[67,40,0,0],[-1,39,6,0],[-1,37,5,0]]]],
["5手・応手 009",[["73",11],["63",-1],["53",-8],["33",5],["76",7],["36",-4],["57",-4],["47",7]],[[5,1]],[[[59,23,0,1],[22,30,0,0],[23,32,0,0],[-1,31,1,0],[-1,40,5,0]],[[59,23,0,1],[22,30,0,0],[23,32,0,0],[30,39,0,0],[-1,38,5,0]],[[59,23,0,1],[22,30,0,0],[23,32,0,0],[-1,31,2,0],[-1,40,5,0]],[[59,23,0,1],[22,30,0,0],[23,32,0,0],[-1,31,3,0],[-1,40,5,0]],[[59,23,0,1],[22,30,0,0],[23,32,0,0],[-1,31,4,0],[-1,40,5,0]],[[59,23,0,1],[22,30,0,0],[23,32,0,0],[-1,31,5,0],[-1,40,5,0]],[[59,23,0,1],[22,30,0,0],[23,32,0,0],[-1,31,6,0],[-1,40,5,0]]]],
["5手・応手 010",[["11",-8],["43",5],["33",7]],[[3,2]],[[[24,26,0,1],[-1,17,1,0],[-1,25,3,0],[8,7,0,0],[-1,24,3,0]],[[24,26,0,1],[8,7,0,0],[-1,24,3,0],[7,6,0,0],[-1,25,3,0]],[[24,26,0,1],[-1,17,2,0],[-1,25,3,0],[8,7,0,0],[-1,24,3,0]],[[24,26,0,1],[-1,17,3,0],[-1,25,3,0],[8,7,0,0],[-1,24,3,0]],[[24,26,0,1],[-1,17,4,0],[-1,25,3,0],[8,7,0,0],[-1,24,3,0]],[[24,26,0,1],[-1,17,5,0],[-1,25,3,0],[8,7,0,0],[-1,24,3,0]],[[24,26,0,1],[-1,17,6,0],[-1,25,3,0],[8,7,0,0],[-1,24,3,0]],[[24,26,0,1],[-1,17,7,0],[-1,25,3,0],[8,7,0,0],[-1,24,3,0]]]],
["5手・応手 011",[["41",-8],["74",15],["54",6]],[[5,1],[6,1]],[[[-1,15,5,0],[5,13,0,0],[29,21,0,0],[13,4,0,0],[-1,14,6,0]],[[-1,15,5,0],[5,4,0,0],[-1,14,6,0],[4,12,0,0],[29,11,0,0]],[[-1,15,5,0],[5,4,0,0],[-1,14,6,0],[4,13,0,0],[29,21,0,0]],[[-1,15,5,0],[5,4,0,0],[-1,14,6,0],[4,3,0,0],[29,11,0,0]]]],
["5手・応手 012",[["61",-8],["62",6],["33",6],["94",9]],[[7,1]],[[[24,4,0,1],[3,11,0,0],[12,20,0,1],[11,1,0,0],[-1,0,7,0]],[[24,4,0,1],[3,11,0,0],[12,20,0,1],[11,2,0,0],[-1,3,7,0]]]],
["5手・応手 013",[["22",-8],["43",6],["14",14],["36",2]],[[3,1]],[[[51,15,0,1],[16,17,0,0],[-1,34,3,0],[17,8,0,0],[15,7,0,0]],[[51,15,0,1],[16,8,0,0],[15,7,0,0],[8,17,0,0],[-1,34,3,0]]]],
["5手・応手 014",[["62",12],["42",-8],["34",14],["46",11],["26",15]],[[3,1]],[[[12,13,0,0],[14,15,0,0],[52,25,0,0],[15,6,0,0],[-1,23,3,0]],[[12,13,0,0],[14,6,0,0],[-1,23,3,0],[6,15,0,0],[52,25,0,0]]]],
["5手・応手 015",[["33",-8],["34",3],["15",11],["36",3]],[[5,2]],[[[-1,32,5,0],[24,15,0,0],[51,34,0,0],[15,25,0,0],[-1,35,5,0]],[[-1,32,5,0],[24,15,0,0],[51,34,0,0],[15,5,0,0],[-1,14,5,0]],[[-1,32,5,0],[24,15,0,0],[51,34,0,0],[15,6,0,0],[-1,15,5,0]],[[-1,32,5,0],[24,15,0,0],[51,34,0,0],[15,7,0,0],[-1,16,5,0]],[[-1,32,5,0],[24,25,0,0],[-1,16,5,0],[25,26,0,0],[44,34,0,0]]]],
["5手・応手 016",[["52",7],["83",-8],["63",3],["75",15]],[[3,1]],[[[13,11,0,1],[19,18,0,0],[38,36,0,0],[-1,27,1,0],[-1,37,3,0]],[[13,11,0,1],[19,27,0,0],[11,9,0,0],[-1,18,1,0],[-1,46,3,0]],[[13,11,0,1],[19,18,0,0],[38,36,0,0],[-1,27,2,0],[-1,37,3,0]],[[13,11,0,1],[19,18,0,0],[38,36,0,0],[-1,27,3,0],[-1,37,3,0]],[[13,11,0,1],[19,18,0,0],[38,36,0,0],[-1,27,4,0],[-1,37,3,0]],[[13,11,0,1],[19,18,0,0],[38,36,0,0],[-1,27,5,0],[-1,37,3,0]],[[13,11,0,1],[19,18,0,0],[38,36,0,0],[-1,27,6,0],[-1,37,3,0]],[[13,11,0,1],[19,27,0,0],[11,9,0,0],[-1,18,2,0],[-1,46,3,0]],[[13,11,0,1],[19,27,0,0],[11,9,0,0],[-1,18,3,0],[-1,46,3,0]],[[13,11,0,1],[19,27,0,0],[11,9,0,0],[-1,18,4,0],[-1,46,3,0]],[[13,11,0,1],[19,27,0,0],[11,9,0,0],[-1,18,5,0],[-1,46,3,0]],[[13,11,0,1],[19,27,0,0],[11,9,0,0],[-1,18,6,0],[-1,46,3,0]]]],
["5手・応手 017",[["41",5],["43",-2],["13",-8],["24",3],["25",15],["26",14]],[[4,1]],[[[34,17,0,1],[26,17,0,0],[-1,25,4,0],[17,26,0,0],[43,35,0,0]],[[34,17,0,1],[26,17,0,0],[-1,25,4,0],[17,7,0,0],[25,16,0,1]],[[34,17,0,1],[26,17,0,0],[-1,25,4,0],[17,8,0,0],[25,16,0,1]]]],
["5手・応手 018",[["52",-4],["32",-3],["73",9],["53",3],["43",-8],["13",-1],["55",-1],["45",4],["35",14]],[[5,1],[6,1]],[[[42,33,0,0],[23,22,0,0],[-1,6,6,0],[-1,14,1,0],[-1,31,5,0]],[[42,33,0,0],[23,14,0,0],[-1,24,6,0],[14,22,0,0],[-1,31,5,0]],[[42,33,0,0],[23,22,0,0],[-1,6,6,0],[-1,14,2,0],[-1,31,5,0]],[[42,33,0,0],[23,22,0,0],[-1,6,6,0],[-1,14,3,0],[-1,31,5,0]],[[42,33,0,0],[23,22,0,0],[-1,6,6,0],[-1,14,4,0],[-1,31,5,0]],[[42,33,0,0],[23,22,0,0],[-1,6,6,0],[-1,14,5,0],[-1,31,5,0]],[[42,33,0,0],[23,22,0,0],[-1,6,6,0],[-1,14,7,0],[-1,31,5,0]],[[42,33,0,0],[23,14,0,0],[-1,24,6,0],[14,6,0,0],[-1,16,5,0]]]],
["5手・応手 019",[["31",9],["62",-8],["73",2],["54",14],["35",2],["46",-5]],[[4,1]],[[[20,11,0,1],[12,13,0,0],[-1,22,4,0],[13,4,0,0],[11,12,0,0]],[[20,11,0,1],[12,4,0,0],[-1,12,4,0],[4,13,0,0],[31,22,0,0]],[[20,11,0,1],[12,4,0,0],[-1,12,4,0],[4,14,0,0],[31,22,0,0]]]],
["5手・応手 020",[["94",4],["64",7],["95",7],["76",-8],["98",5],["89",-5]],[[3,1],[6,1]],[[[-1,55,6,0],[47,46,0,0],[36,37,0,0],[46,56,0,0],[-1,75,3,0]],[[-1,55,6,0],[47,56,0,0],[-1,75,3,0],[56,46,0,0],[36,37,0,0]]]],
["5手・応手 021",[["91",9],["73",-8],["63",4],["65",-1],["45",1]],[[5,1],[6,1]],[[[-1,29,5,0],[20,10,0,0],[-1,20,6,0],[10,18,0,0],[29,28,0,0]],[[-1,29,5,0],[20,10,0,0],[-1,20,6,0],[10,2,0,0],[21,12,0,1]]]],
["5手・応手 022",[["93",-8],["63",14],["84",3],["64",1],["65",-5],["87",2]],[[2,1]],[[[28,9,0,1],[18,9,0,0],[-1,27,2,0],[-1,18,1,0],[21,1,0,0]],[[28,9,0,1],[18,27,0,0],[-1,36,2,0],[27,36,0,0],[21,37,0,0]],[[28,9,0,1],[18,9,0,0],[-1,27,2,0],[-1,18,2,0],[21,1,0,0]],[[28,9,0,1],[18,9,0,0],[-1,27,2,0],[-1,18,3,0],[21,1,0,0]],[[28,9,0,1],[18,9,0,0],[-1,27,2,0],[-1,18,4,0],[21,1,0,0]],[[28,9,0,1],[18,9,0,0],[-1,27,2,0],[-1,18,5,0],[21,1,0,0]],[[28,9,0,1],[18,9,0,0],[-1,27,2,0],[-1,18,6,0],[21,1,0,0]],[[28,9,0,1],[18,9,0,0],[-1,27,2,0],[-1,18,7,0],[21,1,0,0]]]],
["5手・応手 023",[["61",-1],["92",-8],["83",3],["63",15],["75",-1],["96",1]],[[2,1],[6,1]],[[[-1,27,2,0],[-1,18,1,0],[21,11,0,0],[-1,10,1,0],[-1,1,6,0]],[[-1,27,2,0],[9,1,0,0],[27,0,0,1],[1,10,0,0],[-1,2,6,0]],[[-1,27,2,0],[-1,18,1,0],[21,11,0,0],[-1,10,2,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,1,0],[21,11,0,0],[-1,10,3,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,1,0],[21,11,0,0],[-1,10,4,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,1,0],[21,11,0,0],[-1,10,5,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,1,0],[21,11,0,0],[-1,10,6,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,1,0],[21,11,0,0],[-1,10,7,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,2,0],[21,11,0,0],[-1,10,1,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,2,0],[21,11,0,0],[-1,10,2,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,2,0],[21,11,0,0],[-1,10,3,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,2,0],[21,11,0,0],[-1,10,4,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,2,0],[21,11,0,0],[-1,10,5,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,2,0],[21,11,0,0],[-1,10,6,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,2,0],[21,11,0,0],[-1,10,7,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,3,0],[21,11,0,0],[-1,10,1,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,3,0],[21,11,0,0],[-1,10,2,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,3,0],[21,11,0,0],[-1,10,3,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,3,0],[21,11,0,0],[-1,10,4,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,3,0],[21,11,0,0],[-1,10,5,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,3,0],[21,11,0,0],[-1,10,6,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,3,0],[21,11,0,0],[-1,10,7,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,4,0],[21,11,0,0],[-1,10,1,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,4,0],[21,11,0,0],[-1,10,2,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,4,0],[21,11,0,0],[-1,10,3,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,4,0],[21,11,0,0],[-1,10,4,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,4,0],[21,11,0,0],[-1,10,5,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,4,0],[21,11,0,0],[-1,10,6,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,4,0],[21,11,0,0],[-1,10,7,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,5,0],[21,11,0,0],[-1,10,1,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,5,0],[21,11,0,0],[-1,10,2,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,5,0],[21,11,0,0],[-1,10,3,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,5,0],[21,11,0,0],[-1,10,4,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,5,0],[21,11,0,0],[-1,10,5,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,5,0],[21,11,0,0],[-1,10,6,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,5,0],[21,11,0,0],[-1,10,7,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,6,0],[21,11,0,0],[-1,10,1,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,6,0],[21,11,0,0],[-1,10,2,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,6,0],[21,11,0,0],[-1,10,3,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,6,0],[21,11,0,0],[-1,10,4,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,6,0],[21,11,0,0],[-1,10,5,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,6,0],[21,11,0,0],[-1,10,7,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,7,0],[21,11,0,0],[-1,10,1,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,7,0],[21,11,0,0],[-1,10,2,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,7,0],[21,11,0,0],[-1,10,3,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,7,0],[21,11,0,0],[-1,10,4,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,7,0],[21,11,0,0],[-1,10,5,0],[-1,1,6,0]],[[-1,27,2,0],[-1,18,7,0],[21,11,0,0],[-1,10,6,0],[-1,1,6,0]],[[-1,27,2,0],[9,10,0,0],[-1,2,6,0],[10,1,0,0],[27,0,0,1]]]],
["5手・応手 024",[["24",14],["35",12],["36",-5],["16",-8],["28",6],["29",7]],[],[[[34,43,0,0],[53,61,0,0],[43,51,0,0],[61,53,0,0],[-1,52,5,0]],[[34,43,0,0],[53,61,0,0],[43,51,0,0],[61,69,0,0],[-1,78,5,0]]]],
["5手・応手 025",[["52",1],["32",6],["22",-3],["53",6],["54",5],["44",-5],["34",-8],["26",1]],[[4,1]],[[[22,32,0,1],[33,34,0,0],[-1,43,4,0],[34,26,0,0],[-1,25,5,0]],[[22,32,0,1],[33,34,0,0],[-1,43,4,0],[34,44,0,0],[-1,53,5,0]]]],
["5手・応手 026",[["91",-1],["81",-8],["62",9],["95",9]],[[4,2]],[[[-1,11,4,0],[1,10,0,0],[-1,19,4,0],[10,18,0,0],[36,27,0,0]],[[-1,11,4,0],[1,10,0,0],[-1,19,4,0],[10,20,0,0],[12,21,0,0]],[[-1,11,4,0],[1,9,0,0],[-1,19,4,0],[9,18,0,0],[36,27,0,0]]]],
["5手・応手 027",[["31",-4],["42",1],["23",6],["13",-8],["15",9],["16",-5]],[[5,1],[7,1]],[[[44,35,0,0],[26,16,0,0],[-1,17,7,0],[16,24,0,0],[-1,33,5,0]],[[44,35,0,0],[26,16,0,0],[-1,17,7,0],[16,7,0,0],[-1,8,5,0]]]],
["5手・応手 028",[["62",14],["73",4],["74",-8],["57",6]],[[7,1]],[[[-1,38,7,0],[29,19,0,0],[12,11,0,0],[19,18,0,0],[38,36,0,0]],[[-1,38,7,0],[29,19,0,0],[12,11,0,0],[19,9,0,0],[11,10,0,0]]]],
["5手・応手 029",[["95",-8],["65",-3],["78",5],["89",7]],[[7,1]],[[[-1,37,7,0],[36,27,0,0],[37,19,0,1],[27,36,0,0],[19,37,0,0]],[[-1,37,7,0],[36,45,0,0],[73,46,0,0],[45,54,0,0],[65,64,0,0]]]],
["5手・応手 030",[["73",6],["63",-3],["33",-3],["74",-2],["14",1],["45",-8],["35",2],["76",15],["26",-1]],[[7,1]],[[[47,50,0,0],[41,31,0,0],[-1,32,7,0],[31,22,0,0],[32,23,0,1]],[[47,50,0,0],[41,31,0,0],[-1,32,7,0],[31,39,0,0],[20,30,0,1]]]],
["5手・応手 031",[["71",-8],["92",2],["93",5],["53",-1],["74",6]],[[4,1],[5,1]],[[[-1,10,4,0],[2,11,0,0],[18,19,0,0],[11,12,0,0],[-1,13,5,0]],[[-1,10,4,0],[2,12,0,0],[-1,13,5,0],[12,11,0,0],[18,19,0,0]],[[-1,10,4,0],[2,11,0,0],[18,19,0,0],[11,3,0,0],[-1,13,5,0]],[[-1,10,4,0],[2,3,0,0],[-1,13,5,0],[3,11,0,0],[18,19,0,0]]]],
["5手・応手 032",[["61",5],["42",-1],["33",-8],["24",7],["25",10],["46",-2],["16",-1],["67",-2],["37",-1]],[[7,1]],[[[43,33,0,0],[24,15,0,0],[34,25,0,1],[15,5,0,0],[-1,4,7,0]],[[43,33,0,0],[24,15,0,0],[34,25,0,1],[15,6,0,0],[-1,7,7,0]]]],
["5手・応手 033",[["41",-8],["21",14],["11",-3],["22",9],["43",1],["54",4],["14",-4],["35",2],["15",-4]],[[7,1]],[[[23,14,0,1],[5,14,0,0],[7,23,0,0],[14,4,0,0],[-1,3,7,0]],[[23,14,0,1],[5,14,0,0],[7,23,0,0],[14,5,0,0],[-1,6,7,0]]]],
["5手・応手 034",[["61",-8],["82",12],["32",-5],["93",-3],["33",-1],["74",6],["54",5]],[[3,1]],[[[-1,22,3,0],[3,12,0,0],[31,21,0,0],[12,4,0,0],[21,13,0,0]],[[-1,22,3,0],[3,4,0,0],[29,5,0,1],[4,12,0,0],[31,21,0,0]]]],
["5手・応手 035",[["71",11],["63",-8],["44",6],["35",-2],["56",3],["67",-3]],[[5,1],[7,1]],[[[-1,30,5,0],[21,13,0,0],[32,22,0,1],[13,4,0,0],[-1,3,7,0]],[[-1,30,5,0],[21,13,0,0],[32,22,0,1],[13,5,0,0],[-1,6,7,0]]]],
["5手・応手 036",[["11",-8],["43",7],["34",-2],["14",-3],["45",-1]],[[3,1],[7,1]],[[[-1,6,7,0],[-1,7,1,0],[23,26,0,1],[-1,17,1,0],[-1,25,3,0]],[[-1,6,7,0],[8,16,0,0],[23,24,0,1],[16,17,0,0],[-1,34,3,0]],[[-1,6,7,0],[-1,7,1,0],[23,26,0,1],[-1,17,2,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,1,0],[23,26,0,1],[-1,17,3,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,1,0],[23,26,0,1],[-1,17,4,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,1,0],[23,26,0,1],[-1,17,5,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,1,0],[23,26,0,1],[-1,17,6,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,2,0],[23,26,0,1],[-1,17,1,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,2,0],[23,26,0,1],[-1,17,2,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,2,0],[23,26,0,1],[-1,17,3,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,2,0],[23,26,0,1],[-1,17,4,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,2,0],[23,26,0,1],[-1,17,5,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,2,0],[23,26,0,1],[-1,17,6,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,3,0],[23,26,0,1],[-1,17,1,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,3,0],[23,26,0,1],[-1,17,2,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,3,0],[23,26,0,1],[-1,17,3,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,3,0],[23,26,0,1],[-1,17,4,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,3,0],[23,26,0,1],[-1,17,5,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,3,0],[23,26,0,1],[-1,17,6,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,4,0],[23,26,0,1],[-1,17,1,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,4,0],[23,26,0,1],[-1,17,2,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,4,0],[23,26,0,1],[-1,17,3,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,4,0],[23,26,0,1],[-1,17,4,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,4,0],[23,26,0,1],[-1,17,5,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,4,0],[23,26,0,1],[-1,17,6,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,5,0],[23,26,0,1],[-1,17,1,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,5,0],[23,26,0,1],[-1,17,2,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,5,0],[23,26,0,1],[-1,17,3,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,5,0],[23,26,0,1],[-1,17,4,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,5,0],[23,26,0,1],[-1,17,5,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,5,0],[23,26,0,1],[-1,17,6,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,6,0],[23,26,0,1],[-1,17,1,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,6,0],[23,26,0,1],[-1,17,2,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,6,0],[23,26,0,1],[-1,17,3,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,6,0],[23,26,0,1],[-1,17,4,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,6,0],[23,26,0,1],[-1,17,5,0],[-1,25,3,0]],[[-1,6,7,0],[-1,7,6,0],[23,26,0,1],[-1,17,6,0],[-1,25,3,0]],[[-1,6,7,0],[8,17,0,0],[-1,34,3,0],[17,16,0,0],[23,24,0,1]]]],
["5手・応手 037",[["51",10],["21",-3],["42",4],["32",-8],["44",14],["24",5],["15",-2]],[[2,1]],[[[14,5,0,0],[15,14,0,0],[4,13,0,0],[14,6,0,0],[-1,15,2,0]],[[14,5,0,0],[15,6,0,0],[-1,15,2,0],[6,14,0,0],[4,13,0,0]]]],
["5手・応手 038",[["22",-8],["33",-1],["23",6],["44",-1],["26",15],["16",-2]],[[5,1]],[[[-1,15,5,0],[16,26,0,0],[25,17,0,1],[26,17,0,0],[52,16,0,0]],[[-1,15,5,0],[16,26,0,0],[25,17,0,1],[26,35,0,0],[17,25,0,0]],[[-1,15,5,0],[16,8,0,0],[25,17,0,1],[8,17,0,0],[52,16,0,0]]]],
["5手・応手 039",[["53",-8],["54",-4],["44",7],["85",5],["76",14],["46",-5],["57",-5]],[[7,1]],[[[47,31,0,0],[22,12,0,0],[-1,11,7,0],[12,3,0,0],[-1,13,4,0]],[[47,31,0,0],[22,13,0,0],[-1,14,7,0],[13,3,0,0],[-1,12,4,0]],[[47,31,0,0],[22,12,0,0],[-1,11,7,0],[12,4,0,0],[-1,13,4,0]],[[47,31,0,0],[22,13,0,0],[-1,14,7,0],[13,4,0,0],[-1,12,4,0]]]],
["5手・応手 040",[["71",-3],["51",-1],["21",-4],["52",-8],["65",2],["55",9],["45",7],["35",12],["86",-4]],[[2,1]],[[[-1,22,2,0],[13,22,0,0],[40,31,0,0],[22,13,0,0],[41,23,0,1]],[[-1,22,2,0],[13,22,0,0],[40,31,0,0],[22,31,0,0],[42,32,0,0]]]],
["5手・応手 041",[["91",5],["62",-1],["93",-1],["73",-8],["63",-2],["74",-2],["96",-2],["86",7],["66",6]],[[6,1]],[[[-1,10,6,0],[20,11,0,0],[10,2,0,1],[11,2,0,0],[46,1,0,1]],[[-1,10,6,0],[20,11,0,0],[10,2,0,1],[11,20,0,0],[2,10,0,0]]]],
["5手・応手 042",[["71",-8],["72",-5],["83",9],["84",-1],["64",4],["95",6],["55",1]],[[5,1]],[[[19,11,0,0],[2,11,0,0],[-1,20,5,0],[11,1,0,0],[-1,10,5,0]],[[19,11,0,0],[2,11,0,0],[-1,20,5,0],[11,2,0,0],[-1,11,5,0]],[[19,11,0,0],[2,11,0,0],[-1,20,5,0],[11,3,0,0],[-1,12,5,0]]]],
["5手・応手 043",[["22",15],["73",1],["53",1],["33",1],["54",-8],["34",9],["56",5],["37",-4],["58",-4]],[[7,1]],[[[-1,32,7,0],[31,21,0,0],[16,11,0,0],[21,22,0,0],[33,23,0,0]],[[-1,32,7,0],[31,22,0,0],[33,23,0,0],[22,21,0,0],[16,11,0,0]]]],
["5手・応手 044",[["83",-8],["63",9],["64",11],["96",7]],[[6,1]],[[[-1,11,6,0],[19,10,0,0],[30,20,0,0],[10,2,0,0],[21,12,0,0]],[[-1,11,6,0],[19,28,0,0],[11,27,0,1],[28,38,0,0],[45,47,0,0]]]],
["5手・応手 045",[["51",-8],["52",-4],["54",15],["44",15]],[[5,1]],[[[-1,14,5,0],[4,12,0,0],[31,13,0,0],[12,2,0,0],[-1,10,4,0]],[[-1,14,5,0],[4,12,0,0],[31,13,0,0],[12,20,0,0],[-1,28,4,0]],[[-1,14,5,0],[4,3,0,0],[31,13,0,0],[3,2,0,0],[-1,10,4,0]]]],
["5手・応手 046",[["61",-8],["62",-5],["84",14],["64",5],["85",3]],[[5,1]],[[[28,12,0,0],[3,12,0,0],[-1,21,5,0],[12,2,0,0],[-1,11,5,0]],[[28,12,0,0],[3,12,0,0],[-1,21,5,0],[12,3,0,0],[-1,12,5,0]],[[28,12,0,0],[3,12,0,0],[-1,21,5,0],[12,4,0,0],[-1,13,5,0]]]],
["5手・応手 047",[["91",-3],["81",-8],["63",5],["53",-4],["94",-3],["84",5],["55",-5]],[[2,1],[4,1]],[[[-1,11,4,0],[1,10,0,0],[21,20,0,0],[10,9,0,0],[-1,18,2,0]],[[-1,11,4,0],[1,9,0,0],[-1,18,2,0],[9,10,0,0],[21,20,0,0]]]],
["5手・応手 048",[["81",5],["62",-8],["52",-5],["53",-2],["64",5]],[[7,2]],[[[-1,3,7,0],[12,11,0,0],[-1,20,7,0],[11,3,0,0],[20,2,0,1]],[[-1,3,7,0],[12,3,0,0],[-1,2,7,0],[3,12,0,0],[30,20,0,0]]]],
["5手・応手 049",[["31",9],["52",6],["33",-8],["66",5],["27",-4]],[[5,1],[7,1]],[[[-1,33,5,0],[24,14,0,0],[13,23,0,1],[14,4,0,0],[-1,3,7,0]],[[-1,33,5,0],[24,14,0,0],[13,23,0,1],[14,6,0,0],[-1,7,7,0]],[[-1,33,5,0],[24,16,0,0],[-1,7,7,0],[16,17,0,0],[33,25,0,0]],[[-1,33,5,0],[24,16,0,0],[-1,7,7,0],[16,26,0,0],[7,25,0,1]]]],
["5手・応手 050",[["41",-8],["72",-3],["42",6],["22",6],["43",-4],["55",-2],["25",-3]],[[7,1]],[[[16,6,0,1],[5,13,0,0],[14,22,0,1],[13,3,0,0],[-1,2,7,0]],[[16,6,0,1],[5,13,0,0],[14,22,0,1],[13,4,0,0],[-1,5,7,0]]]],
["5手・応手 051",[["81",-3],["61",-4],["41",6],["62",-5],["73",-8],["84",-2],["95",-1],["65",15],["77",-2]],[[2,1],[4,1]],[[[39,29,0,0],[20,10,0,0],[-1,19,4,0],[10,0,0,0],[-1,9,2,0]],[[39,29,0,0],[20,10,0,0],[-1,19,4,0],[10,18,0,0],[-1,27,2,0]]]],
["5手・応手 052",[["31",-8],["11",6],["12",4],["54",-1],["24",14]],[[3,1]],[[[-1,23,3,0],[6,15,0,0],[8,24,0,1],[15,5,0,0],[24,14,0,0]],[[-1,23,3,0],[6,5,0,0],[34,4,0,0],[5,15,0,0],[8,24,0,1]]]],
["5手・応手 053",[["93",-2],["63",-3],["95",-8],["88",7],["99",5],["69",2]],[[7,1]],[[[-1,37,7,0],[36,27,0,0],[37,19,0,1],[27,36,0,0],[19,37,0,0]],[[-1,37,7,0],[36,45,0,0],[64,46,0,0],[45,54,0,0],[72,64,0,0]]]],
["5手・応手 054",[["91",-5],["92",-8],["72",-2],["73",15],["94",-3]],[[2,1]],[[[-1,18,2,0],[9,1,0,0],[18,0,0,1],[1,0,0,0],[-1,10,5,0]],[[-1,18,2,0],[9,1,0,0],[18,0,0,1],[1,2,0,0],[-1,12,5,0]]]],
["5手・応手 055",[["11",-8],["33",10]],[[6,2]],[[[-1,16,6,0],[8,17,0,0],[-1,25,6,0],[17,7,0,0],[24,15,0,0]],[[-1,16,6,0],[8,7,0,0],[-1,15,6,0],[7,17,0,0],[24,25,0,0]]]],
["5手・応手 056",[["72",11],["93",-8],["85",4],["77",-2]],[[3,1],[4,1]],[[[-1,10,4,0],[18,19,0,0],[11,20,0,0],[19,9,0,0],[-1,28,3,0]],[[-1,10,4,0],[18,9,0,0],[-1,28,3,0],[9,19,0,0],[11,20,0,0]]]],
["5手・応手 057",[["71",-8],["92",14],["72",6],["83",2]],[[7,1]],[[[9,1,0,0],[2,12,0,0],[11,21,0,1],[12,3,0,0],[-1,2,7,0]],[[9,1,0,0],[2,12,0,0],[11,21,0,1],[12,4,0,0],[-1,5,7,0]]]],
["5手・応手 058",[["34",-1],["25",11],["16",-8],["37",4]],[[2,1],[6,1]],[[[43,52,0,0],[53,62,0,0],[-1,80,2,0],[-1,71,1,0],[-1,70,6,0]],[[43,52,0,0],[53,62,0,0],[-1,80,2,0],[-1,71,2,0],[-1,70,6,0]],[[43,52,0,0],[53,62,0,0],[-1,80,2,0],[-1,71,4,0],[-1,70,6,0]],[[43,52,0,0],[53,62,0,0],[-1,80,2,0],[-1,71,5,0],[-1,70,6,0]],[[43,52,0,0],[53,62,0,0],[-1,80,2,0],[-1,71,6,0],[-1,70,6,0]],[[43,52,0,0],[53,62,0,0],[-1,80,2,0],[-1,71,7,0],[-1,70,6,0]]]],
["5手・応手 059",[["61",-8],["62",-5],["74",5],["64",2],["95",1],["75",4],["45",-1]],[[5,1]],[[[30,12,0,1],[3,12,0,0],[-1,21,5,0],[12,2,0,0],[-1,11,5,0]],[[30,12,0,1],[3,12,0,0],[-1,21,5,0],[12,3,0,0],[-1,12,5,0]],[[30,12,0,1],[3,12,0,0],[-1,21,5,0],[12,4,0,0],[-1,13,5,0]]]],
["5手・応手 060",[["41",14],["21",-5],["82",-4],["53",-8],["23",14],["66",9]],[[7,1]],[[[-1,21,7,0],[22,31,0,0],[48,39,0,0],[31,32,0,0],[21,24,0,1]],[[-1,21,7,0],[22,32,0,0],[21,24,0,1],[32,31,0,0],[5,21,0,0]]]],
["5手・応手 061",[["33",-8],["13",5],["65",6],["35",3],["46",1],["67",-4],["47",-3]],[[4,1],[5,1]],[[[39,23,0,1],[24,34,0,0],[-1,43,4,0],[34,26,0,0],[-1,25,5,0]],[[39,23,0,1],[24,34,0,0],[-1,43,4,0],[34,42,0,0],[-1,51,5,0]],[[39,23,0,1],[24,34,0,0],[-1,43,4,0],[34,44,0,0],[-1,53,5,0]]]],
["5手・応手 062",[["11",-5],["12",-8],["44",6],["14",10],["36",10],["26",-1]],[[3,1]],[[[-1,34,3,0],[17,7,0,0],[32,8,0,1],[7,6,0,0],[-1,15,5,0]],[[-1,34,3,0],[17,7,0,0],[32,8,0,1],[7,8,0,0],[-1,17,5,0]]]],
["5手・応手 063",[["25",4],["15",-8],["47",7],["27",4],["17",1]],[[6,1]],[[[61,53,0,0],[44,52,0,0],[-1,32,6,0],[-1,42,1,0],[59,61,0,0]],[[61,53,0,0],[44,52,0,0],[-1,32,6,0],[-1,42,2,0],[59,61,0,0]],[[61,53,0,0],[44,52,0,0],[-1,32,6,0],[-1,42,3,0],[59,61,0,0]],[[61,53,0,0],[44,52,0,0],[-1,32,6,0],[-1,42,4,0],[59,61,0,0]],[[61,53,0,0],[44,52,0,0],[-1,32,6,0],[-1,42,5,0],[59,61,0,0]],[[61,53,0,0],[44,52,0,0],[-1,32,6,0],[-1,42,6,0],[59,61,0,0]],[[61,53,0,0],[44,52,0,0],[-1,32,6,0],[-1,42,7,0],[59,61,0,0]]]],
["5手・応手 064",[["71",-5],["61",6],["62",-8],["54",7],["95",9],["56",-2]],[[5,1]],[[[31,13,0,1],[12,20,0,0],[3,19,0,1],[20,19,0,0],[-1,28,5,0]],[[31,13,0,1],[12,20,0,0],[3,19,0,1],[20,30,0,0],[-1,39,5,0]]]],
["5手・応手 065",[["71",-1],["41",-8],["42",-1],["43",6],["33",-2],["64",11],["14",-4],["45",11]],[[4,1],[6,1]],[[[-1,15,6,0],[5,4,0,0],[-1,13,4,0],[4,12,0,0],[30,21,0,0]],[[-1,15,6,0],[5,6,0,0],[15,7,0,1],[6,5,0,0],[-1,13,4,0]]]],
["5手・応手 066",[["71",-1],["42",1],["43",-8],["45",5],["56",2],["77",14]],[[7,1]],[[[-1,22,7,0],[23,14,0,0],[22,13,0,1],[14,6,0,0],[56,16,0,0]],[[-1,22,7,0],[23,15,0,0],[22,24,0,1],[15,7,0,0],[24,16,0,0]]]],
["5手・応手 067",[["51",14],["31",-8],["52",5],["25",-1]],[[5,1],[7,1]],[[[4,5,0,0],[6,16,0,0],[-1,25,7,0],[16,17,0,0],[-1,16,5,0]],[[4,5,0,0],[6,7,0,0],[-1,6,7,0],[7,16,0,0],[-1,25,5,0]],[[4,5,0,0],[6,16,0,0],[-1,25,7,0],[16,8,0,0],[-1,16,5,0]],[[4,5,0,0],[6,7,0,0],[-1,6,7,0],[7,17,0,0],[-1,25,5,0]]]],
["5手・応手 068",[["11",7],["22",-4],["23",-8],["25",1],["56",7],["36",12],["37",-1]],[[5,1]],[[[-1,34,5,0],[25,15,0,0],[49,13,0,1],[-1,14,1,0],[8,5,0,1]],[[-1,34,5,0],[25,15,0,0],[49,13,0,1],[-1,14,2,0],[8,5,0,1]],[[-1,34,5,0],[25,15,0,0],[49,13,0,1],[-1,14,3,0],[8,5,0,1]],[[-1,34,5,0],[25,15,0,0],[49,13,0,1],[-1,14,4,0],[8,5,0,1]],[[-1,34,5,0],[25,15,0,0],[49,13,0,1],[-1,14,5,0],[8,5,0,1]],[[-1,34,5,0],[25,15,0,0],[49,13,0,1],[-1,14,6,0],[8,5,0,1]]]],
["5手・応手 069",[["93",4],["75",-8],["55",12],["66",1],["77",12],["57",15]],[[7,1]],[[[40,39,0,0],[38,37,0,0],[-1,28,7,0],[37,36,0,0],[56,46,0,0]],[[40,39,0,0],[38,37,0,0],[-1,28,7,0],[37,45,0,0],[56,46,0,0]]]],
["5手・応手 070",[["21",4],["11",-8],["43",2],["44",10],["35",11]],[[4,1],[6,1]],[[[-1,17,4,0],[8,16,0,0],[-1,24,6,0],[16,26,0,0],[42,34,0,0]],[[-1,17,4,0],[8,16,0,0],[-1,24,6,0],[16,6,0,0],[23,14,0,1]]]],
["5手・応手 071",[["84",-1],["75",-2],["86",-8],["76",6],["57",15]],[[3,1]],[[[58,55,0,0],[46,36,0,0],[55,54,0,0],[-1,45,1,0],[-1,55,3,0]],[[58,55,0,0],[46,36,0,0],[55,54,0,0],[-1,45,2,0],[-1,55,3,0]],[[58,55,0,0],[46,36,0,0],[55,54,0,0],[-1,45,3,0],[-1,55,3,0]],[[58,55,0,0],[46,36,0,0],[55,54,0,0],[-1,45,4,0],[-1,55,3,0]],[[58,55,0,0],[46,36,0,0],[55,54,0,0],[-1,45,5,0],[-1,55,3,0]],[[58,55,0,0],[46,36,0,0],[55,54,0,0],[-1,45,6,0],[-1,55,3,0]],[[58,55,0,0],[46,36,0,0],[55,54,0,0],[-1,45,7,0],[-1,55,3,0]]]],
["5手・応手 072",[["61",-1],["92",-2],["93",-8],["95",5],["85",6]],[[5,2]],[[[36,27,0,0],[18,10,0,0],[-1,19,5,0],[10,0,0,0],[-1,10,5,0]],[[36,27,0,0],[18,10,0,0],[-1,19,5,0],[10,2,0,0],[-1,11,5,0]],[[36,27,0,0],[18,10,0,0],[-1,19,5,0],[10,1,0,0],[-1,10,5,0]]]],
["5手・応手 073",[["92",-8],["93",-4],["73",5],["85",-5]],[[2,1],[6,1]],[[[-1,19,6,0],[9,0,0,0],[-1,9,2,0],[0,1,0,0],[20,11,0,0]],[[-1,19,6,0],[9,1,0,0],[20,11,0,0],[1,0,0,0],[-1,9,2,0]]]],
["5手・応手 074",[["71",9],["82",7],["63",-8],["53",3],["84",-4],["44",4],["34",10],["87",-4]],[[4,1],[7,1]],[[[10,11,0,1],[21,30,0,0],[-1,40,4,0],[30,39,0,0],[-1,48,7,0]],[[10,11,0,1],[21,31,0,0],[-1,40,7,0],[31,30,0,0],[-1,39,4,0]]]],
["5手・応手 075",[["73",4],["63",-3],["84",9],["64",5],["95",-8],["76",6]],[[2,1],[3,1]],[[[28,37,0,0],[36,45,0,0],[-1,63,2,0],[-1,54,1,0],[-1,64,3,0]],[[28,37,0,0],[36,45,0,0],[-1,63,2,0],[-1,54,2,0],[-1,64,3,0]],[[28,37,0,0],[36,45,0,0],[-1,63,2,0],[-1,54,3,0],[-1,64,3,0]],[[28,37,0,0],[36,45,0,0],[-1,63,2,0],[-1,54,4,0],[-1,64,3,0]],[[28,37,0,0],[36,45,0,0],[-1,63,2,0],[-1,54,5,0],[-1,64,3,0]],[[28,37,0,0],[36,45,0,0],[-1,63,2,0],[-1,54,6,0],[-1,64,3,0]],[[28,37,0,0],[36,45,0,0],[-1,63,2,0],[-1,54,7,0],[-1,64,3,0]]]],
["5手・応手 076",[["72",-4],["42",-8],["32",4],["22",5],["13",15],["55",-4]],[[4,1]],[[[26,23,0,0],[14,4,0,0],[23,22,0,0],[-1,13,1,0],[-1,12,4,0]],[[26,23,0,0],[14,4,0,0],[23,22,0,0],[-1,13,2,0],[-1,12,4,0]],[[26,23,0,0],[14,4,0,0],[23,22,0,0],[-1,13,3,0],[-1,12,4,0]],[[26,23,0,0],[14,4,0,0],[23,22,0,0],[-1,13,5,0],[-1,12,4,0]],[[26,23,0,0],[14,4,0,0],[23,22,0,0],[-1,13,6,0],[-1,12,4,0]],[[26,23,0,0],[14,4,0,0],[23,22,0,0],[-1,13,7,0],[-1,12,4,0]],[[26,23,0,0],[14,4,0,0],[23,22,0,0],[4,3,0,0],[-1,12,4,0]]]],
["5手・応手 077",[["52",-8],["33",7],["84",11],["54",14],["44",4],["66",4],["46",-1],["36",4]],[[3,1]],[[[24,22,0,1],[13,3,0,0],[-1,20,3,0],[3,2,0,0],[31,1,0,0]],[[24,22,0,1],[13,5,0,0],[-1,24,3,0],[5,6,0,0],[31,7,0,0]]]],
["5手・応手 078",[["33",-3],["64",10],["54",-2],["24",15],["45",-8],["16",5],["38",7]],[[3,1]],[[[34,31,0,0],[41,50,0,0],[-1,68,2,0],[-1,59,1,0],[-1,67,3,0]],[[34,31,0,0],[41,50,0,0],[-1,68,2,0],[-1,59,2,0],[-1,67,3,0]],[[34,31,0,0],[41,50,0,0],[-1,68,2,0],[-1,59,3,0],[-1,67,3,0]],[[34,31,0,0],[41,50,0,0],[-1,68,2,0],[-1,59,4,0],[-1,67,3,0]],[[34,31,0,0],[41,50,0,0],[-1,68,2,0],[-1,59,5,0],[-1,67,3,0]],[[34,31,0,0],[41,50,0,0],[-1,68,2,0],[-1,59,6,0],[-1,67,3,0]]]],
["5手・応手 079",[["61",-8],["62",-5],["73",6],["33",15],["34",12],["45",7]],[[4,1]],[[[20,12,0,1],[3,12,0,0],[-1,20,4,0],[12,13,0,0],[-1,12,5,0]],[[20,12,0,1],[3,12,0,0],[-1,20,4,0],[12,2,0,0],[-1,11,5,0]],[[20,12,0,1],[3,12,0,0],[-1,20,4,0],[12,3,0,0],[-1,12,5,0]],[[20,12,0,1],[3,12,0,0],[-1,20,4,0],[12,4,0,0],[-1,12,5,0]]]],
["5手・応手 080",[["31",-8],["53",4],["24",2],["14",10],["35",11]],[[4,1]],[[[-1,14,4,0],[6,15,0,0],[35,25,0,0],[15,23,0,0],[42,32,0,0]],[[-1,14,4,0],[6,15,0,0],[35,25,0,0],[15,7,0,0],[25,16,0,0]]]],
["5手・応手 081",[["71",-8],["72",-5],["53",-3],["94",1],["64",10],["44",10],["45",6]],[[4,1]],[[[41,11,0,1],[2,11,0,0],[-1,20,4,0],[11,1,0,0],[-1,10,5,0]],[[41,11,0,1],[2,11,0,0],[-1,20,4,0],[11,19,0,0],[-1,18,5,0]],[[41,11,0,1],[2,11,0,0],[-1,20,4,0],[11,2,0,0],[-1,11,5,0]],[[41,11,0,1],[2,11,0,0],[-1,20,4,0],[11,3,0,0],[-1,12,5,0]]]],
["5手・応手 082",[["52",-4],["42",14],["12",-5],["53",-1],["23",-8],["25",9],["37",-1]],[[4,1]],[[[43,34,0,0],[25,16,0,0],[14,24,0,0],[16,6,0,0],[-1,15,4,0]],[[43,34,0,0],[25,16,0,0],[14,24,0,0],[16,7,0,0],[-1,15,4,0]]]],
["5手・応手 083",[["92",-8],["73",-5],["84",5],["64",12],["96",-3],["66",-4]],[[5,1]],[[[-1,10,5,0],[9,10,0,0],[30,20,0,0],[10,0,0,0],[-1,10,5,0]],[[-1,10,5,0],[9,10,0,0],[30,20,0,0],[10,2,0,0],[-1,11,5,0]],[[-1,10,5,0],[9,10,0,0],[30,20,0,0],[10,1,0,0],[-1,10,5,0]],[[-1,10,5,0],[9,10,0,0],[30,20,0,0],[10,9,0,0],[-1,10,5,0]]]],
["5手・応手 084",[["21",-8],["13",6],["34",6],["45",-3]],[[3,1],[4,1]],[[[-1,16,4,0],[7,15,0,0],[-1,32,3,0],[15,14,0,0],[33,13,0,1]],[[-1,16,4,0],[7,15,0,0],[-1,32,3,0],[15,5,0,0],[33,13,0,1]]]],
["5手・応手 085",[["31",-4],["52",6],["42",-1],["33",-8],["65",12],["55",5],["45",9],["26",-5],["47",2]],[[5,1],[7,1]],[[[13,33,0,1],[24,15,0,0],[-1,24,7,0],[15,16,0,0],[-1,17,5,0]],[[13,33,0,1],[24,15,0,0],[-1,24,7,0],[15,5,0,0],[-1,13,5,0]],[[13,33,0,1],[24,15,0,0],[-1,24,7,0],[15,7,0,0],[-1,17,5,0]],[[13,33,0,1],[24,16,0,0],[-1,17,7,0],[16,7,0,0],[-1,8,5,0]]]],
["5手・応手 086",[["11",7],["42",-8],["32",-3],["54",15]],[[4,1]],[[[-1,23,4,0],[14,24,0,0],[8,26,0,1],[-1,25,1,0],[31,33,0,0]],[[-1,23,4,0],[14,24,0,0],[8,26,0,1],[-1,25,2,0],[31,33,0,0]],[[-1,23,4,0],[14,24,0,0],[8,26,0,1],[-1,25,3,0],[31,33,0,0]],[[-1,23,4,0],[14,24,0,0],[8,26,0,1],[-1,25,4,0],[31,33,0,0]],[[-1,23,4,0],[14,24,0,0],[8,26,0,1],[-1,25,5,0],[31,33,0,0]],[[-1,23,4,0],[14,24,0,0],[8,26,0,1],[-1,25,6,0],[31,33,0,0]]]],
["5手・応手 087",[["51",14],["31",-8],["12",-4],["43",2],["64",-2],["45",-3]],[[5,2]],[[[4,14,0,0],[6,16,0,0],[-1,15,5,0],[16,25,0,0],[-1,34,5,0]],[[4,14,0,0],[6,16,0,0],[-1,15,5,0],[16,8,0,0],[-1,16,5,0]],[[4,14,0,0],[6,16,0,0],[-1,15,5,0],[16,26,0,0],[-1,34,5,0]],[[4,14,0,0],[6,7,0,0],[-1,15,5,0],[7,8,0,0],[-1,16,5,0]]]],
["5手・応手 088",[["53",7],["33",6],["55",-5],["25",-8],["15",4],["56",-5],["29",-5]],[[5,1]],[[[-1,52,5,0],[43,33,0,0],[24,34,0,1],[33,32,0,0],[34,42,0,0]],[[-1,52,5,0],[43,33,0,0],[24,34,0,1],[33,41,0,0],[34,42,0,0]]]],
["5手・応手 089",[["44",15],["24",-3],["56",-8],["78",2],["68",5],["38",-2]],[[4,1]],[[[-1,57,4,0],[49,39,0,0],[57,47,0,0],[39,48,0,0],[66,57,0,0]],[[-1,57,4,0],[49,39,0,0],[57,47,0,0],[39,49,0,0],[66,57,0,0]]]],
["5手・応手 090",[["41",-8],["11",5],["62",5],["23",-1],["34",-5],["24",10],["55",-3]],[[6,1],[7,1]],[[[-1,4,7,0],[5,14,0,0],[4,13,0,1],[14,6,0,0],[-1,16,6,0]],[[-1,4,7,0],[5,15,0,0],[-1,7,6,0],[15,14,0,0],[12,13,0,0]],[[-1,4,7,0],[5,15,0,0],[-1,7,6,0],[15,16,0,0],[8,17,0,0]]]],
["5手・応手 091",[["42",15],["73",-8],["74",3],["96",3],["56",-4],["87",7]],[[2,1]],[[[14,12,0,0],[20,29,0,0],[-1,47,2,0],[-1,38,1,0],[55,28,0,0]],[[14,12,0,0],[20,29,0,0],[-1,47,2,0],[-1,38,2,0],[55,28,0,0]],[[14,12,0,0],[20,29,0,0],[-1,47,2,0],[-1,38,3,0],[55,28,0,0]],[[14,12,0,0],[20,29,0,0],[-1,47,2,0],[-1,38,4,0],[55,28,0,0]],[[14,12,0,0],[20,29,0,0],[-1,47,2,0],[-1,38,5,0],[55,28,0,0]],[[14,12,0,0],[20,29,0,0],[-1,47,2,0],[-1,38,6,0],[55,28,0,0]]]],
["5手・応手 092",[["13",-8],["34",5],["45",-1],["35",2],["25",5]],[[2,1]],[[[-1,35,2,0],[26,16,0,0],[33,24,0,0],[16,6,0,0],[24,15,0,0]],[[-1,35,2,0],[26,16,0,0],[33,24,0,0],[16,7,0,0],[24,15,0,0]]]],
["5手・応手 093",[["61",7],["11",-5],["32",-8],["63",-2],["24",10],["35",-5],["15",10]],[[4,1]],[[[-1,24,4,0],[15,23,0,0],[3,21,0,1],[-1,22,1,0],[-1,32,2,0]],[[-1,24,4,0],[15,23,0,0],[3,21,0,1],[-1,22,2,0],[-1,32,2,0]],[[-1,24,4,0],[15,23,0,0],[3,21,0,1],[-1,22,3,0],[-1,32,2,0]],[[-1,24,4,0],[15,23,0,0],[3,21,0,1],[-1,22,4,0],[-1,32,2,0]],[[-1,24,4,0],[15,23,0,0],[3,21,0,1],[-1,22,5,0],[-1,32,2,0]],[[-1,24,4,0],[15,23,0,0],[3,21,0,1],[-1,22,6,0],[-1,32,2,0]],[[-1,24,4,0],[15,23,0,0],[3,21,0,1],[-1,22,7,0],[-1,32,2,0]]]],
["5手・応手 094",[["31",-2],["21",-2],["62",4],["52",-8],["33",15],["24",-1]],[[3,1]],[[[24,22,0,0],[13,5,0,0],[22,23,0,0],[-1,14,1,0],[-1,22,3,0]],[[24,22,0,0],[13,5,0,0],[22,23,0,0],[-1,14,2,0],[-1,22,3,0]],[[24,22,0,0],[13,5,0,0],[22,23,0,0],[-1,14,3,0],[-1,22,3,0]],[[24,22,0,0],[13,5,0,0],[22,23,0,0],[-1,14,4,0],[-1,22,3,0]],[[24,22,0,0],[13,5,0,0],[22,23,0,0],[-1,14,5,0],[-1,22,3,0]],[[24,22,0,0],[13,5,0,0],[22,23,0,0],[-1,14,6,0],[-1,22,3,0]],[[24,22,0,0],[13,5,0,0],[22,23,0,0],[-1,14,7,0],[-1,22,3,0]]]],
["5手・応手 095",[["21",4],["42",12],["22",-8],["23",6],["55",5],["36",5]],[[6,1]],[[[25,17,0,1],[16,24,0,0],[-1,44,6,0],[-1,34,1,0],[7,15,0,1]],[[25,17,0,1],[16,24,0,0],[-1,44,6,0],[-1,34,2,0],[7,15,0,1]],[[25,17,0,1],[16,24,0,0],[-1,44,6,0],[-1,34,3,0],[7,15,0,1]],[[25,17,0,1],[16,24,0,0],[-1,44,6,0],[-1,34,4,0],[7,15,0,1]],[[25,17,0,1],[16,24,0,0],[-1,44,6,0],[-1,34,5,0],[7,15,0,1]],[[25,17,0,1],[16,24,0,0],[-1,44,6,0],[-1,34,7,0],[7,15,0,1]]]],
["5手・応手 096",[["71",-3],["61",6],["62",-8],["93",5],["33",7],["95",5],["36",14]],[[3,1]],[[[51,11,0,0],[12,4,0,0],[24,6,0,1],[-1,5,1,0],[-1,23,3,0]],[[51,11,0,0],[12,4,0,0],[24,6,0,1],[-1,5,2,0],[-1,23,3,0]],[[51,11,0,0],[12,4,0,0],[24,6,0,1],[-1,5,3,0],[-1,23,3,0]],[[51,11,0,0],[12,4,0,0],[24,6,0,1],[-1,5,4,0],[-1,23,3,0]],[[51,11,0,0],[12,4,0,0],[24,6,0,1],[-1,5,5,0],[-1,23,3,0]],[[51,11,0,0],[12,4,0,0],[24,6,0,1],[-1,5,7,0],[-1,23,3,0]]]],
["5手・応手 097",[["71",-4],["72",-2],["93",-8],["73",12],["63",-2],["74",4],["97",-2]],[[2,1],[4,1]],[[[20,19,0,0],[18,27,0,0],[-1,45,2,0],[-1,36,1,0],[-1,37,4,0]],[[20,19,0,0],[18,27,0,0],[-1,45,2,0],[-1,36,3,0],[-1,37,4,0]],[[20,19,0,0],[18,27,0,0],[-1,45,2,0],[-1,36,5,0],[-1,37,4,0]],[[20,19,0,0],[18,27,0,0],[-1,45,2,0],[-1,36,6,0],[-1,37,4,0]],[[20,19,0,0],[18,27,0,0],[-1,45,2,0],[-1,36,7,0],[-1,37,4,0]]]],
["5手・応手 098",[["33",-8],["24",7],["65",6],["45",-2],["36",-2]],[[4,1],[7,1]],[[[-1,33,7,0],[24,14,0,0],[33,15,0,1],[14,22,0,0],[-1,30,4,0]],[[-1,33,7,0],[24,14,0,0],[33,15,0,1],[14,4,0,0],[-1,12,4,0]]]],
["5手・応手 099",[["42",10],["53",-8],["23",1],["55",5],["87",15]],[[3,1],[5,1]],[[[-1,13,5,0],[22,21,0,0],[55,19,0,0],[-1,20,1,0],[-1,38,3,0]],[[-1,13,5,0],[22,21,0,0],[55,19,0,0],[-1,20,2,0],[-1,38,3,0]],[[-1,13,5,0],[22,21,0,0],[55,19,0,0],[-1,20,3,0],[-1,38,3,0]],[[-1,13,5,0],[22,21,0,0],[55,19,0,0],[-1,20,4,0],[-1,38,3,0]],[[-1,13,5,0],[22,21,0,0],[55,19,0,0],[-1,20,5,0],[-1,38,3,0]],[[-1,13,5,0],[22,21,0,0],[55,19,0,0],[-1,20,6,0],[-1,38,3,0]],[[-1,13,5,0],[22,21,0,0],[55,19,0,0],[-1,20,7,0],[-1,38,3,0]]]],
["5手・応手 100",[["72",4],["93",-3],["73",-8],["53",10],["44",9],["75",5],["97",5]],[[7,1]],[[[22,21,0,0],[20,10,0,0],[-1,19,7,0],[10,0,0,0],[19,1,0,1]],[[22,21,0,0],[20,10,0,0],[-1,19,7,0],[10,9,0,0],[19,1,0,1]]]]
];
for(const [title,pieces,hand,lines] of variationBank){
 const variations=lines.map(line=>line.map(([from,to,drop,promote])=>({from,to,...(drop?{drop}:{}),promote:!!promote})));
 const item=[title,pieces,hand,'玉方の応手によって次の王手を考えます。',variations[0]];
 item.variations=variations;
 puzzleDefs.push(item);
}
const practiceIds={"1":[0,390,479,400,576,111,325,414,584,373,540,352,507,349,491,403,519,76,475,138,374,565,362,593,395,164,340,537,142,488,613,409,492,512,351,563,477,415,582,329,542,551,602,174,556,1,499,589,588,361,508,345,398,391,604,147,553,601,360,501,579,335,333,169,130,545,476,554,367,600,378,609,586,386,385,603,332,515,350,567,605,376,599,621,176,591,516,578,137,622,158,535,365,550,561,127,528,125,529,191,497,343,504,354,505,366,496,417,569,502,364,503,618,171,357,548,590,595,347,612,321,511,334,490,570,87,326,531,407,575,323,527,473,83,546,389,541,506,358,103,4,198,114,543,320,495,341,369,521,514,359,402,555,377,109,523,387,536,328,168,483,574,79,388,532,363,547,382,524,371,185,494,470,344,331,520,393,577,404,339,594,399,190,481,2,324,616,379,592,322,509,611,148,573,167,336,522,411,564,330,525,384,493,544,617,559,413,571,108,614,418,161,572,597,487,368,566,471,408,381,419,562,557,355,598,568,549,397,482,518,530,86,513,580,353,141,480,348,533,585,160,401,484,380,486,560,539,82,534,163,372,75,186,517,596,123,327,606,405,392,474,615,133,587,91,346,620,416,151,412,610,338,583,394,472,608,538,342,552,375,607,498,11,410,500,396,489,485,370,337,78,406,526,558,619,478,581,356,510,383],"3":[716,200,708,656,757,636,756,257,711,680,753,259,784,669,718,302,742,628,782,652,701,678,780,277,774,633,728,201,705,626,764,677,722,215,781,631,760,250,699,675,750,260,731,658,710,637,773,262,766,659,695,629,761,668,738,270,715,632,732,204,737,642,689,661,748,225,772,679,726,288,698,644,786,647,747,247,713,624,724,280,745,645,741,261,688,226,777,666,770,653,697,214,725,643,752,227,759,256,709,638,762,664,740,671,700,655,244,736,648,703,298,754,650,235,727,625,693,273,771,681,734,295,712,660,778,210,746,674,696,676,222,783,649,707,640,765,208,768,684,692,665,749,237,744,634,704,657,776,683,733,623,691,207,751,635,729,278,758,627,755,290,702,662,723,243,787,630,743,641,714,251,775,672,236,717,667,767,663,735,651,694,269,720,646,785,654,730,673,706,682,739,264,779,292,721,639,769,205,690,221,763,670,719],"5":[861,859,856,798,303,846,430,839,450,871,799,870,465,844,442,866,854,447,808,305,876,801,455,810,451,849,429,829,882,885,464,804,317,852,466,855,304,791,686,823,448,834,426,790,877,685,843,458,875,831,454,789,421,860,847,462,836,863,443,796,420,832,308,887,840,441,874,815,467,806,436,820,440,867,825,431,807,449,853,425,835,432,795,868,457,845,881,313,816,883,428,802,445,811,469,822,434,833,307,818,869,452,792,459,819,461,830,311,805,878,886,319,814,468,873,842,456,821,433,793,872,444,827,318,865,809,427,841,424,837,884,314,803,446,826,438,848,687,800,310,817,463,850,864,437,794,422,812,309,813,879,439,828,460,851,862,880,315,797,435,824,423,838,453,857,788,858]};
// Computed by replaying the audited solution. Captures add to hand, drops spend one.
const spareIds=new Set(Object.values(practiceIds).flat().filter(i=>{
 const def=puzzleDefs[i],s=puzzle(...def).states[0];
 return def[4].reduce((pos,m)=>E.apply(pos,m),s).h[1].some(Boolean)
}));
const catalogIds=new Set(Object.values(practiceIds).flat());
const fiveCourse=practiceIds[5].filter(i=>i>=420&&i<470);
function todaySet(){
 const today=day();
 if(data.practiceDay!==today||!Array.isArray(data.todayWins)){
  data.practiceDay=today;data.todayWins=[];data.mixedDaily=true;data.dailyVersion=2219;
 }
 const list=[1,3,5].map((depth,j)=>{
  // Keep today's selection on an upgrade, then use the spaced order.
  const pool=(data.dailyVersion===2219?practiceIds:data.mixedDaily?previousIds:dailyIds)[depth];
  return pool[today%pool.length];
 });
 const left=list.filter(i=>!data.todayWins.includes(i));
 const streak=[today,today-1].includes(data.lastStudy)?Number(data.studyDays)||0:0;
 return {list,left,streak};
}
const uniqueIds=items=>Array.isArray(items)?[...new Set(items.filter(i=>Number.isSafeInteger(i)&&i>=0))]:[];
const mistakes=()=>uniqueIds(data.retry).filter(i=>catalogIds.has(i));
// Before 2.21.2 retry mixed intentional bookmarks with automatic misses.
if(!Array.isArray(data.weakPins))data.weakPins=[...new Set(Array.isArray(data.retry)?data.retry:[])];
const pinned=()=>uniqueIds(data.weakPins).filter(i=>catalogIds.has(i));
function toggleWeak(i){
 if(!catalogIds.has(i))return false;
 try{syncPins()}catch{return false}
 const before=data.weakPins;
 data.weakPins=before.includes(i)?before.filter(x=>x!==i):[i,...before];
 if(!store(true)){data.weakPins=before;return false}
 document.dispatchEvent(new Event('shogi-pins-changed'));
 return true
}
window.addEventListener('storage',e=>{
 if(e.key!==key)return;
 try{syncPins()}catch{return}
 document.dispatchEvent(new Event('shogi-pins-changed'));
 if($('modal').open){
  if($('weakBack'))weakList();
  else if($('weakStudy'))$('weakStudy').querySelector('b').textContent=pinned().length+'問 ›';
 }
});
function weakList(){
 const ids=pinned();
 modal('苦手に保存した問題','<p>'+(ids.length?'正解しても残ります。解除後も未正解なら自動復習から解き直せます。':'まだ保存した問題はありません。盤の下の「苦手に保存」を押すと、正解した後もここから解き直せます。')+'</p>'+
 ids.map(i=>'<div class="weakRow"><button data-open-weak="'+i+'"></button><button data-remove-weak="'+i+'">解除</button></div>').join('')+
 '<button class="full" id="weakBack">稽古に戻る</button>');
 for(const b of document.querySelectorAll('[data-open-weak]')){
  const i=Number(b.dataset.openWeak);
  const item=puzzleDefs[i],d=item[4].length;
  b.textContent=(solvedProblems[item[0]]?'✓ ':'')+d+'手詰め 第'+(practiceIds[d].indexOf(i)+1)+'問';
  const label=document.createElement('small');label.textContent=item[0];b.append(label);
  b.onclick=()=>{if(home())document.dispatchEvent(new Event('shogi-record-opened'));openPuzzle(i)}
  const remove=b.nextElementSibling;
  remove.setAttribute('aria-label',puzzleDefs[i][0]+'の保存を解除');
  remove.onclick=()=>{
   const scroller=$('modalBody'),oldTop=scroller.scrollTop;
   if(!toggleWeak(i)){remove.textContent='再試行';return}
   if(!pinned().length)return studyHub();
   weakList();scroller.scrollTop=oldTop
  }
 }
 bind('weakBack',studyHub);
}
function attempt(ok){
 const i=lesson?.problemIndex;
 if(!Number.isInteger(i)||!puzzleDefs[i])return;
 const today=day(),session=todaySet();
 // Leave legacy entries outside the active catalog intact.
 data.retry=uniqueIds(data.retry).filter(x=>x!==i);
 if(!ok)data.retry.unshift(i);
 else{
  if(session.left.includes(i))data.todayWins.push(i);
  if(data.lastStudy!==today){data.studyDays=session.streak+1;data.lastStudy=today}
 }
 store();
}
function drill(mode='today',skip=-1){
 const t=todaySet(),pool=mode==='repeat'?t.list:mode==='retry'?mistakes():t.left;
 const idx=pool.find(i=>i!==skip)??pool[0]??t.list[0];
 if(home())document.dispatchEvent(new Event('shogi-record-opened'));
 openPuzzle(idx,{drill:mode});
}
// Former scenery selections, including the old 清流 index.
if(Number.isInteger(data.homeArt)&&data.homeArt>=188&&data.homeArt<288)data.homeArt=188;
function training(){
 const t=todaySet(),done=3-t.left.length;
 return {done,depth:t.left.length?puzzleDefs[t.left[0]][4]?.length||1:0,streak:t.streak,
 retry:mistakes().length,due:due().length,books:countBook(),theme:(Number.isInteger(data.homeArt)&&data.homeArt>=0&&data.homeArt<33+Scroll.rows.length+Salon.scenes.length)?data.homeArt:2};
}
function setArt(n){if((Number.isInteger(n)&&n>=0&&n<33+Scroll.rows.length+Salon.scenes.length)){data.homeArt=n;store()}}

function nextPuzzle(same=false){
 if(same)delete lesson.drill;
 if(lesson.drill==='repeat'){
  const list=todaySet().list,idx=list.indexOf(lesson.problemIndex);
  if(idx<0||idx===list.length-1)return document.querySelector('.brand').click();
  openPuzzle(list[idx+1],{drill:'repeat'});return
 }
 if(lesson.drill){
  const pending=lesson.drill==='retry'?mistakes():todaySet().left;
  if(!pending.length)return document.querySelector('.brand').click();
  return drill(lesson.drill,lesson.problemIndex)
 }
 const course=lesson.course,ids=course?fiveCourse:practiceIds[lesson.depth],start=ids.indexOf(lesson.problemIndex);
 const next=ids[(start+1)%ids.length];
 for(let step=1;step<ids.length;step++){
  const id=ids[(start+step)%ids.length];
  if(!solvedProblems[puzzleDefs[id][0]])return openPuzzle(id,{course})
 }
 openPuzzle(next,{course})
}
const volumes=['最初の六歩','飛車と銀の戦い','囲いの選び方','手筋と受け','終盤を読み切る','将棋の歴史'];
const pages=[["一手の前に", "相手の駒が動いたら、出発点と到着点を見る。動いた駒が狙う先だけでなく、空いたマスを通る飛車・角・香の線も変わる。", "相手が角の前の歩を突いた。歩に当たりがなくても、角の斜め先に自分の銀がいないか追おう。", "動いた駒の出発点も見る理由は？", "長い利きが通るから", "必ず歩が取れるから"], ["利きの足し算", "一つの地点へ何枚の駒が動けるかを数える。攻め二枚、守り一枚なら突破を考える。ただし最初に高い駒を失う交換には注意。", "歩と飛車で攻めるなら歩から。飛車から入ると歩一枚のために飛車を失うことがある。", "数が同じでも比べるものは？", "交換する駒の価値と順番", "盤の色"], ["ひもを付ける", "敵に狙われた銀を逃げるだけが受けではない。金の利きに入れ、取られたら取り返せるようにする。", "銀を支える金を動かすと、銀が浮く。動かす前に「この駒は何を守っていたか」と問う。", "守り駒を動かす前に見るのは？", "元の利き", "相手の名前"], ["駒の交換を読む", "自分が取る、相手が取り返す、次に自分が何を打つか。駒が持ち駒になる将棋では交換後の使い道までが一組。", "角交換前に自陣の空きマスを確認。飛車と金の両方を斜めに狙える角打ちがないか見る。", "角交換の前に警戒するのは？", "相手の角の打ち込み", "角が歩に変わること"], ["成るか、残すか", "銀が成ると横へ動けるが、斜め後ろには下がれなくなる。成った直後の一手だけでなく、守りたい地点を見よう。", "銀で敵陣の駒を取るとき、斜め後ろに自分の飛車があるなら、成らずに支える手も読む。", "斜め後ろを守れるのは？", "銀", "成銀"], ["三手で考える", "候補を二つ作り、それぞれに相手のいちばん厳しい返しを一つ探す。さらに自分の応手を一つ用意して比べる。", "攻めたい手に王手飛車があるなら、飛車の位置をずらしてから仕掛ける。", "読みの二手目に置くのは？", "相手の厳しい返し", "自分の次の希望手"], ["居飛車と振り飛車", "先手の飛車は２八から出発。２筋で攻めるのが居飛車の基本で、中央や左へ移して戦うのが振り飛車。", "相手の飛車が移ったら、その筋にある自分の歩の守りを数え直す。", "先手が飛車を６八へ振ると？", "四間飛車", "中飛車", "四間飛車"], ["棒銀", "飛車の前へ銀を送り、歩・銀・飛車の三枚で２筋を狙う。銀を進めるほど自陣の守りが減るため速度が大切。", "銀が２六に来たら２四の攻防を数える。受ける側は角や銀で補強し、端への転換も見る。", "棒銀の前線に出る駒は？", "銀", "玉", "棒銀"], ["早繰り銀", "代表例では先手が３七から４六に銀を出して３五を狙う。歩交換で銀を前へ運び、飛車先を突破する応援にする。", "受ける側は銀が出たあとの後方を狙う。銀が３五へ出ると４六を守る駒が減る。", "４六の銀が支える攻めは？", "３五への歩突き", "９筋の香交換", "早繰り銀"], ["腰掛け銀", "自分の歩を椅子に見立て、その上に銀を置く。先手５六の銀は４五と６五の両方を支える。", "４筋に相手の守りが集中したら６筋にも注目。相手は銀が離れた筋から反撃を考える。", "５六の銀が前方に利くのは？", "４五と６五", "４六と６六", "腰掛け銀"], ["石田流", "７筋の歩を伸ばして飛車を７六に浮く形。横利きで角の頭を守り、桂を使う空間も作る。", "相手は浮いた飛車を狙う角打ちを探す。自分の駒で飛車の横利きを遮らないようにしよう。", "浮き飛車の長所は？", "横から味方を支える", "桂と同じ跳び方", "石田流"], ["右四間飛車", "先手の４八飛と５六銀を４筋に集中させる。相手の歩が４四にあると４五歩から争点を作りやすい。", "受ける側は歩を取られたあとの銀の進出まで読む。４筋を支える角の斜線も確認。", "最初に数える地点は？", "４五付近", "９九だけ", "右四間飛車"], ["美濃囲い", "銀を玉の横、金を少し離して置く。横から飛車で迫られても金銀が順に壁になる。", "端や玉頭は横ほど厚くない。１筋を攻められたら香を取った後の桂打ちを調べる。", "横に強い美濃で注意するのは？", "端と玉頭", "対局開始時の手番", "美濃囲い"], ["高美濃囲い", "美濃から４筋の歩を伸ばして左金を４七へ。上からの攻撃に備えつつ桂の活用も見込む。", "金が上がると下段の守りは薄くなる。横から飛車を打たれそうなら組み替えを急がない。", "金を上げる前に確認するのは？", "下段への侵入", "相手の歩の枚数だけ", "高美濃囲い"], ["銀冠", "２七の銀が冠のように玉の頭を支え、３八の金が銀の背を守る。上からの攻めに対応しやすい。", "３八の銀を２七へ上げた瞬間は金が追いついていない。相手はこの一手の隙を狙う。", "組み替え中の危険は？", "金銀が一時的に離れる", "銀が持ち駒になる", "銀冠"], ["金矢倉", "７七銀を７八金と６七金で支える。正面からの圧力に厚く、銀が動いても金が支えやすい。", "相手の角が７七をにらむとき、銀交換後に角が玉まで通るかを読む。", "先手の矢倉の正面を守る銀は？", "７七銀", "１九銀", "金矢倉"], ["穴熊", "隅に玉を入れ、銀で入口を閉じる。戦場から遠く王手がかかりにくいため、攻め合いに力を発揮する。", "囲う手数が長い。相手がすでに攻撃の準備を終えていたら、入城を保留して受けよう。", "穴熊の建設中に狙われるのは？", "入口が閉じる前の隙", "盤外の駒", "穴熊"], ["船囲い", "玉を左に寄せ、金を５八へ上げる。短い手順で守りの形ができ、攻めの銀を早く使える。", "相手が長い囲いを作っている間に動く。戦いが長引けば玉を深く移す選択もある。", "急戦と相性がよい理由は？", "囲いに必要な手が少ない", "玉が動けない", "船囲い"], ["両取り", "一手で二つの標的を狙う。角の斜線が交わる地点、桂が二枚を狙える地点を逆算する。", "受ける側は一方を逃げながらもう一方を守る手や、王手で先に攻める手を探そう。", "両取りの前に確認するのは？", "打った駒がすぐ取られないか", "必ず飛車が必要か", "両取り"], ["叩きの歩", "相手の金のすぐ前に歩を打つ。取らせて金を動かし、元の場所の守りを外すのが目的。", "歩を取ると後ろの銀が浮くなら、金を引いて応じる案も比較する。", "狙いは？", "守備駒の位置をずらす", "歩を温存する", "叩きの歩"], ["垂れ歩", "次に成れる場所へ歩を打ち、と金を作る。すぐに駒を取らない一手が大きな脅威になる。", "敵陣の入口で、成った後のと金が金銀を狙える筋を選ぶ。受ける側は成る前に払えるか調べる。", "歩を打つ前の確認は？", "二歩と成った後の利き", "持ち時間だけ", "垂れ歩"], ["田楽刺し", "香で同じ筋の二枚を串刺しにする。手前の駒が逃げると後ろの駒に香の利きが届く。", "手前が安い駒なら、逃げずに捨てて香を取り返す受けがないか読む。", "二枚の位置関係は？", "同じ筋", "同じ段だけ", "田楽刺し"], ["合駒を選ぶ", "離れた飛車・角・香の王手は、間に駒を置いて止められる。打つ駒の安さと次の働きの両方を見る。", "合駒を取られた後、相手がその駒を持つ。桂を渡して次の桂打ちで詰まないか計算しよう。", "合駒を選ぶときに読むのは？", "取られた駒の使われ方", "駒の色", "合駒"], ["早逃げ", "王手の前に危険地帯を離れる。追われて逃げるより、相手の次の狙いを消しながら動ける。", "相手の持ち駒が桂なら、今の玉と逃げた先の両方について、桂を打てるマスを確認する。", "逃げる先の安全は何で決まる？", "敵の利きと持ち駒", "端に近いかだけ", "早逃げ"], ["詰めろ", "今は王手でなくても、放っておくと相手の次の手番から詰まされる状態。次の一手で詰む場合も、連続王手で詰む場合もある。", "下の図は後手番。先手は金を一枚持つ。５三金が５二を支えている。５二金打を許さない手を選ぼう。", "詰めろを受ける目的は？", "相手の詰み筋を消す", "必ず王手を返す", "詰めろ"], ["頭金", "玉の真正面に金を置く。金が玉の左右と斜めの逃げ道をふさぐ。打った金を玉で取れないよう支えが要る。", "後手玉が５一、先手金が５三なら５二金打を読む。他の駒で金を取れる場合には詰みにならない。", "頭金に欠かせない確認は？", "金を取られないか", "金の裏面の文字", "頭金"], ["一手すきと必至", "詰めろに対し、どんな受けでも詰みを避けられない状態を必至という。受けが難しいだけで必至とは限らない。", "相手玉の早逃げ、守り駒の追加、攻め駒の除去を順に調べる。自玉が先に詰まないかも忘れずに。", "すべての詰めろが必至？", "受けがあれば違う", "いつも必至", "必至"], ["詰めろ逃れの詰めろ", "自玉の詰み筋を消しながら、相手玉に詰めろをかける一手。離れた攻防に同時に利く角が活躍する。", "自陣に角を打つ候補を探そう。守りたい地点と相手玉の近くを通る二本の斜線の交点が手がかり。", "一手で果たす役割は？", "攻めと受け", "駒交換だけ", "必至"], ["両王手", "二枚から同時に王手がかかる。片方の利きを止めても、もう一方の王手が残る。", "玉が隣の攻め駒を取る手も、玉を動かす応手の一つ。移動先がもう一枚の利きに入らないか見る。", "合駒だけで防げる？", "防げない", "必ず防げる", "両王手"], ["負けた一局の読み方", "最後の詰みから三手ずつ戻る。受けが残っていた最後の場面を探し、その時点で何が見えていなかったか一行書こう。", "「銀を取られた」より「金を動かして銀のひもが外れた」と書くと次の対局に生かせる。", "次局で使いやすいメモは？", "原因と次の確認事項", "勝敗だけ", "棋譜と解析"], ["平安の駒をたどる", "奈良の興福寺旧境内では将棋駒とともに、天喜六年（1058年）と書かれた巻物の軸が発見された。", "年が書かれていたのは軸。駒そのものの製作年と断定はできない。現代にもある駒名を探してみよう。", "年代の手がかりになったのは？", "一緒に出土した軸", "現代の棋譜", "戦術図鑑"], ["江戸の石田流", "石田流の名は江戸時代の棋士・石田検校に由来すると伝わる。古くからの形が現代にも残る一例だ。", "お手本で飛車が７六へ浮く瞬間を止めよう。飛車の横利きと桂の進路を一緒に見ると形の意味が分かる。", "石田流が属するのは？", "三間飛車", "棒銀", "石田流"], ["名人を実力で争う", "1935年、八段の棋士が名人の座を争う対局が始まった。それまでは名人の称号を受け継ぐ制度だった。", "ここでの八段は棋士の段位。アプリ内の段級位とは別の制度。実力制初代名人になったのは木村義雄。", "実力制の初代名人は？", "木村義雄", "石田検校", "AI対局"], ["南禅寺の長い一局", "1937年、京都の南禅寺で阪田三吉と木村義雄が対局。持ち時間はそれぞれ30時間だった。", "同じ局面でも時間で候補の比べ方は変わる。アプリでは１手30秒と無制限を試してみよう。", "30時間はどちらの持ち時間？", "一人ずつに与えられた時間", "二人の合計", "持ち時間対局"], ["藤井システムの発想", "藤井猛が磨いた四間飛車の構想。堅い居飛車穴熊を相手に、囲いが完成する前に攻める発想が注目された。", "自玉の囲いを後回しにすると攻撃の準備が速い。一方で相手が急戦なら自玉が危険になる。相手の手を見て方針を変えることが大切。", "穴熊の何を狙う？", "完成にかかる時間", "駒の枚数の違い", "藤井システム"], ["古い戦法を自分の一手に", "石田流は、長い年月を経て指し方が研究され直した。戦法名が同じでも、完成形を目指す順序は一つではない。", "石田流と早石田のお手本を見比べよう。７筋の歩を交換する時点で、角の位置と玉の安全がどう違うだろう。", "二つの手順を比べる目印は？", "仕掛ける瞬間の駒の配置", "相手の名前", "早石田"]];
const sources=['奈良県「興福寺旧境内出土将棋駒・習書木簡・題箋軸」','NHKテキストビュー「長い雌伏のときを経て現代に復活した石田流三間飛車」','日本将棋連盟「日本将棋の歴史」第20回','日本将棋連盟「日本将棋の歴史」第17回','将棋情報局「究極の一手コレクション」第5回・藤井猛','NHKテキストビュー「長い雌伏のときを経て現代に復活した石田流三間飛車」'];
const records=Array.isArray(data.books)?data.books:[];data.books=records;
const done=i=>!!solvedProblems['読書'+i];
const countBook=()=>pages.filter((_,i)=>done(i)).length;
const due=()=>pages.map((_,i)=>i).filter(i=>records[i]&&records[i].due<=day()).sort((a,b)=>records[a].due-records[b].due);
function postGame(){
 const s=game.states.at(-2),n=game.moves.length;
 const lessonId=game.result?.reason?.includes('詰')?24:n<18?0:s&&E.check(s)?22:n>65?27:29;
 const prize=Salon.milestones.indexOf(Salon.played());
 const html=(game.counted&&prize>=4?'<div class="readWin" style="padding:10px;color:#ffe0a3">新しい仲間　'+Salon.extras[prize]+' を獲得</div>':'')+btn('afterStudy','一局のあとに読む　'+pages[lessonId][0]);
 $('modalBody').insertAdjacentHTML('beforeend',html);
 $('modalBody').insertAdjacentHTML('beforeend',btn('afterRepeat','もしも対局　終盤から指し直す'));bind('afterRepeat',()=>practicePosition(game.states[Math.max(0,n-6)],'もしも対局'));
 bind('afterStudy',()=>readPage(lessonId))
}
function journey(){
 const n=Salon.played(),idx=Salon.milestones.findIndex(x=>x>n);
 return '<div class="rankCard"><small>AI戦績 '+n+'局　・　読書 '+countBook()+'/36</small><strong style="font-size:17px">'+(idx<0?'旅の仲間を全員獲得':'あと'+(Salon.milestones[idx]-n)+'局で「'+Salon.extras[idx]+'」')+'</strong></div>'
}
const scene=i=>'background-image:linear-gradient(90deg,#081b22e8,#061c2010),url(assets/scenes.webp);background-size:100% 100%,600% 200%;background-position:center,'+(i%6*20)+'% '+(i<6?0:100)+'%';
function leaf(title,body){
 modal(title,'<section class="reader">'+body+'</section>');$('modalBody').scrollTop=0;$('modal').scrollTop=0
}
function shelf(){
 const pending=due(),next=pages.findIndex((_,i)=>!done(i)),at=pending[0]??(next<0?day()%36:next);
 leaf('将棋の本棚',journey()+btn('readDay',(pending.length?'復習 '+pending.length+'件':'今日の一章')+'　'+pages[at][0]+' ›')+btn('ency','絵で引く戦術図鑑　全'+Scroll.rows.length+'項目')+'<div class="volumes">'+volumes.map((v,i)=>'<button id="vol'+i+'" style="'+scene(i)+'"><small>第'+(i+1)+'巻　'+pages.slice(i*6,i*6+6).filter((_,k)=>done(i*6+k)).length+'/6</small>'+v+'</button>').join('')+'</div>'+btn('learnAll','詰将棋・お手本へ'));
 bind('readDay',()=>readPage(at));bind('learnAll',studyHub);bind('ency',()=>atlas(0));
 volumes.forEach((_,i)=>bind('vol'+i,()=>contents(i)))
}
function contents(v){
 leaf(volumes[v],pages.slice(6*v,6*v+6).map(([t],j)=>btn('page'+j,(done(v*6+j)?'✓ ':'')+t+'　›')).join('')+btn('shelfBack','本棚に戻る'));
 for(let j=0;j<6;j++)bind('page'+j,()=>readPage(6*v+j));bind('shelfBack',shelf)
}
const extraLinks={
 '詰めろ':['盤の体験図へ移動',()=>document.getElementById('trapB')?.scrollIntoView({behavior:'smooth',block:'center'})],
 '必至':['必至の図鑑を見る',()=>{const it=Scroll.lookup.get('必至');if(it)article(it,Scroll.rows[it.id]);else atlas(6)}],
 '頭金':['頭金の詰将棋を盤で見る',()=>openPuzzle(0)],
 '棋譜と解析':['棋譜・戦績を開く',()=>$('statsNav').click()],
 '戦術図鑑':['絵で引く戦術図鑑を開く',()=>atlas(0)],
 'AI対局':['対局を始める',()=>newGameDialog()],
 '持ち時間対局':['持ち時間を選んで対局',()=>newGameDialog()]
};
function forward(term){
 const resolved=term==='穴熊'?'居飛車穴熊':term;
 const index=castleDefs.findIndex(([t])=>t===resolved);
 if(index>=0)bind('watchB',()=>{studyHub();document.querySelector('[data-castle="'+index+'"],[data-branch="'+index+'"]')?.click()});
 else if(extraLinks[term])bind('watchB',extraLinks[term][1]);
 const plan=plans.indexOf(term==='金矢倉'?'矢倉':resolved);
 if(plan>0)bind('versusB',()=>{newGameDialog();$('mode').value='ai';$('mode').onchange();$('planP').value=String(plan);$('planP').dispatchEvent(new Event('change',{bubbles:true}));$('startGame').scrollIntoView({block:'nearest'})});
}
const links=term=>{const resolved=term==='穴熊'?'居飛車穴熊':term;return(castleDefs.some(c=>c[0]===resolved)?btn('watchB','▶ '+resolved+'を盤で見る'):extraLinks[term]?btn('watchB','▶ '+extraLinks[term][0]):'')+(plans.includes(term==='金矢倉'?'矢倉':term)?btn('versusB','この形のAIと練習する'):'')};
function readPage(i){
 const [title,lead,body,q,a,b,term]=pages[i],v=Math.floor(i/6),good=Math.floor(Math.random()*2);
 leaf(title,'<button class="backB" id="contentsB">‹ '+volumes[v]+'　'+(i%6+1)+'/6</button><div class="bookArt" style="'+scene((i+6)%12)+'">'+title+'</div><p>'+lead+'</p><h3>盤の前で考える</h3><p>'+body+'</p>'+(i>=30?'<small>参考　'+sources[i-30]+'</small>':'')+(i===24?'<div id="trapB"></div>':'')+links(term)+'<h3>確認問題</h3><p>'+q+'</p>'+btn('answerA',good?b:a)+btn('answerB',good?a:b)+'<p id="noteB" role="status"></p>'+btn('forwardB',i%6===5?'目次へ':'次の章へ ›')+btn('shelfBack','本棚に戻る'));
 bind('contentsB',()=>contents(v));bind('shelfBack',shelf);bind('forwardB',()=>i%6===5?contents(v):readPage(i+1));forward(term);
 if(i===24)trap();
 let miss=false;
 ['answerA','answerB'].forEach((id,j)=>bind(id,()=>{
  const prior=records[i],old=Number(prior?.stage)||0;
  if(j!==good){miss=true;records[i]={stage:0,due:day()};store();$('noteB').textContent='もう一度。'+lead;return}
  const stage=miss?0:Math.min(3,old+Number(!!prior&&prior.due<=day())),interval=[1,3,7,14][stage];
  if(miss||!prior||prior.due<=day())records[i]={stage,due:day()+interval};
  solvedProblems['読書'+i]=true;try{localStorage.setItem('nihon-shogi-learning',JSON.stringify(solvedProblems))}catch{}
  store();$('answerA').disabled=$('answerB').disabled=true;$('noteB').textContent='正解！ '+a+'。次の復習は'+(records[i].due-day())+'日後です。';$('noteB').classList.add('readWin');playSound('move','castle')
 }))
}
function trap(){
 const s=E.initial();s.turn=-1;s.b.fill(0);
 for(const [at,t] of [['51',-8],['53',5],['31',-5],['13',-1],['99',8]])s.b[sq(at)]=t;
 s.h[1][5]=1;
 const show=(pos,text)=>{
 $('trapB').innerHTML='<small>部分図　上が後手・下が先手</small>'+diagram(pos).replaceAll('<button ','<span ').replaceAll('</button>','</span>')+'<p role="status">'+text+'</p>'+btn('ignoreB','△１四歩と攻める')+btn('guardB','△４二金と寄る')+btn('resetB','元の図に戻る');
 bind('resetB',trap);
 for(const [id,to] of [['ignoreB','14'],['guardB','42']])bind(id,()=>{
  const pick=E.legal(s).find(m=>m.to===sq(to)&&m.from>=0&&E.base(E.type(s.b[m.from]))===(to==='42'?5:1));if(!pick)return;
  const n=E.apply(s,pick);
  const m=E.legal(n).find(m=>m.drop===5&&m.to===sq('52')),f=E.apply(n,m);
  const reply=E.legal(f).find(m=>m.from===sq('42')&&m.to===sq('52'));
  if(reply)show(E.apply(f,reply),'正解！ △４二金なら、▲５二金打に△同金と取れます。直後の詰みを防げました。');
  else if(E.check(f)&&!E.legal(f).length)show(f,'△１四歩のあと▲５二金打で詰み。５三の金に守られているので、玉では取れません。')
 })
 };
 show(s,'後手のあなたはどう受けますか？')
}
function shapeBoard(item,mini=false){
 const sh=item?.shapes?.[0];
 if(!sh||!sh.length)return '';
 const grid=Array(81).fill(0);
 let minC=8,maxC=0,minR=8,maxR=0;
 for(const [fr,p] of sh){
  const f=Math.floor(fr/10),r=fr%10,c=9-f,row=r-1;
  if(row<0||row>8||c<0||c>8)continue;
  grid[row*9+c]=p;
  if(c<minC)minC=c;if(c>maxC)maxC=c;
  if(row<minR)minR=row;if(row>maxR)maxR=row;
 }
 if(mini){
  const r0=Math.max(0,minR-1),r1=Math.min(8,maxR+1),c0=Math.max(0,minC-1),c1=Math.min(8,maxC+1);
  const cols=c1-c0+1;
  let cells='';
  for(let rr=r0;rr<=r1;rr++)for(let cc=c0;cc<=c1;cc++){
   const p=grid[rr*9+cc];
   cells+='<span class="miniCell'+(p?' hasPiece':'')+(p<0?' rev':'')+'">'+(p?E.names[Math.abs(p)]:'')+'</span>';
  }
  return '<span class="atlasMini" style="width:'+(cols*17+3)+'px;grid-template-columns:repeat('+cols+',minmax(0,1fr))" aria-hidden="true">'+cells+'</span>';
 }
 let cells='';
 for(let i=0;i<81;i++){
  const p=grid[i];
  const cls='cell'+(p?' hasPiece':'');
  const pc=p?'<span class="piece '+(p<0?'enemy':'')+' '+(Math.abs(p)>=9?'prom':'')+'">'+E.names[Math.abs(p)]+'</span>':'';
  cells+='<span class="'+cls+'">'+pc+'</span>';
 }
 return '<figure class="atlasBoardWrap"><figcaption>配置の一例（他の駒は省略）</figcaption><div class="board atlasBoard" role="img" aria-label="'+item.name+'の部分図">'+cells+'</div></figure>';
}
function atlas(group){
 const list=Scroll.rows.filter(x=>x.group===group);
 leaf('戦術図鑑',btn('tryThreat','詰めろを受ける ・ 盤面で体験')+choose('groupB','分野を選ぶ（全'+Scroll.rows.length+'項目）',Scroll.groups.map((g,i)=>g+' ('+Scroll.rows.filter(x=>x.group===i).length+')'))+'<div class="volumes">'+list.map(r=>'<button id="info'+r.id+'" style="'+scene(r.id%12)+'">'+shapeBoard(r,true)+'<span>'+r.name+'</span></button>').join('')+'</div>'+btn('shelfBack','本棚に戻る'));
 bind('tryThreat',()=>readPage(24));$('groupB').value=String(group);$('groupB').onchange=()=>atlas(+$('groupB').value);bind('shelfBack',shelf);
 list.forEach((item,j)=>bind('info'+item.id,()=>article(item,list[(j+1)%list.length])))
}
const guide=[["穴熊", "隅の玉に斜めに接する守り駒を確認しよう。居飛車穴熊の図では８八銀、銀冠穴熊の右側の例では２八金。金銀が離れる一瞬は攻める機会。"], ["銀冠", "銀が上がったぶん下段に隙間ができる。飛車を横から打たれたとき金で止められるか確認する。"], ["美濃", "横から金を一枚ずつ追うより、端の歩を突き捨てて玉の近くに空間を作る手が有力なこともある。"], ["矢倉", "銀を交換した後、角の斜線が玉まで通るかを確認。壁の金を歩で動かしてから仕掛ける手もある。"], ["カニ囲い", "中央の銀が上がると金同士の橋が切れる。玉を左に進める前に角の斜線を点検しよう。"], ["雁木", "銀は横に動けない。銀の真横を狙われたとき、どちらの金で補えるかを数える。"], ["金無双", "金二枚を横からまとめて狙われると窮屈になる。玉の隣の銀が逃げ道を塞がないか確認する。"], ["中住まい", "玉が広く逃げられる半面、近くに守り駒が少ない。飛車を打たれたときの退路を二方向探す。"], ["エルモ", "金銀を密着させて横から支え合う。相手の角が玉に通るラインを作ってから金を狙えるか調べる。"], ["ミレニアム", "桂が元いた場所に玉を入れる。桂を跳ねる前後で、守れなくなる地点を数えよう。"], ["アヒル", "下段の大駒の利きを遮らずに攻めを待つ。相手は無理に突っ込まず、中央の歩を伸ばして空間を取る。"], ["棒銀", "銀が端へ出たら端歩の交換を読む。相手は銀を前へ誘ってから、飛車との連絡を切る手を探す。"], ["腰掛け銀", "銀の斜め前は強いが横には動けない。銀の真横に歩を突き出されたら、桂や角の支えを確認する。"], ["早繰り銀", "銀が前に出た瞬間、背後に角を打たれる筋が生まれる。王手と飛車取りが重ならないかを見る。"], ["角換わり", "相手も角を持つ。桂や銀を動かす前に、空いた地点から王手飛車や両取りを受けないか読み直そう。"], ["横歩取り", "歩一枚を得ても飛車を追われる手数が代償になる。飛車の戻り道と相手の角の向きを確かめる。"], ["相掛かり", "歩を交換したあと、飛車を引くか浮くかで横の守りが変わる。相手が手にした歩の打ち場所にも注意。"], ["浮き飛車", "自分の歩で横の利きを閉じると、守っていた地点が急に弱くなる。角や桂からの当たりにも注意。"], ["ひねり飛車", "横移動には通路が必要。相手は飛車が通る段を歩で遮り、予定の筋への転換を遅らせる。"], ["右玉", "飛車と玉が近くなるので角の両取りが怖い。下段の飛車の横利きに自分の駒を置かないようにする。"], ["雀刺し", "飛車・香の縦の利きに桂や角が加わると端の数が逆転する。守る側は中央の反撃と速度を比べる。"], ["袖飛車", "飛車を横へ動かした直後は元の飛車先が薄い。先手なら３筋の歩交換と２筋の反撃を比較する。"], ["引き角", "角を下げるのは斜線を変えるため。歩をどかすと角が最初に当たる駒を双方の側から探す。"], ["鳥刺し", "右銀が前進する筋を角が後ろから支える。角の通り道を歩で止められた場合の銀の帰路も用意する。"], ["向かい飛車", "飛車交換の直前に互いの陣を比べる。交換後に先に飛車を打ち込めるのはどちらか。"], ["石田", "浮いた飛車を角で狙われる手に注意。桂が跳ねた後に角の頭を守る駒を数える。"], ["中飛車", "５筋に駒を集めると左右が薄くなる。中央の歩にすぐ応じず、相手の飛車先を攻め返す速さも比べよう。"], ["四間飛車", "角道を閉じた歩を再び突けば、角と飛車が同時に働く。相手はその瞬間の角交換に備えておく。"], ["三間飛車", "先手なら７筋の歩の位置が鍵。飛車が銀の通路を塞いでいないか、動かす順番を試してみよう。"], ["相振り飛車", "攻めが横から来るとは限らない。自玉の正面から敵の飛車が進んだとき、金銀を何枚使えるか調べよう。"], ["鬼殺し", "桂を跳ねると元には戻れない。受ける側は桂の次の二つの着地点を守り、角筋を止める手を探そう。"], ["嬉野流", "角を引いて銀の後方から利かせる。相手は角の前を歩で止めたあとに銀を追えるか確認しよう。"], ["パックマン", "ただで取れそうな歩でも、角がその地点から逃げられるかを先に見る。攻め手を急がせず玉を整える手も候補。"], ["地下鉄飛車", "飛車の通路にいた桂・銀がどいたことが合図。端に飛車が回る前に歩と香の数を数え直す。"], ["風車", "飛車は左右どちらへも転じられる。先に攻め筋を決めず、相手が歩を突いた側へ飛車を回す手を比べよう。"], ["一間飛車|九間飛車", "端は片側にしか逃げられない。香が走ったあとの飛車の成り込みを止められる地点を調べる。"], ["角頭歩", "歩を進めた後は角の真上が争点。相手の飛車と角が同時に来たとき、角を逃がせるか考える。"], ["角", "角の利きは斜め。打つ前に二本の斜線をたどり、片方の標的が逃げてももう片方が残るかを見る。"], ["桂", "桂の二つの着地点を逆算する。桂を取る手がなければ、先に標的の一枚を動かす受けもある。"], ["割り打ち", "銀の斜め後ろ二か所に相手の金が来る地点を探す。打った銀を別の駒で取れないか点検。"], ["十字飛車", "飛車を打つ交点に相手の利きがないか数える。守る側は逃げながらもう一方を守れる駒を先に動かす。"], ["歩", "歩を取らせた後の空きマスに注目。相手が取らずに無視した場合に歩が成れるかも確かめる。"], ["合い", "飛車や角の線を遮った直後、合駒が取られても取り返せるか読む。守りに使った駒が相手に渡る影響も大切。"], ["受け", "相手が同じ場所にもう一枚足したら守れるか数える。守り駒を足せない場合は玉の退路を優先する。"], ["千日手", "同じ盤面だけでは決まらない。手番と双方の持ち駒が一致するか、片方が連続王手をしているかも見る。"], ["入玉|宣言勝ち", "玉を敵陣へ入れただけでは決着しない。王手の有無、敵陣にある駒の枚数、点数を確認しよう。"], ["王手", "まず玉の移動先を数え、次に王手した駒を取れるか確認。離れた飛車・角・香には合駒も試す。"]];
const atlasNotes={
 '流れ矢倉':'金矢倉の７七銀と見比べましょう。図の７七桂は６五と８五に利きます。銀を中央に移した分、玉頭の守りも確認します。',
 'ミレニアム':'８九玉は、８八から斜めに通る角の筋を外れます。桂頭の７六を攻められたときの受けを考えましょう。',
 '金開き':'５九玉のままでは、７八金にも３八金にも玉の利きは届きません。離れた金をどの駒で守れるか見てください。',
 '早囲い':'７九角で８八を空け、８八玉、７八金と進むのが一例です。相手が８筋を急ぐときは、入城の前に８七の守りを確認します。',
 'アヒル囲い':'７九金が６八銀を、３九金が４八銀を支えます。飛車と角の位置は「アヒル戦法」の図でも確認できます。',
 'アヒル戦法':'７七の歩を残すと８八角の道は閉じたままです。９七に出た角が８六に利くことを確かめましょう。',
 '冒険王':'玉は前に出るほど相手の攻め駒に近づきます。次の王手と、後ろへ引ける場所の両方を確認してください。',
 '端角戦法':'８六に駒があると、その先の７五には角の利きが届きません。端歩を狙われたときの角の逃げ場所にも注意します。',
 '右玉地下鉄飛車':'自分が右玉で左端を攻める例です。相手の右玉を地下鉄飛車で攻める場合とは、玉と飛車の持ち主が違います。',
 '中飛車大作戦':'４六銀は５五の歩を守ります。５六銀は飛車の前にいるので、銀を動かすと飛車の利きがどう変わるか見てください。',
 '九間飛車':'９六が空いていれば９八から飛車を浮かせられます。９七に駒があると通れません。９九に回る地下鉄飛車とも見比べてください。',
 '金上がり向かい飛車':'７八金が直接守るのは８八の飛車と８七の地点です。８六の歩までは金の利きが届きません。'
};
function article(item,next){
 const {name,group,tip}=item;
 const ref=pages.findIndex(r=>r[6]===name||r[0]===name);
 const more=ref<0?null:pages[ref];
 const hints=['玉の隣の金銀を一枚ずつ外したつもりで、どこから王手が通るかを探そう。','飛車先の歩を交換した直後に、相手がどこへ歩を打てるか数えよう。','飛車が動いた筋と反対側の玉の安全を確認し、角の利きが止まる瞬間を探そう。','狙いを受けた後も駒が働くかを確認。奇襲には、まず王手と両取りを防ごう。','狙いの手を指した後、相手が取る・逃げる・反撃する三通りを比べよう。','一度受けた後に同じ攻めが続かないか確認。持ち駒を渡す影響も調べよう。','王手なら取る・逃げる・合駒の順に調べ、王手でなければ次の詰み筋を探そう。'];
 leaf(name,btn('backList','‹ '+Scroll.groups[group]+'の一覧')+'<div class="bookCut" id="bookCut"></div>'+shapeBoard(item,false)+'<h3>特徴と狙い</h3><p>'+tip+'</p>'+(more?'<p>'+more[1]+'</p>':'')+'<h3>実戦の見方</h3><p>'+(atlasNotes[name]|| (name==='松尾流穴熊'?'７九銀が８八銀に、７八金が６七金に利いています。ビッグ４とは銀の位置を見比べましょう。':name==='ビッグ４'?'２枚の銀が上からの攻めを受け、後ろの金が銀を支えます。攻めに使える金銀は少なくなります。':name==='右四間腰掛け銀'?'４六の歩を直接支えているのは４八飛です。銀は真横には動けません。':name==='引き飛車'?'２六に飛車を置く浮き飛車と比べて、２八は自陣に２段深い位置です。':name==='角頭歩戦法'?'８六歩で８七が空きます。角交換後に８九の桂が７七に跳ねられるか確認しましょう。':name==='新石田流'?'５手目の７八飛だけでは区別できません。後手が８五歩と伸ばした直後の７四歩がこの例の目印です。':name==='ひねり飛車'?'石田流の７六飛と見比べましょう。この例は２六から横に回り、石田流の教材では７八から縦に浮きます。':more?more[2]:(guide.find(([re])=>new RegExp(re).test(name))?.[1]||hints[group])))+'</p>'+(ref>=0?btn('deepB','解説と確認問題へ'):'')+links(name)+btn('nextArt','次へ　'+next.name+' ›'));
 $('bookCut').append(Scroll.banner(item));forward(name);bind('deepB',()=>readPage(ref));bind('backList',()=>{atlas(group);$('info'+item.id)?.scrollIntoView?.({block:'center'})});bind('nextArt',()=>{atlas(group);$('info'+next.id).click()})
}

const proverbsList=[
 ['駒','歩のない将棋は負け将棋','持ち歩は攻めにも受けにも不可欠。むやみに歩切れにならないようにする。'],
 ['駒','一歩千金','たった一枚の歩でも、攻めや受けの要所で千金に値する働きをする。'],
 ['駒','桂の高跳び歩の餌食','準備なく桂を跳ねると、相手の歩に攻められて取られやすい。'],
 ['駒','桂は控えて打て','桂は敵玉に直接近づけるより、自陣や離れた位置に控えて打つと取られにくく働く。'],
 ['駒','銀は千鳥に動かせ','銀は斜めの動きを活かし、ジグザグに進退させるとよく働く。'],
 ['駒','金は斜めに誘え','金は斜め後ろに動けないため、斜めから絡んで崩すと効果的。'],
 ['駒','角の頭は丸い','斜めに強い角は真前へ進めない弱点がある。相手の角の頭を狙う手筋につながる。'],
 ['駒','飛車先の歩交換三つの得あり','飛車先の歩交換は、持ち歩が増える・歩のあったマスへ駒を進められる・飛車先が敵陣に直射するの三つの得がある。'],
 ['攻め','手のない時は端歩を突け','急いで攻めたり受けたりする必要がなく、指す手に迷うときは、端歩を突いて玉の逃げ道や将来の攻めの足場を作る。'],
 ['攻め','開戦は歩の突き捨てから','歩を捨てて相手の駒を動かすと、攻めの突破口が生まれやすい。'],

 ['攻め','攻めは飛車角銀桂','飛車・角・銀・桂の四種類で攻めを組み立て、金は守りに残すと均衡が取りやすい。'],
 ['攻め','三歩持ったら継ぎ歩に垂れ歩','持ち歩が三枚あれば、歩を継いで相手の守りを釣り上げ、垂れ歩で拠点を作る手筋が使える。'],
 ['攻め','五三のと金に負けなし','相手陣の五三（後手なら五七）にできると金は、攻防に絶大な威力を発揮する。'],
 ['守り','玉の早逃げ八手の得','王手がかかる前に危険な場所から玉を離しておくと、攻めを受けやすい。'],
 ['守り','下段の香に力あり','香は下段に打つと歩で取られにくく、遠くまで利いて攻防に力を発揮する。'],
 ['守り','玉の守りは金銀三枚','玉の近くに金銀を三枚ほど配置すると、バランスの良い守りになる。'],
 ['守り','大駒は近づけて受けよ','飛車や角の利きには、離れた位置ではなく近くに歩や金銀を置いて受けると働きを抑えられる。'],
 ['守り','馬の守りは金銀三枚','自陣へ引きつけた龍馬は、金銀三枚分に匹敵する守備力を発揮する。'],
 ['守り','居玉は避けよ','玉を初期位置の五九（後手なら五一）に置いたまま戦うと、王手飛車や急襲を受けやすい。'],
 ['守り','金底の歩岩より堅し','一段目の金の真下に打つ歩は、横からの飛車の攻めに対して非常に堅い守りになる。'],
 ['寄せ','寄せは俗手で','ひねった妙手よりも、数の攻めや分かりやすい俗手のほうが受けにくいことが多い。'],
 ['寄せ','玉の腹から銀を打て','玉の横に銀を打つと、逃げ道を塞ぎつつ次に詰みを狙う厳しい寄せになる。'],
 ['寄せ','玉は下段に落とせ','相手玉を一段目（先手なら九段目）へ追いやると、逃げ道が狭まり寄せやすい。'],
 ['寄せ','玉は包むように寄せよ','玉を追いかけるより逃げ道を順に塞ぐ方が、確実に寄せきれる。'],
 ['寄せ','王手は追う手','意味のない王手は相手玉を安全地帯へ逃がすだけで、攻めが切れやすい。'],
 ['寄せ','一段金に飛車捨てあり','一段目にいる金へ飛車を切り込んで奪うと、寄せや即詰みの筋が生まれやすい。'],
 ['終盤','終盤は駒の損得より速度','終盤戦では駒の枚数よりも、相手玉を先に詰ませる速さが重要。'],
 ['終盤','金はとどめに残せ','金は玉を詰ませる決定力が高いため、序中盤で安易に手放さない。'],
 ['終盤','長考に好手なし','考えすぎると迷いやすい。基本の候補手から読み切る習慣が大切。'],
 ['終盤','長い詰みより短い必至','読み切れず失敗しやすい長い詰みより、短い必至をかけるほうが勝ちにつながりやすい。'],
 ['終盤','中段玉寄せ難し','中段へ逃げ出した玉は退路が広く、捕まえにくい。'],
 ['終盤','大駒は離して打て','飛車や角は相手陣の近くへ打つより、離して打つと反撃を受けにくく長い利きを活かせる。'],
 ['終盤','打ち歩詰めに詰みの余地あり','打ち歩詰めになる形は別の手順で詰むことが多い。歩を打つ前の局面に戻り、手順を見直そう。']
];
function showProverbs(cat='すべて'){
 const cats=['すべて','駒','攻め','守り','寄せ','終盤'];
 const rows=proverbsList.filter(p=>cat==='すべて'||p[0]===cat);
 modal('将棋の格言集',
  '<p class="muted">全'+proverbsList.length+'件のうち'+rows.length+'件を表示中。</p>'+
  '<div class="choicegrid">'+cats.map(c=>'<button class="'+(c===cat?'primary':'outline')+'" data-pcat="'+c+'">'+c+'</button>').join('')+'</div>'+
  rows.map(([c,t,d])=>'<article class="rankCard"><small>'+c+'</small><strong>'+t+'</strong><span>'+d+'</span></article>').join('')+
  btn('provBack','稽古に戻る'));
 document.querySelectorAll('[data-pcat]').forEach(b=>b.onclick=()=>showProverbs(b.dataset.pcat));
 bind('provBack',studyHub);
}

return {toggleWeak,isWeak:i=>data.weakPins.includes(i),workbook,progressLab,searchGames,topicBar,branchChoice,record,nextStage,training,drill,attempt,setArt,postGame,shelf,journey,example,target,studyHub,playLine,nextPuzzle,startClock:()=>{last=performance.now();queueMicrotask(clockPulse)},pause,kids:()=>!!data.kids,clean,name,points,reward,settings,setup,options,start,before,turn,restrict,block,paint,finish,library,analyze,awards,story,parseKif,academy,editor,legalPlan};
})();
