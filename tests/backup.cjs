// Run with Node 22+ from the project root using node tests/backup.cjs.
const assert=require('node:assert/strict');
require('../engine.js');
require('../session.js');
const storage=new Map([['unrelated','keep']]);
let fail='';
global.localStorage={
 getItem:k=>storage.get(k)??null,
 setItem(k,v){if(fail===k){fail='';throw Error('quota')}storage.set(k,String(v))},
 removeItem:k=>storage.delete(k)
};
let seed=118;
function fixture(i){
 let state=Shogi.initial(),moves=[];
 while(moves.length<100){
  const options=Shogi.legal(state);
  if(!options.length)return fixture(i);
  seed=(1664525*seed+1013904223)>>>0;
  const m=options[seed%options.length];
  moves.push(m);state=Shogi.apply(state,m);
 }
 return ShogiSession.compact({started:new Date(1700000000000+i).toISOString(),moves,mode:'ai',human:1,level:i%12+1});
}
// Simulate completion of the safety copy transaction before applying a restore.
global.indexedDB={open(){
 const request={result:{close(){},transaction(){
  const tx={objectStore:()=>({get:()=>({result:[]}),put(){}})};
  queueMicrotask(()=>tx.oncomplete());return tx
 }}};
 queueMicrotask(()=>request.onsuccess());return request
}};
const nodes={modal:{open:true}};
global.$=id=>nodes[id];
global.modal=(_,html)=>{
 for(const [,id] of html.matchAll(/id="(\w+)"/g))nodes[id]={isConnected:true,scrollIntoView(){}};
};
let file,reload=false;
global.download=(blob,name,type)=>{file=new File([blob],name,{type})};
global.location={reload(){reload=true}};
const key=k=>'nihon-shogi-'+k;
async function run(){
 const {openBackup}=await import('../backup.js');
 const records=Array.from({length:26},(_,i)=>fixture(i));
 Object.assign(global,{archive:records,game:records[0],pausedGame:null,busy:false,
  stats:{1:{win:1,lose:0,draw:0}},ranked:[{level:1,score:1}],solvedProblems:{金で仕留める:true},
  fx:{volume:34,level:2,voiceVolume:65,voice:true,enabled:true,cutin:true}});
 for(const [k,v] of Object.entries({sound:1,confirm:0,theme:'wood','piece-style':'simple',mine:458,other:4,'best-rank':12,'scroll-v1':JSON.stringify({王手:{count:3,first:123,last:234}})}))localStorage.setItem(key(k),v);
 localStorage.setItem(key('extra'),JSON.stringify({weakPins:[0,1],retry:[1]}));
 openBackup();
 await nodes.backupSave.onclick();
 assert(file.name.endsWith('.json.gz'));
 const raw=await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).text();
 console.log('26 games x 100 moves:',Buffer.byteLength(raw),'bytes ->',file.size,'bytes');
 const load=async blob=>{nodes.backupLoad.onclick();nodes.backupFile.files=[blob];await nodes.backupFile.onchange()};
 nodes.backupFile.click=()=>{};
 localStorage.setItem(key('theme'),'orbit');
 localStorage.setItem(key('stats'),'{}');
 localStorage.removeItem(key('mine'));
 const old=new Map(storage);
 const bad=JSON.parse(raw);bad.data.game.moves[0].to=-100;
 const invalidPins=JSON.parse(raw);invalidPins.data.extra.weakPins.push(-1);
 const alien=JSON.parse(raw);alien.data.unrelated='corrupted';
 for(const blob of [new Blob(['{}']),new Blob([JSON.stringify(invalidPins)]),new Blob([JSON.stringify(bad)]),new Blob([JSON.stringify(alien)]),file.slice(0,-8),new Blob([' '.repeat(2097153)])]){
  await load(blob);assert(nodes.backupConfirm.hidden);assert.deepEqual(storage,old);
 }
 await load(new Blob([raw]));assert.equal(nodes.backupConfirm.hidden,false);
 nodes.backupCancel.onclick();assert.deepEqual(storage,old);
 await load(file);assert.equal(nodes.backupConfirm.hidden,false);
 fail=key('archive');await nodes.backupApply.onclick();assert(!reload);assert.deepEqual(storage,old);
 await load(file);await nodes.backupApply.onclick();assert(reload);
 assert.equal(storage.get('unrelated'),'keep');
 assert.deepEqual(JSON.parse(storage.get(key('archive'))),records);
 assert.deepEqual(JSON.parse(storage.get(key('game'))),game);
 assert.equal(storage.get(key('theme')),'wood');
 assert.equal(storage.get(key('mine')),'458');
 for(const [k,v] of Object.entries(JSON.parse(raw).data)){
  const stored=storage.get(key(k));
  assert.deepEqual(typeof v==='string'?stored:JSON.parse(stored),v);
 }
 console.log('Round-trip, damaged files, foreign keys, cancellation, quota rollback OK');
}
run().catch(err=>{console.error(err);process.exitCode=1});
