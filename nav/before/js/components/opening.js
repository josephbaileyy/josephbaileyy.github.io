import { music } from '../../content/intro-film.js';

// "How long do you have?" The page opens on the greeting, the photos and this question.
// "30 sec" plays the film over the page, then leaves the whole page behind it; with less
// motion asked for, it is a short list instead. "All of it" brings in the page around them. Scrolling, swiping up or
// pressing a key to move down counts as "all of it". The markup and the script that
// decides whether the opening plays are in content/opening.js; home.css does the rest.
export function mountOpening(picker) {
  if (!picker) return;
  const root = document.documentElement;
  const buttons = [...picker.querySelectorAll('[data-length]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const film = picker.querySelector('[data-length="30"]');
  root.dataset.ready = '';
  root.dataset.js = '';

  function apply(value) {
    root.dataset.length = value;
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.length === value));
  }

  // The film's code and music come early, when someone reaches for the button or the
  // opening has been still for a moment.
  let player;
  let audio;
  function prepare() {
    if (calm.matches) return;
    player ||= import('./intro-film.js').then((module) => {
      module.loadFilm().catch(() => {});
      return module;
    });
    audio ||= Object.assign(new Audio(music), { preload: 'auto' });
  }
  function remember(value) {
    try {
      sessionStorage.setItem('length', value);
    } catch {
      // Private windows can refuse storage; the opening then plays again next time.
    }
  }

  let playing = false;
  function playFilm() {
    if (playing) return;
    playing = true;
    prepare();
    // Phones allow sound only when it starts inside the press itself.
    audio.currentTime = 0;
    audio.play().catch(() => {});
    scrollTo({ top: 0, behavior: 'instant' });
    remember('all');
    delete root.dataset.arriving;
    delete root.dataset.returning;
    const whole = () => {
      delete root.dataset.opening;
      apply('all');
    };
    player
      .then((module) =>
        module.playFilm({
          audio,
          onCovered() {
            whole();
            root.dataset.film = 'on';
          },
          onLeave() {
            delete root.dataset.film;
            root.dataset.arriving = '';
            root.dataset.returning = '';
            setTimeout(() => delete root.dataset.returning, 3000);
          },
        }),
      )
      .catch(() => {
        audio.pause();
        whole();
        delete root.dataset.film;
      })
      .finally(() => (playing = false));
  }
  for (const type of ['pointerenter', 'focus', 'touchstart'])
    film.addEventListener(type, prepare, { once: true, passive: true });

  function choose(value) {
    if (value === '30' && !calm.matches) {
      playFilm();
      return;
    }
    const change = () => {
      delete root.dataset.opening;
      root.dataset.arriving = '';
      apply(value);
      scrollTo({ top: 0, behavior: 'instant' });
    };
    remember(value);
    if (document.startViewTransition && !calm.matches) document.startViewTransition(change);
    else change();
  }
  for (const button of buttons)
    button.addEventListener('click', () => choose(button.dataset.length));

  // A link to a section needs the whole page.
  addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || target.offsetParent) return;
    delete root.dataset.opening;
    apply('all');
    target.scrollIntoView();
  });

  if (!('opening' in root.dataset)) {
    apply(root.dataset.length ?? 'all');
    return;
  }

  // The greeting carries its own letters (home.css), so the full heading font is fetched here,
  // ready for the section titles a choice brings in.
  document.fonts?.load('700 36px "Outfit Variable"').catch(() => {});

  // The prints are dealt once their pictures are here, so none lands blank.
  const pictures = [...document.querySelectorAll('.ig-card img')].map((image) => {
    image.loading = 'eager';
    return image.decode().catch(() => {});
  });
  const longEnough = new Promise((resolve) => setTimeout(resolve, 2500));
  Promise.race([Promise.all(pictures), longEnough]).then(() => (root.dataset.deal = ''));

  setTimeout(() => 'opening' in root.dataset && prepare(), 3500);

  const listening = new AbortController();
  const options = { signal: listening.signal, passive: true };
  const openAll = () => 'opening' in root.dataset && !playing && choose('all');
  let startY = null;
  addEventListener('wheel', (event) => event.deltaY > 8 && openAll(), options);
  addEventListener('touchstart', (event) => (startY = event.touches[0].clientY), options);
  addEventListener(
    'touchmove',
    (event) => startY !== null && startY - event.touches[0].clientY > 40 && openAll(),
    options,
  );
  addEventListener(
    'keydown',
    (event) => ['ArrowDown', 'PageDown', 'End'].includes(event.key) && openAll(),
    options,
  );
  new MutationObserver((_, observer) => {
    if ('opening' in root.dataset) return;
    listening.abort();
    observer.disconnect();
  }).observe(root, { attributes: true, attributeFilter: ['data-opening'] });
}
