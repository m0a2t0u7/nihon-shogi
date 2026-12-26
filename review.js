'use strict';
// The analysis belongs to one ply in one game. Trial moves live only in lesson.
const RecordReview=(()=>{
 const el=id=>document.getElementById(id);
 const nav=el('reviewNav'), actions=el('reviewActions'), analyze=el('reviewAnalyze');
 const status=el('reviewStatus'), room=nav.closest('.room');
 let ticket=0, pending=null, report=null;
 const same=(a,b)=>a&&b&&a.from===b.from&&a.to===b.to&&!!a.promote===!!b.promote&&(a.drop||0)===(b.drop||0);
 const describe=(s,m)=>(s.turn===1?'▲':'△')+notation(s,m);
 function origin(s,m){
   if(m.from<0)return '';
   const ambiguous=cachedLegal(s).some(other=>other.from!==m.from&&other.from>=0&&other.to===m.to&&
     s.b[other.from]===s.b[m.from]&&!!other.promote===!!m.promote);
   return ambiguous?'（'+coord(m.from)+'から）':'';
 }
 const current=r=>r&&r.game===game&&r.ply===review&&(!lesson||lesson.kind==='trial');
 // Opening the active game's own archive entry must keep its rating and
 // story flags on the live game, even when reviewing an earlier ply.
 function sameUnfinished(a,b){
   return !a.result&&!b.result&&a.started===b.started&&a.mode===b.mode&&a.human===b.human&&
     a.moves.length===b.moves.length&&a.moves.every((m,i)=>same(m,b.moves[i]))&&
     E.key(a.states[0])===E.key(b.states[0])&&E.key(a.state)===E.key(b.state);
 }
 const rated=()=>(!pausedGame||game===pausedGame)&&!game.result&&game.mode==='ai'&&game.rated&&!game.unrated&&!game.assisted&&!game.practice;
 const story=()=>(!pausedGame||game===pausedGame)&&!game.result&&game.prefs?.story&&!game.assisted;

 function cancel(){
   if(!pending)return;
   pending.worker.terminate();
   clearTimeout(pending.timer);
   pending=null;
 }
 function paint(){
   if(!current(report))report=null;
   if(!current(pending)||lesson)cancel();
   const trial=lesson?.kind==='trial', reading=trial||(!lesson&&review!==null);
   actions.hidden=!reading;
   room.classList.toggle('readingRecord',reading);
   nav.hidden=!reading&&(!!lesson||!!selected||busy||!!coach||engineError||focusMode);
   if(nav.hidden)return;
   const pos=trial?lesson.index:review??game.moves.length;
   const total=(trial?lesson:game).moves.length;
   el('reviewPrev').disabled=pos===0;
   const live=!reading&&!game.result&&!pausedGame;
   nav.classList.toggle('liveMatch',live);
   el('reviewNext').hidden=live;
   el('reviewNext').disabled=pos===total;
   el('reviewPosition').textContent=live?'対局中 · '+pos+'手':pos+' / '+total+' 手';
   el('reviewPosition').setAttribute('aria-label',(trial?'試し指し ':'')+total+'手中の'+pos+'手目');
   const label=trial&&lesson.replay?(autoplay?'停止':pos===total?'再生':'続き'):trial?'読み筋':pending?'中止':report?'結果':'解析';
   analyze.querySelector('strong').textContent=label;
   const note=analyze.querySelector('small');
   note.textContent=!pending&&!report&&!trial?(rated()?'棋力推定対象外へ':story()?'攻略対象外へ':''):'';
   note.hidden=!note.textContent;
   analyze.title=(trial&&lesson.replay?label:trial?'読み筋を最初から試す':pending?'解析を中止':report?'解析結果を開く':'この局面を解析')+(note.textContent?' · '+note.textContent:'');
   analyze.disabled=busy;
   analyze.classList.toggle('cancelReview',!!pending);
   el('boardReturn').hidden=trial;
   el('graphReturn').hidden=trial||!reading||!game.result||!game.moves.length;
   el('graphReturn').onclick=()=>Plus.analyze();
   el('reviewBack').hidden=!trial;
   if(!reading)return;
   const side=display().turn===1?'先手':'後手';
   if(trial){
     const end=!legal.length;
     el('opponentName').textContent=flipped?'先手':'後手';
     el('selfName').textContent=flipped?'後手':'先手';
     el('opponentSub').textContent=el('selfSub').textContent='試し指し';
     el('boardState').textContent='試し指し · '+(end?(E.check(display())?'詰み':'合法手なし'):side+'番');
     el('recordTitle').textContent='試し指し';
     el('modeLabel').textContent='棋譜を振り返る';
     el('boardLast').textContent=pos?'＋'+pos+'手 '+describe(lesson.states[pos-1],lesson.moves[pos-1]):review+'手目から';
     el('learnNav').classList.remove('active');
     el('playNav').classList.add('active');
     const info=end?(E.check(display())?'詰み':'合法手なし'):selected?'光るマスへ':side+'番・自由に指せます';
     status.textContent=(lesson.threat?'詰めろ（相手番を仮定）':lesson.replay||'試し指し')+' · '+(autoplay&&!end?'再生中':info);
     if(lesson.threat)el('recordTitle').textContent='仮想の相手番';
     el('guidance').textContent='この盤では両方の手を自由に指せます。元の棋譜には残りません。';
     el('returnGame').textContent='元の局面へ';
   }else{
     el('boardState').textContent=(pausedGame?'保存棋譜':'棋譜')+' · '+side+'番';
     el('boardReturn').textContent=pausedGame?'元の対局へ':'対局に戻る';
     const last=pos?describe(game.states[pos-1],game.moves[pos-1]):'初期局面';
     status.textContent=pending?'最高設定で解析中（約11秒）':report?.move?'推奨手　'+describe(display(),report.move):report?'解析済み':last+' · '+side+'番';
   }
 }

 // Validate every step against the displayed position before creating a branch.
 function line(state,pv){
   const states=[E.clone(state)],moves=[];
   for(const raw of pv){
     const s=states.at(-1),m=cachedLegal(s).find(x=>same(x,raw));
     if(!m)break;
     moves.push(m);
     states.push(E.apply(s,m));
   }
   return {states,moves};
 }
 function trial(key='pv',replay=''){
   if(!current(report)||!report.move)return;
   stopAutoplay();
   const base=E.clone(game.states[review]),threat=key==='threatPV';
   if(threat)base.turn=-base.turn;
   const raw=report[key]||[],branch=line(base,raw),last=branch.states.at(-1);
   if(!raw.length||branch.moves.length!==raw.length||(key!=='pv'&&(!E.check(last)||E.legal(last).length)))return toast('手順を確認できませんでした');
   el('modal').close();
   lesson={kind:'trial',title:'試し指し',...branch,replay,threat,index:replay?0:1,notes:['試し指し'],
     analysisOrigin:{review,result:analysisResult,state:analysisSource}};
   selected=null;hintMarks=[];analysisResult=null;
   render();
   if(replay){startAutoplay();paint()}
 }
 function play(m){
   if(lesson?.kind!=='trial')return;
   const move=cachedLegal(display()).find(x=>same(m,x));
   if(!move)return;
   stopAutoplay();
   const {moves,states,index}=lesson;
   if(!same(moves[index],move)){
     lesson.replay='';
     moves.splice(index,Infinity,move);
     states.splice(index+1,Infinity,E.apply(states[index],move));
   }
   lesson.index++;
   selected=null;
   playSound(states[index].b[move.to]?'take':'move');
   render();
 }
 function show(){
   if(!current(report)||lesson)return;
   const r=report,s=game.states[review];
   const pv=line(s,r.pv);
   const seq=pv.moves.map((m,i)=>'<span>'+esc(describe(pv.states[i],m)+origin(pv.states[i],m))+'</span>').join(' ');
   const row=(label,value)=>value?'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>':'';
   modal((review?review+'手目の局面':'初期局面')+' · '+(s.turn===1?'先手':'後手')+'番',
     '<section id="reviewResult">'+
     (r.move?'<div class="reviewLead"><div>推奨手<strong>'+esc(describe(s,r.move))+'</strong>'+esc(origin(s,r.move))+'</div><button class="primary" id="reviewTry">盤で試す</button></div>':'')+
     '<p>'+esc(r.reason)+'</p><p>'+esc(comparePlay(s,r))+'</p>'+
     (seq?'<div class="reviewLine"><b>読み筋</b> '+seq+'</div>':'')+
     (seq?'<div class="reviewPlays"><button id="replayBest">推奨手を再生</button>'+
       (r.matePV?.length?'<button id="replayMate">詰みを再生</button>':'')+
       (r.threatPV?.length?'<button id="replayThreat">詰めろを再生（相手番を仮定）</button>':'')+'</div>':'')+
     '<dl>'+row('実戦との差',r.difference)+row('詰み',r.mate)+row('詰めろ',r.threat)+'</dl>'+
     '<p class="reviewLimits">'+esc(r.limits)+'</p>'+
     '<button class="outline full" id="reviewClose">棋譜に戻る</button></section>');
   el('modal').scrollTop=0;
   if(r.move)el('reviewTry').onclick=()=>trial();
   for(const [id,key,name] of [['Best','pv','推奨手'],['Mate','matePV','詰み筋'],['Threat','threatPV','詰めろ']]){
     const btn=el('replay'+id);
     if(btn)btn.onclick=()=>trial(key,name);
   }
   el('reviewClose').onclick=()=>el('modal').close();
 }
 function start(){
   if(pending){cancel();paint();return}
   if(lesson?.kind==='trial'){if(!lesson.replay)return trial();startAutoplay();paint();return}
   if(busy||lesson)return;
   stopAutoplay();
   if(report)return show();
   if(review===null)navigate(game.moves.length);
   const state=game.states[review],actual=game.moves[review]||null,id=++ticket;
   const fail=()=>{
     if(pending?.id!==id)return;
     cancel();paint();toast('解析できませんでした。もう一度お試しください。');
   };
   try{
     const worker=new Worker('review-worker.js?v=2160');
     pending={id,game,ply:review,worker,timer:setTimeout(fail,20000)};
     worker.onerror=worker.onmessageerror=fail;
     worker.onmessage=({data:r})=>{
       if(pending?.id!==id||!current(pending)||r?.id!==id)return;
       if(r.error||!Array.isArray(r.pv)||!r.reason)return fail();
       const {moves}=line(state,r.pv);
       if(r.move?!same(moves[0],r.move):cachedLegal(state).length)return fail();
       cancel();
       if(rated()||story()){
         if(story())game.assisted=true;
         game.unrated=true;save();
       }
       report={...r,game,ply:review,pv:moves};
       paint();
       if(!document.querySelector('dialog[open]')&&!document.body.classList.contains('inLobby'))show();
     };
     worker.postMessage({id,state,actual});
     paint();
   }catch{
     if(pending)fail();else toast('この環境では解析を開始できません。');
   }
 }
 el('reviewPrev').onclick=()=>{stopAutoplay();navigate((lesson?lesson.index:review??game.moves.length)-1)};
 el('reviewNext').onclick=()=>{stopAutoplay();navigate((lesson?lesson.index:review??game.moves.length)+1,true)};
 el('boardReturn').onclick=el('reviewBack').onclick=()=>returnGame();
 analyze.onclick=start;
 return {cancel,paint,play,sameUnfinished};
})();
