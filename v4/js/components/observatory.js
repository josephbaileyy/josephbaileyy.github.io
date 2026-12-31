// The research observatory card under the neutrino project. The observatory is
// published by a separate Pages project on this domain, so its status file is read
// here in the browser. The card's built-in sentence and link stay when the file
// can't be read (local preview, offline, an unexpected format).

const STATUS_URL = '/status/status.json';
// The same list as in Mission control's sky.js.
const ownerCampaigns = new Set(['Infrastructure', 'Agent access', 'Restricted storage']);

function parseTime(value) {
  if (typeof value !== 'string' || !value) return null;
  const time = Date.parse(value);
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

// Turns the public status file into the few facts the card shows, or null when
// the file doesn't look like the status schema. Milestones stay on the status page:
// their names are the agents' working words, which mean little without its context.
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

  // Every project's steps, in one count: what is finished, what is under way, what is left.
  // Only the projects Mission control shows visitors, so the two pages say the same number.
  const steps = (Array.isArray(status.campaigns) ? status.campaigns : [])
    .filter((campaign) => !ownerCampaigns.has(campaign?.name))
    .flatMap((campaign) => (Array.isArray(campaign?.steps) ? campaign.steps : []));
  const count = (state) => steps.filter((step) => step?.state === state).length;

  return {
    steps: { all: steps.length, done: count('done'), running: count('running') },
    running,
    paused,
    stale,
    checked: heartbeat === null ? null : ago(now - heartbeat),
  };
}

// Short and countable: "12/14 agents active". Active means running; the total adds the paused ones.
function agentsSentence({ running, stale }) {
  const line = `${running} AI agent${running === 1 ? '' : 's'} working`;
  return stale ? `${line} at the last check-in` : `${line} now`;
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

      const progress = card.querySelector('[data-observatory-progress]');
      if (progress && summary.steps.all) {
        const { all, done, running } = summary.steps;
        const words = document.createElement('p');
        words.innerHTML = `<strong>${done}</strong> of ${all} steps done`;
        const bar = document.createElement('div');
        bar.className = 'observatory-steps';
        bar.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < all; i++) {
          const mark = document.createElement('i');
          if (i < done) mark.className = 'is-done';
          else if (i < done + running) mark.className = 'is-running';
          bar.append(mark);
        }
        progress.replaceChildren(words, bar);
        progress.hidden = false;
      }

      const checked = card.querySelector('[data-observatory-checked]');
      if (summary.checked) {
        checked.textContent = `Updated ${summary.checked}`;
        checked.hidden = false;
      }
      return true;
    })
    .catch(() => false);
}
