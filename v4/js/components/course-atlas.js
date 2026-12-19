// Course cards open on hover and focus with CSS alone. This adds tap-to-pin for
// touch screens, Escape to close, and keeps each card inside the viewport.
// It also runs the area and subject buttons above the chart.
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

  // Area buttons light up one area's dots in their subject colours and show
  // that area's subject labels. A subject label narrows it to one subject.
  const filters = [...root.querySelectorAll('.atlas-filter')];
  const subjectButtons = [...root.querySelectorAll('.atlas-subject')];
  const legends = [...root.querySelectorAll('.atlas-legend')];
  let area = null;
  let subject = null;

  function render() {
    root.toggleAttribute('data-active', Boolean(area));
    for (const button of filters)
      button.setAttribute('aria-pressed', String(button.dataset.area === area));
    for (const legend of legends) legend.hidden = legend.dataset.area !== area;
    for (const button of subjectButtons)
      button.setAttribute('aria-pressed', String(button.dataset.subject === subject));
    let order = 0;
    for (const dot of dots) {
      const inArea = dot.dataset.area === area;
      const lit = inArea && (!subject || dot.dataset.subject === subject);
      dot.classList.toggle('is-lit', lit);
      dot.classList.toggle('is-dim', Boolean(area) && !lit);
      dot.style.setProperty('--order', lit ? order++ : 0);
    }
  }

  for (const button of filters)
    button.addEventListener('click', () => {
      area = area === button.dataset.area ? null : button.dataset.area;
      subject = null;
      render();
    });
  for (const button of subjectButtons)
    button.addEventListener('click', () => {
      subject = subject === button.dataset.subject ? null : button.dataset.subject;
      render();
    });
  render();
  root.classList.add('is-enhanced');
}
