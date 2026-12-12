import '../../styles/record.css';
import { indexRecord, field, matches, pathBetween } from './record.js';
import { colors, color, drawChart } from './constellation.js';

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const icons = {
  map: 'M6 8 11 5m3 2 4 8m-3 2-8-6 M7 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M16 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M21 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  index: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9.5 9a2.5 2.5 0 1 1 4 2L12 12.5v1M12 17h.01',
  path: 'M7 18h10a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h10 M7 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M22 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  shuffle: 'M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3',
  fit: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  copy: 'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 1 0 6 6l2-2',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[k] + '"/></svg>';
for (const b of document.querySelectorAll('[data-icon]'))
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon));
const snapshot = $('#snapshot');
const download = snapshot
  ? URL.createObjectURL(new Blob([snapshot.textContent], { type: 'application/json' }))
  : '../data/record.public.json';
const portfolio = snapshot ? 'https://josephrbailey.com' : '';
const atlas = snapshot ? portfolio + '/learning/space/' : 'atlas.html';
const dialog = $('dialog'),
  detail = $('#detail'),
  host = $('#chart');
const dot = (n) => '<i style="--c:' + color(n) + '"></i>';
const date = (s) => s.replace(/^(\d{4})-([A-Za-z]+)$/, '$2 $1');
const kind = (k) =>
  k === 'demonstrated' ? 'Demonstrated independently' : k[0].toUpperCase() + k.slice(1);
const pretty = (s) => s.replaceAll('_', ' ');

const courses = {
  math116: 'MATH 116',
  math120: 'MATH 120',
  physics330: 'PHYSICS 330',
  stats310a: 'STATS 310A',
};
const defaultId = 'concept:fourier_transform';
let nodes,
  entries,
  sorted,
  id,
  view,
  zoom = 1,
  offset = { x: 0, y: 0 },
  drag,
  preview;
function wave() {
  // Successive phases of a Gaussian-windowed cosine.
  const paths = Array.from({ length: 22 }, (_, i) => {
    const pts = Array.from({ length: 241 }, (_, j) => {
      const x = (j - 120) / 32;
      return (
        j * 1.5 +
        ',' +
        (55 + Math.exp(-0.27 * x * x) * Math.cos(5.6 * x - 0.17 * i) * 42).toFixed(2)
      );
    });
    return '<polyline points="' + pts.join(' ') + '" stroke-opacity="' + (0.18 + 0.027 * i) + '"/>';
  });
  return (
    '<svg class="wave" role="img" aria-label="A cosine wave under a Gaussian envelope at different phases" viewBox="0 0 360 110"><path d="M0 55H360M180 0V110"/>' +
    paths.join('') +
    '</svg>'
  );
}
function open(title, html) {
  $('#dialogTitle').textContent = title;
  $('#contents').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function row(n, extra = '', action = 'id') {
  return (
    '<button class="row" data-' +
    action +
    '="' +
    n.id +
    '">' +
    dot(n) +
    '<span>' +
    esc(n.name) +
    '</span><small>' +
    esc(extra) +
    '</small></button>'
  );
}
function entry(e, full = false) {
  return (
    '<article><div class="stamp"><b>' +
    kind(e.kind) +
    '</b> ' +
    date(e.when) +
    '</div><h3>' +
    esc(e.title) +
    '</h3><p>' +
    esc(e.note) +
    '</p>' +
    (e.url
      ? '<a class="work" target="_blank" rel="noopener" href="' +
        esc(portfolio + e.url) +
        '">' +
        icon('book') +
        'View work (PDF)</a>'
      : '') +
    (full ? e.concepts.map((k) => row(nodes.get(k))).join('') : '') +
    '</article>'
  );
}
function explain(e) {
  const patterns = {
    application: 'applies to',
    prerequisite: 'is a prerequisite for',
    used_in_proof: 'is used to prove',
    shares_structure: 'shares structure with',
    equivalent_formulation: 'is equivalent to',
    counterexample: 'gives a counterexample to',
  };
  return (
    '<section class="reason"><strong>' +
    esc(nodes.get(e.source).name) +
    ' ' +
    esc(patterns[e.type] || pretty(e.type)) +
    ' ' +
    esc(nodes.get(e.target).name) +
    '</strong><p>' +
    esc(e.rationale) +
    '</p>' +
    (e.conditions ? '<p>' + esc(e.conditions) + '</p>' : '') +
    '<small>' +
    (e.status === 'verified' ? 'Human verified' : 'Agent reviewed') +
    '</small></section>'
  );
}
function showLink(next) {
  const n = nodes.get(id),
    other = nodes.get(next);
  open('Connection', n.edges.get(next).map(explain).join('') + row(other, 'Explore'));
}
function renderDetail() {
  const n = nodes.get(id);
  detail.style.setProperty('--accent', color(n));
  const here = id === defaultId;
  const siblings = n.edges.size + n.together.size;
  $('#hint').textContent =
    siblings === 0
      ? 'No connections recorded yet'
      : siblings > (host.clientWidth < 570 ? 4 : 8)
        ? 'More links in concept details'
        : '';
  const summary = here
    ? 'The Fourier transform expresses a function in terms of its frequencies. In quantum mechanics, it connects the position and momentum descriptions of a state.'
    : n.summary;
  const linked = [...n.edges]
    .map(([k, es]) => row(nodes.get(k), pretty(es[0].type), 'link'))
    .join('');
  const shared = [...n.together].map(([k, e]) => row(nodes.get(k), date(e.when))).join('');
  detail.innerHTML =
    '<div class="topic">' +
    dot(n) +
    esc(pretty(n.domain)) +
    '<button id="copy" title="Copy concept link" aria-label="Copy concept link">' +
    icon('copy') +
    '</button></div>' +
    '<h1 tabindex="-1">' +
    esc(n.name) +
    '</h1>' +
    (here ? wave() : '') +
    '<p class="definition">' +
    esc(summary) +
    '</p>' +
    (here
      ? '<div class="formula">F(ξ) = ∫<sub>−∞</sub><sup>∞</sup> f(x) e<sup>−2πixξ</sup> dx</div>'
      : '') +
    '<section><h2>Learning record <span>' +
    n.entries.length +
    '</span></h2>' +
    (n.entries.length
      ? n.entries.map((e) => entry(e)).join('')
      : '<p>No personal evidence shared for this concept.</p>') +
    '</section>' +
    (linked
      ? '<section><h2>Connections <span>' + n.edges.size + '</span></h2>' + linked + '</section>'
      : '') +
    (shared ? '<section><h2>In the same work</h2>' + shared + '</section>' : '') +
    (n.courses
      ? '<section><h2>Course coverage</h2><p>' +
        n.courses.map((c) => esc(courses[c] || c)).join(' · ') +
        '</p><a href="' +
        atlas +
        '?c=' +
        encodeURIComponent(id.slice(8)) +
        '">Browse the 3D study atlas</a></section>'
      : '') +
    '<footer>' +
    (preview ? 'Local preview · ' : '') +
    '<button id="guide">How to read this record</button></footer>';
  $('#guide').onclick = guide;
  $('#copy').onclick = async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(location.href);
      b.textContent = 'Copied';
      setTimeout(() => (b.innerHTML = icon('copy')), 1600);
    } catch {
      open('Concept link', '<input readonly aria-label="Link" value="' + esc(location.href) + '">');
      $('dialog input').select();
    }
  };
  detail.scrollTop = 0;
}
function guide() {
  open(
    'About Concept Space',
    '<p>Joseph Bailey’s record of ideas across courses, research and independent study. Each entry describes a specific occasion. A topic can appear here solely because a course covers it.</p>' +
      '<h3>Reading the map</h3><p>Select a point to explore a subset of nearby concepts. Color shows the field. Solid lines are reviewed connections. Dashed lines join concepts from the same work. Distance has no assessment meaning. Select a connection in the side panel for its reasoning and direction.</p>' +
      '<h3>Reading the evidence</h3><p><b>Encountered</b> means a documented encounter with the topic. <b>Applied</b> records use in a task, including collaborative or guided work.</p><p><b>Demonstrated independently</b> requires an independent assessment. <b>Retained</b> requires a later transfer test. These are dated observations. Current ability may be unknown.</p>' +
      '<p>Public summaries omit private assessments. Mathematical links identify their review status. Agent reviews can be wrong.</p>' +
      '<a href="' +
      atlas +
      '">3D study atlas · November 2026 snapshot</a><p><a href="' +
      download +
      '" download="record.json">Download this view as JSON</a></p>',
  );
}
function search(path = false) {
  open(
    path ? 'Find a path' : 'Search concepts',
    (path
      ? '<p>Starting at <strong>' + esc(nodes.get(id).name) + '</strong>. Choose a destination.</p>'
      : '') +
      '<input id="query" type="search" aria-label="Find a concept" placeholder="Concept, field or project" autocomplete="off"><div id="results"></div>',
  );
  const q = $('#query');
  q.oninput = () => {
    const list = sorted.filter((n) => (!path || n.id !== id) && matches(n, q.value));
    if (!q.value)
      list.sort((a, b) => b.entries.length - a.entries.length || b.edges.size - a.edges.size);
    $('#results').innerHTML =
      list
        .slice(0, 40)
        .map((n) => row(n, field(n), path ? 'to' : 'id'))
        .join('') || '<p>No matching concepts.</p>';
  };
  q.onkeydown = (e) => {
    if (e.key === 'Enter') $('#results button')?.click();
  };
  q.oninput();
  q.focus();
}
function showPath(to) {
  const route = pathBetween(nodes, id, to);
  open(
    'Connection path',
    route.length
      ? '<p>Shortest path through reviewed links in either direction. Each explanation preserves its original direction.</p>' +
          route
            .map(
              (k, i) =>
                row(nodes.get(k), 'Explore') +
                (i + 1 < route.length ? explain(nodes.get(k).edges.get(route[i + 1])[0]) : ''),
            )
            .join('')
      : '<p>No reviewed path between ' +
          esc(nodes.get(id).name) +
          ' and ' +
          esc(nodes.get(to).name) +
          ' yet.</p>' +
          row(nodes.get(to), 'Explore'),
  );
}
function browse() {
  const pane = $('#browse'),
    timeline = view === 'timeline';
  pane.innerHTML =
    '<h1>' +
    (timeline ? 'Learning timeline' : 'Concept index') +
    '</h1><div class="filters"><input type="search" id="filter" aria-label="Filter" placeholder="Filter by name or project"><select aria-label="Field" id="field"><option value="">All fields</option>' +
    Object.keys(colors)
      .map((k) => '<option>' + k + '</option>')
      .join('') +
    '</select><select id="kind" aria-label="Evidence"><option value="">All evidence</option>' +
    ['encountered', 'applied', 'demonstrated', 'retained']
      .map((k) => '<option value="' + k + '">' + kind(k) + '</option>')
      .join('') +
    '</select></div><div id="list"></div>';
  function update() {
    const f = $('#field').value,
      k = $('#kind').value,
      q = $('#filter').value;
    const match = (n) => (!f || field(n) === f) && matches(n, q);
    const ok = (e) => !k || e.kind === k;
    const rows = timeline
      ? entries
          .filter((e) => ok(e) && e.concepts.some((key) => match(nodes.get(key))))
          .map((e) => entry(e, true))
      : sorted
          .filter((n) => match(n) && (!k || n.entries.some(ok)))
          .map((n) =>
            row(
              n,
              n.entries.length
                ? n.entries
                    .map((e) => kind(e.kind))
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .join(' · ')
                : 'Course coverage',
            ),
          );
    $('#list').innerHTML = rows.length
      ? '<p>' + rows.length + (timeline ? ' entries' : ' concepts') + '</p>' + rows.join('')
      : '<p>No matching ' + (timeline ? 'entries' : 'concepts') + '.</p>';
  }
  $('.filters').oninput = update;
  update();
  pane.scrollTop = 0;
}
function draw() {
  if (nodes && view === 'map') drawChart(host, nodes, id, esc, zoom, offset);
}
function reset() {
  zoom = 1;
  offset = { x: 0, y: 0 };
  draw();
}
function render() {
  const params = new URLSearchParams(snapshot ? location.hash.slice(1) : location.search);
  const key = 'concept:' + (params.get('c') || '').replace(/^concept:/, '');
  id = nodes.has(key) ? key : defaultId;
  view = ['index', 'timeline'].includes(params.get('view')) ? params.get('view') : 'map';
  for (const b of document.querySelectorAll('[data-view]'))
    b.setAttribute('aria-pressed', b.dataset.view === view);
  $('#map').hidden = view !== 'map';
  $('#browse').hidden = view === 'map';
  if (view !== 'map') browse();
  renderDetail();
  reset();
  document.title = nodes.get(id).name + ' · Concept Space';
  if (params.has('c') && !nodes.has(key))
    open(
      'Concept unavailable',
      '<p>This concept is absent from the current record. Showing the starting point instead.</p>',
    );
}
function go(key, mode = 'map') {
  dialog.close();
  const params = new URLSearchParams({ c: key.slice(8) });
  if (mode !== 'map') params.set('view', mode);
  history.pushState(null, '', (snapshot ? '#' : '?') + params);
  render();
  window.scrollTo(0, 0);
  if (mode === 'map') $('h1').focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-view],[data-id],[data-link],[data-to]');
  if (!b) return;
  const d = b.dataset;
  if (d.id) go(d.id);
  if (d.view) go(id, d.view);
  if (d.link) showLink(d.link);
  if (d.to) showPath(d.to);
});
window.onpopstate = () => {
  dialog.close();
  render();
};
$('#help').onclick = guide;
$('#close').onclick = () => dialog.close();
$('#find').onclick = () => search();
$('#route').onclick = () => search(true);
$('#shuffle').onclick = () => go(sorted[Math.floor(Math.random() * sorted.length)].id);
document.onkeydown = (e) => {
  if (e.key === '/' && !dialog.open && !e.target.matches('input,select')) {
    e.preventDefault();
    search();
  }
};
function scale(f) {
  zoom = Math.max(0.55, Math.min(3, zoom * f));
  draw();
}
$('#more').onclick = () => scale(1.22);
$('#less').onclick = () => scale(1 / 1.22);
$('#fit').onclick = reset;
host.onwheel = (e) => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  scale(e.deltaY > 0 ? 0.93 : 1.07);
};
host.onpointerdown = (e) => {
  if (!e.target.closest('button,[data-id]')) {
    host.setPointerCapture(e.pointerId);
    drag = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  }
};
host.onpointermove = (e) => {
  if (drag) {
    offset = { x: e.clientX - drag.x, y: e.clientY - drag.y };
    draw();
  }
};
host.onlostpointercapture = () => {
  drag = null;
};
new ResizeObserver(draw).observe(host);
async function start() {
  const data = snapshot
    ? JSON.parse(snapshot.textContent)
    : await (await fetch('../data/record.public.json')).json();
  if (!snapshot && data.scope !== 'public') throw Error('Expected released data');
  preview = data.scope === 'preview';
  ({ nodes, entries } = indexRecord(data));
  sorted = [...nodes.values()].sort((a, b) => a.name.localeCompare(b.name));
  $('#totals').textContent =
    (preview ? 'Local preview   ·   ' : '') +
    nodes.size +
    ' concepts   ·   ' +
    data.links.length +
    ' links';
  $('#key').innerHTML = Object.entries(colors)
    .map(([k, c]) => '<span><i style="--c:' + c + '"></i>' + k + '</span>')
    .join('');
  render();
}
start().catch((error) => {
  detail.textContent = 'Could not load this record. Reload to try again.';
  console.error(error);
});
