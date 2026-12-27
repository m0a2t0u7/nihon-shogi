const assert=require('node:assert/strict'),S=require('../scroll'),E=require('../engine'),fs=require('fs'),vm=require('vm');
assert.equal(S.lookup.size,155);
assert.deepEqual(S.groups.map((_,i)=>S.rows.filter(x=>x.group===i).length),[35,25,25,15,30,15,10]);
for(const row of S.rows){
 assert(row.tip&&row.r>=0&&row.r<=3);
 for(const shape of row.shapes||[]){
  assert(shape.every(([v,p])=>v%10>=1&&v%10<=9&&v>=11&&v<=99&&p&&Math.abs(p)<=8));
  assert.equal(new Set(shape.map(([v])=>v)).size,shape.length);
 }
}
for(const side of [1,-1]){
 let a=E.initial();a.turn=side;
 const pos=i=>side===1?i:80-i;
 const m={from:pos(70),to:pos(66)};
 assert(S.detect(E,a,E.apply(a,m),m,[m]).has('四間飛車'));
 const s={...a,b:Array(81).fill(0)};
 s.b[pos(4)]=-side*8;s.b[pos(76)]=side*8;s.b[pos(6)]=-side*7;
 const n={from:-1,drop:3,to:pos(23)};
 s.h[side][3]=1;
 const fork=S.detect(E,s,E.apply(s,n),n,[n]);
 for(const key of ['両取り','ふんどしの桂','王手飛車取り','王手'])assert(fork.has(key),key);
}
const data=new Map(),ctx={E,Scroll:S,window:{},badges:{best:0},ranked:[],localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},standing:r=>r[0]||'未対局'};
vm.runInNewContext(fs.readFileSync('salon.js','utf8')+';this.api=Salon',ctx);
for(let i=0;i<12;i++){
 ctx.ranked=[E.ladder[i].rank+'（暫定）'];ctx.api.unlock();
 assert.equal(data.get('nihon-shogi-best-rank'),i+1);
 ctx.ranked=[];ctx.api.unlock();assert.equal(data.get('nihon-shogi-best-rank'),i+1);
}
// A certified rank also unlocks the reward when the recent game list is empty.
const restored={...ctx,window:{},badges:{best:0},ranked:[]};
data.clear();
vm.runInNewContext(fs.readFileSync('salon.js','utf8')+';this.api=Salon',restored);
for(let n=1;n<=27;n++){
 restored.badges.best=n;
 restored.api.unlock();
 const tiers=E.ordered.slice(0,n).filter(p=>p.id<=12).length;
 assert.equal(data.get('nihon-shogi-best-rank'),tiers);
}
console.log('155 entries, both seats, knight fork, 12 permanent rewards, 27 certified ranks passed');
