// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import mountStatusCard, { STATUS_URL, ago, summarizeStatus } from '../js/components/status-card.js';

const NOW = Date.parse('2026-12-08T21:00:00Z');

function status(overrides = {}) {
  return {
    schema: 'omnifold-status/3',
    heartbeat_utc: '2026-12-08T20:30:00Z',
    heartbeat_interval_min: 60,
    private_url: 'https://example-private.workers.dev',
    top_line: { state: 'on_track', sentence: 'Section 4 is in review.' },
    running: [
      { label: 'Queued pilot', state: 'next', done: null, total: null, unit: '', where: 'NERSC' },
      { label: 'Bootstrap fits', state: 'running', done: 120, total: 400, unit: 'fits' },
    ],
    milestones: [
      { label: 'A', done_utc: '2026-12-08T01:43:21Z' },
      { label: 'B', done_utc: '' },
      { label: 'C', done_utc: '' },
    ],
    hierarchy: [{ name: 'lane', doing: 'internal detail' }],
    ...overrides,
  };
}

function buildCard() {
  document.body.innerHTML = `<aside data-status-card>
    <a class="status-title" href="/status/">Live analysis status</a>
    <template data-status-template><div data-status-body></div><p><time data-status-updated></time></p></template>
  </aside>`;
  return document.querySelector('[data-status-card]');
}

const respond = (body, ok = true) => vi.fn(async () => ({ ok, json: async () => body }));

describe('summarizeStatus', () => {
  it('counts milestones and puts running jobs first', () => {
    const view = summarizeStatus(status(), NOW);
    expect(view).toMatchObject({ state: 'on_track', stale: false, milestonesDone: 1 });
    expect(view.milestonesTotal).toBe(3);
    expect(view.jobs.map((job) => job.label)).toEqual(['Bootstrap fits', 'Queued pilot']);
    expect(view.jobs[0].fraction).toBeCloseTo(0.3);
    expect(view.jobs[1].fraction).toBeNull();
  });

  it('is stale only past two heartbeat intervals, like the /status/ page', () => {
    expect(summarizeStatus(status(), Date.parse('2026-12-08T22:30:00Z')).stale).toBe(false);
    const late = summarizeStatus(status(), Date.parse('2026-12-08T22:30:01Z'));
    expect(late).toMatchObject({ stale: true, state: 'stale', stateWord: 'Stale' });
    const short = status({ heartbeat_interval_min: 10 });
    expect(summarizeStatus(short, Date.parse('2026-12-08T20:50:01Z')).stale).toBe(true);
  });

  it('rejects files without a readable heartbeat', () => {
    expect(summarizeStatus(null, NOW)).toBeNull();
    expect(summarizeStatus(status({ heartbeat_utc: 'soon' }), NOW)).toBeNull();
  });

  it('formats ages the way the status page does', () => {
    expect(ago(NOW - 60_000, NOW)).toBe('just now');
    expect(ago(NOW - 30 * 60_000, NOW)).toBe('30 min ago');
    expect(ago(NOW - 3 * 3_600_000, NOW)).toBe('3 h ago');
    expect(ago(NOW - 3 * 86_400_000, NOW)).toBe('3 days ago');
  });
});

describe('mountStatusCard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('renders only public summary fields and keeps the /status/ link', async () => {
    const card = buildCard();
    const fetchImpl = respond(status());
    await mountStatusCard(card, { fetchImpl });
    expect(fetchImpl).toHaveBeenCalledWith(STATUS_URL, expect.any(Object));
    expect(card.dataset.state).toBe('on_track');
    const shown = card.textContent;
    expect(shown).toContain('Section 4 is in review.');
    expect(shown).toContain('1/3 done');
    expect(shown).toContain('120/400 fits');
    expect(shown).toContain('next · NERSC');
    expect(shown).toContain('updated 30 min ago');
    expect(shown).not.toMatch(/workers\.dev|internal detail/);
    expect(card.innerHTML).not.toContain('workers.dev');
    expect(card.querySelector('a').getAttribute('href')).toBe('/status/');
    expect(card.querySelectorAll('.status-bar')).toHaveLength(2);
  });

  it('marks a stale reading', async () => {
    const card = buildCard();
    await mountStatusCard(card, {
      fetchImpl: respond(status({ heartbeat_utc: '2026-12-08T18:00:00Z' })),
    });
    expect(card.dataset.state).toBe('stale');
    expect(card.textContent).toContain('Last word: Section 4 is in review.');
    expect(card.textContent).toContain('updated 3 h ago · stale');
  });

  it.each([
    ['an HTTP error', respond({}, false)],
    ['a network error', vi.fn(async () => Promise.reject(new TypeError('offline')))],
    ['an unusable file', respond({ schema: 'other' })],
  ])('shows "Status unavailable" and the link after %s', async (_name, fetchImpl) => {
    const card = buildCard();
    await mountStatusCard(card, { fetchImpl });
    expect(card.dataset.state).toBe('unavailable');
    expect(card.textContent).toContain('Status unavailable.');
    expect(card.querySelector('a[href="/status/"]')).not.toBeNull();
  });

  it('gives up on a slow response', async () => {
    const card = buildCard();
    const fetchImpl = vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))),
        ),
    );
    const ready = mountStatusCard(card, { fetchImpl });
    expect(card.textContent).toContain('Checking status…');
    await vi.advanceTimersByTimeAsync(8000);
    await ready;
    expect(card.textContent).toContain('Status unavailable.');
  });

  it('shows when nothing is running', async () => {
    const card = buildCard();
    await mountStatusCard(card, { fetchImpl: respond(status({ running: [] })) });
    expect(card.textContent).toContain('Running nownothing');
  });
});
