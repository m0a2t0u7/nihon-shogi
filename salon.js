// Original vector portraits and scenery. No network requests or game-state writes.
const Salon=(()=>{
 const el=id=>document.getElementById(id);
 const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
 const circle=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
 const path=(d,color)=>`<path d="${d}" fill="${color}"/>`;
 const url=(body,w,h)=>'url("data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)+'")';
 const cast=[
 ['ひよ丸','bird','ffd061','486b60','歩を一歩、前へ！'],
 ['くるみ','bear','c08855','ffcf90','駒の取り合いなら任せて。'],
 ['こまち','cat','ffe6c5','d37169','銀と一緒に攻めるよ。'],
 ['もち','rabbit','fff6f2','bb86ad','大事な玉はしっかり守るね。'],
 ['あおい','owl','82b6d1','23466c','斜めの道が見えました。'],
 ['はやて','fox','f99341','653557','飛車先からいざ勝負！'],
 ['ごま','panda','f8f6ed','6ca995','金と銀は名コンビ。'],
 ['あかね','bird','ef6958','493555','成れる瞬間を待ってるよ。'],
 ['こはく','tiger','ffb743','35605e','真ん中は譲らないよ。'],
 ['ぎんじ','wolf','a5b5c8','304762','一瞬の隙を見逃さない。'],
 ['つくよ','owl','b79bda','362659','次の王手まで読めますか。'],
 ['りゅう','dragon','70cbb1','173c45','一手ずつ、深く参ろう。'],
 ['ラテ','cat','b98460','f4c89b'],['あずき','rabbit','f6b6c6','804862'],
 ['しらゆき','fox','fff7ec','5c9db3'],['そら','bird','75cdf0','43659d'],
 ['よもぎ','frog','94d076','315546'],['あめ','bear','c7aff1','52548b'],
 ['くろ','cat','515467','e6b369'],['もなか','dog','f2be7e','b86448'],
 ['金兜','helm','25304b','a72e27'],['月影','ninja','353961','173452'],
 ['白狐','mask','fff4df','aa302e'],['蒼武者','helm','154a66','121c36'],
 ['天狗','tengu','b82e27','dba452'],['黒狐','mask','272539','955551'],
 ['浪人','ronin','3a2825','64332a'],['紫電','ninja','702763','3d1744']
 ];
 const ink='#272039',ivory='#fff6de',gold='#ffd466';
 function portrait([name,k,fur,bg],i){
  const c='#'+fur,mirror=art=>art+'<g transform="translate(100 0) scale(-1 1)">'+art+'</g>';
  const round=['bear','panda','frog'].includes(k),bird=k==='bird',owl=k==='owl';
  let art=circle(50,50,50,'#'+bg)+circle(50,95,35,c);
  if(i>=20){
   const black='#121724',red='#dc4236',trim=i%2?'#ade2ed':gold;
   art=circle(50,50,50,'#'+bg)+circle(50,49,42,trim)+circle(50,49,40,'#'+bg);
   art+=path('M0 100Q50 53 100 100',black);
   if(k==='mask'){
    art+=mirror(path('M50 25L37 28 9 5 15 52Q19 83 50 94Z',c)+path('M17 19L23 46 32 33Z',red)+path('M17 54Q36 53 43 68Q25 69 17 54',i%2?gold:black)+path('M19 47L40 54 29 44ZM22 69L36 72 29 76Z',red));
    art+=path('M50 27L57 41 50 52 43 41ZM43 77H57L50 84Z',red);
   }else if(k==='tengu'){
    art+=circle(50,47,37,black)+path('M18 38L50 26 82 38 74 76 50 92 26 76Z',c);
    art+=mirror(path('M5 31L48 50 42 57 20 48Z',black)+path('M25 48L44 56 32 57Z',gold)+path('M23 71L50 76V82Z',ivory));
    art+=path('M50 39L63 68 42 69Z','#fa8452')+path('M37 25L43 9H57L63 25Z',black);
   }else{
    art+=circle(50,50,38,c)+path('M17 42H83L74 66 50 89 26 66Z',black);
    art+=mirror(path('M23 48L45 55 39 59 29 57Z',trim)+path('M26 64L47 70 48 77Z',c));
    if(k==='helm'){
     art+=mirror(path('M18 35L5 76 25 80 32 43Z',c)+path('M19 9L50 36V48L26 32Z',trim)+path('M9 47L50 38V46Z',black)+path('M10 65L25 69 25 72 9 68Z',trim));
     art+=circle(50,36,7,trim)+circle(50,36,4,red);
    }else if(k==='ninja'){
     art+=path('M12 28Q50 18 88 28L87 40Q50 31 13 40Z',trim)+path('M12 75L87 86 71 100 27 95Z',red)+path('M50 20L59 30 50 39 41 30Z',black);
    }else art+=path('M2 46L50 9 98 46Z',trim)+mirror(path('M50 10L21 45H31Z','#ab713a'))+path('M6 46H94V50H6Z',black);
   }
   return url(art,100,100)
  }
  if(k==='rabbit')art+=mirror(path('M28 48Q6 3 26 3Q39 3 42 40',c)+path('M31 38Q17 7 26 10Q31 9 36 38','#f299a9'));
  else if(round)art+=mirror(circle(24,31,16,k==='panda'?ink:c)+circle(24,31,9,k==='frog'?ivory:'#9a5352'));
  else if(bird)art+=path('M45 30Q23 6 51 20Q51 1 61 13L58 29',c);
  else if(k==='dog')art+=mirror(path('M36 25Q5 13 3 55Q11 73 25 50','#945238'));
  else if(k==='dragon')art+=mirror(path('M32 38L11 7L27 16L32 2L40 33',gold)+path('M6 35L25 40L18 70L2 61L11 53',c));
  else art+=mirror(path('M14 49L15 10Q16 5 44 28Z',c)+path('M20 36L21 19L34 30Z',owl?ink:'#e78e87'));
  art+='<ellipse cx="50" cy="54" rx="39" ry="34" fill="'+c+'"/>';
  if(['fox','wolf','dog'].includes(k))art+=mirror(path('M11 49Q23 44 50 64L50 88Q16 85 11 49',ivory));
  if(owl)art+=mirror(circle(33,51,20,ivory)+circle(33,51,14,gold));
  if(k==='panda')art+=mirror(circle(32,53,14,ink));
  if(k==='tiger'||k==='cat')art+=mirror(path('M36 23L42 37L44 21M12 49L24 54L11 57',i===18?gold:'#814e34'))+path('M46 20L50 38L54 20','#814e34');
  if(k==='dragon'||i===10)art+=path('M50 14L57 26L50 37L43 26',gold);
  if(!owl&&!bird&&k!=='frog')art+='<ellipse cx="50" cy="66" rx="17" ry="12" fill="'+ivory+'"/>';
  art+=mirror(circle(31,52,owl?9:5.8,i===18||k==='panda'?gold:ink)+circle(29,50,2,'white')+circle(23,64,4.5,'#ef8d7b'));
  if(bird||owl)art+=path('M38 62L50 56L62 62L50 72Z','#ee8021');
  else art+=circle(50,61,4,ink)+'<path d="M41 67Q45 73 50 66Q55 73 59 67" fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-width="3"/>';
  art+=path('M25 88Q50 95 75 88L73 96Q50 104 27 96',i%2?'#b63740':'#365887')+circle(50,94,4,gold);
  return url(art,100,100)
 }
 const portraits=cast.map(portrait);
 const rewards=[35,30,20,33,18,6,7,8,1,0,13,12];
 const titles='黒兜 赤備え 仙翁 旅笠 藍忍 雅 白面 影狼 白虎 山神 金獅子 黒豹 金龍 鳳凰 赤鬼 天狗丸 小面 静寂 荒鷲 丹頂 八咫烏 福籠 翡翠 孔雀 雪富士 月影塔 白鷺城 朱門 宝船 竹林 錦鯉 玄武 白駒 神鹿 雪猿 眠り猫'.split(' ');
 const order=titles.map((_,i)=>i).filter(i=>!rewards.includes(i)).concat(rewards);
 const base=cast.length;
 order.forEach(i=>cast.push([titles[i]]));
 // IDs 0–63 are the original collection. Never renumber stored selections.
 const sheets=[2,1,0,3,5,4];
 const tiers=['ノーマル','ブロンズ','シルバー','ゴールド','激レア','伝説','神話'];
 const count=216;
 const collection=Array.from({length:count},(_,n)=>{
  const tier=n<180?Math.floor(n/36):n<204?5:6;
  const need=n<36?0:n<144?1+Math.floor((n-36)/12):tier+6;
  const sheet=sheets[Math.floor(n/36)],cell=n%36;
  const label=tiers[tier]+' '+String(n+1).padStart(3,'0');
  cast.push([label]);
  return {tier,need,sheet,cell,label};
 });
 const heights={
  2:[0,235,469,678,887,1087,1254],3:[0,235,469,678,887,1074,1254],
  5:[0,234,443,641,838,1038,1254]
 };
 function paintCollection(node,{sheet,cell}){
  const r=Math.floor(cell/6),bounds=heights[sheet]||[0,209,418,627,836,1045,1254];
  const size=Math.min(209,bounds[r+1]-bounds[r])-8;
  const x=209*(cell%6+.5)-size/2,y=(bounds[r]+bounds[r+1]-size)/2;
  node.style.backgroundImage='url("assets/collection/s'+sheet+'.webp")';
  node.style.backgroundSize=(1254/size*100)+'% auto';
  node.style.backgroundPosition=(x/(1254-size)*100)+'% '+(y/(1254-size)*100)+'%';
 }
 let peak=0;
 const needFor=id=>id<52?0:id<64?id-51:collection[id-64]?.need??Infinity;
 const unlocked=(id,book)=>Number.isInteger(id)&&id>=0&&id<cast.length&&(id>=newFaceBase?true:id>=304?emakiStatus(Scroll.rows[id-304],book).ready:id>=280?played()>=milestones[id-280]:(needFor(id)<=peak||window.Plus?.reward(id)));
 const earned=()=>collection.filter((item,i)=>unlocked(i+64)).length;

 function unlock(notify=false){
  const old=peak,was=earned();
  const current=E.ladder.findIndex(p=>p.rank===standing(ranked).split('（')[0])+1;
  peak=Math.max(peak,[0,1,2,3,4,5,6,7,8,9,10,11,12,1,1,2,3,4,12,12,12,12,12][current]||0);
  try{
   const saved=Number(localStorage.getItem('nihon-shogi-best-rank'));
   if(Number.isInteger(saved)&&saved>=0&&saved<=12)peak=Math.max(peak,saved);
   localStorage.setItem('nihon-shogi-best-rank',peak);
  }catch{}
  if(notify&&peak>old)toast(rankName(peak)+'到達！「'+titles[rewards[peak-1]]+'」と新作'+(earned()-was)+'種を獲得');
 }
 function face(node,id){
  if(id>=newFaceBase){
   const n=id-newFaceBase;
   node.style.backgroundImage='url("assets/biyori/portraits'+Math.floor(n/25)+'.webp")';
   node.style.backgroundSize='500% 500%';
   node.style.backgroundPosition=(n%5*25)+'% '+(Math.floor(n%25/5)*25)+'%';
  }else if(id>=304){
   // The original frames are 3:2. Crop a centered square inside each tile.
   const n=id-304,x=n%4,y=Math.floor(n%16/4);
   node.style.backgroundImage='url("assets/emaki'+Math.floor(n/16)+'.webp")';
   node.style.backgroundSize='612% 408%';
   node.style.backgroundPosition=((153*x+26.5)/512*100)+'% '+((102*y+1)/308*100)+'%';
  }else if(id>=280){const i=id-280;node.style.backgroundImage='url("assets/heroes.webp")';node.style.backgroundSize='608% 405%';node.style.backgroundPosition=((i%6)*20)+'% '+(Math.floor(i/6)*100/3)+'%'}
  else if(id>=64)paintCollection(node,collection[id-64]);
  else if(id>=base)Scroll.paint(node,order[id-base]);
  else{node.style.backgroundSize='cover';node.style.backgroundPosition='center';node.style.backgroundImage=portraits[id]}
 }
 const groups=['和の趣','自然','幻想','ポップ','絵巻の旅'];
 groups.push('四季の絶景');
 const rooms=[
 ['wood','木目',0,'452d1b','e3b678'],['stone','石畳',0,'333d40','b5d5ce'],['shrine','神殿',0,'17253d','abbfe9'],['sakura','夜桜',0,'44283e','f19cbd'],
 ['wave','藍の青海波',0,'122943','7ebfc9'],['hemp','麻の葉',0,'573043','efbc99'],['check','翡翠市松',0,'123e38','79c09c'],['fan','金箔扇',0,'31241d','e2b458'],['plum','紅白梅',0,'74202e','ffddae'],
 ['fuji','暁の富士',1,'354262','ffb178'],['bamboo','竹の庵',1,'154238','b2d87e'],['snow','雪の峰',1,'4c7893','e6faff'],['sea','夏の海',1,'07577c','77f5e0'],['maple','紅葉の庭',1,'682322','ff9440'],['woods','深い森',1,'173932','8cc6a1'],['dusk','夕凪',1,'6c3d65','ff987d'],
 ['stars','星降る夜',2,'151840','adbcff'],['aurora','オーロラ',2,'13254d','4ff7c4'],['orbit','土星の環',2,'382261','e8aaf6'],['moon','月の都',2,'222f53','ffe5a2'],['coral','深海の光',2,'093054','54d9ec'],['neon','ネオン街',2,'32134c','ff54c8'],['crystal','水晶宮',2,'334477','adf5ff'],
 ['candy','いちごミルク',3,'be4169','ffb7cf'],['soda','ラムネ',3,'1888ac','92f5fb'],['lemon','レモンソーダ',3,'348682','ffdf5f'],['retro','レトロゲーム',3,'3d2c79','8affb6'],['party','紙吹雪',3,'5436a0','ff9c51'],['paws','ねこの足あと',3,'ab6449','ffdb98'],['mint','チョコミント',3,'347f77','9af1cc']
 ];
 const extras='紅狼 白音 蒼影 玄翁 宵月 虎吉 獅王 雪嶺 銀花 黒羽 天龍 花霞 月弓 茶々 青嵐 夜叉 朱雀 白鹿 若葉 雛丸 海牙 翠丸 金華 棋聖'.split(' ');
 extras.forEach(n=>cast.push([n]));
 Scroll.rows.forEach(item=>cast.push([item.name]));
 const newFaceBase=cast.length;
 const families=['武将どうぶつ','町の仲間','戦国の人々','あやかし'];
 const newcomers='白虎 紅狐 熊大将 桜兎 福狸 青蛙 月梟 銀狼 陽柴 黒猫 蒼龍 獅子 小熊猫 雛将 鼠丸 猪武者 川獺 角鹿 猿将 金鷹 雪豹 竹熊 玄亀 栗鼠 丹頂 寿司猫 花すずめ 茶うさぎ 陶たぬき 墨ぱんだ 海鳥 雨がえる 飛脚柴 針ねずみ 団子丸 麦ねこ 木こあら 米丸 博士 雪あざらし 太鼓猿 雨あひる 花ひつじ 畑ぶた 色いんこ 柚子湯 蜜くま 藍丸 紫白 金耳 烈火 花姫 松風 蒼兜 紫影 一休 紅蓮 白妙 雅人 鬼将 菖蒲 疾風 金翁 小春 波丸 旭将 牡丹 黒影 扇丸 紅緒 岩道 白菊 勝丸 咲良 月剣 花狐 天狗 藤姫 赤鬼 白龍 河童 雪女 日女 海神 月読 猫又 ろくろ首 石地蔵 一つ目 彼岸姫 赤童 夢獏 朱の鳥 麒麟 狐面 化け狸 神狐 龍王 花天女 雷童'.split(' ');
 newcomers.forEach(name=>cast.push([name]));
 const starters=new Set('穴熊 金矢倉 美濃囲い 銀冠 木村美濃 坊主美濃 冒険王 棒銀 早繰り銀 腰掛け銀 嬉野流 鬼殺し 銀の受け 金の受け 王手 詰み'.split(' '));
 function emakiStatus(item,book=Scroll.history()){
  const target=[1,6,16,31][item.r]+item.id%[5,10,15,20][item.r];
  const label=starters.has(item.name)?'初期':book?.[item.name]?.count?'図鑑で獲得':played()>=target?'AI '+target+'局達成':'';
  return {ready:!!label,label:label||'発動かAI '+target+'局',current:mine===304+item.id};
 }
 function chooseEmaki(item){
  if(!emakiStatus(item).ready)return;
  mine=304+item.id;
  save('nihon-shogi-mine',mine);faces();
  const personal=el('personal');if(personal)face(personal.firstChild,mine);
 }
 const milestones=[0,0,0,0,1,2,3,4,5,7,10,12,15,20,25,30,40,50,60,75,100,125,150,200];
 const played=()=>Object.values(stats).reduce((n,r)=>n+r.win+r.lose+r.draw,0);
 '花の渓谷 竹林の光 秋の社 雪の城 月下の塔 黄金の宮 潮の鳥居 青の洞窟 星雲の富士 提灯小路 碧の滝 夕映えの船'.split(' ').forEach((n,i)=>rooms.push(['view'+i,n,4,'192838','f5ce86']));
 '蛍の竹林 洛陽の紅葉 雪の湯宿 春の富士 青海の鳥居 星降る湖畔 宵の花街 銀杏の城'.split(' ').forEach((n,i)=>rooms.push(['garden'+i,n,5,'172535','ffe09c']));
 const scenes='春の湖 清流 紅の橋 雪の里 高嶺の花 竹と塔 錦秋 桜田 若葉の滝 逆さ富士 花の渓 鳥居の湖 秋の舞台 冬の川 夏山 鏡もみじ 雪の谷 藤の橋 青の淵 薄野 静寂 山里 桜島の松 紅葉の滝 夕雪 月と紅葉 山の参道 柳の宿 桜城 金閣 温泉街 京夕暮 茜鳥居 宵祭 枯山水 雪の門 丸窓 霧の楼 藤と橋 夜の門 桜の水辺 竹灯籠 花の塔 苔の階 茶屋 藤小路 松と城 雪灯り 朱の楼門 竹の窓 桜と月 土星の山 雲龍 大波 紅月の帆 海亀 流星群 木星 桜雲 大蛸 星の鳥居 日輪鶴 海月 極光 月の船 海の翼 天空庭 緋の雲 魚群 火の鳥 月の磯 銀河 星鯨 湖の宿 異世界 月桜 鳳の舞 折り鶴 藤扇 金の流れ 波しぶき 雲海 牡丹川 老松 蝶の舞 雪華 紅牡丹 月の菖蒲 蜻蛉 菊花 寒椿 金銀杏 紅葉川 亀甲 飾り紐 笹の葉 錦鯉 梅花 雀の庭 紫陽花'.split(' ');
 const sceneGroups=['山野の四季','古都の風景','星と水の世界','和の意匠'];
 const scenePaint=n=>'url("assets/biyori/scene'+n+'.webp?v=2215") center/cover no-repeat';
 const roomBase=rooms.length;
 groups.push(...sceneGroups);
 scenes.forEach((name,n)=>rooms.push(['scenery'+n,name,6+Math.floor(n/25),'172535','ffdc98']));
 function surface([key,name,g,base,accent],index){
  if(index>=roomBase)return 'linear-gradient(#07182422,#07182444),'+scenePaint(index-roomBase);
  if(g===5)return 'linear-gradient(#07182422,#07182444),url(assets/'+key+'.webp) center top/cover no-repeat';
  if(g===4)return 'linear-gradient(#07182433,#07182455),url(assets/'+key+'.webp) center top/cover no-repeat';
  if(index<4)return 'url("assets/'+key+'.webp") center/cover';
  const a='#'+accent,b='#'+base;
  const tile=(art,size=96)=>url(art,100,100)+' center/'+size+'px '+size+'px';
  const line=(d,w=2,color=a)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none"/>';
  const stars=repeat(65,i=>circle(i*73%300,(i*i*7+i*23)%220,1+i%3*.45,ivory));
  const flower=repeat(5,i=>'<ellipse cx="50" cy="31" rx="13" ry="18" fill="'+a+'" transform="rotate('+72*i+' 50 50)"/>')+circle(50,50,9,b);
  const stripe=repeat(5,i=>line('M0 '+(10+i*20)+'Q25 '+(i*20-2)+' 50 '+(10+i*20)+'T100 '+(10+i*20),3));
  const motifs={
   wave:repeat(5,i=>line('M'+i*10+' 50A'+(50-i*10)+' '+(50-i*10)+' 0 0 1 '+(100-i*10)+' 50M0 '+(50+i*10)+'Q'+(50-i*10)+' '+(50+i*10)+' '+(50-i*10)+' 100M100 '+(50+i*10)+'Q'+(50+i*10)+' '+(50+i*10)+' '+(50+i*10)+' 100')),
   hemp:line('M0 0L100 100M100 0L0 100M50 0V100M0 50H100M0 0L50 23L100 0L77 50L100 100L50 77L0 100L23 50Z',1.4),
   check:path('M0 0H50V50H0ZM50 50H100V100H50Z',a),
   fan:path('M50 90L0 28Q50 -8 100 28Z',a)+repeat(9,i=>line('M50 90L'+i*13+' 8',1,b)),
   plum:flower+circle(0,0,9,ivory),
   bamboo:line('M20 0V100M85 0V100',8)+path('M20 70Q70 60 71 24Q41 36 20 70M85 50Q66 48 48 0Q78 14 85 50',a),
   maple:path('M50 94L46 72L18 78L27 67L3 44L27 46L22 17L42 34L50 3L58 34L78 17L73 46L97 44L73 67L82 78L54 72Z',a),
   sea:stripe,woods:path('M50 0L25 40H35L12 78H45V100H55V78H88L65 40H75Z',a),
   crystal:line('M5 34L25 10H75L95 34L50 92ZM5 34H95M25 10L33 34L50 92L67 34L75 10M33 34L50 10L67 34',3),
   candy:path('M50 86C-40 22 30 -4 50 29C70 -4 140 22 50 86',a)+circle(0,0,7,ivory),
   soda:circle(26,26,19,a)+circle(21,21,6,'white')+circle(68,61,25,a)+circle(60,55,8,'white'),
   lemon:circle(50,50,43,ivory)+circle(50,50,38,a)+line('M50 10V90M10 50H90M22 22L78 78M22 78L78 22',4,ivory),
   retro:path('M20 10H40V30H60V10H80V30H90V70H70V90H55V70H45V90H30V70H10V30H20Z',a)+circle(32,45,7,b)+circle(68,45,7,b),
   party:circle(24,27,10,'#ffcd53')+path('M60 40L80 6L95 42Z','#79ecee')+line('M9 75L24 60L39 75L54 60',7,'#ff88ab')+circle(83,83,9,a),
   paws:circle(50,64,22,a)+[18,39,61,82].map((x,i)=>circle(x,i===1||i===2?23:38,10,a)).join(''),
   mint:stripe+circle(24,28,10,'#512f31')+circle(72,79,12,'#512f31')
  };
  if(motifs[key])return 'linear-gradient(135deg,'+b+'66,'+b+'c2),'+tile(motifs[key],g===3?68:96)+',linear-gradient('+b+','+a+')';
  let art=stars;
  if(g===1)art=(key==='snow'?stars:'')+circle(225,64,35,ivory)+path('M0 175L55 85L89 116L147 35L224 142L259 90L300 147V230H0',b)+path('M110 87L147 35L185 87L158 75L145 89L132 75Z',ivory)+path('M0 141Q70 186 155 145T300 130V220H0',b);
  if(key==='orbit')art+=circle(155,104,69,a)+'<ellipse cx="155" cy="110" rx="139" ry="25" transform="rotate(-23 155 110)" stroke="'+ivory+'" stroke-width="9" fill="none"/>';
  if(key==='moon')art+=circle(80,74,44,a)+circle(101,59,42,b);
  if(key==='aurora')art+=repeat(17,i=>line('M-10 '+(20+i*5)+'C80 5 154 216 320 '+(12+i*4),4,a+'77'));
  if(key==='neon')art+=repeat(14,i=>{const h=60+i*37%121;return path('M'+i*22+' 220v-'+h+'h20v'+h,b)+line('M'+(i*22+4)+' '+(222-h)+'h12',5,i%2?a:'#58faff')});
  if(key==='coral')art=repeat(33,i=>circle(i*73%300,(i*31)%220,4+i%12,a+'88'));
  return url(art,300,220)+' center/cover,linear-gradient(160deg,'+b+','+a+' 80%)'
 }
 const paints=rooms.map(surface);
 let mine=12,other=0,current=0;
 const read=(key,fallback)=>{try{const raw=localStorage.getItem(key);return raw!==null&&/^\d+$/.test(raw)&&unlocked(+raw)?+raw:fallback}catch{return fallback}};
 const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{toast('端末に保存できませんでした')}};
 function apply(id){
  current=Math.max(0,rooms.findIndex(r=>r[0]===id));
  const [key,name,g,b,a]=rooms[current];
  document.body.dataset.theme=key;
  document.body.classList.toggle('illustrated',current>=4);
  const room=document.querySelector('.room');
  let art=room.querySelector('.roomArt');
  if(!art){
   const clip=document.createElement('div');
   clip.className='roomClip';
   clip.setAttribute('aria-hidden','true');
   art=document.createElement('div');
   art.className='roomArt';
   clip.append(art);
   room.prepend(clip);
   // Keep the image scale stable as status lines appear and disappear.
   let width=0,height=0,viewport=0;
   const measure=()=>{
    if(!room.clientWidth)return;
    const reset=width!==room.clientWidth || (innerWidth>760 && viewport!==innerHeight);
    width=room.clientWidth;
    viewport=innerHeight;
    if(reset){
     room.style.removeProperty('--room-floor');
     height=0;
    }
    const h=Math.ceil(room.getBoundingClientRect().height)-2;
    if(!height && innerWidth>760)room.style.setProperty('--room-floor',Math.ceil(room.getBoundingClientRect().height)+'px');
    if(h>height){
     height=h;
     art.style.minHeight=height+'px';art.style.setProperty('--art-height',height+'px');
    }
   };
   new ResizeObserver(measure).observe(room);
   window.addEventListener('resize',measure);
   measure();
  }

  art.style.background=paints[current];
  art.classList.toggle("detailScene",g>=4&&key!=="scenery1");
  document.body.style.setProperty('--stage','#'+b);
  document.body.style.setProperty('--trim','#'+a);
  el('roomLabel').textContent=name;
  el('stageSummary').textContent=name+'　·　全'+rooms.length+'室';
  el('stagePreview').style.background=paints[current];
  el('stageButton').title='対局室を変更 · '+name;
  save('nihon-shogi-theme',key);queueMicrotask(syncWater);
 }
 const rivalId=level=>{
 const s=E.lv(level);
 if(level>=23)return level-23; // 20〜16級: ひよ丸〜あおい
 if(s<16)return Math.min(19,s-1); // 15〜6級: 段階的に中堅アイコンへ
 return [20,21,22,23,24,25,26,27,282,285,288,290][Math.min(11,s-16)]; // 5級以上: 強そうな兜・忍・天狗・狐面・武者アイコン
};
 const motto=level=>cast[rivalId(level)][4]||E.ladder[level-1].style+'。いざ一局！';
 function faces(){
  document.querySelectorAll('.table .player').forEach((box,j)=>{
   const side=(j===0?-1:1)*(flipped?-1:1);
   const ai=game.mode==='ai'&&side!==game.human;
   const second=game.mode==='human'&&side<0;
   const id=ai?rivalId(game.level):second?other:mine;
   const button=box.querySelector('.avatar');
   face(button,id);
   button.title=ai?cast[id][0]+'の棋風':second?'後手アイコンを変更':'自分のアイコンを変更';
   button.setAttribute('aria-label',button.title);
   button.onclick=()=>ai?open('rivals',id):open(second?'other':'mine',id);
   if(!lesson){
    box.querySelector('strong').textContent=ai?cast[id][0]:game.mode==='human'?cast[id][0]:'あなた';
    box.querySelector('span:not(.turnmark)').textContent=ai?rankName(game.level):side===1?'先手':'後手';
   }
  })
 }
 function showRoomSample(index){
  const box=el('roomSample');
  if(!box)return;
  const room=document.querySelector('.room'),r=room.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const scale=Math.min(box.clientWidth/r.width,box.clientHeight/r.height);
  const frame=box.firstChild;
  frame.style.cssText='width:'+r.width+'px;height:'+r.height+'px;transform:translate(-50%,-50%) scale('+scale+')';
  frame.replaceChildren();
  const block=(rect,bg)=>{
   const node=document.createElement('div');
   Object.assign(node.style,{position:'absolute',left:rect.x-r.x+'px',top:rect.y-r.y+'px',width:rect.width+'px',height:rect.height+'px',background:bg});
   frame.append(node);return node;
  };
  block(document.querySelector('.roomArt').getBoundingClientRect(),paints[index]);
  block(r,'linear-gradient(#07122166,transparent 26%,transparent 74%,#07122199)');
  // Mirror the live pieces and plates without IDs, events or interactive controls.
  frame.inert=true;
  function mirror(src){
   const copy=document.createElement('div'),css=getComputedStyle(src);
   for(const prop of ['display','position','inset','width','height','boxSizing','gridTemplateColumns','gridTemplateRows','padding','margin','alignItems','justifyContent','gap','flex','flexDirection','background','borderTop','borderLeft','borderRight','borderBottom','scale','borderRadius','boxShadow','clipPath','color','font','lineHeight','writingMode','transform','overflow','textAlign','textShadow','opacity','letterSpacing'])copy.style[prop]=css[prop];
   if(src.classList.contains('cell'))copy.style.border='1px solid #765329';
   for(const child of src.childNodes){
    if(child.nodeType===3)copy.append(child.textContent);
    else if(child.nodeType===1)copy.append(mirror(child))
   }
   return copy
  }
  for(const node of room.querySelectorAll('.player,.hand,.boardstatus,#board')){
   const rect=node.getBoundingClientRect();if(!rect.width)continue;
   const slot=block(rect,'transparent'),copy=mirror(node);
   Object.assign(copy.style,{position:'relative',inset:'auto',margin:'0',transform:'none'});
   slot.append(copy)
  }
 }
 function open(tab,selected,selectedTier){
  const d=el('salon'),body=el('salonBody');
  const tabs=[['rooms','対局室'],['mine','自分'],...(game.mode==='human'?[['other','後手']]:[]),['rivals','対戦相手']];
  el('salonTabs').innerHTML=tabs.map(([k,n])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${n}</button>`).join('');
  el('salonTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>open(b.dataset.tab));
  const sid=tab==='other'?other:mine, preview=el('facePreview');
  preview.hidden=tab==='rivals';preview.classList.toggle('roomView',tab==='rooms');
  preview.innerHTML='';
  function jump(title,sections,selected){
   const nav=document.createElement('div');
   nav.className='galleryJump';
   nav.innerHTML='<select aria-label="'+title+'"><option value="">'+title+'</option>'+sections.map(([name,selector])=>'<option value="'+selector+'">'+name+'</option>').join('')+'</select><button>使用中へ</button>';
   const go=selector=>{
    const target=body.querySelector(selector);
    if(target)body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-nav.offsetHeight-5;
   };
   nav.firstChild.onchange=e=>{if(e.target.value)go(e.target.value);e.target.selectedIndex=0};
   nav.lastChild.onclick=()=>go(selected);
   body.prepend(nav);
  }
  if(tab==='rooms'){
   let pending=current;
   preview.innerHTML='<div id="roomSample" aria-hidden="true"><div></div></div><div><small>対局中の見本</small><strong id="roomName" aria-live="polite"></strong><button class="primary" id="useRoom">この背景にする</button></div>';
   const inspectRoom=i=>{
    pending=i;
    el('roomName').textContent=rooms[i][1];
    body.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stage===i)));
    showRoomSample(i);
   };
   el('useRoom').onclick=()=>{apply(rooms[pending][0]);d.close()};
   body.innerHTML=[6,7,8,9,5,0,1,2,3,4].map(i=>`<h3 id="scenes${i}">${groups[i]}</h3><div class="landscapes">${rooms.map(([id,n,group],j)=>group===i?`<button data-stage="${j}" aria-pressed="${current===j}" aria-label="対局室の背景：${n}" title="対局室：${n}"><i></i>${n}</button>`:'').join('')}</div>`).join('');
   body.querySelectorAll('[data-stage]').forEach(b=>{
    const i=+b.dataset.stage;b.firstChild.style.background=paints[i];
    b.onclick=()=>inspectRoom(i)
   });
   jump('背景を探す',[6,7,8,9,5,0,1,2,3,4].map(k=>[groups[k],'#scenes'+k]),'[data-stage="'+current+'"]');
   inspectRoom(current);
  }else if(tab==='rivals'){
   body.innerHTML='<p>「新しい対局」でAIの強さを選ぶと、相手が変わります。</p>'+E.ordered.map((p,i)=>`<article class="rival" data-rival="${i}" aria-current="${p.id===game.level}"><i></i><div><b>${cast[rivalId(p.id)][0]}</b>　${p.rank}<br>${p.style}<br><small>「${motto(p.id)}」</small></div></article>`).join('');
   body.querySelectorAll('article').forEach((b,i)=>face(b.firstChild,rivalId(E.orderIds[i])));
  }else{
   const section=(title,start,end)=>'<h3>'+title+'</h3><div class="faces">'+cast.slice(start,end).map(([name],j)=>`<button data-face="${start+j}" aria-pressed="${start+j===sid}"><i></i>${name}</button>`).join('')+'</div>';
   const book=Scroll.history();
   const cards=Scroll.rows.map(item=>({item,...emakiStatus(item,book)})).sort((a,b)=>Number(b.ready)-Number(a.ready));
   const emakiOpen=cards.filter(c=>c.ready).length;
   const heroOpen=Array.from({length:24},(_,j)=>unlocked(280+j,book)).filter(Boolean).length;
   const classicOpen=Array.from({length:64},(_,j)=>unlocked(j,book)).filter(Boolean).length;
   const newOpen=earned();
   const allOpen=newcomers.length+emakiOpen+heroOpen+newOpen+classicOpen;
   const allTotal=cast.length;
   const totalBar='<div class="iconTotal"><strong>アイコン総数：解放済み '+allOpen+' / '+allTotal+'個</strong><small>新着 100/100 ＋ 絵巻 '+emakiOpen+'/'+cards.length+' ＋ 仲間 '+heroOpen+'/24 ＋ 新作 '+newOpen+'/'+count+' ＋ 従来 '+classicOpen+'/64</small></div>';
   const artwork='<h3>カットイン絵巻　解放済み '+emakiOpen+' / '+cards.length+'</h3><p>演出図鑑で獲得するか、AI対局の記録が指定の局数に達すると選べます。現在 '+played()+'局</p><div class="faces emaki">'+cards.map(({item,label})=>'<button data-face="'+(304+item.id)+'" aria-pressed="'+(sid===304+item.id)+'"><i></i>'+item.name+'<small>'+label+'</small></button>').join('')+'</div>';
   const fresh=families.map((title,k)=>'<section id="family'+k+'">'+section(title+'　25種',newFaceBase+25*k,newFaceBase+25*(k+1))+'</section>').join('');
   body.innerHTML=totalBar+fresh+'<div id="oldEmaki">'+artwork+'</div>'+'<h3 id="heroGroup">旅の仲間　解放済み '+heroOpen+' / 24（AI戦績 '+played()+'局）</h3>'+section('対局で出会う24人',280,304)+'<div class="prize"><strong>新作（昇級・学び） 解放済み '+newOpen+' / '+count+'</strong><span>学び '+Plus.points()+' 件</span></div><p>昇級・昇段または学びで解放。学びは異なる問題の正解数です。</p>'+
    tiers.map((t,k)=>'<h3>'+t+'</h3><div class="faces rewards">'+collection.map(({tier,label},n)=>tier!==k?'':'<button data-face="'+(64+n)+'" aria-pressed="'+(sid===64+n)+'"><i></i><b>'+label.slice(-3)+'</b></button>').join('')+'</div>').join('')+
    section('従来の肖像　解放済み '+classicOpen+' / 64',0,64);
   body.lastElementChild.id='originalFaces';
   jump('アイコンを探す',[...families.map((t,k)=>[t,'#family'+k]),['カットイン絵巻','#oldEmaki'],['旅の仲間','#heroGroup'],['昇級・学び','.prize'],['従来の肖像','#originalFaces']],'[data-face="'+sid+'"]');
   let pending=sid;
   function inspect(i){
    body.querySelector('[data-face="'+pending+'"]')?.setAttribute('aria-pressed','false');
    pending=i;
    body.querySelector('[data-face="'+i+'"]').setAttribute('aria-pressed','true');
    const active=i===(tab==='other'?other:mine);
    preview.innerHTML='<i></i><div aria-live="polite"><b></b><span><i></i>対局時</span></div><button class="primary" id="confirmFace"></button>';
    preview.querySelector('b').textContent=cast[i][0];
    preview.querySelectorAll('i').forEach(n=>face(n,i));
    const ok=el('confirmFace');
    ok.disabled=active;ok.textContent=active?'使用中':'決定';
    ok.onclick=()=>{
     if(!unlocked(i))return;
     if(tab==='other')other=i;else mine=i;
     save('nihon-shogi-'+tab,i);faces();
     ok.textContent='使用中';ok.disabled=true;
    };
   }
   inspect(sid);
   const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const en of entries){
     if(!en.isIntersecting)continue;
     const btn=en.target,idx=+btn.dataset.face;
     if(!btn.dataset.painted){face(btn.firstChild,idx);btn.dataset.painted='1'}
     io.unobserve(btn);
    }
   },{root:body,rootMargin:'240px'}):null;
   body.querySelectorAll('[data-face]').forEach(b=>{
    const i=+b.dataset.face;
    if(io)io.observe(b);else face(b.firstChild,i);
    b.disabled=!unlocked(i,book);
    if(i>=304)b.title=b.textContent;
    else if(i>=280)b.insertAdjacentHTML('beforeend','<small style="display:block">'+(milestones[i-280]?(b.disabled?'🔒 AI ':'✓ ')+milestones[i-280]+'局':'✓ 初期')+'</small>');
    else b.insertAdjacentHTML('beforeend','<small style="display:block">'+(b.disabled?'🔒 ':'✓ ')+(needFor(i)?rankName(needFor(i))+(b.disabled?'で解放':'')+(i>=100&&i<280?' または学び'+Plus.target(i)+'件':''):'初期')+'</small>');
    b.onclick=()=>{if(unlocked(i,book))inspect(i)};
   });
  }
  if(!d.open)d.showModal();
  if(tab==='rooms')showRoomSample(current);
  body.scrollTop=0;
  if(tab==='rivals')body.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
 }
 function init(){
  unlock();
  mine=read('nihon-shogi-mine',12);other=read('nihon-shogi-other',0);
  document.body.insertAdjacentHTML('beforeend',`<dialog id="salon" aria-label="対局室とキャラクター"><div class="modalhead"><h2>背景とアイコン</h2><button class="iconbtn closeLabel" aria-label="閉じる">× 閉じる</button></div><nav id="salonTabs"></nav><div id="facePreview" hidden></div><div id="salonBody"></div></dialog>`);
  new ResizeObserver(()=>{if(el('salon').open&&el('roomSample'))showRoomSample(+el('salonBody').querySelector('[data-stage][aria-pressed=true]').dataset.stage)}).observe(el('facePreview'));
  el('salon').querySelector('.iconbtn').onclick=()=>el('salon').close();
  document.querySelector('.themes').innerHTML='<button id="stagePreview"><b>対局室を選ぶ</b><span id="stageSummary"></span></button>';
  el('openDetails').insertAdjacentHTML('afterend','<button class="outline" id="stageButton">対局室</button>');
  el('stagePreview').onclick=el('stageButton').onclick=()=>open('rooms');
  document.querySelectorAll('.player .avatar').forEach(a=>a.outerHTML='<button class="avatar"></button>');
 }
 function opponent(level){
  let card=el('rivalIntro');
  if(!card){el('level').insertAdjacentHTML('afterend','<div class="rival" id="rivalIntro"><i></i><div></div></div>');card=el('rivalIntro')}
  face(card.firstChild,rivalId(level));
  card.lastChild.innerHTML='<b>'+cast[rivalId(level)][0]+'</b><br>「'+motto(level)+'」';
 }
 return {scenes,sceneGroups,scenePaint,emakiStatus,chooseEmaki,played,milestones,extras,init,apply,faces,opponent,unlock,myIcon:()=>open('mine',mine),portrait:node=>face(node,mine),rivalNameFor:id=>cast[rivalId(id)][0],rivalName:i=>cast[i][0]}
})();
