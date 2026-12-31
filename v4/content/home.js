import { education } from './education.js';
import { renderCourseAtlas } from './course-atlas.js';
import { conceptPreviewCard } from './concept-preview.js';
import { experience } from './experience.js';
import { handwrite, handwritingDefs } from './jo-hand.js';
import { instagram } from './instagram.js';
import { renderNow } from './now.js';

// The "What I'm Currently Doing" checklist is hidden for now. Set to true to bring it back.
const showNow = false;
import { profile } from './profile.js';
import { personal } from './personal.js';
import { projects } from './projects.js';
import { research } from './research.js';
import { amcvnFolded } from './amcvn-figure.js';
import { higgsEvent } from './higgs-event.js';
import { glancePanel, lengthPicker, middleScript, openingScript, typedHeading } from './opening.js';
import { ligoDiagram, x17Schematic } from './research-figures.js';
import { camerasFigure, cupcakeFigure, guessFigure, limitFigure } from './project-figures.js';

export const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[character],
  );

function link({ href, label, live }) {
  const external = /^https?:/.test(href) || /\.pdf$/.test(href);
  return `<a href="${escape(href)}"${live ? ' class="observatory-link"' : ''}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(label)}</a>`;
}

// A card's title opens its main evidence, the target people reach for first.
function titleLink(text, target) {
  if (!target) return escape(text);
  const external = /^https?:/.test(target.href) || /\.pdf$/.test(target.href);
  return `<a class="title-link" href="${escape(target.href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(text)}</a>`;
}

// A sentence that may name something worth opening: [DUNE](https://…) becomes a link.
export function prose(text) {
  return String(text)
    .split(/(\[[^\]]+\]\([^)\s]+\))/)
    .map((part) => {
      const [, label, href] = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? [];
      return href ? link({ href, label }) : escape(part);
    })
    .join('');
}

function points(items = []) {
  return items.length
    ? `<ul class="entry-points">${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`
    : '';
}

function links(items) {
  return `<ul class="evidence-links">${items.map((item) => `<li>${link(item)}</li>`).join('')}</ul>`;
}

const lead = {
  title: 'Measuring how neutrinos hit atoms',
  brief:
    'Neutrinos slip through almost everything, so big experiments like [DUNE](https://lbnf-dune.fnal.gov/) (Deep Underground Neutrino Experiment) need to know what happens when one does hit an atom. I measure that with data from Fermilab’s [MINERvA](https://minerva.fnal.gov/) detector. The detector blurs each collision, so I use OmniFold, a machine-learning unfolding method, to estimate what really happened across 4.1 million of them.',
  meta: 'Advised by Prof. Benjamin Nachman · presented to the MINERvA collaboration · analysis note in preparation',
};

// What the cross section means: an area that stands for the chance of a hit. Neutrinos that
// meet it scatter, each at its own angle. Small enough to sit beside the number, it shows the
// idea and not the value, so it stays right when the result changes. The label says the same
// in words, so screen readers skip the drawing.
const crossSectionFigure = `<svg class="cross-section" viewBox="0 0 116 48" aria-hidden="true"><path d="M0 15H56M0 24H56M0 33H56" class="arriving"/><path d="M56 15 95 3M56 24l44-3M56 33l39 11" class="scattered"/><path d="m88 1 7 2-5 6M94 17l6 4-6 4M91 38l4 6-7 2" class="scattered"/><ellipse cx="56" cy="24" rx="6" ry="15" class="target"/></svg>`;

// One real figure per project. The cards for earlier research are a title, a figure and a
// description in Joseph's own words.
export const researchVisuals = {
  'minerva-omnifold': {
    stats: [
      {
        // 182 of the 205 muon momentum bins, for the five-variable result (vp-bins10 in the
        // note). It leads because it checks the shape: the unfolding demo shows how a total can
        // match while the shape is wrong.
        value: '88.8%',
        label: 'of 205 results are within 10% of MINERvA’s published ones',
      },
      {
        // The same result, added up over the other three variables: 3.066e-38 in the analysis
        // note of December 27, 2026, against 3.039e-38 published. The ratio is 1.009.
        value: '3.07 × 10<sup>−38</sup> cm²',
        figure: crossSectionFigure,
        label:
          'cross section: the area that stands for a neutrino’s chance of a hit, 1% above MINERvA’s published total',
      },
      {
        // Two muon momentum components, available energy, three-momentum transfer and
        // hadronic invariant mass. The published result has the first two.
        value: '5 variables',
        label: 'measured together, in progress. MINERvA’s result has 2',
      },
    ],
  },
  'x17-bump-hunting': {
    title: 'Searching for the hypothetical X17 particle',
    // The mass is 17 MeV against the electron's 0.511 MeV.
    description:
      'Some experiments see hints of a new particle about 33 times as heavy as an electron. For Jefferson Lab’s X17 search, used Gaussian process regression to find a fake signal hidden in simulated data at 17 MeV.',
    figure: {
      svg: x17Schematic,
      caption:
        'Simulated data, not a measurement: the method learns the smooth background from the data itself, and the test signal added at 17 MeV stands above it as a small bump.',
    },
  },
  'collider-ml-slac': {
    title: 'Cutting the clutter at a Higgs factory',
    description:
      'At SLAC, simulated 1.5 million collisions at a proposed collider, and investigated methods for removing background collisions to make a cleaner measurement of the Higgs boson. With Tim Barklow and Prof. Ariel Schwartzman.',
    figure: {
      svg: higgsEvent,
      caption:
        'A drawing of one event. The background collisions (pileup) happen along the beam and mostly send particles forward, so cutting |cos θ| > 0.8 removes many of those particles and keeps the Higgs jets.',
    },
  },
  'am-cvn-photometry': {
    title: 'Measuring AM CVn, an ultra-compact binary star system',
    description:
      'In a single night of observation, we took 140 images and verified AM CVn’s known ultra-short 17.5-minute brightness cycle. AM CVn is the prototype for a class of cataclysmic variable stars where a dense white dwarf pulls gas off a companion star, forming an accretion disc.',
    figure: {
      svg: amcvnFolded,
      caption:
        'All 138 usable images folded onto one 17.5-minute (1050 s) cycle: the star brightens twice per cycle, a double wave. In the animation, the image before cleaning is rebuilt from the cleaned one, and the brighter stars’ colors come from star catalogs (AAVSO, AT-HYG), made stronger. It ends on a 3D drawing of the two stars, with their sizes, spacing and tilt from published measurements: a companion star feeds a hot disc of gas around a white dwarf. The disc’s changing shape is a computer simulation. It brightens twice per cycle, first the whole disc and then the spot where the companion’s gas lands. Those two flares are drawn from the measured double wave and a published model, not shown by the simulation. Two features are exaggerated: the disc is much more oval than the real one, and the changes in its light are much stronger.',
    },
  },
  'ligo-interferometry': {
    title: 'Measuring a mirror from one photo at Caltech LIGO',
    description:
      'Inferred a curved mirror’s focal length of 668 mm by modeling interference fringes in a single photograph.',
    figure: {
      svg: ligoDiagram,
      caption:
        'How one photo gives a focal length. Step 2 is a real photo of the ring-shaped interference fringes, from the LIGO note, and step 3 is its measured brightness; the numbers are the note’s results, from another photo of the same fringes.',
    },
  },
};

function researchEvidence(id, item) {
  const evidence = [...item.links];
  if (id === 'x17-bump-hunting') {
    evidence.push({
      href: 'https://en.wikipedia.org/wiki/X17_particle',
      label: 'What is the X17? (Wikipedia)',
    });
  }
  if (id === 'minerva-omnifold') {
    // First, because the lead title opens it: the measurement is there, not in the review.
    evidence.unshift({
      ...projects.find((project) => project.id === 'minerva-omnifold-pipeline').links[0],
      label: 'Analysis code (GitHub)',
    });
  }
  return evidence;
}

// One collision, three times. A neutrino hits an atom and particles fly out, mostly forward.
// Nobody sees that, so the first picture is dashed. The detector records a blurred version,
// without the neutrino, which leaves no track. Unfolding works back to an estimate: close,
// never exact, so its tracks sit a little off the true ones, each inside a pale wedge of
// what the blur leaves possible.
// With JavaScript and motion allowed, js/components/unfolding-motion.js sways each estimated
// track inside its wedge, while what happened and what was measured hold still.
// It comes in two layouts: three panels side by side for wide screens, and three rows
// (label left, tracks right) for phones, where the wide one would be too short to read.
// CSS shows one of them.
const unfoldingTracks = [
  // End point from the collision, then the estimate's miss and its wedge's half-width in
  // degrees. The miss is always the smaller, so the wedge always holds the true track.
  [112, -14, 3, 6],
  [84, -48, -4, 7],
  [40, -56, 3, 7],
  [90, 31, -3, 6],
  [48, 54, 4, 7],
  [-34, 36, -5, 9],
];
const unfoldingStages = [
  // Title, colour, plain meaning.
  ['Underlying physics', '#373833', 'what we can’t see'],
  ['Detector measurement', '#98795a', 'what we measured'],
  ['Unfolded estimate', '#2b5d86', 'what we think happened'],
];

function unfoldingSchematic(layout = 'wide') {
  const wide = layout === 'wide';
  const scale = wide ? 1.2 : 0.75;
  // Where the neutrino hits, and where it comes from.
  const [x, y] = wide ? [92, 82] : [238, 50];
  const from = wide ? 4 : 176;
  const blurId = `unfold-${layout}-blur`;
  const n = (value) => +value.toFixed(1);
  const end = ([dx, dy], turn = 0) => {
    const angle = Math.atan2(dy, dx) + (turn * Math.PI) / 180;
    const length = Math.hypot(dx, dy) * scale;
    return [n(length * Math.cos(angle)), n(length * Math.sin(angle))];
  };
  const line = (to) => `M${x} ${y}l${to.join(' ')}`;
  const wedge = (track) => {
    const [, , miss, half] = track;
    const [a, b] = [end(track, miss - half), end(track, miss + half)];
    const radius = n(Math.hypot(...a));
    return `${line(a)}a${radius} ${radius} 0 0 1 ${n(b[0] - a[0])} ${n(b[1] - a[1])}z`;
  };
  const drawn = [
    `<path class="unseen" d="${unfoldingTracks.map((track) => line(end(track))).join('')}"/><path class="unseen neutrino" d="M${from} ${y}H${x - 9}"/><path class="neutrino" d="M${x - 14} ${y - 4}l5 4-5 4"/><text x="${from}" y="${y - 9}">neutrino</text>`,
    `<path d="${unfoldingTracks.map((track) => line(end(track))).join('')}"/>`,
    `<path class="wedges" d="${unfoldingTracks.map(wedge).join('')}"/>${unfoldingTracks
      .map((track) => `<path data-track data-sway="${track[3]}" d="${line(end(track, track[2]))}"/>`)
      .join('')}`,
  ];
  const panels = unfoldingStages
    .map(([title, color, meaning], k) => {
      const dot = `<circle cx="${x}" cy="${y}" r="4.5" fill="${color}" stroke="none"/>`;
      const tracks = `<g${k === 1 ? ` filter="url(#${blurId})"` : ''} stroke="${color}" stroke-width="${wide ? 3 : 2.6}" stroke-linecap="round" fill="none">${drawn[k]}${dot}</g>`;
      const words = (at, first, anchor = '') =>
        `<text x="${at}" y="${first}"${anchor} class="stage-title">${title}</text><text x="${at}" y="${first + 18}"${anchor}>${meaning}</text>`;
      return wide
        ? `<g transform="translate(${k * 255} 0)">${tracks}${words(120, 184, ' text-anchor="middle"')}</g>`
        : `<g transform="translate(0 ${k * 112})">${tracks}${words(8, 46)}</g>`;
    })
    .join('');
  const arrows = wide
    ? '<path d="M238 82h14m-5-5 5 5-5 5M493 82h14m-5-5 5 5-5 5" fill="none" stroke="#98795a" stroke-width="2"/>'
    : '<path d="M252 97v12m-5-5 5 5 5-5M252 209v12m-5-5 5 5 5-5" fill="none" stroke="#98795a" stroke-width="2"/>';
  return `<svg class="unfold-${layout}" data-unfolding-motion data-origin="${x} ${y}" viewBox="${wide ? '0 0 760 210' : '0 0 340 324'}" aria-hidden="true"><defs><filter id="${blurId}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${wide ? 5 : 3.2}"/></filter></defs>${panels}${arrows}</svg>`;
}

// For screen readers, in the figure's own words. The pictures sit inside the demo link, so
// they are hidden there and the link is read as its caption alone.
const unfoldingCaption = `One collision, three times: a neutrino hits an atom and particles fly out. ${unfoldingStages
  .map(([title, , meaning]) => `${title}: ${meaning}`)
  .join('. ')}. The estimate comes close to what happened, but never matches it exactly.`;

function researchLead(id) {
  const item = research.find((record) => record.id === id);
  const [check] = researchVisuals[id].stats;
  return `<article id="${id}" class="research-lead">
      <figure class="research-visual research-visual--lead"><a class="research-frame unfolding-link" id="unfolding-explanation" href="./unfolding/">${unfoldingSchematic('wide')}${unfoldingSchematic('tall')}<span class="preview-caption">What is unfolding? Try the demo →</span></a><figcaption class="visually-hidden">${unfoldingCaption}</figcaption></figure>
      <header class="entry-heading"><h3><a class="title-link" href="./research/neutrinos/">${lead.title}</a></h3><p class="entry-date">${escape(item.period)}</p></header>
      <div class="research-summary">
        <p>Neutrinos slip through almost everything. I measure what happens when one doesn’t.</p>
        <p class="lead-more"><a href="./research/neutrinos/">More about this →</a></p>
      </div>
      <dl class="research-stats"><div><dt>${escape(check.label)}</dt><dd><span>${check.value}</span></dd></div></dl>
      ${observatoryCard()}
    </article>`;
}

// A small window into the research observatory, in its dark look. The status data
// is published by a separate Pages project on the same domain, so the card is
// filled in the browser (js/components/observatory.js); without it, the card
// keeps this sentence and its link.
function observatoryCard() {
  return `<aside class="observatory-card" data-observatory aria-labelledby="observatory-title">
        <div class="observatory-head"><p class="observatory-heading" id="observatory-title">Live from mission control</p><p class="observatory-checked" data-observatory-checked hidden></p></div>
        <p class="observatory-agents" data-observatory-agents>AI agents work on parts of this analysis. See what they’re doing now.</p>
        <div class="observatory-progress" data-observatory-progress hidden></div>
        <a class="observatory-open" href="/status/" aria-label="Open mission control">Open <span aria-hidden="true">→</span></a>
      </aside>`;
}

function researchList() {
  return `${researchLead('minerva-omnifold')}<h3 class="group-label tiles-label">Earlier research</h3>${tileList('research')}`;
}

// A featured card's picture and title both open its first link, and the picture says where it
// goes, so the row under the text holds only the other links: one main choice per card.
function otherLinks({ links: [main, ...others] }) {
  return others.filter(({ href }) => href !== main.href);
}

function projectList(items, featured = false) {
  const descriptions = {
    'knowing-when-to-push-back': {
      brief:
        'An AI agent is asked to order a box of 16 cupcakes for 18 guests. Does it check the guest count first, or just order?',
      points: [
        'Agents went ahead when they shouldn’t have in 101 of 144 runs. A reminder to check cut that to 40',
      ],
    },
    'predict-own-success': {
      brief:
        'A test that asks Gemini, Google’s AI model, how often it can forecast an orbit from 60 years of data, and from only 6, which is too few.',
      points: [
        'Gemini rated itself 0–10% with 60 years of data, where it succeeds 4 times in 5, and 60–80% with 6 years when shown that one alone',
      ],
    },
    'probability-notebook': {
      brief:
        'An interactive companion to Prof. Amir Dembo’s notes for Stanford’s graduate probability course, from what counts as an event (σ-algebras) to why averages follow a bell curve (the central limit theorem).',
      points: [],
    },
    'neutrino-video': {
      brief:
        'A five-minute animated film about how MINERvA, a neutrino detector made of plastic, measures how a proton responds to the weak force.',
      points: ['Narrated and animated in Manim, with AI help on the script and storyboard'],
    },
    'agentabstain-video': {
      brief:
        'A 10-minute video on AgentAbstain, a benchmark for whether AI agents know when not to act, and what its pass/fail grade misses.',
      points: [],
    },
    'knowing-when-to-stop': {
      brief: 'When should a supervisor let a coding agent keep working, start it over or stop it?',
      points: [
        'Knowing whether the code already works helped with when to stop, but not with how to rescue a failing run · in a team of three',
      ],
    },
    splora: {
      brief: 'Fine-tuning GPT-2 with LoRA while training only about 1% of its parameters.',
      points: [
        '0.888 dev accuracy on paraphrase detection · 41.94 chrF on Shakespearean sonnet generation',
      ],
    },
    lord: {
      brief:
        'LoRD teaches a general-purpose vision model (DINOv2) to recognize people in video by training a small add-on (LoRA).',
      points: [
        'Time information didn’t help: simply averaging the video frames beat a model that learned which frames to focus on',
        'The add-on did help: it raised the matching score (mAP) from 1.8% to 76.7% on MARS, a standard test filmed by 6 cameras',
      ],
    },
    'soccer-gnn': {
      brief:
        'Predicting the next action in a soccer match by treating each possession as a graph, a network of players and actions.',
      points: [
        'Compared two graph neural networks, GraphSAGE and a Relational Graph Transformer · wrote a blog post about it',
      ],
    },
    'lol-match-prediction': {
      brief:
        'Predicting professional League of Legends matches before they start, from the characters each team picks and how often its players win with them.',
      points: [
        'With Joshua Hsieh · compared logistic regression, gradient boosting, random forests and a neural network',
      ],
    },
    'systems-security': {
      brief: 'Three systems and security builds:',
      points: [
        'An Ethereum wallet that needs 2 of 3 signatures to spend, in Solidity',
        'An end-to-end encrypted chat client using the Double Ratchet, the method behind Signal',
        'Scheduling, system calls and virtual memory for Pintos, a teaching operating system, in a team of three',
      ],
    },
  };
  return `<ul class="work-list${featured ? ' project-grid' : ''}">${items
    .map(
      (
        item,
      ) => `<li><article id="${item.id}"${featured ? ` class="project-card${['neutrino-video', 'agentabstain-video'].includes(item.id) ? ' video-project' : ''}"` : ''}>
    ${featured ? projectPreview(item) : ''}
    <div class="project-copy"><header class="entry-heading"><h3>${titleLink(item.title, item.links[0])}</h3></header>
    <p>${escape(descriptions[item.id].brief)}</p>${points(descriptions[item.id].points)}
    ${links(featured ? otherLinks(item) : item.links)}</div>
  </article></li>`,
    )
    .join('')}</ul>`;
}

// Everything but the lead is a tile: a picture, a title and one short line, and the whole tile
// opens the project's page. A visitor can look instead of read; the rest is one press away.
const tilePicture = {
  photo: (src, alt = '') => `<img src="${src}" alt="${escape(alt)}" loading="lazy">`,
  video: (src) =>
    `<img src="${src}" alt="" loading="lazy"><span class="video-play" aria-hidden="true">▶</span>`,
};
const tiles = {
  research: [
    {
      id: 'am-cvn-photometry',
      href: './research/am-cvn/',
      title: 'Measuring AM CVn, an ultra-compact binary star system',
      line: 'Two stars circle each other every 17 minutes.',
      place: 'Stanford',
      picture: tilePicture.photo('./img/research/amcvn-stars.webp'),
    },
    {
      id: 'collider-ml-slac',
      href: './research/higgs-factory/',
      title: 'Cutting the clutter at a Higgs factory',
      line: 'Which particles to throw away to see a Higgs boson.',
      place: 'SLAC',
      picture: higgsEvent,
    },
    {
      id: 'x17-bump-hunting',
      href: './research/x17/',
      title: 'Searching for the hypothetical X17 particle',
      line: 'Finding a test signal hidden in simulated data.',
      place: 'Jefferson Lab',
      picture: x17Schematic,
    },
    {
      id: 'ligo-interferometry',
      href: './research/ligo-mirror/',
      title: 'Measuring a mirror from one photo at Caltech LIGO',
      line: 'Rings of light show how curved it is.',
      picture: tilePicture.photo('./img/research/ligo-rings.webp'),
    },
  ],
  projects: [
    {
      id: 'knowing-when-to-push-back',
      href: './projects/due-diligence/',
      title: 'Do Agents Do Due Diligence Yet?',
      line: '18 guests, 16 cupcakes. Does the AI check before it orders?',
      picture: cupcakeFigure(),
    },
    {
      id: 'predict-own-success',
      href: './projects/predict-own-success/',
      title: 'Can a model predict its own success?',
      line: 'Google’s AI expected to fail at a problem it solves 4 times in 5.',
      picture: guessFigure(),
    },
    {
      id: 'lord',
      href: './projects/people-across-cameras/',
      title: 'Does time information help track people across cameras?',
      line: 'Not in our test. Averaging the frames did better.',
      picture: camerasFigure(),
    },
    {
      id: 'probability-notebook',
      href: './probability/',
      title: 'Probability, a visual notebook',
      line: 'A graduate course in pictures you can move.',
      picture: limitFigure(),
    },
    {
      id: 'agentabstain-video',
      href: 'https://youtu.be/UleaaV9NMxU',
      title: 'Would You Shred This Receipt?',
      line: 'A 10-minute video on when an AI agent should refuse.',
      picture: tilePicture.video('./img/projects/agentabstain-thumbnail.webp'),
    },
    {
      id: 'neutrino-video',
      href: 'https://www.youtube.com/watch?v=AqWGbHiEFBw',
      title: 'The Proton Hidden in Plastic',
      line: 'A five-minute animated film.',
      picture: tilePicture.video('./img/projects/neutrino-video.webp'),
    },
  ],
};

function tileList(group) {
  return `<ul class="tiles tiles--${group}">${tiles[group]
    .map(({ id, href, title, line, place, picture }) => {
      const away = /^https?:/.test(href);
      return `<li><a class="tile" id="${id}" href="${href}"${away ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="tile-picture">${picture}</span><span class="tile-words"><strong>${escape(title)}</strong><span>${escape(line)}</span>${place ? `<small>${escape(place)}</small>` : ''}</span></a></li>`;
    })
    .join('')}</ul>`;
}

export function raceIntervals(csv) {
  let previousDistance = 0;
  let previousTime = 0;
  return csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [mark, distance, cumulative] = line.split(',');
      const distanceM = Number(distance);
      const cumulativeS = Number(cumulative);
      const record = {
        mark,
        distanceM,
        cumulativeS,
        startM: previousDistance,
        intervalS: cumulativeS - previousTime,
        speed: (distanceM - previousDistance) / (cumulativeS - previousTime),
      };
      previousDistance = distanceM;
      previousTime = cumulativeS;
      return record;
    });
}

// White keys across the piece's range, each carrying the black key just above it.
function pianoKeys(low, high) {
  const black = (pitch) => [1, 3, 6, 8, 10].includes(pitch % 12);
  const keys = [];
  for (let pitch = low; pitch <= high; pitch++) {
    if (black(pitch)) continue;
    const sharp = pitch + 1 <= high && black(pitch + 1) ? `<i data-pitch="${pitch + 1}"></i>` : '';
    keys.push(`<span data-pitch="${pitch}">${sharp}</span>`);
  }
  return keys.join('');
}

function personalList() {
  return `<div class="personal-grid">
    <article class="life-card track-card" id="athletics">
      <div class="photo-frame"><a class="life-photo" href="https://gostanford.com/sports/track-field/roster/player/joseph-bailey" target="_blank" rel="noopener noreferrer" aria-label="Joseph’s Stanford Track & Field profile">
        <img src="./img/home/track-start.webp" alt="Joseph Bailey in his Stanford uniform at the start line against a red backdrop" width="1672" height="941" loading="lazy">
        <span class="race-stamp"><strong>52.17</strong><span>400 m hurdles · ACC 2025</span></span>
      </a></div>
      <div class="life-copy"><h3>The 400-meter hurdles</h3>
        <p>I run for Stanford Track &amp; Field.</p>
      </div>
    </article>
    <article class="life-card music-card" id="music">
      <div class="music-visual" aria-hidden="true"><span class="music-symbol">♮</span><span class="music-word">a little<br><em>jazz &amp; classical.</em></span>
        <div class="piano-stage" data-piano-roll data-notes="${personal.piano.notes}"><canvas class="piano-roll" hidden></canvas><div class="piano-keys">${pianoKeys(...personal.piano.range)}</div></div>
      </div>
      <div class="life-copy"><h3>Piano and saxophone</h3><p>Classical piano and jazz on alto saxophone.</p><p class="card-link">${link({ href: personal.saxUrl, label: `${personal.saxCaption} ↗` })}</p>
        <figure class="piano-recording"><figcaption><strong>${escape(personal.piano.composer)} · ${escape(personal.piano.title)}</strong><span>${escape(personal.piano.collection)}</span></figcaption><audio controls preload="none" aria-label="Joseph performing Bach’s Fugue No. 2 in C minor, BWV 847"><source src="${personal.piano.src}" type="audio/mp4"><a href="${personal.piano.src}">Listen to the piano recording</a></audio></figure>
      </div>
    </article>
  </div>`;
}

function experienceList() {
  const brief = {
    wisdomtree: 'I worked on WisdomTree’s tokenized funds (upwards of $1.2 billion in assets).',
    polytec: 'I wrote tools that customers used to analyze vibration data.',
  };
  return `<ul class="work-list">${experience
    .map(
      (item) => `<li><article id="${item.id}">
    <header class="entry-heading"><h3>${escape(item.role)} at ${item.id === 'wisdomtree' ? 'WisdomTree' : escape(item.org)}</h3><p class="entry-date">${escape(item.period)}</p></header>
    <p>${escape(brief[item.id])}</p>
  </article></li>`,
    )
    .join('')}</ul>`;
}

// The Instagram carousel: posts piled like prints, newest on top.
// Each print in the stack keeps its own small tilt and offset, like a real
// pile. The values come from the post id, so a page always renders the same
// pile, and a print never sits at nearly the same angle as the one above it.
function igPose(id, previous) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const unit = (shift) => ((h >>> shift) & 255) / 255;
  let rot = (unit(0) < 0.5 ? -1 : 1) * (1.2 + unit(8) * 3.3);
  if (previous !== undefined && Math.abs(rot - previous) < 2.5) rot = -rot;
  const x = Math.round((unit(16) * 2 - 1) * 6);
  const y = Math.round((unit(24) * 2 - 1) * 5);
  return { rot: Math.round(rot * 10) / 10, x, y };
}
// Pinned posts open the stack; the rest keep their newest-first order.
const igPosts = [
  ...instagram.posts.filter((post) => post.pinned),
  ...instagram.posts.filter((post) => !post.pinned),
];
// Dates are written in Joseph's own handwriting, month/day/year, like 12/21/26.
const igDate = (post) => {
  const [year, month, day] = post.date.split('-');
  return handwrite(`${Number(month)}/${Number(day)}/${year.slice(2)}`, post.id);
};
const igPoses = (() => {
  let previous;
  return igPosts.map((post) => {
    const pose = igPose(post.id, previous);
    previous = pose.rot;
    return `--x:${pose.x}px;--y:${pose.y}px;--rot:${pose.rot}deg`;
  });
})();

function igSlides(cls, { lazyFrom = 1, extra = () => '' } = {}) {
  return igPosts
    .map(
      (
        post,
        index,
      ) => `<a class="${cls}" data-instagram-slide data-post-date="${post.label}" href="https://www.instagram.com/p/${post.id}/" target="_blank" rel="noopener noreferrer" aria-label="Open Instagram post from ${post.label} (opens in a new tab)"${extra(index)}>
        <img src="./img/instagram/${post.id}.jpg" alt="${escape(post.alt)}" width="640" height="800"${index >= lazyFrom ? ' loading="lazy"' : ''} draggable="false">
        <time class="ig-date" datetime="${post.date}" aria-hidden="true">${igDate(post)}</time>
      </a>`,
    )
    .join('');
}

const igStatus = `<p class="visually-hidden" data-instagram-status role="status" aria-atomic="true"></p>`;
const igOpen = (label) =>
  `<aside class="ig ig-stack" data-instagram role="region" aria-roledescription="carousel" aria-label="${label}" style="--last-turn:${igPosts.length - 1}">`;
const igGlyph = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/></svg>`;
const igProfile = `<a class="ig-profile" href="${instagram.profileUrl}" target="_blank" rel="noopener noreferrer" aria-label="View @${instagram.username} on Instagram (opens in a new tab)"><img src="${instagram.avatar}" alt="" width="28" height="28"><span>${instagram.username}</span>${igGlyph}</a>`;
const chevron = (d) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`;

function instagramCarousel() {
  return `${igOpen(`Instagram posts by ${instagram.username}`)}
    <div class="ig-deck">${igSlides('ig-card', { extra: (i) => ` data-depth="${Math.min(i, 2)}" style="${igPoses[i]};z-index:${igPosts.length - i};--turn:${igPosts.length - 1 - i}"` })}</div>
    ${handwritingDefs()}
    <div class="ig-foot">${igProfile}
      <span class="ig-buttons" data-instagram-controls hidden>
        <button type="button" data-instagram-prev aria-label="Previous Instagram post">${chevron('m14 6-6 6 6 6')}</button>
        <button type="button" data-instagram-next aria-label="Next Instagram post">${chevron('m10 6 6 6-6 6')}</button>
      </span>
    </div>
    ${igStatus}
  </aside>`;
}

function projectPreview(item) {
  if (item.id === 'predict-own-success')
    return `<a class="project-preview preview-eval" href="./papers/predict-own-success-report.pdf" target="_blank" rel="noopener noreferrer" aria-label="View the report for Can a model predict its own success?">${guessFigure()}<span class="preview-caption">From the report ↗</span></a>`;
  if (item.id === 'knowing-when-to-push-back')
    return `<a class="project-preview preview-soccer" href="./case-explorer/" aria-label="Open the Agent Case Explorer">${cupcakeFigure()}<span class="preview-caption">Guess what the agent did →</span></a>`;
  if (item.id === 'probability-notebook')
    return `<a class="project-preview preview-probability" href="./probability/" aria-label="Open the probability notebook">${limitFigure()}<span class="preview-caption">Open the notebook →</span></a>`;
  if (item.id === 'agentabstain-video')
    return `<a class="project-preview preview-video" href="${escape(item.links[0].href)}" target="_blank" rel="noopener noreferrer" aria-label="Watch Would You Shred This Receipt? on YouTube"><img src="./img/projects/agentabstain-thumbnail.webp" alt="A therapy bill stamped Do not shred, half fed into a paper shredder" width="960" height="540" loading="lazy"><span class="video-play" aria-hidden="true">▶</span><span class="preview-caption">Watch the video ↗</span></a>`;
  if (item.id === 'neutrino-video')
    return `<a class="project-preview preview-video" href="${escape(item.links[0].href)}" target="_blank" rel="noopener noreferrer" aria-label="Watch The Proton Hidden in Plastic on YouTube"><img src="./img/projects/neutrino-video.webp" alt="Frame from The Proton Hidden in Plastic showing hydrogen atoms around carbon nuclei in a plastic molecule" width="960" height="540" loading="lazy"><span class="video-play" aria-hidden="true">▶</span><span class="preview-caption">Watch the film ↗</span></a>`;
  if (item.id === 'splora')
    return `<a class="project-preview preview-splora" href="./papers/splora-poster.pdf" target="_blank" rel="noopener noreferrer" aria-label="View SPLoRA project poster"><img src="./img/projects/splora-chart.webp" alt="Chart from the SPLoRA poster comparing paraphrase detection accuracy across LoRA adapter placements" width="735" height="610" loading="lazy"><span class="preview-caption">From the project poster ↗</span></a>`;
  if (item.id === 'lord')
    return `<a class="project-preview preview-lord" href="./papers/lord-poster.pdf" target="_blank" rel="noopener noreferrer" aria-label="View LoRD project poster">${camerasFigure()}<span class="preview-caption">Poster ↗</span></a>`;
  return `<a class="project-preview preview-soccer" href="${escape(item.links[0].href)}" target="_blank" rel="noopener noreferrer" aria-label="View soccer graph neural network project on GitHub"><svg viewBox="0 0 360 210" role="img" aria-label="Illustrative graph connecting players on a soccer pitch"><rect x="18" y="25" width="324" height="162" rx="2" fill="none" stroke="#b7c9b6"/><path d="M180 25v162M18 69h44v73H18m324-73h-44v73h44" fill="none" stroke="#b7c9b6"/><circle cx="180" cy="106" r="28" fill="none" stroke="#b7c9b6"/><path d="M82 113 123 67 172 126 218 73 282 112M82 113l90 13 110-14M123 67l95 6M172 126l60 37" fill="none" stroke="#436448" stroke-width="1.5" stroke-dasharray="4 4"/>${[
    [82, 113],
    [123, 67],
    [172, 126],
    [218, 73],
    [282, 112],
    [232, 163],
  ]
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="7" fill="#436448" stroke="#f2f6ef" stroke-width="3"/>`,
    )
    .join(
      '',
    )}<path d="m177 126 36-9m-7-4 7 4-5 6" fill="none" stroke="#b56539" stroke-width="3"/></svg><span class="preview-caption">An illustrative possession graph ↗</span></a>`;
}

// Sections of the home page. Their links sit under the introduction and stay
// pinned to the top once the visitor scrolls past it; the one in view is marked.
// Each heading and its link take their words from here, so they always match. A third
// entry is the part of a long name that the row leaves out on phones, where it has no room.
const homeSections = [
  ['research', 'Research'],
  ['projects', 'Projects'],
  ['experience', 'Work', ' experience'],
  ['education', 'Education'],
  ['instruments', 'Hobbies'],
];

function sectionHeading(id) {
  const [, label, rest = ''] = homeSections.find((section) => section[0] === id);
  return `<div class="section-heading"><div><h2 id="${id}-heading">${label}${rest}</h2></div></div>`;
}

function pageIndex(sections) {
  return `<div class="page-index-bar"><nav class="page-index" aria-label="On this page">${sections
    .map(
      ([id, label, rest]) =>
        `<a href="#${id}">${rest ? `<span>${label}<span class="page-index-rest">${rest}</span></span>` : label}</a>`,
    )
    .join('')}</nav><a class="page-index-cv" href="./resume.pdf" target="_blank" rel="noopener noreferrer" aria-label="CV (PDF)">CV</a><a class="page-index-name" href="#top" aria-label="Joseph Bailey, back to top">Joseph Bailey</a></div>`;
}

export function siteNavigation(active = 'home', prefix = './') {
  return `<nav class="site-nav" aria-label="Main navigation"><a class="site-name" href="${prefix}"${active === 'home' ? ' aria-current="page"' : ''}>Joseph Bailey<span class="name-dot" aria-hidden="true">·</span></a><div class="site-links"><a href="/status/" class="observatory-link" title="Mission control, live">Mission control</a></div></nav>`;
}

export function siteFooter(prefix = './') {
  return `<footer id="contact"><div><p class="footer-name">${escape(profile.name)}</p><p>Feel free to email me about research, or anything else on here.</p><p>${link({ href: `mailto:${profile.email}`, label: profile.email })}</p></div><nav aria-label="More links"><a href="/status/">Mission control</a><a href="${prefix}probability/">Probability</a><a href="${prefix}learning/space/">Concept Space</a><a href="${prefix}resume.pdf" target="_blank" rel="noopener noreferrer">CV</a>${link(profile.links.find((item) => item.id === 'github-link'))}${link(profile.links.find((item) => item.id === 'linkedin-link'))}<a href="#top">Back to top ↑</a></nav></footer>`;
}

export function renderHome() {
  const shown = new Set(tiles.projects.map(({ id }) => id));
  const more = projects.filter(
    (item) => !shown.has(item.id) && item.id !== 'minerva-omnifold-pipeline',
  );
  const sections = showNow
    ? [...homeSections.slice(0, 2), ['now', 'Now'], ...homeSections.slice(2)]
    : homeSections;
  const body = `<section id="research" aria-labelledby="research-heading">${sectionHeading('research')}${researchList()}</section>
  <section id="projects" aria-labelledby="projects-heading">${sectionHeading('projects')}${tileList('projects')}<p class="more-list">Also: ${more.map((item) => (item.links[0] ? link({ ...item.links[0], label: item.title }) : escape(item.title))).join(', ')}.</p></section>
  ${showNow ? renderNow(escape) : ''}
  <section id="experience" aria-labelledby="experience-heading">${sectionHeading('experience')}${experienceList()}</section>
  <section id="education" aria-labelledby="education-heading">${sectionHeading('education')}<p>${escape(education.degree)}, ${escape(education.school)}. ${escape(education.secondary)}. ${escape(education.period)}.</p><div class="about-honors"><h3>Honors</h3><ul>${education.honors.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></div>${renderCourseAtlas()}<p class="more-list">See how the ideas in them connect in <a href="./learning/space/">Concept Space</a>.</p></section>
  <section id="instruments" aria-labelledby="instruments-heading">${sectionHeading('instruments')}${personalList()}</section>`;
  return `<header class="introduction" id="top">${openingScript}
    <div class="intro-copy">${typedHeading()}${lengthPicker(body)}${glancePanel}
      <p class="intro-lead">${escape(personal.introduction).replace(
        '{agents}',
        `<a class="personal-link agents-link" href="${personal.agentsUrl}">AI agents</a>`,
      )}</p><p class="intro-personal">${escape(personal.outside)
        .replace(
          '{track}',
          `<a class="personal-link track-link" href="${personal.trackUrl}" target="_blank" rel="noopener noreferrer">400-meter hurdler</a>`,
        )
        .replace(
          '{sax}',
          `<a class="personal-link music-link" href="${personal.ensemblesUrl}" target="_blank" rel="noopener noreferrer">variety of ensembles</a>`,
        )}</p>
      <nav class="intro-actions" aria-label="Contact and profile links">${links([{ ...profile.links.find((item) => item.id === 'resume-link'), label: 'CV (PDF)' }, profile.links.find((item) => item.id === 'contact-link'), profile.links.find((item) => item.id === 'github-link'), profile.links.find((item) => item.id === 'linkedin-link')])}</nav>
    </div>
    ${instagramCarousel()}
    ${middleScript}
  </header>
  ${pageIndex(sections)}
  ${body}
  ${siteFooter()}`;
}
