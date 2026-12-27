// Positions are file/rank from the moving player's seat. Lowercase = opponent.
const Scroll=(()=>{
const groups=['囲い','居飛車','振り飛車','特殊戦法','攻め','守り','終盤'];
const ranks=['通常','レア','激レア','伝説'];
const rows=[];
const pieces=' PLNSGBRK';
function positions(group,text){
 for(const line of text.trim().split('\n')){
  const [name,r,pattern,tip]=line.split(' ');
  const shapes=pattern.split('/').map(shape=>shape.split(',').map(token=>{
   const c=token[0],n=pieces.indexOf(c.toUpperCase());
   return [+token.slice(1),c===c.toUpperCase()?n:-n]
  }));
  rows.push({name,r:+r,group,tip,shapes});
 }
}
positions(0,`
穴熊 1 K99,L98,S88,G78 玉を隅に潜らせ、銀と金で入口を塞ぐ（基本形は居飛車側。左右反転で振り飛車側も判定）。
金矢倉 1 K88,G78,G67,S77 二枚の金と銀を連結し、正面を厚く守る。
美濃囲い 0 K28,S38,G49,G58 玉の隣に銀を置き、横からの攻めに備える。
船囲い 0 K68,S79,G69,G58/K78,S79,G69,G58 少ない手数で玉を左へ寄せ、急戦に備える。
片美濃囲い 0 K28,S38,G49,G69 左金を囲いに使わず、３八銀と４九金で守る。
高美濃囲い 1 K28,S38,G49,G47,P46 ５八金を４七へ上げ、４六の歩と３七の地点を守る。
銀冠 2 K28,S27,G38,G47 ２七銀を３八金で支える。高美濃とは銀の位置が違う。
銀冠穴熊 3 K19,L18,S27,G28,G38/K99,L98,S87,G88,G78 銀冠から玉を隅へ移す。教材は振り飛車側の例。
木村美濃 1 K28,G38,S47,P46 ３八金と４七銀で前方を支える。
金美濃 1 K28,G38,S48 玉の隣に３八金、中央寄りに４八銀を置く。
天守閣美濃 2 K87,S78,G69,G58,B88 ８八角の上に玉を置き、角筋から外す。
左美濃 1 K88,S78,G69,G58 居飛車で玉を左辺の美濃に収める。
四枚美濃 2 K87,S77,S78,G67,G69,B79 天守閣美濃から７七銀と６七金を加える。
ダイヤモンド美濃 2 K28,S38,G49,S47,G58 ３八銀・４七銀・５八金・４九金がひし形に並ぶ。
坊主美濃 2 K28,S38,G49 ２筋の自分の歩がない形。玉頭の弱さに注意。
銀矢倉 1 K88,G78,S67,S77 金の代わりに銀を使い、斜めの利きを生かす。
片矢倉 1 K78,G68,G67,S77 玉を七八に置き、角の打ち込みを警戒する。
総矢倉 2 K88,G78,G67,S77,S57 右銀も中央の守備に回す厚い矢倉。
矢倉穴熊 3 K99,L98,S88,G78,G67 矢倉の上部の厚みを残して玉を隅へ移す。
菊水矢倉 2 K89,G78,G67,S88 玉を下段に置き、銀を引いて受ける。
流れ矢倉 2 K79,N77,S57,G67,G78/K88,N77,S57,G67,G78 左銀を中央の５七に運び、空いた７七に桂を跳ねる例。玉は７九のまま戦う形と８八へ入る形がある。
カニ囲い 0 K69,G78,G58,S68 金銀を横に並べて矢倉への足場を作る。
雁木 0 S67,S57,G78,G58,P66 二枚の銀を並べて中央を押さえる。
金無双 1 K38,G48,G58,S28 二枚の金を並べる相振り飛車の守り。
中住まい 0 K58,G78,G38 玉を一段上げて左右の金を広げる。
中原囲い 1 K69,G78,G59,S48,S79 ６九玉と５九金を下段に置き、７八金と４八銀で支える。
エルモ囲い 1 K78,S68,G79 ７八玉の下を７九金、横を６八銀で守る。
ミレニアム 2 K89,N77,S88,G78,G67 桂を７七に跳ね、空いた８九に玉を入れる。図は８八銀と７八金・６七金で固めた例。
松尾流穴熊 3 K99,L98,S88,G78,S79,G67 ８八銀と７九銀に、７八金と６七金を組み合わせる居飛車穴熊の代表形。
ビッグ４ 3 K99,L98,S87,S77,G88,G78 ８七銀・７七銀の後ろを８八金・７八金で支える。金銀が２列に並ぶ四枚穴熊。
串カツ囲い 2 K98,L99,S88,G78 香の上へ玉を置き、隅で守る。
金開き 0 K59,G78,G38 左右の金を７八と３八に開く。図は玉を５九に残した例。５八玉の中住まいと区別して表示する。
早囲い 1 K78,S77,G69,G67,B79 矢倉へ急ぐ組み順。玉を６八から７八に運び、左金を６九に残したまま７九角と引く例。
アヒル囲い 2 K58,S68,S48,G79,G39 ５八玉を６八銀・４八銀で挟み、その斜め後ろに７九金・３九金を置く低い構え。
冒険王 3 K56,P55 アプリ内の呼称。５五歩の後ろに玉を５六まで進めた形。安全な囲いを勧めるものではない。
`)
positions(1,`
棒銀 0 R28,S26,P25 飛車先に銀を進めて突破を狙う。
原始棒銀 1 K59,R28,S15,P25,P17,P77/K59,R28,S25,P24 玉を初期位置に残し、囲う前に銀を繰り出す例。
早繰り銀 1 R28,S46,P36 ４六銀と３六歩で３五歩の仕掛けを狙う。教材では銀を３七から進める。
腰掛け銀 1 R28,S56,P57,P46 ５七歩のすぐ前に５六銀を置き、４五と６五の両方に利かせる。
角換わり 0 R28,S77/R28,S88 序盤に双方の角を交換して持ち角で戦う。
角換わり棒銀 1 R28,S26,S77,P25 角交換後、飛車先の銀で圧力をかける。
角換わり腰掛け銀 2 R28,S56,S77,P46 角交換後に銀を中央へ構える。
角換わり早繰り銀 2 R28,S46,S77,P36 持ち角を生かしながら銀で速攻する。
横歩取り 1 R34,P76,p84/R34,P76,p85/R34,P76,r86 二筋の歩交換後、飛車で三四の歩を取る。
相掛かり 0 R26,r84/R26,r82,p85/R28,r84,P25 互いに居飛車で飛車先の歩を交換する形。
引き飛車 0 R28,p23/R28 飛車先の歩交換後、飛車を２八まで引く。図は相手が２三に歩を打って受けた例。
浮き飛車 0 R26 飛車を六段目に浮かせて横に使う。
ひねり飛車 2 R76,P75,S79/R76,P75,S68 ２筋で浮いた飛車を６段目から７筋へ回す例。
右四間飛車 1 R48,P46 四筋に飛車を回して一点突破を狙う。
右四間腰掛け銀 2 R48,P46,S56 ５六銀は４五に利く。４六の歩を４五へ突くと、銀がその歩を支える。
右玉 1 K48,R29,G38/K38,R29,G48 玉を飛車側に構えて相手の狙いを外す。
角換わり右玉 2 K48,R29,S77,G38 角交換後に右辺で玉を守る。
矢倉棒銀 2 S77,G78,G67,S26,R28 矢倉の守りと飛車先の銀攻めを組み合わせる。
矢倉３七銀 1 S77,G78,G67,S37,R28 三七の銀から攻撃の形を選ぶ。
矢倉４六銀 2 S77,G78,G67,S46,R28 右銀を四六まで進めて三筋を狙う。
雀刺し 2 R18,L19,P15,N17 端に飛車と香を重ねる攻めの構え。
袖飛車 1 R38,P36 飛車を三筋に移し、歩の前進を支える。
居飛車穴熊 2 K99,L98,S88,G78,R28 ９八香で隅を空け、９九玉を８八銀と７八金で守る。
飯島流引き角 2 R28,B79,P77,S68,r42/R28,B79,P77,S68,r32/R28,B79,P77,S68,r52/R28,B79,P77,S68,r22 対振り飛車の例。７七歩を残して角を７九へ引く。
鳥刺し 2 R28,B79,S46,P77 引いた角と右銀を連携させて攻める。
`)
positions(2,`
四間飛車 0 R68 六筋に飛車を振り、相手の攻めを受けて反撃する。
三間飛車 0 R78 七筋から角と飛車を連携させる。
中飛車 0 R58 中央の五筋に飛車を据える。
向かい飛車 0 R88 先手の飛車を８八に振る。後手が８二飛なら、両者の飛車が８筋に並ぶ。
石田流 1 R76,P75,N77 ７五歩の後ろに７六飛を置き、７七桂で８五と６五を狙う。
石田流本組み 2 R76,P75,N77,B97,S67 端角と桂を加えて七筋に力を集める。
早石田 1 R78,P75,B88,P67 ７五歩で７筋の位を取り、８八角の利きを通したまま７八飛と振る。
升田式石田流 2 R76,P75,S67 角交換後に石田流へ組み替える。
ゴキゲン中飛車 1 R58,P55,B88,P67,P76 角道を開け中央の位を取る積極策。
ツノ銀中飛車 1 R58,S67,S47 銀を左右に並べ、中央を支える。
原始中飛車 1 R58,P55,S56 中央へ銀も繰り出して突破を図る。
５筋位取り中飛車 1 R58,P55 五筋の歩を五五まで伸ばす。
中飛車左穴熊 3 R58,K99,S88,G78,L98 中央で攻めながら左に玉を固める。
振り飛車穴熊 2 R68,K19,L18,S28/R78,K19,L18,S28/R88,K19,L18,S28/R58,K19,L18,S28 飛車を左へ振り、玉を右隅に入れる。
藤井システム 3 R68,K59,P16,N37,P45/R68,K59,P16,N37,P46 居玉の四間飛車から端と桂を使う速攻の形。
角交換四間飛車 1 R68,S88/R68,S77 角交換を利用して四間に振る。
四間飛車銀冠 2 R68,K28,S27,G38 四間飛車から玉頭に厚い銀冠を作る。
四間飛車高美濃 1 R68,K28,S38,G49,G47,P46 金を上げて四筋の攻防に備える。
ダイレクト向かい飛車 2 R88,S77,P87/R88,P87 角交換後、四間飛車などを経由せず２八から８八へ直接振る。
阪田流向かい飛車 2 R88,G77 角交換後、左金を前へ出す。
ノーマル三間飛車 0 R78,P66,B77 角道を止めてじっくり組む三間飛車。
三間飛車穴熊 2 R78,K19,L18,S28 三筋側の玉をさらに端まで運ぶ。
四間飛車穴熊 2 R68,K19,L18,S28 六筋に飛車を構え、右隅に玉を置く。
相振り飛車 1 R78,r32/R68,r42/R88,r32/R78,r22/R78,r42/R68,r32 両者とも飛車を振って向かい合う。
中飛車美濃囲い 1 R59,K28,S38,G49,G58/R58,K28,S38,G49 中央に飛車を置き、右に美濃を作る（5八に飛車がある間は片美濃、5九へ引けば金5八の本美濃）。
`)
positions(3,`
鬼殺し 2 N77,P76,B88,P67,R28 角道に桂を跳ね、急な攻めを狙う。
嬉野流 1 S68,B79,P77,R28,P57 初手▲６八銀で７九を空け、７七歩を動かさずに角を引く。
アヒル戦法 2 R26,B97,P77,K58,S68,S48,G79,G39 飛車を２六に浮かせ、角を９七に出して７七歩を残す例。玉の左右に銀を並べ、金を下段に置く。
筋違い角 2 B45,P76,R28 角交換後に異なる色の筋へ角を打つ代表形。
パックマン 2 P76,B88,p44 ▲７六歩に△４四歩と突き、８八の角で歩を取るように誘う後手の奇襲。
端角戦法 1 B97,P96 ９六歩で空けた９七に角を出し、８六から７五へ斜めに利かせる例。
地下鉄飛車 2 R19,L18,P16/R99,L98,P96/R19,L18,P15/R99,L98,P95 下段を通して飛車を端へ送る。
角頭歩戦法 2 P86,B88,P76,p34/P86,B88,P77/P86,B88,P76 角の前の歩を早く突く。図は▲７六歩△３四歩▲８六歩の例。
風車 2 R59,S47,S67,K38 飛車を下段に置き、左右への転換を狙う。
右玉地下鉄飛車 3 K48,R99,L98 アプリ内の呼称。自分の玉を４八に置き、下段を通って飛車を９九へ回した形。
新石田流 2 R78,P74,B88,P67,p34,p85 早石田の出だしから、△８五歩に▲７四歩と仕掛ける代表形。
中飛車大作戦 1 R58,P55,S56,S46 アプリ内の呼称。５八飛と５五歩に、５六銀・４六銀を組み合わせた形。
一間飛車 1 R18,P16 一筋へ飛車を回し、端攻めに備える。
九間飛車 2 R98,P95/R98,P96 飛車を９筋に振る。図は９五まで歩を伸ばし、９八に飛車を構えた例。
金上がり向かい飛車 2 G78,R88,P86 アプリ内の呼称。８八飛の隣に７八金を置き、８筋の歩を８六まで進めた形。
`)
function tactics(group,text){
 for(const line of text.trim().split('\n')){
  const [name,r,tip]=line.split(' ');
  rows.push({name,r:+r,group,tip});
 }
}
tactics(4,`
両取り 1 一手で相手の二枚以上の駒に狙いをつける。
王手飛車取り 3 王手と同時に飛車を狙う。
ふんどしの桂 2 桂の二方向の利きで二枚を狙う。
割り打ちの銀 2 相手の二枚の斜め前に銀を打ち、左右の後ろを狙う。
田楽刺し 2 香で縦に並んだ二枚を串刺しにする。
十字飛車 2 飛車の縦と横の利きで二枚を狙う。
角の両取り 1 角の斜めの利きで二枚を狙う。
垂れ歩 1 次に進めば成れる位置へ歩を打つ。
叩きの歩 0 相手の駒の直前に歩を打って反応を迫る。
継ぎ歩 2 歩を突き捨て、取らせた歩の前にもう一度歩を打つ。
合わせの歩 1 敵の歩にぶつけて持ち歩を打つ。
焦点の歩 2 敵の複数の駒が利く地点へ歩を打つ。
端攻め 0 一筋または九筋の歩をぶつける。
歩の突き捨て 0 取り返される位置に歩を進めて攻めの糸口を作る。
飛車先の歩交換 0 飛車の前で歩を交換し持ち歩を得る。
と金作り 0 歩を敵陣で成り、金と同じ動きに変える。
と金攻め 1 と金を進めて相手の駒を狙う。
龍作り 0 飛車を成り、斜めの守備力を得る。
馬作り 0 角を成り、縦横の利きを加える。
桂の不成 2 成れる桂を成らずに跳ねて二段先を狙う。
銀の不成 1 銀のままで斜め後ろの利きを残す。
飛車の打ち込み 0 敵陣に飛車を打って横や縦から狙う。
角の打ち込み 0 敵陣へ角を打って斜めから迫る。
香車の打ち込み 1 持ち香を打ち、縦に離れた相手の駒を狙う。
桂の跳ね出し 0 桂を中段まで進めて攻めに参加させる。
銀の進出 0 銀を前に出して敵陣へ迫る。
金の打ち込み 1 敵陣へ金を打って近距離を押さえる。
飛車角交換 1 飛車と角を続けて取り合う。
大駒の捕獲 0 飛車か角を取り、自分の持ち駒にする。
成香の攻め 1 香を成って横にも動ける駒に変える。
`)
tactics(5,`
底歩 1 自陣の一番奥に歩を打ち、上の味方を支える。
合駒 0 王手の筋を別の駒で遮る。
中合い 2 長い利きに対して玉から離れた所に合駒する。
移動合い 1 盤上の駒を動かして王手の筋を遮る。
早逃げ 1 王手の前に玉を危険な地点から遠ざける。
自陣飛車 1 自陣に飛車を打って守りに利かせる。
自陣角 1 自陣へ角を打ち、離れた地点を支える。
金の受け 0 玉のすぐそばを金で固める。
銀の受け 0 玉の周囲に銀を利かせる。
玉の退避 0 王手に対して玉を安全なマスへ動かす。
王手駒の捕獲 0 王手をかけている駒を取って受ける。
歩合い 0 歩を打って王手を遮る。
桂合い 2 桂を打って長い利きを止める。
香合い 2 香を打って王手を防ぐ。
馬の守り 1 自陣の玉の周りを馬で守る。
`)
tactics(6,`
王手 0 次に相手の玉を取れる状態にする。
詰み 2 相手が王手を外す合法手を失う。
両王手 3 二枚の駒で同時に王手をかける。
開き王手 2 駒を動かし、後ろの駒の利きで王手する。
入玉 2 玉が相手陣の三段目以内に入る。
千日手 3 同じ局面が同じ手番で四度現れる。
連続王手の千日手 3 連続で王手した側が反則負けになる繰り返し。
投了 0 負けを認め、対局を終える。
宣言勝ち 3 入玉して宣言条件を満たし勝利する。
必至 3 詰めろをかけ、相手の全応手後に一手詰めが残る形を確認する。
`)
const lookup=new Map(rows.map((x,i)=>[x.name,Object.assign(x,{id:i})]));
const key='nihon-shogi-scroll-v1';
function history(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
function earn(names){
 const data=history(),now=Date.now();
 for(const n of new Set(names)){
  if(!lookup.has(n))continue;
  const a=data[n]||{first:now,count:0};a.last=now;a.count++;data[n]=a;
 }
 try{localStorage.setItem(key,JSON.stringify(data))}catch{toast('図鑑を保存できませんでした')}
}
const distance=(i,j)=>Math.max(Math.abs(i%9-j%9),Math.abs(Math.floor(i/9)-Math.floor(j/9)));
function detect(E,before,s,m,moves,prior){
 const side=before.turn,at=i=>side===1?i:80-i;
 const loc=(v,flip)=>at((v%10-1)*9+(flip?Math.floor(v/10)-1:9-Math.floor(v/10)));
 const hits=new Map(),b=s.b,a=before.b,to=m.to,from=m.from,drop=from<0,t=Math.abs(b[to]),cap=Math.abs(a[to]);
 const y=i=>Math.floor(at(i)/9)+1,rank=y(to),king=b.indexOf(-8*side),own=b.indexOf(8*side);
 const hit=(name,ok,cells=[to])=>{if(ok)hits.set(name,cells)};
 const ply=moves.length,prev=moves.at(-2),exchange=s.h[1][6]&&s.h[-1][6];
 for(const item of rows){
  if(!item.shapes||item.group&&ply>60)continue;
  const n=item.name;
  if(/角換わり|角交換|阪田流|ダイレクト|升田式/.test(n)&&!exchange)continue;
  if(n==='横歩取り'&&!(cap===1&&to===loc(34,false)))continue;
  if(n==='引き飛車'){
   if(t!==7||to!==loc(28)||from<0||from%9!==to%9||rank<=y(from))continue;
   const own=i=>i%2===(ply-1)%2;
   if(!moves.some((v,i)=>own(i)&&v.from===loc(25)&&v.to===loc(24)&&
      moves[i+1]?.from===loc(23)&&moves[i+1]?.to===loc(24)&&
      moves[i+2]?.from===loc(28)&&moves[i+2]?.to===loc(24)))continue;
  }
  if(n==='早囲い'){
   // Follow the king, not just the destination. Ignore moves made by the opponent.
   let king=loc(59),route=[];
   for(let j=(ply-1)%2;j<ply;j+=2){
    if(moves[j].from===king){king=moves[j].to;route.push(king)}
   }
   if(route.length!==2||route[0]!==loc(68)||route[1]!==loc(78))continue;
  }
  if(n==="右玉地下鉄飛車"){
   let arrival;
   for(let j=ply-1;j>=0;j-=2)if(moves[j].to===loc(99)){arrival=moves[j];break}
   if(!arrival||arrival.from<0||y(arrival.from)!==9||b[loc(99)]!==7*side)continue;
  }
  if(n==='角頭歩戦法'&&(ply>6||from!==loc(87)||to!==loc(86)))continue;
  if(n==='ひねり飛車'&&!moves.some((v,i)=>i%2===(ply-1)%2&&v.from===loc(26,false)&&v.to===loc(76,false)))continue;
  if(n==='原始棒銀'&&moves.some((v,i)=>i%2===(ply-1)%2&&v.from===loc(59)))continue;
  if(n==='早石田'&&!E.attacks(b,loc(88),loc(33)))continue;
  if(n==='ダイレクト向かい飛車'){
   // Both bishops must already be in hand when the rook first leaves its home square.
   if(from!==loc(28)||to!==loc(88)||!before.h[1][6]||!before.h[-1][6]||
      moves.some((v,i)=>i<ply-1&&i%2===(ply-1)%2&&v.from===loc(28)))continue;
  }
  if(n==='新石田流'&&(side!==1||ply!==7||prev?.from!==loc(84)||prev.to!==loc(85)||from!==loc(75)||to!==loc(74)))continue;
  if(n==='端角戦法'&&b[loc(76,false)]===7*side&&b[loc(75,false)]===side)continue;
  if(n==='筋違い角'&&(!drop||t!==6))continue;
  if(n==='パックマン'){
   // This diagram is always shown from Black's seat.
   if(side===-1&&ply===2&&prev.from===loc(33)&&prev.to===loc(34)&&from===loc(67)&&to===loc(66))
    hit(n,true,[to,loc(22),loc(34)]);
   continue;
  }
  
  if(n==='嬉野流'){
   const first=moves[side===1?0:1];
   if(first?.from!==loc(79)||first.to!==loc(68))continue;
  }
  if(n==='相振り飛車'){
   const us=b.indexOf(side*7),them=b.indexOf(-side*7);
   if(us>=0&&them>=0&&at(us)%9<=4&&at(them)%9>=4&&to===us)hit(n,true,[us,them]);
   continue;
  }
  for(const shape of item.shapes){
   const mirror=!item.group&&/穴熊|矢倉|銀冠|美濃|船囲い|金無双/.test(n)&&!['天守閣美濃','左美濃'].includes(n)&&n!=='美濃囲い';
   for(const flip of mirror?[false,true]:[false]){
    const cells=shape.map(([v])=>loc(v,flip));
    if(!cells.includes(to)||!shape.every(([,p],i)=>b[cells[i]]===side*p))continue;
    if(n==='坊主美濃'&&b.some((piece,i)=>piece===side&&at(i)%9===(flip?1:7)))continue;
    if(n==='片美濃囲い'&&b[loc(58,flip)]===5*side)continue;
    hit(n,true,cells);
   }
  }
 }
 const attacked=(board,i,o)=>board.reduce((l,p,j)=>{if(p*o>0&&E.attacks(board,j,i))l.push(j);return l},[]);
 const targets=E.targets(b,to).filter(i=>b[i]*side<0),big=targets.filter(i=>Math.abs(b[i])>=4);
 const fork=big.length>=2&&!E.legal(s).some(v=>v.to===to);
 const checkers=attacked(b,king,side),was=attacked(a,a.indexOf(8*side),-side),evade=was.length>0;
 const threats=attacked(b,to,-side);
 hit('王手',checkers.length,[king]);hit('両王手',checkers.length>1,[king]);
 hit('開き王手',checkers.some(i=>i!==to),[king]);
 hit('王手飛車取り',targets.includes(king)&&targets.some(i=>E.base(Math.abs(b[i]))===7),targets);
 hit('両取り',fork,big);hit('ふんどしの桂',fork&&t===3,big);
 hit('割り打ちの銀',drop&&t===4&&big.filter(i=>y(i)>rank).length===2,big);
 hit('十字飛車',t===7&&fork&&big.some(i=>i%9===to%9)&&big.some(i=>i%9!==to%9),big);
 hit('角の両取り',fork&&t===6,big);
 if(t===2&&big.length){
  const line=b.slice();line[big[0]]=0;const second=E.targets(line,to).find(i=>line[i]*side<=-4);
  hit('田楽刺し',second!==undefined,[big[0],second]);
 }
 // prior is the position immediately before the opponent's last move.
 const pawnTradeAt=i=>prev?.to===i&&moves.at(-3)?.to===i&&
   prior?.b[i]===side&&prior.b[prev.from]===-side&&a[i]===-side;
 if(t===1){
  const front=to-side*9,p=b[front]*side;
  hit('垂れ歩',drop&&rank<=4&&!p);hit('叩きの歩',drop&&p<0);
  hit('合わせの歩',drop&&p===-1);
  hit('継ぎ歩',drop&&pawnTradeAt(front));
  hit('焦点の歩',drop&&threats.length>=2);
  hit('端攻め',!drop&&to%9%8===0&&(p===-1||cap===1));
  hit('歩の突き捨て',!drop&&!cap&&p===-1);
  hit('底歩',drop&&rank===9&&p>0);
 }
 hit('飛車先の歩交換',t===7&&!drop&&from%9===to%9&&pawnTradeAt(to));
 hit('と金作り',m.promote&&t===9);hit('と金攻め',!m.promote&&t===9&&targets.length);
 hit('龍作り',m.promote&&t===15);hit('馬作り',m.promote&&t===14);
 hit('成香の攻め',m.promote&&t===10);
 if(!drop&&(rank<=3||y(from)<=3)){hit('桂の不成',t===3);hit('銀の不成',t===4)}
 hit('飛車の打ち込み',drop&&rank<=3&&t===7);hit('角の打ち込み',drop&&rank<=3&&t===6);
 hit('香車の打ち込み',drop&&t===2&&targets.some(i=>distance(i,to)>1));
 hit('桂の跳ね出し',t===3&&!drop&&rank<=5);
 hit('銀の進出',t===4&&!drop&&rank<=5&&rank<y(from));hit('金の打ち込み',drop&&t===5&&rank<=3);
 hit('大駒の捕獲',[6,7].includes(E.base(cap)));
 hit('自陣飛車',drop&&rank>=7&&t===7);hit('自陣角',drop&&rank>=7&&t===6);
 const block=evade&&t!==8&&!cap;
 hit('合駒',block);hit('移動合い',block&&!drop);hit('中合い',block&&drop&&distance(to,own)>1);
 hit('歩合い',block&&m.drop===1);hit('桂合い',block&&m.drop===3);hit('香合い',block&&m.drop===2);
 hit('玉の退避',evade&&t===8);hit('王手駒の捕獲',was.includes(to));
 const underPressure=evade||b.some((p,i)=>p*side<0&&distance(i,own)<=3);
 hit('金の受け',underPressure&&t===5&&rank>=7&&E.attacks(b,to,own));
 hit('銀の受け',underPressure&&t===4&&rank>=7&&E.attacks(b,to,own));
 hit('馬の守り',t===14&&rank>=7&&distance(to,own)<=1);
 if(t===8){
  hit('入玉',rank<=3&&y(from)>3);
  const danger=i=>a.reduce((v,p,j)=>v+(p*side<0&&distance(i,j)<=2?1:0),0);
  hit('早逃げ',!evade&&!cap&&danger(from)>danger(to));
 }
 return hits;
}
function collect(before,s,m,event){
 if(lesson||game.practice||review!==null)return event;
 const hits=detect(E,before,s,m,game.moves,game.states.at(-3));
 if(event.name)hits.set(event.name,event.cells);
 const prior=game.states.at(-3),last=game.moves.at(-2);
 if(prior&&last&&last.to===m.to&&[6,7].includes(E.base(Math.abs(before.b[m.to])))&&E.base(Math.abs(prior.b[last.to]))+E.base(Math.abs(before.b[m.to]))===13)hits.set('飛車角交換',[m.to]);
 const end=game.result?.reason||'';
 if(end.includes('連続王手'))hits.set('連続王手の千日手',[]);
 else if(end.includes('同じ盤面'))hits.set('千日手',[]);
 if(hits.size&&(game.mode==="human"||before.turn===game.human))earn([...hits.keys()]);
 const priority=n=>n==='詰み'?100:n.includes('千日手')?99:n==='王手飛車取り'?95:n==='両王手'?94:n==='開き王手'?93:n==='王手'?92:lookup.get(n).r*10+Math.min(8,hits.get(n).length);
 const best=[...hits.keys()].filter(n=>lookup.has(n)).sort((a,b)=>priority(b)-priority(a))[0];
 if(!best)return event;
 const row=lookup.get(best);
 return {name:best,cells:hits.get(best),cue:event.cue==='mate'?'mate':event.cue==='check'?'check':row.group===0?'castle':''};
}
// Themes are keyed by meaning. Negative values reference the original ink atlas.
function paint(el,i){
 el.style.backgroundImage='url("assets/ink.webp")';
 el.style.backgroundSize='600% 600%';
 el.style.backgroundPosition=(i%6*20)+'% '+(Math.floor(i/6)*20)+'%';
}
function banner(item){
 const el=document.createElement('div');
 el.className='scrollArt';if(item.group===0)el.classList.add('fortP');el.dataset.r=item.r;
 el.innerHTML='<i></i><div><small>'+ranks[item.r]+'　·　'+groups[item.group]+(item.name==='冒険王'?'・アプリ内の呼称':item.group===0?' 完成':'')+'</small><b>'+item.name+'</b></div>';
 // One illustration per technique in stable catalogue order. Inset each tile to avoid bleed.
 const sheet=Math.floor(item.id/16),tile=item.id%16;
 const offset=n=>((n*102+1)/308*100)+'%';
 Object.assign(el.firstChild.style,{backgroundImage:'url("assets/emaki'+sheet+'.webp")',
  backgroundSize:'408% 408%',backgroundPosition:offset(tile%4)+' '+offset(Math.floor(tile/4))});
 el.style.setProperty('--accent',['#77432b','#27516d','#184d47','#592553','#7e2524','#25404b','#714d1b'][item.group]);
 el.lastChild.lastChild.style.fontSize=Math.min(13,59/item.name.length)+'cqw';
 return el;
}
// Keep the gallery independent from the sequence used by games.
function mateDeck(key){
 let state;
 if(key)try{state=JSON.parse(localStorage.getItem(key))}catch{}
 const valid=n=>Number.isInteger(n)&&n>=0&&n<20;
 if(!valid(state?.last)||!Array.isArray(state.left)||!state.left.every(valid)||
    new Set([...state.left,state.last]).size!==state.left.length+1)state={left:[],last:-1};
 return ()=>{
  const a=state.left;
  if(!a.length){
   for(let i=0;i<20;i++)a.push(i);
   for(let i=19;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
   }
   if(a[19]===state.last){
    const j=Math.floor(Math.random()*19);
    [a[j],a[19]]=[a[19],a[j]];
   }
  }
  state.last=a.pop();
  if(key)try{localStorage.setItem(key,JSON.stringify(state))}catch{}
  return state.last;
 };
}
const nextMate=mateDeck('hiyori-mate-shuffle-v1'),sampleMate=mateDeck();
function play(item,host,stay=false,duration=0,reduced=false){
 host.querySelector('.cutin')?.remove();
 host.querySelector('.scrollArt')?.remove();
 const el=banner(item);
 if(item.name==='詰み'){
  const n=(stay||host.id==='sceneBoard'?sampleMate:nextMate)();
  el.dataset.mate=String(n);
  if(n){
   const k=n>=18?n:n-1;
   Object.assign(el.firstChild.style,{backgroundImage:'url("assets/mate20.webp")',
    backgroundSize:'510% 408%',backgroundPosition:((k%5*102+1)/410*100)+'% '+((Math.floor(k/5)*102+1)/308*100)+'%'});
  }
  if(stay)el.querySelector('small').textContent='詰み 全20種 · タップで次へ';
 }
 if(!stay){el.style.cursor='pointer';el.title='タップで閉じる';el.onclick=()=>el.remove()}
 host.append(el);
 if(!reduced&&!document.body.classList.contains('plus-reduce')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  el.classList.add('unroll');
  if(item.r>=2&&fx.level>0)burst(el,'take',fx.level,130);
 }
 if(!stay)setTimeout(()=>el.remove(),duration||[720,1050,1390][fx.level]);
}
let worker;
function threat(s,m){
 if(worker){worker.terminate();worker=null}
 if(game.practice||lesson||game.result||review!==null||game.moves.length<24||E.check(s)||distance(m.to,s.b.indexOf(8*s.turn))>3||!window.Worker)return;
 try{
  const w=worker=new Worker('net.js?v=1');
  w.onmessage=e=>{
   w.terminate();
   if(e.data&&game.state===s&&!game.result&&review===null&&!lesson&&!game.practice){
    if(game.mode==='human'||s.turn!==game.human)earn(['必至']);if(display()===s)Voices.say('必至');
    if(fx.enabled&&fx.cutin&&display()===s)play(lookup.get('必至'),$('board').parentElement);
   }
  };
  w.postMessage(s);
 }catch{}
}
function finish(reason){
 const name=reason.includes('投了')?'投了':reason.includes('宣言')?'宣言勝ち':'';
 if(!name||game.practice||lesson)return;
 earn([name]);Voices.say(name);
 if(fx.enabled&&fx.cutin)play(lookup.get(name),$('board').parentElement);
}
function init(){
 const d=document.createElement('dialog');
 d.id='codexBook';d.setAttribute('aria-label','演出図鑑');
 d.innerHTML=`<header><h2>演出図鑑</h2><span></span><button class="closeLabel" aria-label="図鑑を閉じる">× 閉じる</button></header>
 <div class="folio"></div><div class="entryNote"></div><button class="wearArt"></button>
 <div class="filters"><input type="search" aria-label="技を検索" placeholder="技を検索"><select aria-label="分類"><option value="">全分類</option>${groups.map((g,i)=>'<option value="'+i+'">'+g+'</option>').join('')}</select><select aria-label="獲得状況"><option>すべて</option><option>獲得済み</option><option>未獲得</option>${ranks.map(r=>'<option>'+r+'</option>').join('')}</select></div>
 <div class="scrollList"></div><footer>自他の対局で収集 · 形から推定する目安です。練習と試聴は対象外です。</footer>`;
 document.body.append(d);
 const q=s=>d.querySelector(s),list=q('.scrollList'),stage=q('.folio'),search=q('input'),[group,filter]=d.querySelectorAll('select');
 let data,active;
 const use=q('.wearArt');
 function updateWear(){
  use.hidden=!active;
  if(!active)return;
  const state=Salon.emakiStatus(active,data);
  use.disabled=!state.ready||state.current;
  use.textContent=state.current?'✓ 自分のアイコンに設定中':state.ready?'この絵をアイコンにする':'解放条件　'+state.label;
 }
 use.onclick=()=>{if(active){Salon.chooseEmaki(active);updateWear()}};
 function preview(item,audio=true){
  active=item;updateWear();stage.replaceChildren();
  play(item,stage,true);
  const shuffle=item.name==='詰み';
  stage.onclick=shuffle?()=>preview(item,false):null;
  stage.style.cursor=shuffle?'pointer':'';
  if(shuffle){
   use.textContent='詰みの基本絵をアイコンにする';
   if(use.disabled)updateWear();
  }
  if(audio&&sound)Voices.say(item.name);
  if(audio&&sound)playSound('move',item.group===0?'castle':item.name==='詰み'?'mate':item.r>1?'check':'');
  const info=data[item.name];
  q('.entryNote').innerHTML='<b>'+item.name+' · '+ranks[item.r]+'</b>　'+item.tip+'<br><small></small>';
  q('.entryNote small').textContent=info?'発動 '+info.count+'回　初回 '+new Date(info.first).toLocaleString('ja-JP'):'未獲得　対局中の発動で記録';
  list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.value===item.id)));
 }
 function draw(){
  const a=rows.filter(x=>(!group.value||x.group===+group.value)&&x.name.includes(search.value.trim())&&(!filter.selectedIndex||(filter.selectedIndex<3?!!data[x.name]===(filter.selectedIndex===1):x.r===filter.selectedIndex-3)));
  list.innerHTML=a.map(x=>'<button value="'+x.id+'" data-r="'+x.r+'"><small>'+groups[x.group]+' · '+ranks[x.r]+'</small><br>'+(data[x.name]?'✓ ':'')+x.name+'</button>').join('')||'<p>該当する技はありません</p>';
  list.scrollTop=0;
  if(a.length)preview(a.includes(active)?active:a[0],false);
  else{active=null;stage.onclick=null;updateWear();stage.replaceChildren();q('.entryNote').textContent='検索条件を変えてください'}
 }
 function open(){
  data=history();q('header span').textContent='獲得 '+rows.filter(x=>data[x.name]).length+' / '+rows.length;
  group.value='';filter.selectedIndex=0;search.value='';active=lookup.get('銀冠');d.showModal();draw();
 }
 const listen=document.createElement('button');
 listen.textContent='声を試聴';listen.setAttribute('aria-label','選択中のボイスを試聴（音OFFでも再生）');
 listen.onclick=()=>{if(!fx.voiceVolume)return toast('声の音量が0%です');if(active)Voices.say(active.name,true,true)};
 q('header button').before(listen);
 d.addEventListener('close',Voices.stop);
 q('header button:last-child').onclick=()=>d.close();
 list.onclick=e=>{const b=e.target.closest('button');if(b)preview(rows[+b.value])};
 search.oninput=group.onchange=filter.onchange=draw;
 $('galleryLink').insertAdjacentHTML('beforebegin','<button id="bookLink">演出図鑑　全155種 ›</button>');
 $('runAll').parentElement.insertAdjacentHTML('afterend','<button id="bookMini">演出図鑑　全155種を見る ›</button>');
 $('bookLink').onclick=$('bookMini').onclick=open;
 if(location.hash==='#book')queueMicrotask(open);
}
return {history,banner,rows,groups,lookup,detect,collect,play,finish,paint,init,threat};
})();
if(typeof module!=='undefined')module.exports=Scroll;
