// "Where does it live?": five words, one tap each. You see a word, turn the globe and tap
// the subject you think it belongs to. A pin drops there and a line runs to its real home.
// Nothing is saved or sent.
import { easy, tricky } from '../../content/where-words.js';
import { SUBJECTS, subjectOf } from './subjects.js';

export const ROUND = 5;
const label = (g) => SUBJECTS[g].name.replace('\n', ' ');

// One easy word to start, then four that aren't, each from a different subject. Words
// from the last rounds wait until the rest have had a turn.
export function makeRound(nodes, used = new Set(), random = Math.random) {
  const ready = (list) =>
    list
      .map(([key, word, means]) => ({ id: 'concept:' + key, word, means }))
      .filter(({ id }) => nodes.has(id))
      .map((w) => ({ ...w, home: subjectOf(nodes.get(w.id)), order: random() + used.has(w.id) }))
      .sort((a, b) => a.order - b.order);
  const round = [];
  for (const [list, size] of [
    [ready(easy), 1],
    [ready(tricky), ROUND],
  ])
    for (const w of list)
      if (round.length < size && !round.some((r) => r.home === w.home)) round.push(w);
  if (round.some(({ id }) => used.has(id))) used.clear();
  for (const { id } of round) used.add(id);
  return round;
}

export function createGame({ nodes, map, icon, leave }) {
  const panel = document.querySelector('#game');
  const used = new Set();
  let round = [],
    turn = 0,
    marks = [];

  function show(title, body, state) {
    const pips = round.map(
      (_, i) => '<i class="' + (marks[i] ?? (i === turn ? 'now' : '')) + '"></i>',
    );
    panel.innerHTML =
      '<div class="top"><span class="pips" role="img" aria-label="' +
      Math.min(turn + 1, ROUND) +
      ' of ' +
      round.length +
      '">' +
      pips.join('') +
      '</span><button data-act="leave" class="leave" aria-label="Leave the game">' +
      icon('close') +
      '</button></div><div class="say" aria-live="polite">' +
      title +
      body +
      '</div>';
    panel.dataset.state = state;
    panel.hidden = false;
  }
  function start() {
    round = makeRound(nodes, used);
    turn = 0;
    marks = [];
    ask();
  }
  function ask() {
    show(
      '<p class="lead">Where does this live?</p><h1>' + round[turn].word + '</h1>',
      '<p class="how">Turn the globe and tap its subject.</p>',
      'ask',
    );
    map.ask(guess);
  }
  function guess(group) {
    const { id, word, means, home } = round[turn];
    const right = group === home;
    marks[turn] = right ? 'ok' : 'miss';
    const where = '<b style="--c:' + SUBJECTS[home].color + '">' + label(home) + '</b>';
    show(
      '<p class="lead">' + (right ? 'Yes, ' : 'It’s in ') + where + '</p><h1>' + word + '</h1>',
      '<p>' +
        means +
        '</p><button class="solid" data-act="next">' +
        (turn + 1 < round.length ? 'Next word' : 'See your score') +
        '</button>',
      right ? 'right' : 'wrong',
    );
    map.reveal(id, word, right);
    if (document.activeElement?.id !== 'chart') panel.querySelector('.solid').focus();
  }
  function end() {
    const score = marks.filter((m) => m === 'ok').length;
    show(
      '<h1>' + score + ' of ' + round.length + '</h1>',
      '<ul>' +
        round
          .map(
            ({ word, home }, i) =>
              '<li class="' +
              marks[i] +
              '"><i style="--c:' +
              SUBJECTS[home].color +
              '"></i>' +
              word +
              '<small>' +
              label(home) +
              '</small></li>',
          )
          .join('') +
        '</ul><button class="solid" data-act="start">Play again</button>',
      'end',
    );
    map.finish(round.map(({ id, word }) => [id, word]));
  }
  const acts = {
    leave,
    start,
    next() {
      turn++;
      if (turn < round.length) ask();
      else end();
    },
  };
  panel.onclick = (e) => acts[e.target.closest('button')?.dataset.act]?.();
  return {
    start,
    stop() {
      panel.hidden = true;
      map.ask(null);
    },
  };
}
