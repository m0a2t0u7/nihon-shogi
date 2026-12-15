/* Mobile keeps the game controls reachable; the board keeps a readable size. */
(()=>{
 const sidebar=document.getElementById('studySidebar'),drawer=document.getElementById('detailsDrawer'),dock=document.getElementById('playDock'),workspace=document.querySelector('.workspace'),compact=matchMedia('(max-width:760px)'),tools=document.querySelector('.tools');
 sidebar.append(document.getElementById('rules'));
 dock.append(tools,document.getElementById('thinking'),document.getElementById('hintPanel'));
 function arrange(){
  document.querySelector('.boardframe').style.width='';
  if(compact.matches)document.getElementById('detailsBody').append(sidebar);
  else{drawer.close();workspace.append(sidebar)}
 }
 document.getElementById('openDetails').onclick=()=>{if(compact.matches)drawer.showModal();else{if(focusMode)setFocus(false);sidebar.focus();sidebar.scrollIntoView({behavior:'smooth',block:'start'})}};
 sidebar.tabIndex=-1;
 document.getElementById('closeDetails').onclick=()=>drawer.close();
 sidebar.addEventListener('click',e=>{if(e.target.closest('.recordrow,[data-line],#returnGame'))drawer.close()});
 compact.addEventListener('change',arrange);arrange();
})();
