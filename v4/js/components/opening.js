// "How long do you have?" The page opens on the greeting, the photos and this question.
// A choice brings in that length of the page around them. Scrolling, swiping up or
// pressing a key to move down counts as "all of it". The markup and the script that
// decides whether the opening plays are in content/opening.js; home.css does the rest.
export function mountOpening(picker) {
  if (!picker) return;
  const root = document.documentElement;
  const buttons = [...picker.querySelectorAll('[data-length]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  root.dataset.ready = '';
  root.dataset.js = '';

  function apply(value) {
    root.dataset.length = value;
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.length === value));
  }

  function choose(value) {
    const change = () => {
      delete root.dataset.opening;
      root.dataset.arriving = '';
      apply(value);
      scrollTo({ top: 0, behavior: 'instant' });
    };
    try {
      sessionStorage.setItem('length', value);
    } catch {
      // Private windows can refuse storage; the opening then plays again next time.
    }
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

  // The prints are dealt once their pictures are here, so none lands blank.
  const pictures = [...document.querySelectorAll('.ig-card img')].map((image) => {
    image.loading = 'eager';
    return image.decode().catch(() => {});
  });
  const longEnough = new Promise((resolve) => setTimeout(resolve, 2500));
  Promise.race([Promise.all(pictures), longEnough]).then(() => (root.dataset.deal = ''));

  const listening = new AbortController();
  const options = { signal: listening.signal, passive: true };
  const openAll = () => 'opening' in root.dataset && choose('all');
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
