// Plays the research cards' animations one at a time.
//
// Each figure plays once, the first time at least half of it is in view. When two are in
// view, the upper one goes first and the other waits, then starts by itself. Pointing at
// a waiting figure, or pressing its replay button, gives it the next turn at once; the
// one it interrupts holds still, then picks up where it stopped. A figure that is
// scrolled away gives up its turn the same way.

import { replayButton } from './replay-button.js';

const HALF = 0.5; // share of a figure that must be in view for it to start
const BREATH = 500; // ms between one figure's end and the next one's start
const DWELL = 150; // ms the pointer rests on a figure before it counts as pointing at it
const LONGEST_STEP = 100; // ms a figure may advance in one frame, so a stall never skips ahead

// Whose turn it is. `acts` are in page order; each has `ready` (loaded, and not yet played
// through) and `share` (how much of it is in view).
export function pickTurn(acts, current, asked) {
  const waiting = acts.filter((act) => act.ready && act.share > 0);
  if (waiting.includes(asked)) return asked;
  const inView = waiting.filter((act) => act.share >= HALF);
  if (inView.includes(current)) return current;
  if (inView.length) return inView[0];
  return waiting.includes(current) ? current : null;
}

const acts = [];
let current = null;
let asked = null;
let breath = 0;
let raf = 0;
let last = 0;
let observer;

function tick(now) {
  if (!current) {
    raf = 0;
    return;
  }
  const step = Math.min(LONGEST_STEP, last ? now - last : 0);
  last = now;
  advance(current, step);
  raf = requestAnimationFrame(tick);
}

function choose() {
  if (breath && !asked) return;
  clearTimeout(breath);
  breath = 0;
  const next = pickTurn(acts, current, asked);
  if (next !== asked) asked = null;
  if (next !== current) last = 0;
  current = next;
  if (current && !raf) raf = requestAnimationFrame(tick);
  if (!current) return;
  // A figure that comes into view on someone else's turn may show a fuller picture meanwhile.
  acts.forEach((act) => {
    if (act === current || act.begun || !act.share || !act.figure.wait || !act.fresh) return;
    act.fresh = false;
    act.figure.wait();
  });
}

function ask(act) {
  asked = act;
  choose();
}

function advance(act, step) {
  const { figure, button } = act;
  if (!act.begun) {
    act.begun = true;
    if (!act.fresh) figure.reset();
    act.fresh = false;
    act.clock = figure.begin?.() ?? 0;
    button.classList.add('is-playing');
  }
  act.clock += step;
  if (act.clock < figure.end) {
    figure.frame(act.clock);
    return;
  }
  settle(act);
  (figure.beside ?? act.node).after(button);
  breath = setTimeout(() => {
    breath = 0;
    choose();
  }, BREATH);
}

// Leaves a figure as its still picture, with its turn over.
function settle(act) {
  act.figure.finish();
  act.button.classList.remove('is-playing');
  act.begun = false;
  act.fresh = false;
  act.ready = false;
  if (current === act) current = null;
  if (asked === act) asked = null;
}

function watch(act) {
  observer ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const seen = acts.find(({ node }) => node === entry.target);
        if (!seen) return;
        seen.share = entry.isIntersecting ? Math.max(entry.intersectionRatio, 0.01) : 0;
        if (seen.share >= HALF) seen.prepare();
      });
      choose();
    },
    { threshold: [0, HALF] },
  );
  observer.observe(act.node);
}

// `figure` draws one animation in `node`:
//   reset()   sets up its first frame
//   begin()   optional; called as it starts, and returns the clock to start from
//   frame(ms) draws one moment
//   finish()  puts back the still picture
//   end       the clock at which it is over; may change while it plays
//   load()    optional; a promise to wait for before its first turn
//   wait()    optional; what to show if it comes into view on another figure's turn
//   beside    optional; what the replay button goes after, for a figure inside a link
export function mountFigureTurn(node, name, figure) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!node || !('IntersectionObserver' in window) || reduce?.matches) return { destroy() {} };

  const button = replayButton(name);
  const act = { node, figure, button, ready: false, share: 0, begun: false, fresh: true };
  let prepared;
  act.prepare = () => {
    prepared ??= Promise.resolve(figure.load?.()).then(() => {
      if (!acts.includes(act)) return;
      act.ready = true;
      choose();
    });
  };
  figure.reset();
  acts.push(act);
  acts.sort((a, b) =>
    a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );

  button.addEventListener('click', () => {
    if (act.begun) return;
    act.ready = true;
    ask(act);
  });

  // Scrolling a figure under a resting mouse also sends pointer events, with no movement.
  const frame = node.parentElement;
  let dwell = 0;
  const leave = () => {
    clearTimeout(dwell);
    dwell = 0;
  };
  const point = (event) => {
    if (event.pointerType !== 'mouse' || !(event.movementX || event.movementY)) return;
    if (dwell || !act.ready || act === current) return;
    dwell = setTimeout(() => {
      dwell = 0;
      if (act.ready && act !== current) ask(act);
    }, DWELL);
  };
  frame.addEventListener('pointermove', point, { passive: true });
  frame.addEventListener('pointerleave', leave);

  const destroy = () => {
    if (!acts.includes(act)) return;
    acts.splice(acts.indexOf(act), 1);
    observer.unobserve(node);
    reduce?.removeEventListener?.('change', onReduce);
    frame.removeEventListener('pointermove', point);
    frame.removeEventListener('pointerleave', leave);
    leave();
    settle(act);
    button.remove();
    choose();
  };
  const onReduce = (event) => {
    if (event.matches) destroy();
  };
  reduce?.addEventListener?.('change', onReduce);
  watch(act);
  return { destroy };
}
