// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
it('navigates between map, typed link explanation, search, index, timeline and paths', async () => {
  const data = JSON.parse(readFileSync('v4/public/learning/data/record.public.json'));
  data.entries = [
    {
      title: 'A synthetic project',
      note: 'Demo',
      concepts: ['concept:fourier_transform'],
      kind: 'applied',
      when: '2025-Spring',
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
  window.scrollTo = () => {};
  el('dialog').showModal = function () {
    this.open = true;
  };
  el('dialog').close = function () {
    this.open = false;
  };
  await import('../js/concept-space/explore.js');
  await vi.waitFor(() => expect(el('aside h1')?.textContent).toBe('Fourier transform'));
  el('[data-link="concept:characteristic_function"]').click();
  expect(el('.reason').textContent).toContain('shares structure');
  el('dialog [data-id]').click();
  expect(el('aside h1').textContent).toBe('Characteristic function');
  el('#route').click();
  el('#query').value = 'fourier';
  el('#query').oninput();
  el('[data-to="concept:fourier_transform"]').click();
  expect(el('#dialogTitle').textContent).toBe('Connection path');
  el('#close').click();
  el('[data-view="index"]').click();
  el('#kind').value = 'applied';
  el('#kind').dispatchEvent(new Event('input', { bubbles: true }));
  expect(document.querySelectorAll('#list button')).toHaveLength(1);
  el('[data-view="timeline"]').click();
  expect(el('#list').textContent).toContain('A synthetic project');
  el('#list button').click();
  expect(el('#map').hidden).toBe(false);
  el('#find').click();
  el('#query').value = 'fatou';
  el('#query').oninput();
  el('#results button').click();
  expect(location.search).toContain('fatou_lemma');
  vi.unstubAllGlobals();
});
