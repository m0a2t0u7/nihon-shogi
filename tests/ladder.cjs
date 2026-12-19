// Run with node tests/ladder.cjs
const assert=require('node:assert/strict');
const E=global.Shogi=require('../engine.js'),session=require('../session.js');
const initial=E.initial();
const fixture=E.initial();
fixture.b.fill(0);
fixture.b[4]=-8;fixture.b[22]=5;fixture.b[76]=8;fixture.h[1][5]=1;
assert.equal(E.ladder.length,27);
for(const [i,profile] of E.ladder.entries()){
 const level=i+1;
 const options={...profile,level,ladderGame:true,random:()=>0.25};
 const result=E.search(initial,{...options,depth:1});
 assert(E.legal(initial).some(m=>JSON.stringify(m)===JSON.stringify(result.move)));
 const restored=session.restore(session.compact({mode:'ai',level,human:1,rated:true,moves:[result.move]}));
 assert.equal(restored.level,level);assert.equal(restored.rated,true);
 assert.deepEqual(restored.state,E.apply(initial,result.move));
 for(const ms of [0,400]){
   const {move}=E.search(fixture,{...options,ms,depth:1});
   const next=E.apply(fixture,move);
   assert(E.check(next)&&E.legal(next).length===0,'mate in one at '+level);
 }
}
assert.equal(session.restore({mode:'ai',level:9,human:1,moves:[]}).rated,false);
assert.throws(()=>session.restore({mode:'ai',level:28,human:1,moves:[]}));
console.log('All 27 profiles: legal moves, session restore, forced mate and timeout fallback passed.');
