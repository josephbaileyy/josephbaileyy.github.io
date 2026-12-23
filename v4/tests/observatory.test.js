// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';

import { ago, mountObservatory, summarize } from '../js/components/observatory.js';

const now = Date.parse('2026-12-19T13:00:00Z');

function status(overrides = {}) {
  return {
    schema: 'omnifold-status/3',
    heartbeat_utc: '2026-12-19T12:45:00Z',
    heartbeat_interval_min: 60,
    hierarchy: [
      { name: 'compute-director', role: 'director', state: 'running' },
      { name: 'ops-director', role: 'director', state: 'running' },
      { name: 'audit', role: 'worker', state: 'paused' },
      { name: 'old-lane', role: 'worker', state: 'closed' },
    ],
    milestones: [
      { label: 'Pilot done', original_utc: '2026-12-08', done_utc: '2026-12-14T01:33:23Z' },
      {
        label: 'Estimator choice decided',
        original_utc: '2026-12-11',
        estimate_utc: '2026-12-21T00:00Z',
        done_utc: '',
        joseph: true,
      },
      {
        label: 'First results',
        original_utc: '2026-12-11',
        estimate_utc: '2026-12-19T18:00Z',
        done_utc: '',
        joseph: false,
      },
    ],
    ...overrides,
  };
}

function card() {
  document.body.innerHTML = `
    <aside data-observatory>
      <p data-observatory-checked hidden></p>
      <p data-observatory-agents>Fallback sentence.</p>
      <p data-observatory-next hidden></p>
      <a href="/status/research.html">Open mission control</a>
    </aside>`;
  return document.querySelector('[data-observatory]');
}

const respond = (body, ok = true) => () => Promise.resolve({ ok, json: () => Promise.resolve(body) });

describe('observatory summary', () => {
  it('counts running and paused agents and picks the soonest open milestone', () => {
    const summary = summarize(status(), now);
    expect(summary).toMatchObject({ running: 2, paused: 1, stale: false, checked: '15 min ago' });
    expect(summary.next).toMatchObject({ label: 'First results', joseph: false, day: 'Dec 19' });
    expect(summary.next.late).toBe(false);
    expect(summarize(status(), Date.parse('2026-12-19T20:00:00Z')).next.late).toBe(true);
  });

  it('uses the status page’s plain wording for a milestone when it has one', () => {
    const body = status();
    body.milestones[2].plain = 'First results, checked';
    expect(summarize(body, now).next.label).toBe('First results, checked');
    body.milestones[2].plain = ' ';
    expect(summarize(body, now).next.label).toBe('First results');
  });

  it('marks the check-in stale after two missed heartbeats', () => {
    expect(summarize(status({ heartbeat_utc: '2026-12-19T10:30:00Z' }), now).stale).toBe(true);
    expect(summarize(status({ heartbeat_utc: '' }), now)).toMatchObject({ stale: true, checked: null });
  });

  it('rejects files that are not the status schema', () => {
    expect(summarize(null, now)).toBeNull();
    expect(summarize({ hierarchy: 'none' }, now)).toBeNull();
  });

  it('words elapsed time plainly', () => {
    expect(ago(30_000)).toBe('just now');
    expect(ago(3 * 3_600_000)).toBe('3 h ago');
    expect(ago(3 * 86_400_000)).toBe('3 days ago');
  });
});

describe('observatory card', () => {
  it('fills the card from the status file, as text', async () => {
    const element = card();
    const body = status({ heartbeat_utc: new Date().toISOString() });
    body.milestones[2].label = '<img src=x onerror=alert(1)>';
    expect(await mountObservatory(element, respond(body))).toBe(true);
    expect(element.classList.contains('is-live')).toBe(true);
    expect(element.querySelector('[data-observatory-agents]').textContent).toBe(
      '2/3 agents active',
    );
    const next = element.querySelector('[data-observatory-next]');
    expect(next.hidden).toBe(false);
    expect(next.querySelector('img')).toBeNull();
    expect(next.textContent).toContain('Next <img src=x onerror=alert(1)>');
  });

  it('keeps the built-in sentence when the file cannot be read', async () => {
    const element = card();
    expect(await mountObservatory(element, respond(null, false))).toBe(false);
    expect(await mountObservatory(element, () => Promise.reject(new Error('offline')))).toBe(false);
    expect(element.querySelector('[data-observatory-agents]').textContent).toBe('Fallback sentence.');
    expect(element.classList.contains('is-live')).toBe(false);
  });
});
