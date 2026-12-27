let pieceUpright=false;try{pieceUpright=localStorage.getItem('nihon-shogi-upright')==='1'}catch{}
'use strict';
const $=id=>document.getElementById(id),E=Shogi,JP=['一','二','三','四','五','六','七','八','九'];
const fullNames={1:'歩兵',2:'香車',3:'桂馬',4:'銀将',5:'金将',6:'角行',7:'飛車',8:'玉将',9:'と',10:'成香',11:'成桂',12:'成銀',14:'馬',15:'龍'};
let game={state:E.initial(),moves:[],states:[E.initial()],mode:'ai',level:3,rated:true,human:1,result:null,started:new Date().toISOString(),counted:false};
let selected=null,legal=[],review=null,flipped=false,busy=false,worker=null,requestId=0,lesson=null,hintLine=null,hintMarks=[],sound=false,theme='wood',stats={},toastTimer,thinkingKind=null,engineError=false,pieceStyle='full',renderStamp='',lastFocus=54;
let archive=[],solvedProblems={},analysisResult=null,analysisSource=null,thinkingProgress=null,autoplay=null,pausedGame=null,focusMode=false,storageOkay=true;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const legalCache=new WeakMap();
function cachedLegal(s){if(!legalCache.has(s))legalCache.set(s,E.legal(s));return legalCache.get(s)}
const pieceHelp={1:'前に1マス',2:'前へ何マスでも',3:'前に2マス・左右に1マス',4:'前と斜めに1マス',5:'前・横・後ろに1マス（後ろ斜めは不可）',6:'斜めに何マスでも',7:'縦・横に何マスでも',8:'周囲に1マス',9:'金と同じ動き',10:'金と同じ動き',11:'金と同じ動き',12:'金と同じ動き',14:'角の動き＋縦横に1マス',15:'飛車の動き＋斜めに1マス'};
try{pieceStyle=localStorage.getItem('nihon-shogi-piece-style')==='simple'?'simple':'full';stats=JSON.parse(localStorage.getItem('nihon-shogi-stats')||'{}');let old=JSON.parse(localStorage.getItem('nihon-shogi-game')||'null');if(old)game=ShogiSession.restore(old.schema===1?old:ShogiSession.compact(old));archive=JSON.parse(localStorage.getItem('nihon-shogi-archive')||'[]');if(!Array.isArray(archive))archive=[];solvedProblems=JSON.parse(localStorage.getItem('nihon-shogi-learning')||'{}');theme=localStorage.getItem('nihon-shogi-theme')||'wood';sound=localStorage.getItem('nihon-shogi-sound')==='1'}catch{}
const coord=i=>`${9-i%9}${JP[Math.floor(i/9)]}`;
function notation(s,m,kif=false){let t=m.from<0?m.drop:E.type(s.b[m.from]);return `${(kif?coord(m.to).replace(/[1-9]/,d=>String.fromCharCode(d.charCodeAt(0)+65248)):coord(m.to))}${E.names[t]}${m.promote?'成':''}${m.from<0?'打':kif?`(${9-m.from%9}${Math.floor(m.from/9)+1})`:''}`}
function display(){if(lesson)return lesson.states[lesson.index];return review===null?game.state:game.states[review]}
function playable(){return !busy&&!game.result&&review===null&&!lesson&&(game.mode==='human'||game.state.turn===game.human)}
function save(){if(pausedGame&&pausedGame!==game)return;try{localStorage.setItem('nihon-shogi-game',JSON.stringify(ShogiSession.compact(game)));localStorage.setItem('nihon-shogi-stats',JSON.stringify(stats));storageOkay=true}catch{storageOkay=false;toast('自動保存できません。棋譜の保存からファイルを残してください。')}}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function modal(title,html){stopAutoplay();$('modal').querySelector(':scope > #startGame')?.remove();$('modalBody').scrollTop=0;$('modalTitle').textContent=title;$('modalBody').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
$('closeModal').onclick=()=>$('modal').close();$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
function pieceHTML(p,faceUp=false){const t=E.type(p),enemy=!faceUp&&((p<0)!==flipped);let name=pieceStyle==='simple'?(t===8?(p>0?'王':'玉'):E.names[t]):t===8?(p>0?'王将':'玉将'):fullNames[t];return `<span data-kind="${E.base(t)}" aria-hidden="true" class="piece ${enemy?'enemy'+(pieceUpright?' upright-enemy':''):''} ${t>8?'promoted':''} ${name.length>1?'double':''}">${[...name].map(x=>`<span>${x}</span>`).join('')}</span>`}
matchMedia('(max-width:760px) and (orientation:portrait)').addEventListener('change',clearChoice);
function clearChoice(){
 const row=$('moveChoice');
 if(row){row.hidden=true;row.replaceChildren()}
}
function mobileChoice(label,choices){
 if(!$('moveChoice')||!matchMedia('(max-width: 760px)').matches)return false;
 const row=$('moveChoice');
 clearChoice();
 const title=document.createElement('strong');
 title.textContent=label;row.append(title);
 choices.forEach(([text,run],i)=>{
   const button=document.createElement('button');
   button.className=i===choices.length-1?'primary':'outline';
   button.textContent=text;
   button.onclick=()=>{clearChoice();run()};
   row.append(button);
 });
 row.hidden=false;
 return true;
}
function canSelectPiece(){return playable()||lesson?.kind==='trial'||lesson?.kind==='puzzle'&&!lesson.solved}
function applyKidsMode(){
 const k=!!window.Plus?.kids?.();
 document.body.classList.toggle('kids-mode',k);
 const map=[
  ['playNav','たいきょく','対局'],['learnNav','けいこ','稽古'],['statsNav','きふ・せいせき','棋譜・戦績'],
  ['openDetails','きふ・せってい','棋譜・設定'],['focusMode','ばんめんに しゅうちゅう','盤面に集中'],['newGame','＋ あたらしい たいきょく','＋ 新しい対局'],
  ['flip','⇅ はんてん','⇅ 反転'],['export','↓ ほぞん','↓ 保存'],['analyzePosition','✦ ぶんせき','✦ この局面を分析'],
  ['practiceHere','このきょくめんで れんしゅう','この局面から練習する']
 ];
 for(const [id,hk,kj] of map){const el=$(id);if(el)el.textContent=k?hk:kj}
 const spanMap=[['hint','ひんと','ヒント'],['undo','まった','待った'],['resign','とうりょう','投了']];
 for(const [id,hk,kj] of spanMap){const el=$(id);if(el&&el.lastChild)el.lastChild.textContent=k?hk:kj}
 document.querySelectorAll('[data-piece-style]').forEach(b=>{b.textContent=b.dataset.pieceStyle==='simple'?(k?'おおきなじ':'大きな字'):(k?'ひょうじゅん':'標準')});
 if($('recordTitle')&&!lesson)$('recordTitle').textContent=k?'きふ':'棋譜';
 if($('topTurn')?.textContent)$('topTurn').textContent=k?'てばん':'手番';
 if($('bottomTurn')?.textContent)$('bottomTurn').textContent=k?'てばん':'手番';
}
function render(){queueMicrotask(syncWater);clearChoice();let s=lesson?.feedback?.n||display(),o=s.turn,top=flipped?1:-1;const boardFocus=document.activeElement?.closest?.('#board [data-i]');if(boardFocus)lastFocus=+boardFocus.dataset.i;const stamp=E.key(s),changed=stamp!==renderStamp;if(changed && $('moveSeal'))$('moveSeal').hidden=true;renderStamp=stamp;const checkedKing=E.check(s)?s.b.indexOf(o*8):-1;legal=canSelectPiece()?cachedLegal(s):[];
$('files').innerHTML=Array.from({length:9},(_,c)=>`<span>${flipped?c+1:9-c}</span>`).join('');$('ranks').innerHTML=Array.from({length:9},(_,r)=>`<span>${JP[flipped?8-r:r]}</span>`).join('');
const last=lesson?.feedback?.m??(lesson?lesson.moves?.[lesson.index-1]:game.moves[(review??game.moves.length)-1]);
$('board').innerHTML=Array.from({length:81},(_,n)=>{let i=flipped?80-n:n,p=s.b[i],poss=selected&&legal.some(m=>m.to===i&&(selected.from<0?m.from<0&&m.drop===selected.drop:m.from===selected.from));return `<button class="cell ${last?.to===i?'lastmove':''} ${last?.from===i?'lastfrom':''} ${last?.to===i&&changed?'justmoved':''} ${checkedKing===i?'incheck':''} ${selected?.from===i?'selected':''} ${poss?'legal':''} ${hintMarks.includes(i)?'hinted':''}" role="gridcell" data-i="${i}" tabindex="${i===lastFocus?0:-1}" aria-label="${coord(i)} ${p?(p>0?'先手':'後手')+fullNames[E.type(p)]:'空き'}${poss?' 移動できます':''}" ${selected?.from===i?'aria-selected="true"':''}>${p?pieceHTML(p):''}</button>`}).join('');
if(extras.risk&&!lesson){
 const attackers=s.b.map((p,i)=>p*o<0?i:-1).filter(i=>i>=0);
 for(const b of $('board').children)if(attackers.some(i=>E.attacks(s.b,i,+b.dataset.i))){
  b.classList.add('dangerLab');b.setAttribute('aria-label',b.getAttribute('aria-label')+' 相手の利き')
 }
}
for(let [id,owner] of [['handTop',top],['handBottom',-top]]){let list=[],qtyTotal=0;for(let t of [7,6,5,4,3,2,1])if(s.h[owner][t]){qtyTotal+=s.h[owner][t];list.push(`<button data-drop="${t}" data-owner="${owner}" class="${selected?.drop===t&&owner===o?'selected':''}" ${owner!==o||!canSelectPiece()?'disabled':''} aria-label="${owner===1?'先手':'後手'}の持ち駒 ${E.names[t]} ${s.h[owner][t]}枚">${pieceHTML(owner*t,true)}<span class="qty">${s.h[owner][t]}</span></button>`)}const unusedOpp=lesson?.kind==='puzzle'?owner===-1:game.practice&&!lesson&&game.mode==='ai'&&owner!==game.human;if(unusedOpp){const kids=window.Plus?.kids?.();const lbl=lesson?.kind==='puzzle'?(kids?`あいての もちごま（${qtyTotal}まい）`:`玉方の持ち駒（${qtyTotal}枚）`):(kids?`あいての もちごま（${qtyTotal}まい・おりたたみ）`:`相手の持ち駒（${qtyTotal}枚）`);$(id).classList.add('hand-unused');$(id).innerHTML=`<details class="hand-collapse"><summary>${lbl}</summary><div class="hand-inner">${list.join('')||'<span class="none">持ち駒 なし</span>'}</div></details>`}else{$(id).classList.remove('hand-unused');$(id).innerHTML=list.join('')||`<span class="none">${window.Plus?.kids?.()?'もちごま なし':'持ち駒 なし'}</span>`}}
function playerName(owner){return game.mode==='human'?(owner===1?'先手':'後手'):(owner===game.human?'あなた':'将棋AI')}
$('opponentName').textContent=lesson?'玉方':playerName(top);$('selfName').textContent=lesson?'練習局面':playerName(-top);$('opponentSub').textContent=lesson?'お手本':(game.mode==='ai'&&top!==game.human&&!lesson?`${rankName(game.level)} · `:'')+(top===1?'先手':'後手');$('selfSub').textContent=(game.mode==='ai'&&-top!==game.human&&!lesson?`${rankName(game.level)} · `:'')+(-top===1?'先手':'後手');
$('topTurn').textContent=o===top&&(lesson||!game.result)?'手番':'';$('bottomTurn').textContent=o===-top&&(lesson||!game.result)?'手番':'';document.querySelector('.player').classList.toggle('current-player',o===top);document.querySelector('.player.bottom').classList.toggle('current-player',o===-top);
if(lesson?.kind==='puzzle'){
 for(const side of [1,-1]){
  const key=side===top?'opponent':'self';
  $(key+'Name').textContent=side===1?'攻め方':'玉方';
  $(key+'Sub').textContent=side===1?'先手':'後手';
 }
}
const indicator=$('rankingStatus');
if(indicator){
 indicator.hidden=!!lesson||game.mode!=='ai'||!!game.practice||review!==null;
 indicator.textContent=!game.rated||game.unrated||game.assisted?'棋力推定の対象外':game.result?(game.moves.length?'棋力推定に反映済み':'棋力推定の対象外'):'棋力推定の対象局';
}
$('modeLabel').textContent=lesson?'学びの時間':review!==null?'棋譜を振り返る':game.practice?'局面練習':game.mode==='ai'?`AIとの対局 · ${rankName(game.level)}`:'ふたりで対局';$('moveCount').textContent=`${lesson?lesson.index:review??game.moves.length} 手目`;
let checked=E.check(s);$('status').textContent=lesson?lesson.solved?'正解、詰みです！':lesson.title:review!==null?'感想戦':game.result?game.result.text:busy?(thinkingKind==='hint'?'ヒントを考えています…':'AIが考えています…'):engineError?'AIを再試行できます':checked?'王手です':game.mode==='human'?(o===1?'先手の手番です':'後手の手番です'):'あなたの手番です';
$('guidance').textContent=lesson?lesson.kind==='puzzle'?(lesson.solved?'別の問題にも挑戦してみましょう。':'あと'+(lesson.depth-lesson.index)+'手で詰ませてください。'):lesson.notes[Math.min(lesson.index,lesson.notes.length-1)]:review!==null?'矢印か棋譜を選んで、局面を移動できます。':game.result?'棋譜を振り返るか、新しい対局を始めましょう。':busy?'盤面を眺めながら、次の一手を。':checked?'玉を逃がす・取る・合駒で王手を解除します。':selected?'光っているマスを選んで指してください。':'駒を選ぶと、動ける場所が光ります。';
$('boardState').textContent=lesson?lesson.title+(lesson.variations?'　'+(lesson.variation+1)+'/'+lesson.variations.length:''):review!==null?'棋譜を確認中':game.result?game.result.text:busy?(thinkingKind==='hint'?'ヒントを考えています…':'AIが思考中…'):checked?'王手 ― 玉を守ってください':`${game.mode==='ai'&&o===game.human?'あなた':o===1?'先手':'後手'}の手番`;
$('boardState').classList.toggle('warning',checked);$('boardLast').textContent=lesson?.kind==='puzzle'?(lesson.feedback&&!lesson.solved?'試し手 '+notation(display(),lesson.feedback.m):lesson.index?notation(lesson.states[lesson.index-1],last):lesson.depth+'手詰め'):last?`${lesson?lesson.index:review??game.moves.length}手目 ${notation(lesson?lesson.states[lesson.index-1]:game.states[(review??game.moves.length)-1],last)}`:'平手 · 持ち時間なし';
const st=selected?(selected.from<0?selected.drop:E.type(s.b[selected.from])):0;const canCount=selected?new Set(legal.filter(m=>selected.from<0?m.from<0&&m.drop===selected.drop:m.from===selected.from).map(m=>m.to)).size:0;
const curIdx=lesson?lesson.index:review??game.moves.length;const curPrev=last?(lesson?lesson.states[curIdx-1]:game.states[curIdx-1]):null;const moveExplain=last&&curPrev?`${curIdx}手目 ${notation(curPrev,last)}${lesson?.notes?.[curIdx]?' — '+lesson.notes[curIdx]:' — '+movePoint(curPrev,last)}`:'';$('boardHelp').textContent=selected?`${fullNames[st]}：${selected.from<0?'空いているマスに打てます':pieceHelp[st]}${canCount?'':'（今は動けるマスがありません）'}`:lesson?.solved?'正解！「稽古」から次の問題へ':lesson?.kind==='castle'?(moveExplain||'再生・矢印で一手ずつ進めます'):review!==null?(moveExplain||'「対局に戻る」で対局を再開できます'):'駒を選んで、光るマスへ';
if(boardFocus)$('board').querySelector(`[data-i="${lastFocus}"]`)?.focus({preventScroll:true});
$('hint').disabled=!playable()||!!lesson;$('hint').title='ヒントを使うと、この対局は棋力推定の対象外になります';$('undo').disabled=!game.moves.length||!!game.result||!!lesson;$('undo').title='待ったを使うと、この対局は棋力推定の対象外になります';if($('analyzePosition'))$('analyzePosition').title='対局中に分析すると、この対局は棋力推定の対象外になります';$('resign').disabled=!!game.result||!!lesson||review!==null;$('undo').disabled ||= review!==null||(game.mode==='ai'&&game.human===-1&&game.moves.length===1);$('export').disabled=!!lesson;
$('recordTitle').textContent=lesson?lesson.kind==='castle'?'手順のお手本':'詰みの練習':'棋譜';let moves=lesson?lesson.moves:game.moves,states=lesson?lesson.states:game.states,idx=lesson?lesson.index:review??moves.length;
$('record').innerHTML=moves?.length?moves.map((m,i)=>`<button class="recordrow ${idx===i+1?'current':''}" data-ply="${i+1}"><small>${i+1}</small><span><i class="moveSide"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8 L14.5 14 H1.5 Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" fill="${states[i].turn===1?'currentColor':'none'}"/></svg><span>${states[i].turn===1?'▲':'△'}</span></i> ${notation(states[i],m)}</span></button>`).join(''):`<p class="empty">${lesson?'持ち駒も使えます。<br>玉の逃げ道をよく見ましょう。':'最初の一手から、<br>対局の記録がここに残ります。'}</p>`;
$('position').textContent=lesson?`${idx} / ${moves?.length||0}`:review===null?'現在の局面':`${review} / ${moves.length}`;$('first').disabled=idx===0||lesson?.kind==='puzzle';$('prev').disabled=$('first').disabled;$('next').disabled=idx===(moves?.length||0)||lesson?.kind==='puzzle';$('last').disabled=$('next').disabled;$('returnGame').hidden=!lesson&&review===null;
$('hintPanel').hidden=!hintLine&&!engineError;if(engineError){$('hintPanel').innerHTML='<span>AIの思考を完了できませんでした。</span><button id="retryAI">もう一度考える</button>';$('retryAI').onclick=()=>{engineError=false;render();if(game.state.turn!==game.human)maybeAI();else $('hint').click()}} if(hintLine?.length){const kids=window.Plus?.kids?.();$('hintPanel').innerHTML=`<div class="hint-head"><strong>${kids?'おすすめ：':'最善手候補：'}${notation(game.state,hintLine[0])}${hintLine[0].from<0?'':'（'+coord(hintLine[0].from)+'から）'}</strong><small class="enginecredit">内蔵AIの読み</small></div><div class="hint-explain"><b>${kids?'かいせつ：':'解説：'}</b>${movePoint(game.state,hintLine[0],hintLine)}</div><div class="hint-actions"><button id="showPV">${kids?'よみすじ':'読み筋を見る'}</button><button id="applyHint">${kids?'このてをさす':'この手を指す'}</button></div>`;$('showPV').onclick=showPV;$('applyHint').onclick=()=>{if(playable()&&hintOrigin===E.key(game.state)&&hintLine?.[0]){game.assisted=true;makeMove(hintLine[0])}}}
$('sound').textContent=sound?(window.Plus?.kids?.()?'おと ON':'音 ON'):(window.Plus?.kids?.()?'おと OFF':'音 OFF');$('sound').setAttribute('aria-label',sound?'音をオフにする':'音をオンにする');$('playNav').classList.toggle('active',!lesson);$('learnNav').classList.toggle('active',!!lesson);applyKidsMode();renderStudio();renderTutor();Salon.faces();window.Plus?.paint();window.Plus?.topicBar();
 paintRematch();RecordReview.paint();paintPuzzle();
 if(lesson&&lesson.kind!=='trial'){
   const leave=document.createElement('button');
   leave.id='lessonExit';leave.textContent='対局へ';leave.onclick=returnGame;
   $('boardContext').append(leave);
   if(lesson.branch){
    const branch=$('demoSpeed');
    branch.textContent='分岐';branch.title='この手順から分岐練習';
    branch.onclick=()=>{stopAutoplay();Plus.branchChoice(castleDefs.findIndex(c=>c[0]===lesson.title));$('branchStart').value=String(lesson.index-lesson.index%2)};
   }
 }
 const panel=$('hintPanel');
 const explanation=$('hintExplanation');
 if(explanation)explanation.hidden=true;
 if(hintLine?.length && !panel.hidden && $('showPV')){
   const more=document.createElement('button');
   if(matchMedia('(min-width:761px)').matches)requestAnimationFrame(()=>{if(!panel.hidden)panel.scrollIntoView({block:'nearest'})});
   more.id='hintMore';more.textContent='解説';
   $('showPV').before(more);
   more.onclick=()=>{
     let note=$('hintExplanation');
     if(!note){
       note=document.createElement('section');note.id='hintExplanation';
       $('studySidebar').prepend(note);
     }
     note.textContent=panel.querySelector('strong').textContent+'　'+panel.querySelector('.hint-explain').textContent+'（'+panel.querySelector('small').textContent+'）';
     note.hidden=false;
     $('openDetails').click();
     $('detailsDrawer').scrollTop=0;
   };
 }
}
$('board').onclick=e=>{if(lesson?.feedback&&!lesson.solved){delete lesson.feedback;render();return}let b=e.target.closest('[data-i]');if(b)clickCell(Number(b.dataset.i))};$('board').onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;let a=[...$('board').children],idx=a.indexOf(document.activeElement);if(idx<0)return;e.preventDefault();let r=Math.floor(idx/9),c=idx%9;if(e.key==='ArrowUp')r--;if(e.key==='ArrowDown')r++;if(e.key==='ArrowLeft')c--;if(e.key==='ArrowRight')c++;const next=Math.max(0,Math.min(8,r))*9+Math.max(0,Math.min(8,c));a[idx].tabIndex=-1;a[next].tabIndex=0;a[next].focus();lastFocus=+a[next].dataset.i};
for(const id of ['handTop','handBottom'])$(id).onclick=e=>{const b=e.target.closest('[data-drop]');if(lesson?.feedback&&!lesson.solved){delete lesson.feedback;render();return}if(!b||!canSelectPiece())return;if(+b.dataset.owner!==display().turn)return;selected=selected?.drop===+b.dataset.drop?null:{from:-1,drop:+b.dataset.drop};hintLine=null;hintMarks=[];render()};
const rankName=n=>E.ladder[n-1].rank;
let confirmMove=false, ranked=[];
try{
 confirmMove=localStorage.getItem('nihon-shogi-confirm')==='1';
 const saved=JSON.parse(localStorage.getItem('nihon-shogi-ladder')||'[]');
 if(Array.isArray(saved)) ranked=saved.filter(r=>r&&Number.isInteger(r.level)&&E.ladder[r.level-1]&&[0,.5,1].includes(r.score)).slice(-30);
}catch{}
// Older builds excluded assisted games. Reconcile retained results once by game ID.
function reconcileResults(){
 const seen=new Map(), minimum={};
 const before=JSON.stringify(stats);
 for(const g of [...archive,game]){
  if(!g?.started||!g.result||!g.moves?.length||g.practice||g.base||g.mode!=='ai'||!E.ladder[g.level-1]||
     ![1,-1,0].includes(g.result.winner)||![1,-1].includes(g.human))continue;
  if(!seen.has(g.started)||g.counted)seen.set(g.started,g);
 }
 for(const g of seen.values()){
  const field=g.result.winner===0?'draw':g.result.winner===g.human?'win':'lose';
  const row=stats[g.level]??={win:0,lose:0,draw:0};
  if(!g.counted)row[field]++;
  const floor=minimum[g.level]??={win:0,lose:0,draw:0};
  row[field]=Math.max(row[field],++floor[field]);
 }
 const changed=[...archive,game].filter(g=>g?.result&&!g.counted&&seen.has(g.started));
 if(!changed.length&&before===JSON.stringify(stats))return;
 for(const g of changed)g.counted=true;
 try{
  localStorage.setItem('nihon-shogi-stats',JSON.stringify(stats));
  localStorage.setItem('nihon-shogi-archive',JSON.stringify(archive));
  if(changed.includes(game))localStorage.setItem('nihon-shogi-game',JSON.stringify(ShogiSession.compact(game)));
 }catch{storageOkay=false}
}
reconcileResults();
function totalGames(){return Object.values(stats).reduce((a,s)=>a+s.win+s.lose+s.draw,0)}
function statsSummary(){
 const all=Object.values(stats).reduce((a,s)=>({win:a.win+s.win,lose:a.lose+s.lose,draw:a.draw+s.draw}),{win:0,lose:0,draw:0});
 const total=all.win+all.lose+all.draw;
 const rw=ranked.filter(r=>r.score===1).length,rl=ranked.filter(r=>r.score===0).length,rd=ranked.length-rw-rl;
 return {all,total,rTotal:ranked.length,rw,rl,rd,rate:total?Math.round(100*all.win/total)+'%':'データ不足',rRate:ranked.length?Math.round(100*rw/ranked.length)+'%':'データ不足'};
}
function standing(rows){
 if(!rows.length)return 'データ不足（未対局）';
 const wins=rows.filter(r=>r.score===1);
 if(!wins.length)return '暫定（初勝利から推定）';
 // Smoothed logistic fit: one virtual draw at the strongest level defeated.
 const high=Math.max(...wins.map(r=>E.lv(r.level)));
 let lo=1,hi=high;
 for(let i=0;i<18;i++){
   const x=(lo+hi)/2,expected=l=>1/(1+Math.exp((l-x)/1.3));
   const delta=rows.reduce((a,r,i)=>a+Math.pow(.96,rows.length-1-i)*(r.score-expected(E.lv(r.level))),.5-expected(high));
   if(delta>0)lo=x;else hi=x;
 }
 return rankName(E.orderIds[Math.min(Math.round((lo+hi)/2),badges.best+1)-1])+(rows.length<5?'（暫定）':'');
}
// Use ordinal strength, never the legacy storage id, for promotion thresholds.
const badgeName=n=>n?rankName(E.orderIds[n-1]):'未認定';
const required=n=>n<=5?2:n<=15?3:n<=20?4:n<=23?5:6;
const marks=a=>a.filter(x=>x===1).length;
function advance(log,row){
 const next=log.best+1;
 for(let n=1;n<=Math.min(next,E.lv(row.level));n++){
  const k=required(n),a=log.games[n-1];
  a.push(row.score);if(a.length>2*k-1)a.shift();
  if(n===next&&row.score===1&&marks(a)>=k)log.best=n;
 }
 return log;
}
function loadBadges(){
 try{
  const s=JSON.parse(localStorage.getItem('nihon-shogi-promotion'));
  if(Number.isInteger(s?.best)&&s.best>=0&&s.best<=E.orderIds.length&&Array.isArray(s.games)&&s.games.length===E.orderIds.length&&s.games.every((a,i)=>Array.isArray(a)&&a.length<2*required(i+1)&&a.every(x=>[0,.5,1].includes(x))))return s;
  if(Number.isInteger(s?.best)&&s.best>=0&&s.best<=22&&Array.isArray(s.games)&&s.games.length===22){
   return {best:s.best?s.best+5:0,games:[[],[],[],[],[],...s.games.map(a=>Array.isArray(a)?a.filter(x=>[0,.5,1].includes(x)):[])]};
  }
 }catch{}
 return ranked.reduce(advance,{best:0,games:E.orderIds.map(()=>[])});
}
const badges=loadBadges();
function target(n=badges.best+1){
 const a=badges.games[n-1],k=required(n),limit=2*k-1;
 if(!a)return '七段達成 ・ 最高段位';
 let need=0,trial=a.slice();
 while(!need||marks(trial)<k){need++;trial=[...trial,1].slice(-limit)}
 return badgeName(n)+'以上にあと'+need+(need>1?'連勝':'勝');
}
function road(){
 const n=badges.best+1,a=badges.games[n-1],k=required(n);
 return '<div class="rankRoad"><b>認定 '+badgeName(badges.best)+'</b><span>'+target()+'</span>'+
 (a?'<progress value="'+marks(a)+'" max="'+k+'"></progress><small>対象の直近'+(2*k-1)+'局で '+marks(a)+' / '+k+'勝　'+a.map(v=>v===1?'○':v?'△':'●').join(' ')+'</small>':'')+'</div>';
}
function rankDetails(){
 const list=E.ordered.map(({id,rank},i)=>{
  const n=i+1,k=required(n),rows=ranked.filter(r=>r.level===id),w=rows.filter(r=>r.score===1).length,l=rows.filter(r=>!r.score).length;
  return '<tr'+(n===badges.best+1?' class="nextGrade"':'')+'><td>'+rank+'</td><td>'+(rows.length?w+'勝'+l+'敗'+(rows.length-w-l? (rows.length-w-l)+'分':''):'データ不足')+'</td><td>'+(rows.length?Math.round(100*w/rows.length)+'%':'データ不足')+'</td><td>'+(n<=badges.best?'達成':marks(badges.games[i])+'/'+k+'勝')+'</td></tr>';
 }).join('');
 return '<p class="muted">認定は同じ級段以上への勝利を合算。連勝は最短の目安で、途中で負けても期間内の勝ちは残ります。一度に上がるのは1段階まで。降級はありません。○勝ち ●負け △引き分け</p>'+
 '<p>20〜16級　直近3局で2勝<br>15〜6級　直近5局で3勝<br>5〜1級　直近7局で4勝<br>初〜三段　直近9局で5勝<br>四〜七段　直近11局で6勝</p>'+
 '<p class="muted">通常のAI戦で挑戦。練習や助言の利用、途中の段級位変更は対象外です。</p>'+
 '<details class="rankHistory"><summary>相手別の勝率と全'+E.ordered.length+'段階の進み具合</summary><p>成績・勝率は推定対象の直近30局から、各相手のみを集計。認定欄には格上戦も含みます。</p><table class="statstable"><thead><tr><th>相手</th><th>成績</th><th>勝率</th><th>認定</th></tr></thead><tbody>'+list+'</tbody></table></details>';
}
function rankCard(){
 const high=Math.max(0,...ranked.filter(r=>r.score===1).map(r=>E.lv(r.level)));
 const st=statsSummary();
 const same=st.rTotal===st.total;
 return `<section class="rankCard"><small>ゲーム内の推定棋力</small><strong>${standing(ranked)}</strong>
 <span>推定対象 ${st.rTotal}局${same?'':' ／ 対局累計 '+st.total+'局'}（勝率 ${st.rRate}）　最高勝利 ${high?rankName(E.orderIds[high-1]):'なし'}</span>${road()}</section>`;
}
function rankedHistory(){
 if(!ranked.length)return '';
 const recent=ranked.slice().reverse();
 return `<details class="rankHistory"><summary>推定に使った対局（${recent.length}局）</summary>
 ${recent.map((r,i)=>`<div><span>${i===0?'直近':i+'局前'}</span><span>${rankName(r.level)}</span><b>${r.score===1?'勝ち':r.score===0?'負け':'引き分け'}</b></div>`).join('')}</details>`;
}
function countRank(winner){
 if(!game.rated||game.unrated||!game.moves.length)return;
 const prevBest=badges.best;
 const row={level:game.level,score:winner===0?.5:winner===game.human?1:0};
 try{row.detail=Plus.record(game)}catch(error){console.warn('棋風記録を取得できません',error)}
 ranked.push(row);
 advance(badges,ranked[ranked.length-1]);
 if(badges.best>prevBest)toast('昇級！ '+badgeName(badges.best)+' になりました！');
 ranked=ranked.slice(-30);Salon.unlock(true);
 try{localStorage.setItem('nihon-shogi-promotion',JSON.stringify(badges))}catch{toast('認定を保存できませんでした')}
 try{localStorage.setItem('nihon-shogi-ladder',JSON.stringify(ranked))}catch{toast('推定棋力を保存できませんでした')}
}
function requestMove(m){if(lesson?.kind==='trial')return RecordReview.play(m);if(Plus.restrict(m))return;
 if(!confirmMove||lesson)return makeMove(m);
 const s=game.state;
 if(mobileChoice((m.from<0?'持ち駒':coord(m.from))+' → '+notation(s,m),[
   ['選び直す',()=>{selected=null;render()}],
   ['指す',()=>{if(playable()&&game.state===s)makeMove(m)}]
 ]))return;
 modal('この手を指しますか？',`<div class="rankCard"><small>${(s.turn===1?'先手':'後手')}　${m.from<0?'持ち駒から':coord(m.from)+'から'}</small><strong>${notation(s,m)}</strong><span>${s.b[m.to]?fullNames[E.type(s.b[m.to])]+'を取ります':''}</span></div><div class="choicegrid"><button class="outline" id="reselect">選び直す</button><button class="primary" id="commitMove">指す</button></div>`);
 $('reselect').onclick=()=>{$('modal').close();selected=null;render()};
 $('commitMove').onclick=()=>{$('modal').close();if(playable()&&game.state===s)makeMove(m)};
}
function setupControls(){
 const indicator=document.createElement('p');
 indicator.id='rankingStatus';
 $('guidance').after(indicator);
 const button=document.createElement('button');
 button.id='confirmMode';
 $('undo').after(button);
 function refresh(){
   button.textContent=confirmMove?'確認 ON':'確認 OFF';
   button.setAttribute('aria-pressed',String(confirmMove));
   button.title='着手前に指し手を確認';
 }
 button.onclick=()=>{
   clearChoice();confirmMove=!confirmMove;refresh();
   try{localStorage.setItem('nihon-shogi-confirm',confirmMove?'1':'0')}catch{}
   toast(confirmMove?'指す前に確認します':'移動先を押すとすぐ指します');
 };
 refresh();
}
function clickCell(i){
 if(!lesson&&!pausedGame&&!game.result&&review===game.moves.length&&!autoplay&&
   (game.mode==='human'||game.state.turn===game.human)&&game.state.b[i]&&E.side(game.state.b[i])===game.state.turn)returnGame();
 if(Plus.block(i))return;if(!canSelectPiece())return;const s=display();if(selected){let ms=legal.filter(m=>m.to===i&&(selected.from<0?m.from<0&&m.drop===selected.drop:m.from===selected.from));if(ms.length){if(ms.length===2){
 if(mobileChoice(coord(i)+' '+E.names[E.type(s.b[selected.from])],[
   ['戻る',()=>{selected=null;render()}],
   ['成らない',()=>requestMove(ms.find(m=>!m.promote))],
   ['成る',()=>requestMove(ms.find(m=>m.promote))]
 ]))return;
 modal('駒を成りますか？',`<p class="fulltext">成ると、${pieceHelp[E.type(s.b[selected.from])+8]}になります。</p><div class="choicegrid promotionchoices"><button class="primary" id="promoteYes">${pieceHTML(s.b[selected.from]+s.turn*8,true)}<strong>成る</strong></button><button class="outline" id="promoteNo">${pieceHTML(s.b[selected.from],true)}<strong>成らない</strong></button></div><button class="outline full" id="promoteCancel">選び直す（やめる）</button>`);$('promoteYes').onclick=()=>{$('modal').close();requestMove(ms.find(m=>m.promote))};$('promoteNo').onclick=()=>{$('modal').close();requestMove(ms.find(m=>!m.promote))};$('promoteCancel').onclick=()=>{$('modal').close();selected=null;render()}}else requestMove(ms[0]);return}}selected=s.b[i]&&E.side(s.b[i])===s.turn&&selected?.from!==i?{from:i}:null;hintLine=null;hintMarks=[];render()}
// Presentation is independent of the saved position and engine timing.
const musicGroups=[
 ['和の調べ',[[1,'春の庭（和楽器）'],[4,'小径（三味線）'],[5,'宵の霧（竹笛）'],[6,'祭り日和（和太鼓）']]],
 ['静かな時間',[[2,'月明かり（ピアノ）'],[7,'朝露（ギター）'],[8,'星空（オルゴール）'],[9,'深海（アンビエント）']]],
 ['軽快なリズム',[[3,'午後の喫茶（ジャズ）'],[10,'潮風（ボサノバ）'],[11,'街角（スウィング）'],[12,'勝負の刻（弦楽）']]]
];
const extrasKey='hiyori-options-v1';
let extras={favorites:[],play:'one',link:false,wood:'honey',easy:false,big:false,eco:false,sets:[],days:[],opponents:{}};
try{Object.assign(extras,JSON.parse(localStorage.getItem(extrasKey)||'{}'))}catch{}
const keepExtras=()=>{try{localStorage.setItem(extrasKey,JSON.stringify(extras))}catch{toast('設定を保存できませんでした')}};
const tracks=musicGroups.flatMap(x=>x[1]);
let playingId=0;
function roomAudio(){
 const key=document.body.dataset.theme||'wood';
 if(/sea|garden4$|view[678]$|view10$|view11$|coral/.test(key))return [10,32];
 if(/garden[027]$|view[134]$|snow|bamboo|moon/.test(key))return [5,12];
 if(/stars|neon|orbit|aurora|garden5|view9/.test(key))return [9,0];
 if(/sakura|plum|garden3|view0$/.test(key))return [1,15];
 return [['stone','wood'].includes(key)?7:4,0];
}
function pickMusic(){
 if(!fx.music)return 0;
 if(extras.link)return roomAudio()[0];
 if(extras.play==='stars'&&extras.favorites.length&&!extras.favorites.includes(playingId))return extras.favorites.includes(fx.music)?fx.music:extras.favorites[0];
 return playingId||fx.music;
}
function advanceTrack(id){
 const pool=extras.play==='stars'&&extras.favorites.length?extras.favorites:tracks.map(x=>x[0]);
 const next=pool.filter(n=>n!==id);
 playingId=extras.play==='random'&&next.length?next[Math.floor(Math.random()*next.length)]:pool[(pool.indexOf(id)+1)%pool.length];
 syncMusic();
}
let audioStamp='';
function musicControls(){
 const stamp=[fx.music,playingId,fx.brook,extras.play,extras.link,extras.favorites.join(','),document.body.dataset.theme].join('/');
 if(stamp===audioStamp)return;
 audioStamp=stamp;
 const selected=fx.music,active=pickMusic();
 $('listenMode').value=extras.play;
 $('roomLink').checked=extras.link;
 $('listenMode').disabled=extras.link;
 $('starTrack').disabled=!selected;
 $('starTrack').textContent=extras.favorites.includes(selected)?'★ お気に入りから外す':'☆ お気に入りに追加';
 $('favoriteList').textContent='お気に入り '+extras.favorites.length+'曲　'+extras.favorites.map(n=>tracks.find(t=>t[0]===n)?.[1].split('（')[0]).join('・');
 $('playingTitle').textContent=!selected?'BGMはオフです':(extras.link?'背景に合わせて選曲　':'選曲　')+tracks.find(t=>t[0]===active)?.[1];
 $('brook').disabled=extras.link;
 $('brookValue').textContent=extras.link?roomAudio()[1]+'%':fx.brook?fx.brook+'%':'OFF';
}
function seasonPaint(){
 const room=document.querySelector('.room'),mode=extras.season||'off';
 room.querySelector('.seasonLab')?.remove();
 if(mode==='off'||extras.eco||matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('plus-reduce'))return;
 const layer=document.createElement('div');
 layer.className='seasonLab '+mode;layer.setAttribute('aria-hidden','true');
 for(let i=0;i<16;i++){
  const a=document.createElement('i');
  a.style.cssText='left:'+((i*37)%98)+'%;animation-delay:-'+(i*1.73)+'s;animation-duration:'+(9+i%8)+'s';
  layer.append(a)
 }
 room.append(layer)
}
function look(){
 document.body.dataset.material=extras.material||'wood';
 document.body.dataset.script=extras.script||'mincho';
 document.body.dataset.form=extras.form||'normal';
 seasonPaint();
 document.body.dataset.grain=extras.wood;
 for(const k of ['easy','big','eco'])document.body.classList.toggle('hy-'+k,!!extras[k]);
}
function quickGuide(){
 const check=(id,label,on)=>'<label>'+label+'<input type="checkbox" id="'+id+'" '+(on?'checked':'')+'></label>';
 modal('かんたん設定',`<div class="hy"><h3>見やすさと操作</h3>
 ${check('easyHy','かんたんモード',extras.easy)}
 <small>駒を一文字にして、動ける方向を表示します。</small>
 ${check('bigHy','説明とボタンの文字を大きく',extras.big)}
 ${check('ecoHy','省電力モード',extras.eco)}
 <small>飾りの動きや光の演出を抑えます。</small>
 <h3>対局の補助</h3>
 ${check('riskLab','相手の利きを赤い印で表示',extras.risk)}
 <small>手番から見た相手の利きです。駒を動かす前の目安です。</small>
 ${check('stepsLab','段階ヒントを使う',extras.steps!==false)}
 <h3>盤と駒</h3>
 <label>季節の演出<select id="seasonLab"><option value="off">オフ</option><option value="spring">舞う桜</option><option value="fire">蛍</option><option value="autumn">紅葉</option><option value="winter">雪</option></select></label>
 <small>省電力・動きを減らす設定では停止します。</small>
 <label>駒の材質<select id="materialLab"><option value="wood">木目</option><option value="ivory">白磁</option><option value="black">黒漆・金文字</option></select></label>
 <label>駒の形<select id="formLab"><option value="normal">標準</option><option value="wide">幅広</option><option value="slim">細身</option></select></label>
 <label>書体<select id="scriptLab"><option value="mincho">明朝</option><option value="gothic">ゴシック</option><option value="brush">楷書風</option></select></label><label>盤の色<select id="grainHy"><option value="honey">榧・飴色</option><option value="pale">白木</option><option value="deep">深い琥珀</option><option value="classic">従来の盤</option></select></label>
 <label>駒の文字<select id="pieceHy"><option value="full">標準</option><option value="simple">大きな一文字</option></select></label>
 <button id="goRoomHy" class="outline full">対局室の背景を選ぶ</button>
 <button id="goSoundHy" class="outline full">サウンド・読み上げ</button>
 <h3>着せ替えセット</h3><small>今の盤・駒・対局室・音をまとめて保存できます。</small>
 ${[0,1,2].map(i=>'<div class="hySet"><button data-load="'+i+'" '+(extras.sets[i]?'':'disabled')+'>'+(i+1)+'　'+esc(extras.sets[i]?.name||'未保存')+'</button><button data-store="'+i+'">'+(extras.sets[i]?'上書き':'保存')+'</button></div>').join('')}
 <h3>最初の一手</h3><p>① 自分の歩を１枚タップ<br>② 光ったマスをタップ<br>③ 相手の番が終わったら次の一手へ</p><p>駒を取り消すには同じ駒をもう一度タップ。迷ったら「ヒント」を使えます。</p>
 <button class="primary full" id="doneHy">閉じる</button></div>`);
 for(const key of ['season','material','form','script']){
   const input=$(key+'Lab');input.value=extras[key]||input.options[0].value;
   input.onchange=()=>{extras[key]=input.value;look();keepExtras()}
 }
 for(const key of ['risk','steps'])$(key+'Lab').onchange=e=>{extras[key]=e.target.checked;keepExtras();render()};
 $('grainHy').value=extras.wood;$('pieceHy').value=pieceStyle;
 $('grainHy').onchange=e=>{extras.wood=e.target.value;look();keepExtras()};
 $('pieceHy').onchange=e=>{if(e.target.value==='full'&&extras.easy){extras.easy=false;$('easyHy').checked=false;look();keepExtras()}applyPieceStyle(e.target.value)};
 for(const k of ['easy','big','eco'])$(k+'Hy').onchange=e=>{
  extras[k]=e.target.checked;
  if(k==='easy'){
   if(extras.easy)extras.oldPiece=pieceStyle;
   applyPieceStyle(extras.easy?'simple':extras.oldPiece||'full');$('pieceHy').value=pieceStyle;
  }
  look();keepExtras();
 };
 $('doneHy').onclick=()=>$('modal').close();
 $('goRoomHy').onclick=()=>{$('modal').close();$('stageButton').click()};
 $('goSoundHy').onclick=()=>{
  $('modal').close();
  if($('lobby').hidden){if($('detailsDrawer').open)$('detailsDrawer').close();$('fxShortcut').click()}
  else{$('quickSettings')?.click();$('soundMe')?.click()}
 };
 document.querySelectorAll('[data-store]').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.store;
  if(extras.sets[i]&&b.textContent!=='確定'){b.textContent='確定';return}
  const {voice,speaker,voiceVolume,volume,music,musicVolume,brook,wood}=fx;
  extras.sets[i]={appearance:{season:extras.season||'off',material:extras.material||'wood',script:extras.script||'mincho',form:extras.form||'normal'},theme:document.body.dataset.theme,name:$('roomLabel').textContent,grain:extras.wood,pieceStyle,sound,play:extras.play,link:extras.link,options:{voice,speaker,voiceVolume,volume,music,musicVolume,brook,wood}};
  keepExtras();quickGuide();toast('セットを保存しました')
 });
 document.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{
  const v=extras.sets[+b.dataset.load];if(!v)return;
  Object.assign(extras,v.appearance||{});extras.wood=v.grain;extras.link=v.link;extras.play=v.play;
  stopMusic();Object.assign(fx,v.options);playingId=0;musicError=0;
  Salon.apply(v.theme);applyPieceStyle(v.pieceStyle);look();keepExtras();
  if(sound!==v.sound)$('sound').click();
  $('fxPanel').dispatchEvent(new Event('hy-sync'));$('modal').close();toast('セットを適用しました')
 });
}
function noteFinish(){
 if(game.practice||!game.moves.length)return;
 const now=new Date(),day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
 extras.days=[...new Set([...extras.days,day])].slice(-400);
 if(streakHy()>=3)extras.threeDays=true;
 if(game.mode==='ai'&&game.result.winner===game.human)extras.firstWin=true;
 if(game.mode==='ai'){
  const counts=extras.opponents[game.level]||{};
  const seen=new Set();
  for(let i=0;i<Math.min(55,game.moves.length);i++){
   if(game.states[i].turn===game.human)continue;
   for(const k of Scroll.detect(E,game.states[i],game.states[i+1],game.moves[i],game.moves.slice(0,i+1),game.states[i-1]).keys())
    if([1,2,3].includes(Scroll.lookup.get(k)?.group))seen.add(k)
  }
  for(const k of seen)counts[k]=(counts[k]||0)+1;
  extras.opponents[game.level]=counts;
 }
 keepExtras()
}
function streakHy(){
 const d=new Date(),day=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 let end=extras.days.at(-1),n=0;
 if(day-end<=1)while(extras.days.includes(end-n))n++;
 return n;
}
function growth(){
 const data=ranked.map((r,i)=>{const name=standing(ranked.slice(0,i+1));return E.ordered.findIndex(p=>name.split('（')[0]===p.rank)+1}).filter(Boolean);
 const low=Math.min(...data),high=Math.max(...data);
 const points=data.map((v,i)=>[10+i*280/Math.max(data.length-1,1),high===low?53:92-(v-low)*80/(high-low)]);
 const styles=new Map();
 for(const r of ranked){const t=r.detail?.type;if(!t||t==='未分類')continue;const a=styles.get(t)||[0,0];a[0]+=Number(r.score===1);a[1]++;styles.set(t,a)}
 const sorted=[...styles].sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]);
 const suggest=sorted.find(([,a])=>a[1]>=3&&a[0]/a[1]<.5);
 const wins=ranked.filter(r=>r.score===1).length;
 return `<section class="hy"><h3>棋力の推移</h3><small>直近の推定対象 ${ranked.length} 局から再計算。初勝利以降の目安です。</small>
 ${points.length?`<svg viewBox="0 0 300 106" role="img" aria-label="最低${badgeName(low)}、最高${badgeName(high)}"><path stroke="#46645a" d="M0 12H300M0 53H300M0 92H300"/><polyline fill="none" stroke="#ffd584" stroke-width="3" points="${points.map(p=>p.join(',')).join(' ')}"/>${points.map(([x,y])=>'<circle fill="#a2ebcc" cx="'+x+'" cy="'+y+'" r="3.5"/>').join('')}</svg>開始 ${badgeName(data[0])}　現在 ${badgeName(data.at(-1))}　最高 ${badgeName(high)}`:'<p>対象のAI対局で初勝利すると表示されます。</p>'}
 <h3>自分の戦法別勝率</h3>${sorted.map(([t,[w,n]])=>'<p>'+esc(t)+'　'+w+'勝 / '+n+'局　'+Math.round(100*w/n)+'%</p>').join('')||'戦法を判定できた対局がまだありません。'}
 ${suggest?'<p>復習候補　'+esc(suggest[0])+'（3局以上で勝率50%未満）</p>':''}
 <h3>勲章　・　連続対局 ${streakHy()} 日</h3><small>連続日数は更新後に指し終えた日を集計</small>
 <div class="hyMedals">${[['初勝利',extras.firstWin||wins>0||Object.values(stats).some(r=>r.win>0)],['三日連続',extras.threeDays||streakHy()>=3],['詰将棋十問',new Set(puzzleDefs.filter(c=>solvedProblems[c[0]]).map(c=>c[0])).size>=10]].map(([name,on])=>'<span class="'+(on?'won':'')+'">'+(on?'★ ':'☆ ')+name+'</span>').join('')}</div></section>`
}

const fx = {music:0,musicVolume:35,wood:true,brook:0,speaker:'male',voice:true,voiceVolume:65,cutin:true,enabled:true, level:1, volume:55};
try {
  const saved = JSON.parse(localStorage.getItem('nihon-shogi-fx') || '{}');
  if(musicGroups.some(([,tracks])=>tracks.some(([id])=>id===saved.music)))fx.music=saved.music;
  if(Number.isInteger(saved.musicVolume))fx.musicVolume=Math.min(100,Math.max(0,saved.musicVolume));
  if(typeof saved.wood==='boolean')fx.wood=saved.wood;
  if(Number.isInteger(saved.brook))fx.brook=Math.min(100,Math.max(0,saved.brook));
  if(saved.speaker==='female')fx.speaker='female';
  if(typeof saved.voice==='boolean')fx.voice=saved.voice;
  if(Number.isInteger(saved.voiceVolume))fx.voiceVolume=Math.max(0,Math.min(saved.voiceVolume,100));
  if(typeof saved.cutin==="boolean")fx.cutin=saved.cutin;
  if (typeof saved.enabled === 'boolean') fx.enabled=saved.enabled;
  if ([0,1,2].includes(saved.level)) fx.level=saved.level;
  if (Number.isInteger(saved.volume)) fx.volume=Math.min(100,Math.max(0,saved.volume));
} catch {}
let audioContext, master, previewBus;
function unlockAudio(){
  try {
    if(!audioContext || audioContext.state==='closed'){
      audioContext=new (window.AudioContext||window.webkitAudioContext)();
      master=audioContext.createGain();
      previewBus=audioContext.createGain();
      const comp=audioContext.createDynamicsCompressor();
      comp.threshold.value=-14;comp.knee.value=12;comp.ratio.value=8;comp.attack.value=0.003;comp.release.value=0.15;
      comp.connect(audioContext.destination);
      for(const bus of [master,previewBus]){bus.gain.value=0;bus.connect(comp)}
    }
    if(audioContext.state!=='running') audioContext.resume().catch(()=>{});
    return audioContext;
  } catch { return null }
}
// Samples are bundled with the game. No network service or microphone.
let woodBuffer,woodRequest,waterBuffer,waterRequest,waterSource,waterGain,lastWood=0;
async function decodeLocal(ctx,path){
  const response=await fetch('assets/'+path);
  if(!response.ok && response.status!==0)throw Error(path);
  return ctx.decodeAudioData(await response.arrayBuffer());
}
function prepareWood(ctx){
  if(!woodRequest)woodRequest=decodeLocal(ctx,'koma.wav').then(b=>woodBuffer=b).catch(()=>{woodRequest=null});
  return woodRequest;
}
function playWood(ctx,bus,kind,preview){
  const started=performance.now();
  function hit(){
    if(!woodBuffer||(!preview&&!sound)||!fx.volume||performance.now()-started>450)return;
    const now=ctx.currentTime;
    function tap(index,offset,rate,volume){
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=woodBuffer;
      source.playbackRate.value=rate;
      gain.gain.value=volume;
      source.connect(gain).connect(bus);
      source.start(now+offset,index*.28,.265);
    }
    const pitch=.98+Math.random()*.04;
    if(kind==='take')tap(1,0,1.12,.46);
    const index=kind==='drop'?2:kind==='take'?3:(lastWood++%2?3:0);
    tap(index,kind==='take'?.065:0,kind==='drop'?pitch*.9:pitch,.92);
  }
  if(woodBuffer)hit();else prepareWood(ctx).then(hit);
}
let music=null, musicLoading=0, musicError=0;
function stopMusic(){
  if(!music)return;
  music.source.onended=null;
  const now=music.source.context.currentTime;
  music.gain.gain.setTargetAtTime(0,now,.035);
  music.source.stop(now+.2);
  music=null;
}
function syncMusic(){
  const id=pickMusic();
  if($('listenMode'))musicControls();
  const active=id && sound && fx.musicVolume && !document.hidden && $('lobby')?.hidden && !game.result;
  if(music && (!active || music.id!==id))stopMusic();
  const msg=$('musicNote');
  if(msg)msg.textContent=!id?'':!sound?'再生には「対局音の一括切替」をオンにしてください。':!fx.musicVolume?'BGM音量が0%です。':musicError===id?'読み込めませんでした。もう一度選んでください。':active&&!music?'読み込み中…':'';
  if(!active||musicError===id)return;
  const ctx=unlockAudio();
  if(!ctx)return;
  if(music){
    if(music.volume===fx.musicVolume)return;music.volume=fx.musicVolume;
    music.gain.gain.setTargetAtTime(fx.musicVolume*.006,ctx.currentTime,.06);
    return;
  }
  if(musicLoading)return;
  musicLoading=id;
  decodeLocal(ctx,'music'+id+'.mp3').then(buffer=>{
    if(id!==pickMusic() || !sound || !fx.musicVolume || document.hidden || !$('lobby')?.hidden || game.result)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;
    source.loop=extras.link||extras.play==='one';
    source.onended=()=>{if(music?.source===source){music=null;advanceTrack(id)}};
    gain.gain.value=0;
    source.connect(gain).connect(ctx.destination);
    source.start();
    music={id,source,gain};
  }).catch(()=>{musicError=id}).finally(()=>{musicLoading=0;syncMusic()});
}
function syncWater(){
  syncMusic();
  const brookLevel=extras.link?roomAudio()[1]:fx.brook;
  const on=sound && brookLevel && !document.hidden && $('lobby')?.hidden && !game.result;
  if(!on){
    if(waterSource){
      const t=waterSource.context.currentTime;
      waterGain.gain.setTargetAtTime(0,t,.025);
      waterSource.stop(t+.15);
      waterSource=null;
    }
    return;
  }
  const ctx=unlockAudio();
  if(!ctx)return;
  if(!waterBuffer){
    if(!waterRequest)waterRequest=decodeLocal(ctx,'brook.mp3').then(b=>{waterBuffer=b;syncWater()}).catch(()=>{waterRequest=null});
    return;
  }
  if(!waterSource){
    waterSource=ctx.createBufferSource();
    waterSource.buffer=waterBuffer;
    waterSource.loop=true;
    waterGain=ctx.createGain();
    waterGain.gain.value=0;
    waterSource.connect(waterGain).connect(ctx.destination);
    waterSource.start();
  }
  if(waterGain.lastLevel!==brookLevel){waterGain.lastLevel=brookLevel;waterGain.gain.setTargetAtTime(brookLevel*.004,ctx.currentTime,.12)}
}
document.addEventListener('visibilitychange',syncWater);
window.addEventListener('pagehide',()=>{stopMusic();if(waterSource){waterSource.stop();waterSource=null}});
window.addEventListener('pageshow',syncWater);
new MutationObserver(syncWater).observe(document.body,{attributes:true,attributeFilter:['class']});
function playSound(kind='move',cue='',preview=false) {
  if ((!sound && !preview) || !fx.volume) return;
  try {
    const ctx=unlockAudio();
    if(!ctx)return;
    const now=ctx.currentTime, bus=preview?previewBus:master;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime((fx.volume/100)*0.72,now,.005);
    function strike(hz,amp,length,delay=0,end=hz) {
      const osc=ctx.createOscillator(), env=ctx.createGain(), at=now+delay;
      osc.frequency.setValueAtTime(hz,at);
      osc.frequency.exponentialRampToValueAtTime(end,at+length);
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime(amp,at+.003);
      env.gain.exponentialRampToValueAtTime(.0001,at+length);
      osc.connect(env).connect(bus);
      osc.start(at); osc.stop(at+length+.005);
    }
    if(fx.wood)playWood(ctx,bus,kind,preview);else{
    const hit=kind==='take'?.048:0;
    if(hit) strike(1050,.145,.049,0,690);
    const base=kind==='drop'?465:hit?580:660;
    strike(base,.205,.112,hit,base*.72);
    strike(base*2.18,.115,.059,hit,base*2);
    strike(2460,.052,.03,hit,1680);
    }
    const notes={check:[587.33,783.99],mate:[392,587.33,783.99,987.77],castle:[493.88,739.99]};
    notes[cue]?.forEach((hz,i)=>strike(hz,.082,cue==='mate'?.84:.44,.11+i*.112));
  } catch {} // Audio support must never be required to play.
}

// Squares use Japanese file/rank coordinates from the mover's perspective.
const formations=[
  ['穴熊',[[99,8],[98,2],[88,4],[78,5]]],
  ['金矢倉',[[88,8],[78,5],[67,5],[77,4]]],
  ['美濃囲い',[[28,8],[38,4],[49,5],[58,5]]],
  ['船囲い',[[68,8],[79,4],[69,5],[58,5]]],
  ['船囲い',[[78,8],[79,4],[69,5],[58,5]]]
];
function detectCastle(b,side) {
  for(const [name,shape] of formations) for(const mirror of [false,true]) {
    const cells=shape.map(([sq])=>{
      const file=Math.floor(sq/10), i=(sq%10-1)*9+(mirror?file-1:9-file);
      return side===1?i:80-i;
    });
    if(cells.every((i,k)=>b[i]===side*shape[k][1])) return {name:mirror&&name==='美濃囲い'?'左美濃':name,cells};
  }
}
function occasion(before,s,m,mate) {
  const side=-s.turn, check=E.check(s), king=s.b.indexOf(8*s.turn);
  if(mate) return {name:'詰み',cue:'mate',cells:[king]};
  const targets=E.targets(s.b,m.to).filter(i=>s.b[i]*side<0 && E.type(s.b[i])>=4);
  if(check) return {name:targets.includes(king)&&targets.some(i=>E.base(E.type(s.b[i]))===7)?'王手飛車取り':'王手',cue:'check',cells:[king]};
  const built=detectCastle(s.b,side);
  if(built && !detectCastle(before.b,side)) return {...built,cue:'castle'};
  if(targets.length>=2 && !E.legal(s).some(reply=>reply.to===m.to)) return {name:'両取り',cells:targets};
  return {cells:[]};
}
function burst(dest,kind,level,delay){if(extras.eco)return;
  if(!level || (kind==='move' && level<2))return;
  const count=level===2?12:6;
  for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count, d=(kind==='take'?85:56)*(i%2?.72:1);
    const fleck=document.createElement('i');
    fleck.setAttribute('aria-hidden','true');
    fleck.style.cssText='position:absolute;pointer-events:none;top:48%;left:48%;z-index:6;width:7%;height:12%;background:#fff5bd;box-shadow:0 0 4px #f4a524;border-radius:50%;opacity:0';
    dest.append(fleck);
    fleck.animate([{opacity:0},{opacity:1,offset:.15},{opacity:0,transform:'translate('+Math.cos(a)*d*14+'%,'+Math.sin(a)*d*8+'%) rotate(150deg)'}],{duration:level===2?460:300,delay,easing:'ease-out'}).onfinish=()=>fleck.remove();
  }
}
function cutin(name,preview,reduced){
 if(!preview&&(!fx.enabled||!fx.cutin))return;
 const item=Scroll.lookup.get(name);
 if(item)Scroll.play(item,preview?$('sceneBoard'):$('board').parentElement,false,preview?1550:0,reduced);
}
function markMove(before,s,m,mate=false) {
  clearTimeout($('moveSeal').hideTimer);
  $("moveSeal").hidden=true;
  const kind=m.from<0?'drop':before.b[m.to]?'take':'move';
  const event=Scroll.collect(before,s,m,occasion(before,s,m,mate));
  Scroll.threat(s,m);
  playSound(kind,event.cue);
  Voices.say(event.name);
  if(!fx.enabled||lesson?.kind==='puzzle') return;
  queueMicrotask(()=>{
    if(display()!==s || !fx.enabled) return;
    const cell=i=>$('board').querySelector('[data-i="'+i+'"]');
    animateMove(cell,m,kind,event,(s.turn===-1?'先手':'後手')+'　'+event.name);
  });
}
function animateMove(cell,m,kind,event,label,seal){
    const dest=cell(m.to), piece=dest?.querySelector('.piece');
    if(!piece) return;
    const reduced=extras.eco||document.body.classList.contains('plus-reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const level=fx.level, duration=[110,170,224][level];
    if(!reduced && piece.animate) {
      dest.style.zIndex='5';
      setTimeout(()=>dest.style.zIndex='',duration);
      const rect=dest.getBoundingClientRect(), from=cell(m.from)?.getBoundingClientRect();
      const x=from?from.left-rect.left:0, y=from?from.top-rect.top:-rect.height*.58;
      piece.animate([{translate:x+'px '+y+'px',scale:from?'1':'1.27'},{translate:'0 0',scale:'.95',offset:.84},{scale:'1'}],{duration,easing:'ease-out'});
      function glow(el,color,delay,ms) {
        el?.animate([{boxShadow:'inset 0 0 0 0 transparent'},{boxShadow:'inset 0 0 '+[8,16,26][level]+'px 3px '+color,offset:.22},{boxShadow:'inset 0 0 0 0 transparent'}],{duration:ms,delay});
      }
      burst(dest,kind,level,duration*.65);
      glow(dest,kind==='take'?'#ff8531':'#ffdf79',duration*.55,duration*2.3);
      event.cells.forEach((i,k)=>glow(cell(i),event.cue==='castle'?'#ffda79':'#ff5031',duration+k*65,820));
    }
    if(event.cue==='castle'&&fx.cutin&&!seal&&event.cells){
     event.cells.forEach(i=>{const b=cell(i);if(!b)return;b.classList.add('castleP');setTimeout(()=>b.classList.remove('castleP'),2000)})
    }
    if(event.name&&(seal||fx.cutin)){showSeal(label,event.cue,reduced,seal);cutin(event.name,!!seal,reduced)}
}
function showSeal(label,cue,reduced,seal=$('moveSeal')) {

  seal.textContent=label;
  seal.hidden=false;
  seal.dataset.alert=cue==='check'||cue==='mate'?'yes':'no';
  clearTimeout(seal.hideTimer);
  if(!reduced && seal.animate) seal.animate([{opacity:0,scale:['1','1.09','1.24'][fx.level]},{opacity:1,scale:'1'}],{duration:210});
  seal.hideTimer=setTimeout(()=>seal.hidden=true,1650);
}
function setupEffects(){
  const style=document.createElement('style');
  style.textContent=`
  #board .cell.justmoved .piece{animation:none!important}
  #fxPanel{min-width:0;padding:8px 14px;color:#f2e3c3}
  #fxPanel button{color:#e9d6b0;border:1px solid #756549;background:#23271f}
  #fxPanel button:disabled{opacity:.5}
  #fxPanel button[aria-pressed=true]{border-color:#ebbc6f}
  #fxPanel summary::marker{color:#e4bb78}
  #fxPanel[open]{padding-bottom:14px}
  #fxPanel [hidden]{display:none}
  #fxPanel .fxRow{margin:4px 0}

  
  #fxPanel summary{cursor:pointer;line-height:44px;font-weight:600}
  #fxPanel :is(#pickFemale,#pickMale){flex:1;min-height:46px;border-radius:10px}#fxPanel :is(#pickFemale,#pickMale)[aria-pressed=true]{background:#f5ce87;color:#241907;font-weight:bold}
  #fxPanel label,#fxPanel .fxRow{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;font-size:14px}
  #fxPanel input{accent-color:#af7025;min-width:0}
  #fxPanel input[type=checkbox]{width:22px;height:22px}
  #fxPanel input[type=range]{flex:1;height:46px;width:70px;touch-action:pan-y;cursor:pointer;margin:0}
  #fxShortcut{min-height:44px;padding:5px 10px;color:#ffdfa1;border-color:#997c49;white-space:nowrap}
  @media(max-width:760px){.headingactions{flex-wrap:wrap}.headingactions #focusMode{display:none}.headingactions #openDetails,.headingactions #newGame{min-height:44px}}
  @media(max-width:390px){.headingactions #openDetails,.headingactions #newGame,#fxShortcut{padding:4px 6px;font-size:13px}}
  #fxPanel .fxNote{font-size:13px;line-height:1.6;color:#d7ceba;margin:6px 0}
  #fxPanel #demoStart{background:#e9ca8c;color:#251c12;font-weight:600}
  #fxPanel #fxAsk{width:100%;color:#ffdfa1}
  #fxStage{display:flex;align-items:center;justify-content:center;gap:12px;background:#151e18;min-height:78px;border-radius:8px;overflow:hidden;margin:6px 0}
  #fxTile{position:relative;display:grid;place-items:center;background:#dbaf6d;width:52px;height:55px;border:1px solid #9c713f}
  #fxTile .piece{width:88%;height:92%;font-size:18px;color:#25160e}
  #demoSeal{font:bold 17px serif;letter-spacing:.06em;padding:8px 10px;background:#261a13;color:#ffe3a0;border:1px solid #e4b870;border-radius:5px}
  #demoSeal[data-alert=yes]{background:#842b1c;color:#fff5d9}
  #fxPanel button{flex:1;min-height:44px;padding:4px;border-radius:8px;font-size:14px}
  #fxPanel button[aria-pressed=true]{background:#70401f;color:#fff4cf}
  #fxPanel output{min-width:42px;text-align:right}
  #moveSeal{position:fixed;pointer-events:none;z-index:99;left:50%;transform:translateX(-50%);top:max(8px,env(safe-area-inset-top));background:#261a13f5;color:#ffe3a0;border:1px solid #e4b870;padding:10px 22px;font:bold 18px serif;letter-spacing:.12em;border-radius:5px;box-shadow:0 4px 18px #29140044;white-space:nowrap}
  #moveSeal[data-alert=yes]{background:#842b1c;color:#fff5d9}
  `;
  document.head.append(style);
  document.body.insertAdjacentHTML('beforeend','<div hidden role="status" id="moveSeal"></div>');
  $('openDetails').insertAdjacentHTML('afterend','<button class="outline" id="fxShortcut" aria-controls="fxPanel">サウンド</button>');
  $('fxShortcut').onclick=()=>{
    $('fxPanel').open=true;
    if(matchMedia('(max-width:760px)').matches){
      $('openDetails').click();
      $('detailsDrawer').scrollTop=0;
    }else{
      if(focusMode)setFocus(false);
      $('studySidebar').scrollTop=0;
      $('fxPanel').scrollIntoView({block:'nearest'});
    }
    $('fxPanel').querySelector('summary').focus({preventScroll:true});
  };
  $('studySidebar').prepend(Object.assign(document.createElement('details'),{
    id:'fxPanel',className:'panel',innerHTML:`
    <summary>サウンドと演出</summary>
    <label>対局の音をオンにする<input type="checkbox" id="fxSound"></label>
    <p id="soundState" role="status"></p>
    <details class="soundGroup" open><summary>読み上げ</summary>
    <label>指した手を読む<input type="checkbox" id="readMove"></label>
    <small id="readStatus" role="status"></small>
    <label>読む速さ<select id="readRate"><option value="0.8">ゆっくり</option><option value="1">ふつう</option><option value="1.25">はやめ</option></select></label>
    <label>着手の音量<input type="range" id="readVolume" min="0" max="100"><output id="readValue"></output></label>
    <button class="full" id="readSample">試聴「７六歩」</button>
    <hr>
    <label>技名の読み上げ<input type="checkbox" id="maleOn"></label>
    <div class="fxRow" role="group" aria-label="ボイスの選択"><button id="pickMale">男性</button><button id="pickFemale">女性</button></div>
    <label>技名の音量<input type="range" id="maleVolume" min="0" max="100"><output id="maleValue"></output></label>
    <button id="maleTest" style="width:100%;min-height:44px">ボイスを試聴 · 王手</button>
    </details>
    <details class="soundGroup"><summary>BGM・自然の音</summary>
    <label>BGM<select id="musicChoice" style="max-width:78%;min-height:44px"><option value="0">オフ</option>${musicGroups.map(([group,tracks])=>`<optgroup label="${group}">${tracks.map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <button id="starTrack" class="full"></button>
    <small id="favoriteList"></small>
    <label>再生方法<select id="listenMode"><option value="one">1曲リピート</option><option value="all">順番に再生</option><option value="random">シャッフル</option><option value="stars">お気に入り順</option></select></label>
    <label>背景に合わせて音を選ぶ<input type="checkbox" id="roomLink"></label>
    <small>連動中は対局室に合わせてBGMと小川の音量を自動選択。BGMのオフは優先されます。</small>
    <p id="playingTitle"></p>
    <label>BGM音量<input id="musicVolume" type="range" min="0" max="100"><output id="musicValue"></output></label>
    <small id="musicNote" role="status"></small>
    <label>小川のせせらぎ<input id="brook" type="range" min="0" max="100"><output id="brookValue"></output></label>
    </details>
    <details class="soundGroup"><summary>駒音・効果音</summary>
    <label>木の駒音<input id="woodMode" type="checkbox"></label>
    <div class="fxRow" id="woodTests"><button>指す</button><button>取る</button><button>打つ</button></div>
    <label>効果音量<input id="fxVolume" type="range" min="0" max="100"><output id="fxValue"></output></label>
    </details>
    <details class="soundGroup"><summary>画面の演出</summary>
    <label>エフェクト<input type="checkbox" id="fxEnabled"></label>
    <label>対局中の和風カットイン<input type="checkbox" id="fxCut"></label>
    <div class="fxRow" role="group" aria-label="演出の強さ"><button>控えめ</button><button>通常</button><button>派手</button></div>
    </details>
    <div class="fxRow"><button id="fxTest" >王手を試聴</button><button id="demoStart">演出デモ</button></div>
    <p class="fxNote" id="fxNotice"></p>
    <div id="fxStage" hidden><span id="fxTile" aria-hidden="true"></span><span id="demoSeal" role="status"></span></div>
    <button id="fxAsk" hidden>対局の効果音もONにする</button>`
  }));
  const levels=[...document.querySelectorAll('#fxPanel [aria-label="演出の強さ"] button')];
  function sampleLabel(){return (fx.speaker==='female'?'女性':'男性')+'ボイスを試聴 · 王手'}
  function sync(){
    $('fxEnabled').checked=fx.enabled;
    $('fxCut').checked=fx.cutin;
    $('fxCut').disabled=!fx.enabled;
    if(!fx.enabled||!fx.cutin)document.querySelectorAll('.boardframe .cutin,.boardframe .scrollArt').forEach(el=>el.remove());
    $('fxSound').checked=sound;
    $('soundState').textContent=sound?'設定は自動で保存されます。':'対局の音はオフです。試聴はできます。';
    if(!sound)window.speechSynthesis?.cancel?.();
    $('musicChoice').value=fx.music;
    $('musicVolume').value=fx.musicVolume;
    $('musicValue').textContent=fx.musicVolume+'%';
    $('woodMode').checked=fx.wood;
    $('brook').value=fx.brook;
    audioStamp='';
    syncWater();
    $('fxVolume').value=fx.volume;
    $('fxValue').textContent=fx.volume+'%';
    $('pickMale').setAttribute('aria-pressed',String(fx.speaker==='male'));
    $('pickFemale').setAttribute('aria-pressed',String(fx.speaker==='female'));
    if(!$('maleTest').hasAttribute('aria-busy'))$('maleTest').textContent=sampleLabel();
    $('maleOn').checked=fx.voice;
    $('maleVolume').value=fx.voiceVolume;
    $('maleValue').textContent=fx.voiceVolume+'%';
    $('maleTest').disabled=!fx.voiceVolume;
    $('fxNotice').textContent=sound?'木の駒音をオフにすると従来の音に戻ります。':'対局音はOFFです。試聴・デモでは音が出ます。';
    $('fxAsk').textContent='対局の音をONにする';
    if(sound)$('fxAsk').hidden=true;
    if(master){
      const now=audioContext.currentTime;
      master.gain.setTargetAtTime(sound?fx.volume/100:0,now,.008);
      previewBus.gain.setTargetAtTime(fx.volume/100,now,.008);
    }
    levels.forEach((btn,i)=>{btn.disabled=!fx.enabled;btn.setAttribute('aria-pressed',String(i===fx.level))});
    if(!fx.enabled||!fx.cutin)$('moveSeal').hidden=true;
  }
  function persist(){
    sync();
    try{localStorage.setItem('nihon-shogi-fx',JSON.stringify(fx))}catch{toast('演出設定を保存できませんでした')}
  }
  $('fxCut').onchange=e=>{fx.cutin=e.target.checked;persist()};
  $('fxEnabled').onchange=e=>{fx.enabled=e.target.checked;persist()};
  levels.forEach((btn,i)=>btn.onclick=()=>{fx.level=i;persist();if(btn.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){btn.style.position='relative';burst(btn,'drop',i,0);btn.animate([{boxShadow:'inset 0 0 '+[8,16,26][i]+'px #ffda79'},{boxShadow:'none'}],{duration:450})}});
  $('sound').addEventListener('click',()=>{if(!sound)Voices.stop();sync()});
  for(const [id,voice] of [['pickMale','male'],['pickFemale','female']])$(id).onclick=()=>{Voices.stop();fx.speaker=voice;persist()};
  $('maleOn').onchange=e=>{fx.voice=e.target.checked;if(!fx.voice)Voices.stop();persist()};
  $('maleVolume').oninput=e=>{fx.voiceVolume=+e.target.value;$('maleValue').textContent=fx.voiceVolume+'%';Voices.volume()};
  $('maleVolume').onchange=persist;
  $('maleTest').onclick=()=>{stopDemo();const btn=$('maleTest');btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent='再生中…';$('fxNotice').textContent='読み上げを試聴中です…';Voices.say('王手',true,true);$('fxAsk').hidden=sound;setTimeout(()=>{btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent=sampleLabel();$('fxNotice').textContent=sound?'木の駒音をオフにすると従来の音に戻ります。':'対局音はOFFです。試聴・デモでは音が出ます。'},1600)};
  $('woodMode').onchange=e=>{fx.wood=e.target.checked;persist();playSound()};
  $('fxPanel').addEventListener('hy-sync',persist);
  function restart(){stopMusic();playingId=0;musicError=0;keepExtras();persist()}
  $('starTrack').onclick=()=>{
    extras.favorites=extras.favorites.includes(fx.music)?extras.favorites.filter(n=>n!==fx.music):[...extras.favorites,fx.music];
    if(!extras.favorites.length&&extras.play==='stars')extras.play='one';
    restart()
  };
  $('listenMode').onchange=e=>{
    extras.play=e.target.value;
    if(extras.play==='stars'&&!extras.favorites.length){toast('先に曲をお気に入りに追加してください');extras.play='one'}
    restart()
  };
  $('roomLink').onchange=e=>{extras.link=e.target.checked;restart()};
  $('musicChoice').onchange=e=>{playingId=0;fx.music=+e.target.value;musicError=0;persist()};
  $('musicVolume').oninput=e=>{fx.musicVolume=+e.target.value;sync()};
  $('musicVolume').onchange=persist;
  $('brook').oninput=e=>{fx.brook=+e.target.value;sync()};
  $('brook').onchange=persist;
  Array.from($('woodTests').children).forEach((button,i)=>{
    button.style.flex=1;
    button.onclick=()=>{stopDemo();playSound(['move','take','drop'][i],'',true)};
  });
  $('fxSound').onchange=()=>$('sound').click();
  // Retry on user activation if a mobile browser suspended audio.
  for(const type of ['pointerdown','touchend','keydown','click']){
    document.addEventListener(type,()=>{
      if(sound && audioContext?.state!=='running'){const ctx=unlockAudio();if(ctx)prepareWood(ctx);}
    },{capture:true,passive:true});
  }
  $('fxVolume').oninput=e=>{fx.volume=+e.target.value;sync()};
  $('fxVolume').onchange=()=>{persist();if(!timer)playSound()};
  $('fxAsk').onclick=()=>{if(!sound)$('sound').click()};
  const steps=[
    ['美濃囲い',8,'move','castle'],['駒取り',7,'take',''],
    ['王手',8,'move','check'],['詰み',5,'drop','mate']
  ];
  let timer=null;
  function stopDemo(){
    Voices.stop();
    clearTimeout(timer);
    timer=null;
    clearTimeout($('demoSeal').hideTimer);
    $('fxStage').hidden=true;
    $('demoStart').textContent='演出デモ';
    if(previewBus)previewBus.gain.setTargetAtTime(0,audioContext.currentTime,.008);
  }
  function audition(kind,cue){
    playSound(kind,cue,true);
    $('fxAsk').hidden=sound||!fx.volume;
    if(fx.volume&&!audioContext)$('fxNotice').textContent='このブラウザで音声を開始できませんでした。';
  }
  function demo(i=0){
    if(i===steps.length)return stopDemo();
    const [name,p,kind,cue]=steps[i],tile=$('fxTile');
    $('demoStart').textContent='停止 '+(i+1)+'/4';
    $('fxStage').hidden=false;
    tile.innerHTML=pieceHTML(p,true);
    const reduced=extras.eco||document.body.classList.contains('plus-reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches;
    showSeal(name,cue,reduced,$('demoSeal'));
    if(!reduced && tile.animate){
      const color=i>=2?'#ff5031':'#ffe691';
      tile.animate([{boxShadow:'inset 0 0 28px 6px '+color},{boxShadow:'none'}],{duration:900});
      tile.firstElementChild.animate([{translate:kind==='drop'?'0 -24px':'-16px 0',scale:'1.15'},{translate:'0 0',scale:'1'}],{duration:[110,170,224][fx.level]});
      burst(tile,kind,fx.level,120);
    }
    audition(kind,cue);Voices.say(name,true);
    timer=setTimeout(()=>demo(i+1),1500);
  }
  $('fxTest').onclick=()=>{stopDemo();audition('move','check')};
  $('demoStart').onclick=()=>{if(timer)stopDemo();else demo()};
  $('fxPanel').ontoggle=()=>{if(!$('fxPanel').open)stopDemo()};
  $('detailsDrawer').addEventListener('close',stopDemo);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDemo()});
  sync();
  setupGallery(stopDemo);
}
function setupGallery(stopDemo){
 const scenes=[
  ['着手',12,7,1,{}],['駒取り',12,7,7,{7:-4}],['駒打ち',-1,7,6,{}],
  ...formations.slice(0,4).map(([name,shape])=>{
   const left=Math.max(...shape.map(([sq])=>Math.floor(sq/10)));
   const cells=shape.map(([sq])=>(sq%10-7)*5+left-Math.floor(sq/10));
   const to=cells[0];
   return [name, to+(name==='穴熊'?1:name==='船囲い'?1:5),to,8,Object.fromEntries(shape.slice(1).map(([,p],j)=>[cells[j+1],p])),'castle',cells]
  }),
  ['両取り',12,7,4,{1:-7,3:-6},'',[1,3]],
  ['王手',12,7,1,{2:-8},'check',[2]],
  ['王手飛車取り',12,7,4,{1:-8,3:-7},'check',[1,3]],
  ['詰み',-1,7,5,{2:-8,12:7},'mate',[2]]
 ];
 const d=document.createElement('dialog');
 d.id='theater';d.setAttribute('aria-labelledby','showTitle');
 d.innerHTML=`<div class="modalhead"><h2 id="showTitle">演出ギャラリー</h2><button aria-label="ギャラリーを閉じる" id="exitShow">×</button></div>
 <div id="sceneBoard" aria-hidden="true"></div>
 <div id="caption" aria-live="polite"><span id="showCount"></span><b id="showSeal"></b></div>
 <div class="showActions"><button id="runAll">▶ 全11種を再生</button><button id="showAudio"></button></div>
 <div id="clips">${scenes.map(([n],i)=>'<button data-clip="'+i+'">'+n+'</button>').join('')}</div>`;
 document.body.append(d);
 $('demoStart').parentElement.insertAdjacentHTML('beforebegin','<button id="galleryLink">演出ギャラリー　全11種 ›</button>');
 let timer,step,audible=false;
 const clips=[...$('clips').children],board=$('sceneBoard');
 function stop(){
  Voices.stop();
  board.querySelector('.cutin')?.remove();
  clearTimeout(timer);clearTimeout(step);clearTimeout($('showSeal').hideTimer);
  $('runAll').textContent='▶ 全11種を再生';
  if(previewBus)previewBus.gain.setTargetAtTime(0,audioContext.currentTime,.008);
 }
 function play(i,all=false){
  stop();
  const [name,from,to,p,others,cue,cells=[]]=scenes[i];
  const kind=from<0?'drop':others[to]?'take':'move';
  const tile=n=>n?pieceHTML(n,true).replace('piece ',n<0?'piece enemy ':'piece '):'';
  board.innerHTML=Array.from({length:15},(_,j)=>'<div>'+tile(j===from?p:others[j])+'</div>').join('');
  clips.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  $('showCount').textContent=(i+1)+' / '+scenes.length;
  $('showSeal').hidden=true;
  if(audible)unlockAudio();
  step=setTimeout(()=>{
   const cell=j=>board.children[j];
   if(from>=0)cell(from).replaceChildren();
   cell(to).innerHTML=tile(p);
   if(audible){playSound(kind,cue,true);Voices.say(name,true)}
   animateMove(cell,{from,to},kind,{name,cue,cells},name,$('showSeal'));
  },400);
  if(all){
   $('runAll').textContent='■ 停止';
   timer=setTimeout(()=>i+1<scenes.length?play(i+1,true):stop(),2300);
  }
 }
 function audioLabel(){
  const ready=fx.volume||(fx.voice&&fx.voiceVolume);
  $('showAudio').textContent=ready?'音 '+(audible?'ON':'OFF'):'音量 0%';
  $('showAudio').disabled=!ready;
  $('showAudio').setAttribute('aria-pressed',audible);
 }
 function open(){
  stopDemo();audible=sound&&(!!fx.volume||(fx.voice&&!!fx.voiceVolume));audioLabel();d.showModal();d.scrollTop=0;play(scenes.findIndex(s=>s[0]==='王手'));
 }
 $('showAudio').onclick=()=>{audible=!audible;if(!audible)Voices.stop();audioLabel();if(audible){playSound('move','',true);Voices.say(scenes[clips.findIndex(b=>b.getAttribute('aria-pressed')==='true')]?.[0],true)}else if(previewBus)previewBus.gain.setTargetAtTime(0,audioContext.currentTime,.008)};
 clips.forEach((b,i)=>b.onclick=()=>play(i));
 $('runAll').onclick=()=>{if($('runAll').textContent.includes('停止'))stop();else play(0,true)};
 $('exitShow').onclick=()=>d.close();
 d.onclose=stop;
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&d.open)stop()});
 $('galleryLink').onclick=open;
 if(location.hash==='#gallery')open();
 window.addEventListener('load',()=>{
  if(!fx.enabled||!fx.cutin||navigator.connection?.saveData)return;
  for(const sheet of [9,0,6]){const img=new Image();img.fetchPriority='low';img.src='assets/emaki'+sheet+'.webp'}
 },{once:true});
}

function makeMove(m){if(coach&&!coachApplying&&game.state.turn===game.human)coach=null;analysisResult=null;analysisSource=null;stopAutoplay();if(!cachedLegal(display()).some(x=>JSON.stringify(x)===JSON.stringify(m)))return;if(lesson?.kind==='puzzle'){if(lesson.solution&&Plus.playLine(m))return;hintMarks=[];const n=E.apply(display(),m);if(E.check(n)&&!E.legal(n).length){lesson.states.push(n);lesson.moves.push(m);lesson.index++;lesson.solved=true;Plus.attempt(true);solvedProblems[lesson.title]=true;try{localStorage.setItem('nihon-shogi-learning',JSON.stringify(solvedProblems))}catch{}markMove(lesson.states.at(-2),n,m,true);puzzleFeedback(n,m)}else {Plus.attempt(false);puzzleFeedback(n,m)}selected=null;render();return}
 if(!Plus.before(m))return;game.state=E.apply(game.state,m);game.moves.push(m);game.states.push(E.clone(game.state));selected=null;review=null;hintLine=null;hintMarks=[];finishCheck();save();render();markMove(game.states.at(-2),game.state,m,!!game.result&&E.check(game.state)&&!E.legal(game.state).length);$('record').scrollTop=$('record').scrollHeight;if(!game.result)maybeAI()}
function paintRematch(){
 const previous=game,show=!!game.result&&!pausedGame&&!lesson&&review===null&&!game.practice;
 const advance=show&&!!window.Plus?.nextStage(),tools=$('boardRematch').parentElement;
 tools.classList.toggle('finished',show);
 tools.classList.toggle('withNext',advance);
 $('boardSettings').hidden=$('boardRematch').hidden=!show;
 $('boardAdvance').hidden=!advance;
 $('boardSettings').onclick=show?()=>newGameDialog():null;
 $('boardRematch').onclick=show?()=>quickMatch(previous):null;
 $('boardAdvance').onclick=advance?()=>quickMatch(previous,true):null;
}
function quickMatch(previous,advance=false){
 if(game!==previous||!previous.result||pausedGame||lesson||review!==null||previous.practice)return;
 const prefs=previous.prefs||{},next=advance?Plus.nextStage():null;
 if(advance&&!next)return;
 const fresh=Plus.clean({...prefs,story:next?prefs.story+1:prefs.story,plan:next?.plan??prefs.plan});
 fresh.left=Array(2).fill([0,600,300,0,0][fresh.clock]);
 beginMatch(fresh,previous.human,previous.mode,next?.lv??previous.level,previous.pace||'standard');
}
function result(text,winner,reason){if($('detailsDrawer').open)$('detailsDrawer').close();queueMicrotask(()=>autoCopy(true));const finishedGame=game;const before=badges.best;Plus.finish(winner);coach=null;game.result={text,winner,reason};try{noteFinish()}catch{}Scroll.finish(reason);stopAI();if(!game.counted&&game.mode==='ai'&&!game.practice&&!game.base&&game.moves.length){let v=stats[game.level]??{win:0,lose:0,draw:0};v[winner===0?'draw':winner===game.human?'win':'lose']++;stats[game.level]=v;if(!game.practice&&!game.assisted)countRank(winner);game.counted=true}save();archiveCurrent();paintRematch();setTimeout(()=>{if($('modal').open||!game.result||game!==finishedGame||review!==null||lesson||document.body.classList.contains('inLobby'))return;modal(text,`<p class="eyebrow">終 局 · ${game.moves.length} 手</p><p class="fulltext">${esc(reason)}</p>${game.practice||pausedGame?'':(Plus.nextStage()?'<button class="primary full" id="advanceEnd">次の相手へ　›</button>':'')+'<button class="full '+(Plus.nextStage()?'outline':'primary')+'" id="rematchEnd">同じ条件でもう一局</button>'}${game.mode==="ai"&&!game.practice?(badges.best>before?'<h3 class="promotionHy">祝　'+badgeName(badges.best)+' 認定！</h3>':'')+rankCard()+(game.unrated||game.assisted||!game.rated||!game.moves.length?"<p>この対局は棋力推定の対象外です。</p>":""):""}<div class="choicegrid"><button class="outline" id="reviewEnd">棋譜を振り返る</button><button class="outline" id="newEnd">設定を変更</button></div>`);$('modalBody').insertAdjacentHTML('beforeend','<button id="fullReview" class="outline full">一局の評価グラフを見る</button>');$('fullReview').onclick=Plus.analyze;Plus.postGame();if(!game.practice&&game.moves.length)$('modalBody').insertAdjacentHTML('afterbegin','<div class="hyDays">連続対局　'+streakHy()+'日</div>');
if($('rematchEnd'))$('rematchEnd').onclick=()=>quickMatch(finishedGame);
if($('advanceEnd'))$('advanceEnd').onclick=()=>quickMatch(finishedGame,true);
$('reviewEnd').onclick=()=>{$('modal').close();review=game.moves.length;render()};$('newEnd').onclick=()=>{$('modal').close();newGameDialog()};},fx.enabled&&/詰み|千日手|同じ盤面|投了|宣言/.test(reason)?(fx.cutin?1550:1050):200)}
function finishCheck(){const s=game.state;if(!E.legal(s).length){const w=-s.turn;result(`${w===1?'先手':'後手'}の勝ち`,w,E.check(s)?'詰みです。王手を解除できる手がありません。':'合法手がなくなりました。');return}const k=E.key(s),hits=[];game.states.forEach((p,i)=>{if(E.key(p)===k)hits.push(i)});if(hits.length>=4){let start=hits[hits.length-4],loser=0;for(let o of [1,-1]){let positions=[];for(let i=start+1;i<game.states.length;i++)if(game.states[i-1].turn===o)positions.push(game.states[i]);if(positions.length&&positions.every(p=>E.check(p,-o)))loser=o}result(loser?`${loser===1?'後手':'先手'}の勝ち`:'千日手・引き分け',loser?-loser:0,loser?'連続王手の千日手により、王手を続けた側の負けです。':'同じ盤面・持ち駒・手番が4回現れました。')}}
function stopAI(){RecordReview.cancel();thinkingProgress=null;requestId++;worker?.terminate();worker=null;busy=false;thinkingKind=null;engineError=false}
function askInternal(state,options,pv,callback){stopAutoplay();stopAI();busy=true;thinkingKind=pv?'hint':'move';const id=++requestId;render();try{worker=new Worker('worker.js?v=2160');worker.onmessage=e=>{if(e.data.id!==requestId)return;if(e.data.progress){thinkingProgress=e.data.progress;updateThinking();return}busy=false;worker?.terminate();worker=null;if(e.data.error){engineError=true;toast('思考中に問題が起きました。もう一度お試しください。');render();return}if(options.study&&(!e.data.depth||!e.data.move||!E.legal(state).some(m=>JSON.stringify(m)===JSON.stringify(e.data.move)))){
 coach=null;hintLine=null;analysisResult=null;toast('読み切れませんでした。指し手は変更していません。');render();return
}callback(e.data);render()};worker.onerror=()=>{if(id!==requestId)return;busy=false;engineError=true;worker?.terminate();worker=null;toast('AIを起動できませんでした。「もう一度考える」で再試行できます。');render()};worker.postMessage({id,state,options,pv,history:options.study?[]:game.states.slice(-16).map(E.key)})}catch{busy=false;engineError=true;toast('このブラウザではAIを起動できません。ふたり対局は利用できます。');render()}}
function maybeAI(){if(Plus.turn())return;if(game.mode!=='ai'||game.state.turn===game.human||game.result||lesson||review!==null)return;if(E.declaration(game.state)){result(`${game.state.turn===1?'先手':'後手'}の宣言勝ち`,game.state.turn,'入玉の宣言条件を満たしました。');render();return}const level=game.level,pace={fast:.5,standard:1,deep:2.1}[game.pace||'standard'];askEngine(game.state,{ms:Math.round(Math.min(E.ladder[level-1].ms*pace,game.prefs?.clock===4?7600:Infinity)),depth:E.ladder[level-1].depth,level,ladderGame:true,minReply:pace<1?260:pace>1?700:460},false,r=>{if(r.move&&E.legal(game.state).some(m=>JSON.stringify(m)===JSON.stringify(r.move)))makeMove(r.move);else finishCheck()})}
function steppedHint(s,r){
 const line=verifiedLine(s,r),m=line[0];if(!m)return toast('合法な候補を取得できませんでした。');
 const ray=openedLine(s,m);
 const idea=E.check(s)?'まず王手を防ぎましょう。':E.check(E.apply(s,m))?'王手をかける方法を探しましょう。':s.b[m.to]?'取りに行ける相手の駒があります。':m.promote?'駒を成れる場所を探しましょう。':ray?ray.piece+'の通り道をふさいでいる味方の駒を探しましょう。':m.from<0?'持ち駒を使える場所を考えましょう。':gain(s,m).some(i=>s.b[i]*s.turn>0&&Math.abs(s.b[i])!==8)?'味方の駒に新しくひもを付ける（守りを増やす）手を探しましょう。':gain(s,m).some(i=>s.b[i]*s.turn<0)?'相手の駒に新たに利きを向ける手を探しましょう。':'動かした後、どのマスに利くかを考えましょう。';
 const originKey=E.key(s);
 const stillCurrent=()=>playable()&&game.state===s&&E.key(game.state)===originKey;
 const reveal=()=>{if(!stillCurrent())return;hintLine=line;hintEngine=r.engine||'internal';hintOrigin=E.key(s);hintMarks=[m.from,m.to];render()};
 if(extras.steps===false)return reveal();
 modal('ヒント　1 / 3','<section class="hy"><h3>考え方</h3><p>'+idea+'</p><p id="hintPieceLab"></p><button id="hintNextLab" class="primary full">動かす駒を見る</button><button class="outline full" id="hintCloseLab">自分で考える</button></section>');
 $('hintCloseLab').onclick=()=>$('modal').close();
 $('hintNextLab').onclick=()=>{
  if(!stillCurrent()){$('modal').close();return}
  $('modalTitle').textContent='ヒント　2 / 3';
  $('hintPieceLab').textContent=m.from<0?'持ち駒の'+E.names[m.drop]+'を打ちます。':'盤上の'+coord(m.from)+'にいる'+E.names[Math.abs(s.b[m.from])]+'を動かします。';
  $('hintNextLab').textContent='3 / 3　推奨手と解説を見る';
  $('hintNextLab').onclick=()=>{$('modal').close();reveal()}
 }
}
$('hint').onclick=()=>{if(!playable())return;if(game.prefs?.story)game.assisted=true;game.unrated=true;save();const origin=game.state;askEngine(origin,E.studyOptions(),true,r=>steppedHint(origin,r))};
function showPV(){if(!hintLine)return;stopAutoplay();analysisResult=null;let states=[E.clone(game.state)];for(let m of hintLine)states.push(E.apply(states.at(-1),m));lesson={kind:'castle',title:'AIの読み筋',states,moves:hintLine,index:0,notes:Array(6).fill('矢印で進めます。候補の一例で、最善手を保証するものではありません。')};hintLine=null;hintMarks=[];render()}
$('undo').onclick=()=>{if(!game.moves.length||game.result||lesson||review!==null)return;let n=game.moves.length-1;if(game.mode==='ai')while(n>0&&game.states[n].turn!==game.human)n--;const back=game.moves.length-n;const msg=back+'手戻します。'+(game.mode==='ai'&&!game.unrated?'\n待ったを使うと、この対局は棋力推定の対象外になります。':'')+'よろしいですか？';const active=game;
 modal('待った', '<p class="fulltext"></p><div class="choicegrid"><button id="undoCancel" class="outline">キャンセル</button><button id="undoAccept" class="primary">戻す</button></div>');
 $('modalBody').querySelector('p').textContent=msg;
 $('undoCancel').onclick=()=>$('modal').close();
 $('undoAccept').onclick=()=>{
 $('modal').close();
 if(active!==game||game.result||lesson||review!==null)return;
 coach=null;game.unrated=true;if(game.prefs?.story)game.assisted=true;stopAI();game.moves=game.moves.slice(0,n);game.states=game.states.slice(0,n+1);game.state=E.clone(game.states[n]);selected=null;review=null;hintLine=null;hintMarks=[];save();render();toast(game.mode==='ai'?'待ったを使用 · この局は棋力推定の対象外です':'指し手を戻しました');maybeAI()}};
$('resign').onclick=()=>{if(game.result)return;const o=game.mode==='ai'?game.human:game.state.turn;modal('投了しますか？',`<p class="fulltext">${o===1?'先手':'後手'}が負けを認め、この対局を終えます。</p><div class="choicegrid"><button class="outline" id="cancelResign">続ける</button><button class="primary" id="confirmResign">投了する</button></div>`);$('cancelResign').onclick=()=>$('modal').close();$('confirmResign').onclick=()=>{$('modal').close();result(`${o===1?'後手':'先手'}の勝ち`,-o,'投了により終局しました。');render()}};
function navigate(i,resumeAtEnd=false){
 if(resumeAtEnd&&!lesson&&!pausedGame&&!game.result&&i>=game.moves.length){
   if(review===null)return;
   returnGame();return;
 }
 if(!lesson&&review===null)Plus.pause();coach=null;analysisResult=null;analysisSource=null;selected=null;hintMarks=[];hintLine=null;if(lesson){lesson.index=Math.max(0,Math.min(lesson.states.length-1,i))}else{stopAI();review=Math.max(0,Math.min(game.moves.length,i))}render()}
$('record').onclick=e=>{let b=e.target.closest('[data-ply]');if(b)navigate(+b.dataset.ply,true)};$('first').onclick=()=>navigate(0);$('prev').onclick=()=>navigate((lesson?lesson.index:review??game.moves.length)-1);$('next').onclick=()=>navigate((lesson?lesson.index:review??game.moves.length)+1,true);$('last').onclick=()=>navigate(lesson?lesson.states.length-1:game.moves.length,true);
function returnGame(){if(lesson||review!==null)Plus.startClock();coach=null;stopAI();stopAutoplay();if(lesson?.analysisOrigin){selected=null;hintMarks=[];const origin=lesson.analysisOrigin;lesson=null;review=origin.review;analysisResult=origin.result;analysisSource=origin.state;render();return}analysisResult=null;if(pausedGame){game=pausedGame;pausedGame=null;flipped=game.mode==='ai'&&game.human===-1}if(lesson)flipped=game.mode==='ai'&&game.human===-1;lesson=null;review=null;selected=null;hintLine=null;hintMarks=[];render();maybeAI()}$('returnGame').onclick=returnGame;$('playNav').onclick=returnGame;$('flip').onclick=()=>{flipped=!flipped;render()};
$('sound').onclick=()=>{sound=!sound;try{localStorage.setItem('nihon-shogi-sound',sound?'1':'0')}catch{}playSound();render()};
function applyTheme(t){Salon.apply(t)}
function organizeMatch(){
 const ai=$('aiOptions'),mode=$('mode'),level=$('level');
 const target=String(E.orderIds[Math.min(E.orderIds.length-1,badges.best)]);
 const prefs=$('aiPrefs');
 const clock=$('clockP');
 const controls=document.createElement('div');
 controls.id='matchChoice';
 ai.before(controls);
 controls.innerHTML='<button type="button" id="autoMatch">おまかせ</button><button type="button" id="customMatch" aria-controls="aiOptions">細かく設定</button><div id="matchSummary" aria-live="polite"></div>';
 const quick=document.createElement('select');
 quick.id='quickRank';
 quick.innerHTML='<option value="">自動（'+rankName(+target)+'）</option>'+E.ordered.map(p=>'<option value="'+p.id+'">'+p.rank+'　'+esc(Salon.rivalNameFor(p.id))+'</option>').join('');
 $('matchSummary').insertAdjacentHTML('beforebegin','<label id="rankLine" for="quickRank">相手の強さ</label>');
 $('rankLine').append(quick);
 quick.onchange=()=>{level.value=quick.value||target;level.onchange()};
 ai.append(prefs);
 const time=document.createElement('details');
 time.className='matchTime';
 time.innerHTML='<summary id="timeTitle"></summary>';
 clock.before(time);
 time.append(document.querySelector('label[for="clockP"]'),clock);
 const note=document.createElement('details');
 note.innerHTML='<summary>強さと棋力判定について</summary>';
 $('levelNote').before(note);note.append($('levelNote'));
 const auto=$('autoMatch'),custom=$('customMatch');
 let expanded=false;
 function update(){
  const human=mode.value==='human';
  controls.hidden=human;
  ai.hidden=human||!expanded;
  prefs.hidden=human;
  $('rankLine').hidden=expanded;
  if((quick.value||target)!==level.value)quick.value=level.value;
  const regular=$('pace').value==='standard'&&$('side').value==='1'&&$('planP').value==='0'&&$('threeP').value==='0';
  auto.setAttribute('aria-pressed',String(regular&&!expanded));
  custom.setAttribute('aria-expanded',String(expanded));
  custom.setAttribute('aria-pressed',String(expanded||!regular));
  custom.textContent=expanded?'設定を閉じる':'細かく設定';
  const profile=E.ladder[+level.value-1],seen=Object.entries(extras.opponents[level.value]||{}).sort((a,b)=>b[1]-a[1])[0];
  const label=id=>$(id).selectedOptions[0]?.textContent||'';
  $('matchSummary').textContent=[E.ladder[+level.value-1].rank+'のAI',label('side').split('（')[0],regular?(!quick.value?'認定に合わせて選択':'強さを指定'):[label('pace'),label('planP'),label('threeP')].join('・')].join('　');
  $('matchSummary').prepend(Salon.rivalNameFor(+level.value)+'　');
  $('matchSummary').insertAdjacentHTML('beforeend','<div class="hyStyle">'+esc(profile.style)+'<meter min="0" max="10" value="'+profile.depth+'"></meter>読みの深さ　最大'+profile.depth+'手<br>序盤　'+esc(label('planP'))+(seen?'<br>よく指した戦法　'+esc(seen[0])+'（'+seen[1]+'局）':'')+'</div>');
  $('timeTitle').textContent='持ち時間　'+(clock.value==='0'?'制限なし':label('clockP'));
 }
 auto.onclick=()=>{expanded=false;level.value=quick.value||target;$('side').value='1';$('pace').value='standard';$('planP').value='0';$('threeP').value='0';level.onchange()};
 custom.onclick=()=>{expanded=!expanded;update()};
 const change=level.onchange;
 level.onchange=()=>{if(expanded)quick.value=level.value;change();update()};
 mode.onchange=update;
 ai.addEventListener('change',update);
 clock.onchange=update;
 auto.click();
}
function newGameDialog(){modal('新しい対局',`<label for="mode">対局モード</label><select id="mode"><option value="ai">AIと対局</option><option value="human">ふたりで対局（同じ端末）</option></select><div id="aiOptions"><label for="level">AIの強さ</label><select id="level">${E.ordered.map((p,i)=>`<option value="${p.id}" ${p.id===game.level?'selected':''}>${p.rank} · ${p.style}</option>`).join('')}</select><p id="levelNote" class="muted" aria-live="polite"></p><label for="pace">AIの考える時間</label><select id="pace"><option value="fast">テンポよく</option><option value="standard" selected>バランス</option><option value="deep">じっくり読む</option></select><label for="side">あなたの手番</label><select id="side"><option value="1">先手（最初に指す）</option><option value="-1">後手</option><option value="0">振り駒で決める</option></select></div>${game.moves.length&&!game.result?'<p class="fulltext">現在の対局は「棋譜・戦績」に残ります。</p>':''}<button id="startGame" class="primary full">対局を始める</button>`);$('level').onchange=()=>{
 const p=E.ladder[+$('level').value-1];Salon.opponent(+$('level').value);
 const mate=E.ordered[E.lv(+$('level').value)-1].mateDepth;
 $('levelNote').textContent='通常は最大'+p.depth+'手先と駒の取り合いを読みます。'+(mate?'王手の連続は最大'+mate+'手詰めまで調べます。':'')+'実際の読みは端末と持ち時間で変わります。級・段はゲーム内の目安です。最善手・待った・分析・お手本の使用局は推定対象外です。';
};Plus.setup();$('mode').value=game.mode;organizeMatch();$('modalBody').after($('startGame'));$('startGame').onclick=()=>beginMatch(Plus.options(),+$('side').value||(Math.random()<.5?1:-1),$('mode').value,+$('level').value,$('pace').value)}
function beginMatch(prefs,human,mode,level,pace){coach=null;stopAI();stopAutoplay();if(pausedGame){game=pausedGame;pausedGame=null}archiveCurrent();analysisResult=null;game={prefs,state:E.initial(),moves:[],states:[E.initial()],mode,level,rated:true,human,result:null,started:new Date().toISOString(),counted:false,pace};if(prefs.three||prefs.plan||prefs.story)game.unrated=true;Plus.start();lesson=null;review=null;hintLine=null;hintMarks=[];selected=null;flipped=game.mode==='ai'&&human===-1;save();$('modal').close();render();maybeAI()}
$('newGame').onclick=newGameDialog;
function exportKIF(){let lines=['#KIF version=2.0 encoding=UTF-8','開始日時：'+new Date(game.started).toLocaleString('ja-JP'),'手合割：平手','先手：'+(game.mode==='ai'&&game.human!==1?'将棋AI '+rankName(game.level):'先手'),'後手：'+(game.mode==='ai'&&game.human!==-1?'将棋AI '+rankName(game.level):'後手'),'手数----指手---------消費時間--'];game.moves.forEach((m,i)=>lines.push(`${i+1} ${notation(game.states[i],m,true)} ( 0:00/00:00:00)`));if(game.result)lines.push(`${game.moves.length+1} ${game.result.reason.includes('（KIFの記録）')?game.result.reason.split('（')[0]:game.result.reason.startsWith('投了')?'投了':game.result.winner===0?'千日手':game.result.reason.includes('時間切れ')?'切れ負け':game.result.reason.startsWith('連続')?'反則負け':game.result.text.includes('宣言')?'入玉勝ち':game.result.reason.includes('詰み')?'詰み':'中断'}`);return download('\uFEFF'+lines.join('\r\n'),`将棋日和_${game.started.slice(0,10)}.kif`,'text/plain;charset=utf-8')};
function showStats(){const st=statsSummary(),all=st.all;modal('あなたの戦績',`${growth()}${Plus.progressLab()}${rankCard()}<button id="rankMatch" class="primary full">${badgeName(Math.min(E.orderIds.length,badges.best+1))}のAIに挑戦</button>${rankDetails()}${rankedHistory()}<p class="muted">推定対象 ${st.rTotal}局（勝率 ${st.rRate}）は直近30局の通常AI戦。対局累計 ${st.total}局（勝率 ${st.rate}）は旧版の集計と、待った・ヒント・お手本を使った対局を含みます。現在は局面練習を集計しません。5局未満は暫定、0局はデータ不足と表示します。実際の段級位とは異なります。</p><div class="statsgrid" style="margin-top:20px"><div class="stat"><b>${all.win}</b><span>累計勝ち</span></div><div class="stat"><b>${all.lose}</b><span>累計負け</span></div><div class="stat"><b>${all.draw}</b><span>累計分け</span></div></div><table class="statstable"><thead><tr><th>強さ</th><th>勝ち</th><th>負け</th><th>分け</th></tr></thead><tbody>${E.ordered.map((p,i)=>{let v=stats[p.id]||{win:0,lose:0,draw:0};return `<tr><td>${p.rank}</td><td>${v.win}</td><td>${v.lose}</td><td>${v.draw}</td></tr>`}).join('')}</tbody></table><p class="muted" style="margin-top:16px">表は旧版と待った・ヒント使用局を含む累計です。ブラウザのデータを消すと記録も消えます。中断した対局は戦績に含めません。</p>`);
 $('rankMatch').onclick=()=>{
  newGameDialog();$('mode').value='ai';$('mode').onchange();$('aiPrefs').hidden=false;
  $('level').value=String(E.orderIds[Math.min(E.orderIds.length-1,badges.best)]);$('level').onchange();
  $('planP').value='0';$('threeP').value='0';$('modalBody').scrollTop=0;
 };
};
function sq(str){return (Number(str[1])-1)*9+9-Number(str[0])}
function castle(title,sequence,tip){let s=E.initial(),states=[E.clone(s)],moves=[];for(let pair of sequence.split(' ')){const [a,b]=pair.split('-'),m=E.legal(s).find(m=>m.from===sq(a)&&m.to===sq(b)&&!m.promote);if(!m)throw new Error('囲い手順 '+title+' '+pair);moves.push(m);s=E.apply(s,m);s.turn=1;states.push(E.clone(s))}return{kind:'castle',title,states,moves,index:0,notes:states.map((_,i)=>i===0?'先手の手順のみを再生します。相手の着手は省略しています。':i===states.length-1?tip:`${i}手目：${notation(states[i-1],moves[i-1])}。矢印で次の手へ進めます。`)}}
const castleDefs=[['美濃囲い','28-68 59-48 48-38 38-28 39-38 69-58','玉を右へ移し、銀と2枚の金で支えます。横からの攻めに強い囲いです。'],['金矢倉','77-76 79-68 67-66 69-78 68-77 49-58 58-67 88-79 79-68 59-69 69-79 79-88','金銀3枚で玉の正面を固めます。上からの攻めに備える形です。'],['振り飛車穴熊','28-68 59-48 48-38 38-28 17-16 19-18 28-19 39-28 49-38 69-58','玉を右隅に入れ、銀と金で入口を塞ぎます。完成までに手数がかかります（最後の6九→5八金は中央と上部を補強する発展手）。'],['船囲い','77-76 59-68 49-58','少ない手数で玉を左に寄せます。急戦に向けた基本の囲いです。']];
function puzzle(title,pieces,held,tip){let s={b:Array(81).fill(0),h:{1:Array(9).fill(0),'-1':Array(9).fill(0)},turn:1};for(let [at,p] of pieces)s.b[sq(at)]=p;for(let [t,n] of held)s.h[1][t]=n;const totals={1:18,2:4,3:4,4:4,5:4,6:2,7:2};for(let t=1;t<=7;t++)s.h[-1][t]=totals[t]-s.b.filter(p=>p&&E.base(E.type(p))===t).length-s.h[1][t];return{kind:'puzzle',title,states:[s],moves:[],index:0,notes:[tip],solved:false}}
const puzzleDefs=[['金で仕留める',[['51',-8],['53',5]],[[5,1]],'玉の頭に金を打つ形を考えます。',[{from:-1,to:13,drop:5,promote:false}]],['銀の斜めの利き',[['51',-8],['53',5]],[[4,1]],'銀と金、それぞれの利きを組み合わせます。',[{from:-1,to:13,drop:4,promote:false}]],['飛車の一撃',[['51',-8],['61',-2],['41',-2],['62',-1],['42',-1],['53',5]],[[7,1]],'取られないように支えのある場所へ。',[{from:-1,to:13,drop:7,promote:false}]],['金を寄せて頭金',[['51',-8],['41',-2],['62',7],['63',5]],[[3,1]],'6三の金を5二へ寄せ、飛車の支えで玉を詰ませます（桂打は4一香に取られて詰まず。5二飛成でも詰み）。',[{from:21,to:13,promote:false}]]];
puzzleDefs.push(...[["香をまっすぐ打つ", [["51", -8], ["61", -2], ["41", -2], ["53", 5]], [[2, 1]], "香は前へまっすぐ利きます。", [{"from": -1, "to": 13, "drop": 2, "promote": false}]], ["角の斜線", [["51", -8], ["61", -3], ["41", -3], ["53", 5]], [[6, 1]], "角の斜めの利きと金の支えを組み合わせます。", [{"from": -1, "to": 12, "drop": 6, "promote": false}]], ["飛車を横から寄せる", [["51", -8], ["61", -2], ["41", -2], ["53", 5], ["72", 7]], [], "持ち駒を打たず、盤上の飛車を動かします。", [{"from": 11, "to": 13, "promote": false}]], ["歩を進めて詰ます", [["51", -8], ["61", -2], ["41", -2], ["42", -1], ["63", 5], ["53", 1]], [], "打ち歩詰めは禁止ですが、盤上の歩を進める詰みは指せます。", [{"from": 22, "to": 13, "promote": false}]], ["銀を寄せる", [["51", -8], ["61", -2], ["41", -2], ["53", 5], ["43", 4]], [], "銀を玉の近くへ。成る手・成らない手を考えます。", [{"from": 23, "to": 13, "promote": false}]], ["角を成って仕留める", [["51", -8], ["61", -2], ["41", -2], ["53", 5], ["74", 6]], [], "馬は縦・横にも1マス動けます。", [{"from": 29, "to": 13, "promote": true}]], ["端の玉を金で", [["11", -8], ["13", 5]], [[5, 1]], "盤の端では玉の逃げ道が少なくなります。", [{"from": -1, "to": 17, "drop": 5, "promote": false}]], ["龍の横の利き", [["51", -8], ["61", -3], ["41", -3], ["53", 5], ["73", 15]], [], "龍を王手になる場所へ移します。", [{"from": 20, "to": 12, "promote": false}]]]);
$('learnNav').onclick=()=>Plus.studyHub();
$('rules').onclick=()=>{modal('遊び方・ルール',`<div class="fulltext"><p>駒を選び、光るマスを押すと指せます。取った駒は盤の上・下に並び、選んで空きマスに打てます。</p><p>敵陣の3段で「成る／成らない」を選べます。行き場がなくなる歩・香・桂は自動で成ります。</p><p>二歩、打ち歩詰め、王手放置、行き場のない駒を禁止しています。同じ局面が4回現れると千日手、連続王手の千日手は王手を続けた側の負けです。</p><p>入玉は27点法の宣言勝ちに対応。手番で王手がなく、玉が敵陣にあり、敵陣に玉以外の自駒が10枚以上、敵陣と持ち駒の点数が先手28点／後手27点以上で宣言できます。飛・角は5点、その他は1点です。</p><button id="declareWin" class="outline full" ${!playable()||!E.declaration(game.state)?'disabled':''}>入玉の勝ちを宣言する</button><p>AIはブラウザ内で動作し、強さは${E.ordered.length}段階。段級位はゲーム内の目安です。ヒント・お手本・解析も端末内のAIで読みます。候補手は読み時間や局面により変わります。</p><p>持ち時間（10分切れ負け・5分＋秒読み30秒・1手30秒・1手10秒・無制限）に対応し、0になると時間切れ負けで終局します。オンライン対戦、24点法の持将棋には対応していません。待った・ヒントを使えます。</p><p>保存した棋譜と戦績はこのブラウザに保存します。「棋譜・戦績」のファイル保存で書き出すと、別の端末にも読み込めます。局面から始めた練習は戦績に含めません。</p><a href="https://www.shogi.or.jp/match/taikyoku_rules/" target="_blank" rel="noopener">日本将棋連盟の対局規則 ↗</a><details id="ossCredits"><summary>Android版のオープンソースライセンス</summary><p>AndroidX WebKit ほか　The Android Open Source Project</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px" id="ossText"></pre></details></div>`);
 const license=$('ossText');
 $('ossCredits').ontoggle=async e=>{
  if(!e.target.open||license.textContent)return;
  try{const response=await fetch('assets/AndroidX-LICENSE.txt');if(!response.ok)throw Error();license.textContent=await response.text()}
  catch{license.textContent='Apache License 2.0 · https://www.apache.org/licenses/LICENSE-2.0'}
 };
 $('declareWin').onclick=()=>{if(playable()&&E.declaration(game.state)){$('modal').close();result(`${game.state.turn===1?'先手':'後手'}の宣言勝ち`,game.state.turn,'入玉の宣言条件を満たしました。');render()}}};


function applyPieceStyle(v){if(extras.easy&&v==='full'){extras.easy=false;look();keepExtras()}pieceStyle=v==='simple'?'simple':'full';document.querySelectorAll('[data-piece-style]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pieceStyle===pieceStyle)));try{localStorage.setItem('nihon-shogi-piece-style',pieceStyle)}catch{}render()}
document.querySelectorAll('[data-piece-style]').forEach(b=>b.onclick=()=>applyPieceStyle(b.dataset.pieceStyle));
if($('flip')&&!$('uprightToggle')){const up=document.createElement('button');up.id='uprightToggle';up.textContent=pieceUpright?'相手駒: 正向き':'相手駒: 逆向き';up.setAttribute('aria-pressed',String(pieceUpright));up.onclick=()=>{pieceUpright=!pieceUpright;up.textContent=pieceUpright?'相手駒: 正向き':'相手駒: 逆向き';up.setAttribute('aria-pressed',String(pieceUpright));try{localStorage.setItem('nihon-shogi-upright',pieceUpright?'1':'0')}catch{}render()};$('flip').before(up);}
$('board').addEventListener('keydown',e=>{if(e.key==='Escape'){selected=null;hintMarks=[];render()}});

function archiveCurrent(){
 if(pausedGame||!game.moves.length)return;
 const entry=ShogiSession.compact(game);archive=archive.filter(g=>g.started!==entry.started);archive.unshift(entry);
 try{localStorage.setItem('nihon-shogi-archive',JSON.stringify(archive))}catch{storageOkay=false;toast('棋譜の自動保存ができません。ファイルに保存してください。')}
}
// The WebView uses Android's document picker. Chrome uses a normal Blob download.
let exportPending=false;
async function download(text,name,type='application/json'){
 const blob=text instanceof Blob?text:new Blob([text],{type});
 if(!window.ShogiFiles){
  if(location.hostname==='appassets.androidplatform.net'){
   toast('Android System WebView を更新してから保存してください。');return 'error'
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  return 'started'
 }
 if(exportPending||blob.size>16*1024*1024)return 'error';
 exportPending=true;
 try{
  const payload=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result.split(',')[1]);
   reader.onerror=reader.onabort=reject;reader.readAsDataURL(blob)
  });
  return await new Promise(resolve=>{
   ShogiFiles.onmessage=event=>resolve(event.data);
   ShogiFiles.postMessage(name+'\n'+payload)
  })
 }catch{return 'error'}
 finally{ShogiFiles.onmessage=null;exportPending=false}
}
function fileMessage(status){
 return status==='saved'?'ファイルを保存しました。':status==='cancel'?'保存をキャンセルしました。':
 status==='started'?'ダウンロードを開始しました。':'保存できませんでした。空き容量と保存先をご確認ください。'
}
function backupButton(){
 return '<button id="openBackup" class="outline full" style="min-height:46px;margin-bottom:10px">まとめてバックアップ・復元</button>';
}
function bindBackup(){
 const button=$('openBackup');
 button.onclick=async()=>{
  button.disabled=true;
  try{
   const backup=await import('./backup.js?v=2217');
   if(button.isConnected && $('modal').open)backup.openBackup();
  }catch{
   button.textContent='読み込みに失敗しました。再試行';
  }finally{button.disabled=false}
 };
}
function saveRecordDialog(){modal('棋譜をファイルに保存',`${backupButton()}<p class="fulltext">アプリ用の棋譜は、別の端末で読み込んで振り返れます。</p><button class="primary full" id="saveJSON">この対局を保存（再読込用 JSON）</button><button class="outline full" id="saveKIF" ${game.base?'disabled':''}>他の将棋アプリで開く（KIF）</button>${game.base?'<p class="muted">途中の局面から始めた練習はJSON形式で保存できます。</p>':''}`);bindBackup();
 const owner=$('saveJSON');
 async function write(kif){
  const status=await (kif?exportKIF():download(JSON.stringify(ShogiSession.compact(game),null,2),`将棋日和_${game.started.slice(0,10)}.json`));
  if(owner.isConnected&&['saved','started'].includes(status))$('modal').close();
  toast(fileMessage(status));
 }
 owner.onclick=()=>write(false);$('saveKIF').onclick=()=>write(true)
}
function showLibrary(){archiveCurrent();const entries=archive;const libSt=statsSummary();modal('棋譜・戦績',`<div class="libraryactions"><button id="openStats" class="outline">推定棋力・戦績</button><button id="importRecord" class="outline">棋譜を読み込む</button></div>${backupButton()}<p class="muted">棋譜保存 ${entries.length}件 ／ 推定対象 ${libSt.rTotal}局（勝率 ${libSt.rRate}） ／ 対局累計 ${libSt.total}局（勝率 ${libSt.rate}）。JSONは「棋譜を読み込む」、KIFは「KIFを読み込む」から開けます。</p><input id="recordFile" type="file" accept=".json,application/json" hidden><div class="gamelist">${entries.length?entries.map((g,i)=>`<button class="savedgame" data-saved="${i}"><span class="savedmark">${g.practice?'練':g.result?g.result.winner===0?'分':g.result.winner===g.human?'勝':'敗':'中'}</span><span><strong>${g.practice?'局面からの練習':g.mode==='ai'?`将棋AI ${rankName(g.level)}`:'ふたり対局'}</strong><small>${esc(new Date(g.started).toLocaleString('ja-JP',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))} · ${g.moves.length}手 · ${esc(g.result?.text||'中断局')}</small></span><span>›</span></button>`).join(''):'<p class="empty fulltext">対局を進めると、ここに棋譜が残ります。</p>'}</div>`);
 bindBackup();Plus.library();Plus.searchGames(entries);$('openStats').onclick=showStats;$('importRecord').onclick=()=>$('recordFile').click();$('recordFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>500000){toast('読み込める棋譜は500KBまでです。');return}try{const g=ShogiSession.restore(JSON.parse(await file.text()));openSavedGame(g);toast('棋譜を読み込みました。')}catch(err){toast(err.message||'棋譜を読み込めませんでした。')}};
 document.querySelectorAll('[data-saved]').forEach(b=>b.onclick=()=>{try{openSavedGame(ShogiSession.restore(entries[+b.dataset.saved]))}catch(err){toast(err.message)}})
}
function openSavedGame(g){Plus.pause();document.dispatchEvent(new Event('shogi-record-opened'));stopAI();stopAutoplay();if(!pausedGame)pausedGame=game;game=RecordReview.sameUnfinished(g,pausedGame)?pausedGame:g;review=g.moves.length;lesson=null;selected=null;analysisResult=null;hintLine=null;hintMarks=[];flipped=g.mode==='ai'&&g.human===-1;$('modal').close();render()}
let autoplaySpeed=1000;
try{const sp=Number(localStorage.getItem('nihon-shogi-autoplay-speed'));if([500,1000,1800].includes(sp))autoplaySpeed=sp}catch{}
function setAutoplaySpeed(ms){
 autoplaySpeed=ms;
 try{localStorage.setItem('nihon-shogi-autoplay-speed',String(ms))}catch{}
 if(autoplay){stopAutoplay();startAutoplay()}else renderStudio();
}
function stopAutoplay(){if($('demoPlay'))$('demoPlay').textContent=lesson&&lesson.index===lesson.moves.length?'再度再生':'再生';if(autoplay){clearInterval(autoplay);autoplay=null}if($('autoReplay')){$('autoReplay').textContent=window.Plus?.kids?.()?'▶ じどうさいせい':'▶ 自動再生';$('autoReplay').setAttribute('aria-pressed','false')}}
function startAutoplay(){
 if(autoplay){stopAutoplay();return}
 const count=lesson?lesson.moves.length:game.moves.length;
 if(!count||lesson?.kind==='puzzle')return;
 if((lesson?lesson.index:review??count)>=count)navigate(0);
 const step=()=>{
  const idx=lesson?lesson.index:review??0;
  if(idx>=count){stopAutoplay();return}
  if(lesson?.demo)playSound(lesson.states[idx].b[lesson.moves[idx].to]?'take':'move');
  navigate(idx+1,true);
  if(idx+1===count){
   stopAutoplay();
   if(lesson?.kind==='trial')RecordReview.paint();
   if(lesson?.branch)render();
   if(lesson?.demo&&!lesson.branch&&Scroll.lookup.has(lesson.title)){
    cutin(lesson.title,false,document.body.classList.contains('plus-reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches);
    if(sound&&fx.voice)Voices.say(lesson.title)
   }
  }
 };
 autoplay=setInterval(step,lesson?.demo?Math.round(autoplaySpeed*1.15):autoplaySpeed);
 if(lesson?.demo)step();else renderStudio();
}
function updateThinking(){if(!$('thinking'))return;$('thinking').hidden=!busy;if(busy){$('thinkingText').textContent=thinkingProgress?`候補を比較しています… ${Math.max(1,Math.round(thinkingProgress.elapsed/1000))}秒`:'候補を比較しています…';$('stopThinking').textContent=thinkingKind==='move'?'一時停止':'中止'}}
function scoreLabel(score,turn){if(Math.abs(score)>80000)return score>0?'詰みを読む':'詰まされる可能性';const v=score*turn;return Math.abs(v)<80?'ほぼ互角':`${v>0?'先手':'後手'}寄り ${Math.abs(v)}`}
function analyzePosition(){if(busy||lesson)return;if(!game.result){game.unrated=true;if(game.prefs?.story)game.assisted=true;save()}const origin=E.clone(display());analysisResult=null;analysisSource=origin;if($('analysisPanel')){$('analysisPanel').hidden=false;$('analysisPanel').innerHTML='<p class="muted" role="status">分析中…</p>'}askEngine(origin,E.studyOptions(),true,r=>{analysisResult=r;analysisSource=origin;hintLine=null;hintMarks=[]});thinkingKind='analysis';updateThinking()}
function showVariation(candidate){if(!analysisSource)return;stopAutoplay();const origin=E.clone(analysisSource),meta={review,result:analysisResult,state:analysisSource};let states=[origin],moves=[];for(const m of candidate.pv){let s=states.at(-1);if(!cachedLegal(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))break;moves.push(m);states.push(E.apply(s,m))}lesson={kind:'castle',title:'候補手の読み筋',states,moves,index:Math.min(1,moves.length),analysisOrigin:meta,notes:states.map(()=> '下の矢印で進めます。相手の応手も含むAIの候補です。')};analysisResult=null;hintMarks=[];selected=null;render()}
function practicePosition(source,heading){const state=E.clone(source?.b?source:display());modal(heading||'この局面から練習する',`<p class="fulltext">現在の局面からAIと指し直せます。元の棋譜は残り、この練習は戦績に含めません。</p><label for="practiceSide">あなたが指す側</label><select id="practiceSide"><option value="1">先手</option><option value="-1">後手</option></select><button class="primary full" id="beginPractice">練習を始める</button>`);$('practiceSide').value=String(state.turn);$('beginPractice').onclick=()=>startPractice(state,+$('practiceSide').value,game.level)}
function startPractice(state,human,level){const cur=pausedGame||game;if(cur.moves.length&&!cur.result&&typeof confirm==='function'&&!confirm('進行中の対局があります。この局面からの練習に切り替えてもよろしいですか？（元の対局は棋譜に残ります）'))return;coach=null;stopAI();stopAutoplay();if(pausedGame){game=pausedGame;pausedGame=null}archiveCurrent();game={state,states:[E.clone(state)],moves:[],mode:'ai',level,human,result:null,counted:false,practice:true,base:E.clone(state),pace:'standard',started:new Date().toISOString()};lesson=null;review=null;selected=null;hintLine=null;hintMarks=[];analysisResult=null;flipped=human===-1;save();$('modal').close();render();maybeAI()}
function puzzleHint(){if(lesson?.feedback){delete lesson.feedback;render()}if(!lesson||lesson.kind!=='puzzle'||lesson.solved)return;if(!lesson.hintShown){lesson.hintShown=true;toast(lesson.solution?fullNames[lesson.solution[lesson.index].drop||Math.abs(display().b[lesson.solution[lesson.index].from])]+'で王手をかけます。':lesson.notes[0]);render();return}const s=display(),mates=lesson.solution?[lesson.solution[lesson.index]]:cachedLegal(s).filter(m=>{let n=E.apply(s,m);return E.check(n)&&!E.legal(n).length});if(mates.length){let m=mates[0];selected=m.from<0?{from:-1,drop:m.drop}:{from:m.from};hintMarks=[m.to];toast(`${notation(s,m)}を考えてみましょう。`);render()}}
function openPuzzle(i,{drill,course,variation=0}={}){clearPuzzleToast();if(document.body.classList.contains('inLobby'))document.dispatchEvent(new Event('shogi-record-opened'));if($('modal').open)$('modal').close();coach=null;stopAI();stopAutoplay();lesson=puzzle(...puzzleDefs[i]);lesson.problemIndex=i;lesson.drill=drill;lesson.course=!!course;lesson.variations=puzzleDefs[i].variations;
lesson.variation=variation%(lesson.variations?.length||1);
lesson.solution=lesson.variations?.[lesson.variation]||puzzleDefs[i][4];lesson.depth=lesson.solution?.length||1;selected=null;hintLine=null;hintMarks=[];analysisResult=null;flipped=false;render()}
function renderStudio(){
 updateThinking();const inPuzzle=lesson?.kind==='puzzle';$('autoReplay').disabled=!!inPuzzle||!(lesson?lesson.moves.length:game.moves.length);const kMode=!!window.Plus?.kids?.();$('autoReplay').textContent=autoplay?(kMode?'Ⅱ とめる':'Ⅱ 再生を止める'):(kMode?'▶ じどうさいせい':'▶ 自動再生');$('autoReplay').setAttribute('aria-pressed',String(!!autoplay));
 if($('autoReplay')&&!$('autoplaySpeed')){const sel=document.createElement('select');sel.id='autoplaySpeed';sel.setAttribute('aria-label','再生速度');sel.innerHTML='<option value="1800">遅い</option><option value="1000">標準</option><option value="500">速い</option>';sel.onchange=()=>setAutoplaySpeed(+sel.value);$('autoReplay').after(sel)}
 if($('autoplaySpeed')){$('autoplaySpeed').value=String(autoplaySpeed);$('autoplaySpeed').disabled=!!inPuzzle;}
 $('analyzePosition').disabled=busy||!!lesson||!game.result&&review===null&&!playable();$('practiceHere').hidden=!!lesson||review===null||!game.state.b.includes(8)||!game.state.b.includes(-8);$('returnGame').hidden=!lesson&&review===null&&!pausedGame;
 $('returnGame').textContent=lesson?.analysisOrigin?'分析した局面に戻る':pausedGame?'進行中の対局に戻る':'対局に戻る';
 $('analysisPanel').hidden=!analysisResult;if(analysisResult){const r=analysisResult,origin=analysisSource;$('analysisPanel').innerHTML=`<div class="analysisheading"><strong>${r.depth?scoreLabel(r.score,origin.turn):'時間内に読み切れませんでした'}</strong><span>AIの目安</span></div><p class="muted">${r.depth?'数値は先手・後手の有利さの目安です（歩1枚≒100）。確定した勝敗ではありません。':'「AIの考える時間」を長くして試してください。'}</p><p class="fulltext">${comparePlay(origin,r)}</p>${(r.candidates||[]).map((c,i)=>`<button class="candidate" data-line="${i}"><span>${i===0?'有力候補':'別案 '+i}</span><strong>${notation(origin,c.move)}</strong><small>${i===0?'読み筋を見る':`差 ${Math.max(0,r.candidates[0].score-c.score)}`}</small></button>`).join('')}`;if(!lesson){const b=document.createElement('button');b.className='outline full';b.textContent='推奨手・詰み・詰めろを詳しく解析';b.onclick=()=>{if($('detailsDrawer').open)$('detailsDrawer').close();$('reviewAnalyze').click()};$('analysisPanel').appendChild(b)}document.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>showVariation(r.candidates[+b.dataset.line]))}
 const context=$('boardContext');context.hidden=!lesson&&review===null&&!focusMode&&!engineError;
 if(lesson?.kind==='trial'){context.hidden=true}
 else if(lesson){context.innerHTML=inPuzzle?`<span>${lesson.solved?'✓ クリア':`あと${lesson.depth-lesson.index}手`}</span><button id="lessonHelp" ${lesson.solved?'disabled':''}>${lesson.hintShown?'一手を見る':'ヒント'}</button><button id="nextProblem" ${lesson.drill?'':'hidden'}>${lesson.drill&&lesson.solved&&(lesson.drill==="repeat"?lesson.depth===5:lesson.drill==="retry"?!Plus.training().retry:Plus.training().done===3)?"本陣へ":"次へ"}</button>`:`<button id="lessonPrev" ${lesson.index===0?'disabled':''}>‹ 前</button><span>${lesson.index}/${lesson.moves.length}手</span><button id="demoPlay">${autoplay?"停止":lesson.index===lesson.moves.length?"再度再生":"再生"}</button><button id="demoSpeed" title="再生速度">${autoplaySpeed===500?'2x':autoplaySpeed===1800?'0.5x':'1x'}</button><button id="lessonNext" ${lesson.index===lesson.moves.length?'disabled':''}>次 ›</button>`;if(inPuzzle){$('lessonHelp').onclick=puzzleHint;$('nextProblem').onclick=()=>Plus.nextPuzzle()}else{$('demoPlay').onclick=startAutoplay;$('demoSpeed').onclick=()=>setAutoplaySpeed(autoplaySpeed===1000?500:autoplaySpeed===500?1800:1000);$('lessonPrev').onclick=()=>{stopAutoplay();navigate(lesson.index-1)};$('lessonNext').onclick=()=>{stopAutoplay();navigate(lesson.index+1)}}}
 else if(review!==null){context.hidden=true}
 else if(engineError){context.innerHTML='<span>AIを一時停止しています</span><button id="boardRetry">再開</button>';$('boardRetry').onclick=()=>{engineError=false;render();maybeAI()}}
 else if(focusMode){context.innerHTML=`<button id="focusHint" ${!playable()?'disabled':''}>✦ ヒント</button><button id="focusUndo" ${$('undo').disabled?'disabled':''}>↶ 待った</button><button id="focusExit">通常表示に戻る</button>`;$('focusHint').onclick=()=>$('hint').click();$('focusUndo').onclick=()=>$('undo').click();$('focusExit').onclick=()=>setFocus(false)}
 $('saveNote').textContent=storageOkay?'対局・棋譜・学習の進捗は、このブラウザに自動保存':'自動保存ができません。棋譜をファイルに保存してください。';
}
function setFocus(value){focusMode=!!value;document.body.classList.toggle('focus-mode',focusMode);$('focusMode').setAttribute('aria-pressed',String(focusMode));$('focusMode').textContent=focusMode?'通常表示に戻す':'盤面に集中';render()}
$('focusMode').onclick=()=>setFocus(!focusMode);$('export').onclick=saveRecordDialog;$('statsNav').onclick=showLibrary;$('autoReplay').onclick=startAutoplay;$('analyzePosition').onclick=analyzePosition;$('practiceHere').onclick=practicePosition;
$('stopThinking').onclick=()=>{const wasMove=thinkingKind==='move';stopAI();if(wasMove)engineError=true;toast(wasMove?'AIを一時停止しました。「再開」で続けられます。':'分析を中止しました。');render()};
for(const id of ['first','prev','next','last']){const handler=$(id).onclick;$(id).onclick=()=>{stopAutoplay();handler()}}
const recordClick=$('record').onclick;$('record').onclick=e=>{stopAutoplay();recordClick(e)};
initializeTutor();
if(extras.easy)pieceStyle='simple';look();setupEffects();
$('flip').insertAdjacentHTML('beforebegin','<button id="hyQuick">設定</button>');
$('hyQuick').onclick=()=>{if($('detailsDrawer').open)$('detailsDrawer').close();quickGuide()};
Scroll.init();
Salon.init();
setupControls();
applyTheme(theme);flipped=game.mode==='ai'&&game.human===-1;applyPieceStyle(pieceStyle);render();






// Item 10: Prompt resume vs new game when reopening an unfinished saved game.
setTimeout(()=>{
 if(!game.moves.length||game.result||$('modal').open||lesson||document.body.classList.contains('inLobby'))return;
 modal('途中の対局があります',`<p class="fulltext">${game.moves.length}手目の途中局面から自動保存されています。このまま再開しますか？</p><div class="choicegrid"><button class="primary" id="resumeSavedGame">再開する</button><button class="outline" id="startFreshGame">新規対局</button></div>`);
 $('resumeSavedGame').onclick=()=>$('modal').close();
 $('startFreshGame').onclick=()=>{$('modal').close();newGameDialog()};
},350);

window.addEventListener('beforeunload',e=>{if(!globalThis.restoringShogi&&!game.result&&game.moves.length&&!lesson){e.preventDefault();e.returnValue=''}});

// Item 17: Back button guard during active game
try{
 if(typeof history!=='undefined'&&history.pushState){
  history.pushState({shogiGuard:1},'');
  window.addEventListener('popstate',()=>{
   if(game.moves.length&&!game.result&&!lesson){
    if(typeof confirm==='function'&&!confirm('対局中です。画面を戻って終了しますか？（棋譜は自動保存されます）')){
     history.pushState({shogiGuard:1},'');
     return;
    }
   }
  });
 }
}catch{}

function autoCopy(force=false){
 if(!force&&document.hidden)return;
 import('./backup.js?v=2217').then(m=>m.autoCopy(force)).catch(()=>{})
}
setInterval(()=>autoCopy(),300000);
setTimeout(()=>autoCopy(),5000);

function clearPuzzleToast(){clearTimeout(toastTimer);$('toast').classList.remove('show')}
function puzzleFeedback(n,m){
 clearPuzzleToast();
 const replies=E.legal(n),king=n.b.indexOf(n.turn*8),checked=E.check(n);
 const won=checked&&!replies.length,tiles=new Map(),parts=[];
 const mark=(i,color)=>tiles.set(i,color);
 if(won){
  const surrounding=n.b.map((_,i)=>i).filter(i=>E.attacks(n.b,king,i));
  const sealed=surrounding.filter(i=>n.b[i]*n.turn<=0);
  sealed.forEach(i=>mark(i,'sealed'));
  const checkers=n.b.flatMap((v,j)=>v>0&&E.attacks(n.b,j,king)?[j]:[]);
  const square=checkers.includes(m.to)?m.to:checkers[0];
  const nameOf=j=>coord(j)+'の'+E.names[Math.abs(n.b[j])];
  const guards=n.b.flatMap((v,j)=>v>0&&E.attacks(n.b,j,square)?[j]:[]);
  const nearby=surrounding.includes(square);
  if(checkers.length>1)parts.push(checkers.map(nameOf).join('と')+'で両王手。');
  else if(nearby&&guards.length)parts.push(nameOf(guards[0])+'が'+nameOf(square)+'を支えます。');
  else if(n.b[square]===3)parts.push(nameOf(square)+'は跳び越えて王手。合駒はできません。');
  else parts.push(nameOf(square)+'の王手。玉に逃げ道がありません。');
  const hand=n.h[1].flatMap((v,t)=>v?[E.names[t]+v+'枚']:[]);
  const seq=lesson.moves.map((move,ply)=>(ply%2?'△':'▲')+notation(lesson.states[ply],move)).join('　');
  const blocked=surrounding.filter(i=>n.b[i]<0).map(coord);
  const detail=[seq,parts.join(''),sealed.length?'緑枠の'+sealed.map(coord).join('・')+'は攻め方の利きがあるため、玉は移れません。':'',
    blocked.length?blocked.join('・')+'は玉方の駒でふさがっています。':'',
    '王手駒を取ったり、合駒をしたりして王手を消す手もありません。',
    hand.length?'実戦練習のため、詰み上がりに'+hand.join('・')+'が残ります。':''].filter(Boolean);
  if(lesson.variations){
   detail.push('応手ごとの詰み手順（全'+lesson.variations.length+'通り）');
   lesson.variations.forEach((line,j)=>{
    let pos=lesson.states[0];
    const moves=line.map((move,k)=>{
     const label=(k%2?'△':'▲')+notation(pos,move);
     pos=E.apply(pos,move);
     return label
    });
    detail.push((j===lesson.variation?'今回 ':'')+(j+1)+'　'+moves.join('　'))
   })
  }
  lesson.feedback={n,m,king,won,tiles,text:parts.join(''),detail,checked};return
 }else{
  if(!checked)parts.push('王手になっていません。');
  const groups=[['逃げ道',r=>r.from===king&&!n.b[r.to],'escape'],['駒取り',r=>n.b[r.to],'capture'],['合駒',r=>checked&&r.from!==king&&!n.b[r.to],'block']];
  for(const [label,test,color] of groups){
   const a=replies.filter(test);if(!a.length)continue;
   a.forEach(r=>mark(r.to,color));
   const examples=[...new Set(a.map(r=>notation(n,r)))];
   parts.push(label+' '+examples.slice(0,3).join('・')+(examples.length>3?' ほか'+(examples.length-3)+'通り':''))
  }
  if(checked)parts.unshift(lesson.depth-lesson.index>1?'正解手順と異なります。応手例':'まだ詰みません。')
 }
 const defence=replies.find(r=>r.from===king&&!n.b[r.to])||replies.find(r=>n.b[r.to])||replies[0];
 const summary=!checked?'王手になっていません。':defence?'△'+notation(n,defence)+(n.b[defence.to]?'で駒を取れます。':defence.from===king?'と逃げられます。':'と合駒ができます。'):'王手を外す手があります。';
 lesson.feedback={n,m,king,won,tiles,text:summary,checked,detail:[
  '▲'+notation(display(),m)+'　'+parts[0],...parts.slice(1),
  '青は玉の逃げ道、赤は駒取り、紫は合駒です。','「もう一度」でこの手を指し直せます。'
 ]};
}
function updatePinButton(){
 const save=$('saveWeak');
 if(!save||save.disabled||lesson?.kind!=='puzzle')return;
 const active=Plus.isWeak(lesson.problemIndex);
 save.textContent=active?'保存済み・解除':'苦手に保存';
 save.setAttribute('aria-pressed',String(active));
 save.setAttribute('aria-label',active?'保存済み・苦手から解除':'苦手に保存')
}
document.addEventListener('shogi-pins-changed',updatePinButton);
function paintPuzzle(){
 const strip=$('puzzleStrip');if(!strip)return;
 $('mateInfo')?.remove();$('saveWeak')?.remove();
 if(lesson?.kind!=='puzzle')return;
 const f=lesson.feedback;
 const save=document.createElement('button');save.id='saveWeak';
 save.setAttribute('aria-live','polite');
 if(f)$('lessonHelp').replaceWith(save);else $('lessonHelp').after(save);
 const i=lesson.problemIndex;
 save.onclick=()=>{
  if(save.disabled)return;
  const removing=Plus.isWeak(i);
  save.disabled=true;save.textContent=removing?'解除中…':'保存中…';
  const ok=Plus.toggleWeak(i);
  if(!ok)toast('保存状態を変更できません。空き容量を確認してください。');
  requestAnimationFrame(()=>{if(save.isConnected){save.disabled=false;updatePinButton()}})
 };
 updatePinButton();
 if(!f)return;
 const info=document.createElement('button');info.id='mateInfo';info.setAttribute('aria-live','polite');
 info.title='タップで解説を開く';
 const headline=document.createElement('strong'),message=document.createElement('span');
 headline.textContent=f.won?'正解！':f.checked?'まだ詰みません':'もう一歩';
 if(f.won){
  const badge=document.createElement('b');
  badge.className='mateBadge';
  badge.textContent=(f.n.turn===-1?'先手':'後手')+' 詰み';
  headline.append(badge);
 }
 message.textContent=f.text;
 info.append(headline,message);
 info.onclick=()=>{
  modal('詰将棋の解説','<div class="fulltext" id="mateDetail"></div><button class="full primary" id="backMate">盤面に戻る</button>');
  for(const line of f.detail){const p=document.createElement('p');p.textContent=line;$('mateDetail').append(p)}
  $('backMate').onclick=()=>$('modal').close()
 };
 strip.prepend(info);
 for(const [i,color] of f.tiles)$('board').querySelector('[data-i="'+i+'"]').classList.add('mate-'+color);
 if(f.checked){
  const a=f.n.b.findIndex((v,i)=>v*f.n.turn<0&&E.attacks(f.n.b,i,f.king));
  if(a<0)return;
  const xy=i=>{i=flipped?80-i:i;return [10*(i%9)+5,10*Math.floor(i/9)+5]};
  const [x,y]=xy(a),[u,v]=xy(f.king),angle=Math.atan2(v-y,u-x);
  $('board').insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="mateArrow" viewBox="0 0 90 90"><g transform="translate('+x+' '+y+') rotate('+angle*180/Math.PI+')"><path d="M3 0H'+(Math.hypot(v-y,u-x)-3)+'l-1.8 -1.4m1.8 1.4l-1.8 1.4" fill="none" stroke="#9d1b11" stroke-width=".95"/></g></svg>')
 }
}
