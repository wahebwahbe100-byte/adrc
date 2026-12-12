'use strict';
(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const header = one('#kopf');
  const menu = one('.nav-toggle');
  const setMenu = open => {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  };
  const onScroll = () => header.classList.toggle('solid', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('pageshow', onScroll);
  menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia('(min-width: 57rem)').addEventListener('change', () => setMenu(false));

  function gestures(root, change) {
    let start;
    root.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    root.addEventListener('touchend', event => {
      if (!start || !event.changedTouches.length) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) change(dx < 0 ? 1 : -1);
      start = null;
    }, {passive:true});
    root.addEventListener('touchcancel', () => {start = null;});
    root.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        change(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
  }
  const hero = one('.hero');
  if (hero) {
    const slides = all('.slide', hero);
    const marks = all('[data-slide]', hero);
    const copy = one('.hero-copy', hero);
    const tripLink = one('.hero-actions .yellow', hero);
    const booking = one('.head-book', header);
    let at = 0;
    let animation;
    function updateCopy(active) {
      one('.eyebrow', copy).textContent = active.label;
      one('h1 span', copy).textContent = active.lead;
      one('h1 em', copy).textContent = active.title + '.';
      one('.intro', copy).textContent = active.intro;
      tripLink.href = active.page;
      tripLink.setAttribute('aria-label', active.action + ' · ' + active.title);
      one('span', tripLink).textContent = active.action;
      if (animation) animation.cancel();
      if (copy.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animation = copy.animate([
          { opacity: 0.32, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 330, easing: 'ease-out' });
      }
    }
    // Bis das neue Motiv gezeichnet werden kann, bleibt die sichtbare Folie stehen.
    async function show(i) {
      const target = (i + slides.length) % slides.length;
      at = target;
      if (slides[target].classList.contains('active')) return;
      const photo = one('img',slides[target]);
      photo.fetchPriority = 'high';
      if (photo.decode) {
        try {
          await photo.decode();
        } catch {
          if (at === target && !photo.naturalWidth) {
            at = slides.findIndex(slide => slide.classList.contains('active'));
            return;
          }
        }
      }
      if (at !== target || slides[target].classList.contains('active')) return;
      slides.forEach((s,n) => s.classList.toggle('active', at === n));
      marks.forEach((button,n) => button.setAttribute('aria-pressed',String(at === n)));
      const active = slides[at].dataset;
      one('.location span',hero).textContent = active.place;
      if (copy && tripLink) updateCopy(active);
      if (booking) {
        booking.href = 'buchung.html?reise=' + encodeURIComponent(active.trip);
        booking.setAttribute('aria-label','Buchen · ' + active.title);
      }
    }
    marks.forEach((button,n) => button.addEventListener('click', () => show(n)));
    all('[data-hero]').forEach(button => button.addEventListener('click', () => show(at + Number(button.dataset.hero))));
    gestures(hero, dir => show(at + dir));
  }

  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(new Date());
  all('[data-end]').forEach(card => {
    if (card.dataset.end >= today) return;
    card.dataset.group = 'past';
    one('.tag',card).textContent = 'Rückblick';
    one('.tag',card).classList.add('past');
  });
  all('[data-expiry]').forEach(el => {
    if (el.dataset.expiry < today) {
      all('[data-active-trip]', el).forEach(item => item.hidden = true);
      all('[data-past-trip]', el).forEach(item => item.hidden = false);
    }
  });
  const params = new URLSearchParams(location.search);
  all('[data-filterbox]').forEach(box => {
    const buttons = all('[data-filter]',box);
    const items = all('[data-group]', box);
    function apply(btn) {
      const pick = btn.dataset.filter;
      buttons.forEach(b => b.setAttribute('aria-pressed',String(btn === b)));
      items.forEach(item => item.hidden = pick !== 'all' && item.dataset.group !== pick);
      const none = one('.no-match',box);
      if (none) none.hidden = items.some(item => !item.hidden);
    }
    buttons.forEach(btn => btn.addEventListener('click', () => apply(btn)));
    const focus = buttons.find(btn => btn.dataset.filter === params.get('ziel'));
    if (focus) apply(focus);
  });
  const box = one('#bild');
  if (box) {
    let pos = 0, photos = [];
    function render(delta) {
      pos = (pos + delta + photos.length) % photos.length;
      const photo = one('img', photos[pos]), src = one('figure img', box);
      src.src = photo.src;
      src.alt = photo.alt;
      one('figcaption',box).textContent = photo.alt + '  ·  ' + (pos+1) + ' / ' + photos.length;
    }
    document.addEventListener('click', event => {
      const button = event.target.closest('[data-foto], [data-open-photo]');
      if (!button) return;
      const scope = button.closest('[data-stack]') || document;
      photos = all('[data-foto]:not([hidden])',scope);
      const n = button.dataset.openPhoto;
      pos = n ? Number(n)-1 : photos.indexOf(button);
      if (!photos[pos]) return;
      render(0);
      box.showModal();
    });
    box.addEventListener('keydown', event => {
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        pos = event.key === 'Home' ? 0 : photos.length-1;
        render(0);
      }
    });
    all('[data-photo]', box).forEach(btn => btn.addEventListener('click', () => render(Number(btn.dataset.photo))));
    one('.close', box).addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('viewer')) box.close(); });
    gestures(box,render);
  }

  const form = one('#anfrage');
  if (form) {
    const topic = one('[name=thema]',form);
    const preselect = params.get('thema');
    if (preselect && [...topic.options].some(o => o.value === preselect)) topic.value = preselect;
    const requestedTour = params.get('reise');
    const message = one('[name=nachricht]',form);
    if (!message.value && params.get('termin') === 'neu' && ['Thailand','Kroatien','Kenia','Gran Canaria'].includes(topic.value)) {
      message.value = 'Ich möchte eine Reise nach ' + topic.value + ' buchen. Wann findet die nächste Reise statt und wie viel kostet sie pro Person?';
    } else if (!message.value && topic.value === 'Reisewunsch' && requestedTour && requestedTour.length < 110 && !/[<>]/.test(requestedTour)) {
      const question = params.get('termin') === 'offen' ? 'Gibt es schon einen neuen Termin?' : 'Gibt es einen ähnlichen Reisetermin?';
      message.value = 'Ich interessiere mich für „' + requestedTour.trim() + '“. ' + question;
    } else if (!message.value && topic.value === 'Mitgliedschaft') {
      message.value = 'Ich möchte den ADRC kennenlernen. Wie kann ich Mitglied werden?';
    }
    const choice = one('#versand');
    const copy = one('[data-copy]');
    const status = one('#status');
    form.addEventListener('input', () => { choice.hidden = true; status.textContent = ''; });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const f = new FormData(form);
      const body = 'Hallo ADRC-Team,\n\n' + f.get('nachricht').trim() +
        '\n\nThema: ' + f.get('thema') + '\nGruppe: ' + f.get('personen') +
        '\n\nViele Grüße\n' + f.get('name').trim();
      one('#vorschau').value = body;
      one('#per-mail').href = 'mailto:info@adrc.de?subject=' + encodeURIComponent('Anfrage – ' + f.get('thema')) + '&body=' + encodeURIComponent(body);
      one('#per-wa').href = 'https://wa.me/4916099281662?text=' + encodeURIComponent(body);
      choice.hidden = false;
      choice.focus({preventScroll:true});
      choice.scrollIntoView({block:'nearest'});
      status.textContent = '';
    });
    copy.addEventListener('click', async () => {
      const field = one('#vorschau');
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent='Text kopiert.';
      } catch {
        field.focus();field.select();
        status.textContent='Text markiert. Du kannst ihn jetzt kopieren.';
      }
    });
  }
})();

/* Laufband mit den Originalhinweisen des Clubs */
(() => {
  const panel = document.querySelector('.club-news');
  if (!panel) return;
  const control = panel.querySelector('.news-toggle');
  control.hidden = false;
  control.addEventListener('click', () => {
    const stopped = panel.classList.toggle('paused');
    const label = stopped ? 'Laufschrift fortsetzen' : 'Laufschrift anhalten';
    control.setAttribute('aria-label', label);
    control.title = label;
  });
})();
