// Live OmniFold status card. Reads the public status file published with the
// /status/ page (schema omnifold-status/3) and shows a compact summary. Only the
// fields listed in summarizeStatus are ever displayed. Without JavaScript, or
// when the file cannot be read, the card is a link to /status/.

export const STATUS_URL = '/status/status.json';
const FETCH_TIMEOUT_MS = 8000;
const REFRESH_MS = 5 * 60 * 1000;
const TICK_MS = 60 * 1000;
const MAX_JOB_ROWS = 3;
const STATE_WORDS = {
  on_track: 'On track',
  slipping: 'Slipping',
  blocked: 'Blocked',
  stale: 'Stale',
};
const pacificTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  dateStyle: 'medium',
  timeStyle: 'short',
});

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const count = (value) => (Number.isFinite(value) && value >= 0 ? value : null);

// Same wording and rounding as the /status/ page.
export function ago(ms, now) {
  const s = (now - ms) / 1000;
  if (s < 90) return 'just now';
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 129600) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}

// Returns the view model, or null when the file is not a usable status file.
export function summarizeStatus(data, now = Date.now()) {
  const heartbeat = Date.parse(data?.heartbeat_utc);
  if (!Number.isFinite(heartbeat)) return null;
  const interval =
    Number(data.heartbeat_interval_min) > 0 ? Number(data.heartbeat_interval_min) : 60;
  // The /status/ page's rule: stale when the last check-in is older than two intervals.
  const stale = now - heartbeat > 2 * interval * 60 * 1000;
  const state = stale ? 'stale' : text(data.top_line?.state);
  const milestones = Array.isArray(data.milestones) ? data.milestones : [];
  const jobs = (Array.isArray(data.running) ? data.running : [])
    .filter((job) => text(job?.label))
    .map((job) => {
      const done = count(job.done);
      const total = count(job.total);
      const counted = done !== null && total !== null && total > 0;
      return {
        label: text(job.label),
        running: job.state === 'running',
        where: text(job.where),
        unit: text(job.unit),
        done: counted ? done : null,
        total: counted ? total : null,
        fraction: counted ? Math.min(1, done / total) : null,
      };
    })
    .sort((a, b) => Number(b.running) - Number(a.running));
  return {
    state,
    stateWord: STATE_WORDS[state] || state.replace(/_/g, ' ') || 'Unknown',
    sentence: text(data.top_line?.sentence),
    stale,
    heartbeat,
    milestonesDone: milestones.filter((m) => text(m?.done_utc)).length,
    milestonesTotal: milestones.length,
    runningCount: jobs.filter((job) => job.running).length,
    jobs: jobs.slice(0, MAX_JOB_ROWS),
  };
}

function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content != null) node.textContent = content;
  return node;
}

function row(label, value, fraction) {
  const item = el('li', 'status-row');
  const line = el('div', 'status-row-line');
  line.append(el('span', 'status-row-label', label), el('span', 'status-row-value', value));
  item.append(line);
  if (fraction !== null) {
    const bar = el('div', 'status-bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = el('i');
    fill.style.width = `${(100 * fraction).toFixed(1)}%`;
    bar.append(fill);
    item.append(bar);
  }
  return item;
}

const number = (value) => Number(value).toLocaleString('en-US');

export function renderStatus(card, view, now = Date.now()) {
  const body = card.querySelector('[data-status-body]');
  const updated = card.querySelector('[data-status-updated]');
  card.dataset.state = view ? view.state : 'unavailable';
  if (!view) {
    body.replaceChildren(el('p', 'status-note', 'Status unavailable.'));
    updated.textContent = '';
    return;
  }
  const head = el('div', 'status-top');
  head.append(el('span', 'status-badge', view.stateWord));
  const sentence = view.stale && view.sentence ? `Last word: ${view.sentence}` : view.sentence;
  if (sentence) head.append(el('p', 'status-sentence', sentence));

  const rows = el('ul', 'status-rows');
  rows.setAttribute('role', 'list');
  if (view.milestonesTotal) {
    rows.append(
      row(
        'Milestones',
        `${view.milestonesDone}/${view.milestonesTotal} done`,
        view.milestonesDone / view.milestonesTotal,
      ),
    );
  }
  if (!view.runningCount) rows.append(row('Running now', 'nothing', null));
  for (const job of view.jobs) {
    const value =
      job.fraction !== null
        ? `${number(job.done)}/${number(job.total)}${job.unit ? ` ${job.unit}` : ''}`
        : job.running
          ? job.where || 'running'
          : job.where
            ? `next · ${job.where}`
            : 'next';
    rows.append(row(job.label, value, job.fraction));
  }
  body.replaceChildren(head, rows);

  updated.textContent = `updated ${ago(view.heartbeat, now)}${view.stale ? ' · stale' : ''}`;
  updated.dateTime = new Date(view.heartbeat).toISOString();
  updated.title = `${pacificTime.format(view.heartbeat)} Pacific`;
}

async function fetchStatus(fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetchImpl(STATUS_URL, { cache: 'no-cache', signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default function mountStatusCard(card, { fetchImpl = fetch } = {}) {
  if (!card) return;
  const template = card.querySelector('template[data-status-template]');
  if (!template) return;
  card.append(template.content.cloneNode(true));
  const body = card.querySelector('[data-status-body]');
  body.replaceChildren(el('p', 'status-note', 'Checking status…'));
  card.dataset.state = 'loading';

  let data = null;
  const draw = () => renderStatus(card, data && summarizeStatus(data), Date.now());
  const load = async () => {
    const next = await fetchStatus(fetchImpl);
    // Keep the last good reading if a refresh fails; its age turns it stale.
    if (next && summarizeStatus(next)) data = next;
    draw();
  };
  const ready = load();
  setInterval(draw, TICK_MS);
  setInterval(() => {
    if (document.visibilityState === 'visible') load();
  }, REFRESH_MS);
  return ready;
}
