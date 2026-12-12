'use strict';
(() => {
  const section = document.querySelector('#fotos');
  const pick = section.querySelector('#album-filter');
  const stacks = [...section.querySelectorAll('[data-stack]')];
  const chosen = new URLSearchParams(location.search).get('ziel');
  const showAll = chosen === 'alle';
  const single = stacks.some(s => s.dataset.stack === chosen);
  const expanded = single || showAll;
  section.querySelector('.album-directory').hidden = expanded;
  section.querySelector('.show-every').hidden = expanded;
  section.querySelector('#album-title').hidden = expanded;
  section.querySelector('#album-back').hidden = !expanded;
  section.classList.toggle('showing', expanded);
  for (const stack of stacks) stack.hidden = !showAll && chosen !== stack.dataset.stack;
  function resetPicker() {
    pick.value = expanded ? chosen : '';
  }
  resetPicker();
  window.addEventListener('pageshow', resetPicker);
  pick.addEventListener('change', () => {
    const target = new URL('galerie.html', location.href);
    if (pick.value) target.searchParams.set('ziel', pick.value);
    target.hash = 'fotos';
    location.assign(target.href);
  });
})();
