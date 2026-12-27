// Pattern matcher unit tests: constructed board fragments are not game replays.
const S=require('../scroll'),E=require('../engine'),assert=require('node:assert/strict');
const sq=v=>(v%10-1)*9+9-Math.floor(v/10);
let done=0;
for(const row of S.rows.filter(x=>x.shapes)){
 if(row.name==='パックマン')continue;
 let ok=false;
 for(const shape of row.shapes){
  const s=E.initial();s.b.fill(0);for(const [k,v] of shape)s.b[sq(k)]=v;
  if(!s.b.includes(8))s.b[76]=8;if(!s.b.includes(-8))s.b[4]=-8;
  s.h[1][6]=s.h[-1][6]=1;s.h[1][1]=1;s.turn=-1;
  for(const [k,v] of shape.filter(x=>x[1]>0)){
   const a=E.clone(s);a.turn=1;a.b[sq(k)]=row.name==='横歩取り'?-1:0;
   const m={from:row.name==='新石田流'?sq(75):-1,drop:v,to:sq(k)};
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
check([[77,76],[63,64]],'パックマン');done++;
check([[59,68],[13,14],[49,58]],'船囲い');
check([[28,68]],'四間飛車');
check([[77,76],[13,14],[89,77]],'鬼殺し');
check([[27,26],[83,84],[26,25],[84,85],[39,38],[13,14],[38,27],[14,15],[27,26]],'棒銀');
assert.equal(done,100);
console.log('100 named shape recognizers including 5 legal sequence tests passed.');
