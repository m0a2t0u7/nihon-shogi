'use strict';
let coach=null,coachApplying=false,hintEngine='internal',hintOrigin=null,strongFailed=false;
function strongAvailable(){return !strongFailed&&globalThis.crossOriginIsolated&&typeof SharedArrayBuffer!=='undefined'}
function verifiedLine(s,r){
 const line=[];
 for(const step of (r.pv?.length?r.pv:[r.move])){
  const m=step&&E.legal(s).find(x=>x.from===step.from&&x.to===step.to&&!!x.promote===!!step.promote&&x.drop===step.drop);
  if(!m)break;
  line.push(m);s=E.apply(s,m)
 }
 return line
}
function gain(s,m){
 const n=E.apply(s,m),newSquares=[];
 for(let i=0;i<81;i++)if(E.attacks(n.b,m.to,i)&&(m.from<0||!E.attacks(s.b,m.from,i)))newSquares.push(i);
 return newSquares
}
// Detect actual rays opened by vacating a square. The first blocker is included.
function openedLine(s,m,n=E.apply(s,m)){
 if(m.from<0)return null;
 for(let i=0;i<81;i++){
  const piece=s.b[i];
  if(i===m.from||piece*s.turn<=0||![2,6,7,14,15].includes(Math.abs(piece))||!E.attacks(s.b,i,m.from))continue;
  const dx=Math.sign(m.from%9-i%9),dy=Math.sign(Math.floor(m.from/9)-Math.floor(i/9));
  let end;
  for(let x=m.from%9+dx,y=Math.floor(m.from/9)+dy;x>=0&&x<9&&y>=0&&y<9;x+=dx,y+=dy){
   const j=9*y+x;
   if(!E.attacks(n.b,i,j)||E.attacks(s.b,i,j))break;
   end=j;if(n.b[j])break;
  }
  if(end!==undefined&&end!==m.to)return {piece:E.names[Math.abs(piece)],i,end};
 }
 return null;
}
function movePoint(s,m,line=[]){
 const notes=[],n=E.apply(s,m),t=E.names[Math.abs(n.b[m.to])];
 if(E.check(s))notes.push('王手を解除します。');
 if(s.b[m.to])notes.push(E.names[Math.abs(s.b[m.to])]+'を取り、'+E.names[E.base(Math.abs(s.b[m.to]))]+'が持ち駒になります。');
 if(m.promote)notes.push(t+'に成ります。');
 if(E.check(n))notes.push(E.legal(n).length?'王手で応手を迫ります。':'王手に対する合法手がなく詰みです。');
 const ray=openedLine(s,m,n);
 if(ray)notes.push(coord(m.from)+'が空き、'+coord(ray.i)+'の'+ray.piece+'が'+coord(ray.end)+'まで利きます。');
 const squares=gain(s,m);
 for(const [side,verb] of [[-1,'を狙います。'],[1,'を支えます。'],[0,'に利きます。']]){
  const a=squares.filter(i=>Math.sign(n.b[i])*s.turn===side&&Math.abs(n.b[i])!==8);
  if(a.length&&(!ray||side)){notes.push(t+'が新たに'+a.slice(0,3).map(i=>coord(i)+(side?'の'+E.names[Math.abs(n.b[i])]:'')).join('・')+verb);break}
 }
 if(!notes.length){
  const reach=n.b.map((_,i)=>i).filter(i=>E.attacks(n.b,m.to,i));
  if(reach.length)notes.push(coord(m.to)+'の'+t+'は'+reach.slice(0,4).map(coord).join('・')+'に利きます。')
 }
 if(line.length>1&&line[0]===m)notes.push('読み筋の例　相手が'+notation(n,line[1])+(line[2]?'なら、次は'+notation(E.apply(n,line[1]),line[2]):'')+'。');
 return notes.join(' ')
}
function comparePlay(s,r){
 const line=verifiedLine(s,r),best=line[0];
 if(!best)return '';
 const idx=review??game.moves.length,actual=game.moves[idx];
 let text='候補の狙い　'+movePoint(s,best,line);
 if(!actual||E.key(s)!==E.key(game.states[idx]))return text;
 const after=E.apply(s,actual),alt=E.apply(s,best),v=x=>E.evaluate(x,1)*x.turn*s.turn;
 text+='　実戦 '+notation(s,actual)+' ／ 候補 '+notation(s,best)+'。手番側の静的評価（先読みなし） '+v(s)+' → 実戦 '+v(after)+' ・候補 '+v(alt)+'。';
 const reply=game.moves[idx+1];
 if(reply&&line[1])text+='　相手の応手後（同じ基準） 実戦 '+notation(after,reply)+'で '+v(game.states[idx+2])+' ／ 候補の読み筋では '+notation(alt,line[1])+'で '+v(E.apply(alt,line[1]))+'。';
 if(reply&&after.b[reply.to])text+='実戦では直後に'+notation(after,reply)+'で'+E.names[Math.abs(after.b[reply.to])]+'を取られました。';
 if(reply&&E.check(game.states[idx+2]))text+='実戦では次に王手を受けました。';
 return text
}
function askEngine(state,options,pv,callback){
 if(options.study||!pv||!strongAvailable()||!state.b.includes(8)||!state.b.includes(-8)){askInternal(state,options,pv,r=>callback({...r,engine:'internal'}));return}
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
 const info=document.createElement('p');info.className='ranknote';info.innerHTML='対局AI：段級位 '+E.ordered.length+'段階（ゲーム内目安）<br><button id="engineAbout">棋力・お手本について</button>';document.querySelector('.statuspanel').append(info);
 $('engineAbout').onclick=()=>modal('棋力・お手本について',`<p class="fulltext">対局相手は内蔵AIの${E.ordered.length}段階です。「何級相当」かは基準となる相手との対局でまだ測定していません。表示はゲーム内の目安です。</p><p class="fulltext">相手の段級位に関係なく、最善手・お手本・棋譜の解析は内蔵AIの最高設定です。通常探索は最大10手、連続王手は最大9手。1手約8秒、棋譜の見直しは詰めろの確認を含め約11秒です。読み筋は候補であり、絶対的な最善手ではありません。</p><p class="fulltext">「お手本5手」は、あなた側の手番を5回AIが担当します。相手の応手は数えません。一手ずつ確認して進められ、いつでも自分に戻せます。お手本や「この手を指す」を使った対局は棋力推定の対象外です。通算成績には入ります。</p>`);
 $('hint').innerHTML='<span>✦</span>最善手';
}
function startCoach(){if(!playable()||game.mode!=='ai'||lesson)return;modal('あなた側の5手をお手本に',`<p class="fulltext">相手の強さにかかわらず、内蔵AIが最高設定で毎回読み直します。1手あたり約8秒です。相手の応手を見てから「次のお手本」で進めてください。途中で自分の操作に戻せます。</p><p class="fulltext">プロ本人の指導ではなく、AIの読みを学ぶモードです。棋力推定の対象外です。通算成績には入ります。</p><button id="beginCoach" class="primary full">1手目のお手本を指す</button>`);$('beginCoach').onclick=()=>{$('modal').close();coach={game,remaining:5,note:'',engine:'',done:0};game.assisted=true;save();runCoach()}}
function runCoach(){const session=coach;if(!session||session.game!==game||session.remaining<=0||!playable())return;const origin=E.clone(game.state);askEngine(origin,E.studyOptions(),true,r=>{if(coach!==session||session.game!==game||E.key(origin)!==E.key(game.state))return;if(!r.move)return;session.note=notation(origin,r.move)+'：'+movePoint(origin,r.move);session.engine='内蔵AI';session.remaining--;session.done++;coachApplying=true;try{makeMove(r.move)}finally{coachApplying=false}})}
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

