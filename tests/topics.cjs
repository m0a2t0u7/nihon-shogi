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
const S=require('../scroll');
const sq=v=>(v%10-1)*9+9-Math.floor(v/10);
assert.equal(castleDefs.length,41);
const exclusions={'石田流':['ひねり飛車','早石田','端角戦法'],'早石田':['新石田流'],'嬉野流':['飯島流引き角']};
castleDefs.forEach(([name],i)=>{
 const {states,moves}=example(i),b=states.at(-1).b;
 assert(S.lookup.get(name).shapes.some(shape=>shape.every(([v,p])=>b[sq(v)]===p)),name);
 if(i<26)return;
 const seen=new Set;
 moves.forEach((m,k)=>{
  if(k%2)return;
  for(const n of S.detect(E,states[k],states[k+1],m,moves.slice(0,k+1)).keys())seen.add(n);
 });
 assert(seen.has(name),name);
 for(const other of exclusions[name]||[])assert(!seen.has(other),name+' / '+other);
});
const {states,moves}=example(35);
for(const [from,to] of [[84,85],[75,74]]){
 const s=states.at(-1),m=E.legal(s).find(m=>m.from===sq(from)&&m.to===sq(to));
 assert(m);moves.push(m);states.push(E.apply(s,m));
}
assert(S.detect(E,states.at(-2),states.at(-1),moves.at(-1),moves).has('新石田流'));
console.log('41 replay diagrams, 15 opening detectors, exclusions and 7th move passed');
