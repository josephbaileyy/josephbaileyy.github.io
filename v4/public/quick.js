// Steps that swap in place. Anything with data-step shows only at its steps ("2" or "2 3").
export const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (id) => document.getElementById(id);

export function steps(count, enter = {}) {
  const parts = [...document.querySelectorAll('[data-step]')];
  const list = $('where');
  let at = 0;
  let seen = 0;
  const marks = Array.from({ length: count }, (_, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Step ${i + 1} of ${count}`);
    b.addEventListener('click', () => go(i + 1));
    li.append(b);
    list.append(li);
    return b;
  });
  function go(step, quietly) {
    const from = at;
    at = step;
    seen = Math.max(seen, step);
    for (const part of parts) {
      const on = part.dataset.step.split(' ').includes(String(step));
      if (on && part.hidden && !quietly) part.classList.add('now');
      part.hidden = !on;
    }
    marks.forEach((b, i) => {
      b.disabled = i + 1 > seen;
      if (i + 1 === step) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    if (!quietly) {
      window.scrollTo({ top: 0 });
      parts.find((p) => !p.hidden && p.matches('.say *, .say'))?.querySelector('h1, h2')?.focus({ preventScroll: true });
    }
    enter[step]?.(from);
  }
  return { go, get at() { return at; } };
}

// Runs draw(0..1) over ms, eased, and stops an earlier run with the same key.
const running = new Map();
export function tween(key, ms, draw, done) {
  running.get(key)?.();
  let live = true;
  running.set(key, () => { live = false; });
  if (calm || ms <= 0) { draw(1); done?.(); return; }
  const start = performance.now();
  const tick = (now) => {
    if (!live) return;
    const f = Math.min(1, Math.max(0, (now - start) / ms));
    draw(f * f * (3 - 2 * f));
    if (f < 1) requestAnimationFrame(tick);
    else done?.();
  };
  requestAnimationFrame(tick);
}
