(() => {
 const home=document.createElement('div');
 home.id='lobby';
 home.setAttribute('role','main');
 document.body.append(home);
 const brand=document.querySelector('.brand');
 brand.href='#home';
 brand.setAttribute('aria-label','ホームに戻る');
 brand.querySelector('span').textContent='ホーム';
 const layers=[...document.querySelectorAll('body>main,body>header,body>footer')];
 let profile=false,started=false;
 try {started=!!localStorage.getItem('nihon-shogi-game')}catch{}
 function hide(){
  Plus.startClock();
  home.hidden=true;
  layers.forEach(l=>l.inert=false);
  document.body.classList.remove('inLobby');
  window.scrollTo(0,0);
 }
 function enter(){
  if(home.isConnected&&!home.hidden&&home.innerHTML)Plus.pause();else if(home.hidden)Plus.pause();
  stopAutoplay();
  stopAI();
  coach=null;selected=null;
  clearChoice();
  document.body.classList.remove('navOpen');
  layers.forEach(l=>l.inert=true);
  home.hidden=false;
  document.body.classList.add('inLobby');
  draw(false);
 }
 const icons={
  match:'M12 2 20 6 22 22H2L4 6Z M8 9H16 M9 13H15 M7 17H17 M12 9V17',
  study:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  album:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z M18 3V7 M16 5H20',
  profile:'M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8 M4 21C4 11 20 11 20 21',
  resume:'M6 4V20L20 12Z'
 };
 function row(id,name,sub='',icon=''){
  const art=icon?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[icon]+'"/></svg>':'';
  return '<button id="'+id+'">'+art+'<span>'+name+(sub?'<small>'+sub+'</small>':'')+'</span><b aria-hidden="true">›</b></button>';
 }
 function draw(mine,keep=false){
  const scroll=keep?home.scrollTop:0;
  profile=mine;
  const g=pausedGame||game;
  const resume=(g.practice||started||g.moves.length)&&!g.result;
  const stages=esc($('stageSummary').textContent);
  const label=g.practice?'局面練習':g.mode==='ai'?'AI Lv.'+E.lv(g.level):'ふたり対局';
  const summary=g.moves.length?g.moves.length+'手目まで':'開始局面';
  home.innerHTML='<div class="lobbyWrap"><div class="lobbyTop"><button id="personal"><i></i><span>'+(mine?esc(Plus.name()):'マイページ')+'<small>'+standing(ranked)+'</small></span></button><button id="navSide">'+(mine?'‹ ホーム':'棋譜・戦績')+'</button></div>'+
   (mine?'<h1>マイページ</h1>'+rankCard()+Plus.journey()+row('shelfMe','将棋の本棚','読書と復習')+row('moreMe','名前・表示・読み上げ',esc(Plus.name()))+row('awardMe','称号・認定証・棋風')+row('faceMe','自分のアイコン','選択・解放状況')+row('roomMe','対局室',stages)+row('soundMe','演出・効果音・ボイス',sound?'音 ON':'音 OFF')+row('pieceMe','駒の文字',pieceStyle==='simple'?'一文字':'標準')+row('confirmMe','指す前の確認',confirmMove?'ON':'OFF')+row('scoreMe','戦績と推定棋力')+row('copyMe','バックアップ・復元'):
   '<div class="hero"><small>NIHON SHOGI</small><h1>日本将棋</h1><span>一手を、愉しむ。</span></div>'+
   (resume?row('resumeMe','対局を続ける',summary+' ・ '+label,'resume'):'')+
   row('matchMe',resume?'新しい対局':'対局する','AI 22段階 ・ ふたり対局','match')+
   row('shelfMe','将棋の本棚','戦術図鑑 ・ 詰めろ ・ 歴史','study')+row('studyMe','学ぶ','詰将棋 ・ 戦法 ・ 受け方','study')+
   row('albumMe','演出図鑑','技とボイスを楽しむ','album')+
   row('storyMe','物語対局','全3章 ・ 36局','match')+row('pageMe','マイページ','アイコン ・ 設定 ・ バックアップ','profile'))+'</div>';
  if(Plus.kids()){
   const words={matchMe:'たいきょく',resumeMe:'つづきから',studyMe:'まなぶ',albumMe:'わざずかん',storyMe:'ものがたり',pageMe:'じぶんのページ',faceMe:'かおをえらぶ',soundMe:'おととひかり',pieceMe:'こまのもじ',roomMe:'へやをえらぶ',confirmMe:'さすまえに かくにん',moreMe:'なまえと みえかた'};
   for(const [id,t] of Object.entries(words))if($(id))$(id).querySelector('span').firstChild.textContent=t;
  }
  Salon.portrait($('personal').firstChild);
  if(mine)$('personal').setAttribute('aria-label',Plus.name()+'、'+standing(ranked)+'、アイコンを変更');
  home.scrollTop=scroll;
  const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
  const click=id=>()=>$(id).click();
  bind('personal',mine?Salon.myIcon:()=>draw(true));
  bind('pageMe',()=>draw(true));
  bind('navSide',mine?()=>draw(false):showLibrary);
  bind('resumeMe',()=>{
   hide();
   if(lesson)lesson.analysisOrigin=null;
   returnGame();
  });
  bind('matchMe',newGameDialog);
  bind('shelfMe',Plus.shelf);bind('studyMe',click('learnNav'));
  bind('albumMe',click('bookLink'));
  bind('faceMe',Salon.myIcon);
  bind('roomMe',click('stageButton'));
  bind('scoreMe',showStats);bind('storyMe',Plus.story);bind('moreMe',()=>Plus.settings(()=>draw(true,true)));bind('awardMe',Plus.awards);
  bind('copyMe',()=>{showLibrary();$('openBackup').click()});
  bind('pieceMe',()=>{applyPieceStyle(pieceStyle==='simple'?'full':'simple');draw(true,true)});
  bind('confirmMe',()=>{$('confirmMode').click();draw(true,true)});
  bind('soundMe',()=>{
   const panel=$('fxPanel'),slot=document.createComment('fx');
   panel.before(slot);
   const was=panel.open;
   modal('演出・音','');
   $('modalBody').append(panel);
   panel.open=true;
   $('modal').scrollTop=0;
   $('modal').addEventListener('close',()=>{
    panel.open=false;
    panel.ontoggle();
    slot.replaceWith(panel);
    panel.open=was;
    if(!home.hidden)draw(true,true);
   },{once:true});
  });
 }
 brand.onclick=e=>{e.preventDefault();enter()};
 $('compactNav').textContent='ホーム';
 $('compactNav').onclick=enter;
 $('salon').addEventListener('close',()=>{if(!home.hidden)draw(profile,true)});
 document.addEventListener('click',e=>{
  if(e.target.closest('#startGame'))started=true;
  if(!home.hidden&&e.target.closest('#startGame,[data-puzzle],[data-castle],#beginPractice'))hide();
 },true);
 document.addEventListener('shogi-record-opened',hide);
 const back=window.shogiBack||(()=>false);
 window.shogiBack=()=>{
  if(document.querySelector('dialog[open]'))return back();
  if(home.hidden){enter();return true}
  if(profile){draw(false);return true}
  return false;
 };
 enter();
})();

// Play feedback in the current top layer, independent of button replacement.
document.addEventListener('click',event=>{
 const key=event.target.closest?.('button');
 if(!key||key.disabled||key.closest('#board')||!key.animate||!fx.enabled||
    document.body.classList.contains('plus-reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const rect=key.getBoundingClientRect();
 if(!rect.width)return;
 const x=event.detail?event.clientX:rect.left+rect.width/2;
 const y=event.detail?event.clientY:rect.top+rect.height/2;
 key.animate([{scale:'1'},{scale:'.965',offset:.27},{scale:'1.012',offset:.75},{scale:'1'}],{duration:210,easing:'ease-out'});
 requestAnimationFrame(()=>{
  const layer=Array.from(document.querySelectorAll('dialog[open]')).find(d=>d.contains(document.activeElement))||document.body;
  const ring=document.createElement('span');
  ring.className='tapGold';ring.setAttribute('aria-hidden','true');
  ring.style.left=x+'px';ring.style.top=y+'px';
  layer.append(ring);
  ring.animate([{transform:'scale(.2)',opacity:1},{transform:'scale(' + [.74,1,1.32][fx.level]+')',opacity:0}],{duration:370,easing:'ease-out'});
  setTimeout(()=>ring.remove(),400);
 });
},true);
