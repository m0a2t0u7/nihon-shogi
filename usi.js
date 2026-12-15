(function(root){
 'use strict';
 const E=root.Shogi,letters=['','P','L','N','S','G','B','R','K'];
 const square=i=>`${9-i%9}${String.fromCharCode(97+Math.floor(i/9))}`;
 function move(m){return(m.from<0?letters[m.drop]+'*':square(m.from))+square(m.to)+(m.promote?'+':'')}
 function sfen(s){let rows=[];for(let r=0;r<9;r++){let row='',empty=0;for(let c=0;c<9;c++){let p=s.b[r*9+c];if(!p){empty++;continue}if(empty){row+=empty;empty=0}let t=E.type(p),ch=letters[E.base(t)];row+=(t>8?'+':'')+(p>0?ch:ch.toLowerCase())}if(empty)row+=empty;rows.push(row)}let hand='';for(const side of [1,-1])for(const t of [7,6,5,4,3,2,1]){const n=s.h[side][t];if(n)hand+=(n>1?n:'')+(side>0?letters[t]:letters[t].toLowerCase())}return rows.join('/')+' '+(s.turn===1?'b':'w')+' '+(hand||'-')+' 1'}
 function parse(s,token){return E.legal(s).find(m=>move(m)===token)||null}
 function pv(s,tokens){let moves=[];for(const token of tokens){const m=parse(s,token);if(!m)break;moves.push(m);s=E.apply(s,m)}return moves}
 function info(line,s){const fields=line.split(/\s+/),at=k=>fields.indexOf(k),number=k=>at(k)>=0?Number(fields[at(k)+1]):0;if(at('pv')<0||at('score')<0)return null;const scoreIndex=at('score'),raw=Number(fields[scoreIndex+2]);return{depth:number('depth'),nodes:number('nodes'),elapsed:number('time'),index:number('multipv')||1,score:fields[scoreIndex+1]==='mate'?Math.sign(raw||1)*(99000-Math.abs(raw)):raw,pv:pv(s,fields.slice(at('pv')+1,at('pv')+9))}}
 const api={square,move,sfen,parse,pv,info};root.ShogiUSI=api;if(typeof module!=='undefined')module.exports=api;
})(typeof self!=='undefined'?self:globalThis);
