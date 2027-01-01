import '../../styles/record.css';
import { unpack } from './globe.js';
import { indexRecord, matches } from './record.js';
import { createMap, evidence } from './constellation.js';
import { quarterName, verb } from './growth.js';
import { SUBJECTS, landKey, subjectOf, mainSubject } from './subjects.js';
import { works } from './works.js';
import { play as playPicture } from './pictures.js';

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
const color = (n) => SUBJECTS[subjectOf(n)].color;
const dot = (n) => '<i style="--c:' + color(n) + '"></i>';
const date = (s) => s.replace(/^(\d{4})-([A-Za-z]+)$/, '$2 $1');
const kind = (k) =>
  ({ demonstrated: 'Demonstrated independently', encountered: 'Studied' })[k] ||
  k[0].toUpperCase() + k.slice(1);
const pretty = (s) => s.replaceAll('_', ' ');
let nodes,
  offerings,
  selection,
  entries,
  map,
  sorted,
  id,
  land = null,
  game;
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
    '</section>'
  );
}
// How hard a sentence looks: its long words and symbols, and whether it runs on.
const heavy = (s) =>
  Math.floor(s.length / 70) +
  s.split(/\s+/).filter((w) => w.length > 10 || /[^\p{Script=Latin}\d\s.,:;’'"“”()?!%+-]/u.test(w))
    .length;
// A linked idea, with the reason for the link under its name.
const tie = (n, e) =>
  '<button class="row tie" data-id="' +
  n.id +
  '">' +
  dot(n) +
  '<span>' +
  esc(n.name) +
  '<small>' +
  esc(e.rationale) +
  '</small></span></button>';
// One land: how much is on it, what came out of it, and the courses it came from.
const shortTitle = (title) =>
  courseTitle(title.replace(/^(Physics|CS|Math) \d+\w*: /i, '')).replace(
    /^writing & rhetoric \d: /i,
    '',
  );
const ideasOf = ({ entry, concept }) =>
  entries.find((e) => e.id === entry)?.concepts ?? ['concept:' + concept];
// A project opens its own page. A drawing opens the idea it shows.
function tiles(list) {
  if (!list.length) return '';
  const item = (w) => {
    const words = '<span>' + esc(w.title) + '</span>';
    if (w.draw)
      return (
        '<button data-id="concept:' +
        w.concept +
        '"><canvas data-draw="' +
        w.draw +
        '"></canvas>' +
        words +
        '</button>'
      );
    return (
      '<a href="' +
      (portfolio || '../..') +
      w.href +
      '"><i style="background-image:url(' +
      (assets ?? '../../img/') +
      w.picture +
      ');background-position-x:' +
      (w.across ?? 50) +
      '%"' +
      (w.picture.startsWith('share/') ? ' class="card"' : '') +
      '></i>' +
      words +
      '</a>'
    );
  };
  return '<ul class="works">' + list.map((w) => '<li>' + item(w) + '</li>').join('') + '</ul>';
}
const showPictures = () => {
  for (const canvas of detail.querySelectorAll('[data-draw]'))
    playPicture(canvas, canvas.dataset.draw);
};
function landView(g) {
  const subject = SUBJECTS[g],
    members = new Set(sorted.filter((n) => subjectOf(n) === g).map((n) => n.id));
  const name = subject.name.replace('\n', ' ');
  // The projects that used the most of its ideas, three at most.
  const shared = (w) => ideasOf(w).filter((k) => members.has(k)).length;
  const made = works
    .filter(shared)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, 3);
  // A course belongs to the subject most of its ideas are in, so each one counts once. How
  // many ideas a subject has would say more about the note-taking than the studying.
  const inside = (o) => [...o.members].filter((k) => members.has(k)).length;
  const courses = [...offerings.values()]
    .filter((o) => o.source !== 'research' && mainSubject(o, nodes) === g)
    .sort((a, b) => inside(b) - inside(a));
  const course = (o) =>
    '<button class="row" data-course="' +
    o.key +
    '"><span>' +
    esc(shortTitle(o.title)) +
    '</span><small>' +
    esc(o.code) +
    '</small></button>';
  detail.hidden = false;
  detail.className = 'land';
  detail.innerHTML =
    '<div class="top"><h1 tabindex="-1"><i style="--c:' +
    subject.color +
    '"></i>' +
    name +
    '</h1><span>' +
    courses.length +
    (courses.length === 1 ? ' course' : ' courses') +
    '</span><button id="dismiss" aria-label="Back to the whole planet">' +
    icon('close') +
    '</button></div>' +
    tiles(made) +
    '<div class="learned">' +
    courses.slice(0, 4).map(course).join('') +
    (courses.length > 4
      ? '<details><summary>' +
        (courses.length - 4) +
        ' more</summary>' +
        courses.slice(4).map(course).join('') +
        '</details>'
      : '') +
    '</div>';
  showPictures();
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
  materials: 'Course topic',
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
  highlightMap(null, members);
  document.title = name + ' · Concept Space';
  return true;
}
function highlightMap(key, members = null) {
  detail.classList.remove('land');
  const point = map.set(key, members);
  detail.classList.toggle('left', Boolean(point && point.x > host.clientWidth / 2));
  detail.classList.toggle('above', Boolean(point && point.y > host.clientHeight / 2));
  map.center(key);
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
  // The plainest reasons come first, and among equals the ones that reach another subject.
  // One of the three in view reaches another subject whenever there is one.
  const near = (k) => Number(subjectOf(nodes.get(k)) === subjectOf(n));
  const order = [...n.edges]
    .map(([k, es]) => [k, es[0], heavy(es[0].rationale)])
    .sort((a, b) => a[2] - b[2] || near(a[0]) - near(b[0]));
  const far = order.findIndex(([k]) => !near(k));
  if (far > 2) order.splice(2, 0, ...order.splice(far, 1));
  const links = order.map(([k, e]) => tie(nodes.get(k), e));
  const shared = [...n.together].map(([k, e]) => row(nodes.get(k), date(e.when), 'link')).join('');
  // It opens with what the idea is, in one plain sentence. Then come what I did with it and
  // why it connects to others. The exact wording waits behind a press.
  const did = n.entries.find((e) => /^(I|My)\b/.test(e.note));
  const met =
    n.offerings.find((o) => did && o.work.includes(did)) ??
    n.offerings.find((o) => o.documented.has(n.id)) ??
    n.offerings.find((o) => o.source !== 'research');
  const made = works.filter((w) => w.entry && ideasOf(w).includes(id)).slice(0, 3);
  detail.innerHTML =
    '<div class="top">' +
    dot(n) +
    '<span>' +
    esc(SUBJECTS[subjectOf(n)].name.replace('\n', ' ')) +
    '</span><button id="copy" title="Copy concept link" aria-label="Copy concept link">' +
    icon('copy') +
    '</button><button id="dismiss" aria-label="Close details">' +
    icon('close') +
    '</button></div>' +
    '<h1 tabindex="-1">' +
    esc(n.name) +
    '</h1>' +
    '<p class="plain">' +
    esc(n.plain ?? n.summary ?? '') +
    '</p>' +
    tiles(made) +
    (did ? '<p class="did">' + esc(did.note) + '</p>' : '') +
    (met
      ? '<button class="action met" data-course="' +
        met.key +
        '">' +
        esc(shortTitle(met.title)) +
        ', ' +
        date(met.when) +
        '</button>'
      : '') +
    (links.length
      ? '<section><h2>Connects to</h2>' +
        links.slice(0, 3).join('') +
        (links.length > 3
          ? '<details><summary>' +
            (links.length - 3) +
            ' more</summary>' +
            links.slice(3).join('') +
            '</details>'
          : '') +
        '</section>'
      : '') +
    (n.plain && n.summary
      ? '<details class="all"><summary>In detail</summary><p class="definition">' +
        esc(n.summary) +
        '</p></details>'
      : '') +
    (n.entries.length
      ? '<details class="all"><summary>All my work with it</summary>' +
        n.entries.map((e) => entry(e)).join('') +
        (shared ? '<h2>In the same work</h2>' + shared : '') +
        '</details>'
      : '') +
    (n.offerings.length > 1
      ? '<details class="all"><summary>All courses</summary>' +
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
        '</details>'
      : !n.offerings.length && n.courses
        ? '<section><h2>Courses</h2><p>' +
          n.courses.map((c) => esc(c.toUpperCase().replace(/^(\D+)(\d)/, '$1 $2'))).join(' · ') +
          '</p></section>'
        : '');
  $('#dismiss').onclick = () => (land === null ? go(null) : go(null, { land }));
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
// Small drawings for the guide: what costs an idea its spot, and how courses share ground.
const sketch = (label, body) =>
  '<figure><svg viewBox="0 0 72 48" aria-hidden="true">' +
  body +
  '</svg><figcaption>' +
  label +
  '</figcaption></figure>';
const line = (...p) => '<path d="M' + p.join(' ') + '"/>';
const spots = (r, ...at) =>
  at.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>').join('');
const patch = (x) => '<rect x="' + x + '" y="9" width="30" height="30" rx="9"/>';
const grid = (n, x, gap) =>
  Array.from({ length: n * n }, (_, i) => [
    x + (i % n) * gap - ((n - 1) * gap) / 2,
    24 + Math.floor(i / n) * gap - ((n - 1) * gap) / 2,
  ]);
function guide() {
  open(
    'Reading the map',
    '<p>Drag to turn the planet, scroll or pinch to zoom. Pick a land, a dot or a line to see what it is.</p>' +
      '<p>Left alone, the planet lights one idea at a time and a few it connects to. Pick any idea to see all of its connections.</p>' +
      '<p>Color is the subject. The more of my work an idea comes up in, the bigger its dot. A ring is an idea I studied but haven’t used yet.' +
      (sorted.some((n) => evidence(n).independent)
        ? ' An extra ring means I showed it on my own.</p>'
        : '</p>') +
      '<p>An AI agent has checked the reason for every connection.</p>' +
      '<h3>What decides where an idea goes</h3>' +
      '<p>Ideas trade places until the ones that connect sit close together. Then each tries spots nearby, and moves only if this total gets smaller.</p>' +
      '<div class="sum">' +
      sketch(
        'lines crossed',
        line(12, 10, 60, 38) +
          line(12, 38, 60, 10) +
          spots(4.5, [12, 10], [60, 38], [12, 38], [60, 10]),
      ) +
      '<b>+</b>' +
      sketch('line length', line(8, 24, 64, 24) + spots(4.5, [8, 24], [64, 24])) +
      '<b>+</b>' +
      sketch('crowding', spots(4.5, [31, 20], [39, 18], [35, 27], [43, 27])) +
      '</div>' +
      '<div class="fair">' +
      sketch(
        '',
        patch(3) + patch(39) + spots(3.4, ...grid(2, 18, 13)) + spots(1.9, ...grid(4, 54, 6.4)),
      ) +
      '<p>A course I wrote down in more detail gets no extra ground. So a land shows how much I studied, not how finely I noted it.</p></div>' +
      '<a href="' +
      download +
      '" download="record.json">Download graph data</a>',
  );
}
function search() {
  open(
    'Search concepts',
    '<input id="query" type="search" aria-label="Find a concept" placeholder="Concept, course or project" autocomplete="off"><div id="results"></div>',
  );
  const q = $('#query');
  q.oninput = () => {
    const exact = q.value.trim().toLowerCase();
    const list = sorted.filter((n) => matches(n, q.value));
    const named = (n) => [n.name, ...n.aliases].some((name) => name.toLowerCase() === exact);
    if (exact) list.sort((a, b) => Number(named(b)) - Number(named(a)));
    const courses = exact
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
    const lands = SUBJECTS.map((s, i) => [s, i])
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
          .map((n) => row(n, context(n)))
          .join('') || '<p>No matching concepts.</p>';
  };
  q.onkeydown = (e) => {
    if (e.key === 'Enter') $('#results button')?.click();
  };
  q.oninput();
  q.focus();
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
// The game loads the first time it's opened.
let loading;
const playing = () => document.body.classList.contains('playing');
function play(on) {
  document.body.classList.toggle('playing', on);
  if (!on) return game?.stop();
  id = selection = null;
  detail.hidden = true;
  land = null;
  map.set(null);
  document.title = 'Where does it live? · Concept Space · Joseph Bailey';
  loading ??= import('./game.js').then(({ createGame }) =>
    createGame({ nodes, map, icon, leave: () => go(null) }),
  );
  loading.then((g) => {
    game = g;
    if (playing()) game.start();
  });
}
function render() {
  const params = new URLSearchParams(snapshot ? location.hash.slice(1) : location.search);
  play(params.has('play'));
  if (params.has('play')) return;
  const parse = (k) => 'concept:' + (params.get(k) || '').replace(/^concept:/, '');
  const key = parse('c');
  id = nodes.has(key) ? key : null;
  selection = params.get('course');
  if (!id && selection && courseView(selection)) return;
  selection = null;
  const place = SUBJECTS.findIndex((s) => landKey(s) === params.get('land'));
  if (!id && place >= 0) return landView((land = place));
  if (!id) land = null;
  renderDetail();
  highlightMap(id);
  document.title = id
    ? nodes.get(id).name + ' · Concept Space · Joseph Bailey'
    : 'Concept Space: a map of what I’ve studied | Joseph Bailey';
  if (params.has('c') && !id)
    open('Concept unavailable', '<p>This concept is absent from the current record.</p>');
  else if (['index', 'timeline'].includes(params.get('view'))) browse(params.get('view'));
}
function go(key, { course, land: place = null, game } = {}) {
  dialog.close();
  const params = new URLSearchParams();
  if (course) params.set('course', course);
  if (key) params.set('c', key.slice(8));
  if (game) params.set('play', '1');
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
  const b = e.target.closest('[data-course],[data-view],[data-id],[data-link],[data-land]');
  if (!b || !nodes) return;
  const d = b.dataset;
  if (d.course) go(null, { course: d.course });
  if (d.land) go(null, { land: Number(d.land) });
  if (d.id) go(d.id);
  if (d.view) browse(d.view);
  if (d.link) showLink(d.link);
});
function restoreView() {
  if (!nodes) return;
  dialog.close();
  render();
  if (!playing())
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
$('#play').onclick = () => nodes && go(null, { game: true });
$('#find').onclick = () => nodes && search();
document.onkeydown = (e) => {
  if (dialog.open || !nodes) return;
  if (e.key === '/' && !e.target.matches('input,select')) {
    e.preventDefault();
    search();
  }
  if (e.key === 'Escape') {
    if (!$('#growth').hidden) $('#leave').click();
    else if (id && land !== null) go(null, { land });
    else if (id || selection || land !== null || playing()) go(null);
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
    const { q, pair } = beats[i];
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
  if (['c', 'course', 'view', 'play', 'land'].some((k) => params.has(k))) return;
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
  const load = async (name) => (await fetch('../data/' + name)).json();
  const [data, places] = snapshot
    ? [JSON.parse(snapshot.textContent)]
    : await Promise.all([load('record.public.json'), load('places.json').catch(() => null)]);
  if (!snapshot && data.scope !== 'public') throw Error('Expected released data');
  ({ nodes, entries, offerings } = indexRecord(data));
  unpack(nodes, places ?? data.places);
  sorted = [...nodes.values()].sort(
    (a, b) => b.entries.length - a.entries.length || a.name.localeCompare(b.name),
  );
  $('#totals').textContent =
    (snapshot ? 'Local preview · ' : '') +
    nodes.size.toLocaleString('en-US') +
    ' ideas from my courses and projects. Pick a land.';
  map = createMap(
    host,
    nodes,
    color,
    (k) => {
      // Letting go of an idea steps back to the land it was opened from.
      if (!k && id && land !== null) go(null, { land });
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
      // A line from the open idea leads to its other end, whose reason is already on the card.
      const next = a === id ? b : b === id ? a : null;
      if (next && nodes.get(id).edges.has(next)) go(next);
      else if (a === id) showLink(b, a);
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
      if (!document.body.classList.contains('playing')) go(null, { land: g });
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
