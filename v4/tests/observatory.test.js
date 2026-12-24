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
    milestones: [{ label: 'First results', original_utc: '2026-12-11', done_utc: '' }],
    ...overrides,
  };
}

function card() {
  document.body.innerHTML = `
    <aside data-observatory>
      <p data-observatory-checked hidden></p>
      <p data-observatory-agents>Fallback sentence.</p>
      <a href="/status/research.html">Open mission control</a>
    </aside>`;
  return document.querySelector('[data-observatory]');
}

const respond = (body, ok = true) => () => Promise.resolve({ ok, json: () => Promise.resolve(body) });

describe('observatory summary', () => {
  it('counts running and paused agents', () => {
    const summary = summarize(status(), now);
    expect(summary).toMatchObject({ running: 2, paused: 1, stale: false, checked: '15 min ago' });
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
  it('fills in the agent count and leaves the milestones to the status page', async () => {
    const element = card();
    const body = status({ heartbeat_utc: new Date().toISOString() });
    expect(await mountObservatory(element, respond(body))).toBe(true);
    expect(element.classList.contains('is-live')).toBe(true);
    expect(element.querySelector('[data-observatory-agents]').textContent).toBe(
      '2/3 agents active',
    );
    expect(element.textContent).not.toContain('First results');
  });

  it('keeps the built-in sentence when the file cannot be read', async () => {
    const element = card();
    expect(await mountObservatory(element, respond(null, false))).toBe(false);
    expect(await mountObservatory(element, () => Promise.reject(new Error('offline')))).toBe(false);
    expect(element.querySelector('[data-observatory-agents]').textContent).toBe('Fallback sentence.');
    expect(element.classList.contains('is-live')).toBe(false);
  });
});
