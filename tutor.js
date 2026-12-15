'use strict';
let coach=null,coachApplying=false,hintEngine='internal',hintOrigin=null,strongFailed=false;
function strongAvailable(){return !strongFailed&&globalThis.crossOriginIsolated&&typeof SharedArrayBuffer!=='undefined'}
function movePoint(s,m){
 const notes=[],n=E.apply(s,m),t=m.from<0?m.drop:E.type(s.b[m.from]);
 if(s.b[m.to])notes.push(`${E.names[E.type(s.b[m.to])]}を取り、持ち駒を増やします。`);
 if(m.promote)notes.push(`${E.names[E.base(t)]}を成り、利きを増やします。`);
 if(E.check(n))notes.push('王手をかける手です。相手の玉の逃げ道にも注目。');
 else if(E.check(s))notes.push('相手からの王手を解除します。');
 if(m.from<0&&!notes.length)notes.push(`持ち駒の${E.names[m.drop]}を${coord(m.to)}に打ちます。打った後の利きを確認しましょう。`);
 return notes.join(' ')||`${E.names[t]}を${coord(m.to)}へ動かす候補です。読み筋で相手の応手と、その次の一手を見比べましょう。`;
}
function askEngine(state,options,pv,callback){
 if(!pv||!strongAvailable()||!state.b.includes(8)||!state.b.includes(-8)){askInternal(state,options,pv,r=>callback({...r,engine:'internal'}));return}
 stopAutoplay();stopAI();busy=true;thinkingKind='hint';const id=++requestId;render();
 function fallback(){if(id!==requestId)return;strongFailed=true;toast('研究用AIを利用できないため、内蔵AIで読みます。');askInternal(state,options,pv,r=>callback({...r,engine:'internal'}))}
 try{
  worker=new Worker('strong-worker.js');
  worker.onerror=fallback;
  worker.onmessage=e=>{if(id!==requestId)return;if(e.data.progress){thinkingProgress=e.data.progress;updateThinking();return}if(e.data.error){fallback();return}busy=false;worker?.terminate();worker=null;callback(e.data);render()};
  const idx=game.states.findLastIndex(s=>E.key(s)===E.key(state));
  const position=idx>=0?'position sfen '+ShogiUSI.sfen(game.states[0])+(idx?' moves '+game.moves.slice(0,idx).map(ShogiUSI.move).join(' '):''):'position sfen '+ShogiUSI.sfen(state);
  worker.postMessage({id,state,options,position});
 }catch{fallback()}
}
function initializeTutor(){
 const button=document.createElement('button');button.id='coachStart';button.textContent='お手本5手';button.onclick=startCoach;document.querySelector('.tools').append(button);
 const panel=document.createElement('div');panel.id='coachPanel';panel.className='coachpanel';panel.hidden=true;$('playDock').prepend(panel);
 const info=document.createElement('p');info.className='ranknote';info.innerHTML='対局AI：Lv.1〜9（段級位は未測定）<br><button id="engineAbout">棋力・お手本について</button>';document.querySelector('.statuspanel').append(info);
 $('engineAbout').onclick=()=>modal('棋力・お手本について',`<p class="fulltext">対局相手は内蔵AIの9段階です。「何級相当」かは基準となる相手との対局でまだ測定していません。段級位やプロの棋力を保証する表示はしていません。</p><p class="fulltext">最善手候補とお手本は、対応する環境では、やねうら王＋水匠Petiteで手加減せずに読みます。利用できない環境では内蔵AIで読み、結果に使用したAIを表示します。読み筋は候補であり、絶対的な最善手ではありません。</p><p class="fulltext">「お手本5手」は、あなた側の手番を5回AIが担当します。相手の応手は数えません。一手ずつ確認して進められ、いつでも自分に戻せます。お手本や「この手を指す」を使った対局は戦績に含みません。</p><p class="fulltext">研究用エンジン：YaneuraOu NNUE KP256 7.63 / SuishoPetite (2021-11)。<a href="vendor/yaneuraou/LICENSE.txt" target="_blank" rel="noopener">GPLv3ライセンス</a> · <a href="vendor/yaneuraou/corresponding-source.tar.gz" download>対応ソース</a> · <a href="vendor/yaneuraou/README.md" target="_blank" rel="noopener">作者・構築情報</a></p>`);
 $('hint').innerHTML='<span>✦</span>最善手';
}
function startCoach(){if(!playable()||game.mode!=='ai'||lesson)return;modal('あなた側の5手をお手本に',`<p class="fulltext">AIがあなた側を一手ずつ指します。相手の応手を見てから「次のお手本」で進めてください。途中で自分の操作に戻せます。</p><p class="fulltext">プロ本人の指導ではなく、AIの読みを学ぶモードです。この対局は戦績に含めません。</p><button id="beginCoach" class="primary full">1手目のお手本を指す</button>`);$('beginCoach').onclick=()=>{$('modal').close();coach={game,remaining:5,note:'',engine:'',done:0};game.assisted=true;save();runCoach()}}
function runCoach(){const session=coach;if(!session||session.game!==game||session.remaining<=0||!playable())return;const origin=E.clone(game.state);askEngine(origin,{ms:2600,depth:7,level:9},true,r=>{if(coach!==session||session.game!==game||E.key(origin)!==E.key(game.state))return;if(!r.move)return;session.note=notation(origin,r.move)+'：'+movePoint(origin,r.move);session.engine=r.engine==='yaneuraou'?'やねうら王・水匠Petite':'内蔵AI';session.remaining--;session.done++;coachApplying=true;try{makeMove(r.move)}finally{coachApplying=false}})}
function renderTutor(){
 if(coach&&(coach.game!==game||lesson||review!==null||game.result))coach=null;
 const panel=$('coachPanel');if(!panel)return;
 $('coachStart').disabled=!playable()||game.mode!=='ai'||!!coach||!!lesson;
 panel.hidden=!coach;
 if(!coach)return;
 const c=coach,finished=c.remaining===0;
 panel.innerHTML=`<div><strong>お手本 ${c.done} / 5手${finished?'・完了':''}</strong><button id="stopCoach">自分で指す</button></div>${c.note?`<p>${esc(c.note)} <small>${c.engine}</small></p>`:'<p>あなたの一手を考えています…</p>'}${!finished?`<button id="nextCoach" ${!playable()?'disabled':''}>${game.state.turn!==game.human?'相手が応手を考えています':'次のお手本を指す'}</button>`:'<p>ここからは、あなたの番です。</p>'}`;
 $('stopCoach').onclick=()=>{const ownThink=busy&&game.state.turn===game.human;coach=null;if(ownThink)stopAI();render()};
 if($('nextCoach'))$('nextCoach').onclick=runCoach;
}
