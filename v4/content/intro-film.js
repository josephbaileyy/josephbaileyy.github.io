// The short film behind "30 sec" on the homepage. Everything here is safe to edit:
// change a line or a time, and the film changes with it. There is nothing to render.
// Times are seconds into the film, which is as long as its music. The pictures are in js/film/film.js.

// Each line: when it appears, when it leaves, the words.
export const lines = {
  study: [3.06, 6.5, 'I study physics and computer science at Stanford.'],
  neutrinos: [7.46, 10.77, 'Neutrinos slip through almost everything.'],
  measure: [11.8, 14.61, 'I measure what happens when one hits an atom.'],
  agents: [14.89, 18.83, 'AI agents write and run much of the code.'],
  check: [19.29, 22.91, 'I check their work and decide what we can claim.'],
  hurdles: [23.59, 27, 'I also run the 400-meter hurdles.'],
  sax: [27.61, 29.26, 'I play jazz sax,'],
  piano: [29.68, 32.01, 'and that’s me on the piano.'],
};

// Where the scenes meet the music. The pictures keep times of their own (the ones in
// js/film/film.js); each pair here is a second of the film and the picture time that falls on it.
// Between two pairs the pictures run evenly, and past the last they keep an ordinary pace.
export const pace = [
  [0, 0],
  [6.655, 6.12], // the neutrino comes in
  [11.61, 8.7], // it hits the atom, on the high B flat
  [14.655, 12.3], // the agents
  [18.925, 16.55], // checking their work
  [23.06, 20.85], // the hurdles
  [25.11, 23.28], // takeoff
  [26.195, 24.2], // landing
  [27.25, 25.15], // the saxophone
  [29.3, 27.05], // the keyboard
  [32.345, 30.12], // the last chord
  [32.395, 30.2], // goodbye
  [33.445, 31.12], // the period lands
];

// The words picked out in color, in any line.
export const accents = { 'AI agents': '#5fd0bd' };

// What each agent's window types: short pieces of the analysis code on GitHub.
export const code = [
  [
    'def fit_reweight(mc, meas, w):',
    '    X = np.concatenate([mc, meas])',
    '    y = np.concatenate([',
    '        np.zeros(len(mc)),',
    '        np.ones(len(meas))])',
    '    clf.fit(X, y, sample_weight=w)',
    '    p = clf.predict_proba(grid)',
    '    return p / (1.0 - p)',
  ],
  [
    'def surrogate(x_hat, s, z):',
    '    lat = (s * deltas).sum(0) / 2',
    '    x = x_hat + lat',
    '    x = x * (1 + NORM * z)',
    '    return x, NORM * z * lat',
    '',
    'def errors(x_hat, x_true):',
    '    return x_hat - x_true',
  ],
  [
    'def rel_err(learned, truth):',
    '    r = learned / truth',
    '    e = np.abs(r - 1.0)',
    '    return (np.median(e),',
    '        np.percentile(e, 90))',
  ],
  [
    'def errors(x_hat, x_true, C):',
    '    sigma = np.sqrt(np.diag(C))',
    '    for k, n in enumerate(toys):',
    '        E.append(x_hat[k]',
    '            - x_true[k])',
    '    return np.stack(E)',
  ],
  [
    'def make_samples(seed, mu, sd):',
    '    rng = RandomState(seed)',
    '    mc = rng.normal(0, 1, N)',
    '    sig = rng.normal(mu, sd, N)',
    '    data = np.concatenate([',
    '        sig, bkg])',
    '    return mc, data',
  ],
];

// The sound: Joseph's voice over Joseph's own recording of the slow movement of Beethoven's
// Pathétique Sonata, bars 1 to 8. The piano alone is in ./audio/intro-film-pathetique.m4a; the
// README says how to change the voice or the piece.
export const music = './audio/intro-film-pathetique-voice.m4a';
export const notes = './audio/pathetique-notes.json';
export const lastNote = 56; // the note in brick red, where the period comes from (A flat)
