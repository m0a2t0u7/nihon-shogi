const E=require('../engine'),fs=require('fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8'),a=read('app.js'),b=read('plus.js');
const {puzzle,puzzleDefs:D,practiceIds:P}=new Function('E',a.slice(a.indexOf('function sq(str)'),a.indexOf('\n',a.indexOf('function sq(str)')))+a.slice(a.indexOf('function puzzle(title'),a.indexOf("$('learnNav').onclick",a.indexOf('function puzzle(title')))+b.slice(b.indexOf('for(const [a,b,c] of puzzleDefs.slice()'),b.indexOf('apply();',b.indexOf('for(const [a,b,c] of puzzleDefs.slice()')))+b.slice(b.indexOf('const bank=[[[['),b.indexOf('// Computed by replaying'))+';return {puzzle,puzzleDefs,practiceIds}')(E);
if(process.argv.includes("--json")){
 console.log(JSON.stringify(Object.values(P).map(list=>list.map(i=>[D[i][0],D[i].variations||[D[i][4]]]))));
 process.exitCode=0;return;
}
const id=m=>[m.from,m.to,m.drop||0,+!!m.promote].join('/');
const memo=new Map();
function wins(s,n,all=false){
 const k=n+E.key(s);
 if(!all&&memo.has(k))return memo.get(k);
 const result=[];
 for(const m of E.legal(s)){
  const t=E.apply(s,m);
  if(!E.check(t))continue;
  const replies=E.legal(t);
  if(!replies.length||(n>1&&replies.every(r=>wins(E.apply(t,r),n-2).length))){
   result.push(id(m));if(!all)break;
  }
 }
 memo.set(k,result);return result;
}
const ids=Object.values(P).flat();
assert.equal(new Set(ids).size,670);assert.equal(ids.length,670);
let lines=0;
const answers=new Set(),other=new Set();
function inspect(s,n,i){
 const moves=wins(s,n,true);
 assert(moves.length);
 const short=n>1&&wins(s,n-2).length;
 if(moves.length>1)(short?other:answers).add(i);
 if(n>1)for(const m of E.legal(s)){
  if(!moves.includes(id(m)))continue;
  const t=E.apply(s,m);
  for(const r of E.legal(t))inspect(E.apply(t,r),n-2,i);
 }
}
for(const [n,list] of Object.entries(P)){
 for(const i of list){
  memo.clear();const d=D[i],s=puzzle(...d).states[0];
  assert(!E.check(s,-1),d[0]);assert(!s.h[-1].some(x=>x<0));
  let w=wins(s,+n,true);assert(w.length,d[0]);
  assert.equal(w.length,1,d[0]);assert(n==1||!wins(s,n-2).length,d[0]);
  inspect(s,+n,i);
  if(w.length>1)console.log('multiple',i,d[0],w);
  if(n>1&&wins(s,n-2).length)console.log('short',i);
  for(const line of d.variations||[d[4]]){
   lines++;let t=s;assert.equal(line.length,+n);
   for(const [j,m] of line.entries()){
    assert(E.legal(t).some(x=>id(x)===id(m)),d[0]+id(m));
    if(j%2===0){
     const options=j?wins(t,n-j,true):w;
     assert(options.includes(id(m)),d[0]);
     if(j&&options.length>1)console.log('branch',i,j,options.length);
    }
    t=E.apply(t,m);
   }
   assert(E.check(t)&&!E.legal(t).length);
  }
 }
 console.log('checked',n,list.length,lines);
}
// Normalize around the defending king. Hand counts contribute one token per piece.
function tokens(i,sign){
 const s=puzzle(...D[i]).states[0],k=s.b.indexOf(-8);
 const items=s.b.flatMap((p,j)=>p?[[p,sign*(j%9-k%9),Math.floor(j/9)-Math.floor(k/9)].join('/')]:[]);
 s.h[1].forEach((count,p)=>{for(let j=0;j<count;j++)items.push('h'+p+'/'+j)});
 return new Set(items);
}
function first(i){
 const m=D[i][4][0],s=puzzle(...D[i]).states[0];
 return m.drop?'drop'+m.drop:'move'+s.b[m.from]+(m.promote?'+':'');
}
const views=new Map(ids.map(i=>[i,[tokens(i,1),tokens(i,-1)]]));
function similarity(i,j){
 const a=views.get(i)[0];
 return Math.max(...views.get(j).map(b=>{
  let c=0;for(const item of a)if(b.has(item))c++;
  return c/(a.size+b.size-c);
 }));
}
console.log('unique positions',new Set(ids.map(i=>E.key(puzzle(...D[i]).states[0]))).size);
let identical=0,near=0;
ids.forEach((i,k)=>{for(const j of ids.slice(0,k)){
 const v=similarity(i,j);
 if(v===1)identical++;
 if(v>=.8)near++;
}});
console.log('translated or mirrored pairs',identical,'all pairs >=80%',near);
for(const [depth,list] of Object.entries(P)){
 const freq={};let consecutive=0,similar=0,max=0,run=0;
 for(const [j,i] of list.entries()){
  const key=first(i);freq[key]=(freq[key]||0)+1;
  if(j&&first(list[j-1])===key){consecutive++;run++}else run=1;
  max=Math.max(max,run);
  if(j&&similarity(list[j-1],i)>=.8)similar++;
 }
 console.log(depth,{consecutive,similar,max},Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,4));
}
console.log('multiple on full-length branches',answers.size,[...answers].slice(0,12),'on shorter defenses',other.size);
assert.equal(identical,0);assert.equal(answers.size,0);assert.equal(other.size,0);
