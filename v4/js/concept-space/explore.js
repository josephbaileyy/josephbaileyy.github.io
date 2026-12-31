import '../../styles/record.css';
import { indexRecord, matches, pathBetween } from './record.js';
import { createMap, embed, evidence } from './constellation.js';
import { quarterName, verb } from './growth.js';
import { SUBJECTS, landKey, subjectOf } from './subjects.js';
import { works } from './works.js';

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const icons = {
  index: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9.5 9a2.5 2.5 0 1 1 4 2L12 12.5v1M12 17h.01',
  path: 'M7 18h10a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h10 M7 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M22 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  fit: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8.5 5.5v13M15.5 5.5v13',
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
const assets = snapshot?.dataset.assets;
const dialog = $('dialog'),
  detail = $('#detail'),
  host = $('#chart');
const color = (n) => points.get(n.id).color;
const dot = (n) => '<i style="--c:' + color(n) + '"></i>';
const date = (s) => s.replace(/^(\d{4})-([A-Za-z]+)$/, '$2 $1');
const kind = (k) =>
  ({ demonstrated: 'Demonstrated independently', encountered: 'Studied' })[k] ||
  k[0].toUpperCase() + k.slice(1);
const pretty = (s) => s.replaceAll('_', ' ');
// What a linked concept is to the open one. Most links run one way, so each type has a
// label for either end: [the linked concept is the target, it is the source].
const relations = {
  prerequisite: ['builds on this', 'comes first'],
  application: ['uses this', 'used here'],
  used_in_proof: ['proved with this', 'helps prove this'],
  generalizes: ['special case', 'more general'],
  implies: ['follows from this', 'implies this'],
  equivalent_formulation: ['equivalent', 'equivalent'],
  shares_structure: ['similar', 'similar'],
};
const relation = (e, from) => relations[e.type]?.[e.source === from ? 0 : 1] ?? pretty(e.type);

let nodes,
  offerings,
  selection,
  entries,
  points,
  map,
  sorted,
  id,
  land = null,
  game,
  route = [];
const context = (n) =>
  n.entries.length
    ? [...new Set(n.entries.map((e) => kind(e.kind)))].join(' · ')
    : n.offerings.length
      ? [...new Set(n.offerings.map((o) => sources[o.source]))].join(' · ')
      : 'Course coverage';
const status = (n) =>
  [n.name, context(n), n.entries.length ? date(n.entries[0].when) : ''].filter(Boolean).join(' · ');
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
    counterexample: 'shows the limits of',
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
// One land: how much is on it, what came out of it, and the courses it came from.
const shortTitle = (title) =>
  courseTitle(title.replace(/^(Physics|CS|Math) \d+\w*: /i, '')).replace(
    /^writing & rhetoric \d: /i,
    '',
  );
function landView(g) {
  const subject = SUBJECTS[g],
    members = new Set(sorted.filter((n) => subjectOf(n) === g).map((n) => n.id));
  const name = subject.name.replace('\n', ' ');
  // The projects that used the most of its ideas, three at most.
  const shared = ({ entry, concept }) =>
    (entries.find((e) => e.id === entry)?.concepts ?? ['concept:' + concept]).filter((k) =>
      members.has(k),
    ).length;
  const made = works
    .filter(shared)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, 3);
  const courses = [...offerings.values()]
    .filter((o) => o.source !== 'research')
    .map((o) => [o, [...o.members].filter((k) => members.has(k)).length])
    .filter(([, count]) => count > 2)
    .sort((a, b) => b[1] - a[1]);
  detail.hidden = false;
  detail.className = 'land';
  detail.innerHTML =
    '<div class="top"><h1 tabindex="-1"><i style="--c:' +
    subject.color +
    '"></i>' +
    name +
    '</h1><span>' +
    members.size +
    ' ideas</span><button id="dismiss" aria-label="Back to the whole planet">' +
    icon('close') +
    '</button></div>' +
    (made.length
      ? '<ul class="works">' +
        made
          .map(
            (w) =>
              '<li><a href="' +
              (portfolio || '../..') +
              w.href +
              '"><i style="background-image:url(' +
              (assets ?? '../../img/') +
              w.picture +
              ');background-position-x:' +
              (w.across ?? 50) +
              '%"' +
              (w.picture.startsWith('share/') ? ' class="card"' : '') +
              '></i><span>' +
              esc(w.title) +
              '</span></a></li>',
          )
          .join('') +
        '</ul>'
      : '') +
    '<div class="learned">' +
    courses
      .slice(0, 4)
      .map(
        ([o]) =>
          '<button class="row" data-course="' +
          o.key +
          '"><span>' +
          esc(shortTitle(o.title)) +
          '</span><small>' +
          esc(o.code) +
          '</small></button>',
      )
      .join('') +
    '</div>';
  detail.scrollTop = 0;
  $('#dismiss').onclick = () => go(null);
  const phone = host.clientWidth <= 800;
  map.land(g, members, {
    x: phone ? 0 : -Math.min(190, host.clientWidth * 0.12),
    y: phone ? -host.clientHeight * 0.2 : 0,
  });
  document.title = name + ' · Concept Space';
}
function courseTitle(title) {
  if (title !== title.toUpperCase()) return title;
  return title.toLowerCase().replace(/\b[a-z]+\b/g, (word, i) => {
    if (['ai', 'i', 'ii', 'iii'].includes(word)) return word.toUpperCase();
    if (i && ['of', 'to', 'and', 'in', 'the', 'with', 'for'].includes(word)) return word;
    return word[0].toUpperCase() + word.slice(1);
  });
}
function showLink(next, from = id) {
  const n = nodes.get(from),
    other = nodes.get(next);
  if (n.together.has(next)) {
    const activities = n.entries.filter((e) => e.concepts.includes(next));
    open('In the same work', row(n) + row(other) + activities.map((e) => entry(e)).join(''));
    return;
  }
  open(
    'Connection',
    n.edges.get(next).map(explain).join('') +
      (from === id ? '' : row(n, 'Explore')) +
      row(other, 'Explore'),
  );
}
const sources = {
  atlas: 'Course topic',
  catalog: 'Catalog topics',
  title: 'Course title',
  research: 'Research context',
};
function quarters() {
  open(
    'Courses',
    '<div class="switch"><strong>Quarters</strong><button data-view="work">Recorded work</button></div>' +
      '<input id="courseSearch" type="search" aria-label="Filter courses" placeholder="Course, quarter or concept"><div id="courseList"></div>',
  );
  const filter = $('#courseSearch');
  function update() {
    const groups = new Map();
    const q = filter.value.toLowerCase().trim();
    for (const o of offerings.values()) {
      if (
        q &&
        ![o.code, o.key, o.title, date(o.when), o.code.replaceAll(' ', '')].some((s) =>
          s.toLowerCase().includes(q),
        ) &&
        ![...o.members].some((k) =>
          [nodes.get(k).name, ...nodes.get(k).aliases].some((s) => s.toLowerCase().includes(q)),
        )
      )
        continue;
      if (!groups.has(o.when)) groups.set(o.when, []);
      groups.get(o.when).push(o);
    }
    $('#courseList').innerHTML =
      [...groups]
        .map(
          ([when, group]) =>
            '<button class="action quarter" data-course="' +
            when +
            '">' +
            date(when) +
            ' ↗</button>' +
            group
              .map(
                (o) =>
                  '<button class="row course" data-course="' +
                  o.key +
                  '"><span>' +
                  esc(o.code) +
                  '<small>' +
                  esc(courseTitle(o.title)) +
                  '</small></span><small>' +
                  o.members.size +
                  ' topic' +
                  (o.members.size === 1 ? '' : 's') +
                  ' · ' +
                  (o.work.length
                    ? o.work.length + ' ' + (o.work.length === 1 ? 'entry' : 'entries')
                    : sources[o.source]) +
                  '</small></button>',
              )
              .join(''),
        )
        .join('') || '<p>No matching courses.</p>';
  }
  filter.oninput = update;
  update();
}
function courseView(key) {
  const o = offerings.get(key);
  const group = o ? [o] : [...offerings.values()].filter((c) => c.when === key);
  if (!group.length) return false;
  const members = new Set(group.flatMap((c) => [...c.members]));
  const documented = new Set(group.flatMap((c) => [...c.documented]));
  const name = o ? o.code : date(key);
  const rows = sorted
    .filter((n) => members.has(n.id))
    .map((n) => {
      const kinds = group.flatMap((c) =>
        c.work.filter((e) => e.concepts.includes(n.id)).map((e) => kind(e.kind)),
      );
      const label = kinds.length
        ? [...new Set(kinds)].join(' · ')
        : o
          ? sources[o.source]
          : 'Course context';
      return row(n, label);
    });
  detail.hidden = false;
  detail.innerHTML =
    '<div class="top"><button class="action" data-view="timeline">← All quarters</button><button id="dismiss" aria-label="Close details">' +
    icon('close') +
    '</button></div>' +
    '<h1 tabindex="-1">' +
    esc(name) +
    '</h1>' +
    (o
      ? '<button class="action" data-course="' +
        o.when +
        '">' +
        date(o.when) +
        '</button><p class="courseTitle">' +
        esc(courseTitle(o.title)) +
        '</p>'
      : '<div class="classLinks">' +
        group
          .map(
            (c) =>
              '<button class="action" data-course="' + c.key + '">' + esc(c.code) + '</button>',
          )
          .join('') +
        '</div>') +
    '<p class="empty">' +
    members.size +
    ' concepts · ' +
    documented.size +
    ' with recorded work here</p>' +
    (o?.source === 'catalog'
      ? '<p class="scope">The <a target="_blank" rel="noopener noreferrer" href="https://bulletin.stanford.edu/courses/' +
        o.code.toLowerCase().replaceAll(' ', '-') +
        '">Stanford catalog</a> describes the course in general. The syllabus may have differed this quarter.</p>'
      : o?.source === 'research'
        ? '<p class="scope">Research is grouped by date. Course credit for individual projects is unconfirmed.</p>'
        : '') +
    '<p class="scope">Dot size counts entries across all years.</p>' +
    rows.join('');
  detail.scrollTop = 0;
  $('#dismiss').onclick = () => go(null);
  highlightMap(null, [], members);
  document.title = name + ' · Concept Space';
  return true;
}
function highlightMap(key, trail, members = null) {
  detail.classList.remove('land');
  const point = map.set(key, trail, members);
  detail.classList.toggle('left', Boolean(point && point.x > host.clientWidth / 2));
  detail.classList.toggle('above', Boolean(point && point.y > host.clientHeight / 2));
  if (!detail.hidden)
    detail
      .querySelector('h1')
      .insertAdjacentHTML('afterend', '<div id="locationHint" role="status"></div>');
}
function renderDetail() {
  detail.hidden = !id;
  if (!id) {
    detail.replaceChildren();
    return;
  }
  const n = nodes.get(id);
  const links = [...n.edges]
    .map(([k, es]) => row(nodes.get(k), relation(es[0], id), 'link'))
    .join('');
  const shared = [...n.together].map(([k, e]) => row(nodes.get(k), date(e.when), 'link')).join('');
  const trail = route.length
    ? '<section><h2>Path · ' +
      (route.length - 1) +
      (route.length === 2 ? ' link</h2>' : ' links</h2>') +
      route
        .map(
          (k, i) =>
            row(nodes.get(k)) +
            (i + 1 < route.length
              ? '<details><summary>Why they connect</summary>' +
                nodes
                  .get(k)
                  .edges.get(route[i + 1])
                  .map(explain)
                  .join('') +
                '</details>'
              : ''),
        )
        .join('') +
      '<button class="action" data-id="' +
      id +
      '">Clear path</button></section>'
    : '';
  detail.innerHTML =
    '<div class="top">' +
    dot(n) +
    '<span>' +
    esc(pretty(n.domain)) +
    '</span><button id="copy" title="Copy concept link" aria-label="Copy concept link">' +
    icon('copy') +
    '</button><button id="dismiss" aria-label="Close details">' +
    icon('close') +
    '</button></div>' +
    '<h1 tabindex="-1">' +
    esc(n.name) +
    '</h1>' +
    (n.summary ? '<p class="definition">' + esc(n.summary) + '</p>' : '') +
    (trail ||
      (n.edges.size
        ? '<button class="action" id="route">' + icon('path') + 'Find a path</button>'
        : '')) +
    (n.entries.length
      ? '<section><h2>Recorded work</h2>' + n.entries.map((e) => entry(e)).join('') + '</section>'
      : '') +
    (links ? '<section><h2>Connections · ' + n.edges.size + '</h2>' + links + '</section>' : '') +
    (shared ? '<section><h2>In the same work</h2>' + shared + '</section>' : '') +
    (n.offerings.length
      ? '<section><h2>Course history</h2>' +
        n.offerings
          .map(
            (o) =>
              '<button class="row" data-course="' +
              o.key +
              '"><span>' +
              esc(o.code) +
              ' · ' +
              date(o.when) +
              '</span><small>' +
              (o.documented.has(n.id) ? 'Recorded work' : sources[o.source]) +
              '</small></button>',
          )
          .join('') +
        '</section>'
      : n.courses
        ? '<section><h2>Course history</h2><p>' +
          n.courses.map((c) => esc(c.toUpperCase().replace(/^(\D+)(\d)/, '$1 $2'))).join(' · ') +
          '</p></section>'
        : '');
  $('#dismiss').onclick = () => (land === null ? go(null) : go(null, null, null, false, land));
  if ($('#route')) $('#route').onclick = () => search(true);
  if (snapshot) $('#copy').hidden = true;
  else
    $('#copy').onclick = async (e) => {
      const b = e.currentTarget;
      try {
        await navigator.clipboard.writeText(location.href);
        b.textContent = 'Copied';
        setTimeout(() => (b.innerHTML = icon('copy')), 1600);
      } catch {
        open(
          'Concept link',
          '<input readonly aria-label="Link" value="' + esc(location.href) + '">',
        );
        $('dialog input').select();
      }
    };
  detail.scrollTop = 0;
}
function guide() {
  open(
    'Reading the map',
    '<p>Pick a land to see what I made and learned there. Pick a dot to see one idea.</p>' +
      '<p>The more of my work an idea comes up in, the bigger its dot.</p>' +
      '<p>Color is the subject. Each stretch of land is a place where ideas from one subject hold together.</p>' +
      '<p>A ring is an idea I studied but haven’t used in a project or exercise. A bigger filled dot is one I have used. The smallest dots are topics from my courses.' +
      (sorted.some((n) => evidence(n).independent)
        ? ' An extra ring means I showed it on my own.</p>'
        : '</p>') +
      '<p>Drag to rotate. Scroll or pinch to zoom. Select a line to see why two ideas connect.</p>' +
      '<a href="' +
      download +
      '" download="record.json">Download graph data</a>',
  );
}
function search(path = false) {
  open(
    path ? 'Find a path' : 'Search concepts',
    (path ? '<p>Starting at <strong>' + esc(nodes.get(id).name) + '</strong></p>' : '') +
      '<input id="query" type="search" aria-label="Find a concept" placeholder="Concept, course or project" autocomplete="off"><div id="results"></div>',
  );
  const q = $('#query');
  q.oninput = () => {
    const exact = q.value.trim().toLowerCase();
    const list = sorted.filter((n) => (!path || n.id !== id) && matches(n, q.value));
    const named = (n) => [n.name, ...n.aliases].some((name) => name.toLowerCase() === exact);
    if (exact) list.sort((a, b) => Number(named(b)) - Number(named(a)));
    const courses =
      !path && exact
        ? [...offerings.values()]
            .filter((o) => o.code.toLowerCase().replaceAll(' ', '') === exact.replaceAll(' ', ''))
            .map(
              (o) =>
                '<button class="row" data-course="' +
                o.key +
                '"><span>' +
                esc(o.code) +
                ' · ' +
                date(o.when) +
                '</span><small>Show course</small></button>',
            )
            .join('')
        : '';
    // Subjects come first, so typing "physics" offers the land and not only its ideas.
    const lands = path
      ? ''
      : SUBJECTS.map((s, i) => [s, i])
          .filter(([s]) => s.name.replace('\n', ' ').toLowerCase().includes(exact))
          .map(
            ([s, i]) =>
              '<button class="row" data-land="' +
              i +
              '"><i style="--c:' +
              s.color +
              '"></i><span>' +
              esc(s.name.replace('\n', ' ')) +
              '</span><small>Subject</small></button>',
          )
          .join('');
    $('#results').innerHTML =
      lands +
        courses +
        list
          .slice(0, 40)
          .map((n) => row(n, context(n), path ? 'to' : 'id'))
          .join('') || '<p>No matching concepts.</p>';
  };
  q.onkeydown = (e) => {
    if (e.key === 'Enter') $('#results button')?.click();
  };
  q.oninput();
  q.focus();
}
function showPath(to) {
  if (pathBetween(nodes, id, to).length) go(id, to);
  else
    open(
      'No reviewed path',
      '<p>There’s no reviewed route between ' +
        esc(nodes.get(id).name) +
        ' and ' +
        esc(nodes.get(to).name) +
        ' in this record yet.</p>' +
        row(nodes.get(to), 'Explore'),
    );
}
function browse(view) {
  if (view === 'timeline' && offerings.size) return quarters();
  const timeline = view !== 'index';
  open(
    timeline ? 'Courses' : 'Concept index',
    (timeline && offerings.size
      ? '<div class="switch"><button data-view="timeline">Quarters</button><strong>Recorded work</strong></div>'
      : '') +
      '<div class="filters"><input type="search" id="filter" aria-label="Filter" placeholder="Concept or project"><select id="kind" aria-label="Evidence"><option value="">All evidence</option>' +
      ['encountered', 'applied', 'demonstrated', 'retained']
        .map((k) => '<option value="' + k + '">' + kind(k) + '</option>')
        .join('') +
      '</select></div><div id="list"></div>',
  );
  function update() {
    const k = $('#kind').value,
      q = $('#filter').value;
    const ok = (e) => !k || e.kind === k;
    const rows = timeline
      ? entries
          .filter((e) => ok(e) && e.concepts.some((key) => matches(nodes.get(key), q)))
          .map((e) => entry(e, true))
      : sorted
          .filter((n) => matches(n, q) && (!k || n.entries.some(ok)))
          .map((n) =>
            row(n, (n.entries.length > 1 ? n.entries.length + ' entries · ' : '') + context(n)),
          );
    $('#list').innerHTML = rows.length
      ? '<p>' +
        rows.length +
        (timeline
          ? rows.length === 1
            ? ' entry'
            : ' entries'
          : rows.length === 1
            ? ' concept'
            : ' concepts · most recorded first') +
        '</p>' +
        rows.join('')
      : '<p>No matching ' + (timeline ? 'entries' : 'concepts') + '.</p>';
  }
  $('.filters').oninput = update;
  update();
}
// The game loads the first time it's opened, and keeps its place if you leave it.
let loading;
function play(on) {
  document.body.classList.toggle('playing', on);
  if (!on) return game?.stop();
  id = selection = null;
  route = [];
  detail.hidden = true;
  land = null;
  map.set(null);
  document.title = 'Path game · Concept Space · Joseph Bailey';
  loading ??= import('./game.js').then(({ createGame }) =>
    createGame({ nodes, map, dot, icon, relation, open, leave: () => go(null) }),
  );
  loading.then((g) => {
    game = g;
    if (document.body.classList.contains('playing')) game.start();
  });
}
function render() {
  const params = new URLSearchParams(snapshot ? location.hash.slice(1) : location.search);
  play(params.has('play'));
  if (params.has('play')) return;
  const parse = (k) => 'concept:' + (params.get(k) || '').replace(/^concept:/, '');
  const key = parse('c'),
    to = parse('to');
  id = nodes.has(key) ? key : null;
  route = id && nodes.has(to) && to !== id ? pathBetween(nodes, id, to) : [];
  selection = params.get('course');
  if (!id && selection && courseView(selection)) return;
  selection = null;
  const place = SUBJECTS.findIndex((s) => landKey(s) === params.get('land'));
  if (!id && place >= 0) return landView((land = place));
  if (!id) land = null;
  renderDetail();
  highlightMap(id, route);
  document.title = id
    ? nodes.get(id).name + ' · Concept Space · Joseph Bailey'
    : 'Concept Space: a map of what I’ve studied | Joseph Bailey';
  if (params.has('c') && !id)
    open('Concept unavailable', '<p>This concept is absent from the current record.</p>');
  else if (params.has('to') && !route.length)
    open('No reviewed path', '<p>This path is unavailable.</p>');
  else if (['index', 'timeline'].includes(params.get('view'))) browse(params.get('view'));
}
function go(key, to = null, course = null, playing = false, place = null) {
  dialog.close();
  const params = new URLSearchParams();
  if (course) params.set('course', course);
  if (key) params.set('c', key.slice(8));
  if (to) params.set('to', to.slice(8));
  if (playing) params.set('play', '1');
  if (place !== null) params.set('land', landKey(SUBJECTS[place]));
  // Standalone files can have opaque origins, which restrict pushState.
  if (snapshot) {
    if (location.hash.slice(1) !== params.toString()) {
      location.hash = params.toString();
      return;
    }
  } else history.pushState(null, '', location.pathname + (String(params) && '?' + params));
  restoreView();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest(
    '[data-course],[data-view],[data-id],[data-link],[data-to],[data-land]',
  );
  if (!b || !nodes) return;
  const d = b.dataset;
  if (d.course) go(null, null, d.course);
  if (d.land) go(null, null, null, false, Number(d.land));
  if (d.id) go(d.id);
  if (d.view) browse(d.view);
  if (d.link) showLink(d.link);
  if (d.to) showPath(d.to);
});
function restoreView() {
  if (!nodes) return;
  dialog.close();
  render();
  if (!document.body.classList.contains('playing'))
    (id || selection || land !== null ? $('#detail h1') : host).focus({ preventScroll: true });
}
window.addEventListener(snapshot ? 'hashchange' : 'popstate', restoreView);
$('#help').onclick = guide;
$('#watch').onclick = () => nodes && watch();
$('#close').onclick = () => dialog.close();
// A press that starts and ends outside the window closes it.
const outside = (e) => {
  if (e.target !== dialog) return false;
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
};
let pressedOutside = false;
dialog.onpointerdown = (e) => (pressedOutside = outside(e));
dialog.onclick = (e) => {
  if (pressedOutside && outside(e)) dialog.close();
};
$('#play').onclick = () => nodes && go(null, null, null, true);
$('#find').onclick = () => nodes && search();
document.onkeydown = (e) => {
  if (dialog.open || !nodes) return;
  if (e.key === '/' && !e.target.matches('input,select')) {
    e.preventDefault();
    search();
  }
  if (e.key === 'Escape') {
    if (!$('#growth').hidden) $('#leave').click();
    else if (id && land !== null) go(null, null, null, false, land);
    else if (id || selection || land !== null || document.body.classList.contains('playing'))
      go(null);
  }
};
// Replay the record quarter by quarter, with one plain line about what each builds on.
// On a first visit it plays by itself and any touch, click, scroll or key ends it. From
// the timeline it comes with pause and a slider.
function watch(auto = false) {
  if (id || selection || land !== null) {
    // A standalone file clears the selection a moment later, through its hash.
    if (snapshot) window.addEventListener('hashchange', () => watch(), { once: true });
    go(null);
    if (snapshot) return;
  }
  const panel = $('#growth'),
    when = $('#when'),
    pause = $('#pause');
  const name = (key) => '<b>' + dot(nodes.get(key)) + esc(nodes.get(key).name) + '</b>';
  let shown = null,
    replay = null;
  function tell(t, i) {
    const { beats, trace, settle } = replay.plan;
    const tracing = trace && t >= trace.start;
    when.value = t;
    when.style.setProperty('--played', (100 * t) / replay.plan.total + '%');
    panel.classList.toggle('leaving', t >= settle);
    if (shown === (tracing ? 'trace' : i)) return;
    shown = tracing ? 'trace' : i;
    const { q, pair, fine } = beats[i];
    const named = quarterName(q);
    $('.when h2').textContent = tracing
      ? nodes.get(trace.id).name
      : auto
        ? named.split(' ')[1]
        : named;
    $('.when .line').innerHTML = tracing
      ? 'rests on ' + (trace.depth.size - 1) + ' other ideas, back to ' + trace.name
      : pair && !auto
        ? name(pair[0]) +
          ' ' +
          verb(nodes.get(pair[0]).edges.get(pair[1])[0], pair[0]) +
          ' ' +
          name(pair[1])
        : '';
    $('.when .scope').hidden = tracing || !fine.size;
    when.setAttribute(
      'aria-valuetext',
      tracing ? 'What the last quarter rests on' : quarterName(q),
    );
  }
  function playing(on) {
    pause.innerHTML = icon(on ? 'pause' : 'play');
    pause.setAttribute('aria-label', on ? 'Pause' : 'Play');
  }
  const interrupt = (e) => {
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) replay.stop();
  };
  const signals = ['pointerdown', 'keydown', 'wheel'];
  replay = map.grow(
    (t, i) => replay && tell(t, i),
    () => {
      for (const s of signals) document.removeEventListener(s, interrupt, true);
      panel.hidden = true;
      $('main').classList.remove('growing');
      if (panel.contains(document.activeElement)) host.focus({ preventScroll: true });
    },
    auto ? 10 : 0,
  );
  if (!replay) return;
  const { beats, trace, total } = replay.plan;
  when.max = total;
  // A tick for each quarter, and the year under the first one that falls in it.
  let year = null;
  $('.years').innerHTML = beats
    .map((b) => {
      const y = quarterName(b.q).split(' ')[1];
      const label = y === year ? '' : y;
      year = y;
      return '<i style="left:' + (100 * b.start) / total + '%"><span>' + label + '</span></i>';
    })
    .join('');
  panel.hidden = false;
  panel.classList.toggle('auto', auto);
  $('main').classList.add('growing');
  $('#leave').innerHTML = auto ? 'Skip' : icon('close');
  $('#leave').ariaLabel = auto ? 'Skip to the full map' : 'Back to the full map';
  $('.when .scope').textContent = auto
    ? 'Autumn 2026 is recorded in finer detail'
    : 'Recorded in finer detail than earlier quarters';
  if (auto) for (const s of signals) document.addEventListener(s, interrupt, true);
  playing(true);
  pause.onclick = () => {
    replay.play(!replay.playing);
    playing(replay.playing);
  };
  when.oninput = () => replay.seek(Number(when.value));
  // Arrow keys step a quarter at a time.
  when.onkeydown = (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const stops = [...beats, ...(trace ? [trace] : [])].map((b) => b.start + 0.01);
    const at = stops.filter((s) => s <= replay.time).length - 1;
    replay.seek(stops[Math.max(0, Math.min(stops.length - 1, at + step))]);
  };
  $('#leave').onclick = () => replay.stop();
  tell(replay.time, 0);
  if (!auto) pause.focus({ preventScroll: true });
}
// Play it once for someone who opens the map itself, not a link to something in it.
function welcome() {
  const params = new URLSearchParams(snapshot ? location.hash.slice(1) : location.search);
  if (['c', 'to', 'course', 'view', 'play', 'land'].some((k) => params.has(k))) return;
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true) return;
  const key = 'concept-space-grown';
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch {
    // Without storage it can't tell a first visit from a tenth, so it stays still.
    return;
  }
  const signals = ['pointerdown', 'keydown', 'wheel'];
  const cancel = () => {
    clearTimeout(wait);
    for (const s of signals) document.removeEventListener(s, cancel, true);
  };
  const wait = setTimeout(() => {
    cancel();
    watch(true);
  }, 0);
  for (const s of signals) document.addEventListener(s, cancel, true);
}
async function start() {
  const data = snapshot
    ? JSON.parse(snapshot.textContent)
    : await (await fetch('../data/record.public.json')).json();
  if (!snapshot && data.scope !== 'public') throw Error('Expected released data');
  ({ nodes, entries, offerings } = indexRecord(data));
  sorted = [...nodes.values()].sort(
    (a, b) => b.entries.length - a.entries.length || a.name.localeCompare(b.name),
  );
  points = embed(nodes);
  $('#totals').textContent =
    (snapshot ? 'Local preview · ' : '') +
    nodes.size +
    ' ideas from my courses and projects. Pick a land.';
  // The map colors by subject, not by place.
  for (const [k, p] of points) p.color = SUBJECTS[subjectOf(nodes.get(k))].color;
  map = createMap(
    host,
    nodes,
    points,
    (k) => {
      if (document.body.classList.contains('playing')) return game?.pick(k);
      // Letting go of an idea steps back to the land it was opened from.
      if (!k && id && land !== null) go(null, null, null, false, land);
      else if (k || id || selection || land !== null) go(k);
    },
    (k) => {
      $('#hint').textContent = Array.isArray(k)
        ? k.map((key) => nodes.get(key).name).join(' ↔ ')
        : k
          ? status(nodes.get(k))
          : '';
    },
    (a, b) => {
      if (document.body.classList.contains('playing')) return game?.pick(a, b);
      if (a === id) showLink(b, a);
      else showLink(a, b);
    },
    (text) => {
      const hint = $('#locationHint');
      if (hint && hint.textContent !== text) hint.textContent = text;
    },
    () => {
      if (detail.hidden) return null;
      const box = detail.getBoundingClientRect(),
        map = host.getBoundingClientRect();
      return {
        l: box.left - map.left,
        r: box.right - map.left,
        t: box.top - map.top,
        b: box.bottom - map.top,
      };
    },
    (g) => {
      if (!document.body.classList.contains('playing')) go(null, null, null, false, g);
    },
  );
  $('#more').onclick = () => map.scale(1.35);
  $('#less').onclick = () => map.scale(1 / 1.35);
  $('#fit').onclick = () => map.home();
  render();
  welcome();
}
start().catch((error) => {
  $('#totals').textContent = 'Could not load this record. Reload to try again.';
  console.error(error);
});
