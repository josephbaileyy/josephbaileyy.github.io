// The homepage Instagram stack: posts piled like prints, newest on top.
// Arrows, Left/Right keys and a sideways swipe move through them. The top
// print swings out and tucks in at the back (going back, the bottom print
// comes out and lands on top). Without JavaScript the newest post shows alone.
export function mountInstagramCarousel(card) {
  if (!card) return;
  const slides = [...card.querySelectorAll('[data-instagram-slide]')];
  if (slides.length < 2) return;
  const status = card.querySelector('[data-instagram-status]');
  const n = slides.length;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;

  function render() {
    slides.forEach((slide, i) => {
      const depth = (i - index + n) % n;
      slide.style.setProperty('--depth', depth);
      slide.dataset.depth = String(depth);
      slide.style.zIndex = String(n - depth);
      slide.tabIndex = depth === 0 ? 0 : -1;
      slide.setAttribute('aria-hidden', depth === 0 ? 'false' : 'true');
    });
    status.textContent = `Post ${index + 1} of ${n}, ${slides[index].dataset.postDate}.`;
  }

  function move(step) {
    const print = step > 0 ? slides[index] : slides[(index - 1 + n) % n];
    const from = getComputedStyle(print).transform;
    index = (index + step + n) % n;
    render();
    if (still || !print.animate) return;
    print.style.transition = 'none';
    const to = getComputedStyle(print).transform;
    const out = 'translate(115%, -6%) rotate(16deg)';
    print.style.zIndex = step > 0 ? String(n + 1) : '0';
    const animation = print.animate(
      [
        { transform: from, opacity: step > 0 ? 1 : 0 },
        { transform: out, opacity: 1, offset: 0.45 },
        { transform: to, opacity: step > 0 ? 0 : 1 },
      ],
      { duration: 650, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' },
    );
    // Pass behind (or over) the other prints at the far point of the swing.
    setTimeout(() => {
      print.style.zIndex = step > 0 ? '0' : String(n + 1);
    }, 290);
    animation.onfinish = () => {
      print.style.transition = '';
      render();
    };
  }

  card.querySelector('[data-instagram-prev]').addEventListener('click', () => move(-1));
  card.querySelector('[data-instagram-next]').addEventListener('click', () => move(1));
  card.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });

  // Swipe on touch screens; a swipe never opens the post.
  let startX = null;
  let swiped = false;
  card.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    startX = event.clientX;
    swiped = false;
  });
  card.addEventListener('pointerup', (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) {
      swiped = true;
      move(dx < 0 ? 1 : -1);
    }
  });
  card.addEventListener(
    'click',
    (event) => {
      if (swiped && event.target.closest('[data-instagram-slide]')) event.preventDefault();
      swiped = false;
    },
    true,
  );

  card.querySelectorAll('[data-instagram-controls]').forEach((control) => {
    control.hidden = false;
  });
  card.classList.add('is-ready');
  render();
}
