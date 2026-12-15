// Course cards open on hover and focus with CSS alone. This adds tap-to-pin for
// touch screens, Escape to close, and keeps each card inside the viewport.
export function mountCourseAtlas(root) {
  if (!root) return;
  const dots = [...root.querySelectorAll('.course-dot')];
  let pinned = null;

  function place(dot) {
    const card = dot.querySelector('.course-card');
    card.style.setProperty('--card-shift', '0px');
    const bounds = card.getBoundingClientRect();
    const margin = 12;
    const shift =
      bounds.left < margin
        ? margin - bounds.left
        : bounds.right > innerWidth - margin
          ? innerWidth - margin - bounds.right
          : 0;
    card.style.setProperty('--card-shift', `${Math.round(shift)}px`);
  }

  function pin(dot) {
    if (pinned && pinned !== dot) pinned.classList.remove('is-pinned');
    pinned = dot;
    dot?.classList.add('is-pinned');
    if (dot) place(dot);
  }

  for (const dot of dots) {
    dot.addEventListener('pointerenter', () => {
      if (pinned !== dot) pin(null);
      place(dot);
    });
    dot.addEventListener('pointerleave', () => dot.classList.remove('is-dismissed'));
    dot.addEventListener('focusin', () => place(dot));
    dot.querySelector('.course-dot-mark').addEventListener('click', () => {
      if (pinned === dot) {
        dot.classList.remove('is-pinned');
        pinned = null;
      } else pin(dot);
    });
  }
  document.addEventListener('click', (event) => {
    if (pinned && !pinned.contains(event.target)) pin(null);
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const dot = event.target.closest('.course-dot');
    pin(null);
    dot?.querySelector('.course-dot-mark').focus();
    dot?.classList.add('is-dismissed');
  });
  root.addEventListener('focusout', (event) =>
    event.target.closest('.course-dot')?.classList.remove('is-dismissed'),
  );
  root.classList.add('is-enhanced');
}
