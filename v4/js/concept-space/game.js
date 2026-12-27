// The path game: two ideas come up, you say whether the connection is real, then show it.
// Linked ideas ask you to recall why. Ideas a few links apart ask you to find the way.
// Answers and kept links stay in this browser. Nothing is sent or written to the record.
import { makeRound, pairKey, remember, waysOn } from './pairs.js';

const STORE = 'concept-space-path-game';
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const links = (n) => n + (n === 1 ? ' link' : ' links');

export function createGame({ nodes, map, dot, icon, relation, open, leave }) {
  const panel = document.querySelector('#game');
  let saved = { seen: {}, kept: [] };
  try {
    saved = { ...saved, ...JSON.parse(localStorage.getItem(STORE)) };
  } catch {
    // Private windows can refuse storage. The game still plays, it just won't remember.
  }
  // A kept link has done its job once the map has it.
  saved.kept = saved.kept.filter(
    ({ a, b }) => nodes.has(a) && nodes.has(b) && !nodes.get(a).edges.has(b),
  );
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(saved));
    } catch {
      // As above.
    }
  }

  let round = [],
    turn = 0,
    results = [],
    step = 'ask',
    said = null,
    trail = [],
    opened = false,
    playing = false;
  const pair = () => round[turn];
  const name = (id) => esc(nodes.get(id).name);
  const reasons = (a, b) =>
    nodes
      .get(a)
      .edges.get(b)
      .map((e) => esc(e.rationale))
      .join(' ');

  function newRound() {
    round = makeRound(nodes, saved.seen, Date.now());
    turn = 0;
    results = [];
    ask();
  }
  function ask() {
    step = 'ask';
    said = null;
    trail = [];
    opened = false;
    show();
  }
  function finish(ok, next) {
    const { a, b, kind } = pair();
    const key = pairKey(a, b);
    results[turn] = kind === 'new' ? 'new' : ok ? 'ok' : 'miss';
    results[turn] += ok ? ' right' : '';
    saved.seen[key] = remember(saved.seen[key], ok && !opened, Date.now());
    save();
    step = next;
    show();
  }
  const isKept = () => saved.kept.some((k) => pairKey(k.a, k.b) === pairKey(pair().a, pair().b));
  function keep() {
    const { a, b, why, kind } = pair();
    if (!isKept()) saved.kept.push({ a, b, why: kind === 'new' ? why : '' });
    save();
  }

  const answer = {
    yes() {
      said = true;
      const { kind, a } = pair();
      if (kind === 'link') step = 'why';
      else if (kind === 'path') {
        step = 'trace';
        trail = [a];
      } else {
        if (kind === 'new') keep();
        return finish(kind === 'new', 'done');
      }
      show();
    },
    no() {
      said = false;
      finish(pair().kind === 'not', 'done');
    },
    check() {
      step = 'check';
      show();
    },
    knew: () => next(true),
    forgot: () => next(false),
    back() {
      trail.pop();
      show();
    },
    reveal: () => finish(false, 'done'),
    keep() {
      keep();
      show();
    },
    next: () => next(),
    again: newRound,
    kept: showKept,
    leave,
  };
  function next(ok) {
    if (ok !== undefined) finish(ok, 'check');
    turn++;
    if (turn < round.length) return ask();
    step = 'end';
    show();
  }
  // Clicks on the globe, its lines and the list of links all land here.
  function pick(id, other) {
    if (step !== 'trace') return;
    const at = trail.at(-1);
    const to = other === at || !other ? id : id === at ? other : null;
    if (!to || to === at) return;
    const been = trail.indexOf(to);
    if (been >= 0) trail.length = been + 1;
    else if (nodes.get(at).edges.has(to)) trail.push(to);
    else {
      panel.querySelector('.note').textContent = 'No direct link to ' + nodes.get(to).name + '.';
      return;
    }
    if (to === pair().b) return finish(true, 'done');
    show();
  }

  // The dot's color says where an idea sits on the globe, so it waits for the answer too.
  function idea(id) {
    const n = nodes.get(id);
    return (
      '<details class="idea"><summary>' +
      (step === 'ask' ? '<i></i>' : dot(n)) +
      '<span>' +
      name(id) +
      '</span></summary><p>' +
      esc(n.summary || 'No description yet.') +
      '</p></details>'
    );
  }
  const both = () => '<div class="both">' + idea(pair().a) + idea(pair().b) + '</div>';
  const button = (act, label, quiet = '') =>
    '<button data-act="' + act + '" class="' + (quiet || 'solid') + '">' + label + '</button>';
  const row = (...buttons) => '<div class="acts">' + buttons.join('') + '</div>';
  const last = () => (turn + 1 < round.length ? 'Next' : 'See your round');

  const steps = {
    ask: () => ['Real connection?', both() + row(button('yes', 'Real'), button('no', 'Not real'))],
    why: () => ['Linked. Why?', both() + row(button('check', 'Check my answer'))],
    check: () => [
      'Linked. Why?',
      both() +
        '<p class="because">' +
        reasons(pair().a, pair().b) +
        '</p>' +
        row(button('knew', 'Knew it'), button('forgot', 'Forgot')),
    ],
    trace() {
      const at = trail.at(-1),
        from = trail.at(-2);
      const ways = waysOn(nodes, at, pair().b, from);
      return [
        'Find the path',
        '<div class="trail">' +
          trail
            .slice(0, -1)
            .map((id) => '<em>' + name(id) + '</em>')
            .join('') +
          '<b>' +
          name(at) +
          '</b><span>' +
          name(pair().b) +
          '</span></div><p class="note" role="status">' +
          (from ? reasons(from, at) : '') +
          '</p><div class="ways">' +
          (ways
            .map(
              (id) =>
                '<button class="row" data-walk="' +
                id +
                '">' +
                dot(nodes.get(id)) +
                '<span>' +
                name(id) +
                '</span><small>' +
                esc(relation(nodes.get(at).edges.get(id)[0], at)) +
                '</small></button>',
            )
            .join('') || '<p>Dead end. Go back one.</p>') +
          '</div>' +
          row(from ? button('back', 'Back', 'quiet') : '', button('reveal', 'Show me', 'quiet')),
      ];
    },
    done() {
      const { kind, best, why } = pair();
      if (best) {
        const found = trail.at(-1) === pair().b;
        const size = best.length - 1;
        return [
          !found
            ? kind === 'link'
              ? 'They’re linked'
              : 'Connected in ' + links(size)
            : trail.length === best.length
              ? 'Shortest path, ' + links(size)
              : 'Found it in ' + (trail.length - 1),
          (found && trail.length > best.length
            ? '<p class="lead">The shortest is ' + links(size) + '.</p>'
            : '') +
            '<ol class="path">' +
            best
              .map(
                (id, i) =>
                  '<li>' +
                  dot(nodes.get(id)) +
                  '<b>' +
                  name(id) +
                  '</b>' +
                  (i < size ? '<p>' + reasons(id, best[i + 1]) + '</p>' : '') +
                  '</li>',
              )
              .join('') +
            '</ol>' +
            row(button('next', last())),
        ];
      }
      const kept = isKept();
      return [
        kind === 'new' ? 'Real, and not on the map yet' : said ? 'Not this one' : 'Right, not real',
        both() +
          '<p class="because">' +
          esc(why) +
          '</p>' +
          (kept ? '<p class="note">Kept to add later.</p>' : '') +
          row(
            button('next', last()),
            !kept && (kind === 'new' || said)
              ? button('keep', kind === 'new' ? 'Keep it' : 'I see one, keep it', 'quiet')
              : '',
          ),
      ];
    },
    end() {
      const right = results.filter((r) => r.includes('right')).length;
      return [
        right + '/' + round.length,
        '<ul class="recap">' +
          round
            .map(
              ({ a, b }, i) =>
                '<li class="' +
                results[i] +
                '"><i></i><span>' +
                name(a) +
                ' <em>and</em> ' +
                name(b) +
                '</span></li>',
            )
            .join('') +
          '</ul>' +
          (results.includes('miss')
            ? '<p class="note">The amber ones come back tomorrow.</p>'
            : '') +
          row(button('again', 'Another round')),
      ];
    },
  };

  function show() {
    const [title, body] = steps[step]();
    const place = step === 'end' ? 'Round done' : turn + 1 + '/' + round.length;
    panel.innerHTML =
      '<div class="top"><span class="pips" role="img" aria-label="' +
      place +
      '">' +
      round
        .map((_, i) => '<i class="' + (results[i] || (i === turn ? 'now' : '')) + '"></i>')
        .join('') +
      '</span>' +
      (step === 'end' && saved.kept.length
        ? button('kept', 'Kept ' + saved.kept.length, 'quiet')
        : '') +
      '<button data-act="leave" class="leave" aria-label="Leave the game">' +
      icon('close') +
      '</button></div><h1 tabindex="-1">' +
      title +
      '</h1>' +
      body;
    panel.dataset.step = step;
    panel.hidden = false;
    panel.scrollTop = 0;
    // Opening a definition means the idea needed a refresh, so the pair comes back sooner.
    // On the answer screens it's only reading.
    for (const d of panel.querySelectorAll('.idea'))
      d.ontoggle = () => (opened ||= d.open && ['ask', 'why'].includes(step));
    panel.querySelector('h1').focus({ preventScroll: true });
    draw();
  }
  function draw() {
    if (step === 'end' || step === 'ask') return map.play({ ends: [] });
    const { a, b, best } = pair();
    const state = { ends: [a, b], look: [a, b] };
    if (step === 'trace') {
      const at = trail.at(-1);
      const ways = waysOn(nodes, at, b, trail.at(-2));
      Object.assign(state, { at, trail, ways, look: [at, at, at, ...ways, b] });
    } else if (best) {
      Object.assign(state, { best, look: best });
      if (trail.at(-1) === b && trail.length > best.length) state.trail = trail;
    }
    map.play(state);
  }

  function showKept() {
    const text = saved.kept
      .map(({ a, b, why }) => [a.slice(8) + ' ↔ ' + b.slice(8), why].filter(Boolean).join(': '))
      .join('\n');
    open(
      'Links to add',
      '<ul class="kept">' +
        saved.kept
          .map(
            ({ a, b, why }, i) =>
              '<li><div><b>' +
              name(a) +
              '</b> and <b>' +
              name(b) +
              '</b>' +
              (why ? '<p>' + esc(why) + '</p>' : '') +
              '</div><button data-drop="' +
              i +
              '" aria-label="Remove">' +
              icon('close') +
              '</button></li>',
          )
          .join('') +
        '</ul>' +
        (saved.kept.length ? '<button class="solid" id="copyKept">Copy all</button>' : '') +
        '<p class="scope">Saved in this browser only.</p>',
    );
    const contents = document.querySelector('#contents');
    for (const b of contents.querySelectorAll('[data-drop]'))
      b.onclick = () => {
        saved.kept.splice(Number(b.dataset.drop), 1);
        save();
        show();
        showKept();
      };
    const copy = contents.querySelector('#copyKept');
    if (copy)
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = 'Copied';
        } catch {
          copy.outerHTML = '<textarea readonly rows="6">' + esc(text) + '</textarea>';
        }
      };
  }

  panel.onclick = (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.act) answer[b.dataset.act]();
    else if (b?.dataset.walk) pick(b.dataset.walk);
  };
  return {
    pick,
    start() {
      playing = true;
      if (round.length) show();
      else newRound();
    },
    stop() {
      if (!playing) return;
      playing = false;
      panel.hidden = true;
      map.play(null);
    },
  };
}
