// Course cards open on hover and focus with CSS alone. This adds tap-to-pin for
// touch screens, Escape to close, and keeps each card inside the viewport.
// It also runs the area and subject buttons above the chart, and makes the chart one
// Tab stop: arrow keys move between dots, Home and End jump to the first and last.
export function mountCourseAtlas(root) {
  if (!root) return;
  const dots = [...root.querySelectorAll('.course-dot')];
  let pinned = null;

  function place(dot) {
    const card = dot.querySelector('.course-card');
    card.style.setProperty('--card-shift', '0px');
    const bounds = card.getBoundingClientRect();
    const margin = 12;
    // Not innerWidth: a card past the edge widens that on phones, and then seems to fit.
    const width = document.documentElement.clientWidth;
    const shift =
      bounds.left < margin
        ? margin - bounds.left
        : bounds.right > width - margin
          ? width - margin - bounds.right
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

  const columns = [...root.querySelectorAll('.atlas-quarter')]
    .map((column) => [...column.querySelectorAll('.course-dot-mark')])
    .filter((column) => column.length);
  const marks = columns.flat();
  function setTabStop(mark) {
    for (const other of marks) other.tabIndex = other === mark ? 0 : -1;
  }
  // Dots stack upward from the axis, so Up means the next one in the list.
  function neighbour(mark, key) {
    const x = columns.findIndex((column) => column.includes(mark));
    const y = columns[x].indexOf(mark);
    if (key === 'ArrowUp') return columns[x][y + 1];
    if (key === 'ArrowDown') return columns[x][y - 1];
    if (key === 'Home') return marks[0];
    if (key === 'End') return marks.at(-1);
    const column = columns[x + (key === 'ArrowRight' ? 1 : -1)];
    return column?.[Math.min(y, column.length - 1)];
  }
  if (marks.length) {
    setTabStop(marks[0]);
    root
      .querySelector('.atlas-quarters')
      .setAttribute('aria-label', 'Courses by quarter. Arrow keys move between courses.');
  }
  root.addEventListener('focusin', (event) => {
    if (marks.includes(event.target)) setTabStop(event.target);
  });
  root.addEventListener('keydown', (event) => {
    if (!marks.includes(event.target)) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
      return;
    event.preventDefault();
    const next = neighbour(event.target, event.key);
    if (!next) return;
    pin(null);
    next.focus();
  });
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

  // Area buttons light up one area's dots in their subject colors and show that area's subject
  // labels. A label narrows it to one subject: while the mouse is on it, or for good once pressed.
  const filters = [...root.querySelectorAll('.atlas-filter')];
  const subjectButtons = [...root.querySelectorAll('.atlas-subject')];
  const legends = [...root.querySelectorAll('.atlas-legend')];
  let area = null;
  let subject = null;
  let hinted = null;

  function render() {
    const shown = hinted ?? subject;
    for (const button of filters)
      button.setAttribute('aria-pressed', String(button.dataset.area === area));
    for (const legend of legends) legend.hidden = legend.dataset.area !== area;
    for (const button of subjectButtons)
      button.setAttribute('aria-pressed', String(button.dataset.subject === subject));
    let order = 0;
    for (const dot of dots) {
      const inArea = dot.dataset.area === area;
      const lit = inArea && (!shown || dot.dataset.subject === shown);
      dot.classList.toggle('is-lit', lit);
      dot.classList.toggle('is-dim', Boolean(area) && !lit);
      dot.style.setProperty('--order', lit ? order++ : 0);
    }
  }

  for (const button of filters)
    button.addEventListener('click', () => {
      area = area === button.dataset.area ? null : button.dataset.area;
      subject = null;
      hinted = null;
      // The dots pop up one after another for a new area only, not for each subject.
      root.toggleAttribute('data-popping', Boolean(area));
      render();
    });
  function show(changes) {
    ({ subject = subject, hinted = hinted } = changes);
    root.removeAttribute('data-popping');
    render();
  }
  for (const button of subjectButtons) {
    const { subject: id } = button.dataset;
    button.addEventListener('click', () =>
      show({ subject: subject === id ? null : id, hinted: null }),
    );
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') show({ hinted: id });
    });
    button.addEventListener('pointerleave', () => hinted && show({ hinted: null }));
  }
  render();
  root.classList.add('is-enhanced');
}
