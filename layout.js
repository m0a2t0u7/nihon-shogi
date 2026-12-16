/* Mobile keeps the game controls reachable; the board keeps a readable size. */
(() => {
  const sidebar = document.getElementById('studySidebar');
  const drawer = document.getElementById('detailsDrawer');
  const dock = document.getElementById('playDock');
  const workspace = document.querySelector('.workspace');
  const tools = document.querySelector('.tools');
  const compact = matchMedia('(max-width: 760px)');
  if (!sidebar || !drawer || !dock || !workspace || !tools) return;

  // The rules button lives in the footer; keep it with the other panels.
  sidebar.append(document.getElementById('rules'));
  // On small screens the main controls dock under the board.
  dock.append(tools, document.getElementById('thinking'), document.getElementById('hintPanel'));

  function arrange() {
    const boardFrame = document.querySelector('.boardframe');
    if (boardFrame) boardFrame.style.width = '';
    if (compact.matches) {
      const detailsBody = document.getElementById('detailsBody');
      if (detailsBody) detailsBody.append(sidebar);
    } else {
      drawer.close();
      workspace.append(sidebar);
    }
  }

  function openDetails() {
    if (compact.matches) {
      drawer.showModal();
    } else {
      if (typeof focusMode !== 'undefined' && focusMode) setFocus(false);
      sidebar.focus();
      sidebar.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const openDetailsButton = document.getElementById('openDetails');
  if (openDetailsButton) openDetailsButton.addEventListener('click', openDetails);
  sidebar.tabIndex = -1;
  const closeDetailsButton = document.getElementById('closeDetails');
  if (closeDetailsButton) closeDetailsButton.addEventListener('click', () => drawer.close());
  sidebar.addEventListener('click', (e) => {
    if (e.target.closest('.recordrow, [data-line], #returnGame')) drawer.close();
  });
  compact.addEventListener('change', arrange);
  const portrait=matchMedia('(max-width:760px) and (orientation:portrait)');
  const foot=document.querySelector('.roomfoot');
  function placeFooter(){
    clearChoice();
    if(portrait.matches) sidebar.insertBefore(foot,document.querySelector('.statuspanel'));
    else dock.after(foot);
  }
  portrait.addEventListener('change',placeFooter);
  arrange();
  placeFooter();
})();

