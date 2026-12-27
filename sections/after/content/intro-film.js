// The 30-second film behind "30 sec" on the homepage. Everything here is safe to edit:
// change a line or a time, and the film changes with it. There is nothing to render.
// Times are seconds into the film. The pictures are in js/film/film.js.

// Each line: when it appears, when it leaves, the words.
export const lines = {
  study: [2.83, 6.4, 'I study physics and computer science at Stanford.'],
  neutrinos: [6.55, 8.45, 'Neutrinos slip through almost everything.'],
  measure: [8.95, 12.0, 'I measure what happens when one hits an atom.'],
  agents: [12.55, 16.35, 'AI agents write and run much of the code.'],
  check: [16.95, 20.7, 'I check their work and decide what we can claim.'],
  hurdles: [21.5, 25.0, 'I also run the 400-meter hurdles.'],
  sax: [25.5, 26.95, 'I play jazz sax,'],
  piano: [27.45, 30.05, 'and that’s me on the piano.'],
};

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

// The sound: Joseph's voice over the start of his own recording of Bach's Fugue in C minor.
// The piano alone is in ./audio/intro-film.m4a; the README says how to change the voice.
export const music = './audio/intro-film-voice.m4a';
export const notes = './audio/fugue-notes.json';
