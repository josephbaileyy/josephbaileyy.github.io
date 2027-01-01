// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
it('navigates between map, typed link explanation, search, index and timeline', async () => {
  const data = JSON.parse(readFileSync('v4/public/learning/data/record.public.json'));
  data.entries = [
    {
      id: 'example',
      title: 'A synthetic project',
      note: 'I built a demo.',
      concepts: ['concept:fourier_transform'],
      kind: 'applied',
      when: '2025-Spring',
    },
  ];
  data.offerings = [
    {
      when: '2025-Spring',
      code: 'PHYSICS 130',
      title: 'Quantum Mechanics I',
      source: 'catalog',
      topics: ['concept:fourier_transform', 'concept:gaussian_integral'],
      work: ['example'],
    },
    {
      when: '2024-Winter',
      code: 'PHYSICS 71',
      title: 'Quantum and Thermal Physics',
      source: 'catalog',
      topics: ['concept:fourier_transform'],
      work: [],
    },
  ];
  document.body.innerHTML = readFileSync('v4/learning/space/index.html', 'utf8');
  const el = (s) => document.querySelector(s);
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => data }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
    },
  );
  const ctx = {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    measureText: (s) => ({ width: s.length * 8 }),
    arc: vi.fn(),
    fillText: vi.fn(),
  };
  const canvas = el('#chart');
  canvas.getContext = () => new Proxy(ctx, { get: (o, k) => o[k] || (() => {}) });
  Object.defineProperties(canvas, { clientWidth: { value: 1240 }, clientHeight: { value: 780 } });
  canvas.setPointerCapture = () => {};
  let paint;
  vi.stubGlobal('requestAnimationFrame', (f) => {
    paint = f;
    return 1;
  });
  el('dialog').showModal = function () {
    this.open = true;
  };
  el('dialog').close = function () {
    this.open = false;
  };
  await import('../js/concept-space/explore.js');
  await vi.waitFor(() =>
    expect(el('#totals').textContent).toContain(
      Object.keys(data.concepts).length.toLocaleString('en-US') + ' ideas',
    ),
  );
  expect(el('#detail').hidden).toBe(true);
  paint();
  expect(ctx.arc).toHaveBeenCalled();
  // Seen whole, the planet names its lands, and the one idea that is lit with a few it links to.
  for (let i = 0; i < 4; i++) paint();
  ctx.fillText.mockClear();
  paint();
  const lit = ctx.fillText.mock.calls.map(([text]) => text);
  expect(lit.length).toBeGreaterThan(1);
  expect(lit.length).toBeLessThanOrEqual(8);
  const around = new Map(Object.entries(data.concepts).map(([id, c]) => [id, [c.name]]));
  for (const { source, target } of data.links) {
    around.get(source).push(data.concepts[target].name);
    around.get(target).push(data.concepts[source].name);
  }
  expect(
    [...around.values()].some((names) => lit.every((row) => names.some((n) => n.includes(row)))),
  ).toBe(true);
  // Move the globe off its starting orientation and zoom before selecting.
  canvas.onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  // Closer in, ideas get their names and can be picked.
  el('#more').click();
  el('#more').click();
  ctx.arc.mockClear();
  ctx.fillText.mockClear();
  paint();
  const label = ctx.fillText.mock.calls.find(([name]) => name === 'Fourier transform');
  expect(label).toBeTruthy();
  ctx.arc.mockClear();
  const event = { offsetX: label[1], offsetY: label[2], pointerId: 1, button: 0 };
  canvas.onpointerdown(event);
  canvas.onpointerup(event);
  expect(el('aside h1').textContent).toBe('Fourier transform');
  expect(el('aside article').textContent).toContain('A synthetic project');
  // One plain sentence comes first, then what was done with it, and the exact wording last.
  const { plain, summary } = data.concepts['concept:fourier_transform'];
  const about = el('aside .plain');
  expect(about.textContent).toBe(plain);
  expect(el('aside .did').textContent).toBe('I built a demo.');
  expect(about.compareDocumentPosition(el('aside .did'))).toBe(4);
  expect(el('aside .definition').textContent).toBe(summary);
  expect(el('aside .met').textContent).toBe('Quantum Mechanics I, Spring 2025');
  // Each linked idea says why it's linked.
  const why = data.links.find((l) =>
    ['source', 'target'].every((k) =>
      ['concept:fourier_transform', 'concept:mode_expansion'].includes(l[k]),
    ),
  );
  expect(el('aside [data-id="concept:mode_expansion"] small').textContent).toBe(why.rationale);
  paint();
  // The focus ring is the final arc. The picked idea has come to the middle of the map.
  const [x, y] = ctx.arc.mock.calls.at(-1);
  expect(x).toBeCloseTo(620, 0);
  expect(y).toBeCloseTo(390, 0);
  el('aside [data-id="concept:characteristic_function"]').click();
  expect(el('dialog').open).toBeFalsy();
  expect(el('aside h1').textContent).toBe('Characteristic function');
  el('#dismiss').click();
  expect(el('#detail').hidden).toBe(true);
  el('[data-view="timeline"]').click();
  el('[data-view="work"]').click();
  el('#kind').value = 'applied';
  el('#kind').dispatchEvent(new Event('input', { bubbles: true }));
  expect(document.querySelectorAll('#list button')).toHaveLength(1);
  el('[data-view="timeline"]').click();
  expect(document.querySelectorAll('.quarter')).toHaveLength(2);
  el('.quarter').click();
  expect(el('aside h1').textContent).toBe('Spring 2025');
  el('aside [data-course="2025-Spring-PHYSICS130"]').click();
  paint();
  expect(el('aside h1').textContent).toBe('PHYSICS 130');
  expect(el('aside').textContent).toContain('1 with recorded work here');
  el('aside [data-id="concept:fourier_transform"]').click();
  expect(el('aside').textContent).toContain('PHYSICS 71');
  el('aside [data-course="2024-Winter-PHYSICS71"]').click();
  expect(el('aside').textContent).toContain('0 with recorded work here');
  el('#find').click();
  el('#query').value = 'physics130';
  el('#query').oninput();
  el('#results button').click();
  expect(el('aside h1').textContent).toBe('PHYSICS 130');
  el('aside [data-view="timeline"]').click();
  el('[data-view="work"]').click();
  expect(el('#list').textContent).toContain('A synthetic project');
  el('#list button').click();
  expect(el('#detail h1').textContent).toBe('Fourier transform');
  el('#find').click();
  el('#query').value = 'fatou';
  el('#query').oninput();
  el('#results button').click();
  expect(location.search).toContain('fatou_lemma');
  // Spin the globe half way round, then pick the same concept again: it comes back
  // from the far side to the middle of the map.
  for (let i = 0; i < 21; i++) canvas.onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  paint();
  expect(el('#locationHint').textContent).toContain('far side');
  el('#find').click();
  el('#query').value = 'fatou';
  el('#query').oninput();
  el('#results button').click();
  ctx.arc.mockClear();
  paint();
  expect(el('#locationHint').textContent).toBe('');
  expect(ctx.arc.mock.calls.at(-1).slice(0, 2).map(Math.round)).toEqual([620, 390]);
  // A subject is a land: search offers it first, and its card shows courses.
  el('#find').click();
  el('#query').value = 'quantum';
  el('#query').oninput();
  expect(el('#results button').dataset.land).toBe('3');
  el('#results button').click();
  paint();
  expect(location.search).toBe('?land=quantum');
  expect(el('#detail h1').textContent).toBe('Quantum');
  // Closing an idea opened from a land steps back to the land, then to the whole planet.
  el('#find').click();
  el('#query').value = 'fatou';
  el('#query').oninput();
  el('#results button').click();
  expect(el('#detail h1').textContent).toBe(data.concepts['concept:fatou_lemma'].name);
  el('#dismiss').click();
  expect(el('#detail h1').textContent).toBe('Quantum');
  el('#dismiss').click();
  expect(el('#detail').hidden).toBe(true);
  vi.unstubAllGlobals();
});
