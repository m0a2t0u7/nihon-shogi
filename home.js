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
 const artNames=['月下の一手','紅葉の間','富士の夜明け',
 ...'春の対局 竹林の静寂 紅葉の京都 雪の城 月夜の棋士 黄金の龍 金屏風と双鶴 星空の対局 瀬戸内の夏 雨の京都 夏祭り 藤の庭園 荒波と王将 名人の書斎 蛍の夕べ 鳳凰 王将の風格 紺碧の王金銀 と金 盤上の攻防 蒔絵の駒箱 宿命の対決 黄金の王将 トイ将棋 飛車の一閃 和紙と桜 ドット王将 ジュエル 和風ポップ にゃんこ棋士'.split(' '),
 ...Scroll.rows.map(r=>r.name)];
 function decorate(node,i){
  if(i<3)return;
  node.classList.add('illustrated');
  if(i<33){
   const t=i-3;
   node.style.backgroundImage='url(assets/views'+Math.floor(t/5)+'.webp)';
   node.style.backgroundPosition='center '+(t%5*25)+'%';
   node.style.backgroundSize='100% 500%';
  }else{
   const art=Scroll.banner(Scroll.rows[i-33]).firstChild;
   node.append(art);
  }
  const title=document.createElement('b');title.textContent='日本将棋';node.append(title);
 }
 function backgroundMenu(){
  const current=Plus.training().theme;
  modal('ホームの背景　全'+artNames.length+'枚','<div id="artGrid"></div>');
  const grid=$('artGrid'),fragment=document.createDocumentFragment();
  artNames.forEach((name,i)=>{
   const b=document.createElement('button');
   b.id='artPick'+i;b.className='artPick';
   b.setAttribute('aria-pressed',String(i===current));
   b.innerHTML='<div class="dawn art'+i+'"></div>'+(i===current?'✓ ':'')+name;
   decorate(b.firstChild,i);
   b.onclick=()=>{Plus.setArt(i);$('modal').close();draw(false)};
   fragment.append(b);
  });
  grid.append(fragment);
  $('modal').scrollTop=0;

 }
 const icon=(k)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
 Object.assign(icons,{
  home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',
  record:'M5 3H19V21H5Z M8 8H16 M8 12H16 M8 16H13',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15 M21 10L16 15',
  audio:'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 6Q24 12 19 18',
  settings:'M2 6H6 M10 6H22 M2 18H14 M18 18H22 M8 4A2 2 0 1 0 8.1 4 M16 16A2 2 0 1 0 16.1 16 M2 12H10 M14 12H22 M12 10A2 2 0 1 0 12.1 10'
 });
 function front(g,resume,label){
  const t=Plus.training(),kids=Plus.kids();
  const menu=(id,k,txt)=>'<button id="'+id+'">'+icon(k)+'<span>'+txt+'</span></button>';
  const title=resume?(kids?'つづきから':'対局を続ける'):(kids?'たいきょくする':'対局する');
  const last=archive.find(a=>a.result&&a.moves?.length);
  return '<div class="fujiTop"><button id="personal"><i></i><span>'+esc(Plus.name())+'<small>'+esc(standing(ranked))+'　対象 '+ranked.length+'局／累計 '+totalGames()+'局</small></span></button>'+
   '<button id="quickSound" aria-label="'+(sound?'音をオフにする':'音をオンにする')+'">'+icon(sound?'audio':'mute')+'</button><button id="quickSettings" aria-label="設定">'+icon('settings')+'</button></div>'+
   '<div class="dawn art'+t.theme+'" role="img" aria-label="日本将棋　'+artNames[t.theme]+'"></div>'+
   '<section class="court">'+row(resume?'resumeMe':'matchMe',title,resume?g.moves.length+'手目まで ・ '+label:'AI '+E.ordered.length+'段階 ・ ふたり対局','match')+
   '<div class="pair">'+(resume?menu('matchMe','match',kids?'あたらしく':'新しい対局'):menu('storyMe','match',kids?'ものがたり':'物語対局'))+menu('studyMe','study',kids?'まなぶ':'学ぶ')+'</div>'+
   '</section><section class="court dailyCourt"><h2>'+(kids?'きょうのけいこ':'今日の稽古')+'<small>'+(t.streak?t.streak+'日連続で正解':'毎日 3問')+'</small></h2>'+
   '<button id="drillMe"><i></i><span>'+(t.depth?t.depth+'手詰めに挑戦':'全問達成！もう一度')+'<small><progress max="3" value="'+t.done+'"></progress> '+t.done+' / 3</small></span><em>'+(t.depth?'挑戦':'復習')+'</em></button>'+
   (t.retry?row('retryMe','間違えた詰将棋　'+t.retry+'問','','resume'):'')+
   row('rankMe','棋力と昇級条件',target(),'record')+
   row('latestMe',last?'前の対局を振り返る':'棋譜と戦績を見る',last?last.moves.length+'手 ・ '+esc(last.result.text||'終局'):'','record')+
   '<div class="paths">'+row('shelfMe','将棋の本棚',t.due?'復習 '+t.due+'件':'戦術図鑑 ・ 読了 '+t.books+'/36','study')+
   (resume?row('storyMe','物語対局','全3章 ・ 36局','match'):'')+
   '</div></section><div class="homeDock">'+menu('topMe','home','ホーム')+menu('navSide','record','棋譜')+menu('albumMe','album','図鑑')+menu('pageMe','profile','マイページ')+'</div>';
 }
 function draw(mine,keep=false){
  const scroll=keep?home.scrollTop:0;
  profile=mine;
  const g=pausedGame||game;
  const resume=(g.practice||started||g.moves.length)&&!g.result;
  home.classList.toggle('atDawn',!mine);
  const stages=esc($('stageSummary').textContent);
  const label=g.practice?'局面練習':g.mode==='ai'?'AI '+rankName(g.level):'ふたり対局';

  home.innerHTML=mine?'<div class="lobbyWrap"><div class="lobbyTop"><button id="personal"><i></i><span>'+(mine?esc(Plus.name()):'マイページ')+'<small>'+standing(ranked)+'（対象 '+ranked.length+'／累計 '+totalGames()+'局）'+'</small></span></button><button id="navSide">'+(mine?'‹ ホーム':'棋譜・戦績')+'</button></div>'+
   '<h1>'+(Plus.kids()?'じぶんのぺーじ':'マイページ')+'</h1>'+rankCard()+row('profileRank','昇級条件と相手別の勝率','挑戦する')+Plus.journey()+row('shelfMe','将棋の本棚','読書と復習')+row('moreMe','名前・表示・読み上げ',esc(Plus.name()))+row('awardMe','称号・認定証・棋風')+row('faceMe','自分のアイコン','選択・解放状況')+row('artMe','ホームの背景',artNames[Plus.training().theme])+row('roomMe','対局室',stages)+row('soundMe','演出・効果音・ボイス',sound?'音 ON':'音 OFF')+row('pieceMe','駒の文字',pieceStyle==='simple'?'大きな字':'標準')+row('confirmMe','指す前の確認',confirmMove?'ON':'OFF')+row('scoreMe','戦績と推定棋力')+row('copyMe','バックアップ・復元')+'<p class="localnote">日本将棋 v'+esc(document.querySelector('meta[name="application-version"]').getAttribute('content'))+'　｜　級・段はゲーム内の目安です</p></div>':'<div class="fujiWrap '+(fx.enabled?'':'still')+'">'+front(g,resume,label)+'</div>';
  if(Plus.kids()){
   const words={matchMe:resume?'あたらしく':'たいきょく',shelfMe:'しょうぎのほん',latestMe:'きふをみる',navSide:mine?'‹ ほーむ':'きふ',resumeMe:'つづきから',studyMe:'まなぶ',albumMe:'わざずかん',storyMe:'ものがたり',pageMe:'じぶんのぺーじ',topMe:'ほーむ',rankMe:'きょくりょくと しょうきゅう',profileRank:'しょうきゅうじょうけんと しょうりつ',awardMe:'しょうごう・にんていしょう',artMe:'ほーむの はいけい',scoreMe:'せいせきと きょくりょく',copyMe:'ばっくあっぷ・ふくげん',faceMe:'かおをえらぶ',soundMe:'おととひかり',pieceMe:'こまのもじ',roomMe:'へやをえらぶ',confirmMe:'さすまえに かくにん',moreMe:'なまえと みえかた'};
   for(const [id,t] of Object.entries(words))if($(id)?.querySelector('span'))$(id).querySelector('span').firstChild.textContent=t;
  }
  Salon.portrait($('personal').firstChild);
  if(mine)$('personal').setAttribute('aria-label',Plus.name()+'、'+standing(ranked)+'、アイコンを変更');
  home.scrollTop=scroll;
  if(!mine)decorate(home.querySelector('.dawn'),Plus.training().theme);
  const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
  const click=id=>()=>$(id).click();
  bind('personal',mine?Salon.myIcon:()=>draw(true));
  bind('quickSound',()=>{$('sound').click();draw(false,true)});
  bind('quickSettings',()=>draw(true));
  bind('topMe',()=>draw(false));
  bind('drillMe',()=>Plus.drill(Plus.training().done===3?'repeat':'today'));
  bind('retryMe',()=>Plus.drill('retry'));
  bind('latestMe',()=>{
   const last=archive.find(a=>a.result&&a.moves?.length);
   if(!last)return showLibrary();
   try{openSavedGame(ShogiSession.restore(last))}catch{showLibrary()}
  });
  bind('artMe',backgroundMenu);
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
  bind('rankMe',showStats);bind('profileRank',showStats);bind('scoreMe',showStats);bind('storyMe',Plus.story);bind('moreMe',()=>Plus.settings(()=>draw(true,true)));bind('awardMe',Plus.awards);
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
 $('modal').addEventListener('close',()=>{if(!home.hidden&&!profile)draw(false,true)});
 $('salon').addEventListener('close',()=>{if(!home.hidden)draw(profile,true)});
 document.addEventListener('click',e=>{
  if(e.target.closest('#startGame'))started=true;
  if(!home.hidden&&e.target.closest('#startGame,[data-puzzle],[data-castle],[data-branch],#beginPractice,#watchOpening'))hide();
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
