(() => {
  const hero = document.querySelector('.experience-hero');
  if (!hero) return;
  const buttons = [...hero.querySelectorAll('[data-experience]')];
  const panels = [...hero.querySelectorAll('.experience-panel')];
  const storageKey = 'howtogowild-experience';
  let timer;
  let generation = 0;
  function choose(experience) {
    if (!['new', 'expert'].includes(experience)) return;
    const currentGeneration = ++generation;
    clearTimeout(timer);
    hero.getAnimations().forEach(animation => animation.cancel());
    hero.hidden = false;
    hero.classList.remove('is-taking-off');
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.experience === experience)));
    panels.forEach(panel => { panel.hidden = panel.id !== 'hero-' + experience; });
    try { localStorage.setItem(storageKey, experience); } catch { /* Private browsing can disable storage. */ }
    if (experience !== 'expert') return;
    // Restart the plane sequence on every expert visit or selection.
    void hero.offsetWidth;
    hero.classList.add('is-taking-off');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer = setTimeout(async () => {
      if (currentGeneration !== generation) return;
      const focusedInHero = hero.contains(document.activeElement);
      const height = hero.getBoundingClientRect().height;
      if (!reducedMotion) {
        const animation = hero.animate([
          { height: height + 'px', minHeight: '0', opacity: 1, overflow: 'hidden' },
          { height: '0px', minHeight: '0', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0, overflow: 'hidden' }
        ], { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
        try { await animation.finished; } catch { return; }
      }
      if (currentGeneration !== generation) return;
      hero.hidden = true;
      if (focusedInHero) {
        const heading = document.querySelector('#dashboard h2');
        heading?.setAttribute('tabindex', '-1');
        heading?.focus({ preventScroll: true });
      }
    }, reducedMotion ? 1800 : 3000);
  }
  buttons.forEach(button => button.addEventListener('click', () => choose(button.dataset.experience)));
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* Show the selector when storage is unavailable. */ }
  if (saved) choose(saved);
  window.addEventListener('pageshow', event => { if (event.persisted) {
    try { if (localStorage.getItem(storageKey) === 'expert') choose('expert'); } catch {}
  } });
})();
