// Search every legal checking move and verify all continuations for branching problems.
// The evaluator uses the same legal move generator as the game.
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const assert=require('node:assert/strict');
const E=require(root+'/engine.js');
const a=fs.readFileSync(root+'/app.js','utf8'),p=fs.readFileSync(root+'/plus.js','utf8');
const ctx={E,notation:()=>''};
vm.runInNewContext(a.slice(a.indexOf('function sq('),a.indexOf("$('learnNav').onclick=()=>Plus.studyHub"))+
 p.slice(p.indexOf('for(const [a,b,c] of puzzleDefs.slice()'),p.indexOf('apply();\nconst attacks='))+
 p.slice(p.indexOf('castleDefs.push('),p.indexOf('for(const [label,line] of castleDefs'))+
 p.slice(p.indexOf('const attacks={'),p.indexOf('function branchChoice'))+p.slice(p.indexOf('const bank='),p.indexOf('function todaySet('))+';Object.assign(this,{puzzleDefs,practiceIds,puzzle,castleDefs,example})',ctx);
const {puzzleDefs,practiceIds,puzzle,castleDefs,example}=ctx;
console.log('defs',puzzleDefs.length,'topic moves',castleDefs.map((c,i)=>example(i).moves.length).join(','));
const ids=Object.values(practiceIds).flat(),info=[];
console.log('catalog',ids.length,'unique index',new Set(ids).size,'unique title',new Set(ids.map(i=>puzzleDefs[i][0])).size,'5 pack',ids.filter(i=>i>=420&&i<470).length);
const eq=(m,l)=>m.from===l.from&&m.to===l.to&&m.promote===l.promote&&m.drop===l.drop;
let calls=0;
function win(s,m,d){
 const n=E.apply(s,m);if(!E.check(n))return false;
 const replies=E.legal(n);calls++;
 if(!replies.length)return true;
 if(d<3)return false;
 return replies.every(r=>canWin(E.apply(n,r),d-2))
}
let memo;
function canWin(s,d){
 const k=E.key(s)+'/'+d;
 if(!memo.has(k))memo.set(k,E.legal(s).some(m=>win(s,m,d)));
 return memo.get(k);
}
function coord(t){return [t%9,Math.floor(t/9)]}
for(const [depth,list] of Object.entries(practiceIds)){
 for(const id of list){
  memo=new Map();
  const def=puzzleDefs[id],s=puzzle(...def).states[0],line=def[4]||[];
  const king=s.b.indexOf(-8),pieces=s.b.map((v,i)=>[v,i]).filter(z=>z[0]!==0);
  const canon=(axis,rel)=>[pieces.map(([v,i])=>[v,axis*(i%9-(rel?king%9:4)),Math.floor(i/9)-(rel?Math.floor(king/9):0)]).sort().join('|'),s.h[1]].join();
  const record={id,depth:+depth,title:def[0],tip:def[3],line,king,exact:[canon(1,false),canon(-1,false)].sort()[0],shape:[canon(1,true),canon(-1,true)].sort()[0],fault:[],wins:[]};
  const f=record.fault;
  if(E.check(s,-1))f.push('initial check');
  if(s.h[-1].some(n=>n<0)||pieces.length!==def[1].length)f.push('material');
  for(const o of [-1,1])for(let c=0;c<9;c++){
   if(s.b.filter((v,i)=>i%9===c&&v===o).length>1)f.push('nifu');
   if([1,2,3].includes(s.b[(o>0?0:72)+c]*o)||s.b[(o>0?9:63)+c]===3*o)f.push('stuck')
  }
  if(line.length!==+depth)f.push('depth');
  let t=s;
  record.defences=[];
  for(let j=0;j<line.length;j++){
   const m=line[j],leg=E.legal(t);
   if(j%2===1)record.defences.push({choices:leg.length,king:m.from===t.b.indexOf(-8),drop:m.from<0});
   if(!leg.some(l=>eq(m,l)))f.push('illegal'+j);
   if(j%2===0){
    let wins=leg.filter(v=>win(t,v,line.length-j));record.wins.push(wins);
    if(!wins.some(l=>eq(m,l)))f.push('escape'+j);
    if(line.length-j>=3&&wins.some(v=>win(t,v,line.length-j-2)))f.push('shorter'+j);
   }
   t=E.apply(t,m);
   if(j%2===0&&!E.check(t))f.push('no check'+j);
  }
  if(!E.check(t)||E.legal(t).length)f.push('no mate');
  record.left=t.h[1].reduce((a,b)=>a+b,0);
  const m=line[0]||record.wins[0]?.[0];
  if(m){
   record.piece=m.drop||s.b[m.from];record.kind=record.piece+(m.drop?'d':m.promote?'+':'m');
   record.motif=record.kind+'@'+Math.abs(m.to%9-king%9)+','+(Math.floor(m.to/9)-Math.floor(king/9));
  }
  info.push(record);
 }
 const rows=info.filter(t=>t.depth===+depth);
 console.log('depth',depth,'calls',calls,'faults',rows.filter(t=>t.fault.length).map(t=>[t.id,t.fault]).slice(0,25),'alternative first',rows.filter(t=>t.wins[0]?.length>1).length,'any alternative',rows.filter(t=>t.wins.some(x=>x.length>1)).length,'hand leftover',rows.filter(t=>t.left).length);
 for(let key of ['exact','shape','king','piece','kind','motif']){
  let r=rows.map(t=>t[key]);console.log(key,new Set(r).size,'adjacent',r.filter((v,i)=>i&&r[i-1]===v).length);
 }
 // Compare lines relative to the starting king. Preserve the kind of the
 // first piece, drops and promotions. This is not a tactical-equivalence test.
 const relative=({line,king,piece},axis)=>{
  const [x,y]=coord(king);
  const offset=i=>i<0?null:[axis*(i%9-x),Math.floor(i/9)-y];
  return JSON.stringify([piece,line.map(m=>[offset(m.from),offset(m.to),m.drop||0,!!m.promote])]);
 };
 const codes=rows.map(r=>[relative(r,1),relative(r,-1)].sort()[0]);
 const replies=rows.flatMap(r=>r.defences);
 console.log('relative lines',new Set(codes).size,'defences',replies.length,
  'forced',replies.filter(d=>d.choices===1).length,
  'king moves',replies.filter(d=>d.king).length,'drops',replies.filter(d=>d.drop).length);
 assert.equal(rows.length,({1:300,3:203,5:167})[depth]);
 assert.equal(new Set(rows.map(t=>t.shape)).size,rows.length);
 for(const row of rows){
  assert.deepEqual(row.fault,[],row.title);
  assert(row.wins.every(moves=>moves.length===1),row.title);
 }
 for(const group of [rows,rows.filter(t=>t.id>=420&&t.id<470)]){
  for(let i=1;i<group.length;i++){
   assert.notEqual(group[i].king,group[i-1].king);
   assert.notEqual(group[i].piece,group[i-1].piece);
  }
 }
}

assert.equal(castleDefs.length,41);
assert.equal(new Set(ids).size,670);
assert.equal(new Set(info.map(x=>x.shape)).size,670);
assert.equal(new Set(ids.map(i=>puzzleDefs[i][0])).size,670);

// Verify every reply, including drops and captures, against the legal move list.
let branchCount=0,positionCount=0;
for(const id of ids){
 const def=puzzleDefs[id],lines=def.variations;
 if(!lines)continue;
 positionCount++;
 memo=new Map();
 const start=puzzle(...def).states[0];
 assert(lines.length>1);
 function visit(state,set,ply){
  const moves=E.legal(state);
  if(ply===def[4].length){
   assert(E.check(state)&&!moves.length);
   assert(!state.h[1].some(Boolean));
   assert.equal(set.length,1);
   branchCount++;return
  }
  const options=ply%2?moves:moves.filter(m=>win(state,m,def[4].length-ply));
  if(ply%2===0)assert.equal(options.length,1,def[0]);
  for(const m of options){
   const matches=set.filter(line=>eq(line[ply],m));
   assert(matches.length,def[0]);
   visit(E.apply(state,m),matches,ply+1)
  }
 }
 visit(start,lines,0)
}
assert.equal(positionCount,200);
console.log('All replies covered',positionCount,branchCount);
