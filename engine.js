(function(root){
'use strict';
const P=1,L=2,N=3,S=4,G=5,B=6,R=7,K=8;
const names=['','歩','香','桂','銀','金','角','飛','玉','と','成香','成桂','成銀','','馬','龍'];
const values=[0,100,290,320,430,520,760,900,20000,540,530,530,530,0,1050,1250];
const type=p=>Math.abs(p), side=p=>p>0?1:-1, base=t=>t>8?t-8:t, row=i=>Math.floor(i/9), col=i=>i%9;
function initial(){let b=Array(81).fill(0);let back=[L,N,S,G,K,G,S,N,L];for(let c=0;c<9;c++){b[c]=-back[c];b[18+c]=-P;b[54+c]=P;b[72+c]=back[c]}b[10]=-R;b[16]=-B;b[64]=B;b[70]=R;return{b,h:{1:Array(9).fill(0),'-1':Array(9).fill(0)},turn:1}}
function clone(s){return{b:s.b.slice(),h:{1:s.h[1].slice(),'-1':s.h[-1].slice()},turn:s.turn}}
function targets(b,i){let p=b[i],t=type(p),o=side(p),r=row(i),c=col(i),a=[];if(!p)return a;
const step=(dr,dc,slide=false)=>{for(let n=1;n<9;n++){let y=r+dr*o*n,x=c+dc*o*n;if(y<0||y>8||x<0||x>8)break;let j=y*9+x;if(b[j]&&side(b[j])===o)break;a.push(j);if(b[j]||!slide)break}};
if(t===P)step(-1,0);else if(t===L)step(-1,0,true);else if(t===N){step(-2,-1);step(-2,1)}else if(t===S){[[-1,-1],[-1,0],[-1,1],[1,-1],[1,1]].forEach(v=>step(...v))}else if(t===G||[9,10,11,12].includes(t)){[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,0]].forEach(v=>step(...v))}else if(t===K){for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)step(dr,dc)}else{if(t===B||t===14){[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(v=>step(...v,true));if(t===14)[[-1,0],[1,0],[0,-1],[0,1]].forEach(v=>step(...v))}if(t===R||t===15){[[-1,0],[1,0],[0,-1],[0,1]].forEach(v=>step(...v,true));if(t===15)[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(v=>step(...v))}}return a}
function attacks(b,i,j){
 let p=b[i];if(!p||i===j)return false;let t=type(p),o=side(p),dr=(row(j)-row(i))*o,dc=(col(j)-col(i))*o,ar=Math.abs(dr),ac=Math.abs(dc),ray=false;
 if(t===P)return dr===-1&&dc===0;
 if(t===N)return dr===-2&&ac===1;
 if(t===S)return dr===-1&&ac<=1||dr===1&&ac===1;
 if(t===G||t>=9&&t<=12)return dr===-1&&ac<=1||dr===0&&ac===1||dr===1&&dc===0;
 if(t===K)return ar<=1&&ac<=1;
 if(t===L)ray=dr<0&&dc===0;
 if(t===B||t===14){if(t===14&&(ar+ac===1))return true;ray=ar===ac}
 if(t===R||t===15){if(t===15&&ar===1&&ac===1)return true;ray=dr===0||dc===0}
 if(!ray)return false;let rr=Math.sign(row(j)-row(i)),cc=Math.sign(col(j)-col(i));for(let r=row(i)+rr,c=col(i)+cc;r!==row(j)||c!==col(j);r+=rr,c+=cc)if(b[r*9+c])return false;return true
}
function check(s,o=s.turn){let k=s.b.indexOf(o*K);if(k<0)return false;for(let i=0;i<81;i++)if(s.b[i]&&side(s.b[i])!==o&&attacks(s.b,i,k))return true;return false}
function apply(s,m){let n=clone(s),o=s.turn;if(m.from<0){n.h[o][m.drop]--;n.b[m.to]=o*m.drop}else{let t=type(n.b[m.from]),capture=n.b[m.to];if(capture)n.h[o][base(type(capture))]++;n.b[m.from]=0;n.b[m.to]=o*(m.promote?t+8:t)}n.turn=-o;return n}
const zone=(i,o)=>o===1?row(i)<=2:row(i)>=6;
function pseudo(s,tactical=false){let a=[],o=s.turn;for(let i=0;i<81;i++){let p=s.b[i];if(!p||side(p)!==o)continue;let t=type(p);for(const to of targets(s.b,i)){if(type(s.b[to])===K)continue;let can=[P,L,N,S,B,R].includes(t)&&(zone(i,o)||zone(to,o)),r=o===1?row(to):8-row(to),must=(t===P||t===L)&&r===0||t===N&&r<=1;if(!must&&(!tactical||s.b[to]))a.push({from:i,to,promote:false});if(can)a.push({from:i,to,promote:true})}}
if(tactical)return a;
for(let t=1;t<=7;t++)if(s.h[o][t])for(let to=0;to<81;to++){if(s.b[to])continue;let r=o===1?row(to):8-row(to);if((t===P||t===L)&&r===0||t===N&&r<=1)continue;if(t===P&&s.b.some((p,i)=>p===o*P&&col(i)===col(to)))continue;a.push({from:-1,to,drop:t,promote:false})}return a}
// Test king safety on the board alone. Hands and side-to-move never change.
function safe(s,m){
 const b=s.b,o=s.turn,f=m.from,t=m.to,old=b[t],p=f<0?o*m.drop:b[f];
 if(f>=0)b[f]=0;
 b[t]=p+(m.promote?8*o:0);
 const valid=!check(s,o);
 b[t]=old;if(f>=0)b[f]=p;
 return valid;
}
function legal(s,skipPawnMate=false){
 const pawnCheck=s.b.indexOf(-s.turn*K)+9*s.turn;
 return pseudo(s).filter(m=>safe(s,m)&&(skipPawnMate||m.drop!==P||m.to!==pawnCheck||legal(apply(s,m),true).length>0))
}
function key(s){return s.b.join(',')+'|'+s.h[1].join(',')+'|'+s.h[-1].join(',')+'|'+s.turn}
function declaration(s){let o=s.turn,k=s.b.indexOf(o*K);if(k<0||!zone(k,o)||check(s,o))return false;let count=0,points=0;s.b.forEach((p,i)=>{if(p&&side(p)===o&&type(p)!==K&&zone(i,o)){count++;points+=[B,R].includes(base(type(p)))?5:1}});for(let t=1;t<=7;t++)points+=s.h[o][t]*([B,R].includes(t)?5:1);return count>=10&&points>=(o===1?28:27)}
function evaluate(s,safety=0){
 let total=0,kings={1:s.b.indexOf(K),'-1':s.b.indexOf(-K)},force=0;for(let p of s.b)if(p&&type(p)!==K)force+=values[type(p)];const endgame=Math.max(0,1-force/12000);
 for(let i=0;i<81;i++){let p=s.b[i];if(!p)continue;let o=side(p),t=type(p),r=o===1?row(i):8-row(i),advance=8-r,center=4-Math.abs(4-col(i)),v=values[t];
  if(t===P)v+=advance*4+center*2;
  else if(t===N)v+=center*5+advance*3-(r===8?8:0);
  else if(t===S||t===G){v+=center*3;let k=kings[o];if(k>=0){let distance=Math.max(Math.abs(row(k)-row(i)),Math.abs(col(k)-col(i)));v+=Math.max(0,3-distance)*12;}}
  else if(t===B||t===R||t===14||t===15)v+=targets(s.b,i).length*3+(t>8?center*5:0);
  else if(t===K){v+=(r*4-Math.abs(4-col(i))*-4)*(1-endgame);let threats=0,guards=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){let y=row(i)+dr,x=col(i)+dc;if(y<0||y>8||x<0||x>8)continue;let q=s.b[y*9+x];if(q&&side(q)===o&&type(q)!==K)guards+=type(q)===G||type(q)===S?12:5;if(q&&side(q)!==o)threats+=12;}v+=guards-threats;
   if(safety){
    // Reward guards around the king and a pawn shield in front.
    let shield=0;
    for(let dx=-1;dx<=1;dx++){
     const y=row(i)-o,x=col(i)+dx;
     if(y>=0&&y<9&&x>=0&&x<9){
      const q=s.b[y*9+x]*o;
      shield+=q===P?10:q===G||q===S?7:q<0?-16:0;
     }
    }
    v+=safety*(shield+guards-threats*2);
   }}
  else v+=advance*3;
  total+=o*v;
 }
 for(let o of [1,-1])for(let t=1;t<=7;t++)total+=o*s.h[o][t]*values[t]*1.04;return Math.round(total*s.turn)
}
// The labels describe an internal ladder, not certified playing strength.
// rank, style, normal search depth, capture extension, ms, slip %, max loss, style bias
const ladder=[
 ['15級','入門・歩を進める',1,1,300,36,210,16],
 ['12級','駒取りを好む',1,2,380,30,185,14],
 ['10級','銀を前に出す',2,2,470,25,158,13],
 ['8級','玉を固める',2,2,580,21,135,12],
 ['6級','角筋を生かす',2,3,700,17,110,11],
 ['5級','飛車先を攻める',3,2,860,14,90,10],
 ['4級','金銀で守る',3,3,1050,11,72,9],
 ['3級','成りを狙う',3,4,1300,8,55,8],
 ['2級','中央を厚くする',4,4,1650,6,40,7],
 ['1級','反撃を読む',4,5,2050,4,28,5],
 ['初段','王手を重視',5,5,2600,2,15,3],
 ['二段','最善手を追う',6,6,3300,0,0,0],
 ['14級','中央の歩を伸ばす',1,1,325,34,201,16],
 ['13級','金銀を寄せる',1,2,350,32,193,15],
 ['11級','角を活用する',1,2,425,28,170,14],
 ['9級','歩を交換する',2,2,520,23,145,13],
 ['7級','飛車を活用する',2,2,640,19,120,11],
 ['三段','王手の順を優先探索',7,6,4000,0,0,0],
 ['四段','駒の取り合いを深く読む',7,7,4800,0,0,0],
 ['五段','終盤の攻めを精読',8,7,5600,0,0,0],
 ['六段','長い応酬を読む',9,8,6800,0,0,0],
 ['七段','最長の持ち時間で精読',10,9,8200,0,0,0],
 ['20級','最初の一歩・気楽に指す',1,0,180,56,310,22],
 ['19級','歩をゆっくり動かす',1,0,200,52,290,20],
 ['18級','駒の取り合いを覚える',1,1,220,48,270,19],
 ['17級','少しずつ前へ進む',1,1,245,44,250,18],
 ['16級','守りと攻めを試す',1,1,270,40,230,17]
].map(([rank,style,depth,qLimit,ms,slip,loss,bias])=>({rank,style,depth,qLimit,ms,slip,loss,bias}));
// Stable save IDs keep pre-2.3 ranks intact.
const orderIds=[23,24,25,26,27,1,13,14,2,15,3,16,4,17,5,6,7,8,9,10,11,12,18,19,20,21,22];
const lv=id=>orderIds.indexOf(id)+1;
const mateDepth=n=>n===27?9:n>=26?7:n>=21?5:n>=16?3:0;
const ordered=orderIds.map(id=>({...ladder[id-1],id,mateDepth:mateDepth(lv(id))}));
function chooseMove(s,scored,level,random){
 const profile=ladder[level-1],best=scored[0];
 if(!profile||!profile.loss||Math.abs(best.v)>80000||scored.length===1)return best.m;
 if(!s.b.some(p=>Math.abs(p)>8) && s.b.filter(Boolean).length===40){
   const start=initial().b;
   if(s.b.filter((p,i)=>p!==start[i]).length<=2){
     const open=scored.filter(x=>[56,61].includes(s.turn===1?x.m.from:80-x.m.from)&&best.v-x.v<=50);
     if(open.length)return open[Math.floor(random()*open.length)].m;
   }
 }
 const slip=random()*100<profile.slip, limit=slip?profile.loss:profile.bias*2;
 const options=scored.filter(x=>best.v-x.v<=limit).slice(0,slip?10:5);
 const ranked=options.map(({m,v})=>{
   const t=m.drop||type(s.b[m.from]), capture=!!s.b[m.to];
   const forward=m.from>=0&&(row(m.from)-row(m.to))*s.turn>0;
   const king=s.b.indexOf(s.turn*K);
   const guard=(t===S||t===G)&&Math.max(Math.abs(row(king)-row(m.to)),Math.abs(col(king)-col(m.to)))<=1;
   const style=[t===P&&forward,capture,t===S&&forward,guard,t===B||col(m.to)===(s.turn===1?2:6),
     col(m.to)===(s.turn===1?7:1),guard,m.promote,col(m.to)===4,capture,check(apply(s,m)),false,t===P&&col(m.to)===4,guard,t===B,t===P&&capture,t===R,false,false,false,false,false,t===P&&forward,t===P&&forward,capture,t===S&&forward,guard][level-1];
   const noise=(random()+random()-1)*(slip?limit:profile.bias);
   return {m,value:v+(style?profile.bias:0)+noise};
 });
 return ranked.sort((a,b)=>b.value-a.value)[0].m;
}
function studyOptions(){
 const p=ordered[ordered.length-1];
 return {study:true,ladderGame:true,level:p.id,depth:p.depth,ms:p.ms,minReply:0}
}
function search(s,{study=false,ms=900,depth=5,level=9,progress=null,history=[],ladderGame=false,random=Math.random}={}){
 const strength=ladderGame?lv(level):0;
 const safety=0;
 const advanced=strength>=21;
 const historyBonus=new Map();
 let qLimit=ladderGame?ladder[level-1].qLimit:4;
 const start=Date.now(),end=start+ms,timeout=Symbol('timeout'),tt=new Map(),killers=[],path=new Set();let nodes=0,completed=0,scored=[],rootMoves=legal(s);if(!rootMoves.length)return{move:null,pv:[],depth:0,nodes,score:-90000,candidates:[]};
 // Estimate direct checks for ordering only. Legality still uses the full board.
 function givesCheck(s,m){
  const o=s.turn,b=s.b,king=b.indexOf(-o*K);
  if(king<0)return false;
  const prev=b[m.to],piece=m.from<0?o*m.drop:b[m.from];
  if(m.from>=0)b[m.from]=0;
  b[m.to]=piece+(m.promote?8*o:0);
  const yes=attacks(b,m.to,king);
  b[m.to]=prev;if(m.from>=0)b[m.from]=piece;
  return yes;
 }
 const moveKey=m=>(m.from+1)*512+m.to*4+(m.promote?1:0)+(m.drop||0)*65536;
 function order(s,moves,ply,preferred){return moves.map(m=>({m,v:(preferred&&moveKey(m)===moveKey(preferred)?1e7:0)+(s.b[m.to]?values[type(s.b[m.to])]*16-values[type(s.b[m.from])||1]:0)+(strength>=16&&ply<3&&givesCheck(s,m)?620:0)+(m.promote?500:0)+(killers[ply]===moveKey(m)?300:0)+(advanced?(historyBonus.get(moveKey(m))||0):0)})).sort((a,b)=>b.v-a.v).map(x=>x.m)}
 function tick(){nodes++;if((nodes&31)===0&&Date.now()>=end)throw timeout}
 function neg(s,d,alpha,beta,ply,q=0){
  tick();const inCheck=check(s);if(ply>=16)return{v:evaluate(s),pv:[]};const hash=key(s);if(path.has(hash))return{v:0,pv:[]};let entry=d>0?tt.get(hash):null;
  if(entry&&entry.depth>=d&&Math.abs(entry.v)<80000){if(entry.flag==='exact')return{v:entry.v,pv:entry.pv};if(entry.flag==='lower')alpha=Math.max(alpha,entry.v);if(entry.flag==='upper')beta=Math.min(beta,entry.v);if(alpha>=beta)return{v:entry.v,pv:entry.pv}}
  const origAlpha=alpha,origBeta=beta;let best=-Infinity,bestPV=[],moves;
  if(d<=0&&!inCheck){best=evaluate(s,safety);if(best>=beta)return{v:best,pv:[]};if(best>alpha)alpha=best;if(q>=qLimit)return{v:best,pv:[]};moves=pseudo(s,true).filter(m=>safe(s,m));if(!moves.length)return{v:best,pv:[]}}
  else{moves=legal(s);if(!moves.length)return{v:-90000+ply,pv:[]}}
  path.add(hash);
  try{let seen=0;for(let m of order(s,moves,ply,entry?.pv?.[0])){
   const next=apply(s,m),q2=q+(d<=0?1:0);
   // Search late quiet moves more shallowly. Recheck every improvement.
   const reduce=advanced&&Number.isFinite(alpha)&&d>=3&&++seen>=(strength>=21?5:8)&&!inCheck&&!s.b[m.to]&&!m.promote&&!check(next);
   let child=reduce?neg(next,d-2,-alpha-1,-alpha,ply+1,q2):null;
   if(!child||-child.v>alpha)child=neg(next,d-1,-beta,-alpha,ply+1,q2);
   let v=-child.v;if(v>best){best=v;bestPV=[m,...child.pv]}if(v>alpha)alpha=v;if(alpha>=beta){if(!s.b[m.to]){killers[ply]=moveKey(m);if(advanced&&d>0)historyBonus.set(moveKey(m),Math.min(240,(historyBonus.get(moveKey(m))||0)+d*d))}break}}}finally{path.delete(hash)}
  if(d>0&&tt.size<(ladderGame&&level>=20?30000:14000))tt.set(hash,{depth:d,v:best,flag:best<=origAlpha?'upper':best>=origBeta?'lower':'exact',pv:bestPV.slice(0,8)});return{v:best,pv:bestPV}
 }
 // A forcing line is accepted only if every legal evasion also leads to mate.
 // Use display order here: several old storage IDs are intentionally out of order.
 if(mateDepth(strength)&&ms>=250){
  const fraction=strength<=20 ? .06 : strength<=22 ? .10 : strength<=24 ? .14 : .18;
  const deadline=start+Math.min(ms*fraction,1350);
  function forceMate(pos,left){
   if(Date.now()>=deadline)throw timeout;
   const checks=[];
   for(const m of legal(pos)){
    const next=apply(pos,m);if(!check(next))continue;
    if(Date.now()>=deadline)throw timeout;
    const replies=legal(next);nodes++;
    if(!replies.length)return [m];
    if(left>1)checks.push({m,next,replies});
   }
   for(const {m,next,replies} of checks.sort((a,b)=>a.replies.length-b.replies.length)){
    let line=[];
    for(const reply of replies){
     const sub=forceMate(apply(next,reply),left-2);
     if(!sub){line=null;break}
     if(line.length<sub.length+2)line=[m,reply,...sub]
    }
    if(line)return line;
   }
   return null;
  }
  try{
   const depthLimit=mateDepth(strength);
   for(let d=3;d<=depthLimit;d+=2){
    const pv=forceMate(s,d);
    if(pv)return {mateProof:true,move:pv[0],pv,depth:pv.length,nodes,elapsed:Date.now()-start,score:90000-pv.length,candidates:[{move:pv[0],pv,score:90000-pv.length}]}
   }
  }catch(err){if(err!==timeout)throw err}
 }
 rootMoves=order(s,rootMoves,0,null);let fallback=rootMoves[0];
 for(let d=1;d<=depth;d++){
 // Establish a complete first pass before extending exchanges in complex positions.
 if(ladderGame)qLimit=d===1&&depth>1?Math.min(2,ladder[level-1].qLimit):ladder[level-1].qLimit;
 let round=[],leader=-Infinity,top=[];
 // Bounds outside the style and slip windows cannot enter the lottery.
 const margin=ladderGame?Math.max(2*ladder[level-1].bias,ladder[level-1].loss)+1:Infinity;
 try{for(let m of rootMoves){if(Date.now()>=end)throw timeout;let n=apply(s,m),penalty=history.filter(h=>h===key(n)).length*12,child=neg(n,d-1,-Infinity,margin-leader-penalty,1);if(study){
    top.push(-child.v-penalty);top.sort((a,b)=>b-a);if(top.length>3)top.pop();
    if(top.length===3)leader=top[2];
   }else leader=Math.max(leader,-child.v-penalty);round.push({m,v:-child.v-penalty,pv:[m,...child.pv].slice(0,8)})}}catch(err){if(err!==timeout)throw err;break}
 scored=round.sort((a,b)=>b.v-a.v);completed=d;rootMoves=scored.map(x=>x.m);fallback=scored[0].m;if(progress)progress({depth:d,nodes,elapsed:Date.now()-start,score:scored[0].v});if(scored[0].v>80000)break;
 }
 if(!scored.length&&ladderGame){
   // On a very slow device, never fall back to the first generated capture.
   scored=rootMoves.map(m=>{
     const n=apply(s,m),mate=check(n)&&!legal(n).length;
     const exposed=!mate&&n.b.some((p,i)=>p*n.turn>0&&attacks(n.b,i,m.to));
     return {m,v:mate?89999:-evaluate(n)-(exposed?values[type(n.b[m.to])]:0),pv:[m]};
   }).sort((a,b)=>b.v-a.v);
 }
 if(study){
   if(!completed)return {move:null,pv:[],depth:0,nodes,candidates:[],incomplete:true};
   fallback=scored[0].m;
 }
 else if(scored.length&&ladderGame)fallback=chooseMove(s,scored,level,random);
 else if(scored.length){const tolerance=[350,250,165,100,65,35,15,5,0][level-1]??0,candidates=scored.filter(x=>scored[0].v-x.v<=tolerance),weights=candidates.map(x=>Math.exp((x.v-scored[0].v)/Math.max(12,tolerance/2)));let pick=Math.random()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<candidates.length;i++){pick-=weights[i];if(pick<=0){fallback=candidates[i].m;break}}}
 const chosen=scored.find(x=>moveKey(x.m)===moveKey(fallback));return{move:fallback,pv:chosen?.pv||[fallback],depth:completed,nodes,elapsed:Date.now()-start,score:chosen?.v??evaluate(s),candidates:scored.slice(0,3).map(x=>({move:x.m,score:x.v,pv:x.pv}))}
}
const api={studyOptions,ordered,orderIds,lv,ladder,initial,clone,targets,check,apply,legal,pseudo,key,declaration,search,names,values,type,side,base,zone,evaluate,attacks};root.Shogi=api;if(typeof module!=='undefined')module.exports=api;
})(typeof self!=='undefined'?self:globalThis);

