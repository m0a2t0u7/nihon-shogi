// Conservative short forced threats: every legal defence must leave mate in one.
importScripts('engine.js?v=r7');
onmessage=({data:s})=>{
 const deadline=performance.now()+450;
 function mateNext(state){
  for(const m of Shogi.legal(state)){
   if(performance.now()>deadline)return false;
   const n=Shogi.apply(state,m);
   if(Shogi.check(n)&&!Shogi.legal(n).length)return true;
  }
  return false;
 }
 const replies=Shogi.legal(s);
 postMessage(!!replies.length&&mateNext({...s,turn:-s.turn})&&replies.every(m=>mateNext(Shogi.apply(s,m))));
};
