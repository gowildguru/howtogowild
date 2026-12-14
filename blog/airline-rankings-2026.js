(() => {
  'use strict';
  document.querySelectorAll('.airline-countdown .airline-toggle').forEach(button => {
    const review = document.getElementById(button.getAttribute('aria-controls'));
    if (!review) return;
    review.hidden = true;
    button.hidden = false;
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(expanded));
      review.hidden = !expanded;
    });
  });
})();
