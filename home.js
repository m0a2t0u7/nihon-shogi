(() => {
 const home=document.createElement('div');
 home.id='lobby';
 home.setAttribute('role','main');
 document.body.append(home);
 const brand=document.querySelector('.brand');
 brand.href='#home';
 brand.setAttribute('aria-label','本陣に戻る');
 brand.querySelector('span').textContent='本陣';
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
 const sceneStart=artNames.length;
 artNames.push(...Salon.scenes);
 function decorate(node,i,showTitle=true){
  if(i<3)node.classList.add('classic');
  if(i>=3)node.classList.add('illustrated');
  if(i>=3&&i<33){
   const t=i-3;
   node.style.backgroundImage='url(assets/views'+Math.floor(t/5)+'.webp)';
   node.style.backgroundPosition='center '+(t%5*25)+'%';
   node.style.backgroundSize='100% 500%';
  }else if(i>=sceneStart){
   const layer=document.createElement("i");
   layer.className="fullScene"+(i===sceneStart?" hdScene":"");
   layer.style.background=Salon.scenePaint(i-sceneStart);
   if(i===sceneStart)layer.style.backgroundPosition="center 64%";
   if(node.closest("#lobby"))node.append(layer);else node.style.background=layer.style.background;
  }else if(i>=33){
   const art=Scroll.banner(Scroll.rows[i-33]).firstChild;
   node.append(art);
  }
  if(!showTitle&&i>=3)return;
  const title=document.createElement('b');title.textContent='将棋日和';node.append(title);
 }
 function backgroundMenu(){
  const current=Plus.training().theme;
  modal('本陣・棋士帳の背景　全'+artNames.length+'枚','<div id="artGrid"></div>');
  const grid=$('artGrid'),fragment=document.createDocumentFragment();
  grid.before(Object.assign(document.createElement('div'),{id:'artSample',innerHTML:'<div>本陣<div id="frontArt" class="artPick"></div></div><div>棋士帳<div id="bookArt" class="myBanner artPick"></div></div><strong id="artCaption" aria-live="polite"></strong><button class="primary" id="useArt">この背景にする</button>'}));
  let pending=current;
  const inspect=i=>{
   $('artPick'+pending).setAttribute('aria-pressed','false');
   pending=i;
   $('artPick'+i).setAttribute('aria-pressed','true');
   $('artCaption').textContent=artNames[i];
   for(const id of ['frontArt','bookArt']){
    const frame=$(id);
    frame.innerHTML='<div class="dawn art'+i+'"></div>';
    decorate(frame.firstChild,i,id==='frontArt');
    if(id==='bookArt'){
     const icon=document.createElement('i');frame.append(icon);Salon.portrait(icon);
     const label=document.createElement('strong');label.textContent=Plus.name();frame.append(label);
    }
   }
  };
  $('useArt').onclick=()=>{Plus.setArt(pending);$('modal').close();draw(true,true)};

  const picker=document.createElement('select');
  picker.id='scenePicker';picker.setAttribute('aria-label','本陣の背景を探す');
  picker.add(new Option('背景を探す',''));
  Salon.sceneGroups.forEach((name,k)=>picker.add(new Option(name,sceneStart+25*k)));
  picker.add(new Option('従来の風景',0));
  picker.add(new Option('カットイン絵巻',33));
  picker.add(new Option('使用中へ',current));
  picker.onchange=()=>{
   if(picker.value!=='')$('artPick'+picker.value).scrollIntoView({block:'start'});
   picker.selectedIndex=0;
  };
  $('artSample').append(picker);
  artNames.map((_,k)=>(k+sceneStart)%artNames.length).forEach(i=>{
   const name=artNames[i];
   const b=document.createElement('button');
   b.id='artPick'+i;b.className='artPick';
   b.setAttribute('aria-pressed',String(i===current));
   b.innerHTML='<div class="dawn art'+i+'"></div>'+(i===current?'✓ ':'')+name;
   decorate(b.firstChild,i);
   b.onclick=()=>inspect(i);
   fragment.append(b);
  });
  grid.append(fragment);inspect(current);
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
   '<div class="dawn art'+t.theme+'" role="img" aria-label="将棋日和　'+artNames[t.theme]+'"></div>'+
   '<section class="court">'+row(resume?'resumeMe':'matchMe',title,resume?g.moves.length+'手目まで ・ '+label:'AI '+E.ordered.length+'段階 ・ ふたり対局','match')+
   '<div class="pair">'+(resume?menu('matchMe','match',kids?'あたらしく':'新しい対局'):menu('storyMe','match',kids?'れんせん':'AI連戦'))+menu('studyMe','study',kids?'けいこ':'詰将棋・稽古')+'</div>'+
   row('easyHome','かんたん設定・遊び方','文字・盤・音のセット','settings')+
   '</section><section class="court dailyCourt"><h2>'+(kids?'きょうのけいこ':'今日の詰将棋')+'<small>'+(t.streak?t.streak+'日連続で正解':'毎日 3問')+'</small></h2>'+
   '<button id="drillMe"><i></i><span>'+(t.depth?t.depth+'手詰めに挑戦':'全問達成！もう一度')+'<small><progress max="3" value="'+t.done+'"></progress> '+t.done+' / 3</small></span><em>'+(t.depth?'挑戦':'復習')+'</em></button>'+
   (t.retry?row('retryMe','間違えた詰将棋　'+t.retry+'問','','resume'):'')+
   row('rankMe','棋力と昇級条件',target(),'record')+
   row('latestMe',last?'前の対局を振り返る':'棋譜と戦績を見る',last?last.moves.length+'手 ・ '+esc(last.result.text||'終局'):'','record')+
   '<div class="paths">'+row('shelfMe','解説を読む',t.due?'復習 '+t.due+'件':'戦術図鑑 ・ 読了 '+t.books+'/36','study')+
   (resume?row('storyMe','AI連戦','全36局','match'):'')+
   '</div></section><div class="homeDock">'+menu('topMe','home','本陣')+menu('navSide','record','棋譜')+menu('dockLearn','study','稽古')+menu('pageMe','profile','棋士帳')+'</div>';
 }
 let currentPage=0;
 Object.assign(icons,{
  medal:'M17 8A5 5 0 1 1 7 8A5 5 0 1 1 17 8 M9 12L6 21L12 18L18 21L15 12',
  mountain:'M2 4H22V20H2Z M3 18L10 10L15 16L18 13L22 18 M17 8a1 1 0 1 1-2 0a1 1 0 1 1 2 0',
  cloud:'M7 18H6A4 4 0 0 1 6 10A6 6 0 0 1 18 9A4.5 4.5 0 0 1 18 18H17 M12 21V11 M8 15L12 11L16 15',
  pen:'M4 16L16 4L20 8L8 20L3 21Z M14 6L18 10'
 });
 function myPage(stages){
  const kids=Plus.kids(),name=esc(Plus.name());
  const tabNames=kids?['せいせき','きせかえ','せってい']:['成績','着せ替え','設定'];
  const group=(title,items)=>'<section class="myGroup"><h2>'+title+'</h2><div>'+items+'</div></section>';
  const toggle=(id,key,label,on)=>'<button id="'+id+'" role="switch" aria-checked="'+on+'">'+icon(key)+'<span>'+label+'</span><small aria-hidden="true">'+(on?'ON':'OFF')+'</small><i aria-hidden="true"></i></button>';
  const st=statsSummary();
  const {win,lose,draw}=st.all;
  const summary='<section class="resultsCard"><div class="scoreTop"><i aria-hidden="true"></i><div>AI対局　'+st.total+'局<strong>'+(st.total?'勝率 '+st.rate:'最初の一局へ')+'</strong></div></div>'+
   '<div class="scoreNums"><span><b>'+win+'</b> 勝</span><span><b>'+lose+'</b> 敗</span><span><b>'+draw+'</b> 分け</span></div>'+
   (st.total?'<div class="scoreBar" aria-hidden="true"><i style="flex:'+win+'"></i><i style="flex:'+lose+'"></i><i style="flex:'+draw+'"></i></div>':'')+
   '<button id="goalMe">'+icon('medal')+'<span><small>'+(badges.games[badges.best]?'次の昇級・昇段まで':'達成した段位')+'</small>'+esc(target())+'</span>›</button></section>';
  const pages=[summary+

   group(kids?'きろく':'記録とコレクション',row('albumMe','演出図鑑','全'+Scroll.rows.length+'種の演出を見る','album')+row('profileRank','昇級条件と相手別の勝率','','match')+row('scoreMe','棋譜と戦績','','record')+row('awardMe','称号・認定証・棋風','','medal'))+
   group(kids?'まなび':'学びと達成状況',row('shelfMe','解説を読む','読書と復習','study'))+Plus.journey(),
   group(kids?'じぶん':'プロフィール',row('faceMe','自分のアイコン','選択・解放状況','profile')+row('artMe','本陣・棋士帳の背景',artNames[Plus.training().theme],'mountain'))+
   group(kids?'しょうぎばん':'盤と駒',row('setMe','着せ替えセット','盤・駒・背景・音','settings')+row('roomMe','対局室',stages,'match')+row('pieceMe','駒の文字',pieceStyle==='simple'?'大きな字':'標準','study')),
   group(kids?'たいきょく':'対局と音',toggle('confirmMe','match',kids?'さすまえにかくにん':'指す前の確認',confirmMove)+toggle('mySound','audio',kids?'おと':'対局の音',sound)+row('soundMe','サウンド設定','読み上げ・BGM・駒音・演出','audio'))+
   group(kids?'じぶんとデータ':'プロフィールとデータ',row('moreMe','名前・表示・振動',name,'settings')+row('copyMe','バックアップ・復元','','cloud'))
  ];
  return '<div class="myPage"><div class="myHeading"><h1>'+(kids?'きしちょう':'棋士帳')+'</h1></div>'+
   '<div class="myBanner"><button id="personal"><i></i><span>'+name+'<small>'+esc(ranked.length?standing(ranked):'推定棋力　未判定')+'</small></span></button><button id="editName" aria-label="名前を編集">'+icon('pen')+'</button></div>'+
   '<div class="myTabs" role="group" aria-label="棋士帳の切り替え">'+tabNames.map((text,i)=>'<button data-page="'+i+'" aria-pressed="'+(i===currentPage)+'">'+text+'</button>').join('')+'</div>'+
   pages.map((s,i)=>'<div class="myPanel"'+(i===currentPage?'':' hidden')+'>'+s+'</div>').join('')+
   '<p class="myVersion">将棋日和 v'+esc(document.querySelector('meta[name="application-version"]').content)+'　｜　級・段はゲーム内の目安です</p>'+
   '<div class="homeDock">'+[['toFront','home','本陣'],['myRecords','record','棋譜'],['dockLearn','study','稽古'],['myTop','profile','棋士帳']].map(([id,k,label])=>'<button id="'+id+'">'+icon(k)+'<span>'+label+'</span></button>').join('')+'</div></div>';
 }
 function draw(mine,keep=false){
  const scroll=keep?home.scrollTop:0;
  profile=mine;
  const g=pausedGame||game;
  const resume=(g.practice||started||g.moves.length)&&!g.result;
  home.classList.toggle('atDawn',!mine);
  const stages=esc($('stageSummary').textContent);
  const label=g.practice?'局面練習':g.mode==='ai'?'AI '+rankName(g.level):'ふたり対局';

  if(mine&&!keep)currentPage=0;
  home.innerHTML=mine?myPage(stages):'<div class="fujiWrap '+(fx.enabled?'':'still')+'">'+front(g,resume,label)+'</div>';
  if(Plus.kids()){
   const words={matchMe:resume?'あたらしく':'たいきょく',shelfMe:'しょうぎのほん',latestMe:'きふをみる',navSide:mine?'‹ ほんじん':'きふ',resumeMe:'つづきから',studyMe:'けいこ',albumMe:'えんしゅつずかん',dockLearn:'けいこ',storyMe:'れんせん',pageMe:'きしちょう',topMe:'ほんじん',rankMe:'きょくりょくと しょうきゅう',profileRank:'しょうきゅうじょうけんと しょうりつ',awardMe:'しょうごう・にんていしょう',artMe:'ほんじんの はいけい',scoreMe:'せいせきと きょくりょく',copyMe:'ばっくあっぷ・ふくげん',faceMe:'かおをえらぶ',soundMe:'おととひかり',pieceMe:'こまのもじ',roomMe:'へやをえらぶ',confirmMe:'さすまえに かくにん',moreMe:'なまえと みえかた'};
   for(const [id,t] of Object.entries(words))if($(id)?.querySelector('span'))$(id).querySelector('span').firstChild.textContent=t;
  }
  Salon.portrait($('personal').firstChild);
  if(mine)$('personal').setAttribute('aria-label',Plus.name()+'、'+standing(ranked)+'、アイコンを変更');
  home.scrollTop=scroll;
  const theme=Plus.training().theme;
  if(mine){
   const art=document.createElement('div');
   art.className='dawn art'+theme;
   art.setAttribute('aria-hidden','true');
   home.querySelector('.myBanner').prepend(art);
   decorate(art,theme,false);
  }else{
   const hero=home.querySelector('.dawn');
   decorate(hero,theme);
   const badge=document.createElement('span');
   const version=document.querySelector('meta[name="application-version"]').content;
   badge.className='homeVersion';
   badge.textContent='v'+version;
   hero.append(badge);
   hero.setAttribute('aria-label',hero.getAttribute('aria-label')+'　バージョン '+version);
  }
  const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
  const click=id=>()=>$(id).click();
  bind('personal',mine?Salon.myIcon:()=>draw(true));
  bind('quickSound',()=>{$('sound').click();draw(false,true)});
  bind('quickSettings',()=>{currentPage=2;draw(true,true);home.scrollTop=0});
  bind('toFront',()=>draw(false));
  bind('myRecords',showLibrary);
  bind('myTop',()=>home.scrollTop=0);
  bind('editName',()=>Plus.settings(()=>draw(true,true)));
  bind('mySound',()=>{$('sound').click();draw(true,true)});
  home.querySelectorAll('[data-page]').forEach(tab=>tab.onclick=()=>{
   currentPage=Number(tab.dataset.page);
   home.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));
   home.querySelectorAll('.myPanel').forEach((p,i)=>p.hidden=i!==currentPage);
   home.scrollTop=0;
  });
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
  bind('easyHome',quickGuide);bind('matchMe',newGameDialog);
  bind('shelfMe',Plus.shelf);bind('studyMe',click('learnNav'));
  bind('dockLearn',click('learnNav'));bind('albumMe',click('bookLink'));
  bind('faceMe',Salon.myIcon);
  bind('setMe',quickGuide);bind('roomMe',click('stageButton'));
  bind('rankMe',showStats);bind('goalMe',showStats);bind('profileRank',showStats);bind('scoreMe',showLibrary);bind('storyMe',Plus.story);bind('moreMe',()=>Plus.settings(()=>draw(true,true)));bind('awardMe',Plus.awards);
  bind('copyMe',()=>{showLibrary();$('openBackup').click()});
  bind('pieceMe',()=>{applyPieceStyle(pieceStyle==='simple'?'full':'simple');draw(true,true)});
  bind('confirmMe',()=>{$('confirmMode').click();draw(true,true)});
  bind('soundMe',()=>{
   const panel=$('fxPanel'),slot=document.createComment('fx');
   panel.before(slot);
   const was=panel.open;
   modal('サウンド設定','');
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
 $('compactNav').textContent='本陣';
 $('compactNav').onclick=enter;
 $('modal').addEventListener('close',()=>{if(!home.hidden&&!profile)draw(false,true)});
 $('salon').addEventListener('close',()=>{if(!home.hidden)draw(profile,true)});
 document.addEventListener('click',e=>{
  if(e.target.closest('#startGame'))started=true;
  if(!home.hidden&&e.target.closest('#startGame,[data-puzzle],[data-castle],[data-branch],#beginPractice,#watchOpening'))hide();
 },true);
 document.addEventListener('shogi-record-opened',hide);
 // Native modal dialogs make the original dock inert. Give the top dialog
 // its own controls, leaving the underlying game and its back stack intact.
 icons.dismiss='M5 5L19 19M19 5L5 19';
 const destinations=[['home','本陣'],['record','棋譜'],['study','稽古'],['profile','棋士帳']];
 function mountDock(d){
  if(!d.open||!['modal','codexBook','salon','detailsDrawer','openingTip'].includes(d.id))return;
  let bar=d.querySelector(':scope > .reachDock');
  const page=d.id==='codexBook'?'collection':d.id==='modal'&&d.querySelector('#studyStart')?'study':d.id==='modal'&&d.querySelector('.libraryactions')?'record':'';
  const nav=!!page&&!home.hidden&&!Array.from(document.querySelectorAll('dialog[open]')).some(x=>x!==d);
  const mode=nav?page:'dismiss';
  if(bar?.dataset.mode===mode)return;
  if(!bar){
   bar=document.createElement('div');
   bar.className='reachDock';
   bar.setAttribute('role','group');
   d.append(bar);
  }
  d.querySelector(':scope > .reachClose')?.remove();
  bar.dataset.mode=mode;
  bar.setAttribute('aria-label',nav?'ページ移動':'画面を閉じる');
  const items=nav?destinations:[['dismiss','閉じる']];
  bar.innerHTML=items.map(([id,label])=>'<button type="button" data-go="'+id+'"'+(page===id?' aria-current="page"':'')+'>'+icon(id)+'<span>'+label+'</span></button>').join('');
  if(nav){
   const dismiss=document.createElement('button');
   dismiss.type='button';
   dismiss.className='reachClose';
   dismiss.dataset.go='dismiss';
   dismiss.innerHTML=icon('dismiss')+'<span>閉じる</span>';
   dismiss.onclick=()=>d.close();
   bar.before(dismiss);
  }
  bar.onclick=e=>{
   const dest=e.target.closest('button')?.dataset.go;
   if(!dest||!d.open)return;
   if(dest===page){d.scrollTop=0;if(d.id==='modal')$('modalBody').scrollTop=0;return}
   const close=d.querySelector('#closeModal,#closeDetails,.modalhead .closeLabel,header .closeLabel,#openingTip>.modalhead button');
   if(close)close.click();else d.close();
   if(dest==='dismiss'||d.open)return;
   if(dest==='home'||dest==='profile')draw(dest==='profile');
   if(dest==='record')showLibrary();
   if(dest==='study')$('learnNav').click();
  };
 }
 const dockWatch=new MutationObserver(changes=>{
  for(const change of changes){
   const d=change.target.closest('dialog');
   if(!d)continue;
   if(d.open)mountDock(d);
   else d.querySelectorAll(':scope > .reachDock,:scope > .reachClose').forEach(el=>el.remove());
  }
 });
 dockWatch.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 dockWatch.observe($('modalBody'),{childList:true});
 document.querySelectorAll('dialog[open]').forEach(mountDock);
 const back=window.shogiBack||(()=>false);
 window.shogiBack=()=>{
  const top=document.activeElement?.closest('dialog[open]')||[...document.querySelectorAll('dialog[open]')].at(-1);
  if(top){
   if(back())return true;
   if(top.requestClose)top.requestClose();
   else if(top.dispatchEvent(new Event('cancel',{cancelable:true})))top.close();
   return true
  }
  if(!home.hidden&&profile&&currentPage!==0){draw(true);return true}
  if(home.hidden&&!$('moveChoice').hidden){clearChoice();selected=null;render();return true}
  if(home.hidden){enter();return true}
  if(profile){draw(false);return true}
  return false;
 };
 enter();
})();

// Animate only a real tap on a button that survives in the same view.
document.addEventListener('click',event=>{
 if(!event.isTrusted||event.detail===0)return;
 const key=event.target.closest?.('button');
 if(!key||key.disabled||key.closest('#board')||!key.animate||!fx.enabled||extras.eco||
    document.body.classList.contains('plus-reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const rect=key.getBoundingClientRect();
 if(!rect.width)return;
 const origin=key.closest("dialog[open]")||document.body;
 const x=event.detail?event.clientX:rect.left+rect.width/2;
 const y=event.detail?event.clientY:rect.top+rect.height/2;
 key.animate([{scale:'1'},{scale:'.965',offset:.27},{scale:'1.012',offset:.75},{scale:'1'}],{duration:210,easing:'ease-out'});
 requestAnimationFrame(()=>{
  const layer=Array.from(document.querySelectorAll('dialog[open]')).find(d=>d.contains(document.activeElement))||document.body;
  if(layer!==origin||!key.isConnected||!key.getClientRects().length)return;
  const ring=document.createElement('span');
  ring.className='tapGold';ring.setAttribute('aria-hidden','true');
  ring.style.left=x+'px';ring.style.top=y+'px';
  layer.append(ring);
  ring.animate([{transform:'scale(.2)',opacity:1},{transform:'scale(' + [.74,1,1.32][fx.level]+')',opacity:0}],{duration:370,easing:'ease-out'});
  setTimeout(()=>ring.remove(),400);
 });
},true);
