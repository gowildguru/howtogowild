// Open a planning panel when following its link, including a shared URL.
(() => {
  const panels = ['bookingCalendarCard', 'departureRouteCard'];
  function openPlanningPanel() {
    const id = window.location.hash.slice(1);
    if (!panels.includes(id)) return;
    const panel = document.getElementById(id);
    if (!panel) return;
    panel.open = true;
    panel.scrollIntoView({ block: 'start' });
  }
  document.querySelectorAll('.tools-page a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      const id = link.hash.slice(1);
      if (panels.includes(id)) document.getElementById(id).open = true;
    });
  });
  window.addEventListener('hashchange', openPlanningPanel);
  openPlanningPanel();
})();
