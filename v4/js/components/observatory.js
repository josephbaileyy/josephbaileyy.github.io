// The research observatory card under the neutrino project. The observatory is
// published by a separate Pages project on this domain, so its status file is read
// here in the browser. The card's built-in sentence and link stay when the file
// can't be read (local preview, offline, an unexpected format).

const STATUS_URL = '/status/status.json';

function parseTime(value) {
  if (typeof value !== 'string' || !value) return null;
  // Milestones may give a bare date ("2026-12-11"); read it as midnight UTC.
  const time = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isFinite(time) ? time : null;
}

export function ago(milliseconds) {
  const minutes = Math.max(0, Math.round(milliseconds / 60000));
  if (minutes < 2) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

function day(time) {
  return new Date(time).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// Turns the public status file into the few facts the card shows, or null when
// the file doesn't look like the status schema.
export function summarize(status, now = Date.now()) {
  if (!status || typeof status !== 'object' || !Array.isArray(status.hierarchy)) return null;
  const agents = status.hierarchy.filter(
    (entry) => entry && typeof entry === 'object' && entry.role !== 'human',
  );
  const running = agents.filter((entry) => entry.state === 'running').length;
  const paused = agents.filter((entry) => entry.state === 'paused').length;

  const heartbeat = parseTime(status.heartbeat_utc);
  const interval = Number(status.heartbeat_interval_min) > 0 ? status.heartbeat_interval_min : 60;
  // The observatory calls a check-in stale after two missed heartbeats.
  const stale = heartbeat === null || now - heartbeat > 2 * interval * 60000;

  const open = (Array.isArray(status.milestones) ? status.milestones : [])
    .filter((milestone) => milestone && typeof milestone.label === 'string' && !milestone.done_utc)
    .map((milestone) => ({
      label: milestone.label,
      joseph: milestone.joseph === true,
      time: parseTime(milestone.estimate_utc) ?? parseTime(milestone.original_utc),
    }))
    .filter((milestone) => milestone.time !== null)
    .sort((a, b) => a.time - b.time);
  const next = open[0]
    ? { ...open[0], day: day(open[0].time), late: open[0].time < now }
    : null;

  return {
    running,
    paused,
    stale,
    checked: heartbeat === null ? null : ago(now - heartbeat),
    next,
  };
}

function agentsSentence({ running, paused, stale }) {
  const agents = (n) => (n === 0 ? 'no agents' : n === 1 ? '1 agent' : `${n} agents`);
  const be = (n) => (stale ? (n === 1 ? 'was' : 'were') : n === 1 ? 'is' : 'are');
  const pausedPart = paused ? ` and ${paused} ${be(paused)} paused` : '';
  const sentence = `${agents(running)} ${be(running)} running on this analysis${stale ? '' : ' now'}${pausedPart}.`;
  return stale
    ? `At the last check-in, ${sentence}`
    : sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

export function mountObservatory(card, fetchImpl = globalThis.fetch) {
  if (!card || typeof fetchImpl !== 'function') return Promise.resolve(false);
  return fetchImpl(STATUS_URL, { cache: 'no-cache' })
    .then((response) => (response.ok ? response.json() : null))
    .then((status) => {
      const summary = summarize(status);
      if (!summary) return false;
      card.classList.add('is-live');
      card.classList.toggle('is-stale', summary.stale);

      const agents = card.querySelector('[data-observatory-agents]');
      agents.replaceChildren();
      const dot = document.createElement('span');
      dot.className = 'observatory-dot';
      dot.setAttribute('aria-hidden', 'true');
      agents.append(dot, agentsSentence(summary));

      const checked = card.querySelector('[data-observatory-checked]');
      if (summary.checked) {
        checked.textContent = `Checked in ${summary.checked}`;
        checked.hidden = false;
      }

      const next = card.querySelector('[data-observatory-next]');
      if (summary.next) {
        next.replaceChildren();
        next.classList.toggle('is-joseph', summary.next.joseph);
        const lead = document.createElement('span');
        lead.className = 'observatory-label';
        lead.textContent = summary.next.joseph ? 'Joseph’s call' : 'Next milestone';
        next.append(
          lead,
          ` ${summary.next.label} · ${summary.next.late ? 'was expected' : 'expected'} ${summary.next.day}`,
        );
        next.hidden = false;
      }
      return true;
    })
    .catch(() => false);
}
