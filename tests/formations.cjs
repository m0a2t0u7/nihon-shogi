// Pattern matcher unit tests: constructed board fragments are not game replays.
const S=require('../scroll'),E=require('../engine'),assert=require('node:assert/strict');
const sq=v=>(v%10-1)*9+9-Math.floor(v/10);
let done=0;
for(const row of S.rows.filter(x=>x.shapes)){
 if(['早囲い','右玉地下鉄飛車','ダイレクト向かい飛車','パックマン','角頭歩戦法','新石田流','引き飛車'].includes(row.name))continue;
 let ok=false;
 for(const shape of row.shapes){
  const s=E.initial();s.b.fill(0);for(const [k,v] of shape)s.b[sq(k)]=v;
  if(!s.b.includes(8))s.b[76]=8;if(!s.b.includes(-8))s.b[4]=-8;
  s.h[1][6]=s.h[-1][6]=1;s.h[1][1]=1;s.turn=-1;
  for(const [k,v] of shape.filter(x=>x[1]>0)){
   const a=E.clone(s);a.turn=1;a.b[sq(k)]=row.name==='横歩取り'?-1:0;
   const m={from:-1,drop:v,to:sq(k)};
   if(S.detect(E,a,s,m,[{from:sq(79),to:sq(68)},{},{from:sq(26),to:sq(76)},{},m]).has(row.name))ok=true;
  }
 }
 assert(ok,row.name);done++;
}
// Legal sequences, no fabricated pieces or capture history.
function check(seq,name){
 let a=E.initial(),moves=[],names=new Set;
 for(const [from,to] of seq){
  const m=E.legal(a).find(m=>m.from===sq(from)&&m.to===sq(to)&&!m.promote);
  assert(m,name+': '+from+' → '+to);
  moves.push(m);const s=E.apply(a,m);names=new Set([...names,...S.detect(E,a,s,m,moves).keys()]);a=s;
 }
 assert(names.has(name),name+': '+[...names]);
}

check([[59,68],[13,14],[49,58]],'船囲い');
check([[28,68]],'四間飛車');
check([[77,76],[13,14],[89,77]],'鬼殺し');
check([[27,26],[83,84],[26,25],[84,85],[39,38],[13,14],[38,27],[14,15],[27,26]],'棒銀');

function replay(line){
 let a=E.initial(),moves=[],hits,prior;
 for(const z of line.split(' ')){
  const m=E.legal(a).find(m=>(z.startsWith('P*')?m.from<0&&m.drop===1:m.from===sq(+z.slice(0,2)))&&m.to===sq(+z.slice(2))&&!m.promote);
  assert(m,z);moves.push(m);const b=E.apply(a,m);
  hits=S.detect(E,a,b,m,moves,prior);prior=a;a=b;
 }
 return hits;
}
for(const [name,yes,no] of [
 ['ダイレクト向かい飛車','7776 3334 8822 3122 2888','7776 3334 8822 3122 7988 8384 8877 1314 2868 9394 6888'],
 ['パックマン','7776 4344','7776 6364'],
 ['角頭歩戦法','7776 3334 8786','7776 3334 9796'],
 ['新石田流','7776 3334 7675 8384 2878 8485 7574','7776 3334 7675 8384 2878 8485 5948 5142 7574'],
 ['引き飛車','2726 8384 2625 8485 6978 4132 2524 2324 2824 P*23 2428','2726 8384 2625 8485 6978 4132 2524 2324 2824 P*23 2426'],
 ['嬉野流','7968 3334 8879','2726 8384 7968 8485 8879']
]){
 assert(replay(yes).has(name),name);
 assert(!replay(no).has(name),name);
 if(name!=='嬉野流')done++;
}
// Synthetic legal sequences with waiting moves, not model games.
function setup(line){return replay(line.split(' ').map((m,i)=>(i?(i%2?'5142 ':'4251 '):'')+m).join(' '))}
const early='7776 7968 6877 5968 6878 5756 6766 4958 5867 8879';
assert(setup(early).has('早囲い'));
assert(!setup(early.replace('5968','5958 5868')).has('早囲い'));
assert(setup('3736 2937 4746 3948 4847 5948 4958 6968 7978 7776 8977 9998 2829 2999').has('右玉地下鉄飛車'));
done+=2;
const duck=setup('2726 2625 2826 9796 8897 5958 3948 7968 6979 4939');
assert(duck.has('アヒル囲い')&&duck.has('アヒル戦法'));
assert(setup('7776 6766 8877 9796 9695 2898').has('九間飛車'));
assert(setup('7776 7968 5756 6857 6766 6978 4958 5867 5969 6979 8977').has('流れ矢倉'));
assert(setup('7776 6766 8877 5968 6878 7759 8977 7889 7988 6978 4958 5867').has('ミレニアム'));
assert.equal(done,100);
for(const [name,coords] of [['松尾流穴熊',[[88,4],[79,4],[78,5],[67,5]]],['ビッグ４',[[87,4],[77,4],[88,5],[78,5]]]]){
 const board=new Map(S.lookup.get(name).shapes[0]);
 for(const [k,v] of coords)assert.equal(board.get(k),v);
}
const b=Array(81).fill(0);b[sq(56)]=4;b[sq(48)]=7;
assert(!E.attacks(b,sq(56),sq(46))&&E.attacks(b,sq(56),sq(45))&&E.attacks(b,sq(48),sq(46)));

const silverSacrifice='2726 8384 2625 8485 6978 4132 2524 2324 2824 P*23 2428 1314 3736 9394 3938 7162 3837 5354 3746 5142 4635 6364 3524 2324 ';
assert(!replay(silverSacrifice+'P*25').has('継ぎ歩'));
assert(!replay(silverSacrifice+'2824').has('飛車先の歩交換'));
assert(replay('2726 8384 2625 8485 6978 4132 2524 2324 2824').has('飛車先の歩交換'));
assert(replay('2726 8384 2625 8485 6978 4132 2524 2324 2824 P*23 2428 1314 3736 9394 3635 5142 3534 3334 P*35').has('継ぎ歩'));
assert(!replay('5968 8384 4958 8485 6878 7162 2726 5354 2625 5142 3938 4132 3827 9394 2726 6364 2615').has('原始棒銀'));
assert(replay('2726 8384 2625 8485 3938 3334 3827 2233 2726 7162 2615').has('原始棒銀'));
assert(!replay('7776 3334 7675 8384 8977 5142 2878').has('早石田'));
assert(replay('7776 3334 7675 8384 2878').has('早石田'));
assert(replay('3736 8384 4746 8485 3948 3334 4847 5142 4645 7162 4746').has('早繰り銀'));
console.log('100 patterns, legal opening pairs, two castles and pawn exchange controls passed');
