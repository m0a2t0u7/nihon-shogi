// Loaded only when the player opens the backup panel. No account or server.
const prefix='nihon-shogi-', limit=16*1024*1024;
const structured=['game','archive','stats','learning','ladder','promotion','fx','scroll-v1','extra','workbook','options'];
const keys=[...structured,'mine','other','best-rank','sound','confirm','piece-style','theme','upright','autoplay-speed'];
const storageKey=k=>k==='options'?'hiyori-options-v1':prefix+k;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function requireValid(ok){if(!ok)throw Error('invalid backup')}
function read(){
 const data={};
 for(const key of keys){
  const raw=localStorage.getItem(storageKey(key));
  if(raw!==null)data[key]=structured.includes(key)?JSON.parse(raw):raw;
 }
 return data;
}
function snapshot(){
 const data=read();
 // A game temporarily opened from the library must not replace the live game.
 data.game=ShogiSession.compact(pausedGame||game);
 data.archive=archive;
 data.stats=stats;
 data.learning=solvedProblems;
 data.ladder=ranked;
 data.fx=fx;
 return {format:'nihon-shogi',version:1,saved:Date.now(),data};
}
async function pack(body){
 let file=new Blob([JSON.stringify(body)],{type:'application/json'});
 requireValid(file.size<=limit);
 if(typeof CompressionStream==='function'&&typeof DecompressionStream==='function'){
  const stream=file.stream().pipeThrough(new CompressionStream('gzip'));
  file=new Blob([await new Response(stream).arrayBuffer()],{type:'application/gzip'});
 }
 return file;
}
async function unpack(file){
 requireValid(file.size>0&&file.size<=limit);
 const header=new Uint8Array(await file.slice(0,2).arrayBuffer());
 let stream=file.stream();
 if(header[0]===31&&header[1]===139){
  if(typeof DecompressionStream!=='function')throw Error('gzip');
  stream=stream.pipeThrough(new DecompressionStream('gzip'));
 }
 const reader=stream.getReader(),chunks=[];
 let size=0;
 for(;;){
  const {value,done}=await reader.read();
  if(done)break;
  size+=value.byteLength;
  if(size>limit){await reader.cancel();throw Error('size')}
  chunks.push(value);
 }
 const body=JSON.parse(await new Blob(chunks).text());
 requireValid(body?.format==='nihon-shogi'&&body.version===1&&integer(body.saved)&&body.saved<8640000000000000);
 const d=body.data;
 requireValid(object(d)&&Object.keys(d).every(k=>keys.includes(k)));
 requireValid(Array.isArray(d.archive));
 if('promotion' in d){
  const s=d.promotion;
  const ok27=integer(s?.best)&&s.best<=27&&Array.isArray(s.games)&&s.games.length===27&&s.games.every((a,i)=>Array.isArray(a)&&a.length<=(i<5?3:i<15?5:i<20?7:i<23?9:11)&&a.every(x=>[0,.5,1].includes(x)));
  const ok22=integer(s?.best)&&s.best<=22&&Array.isArray(s.games)&&s.games.length===22&&s.games.every((a,i)=>Array.isArray(a)&&a.length<=(i<10?5:i<15?7:i<18?9:11)&&a.every(x=>[0,.5,1].includes(x)));
  requireValid(ok27||ok22);
 }
 requireValid(Array.isArray(d.ladder)&&d.ladder.length<=30&&d.ladder.every(r=>integer(r?.level)&&Shogi.ladder[r.level-1]&&[0,.5,1].includes(r.score)));
 requireValid(object(d.stats)&&Object.entries(d.stats).every(([k,v])=>/^\d{1,2}$/.test(k)&&object(v)&&[v.win,v.lose,v.draw].every(integer)));
 requireValid(object(d.learning)&&Object.values(d.learning).every(v=>v===true));
 if(d.extra!==undefined){
  requireValid(object(d.extra)&&JSON.stringify(d.extra).length<300000);
  for(const key of ['weakPins','retry','todayWins']){
   if(key in d.extra)requireValid(Array.isArray(d.extra[key])&&d.extra[key].every(integer));
  }
 }
 if('options' in d)requireValid(object(d.options)&&!Object.hasOwn(d.options,'__proto__')&&['favorites','sets','days'].every(k=>!(k in d.options)||Array.isArray(d.options[k])));
 if('workbook' in d){
  const w=d.workbook;
  requireValid(object(w)&&object(w.rivals)&&Array.isArray(w.titles)&&w.titles.every(t=>typeof t==='string'));
  for(const group of ['lines','positions','mates']){
   requireValid(Array.isArray(w[group])&&w[group].length<=40);
   for(const entry of w[group]){
    requireValid(typeof entry.name==='string'&&entry.name.length<=80&&entry.base);
    const moves=group==='positions'?[]:entry.moves;
    requireValid(Array.isArray(moves)&&moves.length<=120);
    if(group!=='positions')requireValid(moves.length>0);
    if(group==='mates')requireValid(moves.length===1);
    const g=ShogiSession.restore({mode:'ai',human:1,level:1,base:entry.base,moves});
    entry.base=g.states[0];entry.moves=g.moves
   }
  }
 }
 const book=d['scroll-v1']??{};
 requireValid(object(book)&&Object.values(book).every(v=>object(v)&&[v.first,v.last,v.count].every(integer)));
 requireValid(object(d.fx)&&[d.fx.volume,d.fx.voiceVolume,d.fx.level].every(n=>integer(n)&&n<=100)&&d.fx.level<=2&&[d.fx.enabled,d.fx.cutin,d.fx.voice].every(v=>typeof v==='boolean'));
 for(const k of keys.filter(k=>!structured.includes(k)&&k in d)){
  const v=d[k];
  requireValid(typeof v==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(v));
  if(k==='mine'||k==='other'||k==='best-rank')requireValid(integer(+v)&&+v<=(k==='best-rank'?12:558));
  if(k==='sound'||k==='confirm')requireValid(v==='1'||v==='0');
  if(k==='piece-style')requireValid(['simple','full'].includes(v));
 }
 // Replay with the same rules as the game, yielding between records on phones.
 function checked(g){
  requireValid(g?.schema===1&&typeof g.started==='string'&&Number.isFinite(Date.parse(g.started)));
  return ShogiSession.compact(ShogiSession.restore(g));
 }
 d.game=checked(d.game);
 for(let i=0;i<d.archive.length;i++){
  d.archive[i]=checked(d.archive[i]);
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 return body;
}
function replace(data){
 const updates=keys.filter(k=>k in data).map(k=>[storageKey(k),localStorage.getItem(storageKey(k)),
  k in data?(structured.includes(k)?JSON.stringify(data[k]):data[k]):null]);
 // Free space first. On failure restore exactly the previous strings.
 const length=v=>v?.length||0;
 updates.sort((a,b)=>(length(a[2])-length(a[1]))-(length(b[2])-length(b[1])));
 const changed=[];
 function set(k,v){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}
 try{
  for(const row of updates){
   if(row[1]===row[2])continue;
   set(row[0],row[2]);changed.push(row);
  }
 }catch(e){
  for(const [k,old] of changed.reverse())set(k,old);
  throw e;
 }
}
function count(d){
 return d.archive.length+Number(!!d.game.moves.length&&!d.archive.some(g=>g.started===d.game.started));
}
function ids(a){return Array.isArray(a)?[...new Set(a.filter(integer))]:[]}
function savedPins(extra){
 // Old versions had a combined list. Keep every old entry when its origin is unknown.
 return ids(extra?.weakPins??extra?.retry)
}
function mergePins(d){
 if(!d.extra)return 0;
 const current=read().extra,pins=savedPins(d.extra);
 const merged=[...new Set([...pins,...savedPins(current)])];
 d.extra.weakPins=merged;
 return merged.length-pins.length
}
function describe(d){
 return '棋譜 '+count(d)+'局　学び '+Object.keys(d.learning).length+'件クリア　苦手に保存 '+savedPins(d.extra).length+'問　自動復習 '+ids(d.extra?.retry).length+'問'+(d.stats?'　戦績 '+Object.keys(d.stats).length+'区分・図鑑 '+Object.keys(d['scroll-v1']||{}).length+'件・称号 '+(d.workbook?.titles?.length||0)+'件・教材 '+['lines','mates','positions'].reduce((a,k)=>a+(d.workbook?.[k]?.length||0),0)+'件・アイコン '+['mine','other'].filter(k=>k in d).length+'件・設定 '+['options','theme','sound','fx','piece-style','upright','autoplay-speed','confirm'].filter(k=>k in d).length+'項目':'');
}
export function openBackup(){
 modal('バックアップ・復元',`
 <p class="muted">ログイン不要。進行中の対局と保存済みの全棋譜、戦績・棋力、学習記録、自分の教材、図鑑、アイコン、基本設定を1ファイルにまとめます。</p>
 <div class="rankCard"><small>この端末</small><b id="backupInfo"></b></div>
 <button class="primary full" id="backupSave">端末に保存</button>
 <p class="muted">画像・音声は含みません。機種変更に備えてファイルを別の端末にも保管してください。</p>
 <details id="copiesLab"><summary>端末内の自動バックアップ</summary><p>起動中は変更があれば5分ごと、終局後にも保存。直近3件を残します。アプリ削除やサイトデータ消去で失われます。</p><div id="savedLab">確認中…</div></details>
 <button class="outline full" id="backupLoad">ファイルから復元</button>
 <input type="file" hidden id="backupFile">
 <p id="backupMessage" class="fulltext" role="status"></p>
 <div id="backupConfirm" hidden>
 <p class="muted">復元前の状態を端末内に自動保存し、対象データを置き換えます。「苦手に保存」は両方を合わせ、同じ問題は1件にまとめます。ほかのデータを残したい場合は、先に「端末に保存」を押してください。</p>
 <button class="primary full" id="backupApply">置き換えて再読み込み</button>
 <button class="outline full" id="backupCancel">キャンセル</button></div>`);
 const status=$('backupMessage'),saveBtn=$('backupSave'),loadBtn=$('backupLoad'),input=$('backupFile');
 const confirmBox=$('backupConfirm'),apply=$('backupApply'),info=$('backupInfo');
 const active=()=>status.isConnected&&$('modal').open;
 let incoming=null;
 info.textContent=describe({game:pausedGame||game,archive,learning:solvedProblems,extra:read().extra});
 const lock=value=>{saveBtn.disabled=loadBtn.disabled=apply.disabled=value};
 saveBtn.onclick=async()=>{
  lock(true);
  try{
   const body=snapshot(),file=await pack(body);
   await unpack(file); // 書き出し直後に読み戻して復元可能性を確認
   if(!active())return;
   const stamp=new Date(body.saved).toISOString().replace(/[-:]/g,'').slice(0,15);
   const name='nihon-shogi_'+stamp+'.json'+(file.type==='application/gzip'?'.gz':'');
   const result=await download(file,name,file.type);
   if(!active())return;
   info.textContent=describe(body.data)+'・'+(file.size/1024).toFixed(1)+' KB';
   if(!incoming)status.textContent=result?fileMessage(result):'読み戻しを確認しました。';
  }catch{info.textContent='保存できませんでした。端末の空き容量とブラウザの保存許可をご確認ください。'}
  finally{lock(false)}
 };
 function reset(){incoming=null;confirmBox.hidden=true;status.textContent='';input.value=''}
 $('backupCancel').onclick=reset;
 loadBtn.onclick=()=>{reset();input.click()};
 input.onchange=()=>load(input.files?.[0]);
 accessCopies().then(list=>{
  if(!active())return;
  const area=$('savedLab');area.textContent=localStorage.getItem('hy-copy-error')?'前回の保存に失敗しました。':list.length?'':'保存履歴はまだありません。';
  for(const item of list){
   const b=document.createElement('button');b.className='outline full';b.textContent=new Date(item.saved).toLocaleString('ja-JP')+' を確認';
   b.onclick=()=>{if(!loadBtn.disabled)load(item.file)};area.append(b)
  }
 }).catch(()=>{if(active())$('savedLab').textContent='自動保存を利用できません。ファイル保存をご利用ください。'});
 async function load(file){
  if(!file)return;
  reset();
  lock(true);status.textContent='棋譜を確認中…';
  try{
   const body=await unpack(file);
   if(!active())return;
   incoming=body.data;
   const kept=mergePins(incoming);
   status.textContent=new Date(body.saved).toLocaleString('ja-JP')+' 作成 ｜ '+describe(incoming)+(kept?'（今の端末で保存した'+kept+'問を追加）':'');
   confirmBox.hidden=false;
   confirmBox.scrollIntoView({block:'nearest'});
  }catch(e){
   status.textContent=e.message==='gzip'?'圧縮ファイルに対応する新しいブラウザで開いてください。':'復元できません。将棋日和の「まとめてバックアップ」で保存したファイルを選んでください。';
  }finally{lock(false)}
 };
 apply.onclick=async()=>{
  if(!incoming||!active())return;
  if(busy){status.textContent='AIの処理が終わってから、もう一度ファイルを選んでください。';confirmBox.hidden=true;return}
  lock(true);
  try{
   const old=snapshot();
   await accessCopies({file:await pack(old),saved:old.saved});
   if(!active()||!incoming){lock(false);return}
   mergePins(incoming);replace(incoming)
  }
  catch{lock(false);status.textContent='復元できませんでした。端末の空き容量とブラウザの保存許可をご確認ください。';confirmBox.hidden=true;return}
  lock(true);globalThis.restoringShogi=true;location.reload();
 };
}

function accessCopies(write){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('shogi-hiyori-snapshots',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('copies');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('copies',write?'readwrite':'readonly'),store=tx.objectStore('copies');
   const get=store.get('recent');let list;
   get.onsuccess=()=>{
    list=get.result||[];
    if(write){
     list=[write,...list].slice(0,3);
     store.put(list,'recent')
    }
   };
   tx.oncomplete=()=>{db.close();resolve(list)};
   tx.onabort=()=>{db.close();reject(tx.error)};
  }
 })
}
let lastData='',pending=false;
export async function autoCopy(force=false){
 if(pending)return;
 pending=true;
 try{
  const body=snapshot(),raw=JSON.stringify(body.data);
  if(raw===lastData&&!force)return;
  const file=await pack(body);
  const previous=await accessCopies();
  if(!force&&previous.length&&Date.now()-previous[0].saved<300000)return;
  await accessCopies({file,saved:body.saved});
  lastData=raw;
  localStorage.removeItem('hy-copy-error')
 }catch{try{localStorage.setItem('hy-copy-error','1')}catch{}}
 finally{pending=false}
}
