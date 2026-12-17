(function(root){
'use strict';
const E=root.Shogi,copy=x=>JSON.parse(JSON.stringify(x));
function compact(game){return{schema:1,...(game.prefs?{prefs:game.prefs}:{}),rated:!!game.rated,unrated:!!game.unrated,started:game.started,mode:game.mode,level:game.level,human:game.human,moves:game.moves.map(m=>({...m})),result:game.result?{...game.result}:null,counted:!!game.counted,assisted:!!game.assisted,practice:!!game.practice,pace:game.pace||'standard',base:game.base?copy(game.base):null}}
function restore(data){
 if(!data||!Array.isArray(data.moves)||data.moves.length>1200||!['ai','human'].includes(data.mode)||!Number.isInteger(data.level)||data.level<1||data.level>E.ladder.length||![1,-1].includes(data.human))throw Error('棋譜の形式を読み取れません。');
 let state=E.initial();if(data.base){const b=data.base;if(!Array.isArray(b.b)||b.b.length!==81||![1,-1].includes(b.turn)||!b.h||b.b.some(p=>!Number.isInteger(p)||Math.abs(p)>15||Math.abs(p)===13))throw Error('初期局面が正しくありません。');for(let o of [1,-1])if(!Array.isArray(b.h[o])||b.h[o].length!==9||b.h[o].some(v=>!Number.isInteger(v)||v<0||v>18)||b.b.filter(p=>p===o*8).length!==1)throw Error('初期局面が正しくありません。');const totals={1:18,2:4,3:4,4:4,5:4,6:2,7:2};for(let t=1;t<=7;t++)if(b.b.filter(p=>p&&E.base(E.type(p))===t).length+b.h[1][t]+b.h[-1][t]!==totals[t])throw Error('駒の枚数が正しくありません。');state=copy(b)}
 let states=[E.clone(state)],moves=[];for(let raw of data.moves){const move=E.legal(state).find(m=>m.from===raw.from&&m.to===raw.to&&!!m.promote===!!raw.promote&&(m.drop||0)===(raw.drop||0));if(!move)throw Error(`${moves.length+1}手目に指せない手が含まれています。`);moves.push(move);state=E.apply(state,move);states.push(E.clone(state))}
 let result=data.result;if(result&&(![1,-1,0].includes(result.winner)||typeof result.text!=='string'||typeof result.reason!=='string'||result.text.length>80||result.reason.length>200))throw Error('終局情報が正しくありません。');
 return{...(data.prefs&&root.Plus?{prefs:root.Plus.clean(data.prefs)}:data.prefs?{prefs:data.prefs}:{}),rated:!!data.rated,unrated:!!data.unrated,state,states,moves,mode:data.mode,level:data.level,human:data.human,result:result?{winner:result.winner,text:result.text,reason:result.reason}:null,counted:!!data.counted,assisted:!!data.assisted,practice:!!data.practice||!!data.base,pace:['fast','standard','deep'].includes(data.pace)?data.pace:'standard',base:data.base?copy(data.base):null,started:Number.isFinite(Date.parse(data.started))?data.started:new Date().toISOString()}
}
const api={compact,restore};root.ShogiSession=api;if(typeof module!=='undefined')module.exports=api;
})(typeof self!=='undefined'?self:globalThis);

