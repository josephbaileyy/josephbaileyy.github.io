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
import { ligoDiagram, x17Schematic } from './research-figures.js';
import { camerasFigure, cupcakeFigure, guessFigure, limitFigure } from './project-figures.js';

const escape = (value) =>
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

function points(items = []) {
  return items.length
    ? `<ul class="entry-points">${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`
    : '';
}

function links(items) {
  return `<ul class="evidence-links">${items.map((item) => `<li>${link(item)}</li>`).join('')}</ul>`;
}

const sentences = {
  'minerva-omnifold': {
    title: 'Measuring how neutrinos hit atoms',
    brief:
      'Neutrinos slip through almost everything, so big experiments like DUNE need to know what happens when one does hit an atom. I measure that with machine learning (OmniFold), using data from Fermilab’s MINERvA detector.',
    points: [
      'Reproduced MINERvA’s published double-differential cross section, then extended it to five observables',
      'With Prof. Benjamin Nachman · presented to the MINERvA collaboration · analysis note in preparation',
    ],
  },
  'x17-bump-hunting': {
    title: 'Searching for the hypothetical X17 particle',
    brief:
      'An unexplained excess in nuclear decays might be a new particle, the X17, carrying a fifth force. Jefferson Lab is building an experiment to check.',
    points: [
      'Built a Gaussian-process bump hunt, extending an existing implementation, that finds a small excess without assuming the background’s shape',
      'In collaboration with Jefferson Lab’s X17 experiment · APS Far West Section talk',
    ],
  },
  'collider-ml-slac': {
    title: 'Cutting the clutter at a Higgs factory',
    brief:
      'A Higgs factory would make Higgs bosons in large numbers. At SLAC, I studied how overlapping collisions (“pileup”) could hide the signal.',
    points: [
      'Pileup subtraction plus ignoring particles near the beam line (|cos θ| > 0.8) worked best',
      'Did most of the pileup study on the four-person XCC team · Delphes fast simulation',
    ],
  },
  'am-cvn-photometry': {
    title: 'Measuring AM CVn, an ultra-compact binary star system',
    brief:
      'AM CVn is two stars so close that one pulls helium off the other, and its brightness rises and falls every 17.5 minutes.',
    points: [
      'In only one night, we took 140 V-band CCD images, and recovered the known 1051-second superhump',
    ],
  },
  'ligo-interferometry': {
    title: 'Measuring a mirror from one photo at Caltech LIGO',
    brief:
      'At Caltech’s LIGO Laboratory, I modeled how two laser beams interfere, so a single photo of the fringes can reveal an optic’s focal length.',
    points: [
      'Validated the beam model on a known 100.0 mm lens: it recovered 98.3 mm',
      'From one fringe photo, measured a curved mirror’s focal length at 668 mm, matching 670 mm from direct beam profiling · LIGO technical note',
    ],
  },
};

// One real figure and one headline result per project; the fuller text sits in a disclosure.
const researchVisuals = {
  'minerva-omnifold': {
    stats: [
      {
        value: '95.1%',
        label: 'of 205 results land within 10% of MINERvA’s published ones',
      },
      {
        // 3.069e-38 in the analysis note, against 3.039e-38 published: the ratio is 1.010.
        value: '3.07 × 10<sup>−38</sup> cm²',
        label:
          'how big a target each proton or neutron is to a neutrino, 1% above MINERvA’s published total',
      },
      { value: '5', label: 'properties of each collision measured together, in progress' },
    ],
  },
  'x17-bump-hunting': {
    result: 'A bump hunt that learns the background instead of assuming its shape',
    figure: {
      svg: x17Schematic,
      caption:
        'Simulated data, not a measurement: the method learns the smooth background from the data itself, and the test signal added at 17 MeV stands above it as a small bump.',
    },
  },
  'collider-ml-slac': {
    result:
      'In 1.5 million simulated collisions at a proposed collider, ignoring particles near the beam worked best',
    figure: {
      render: true,
      src: './img/research/pileup-detector.webp',
      width: 1600,
      height: 933,
      alt: 'Cutaway 3D illustration of a collider detector: blue Higgs jets leave energy in the calorimeters and are kept, while red pileup tracks from extra collisions along the beam point forward into shaded cones marking |cos θ| > 0.8, which the cut removes',
      caption:
        'Cutaway of the detector. Pileup comes from extra collisions along the beam and points forward, so cutting |cos θ| > 0.8 removes most of it and keeps the Higgs jets.',
    },
  },
  'am-cvn-photometry': {
    result: 'Picked up its known 17.5-minute brightness cycle with 140 images from a single night',
    figure: {
      svg: amcvnFolded,
      caption:
        'All 138 usable images folded onto one 17.5-minute (1050 s) cycle: the star brightens twice per cycle, a double wave.',
    },
  },
  'ligo-interferometry': {
    result:
      'A photo of light rings gave the curved mirror’s focal length as 668 mm. Measuring the laser beam directly gave 670 mm.',
    figure: {
      svg: ligoDiagram,
      caption:
        'How one photo gives a focal length. Step 2 is the real ring photo from the LIGO note, and the numbers are the note’s results.',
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
    evidence.push({
      ...projects.find((project) => project.id === 'minerva-omnifold-pipeline').links[0],
      label: 'Analysis code (GitHub)',
    });
  }
  return evidence;
}

// Particle tracks: sharp, blurred by the detector, then sharpened again by unfolding.
// With JavaScript and motion allowed, js/components/unfolding-motion.js lets the
// physics drift while the measurement holds still, and varies the unfolded
// estimate's sharpness track by track.
// The unfolding diagram comes in two layouts: three panels side by side for wide
// screens, and three rows (label left, tracks right) for phones, where the wide one
// would be too short to read. CSS shows one of them.
const unfoldingTracks = [
  [-80, -43],
  [-60, 28],
  [75, -48],
  [90, 19],
  [30, 52],
  [-20, -57],
  [50, -14],
];
const unfoldingStages = [
  // Title, colour, blur (Gaussian standard deviation) in the wide layout.
  ['Underlying physics', '#373833', 0],
  ['Detector measurement', '#98795a', 6],
  ['Unfolded estimate', '#2b5d86', 1.2],
];

function unfoldingSchematic(layout = 'wide') {
  const wide = layout === 'wide';
  // The phone layout draws tracks at 0.75 scale instead of 1.2, so blur scales too.
  const scale = wide ? 1.2 : 0.75;
  const [x, y] = wide ? [120, 86] : [252, 50];
  const blurOf = (blur) => +((blur * scale) / 1.2).toFixed(2);
  const filter = (id, blur) =>
    `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blurOf(blur)}"/></filter>`;
  const filterId = (k, i) => `unfold-${layout}-blur-${k}${i === undefined ? '' : `-${i}`}`;
  // The detector panel shares one blur. The unfolded panel gives each track its own,
  // so js/components/unfolding-motion.js can sharpen and soften tracks one by one.
  const filters = unfoldingStages
    .map(([, , blur], k) => {
      if (!blur) return '';
      if (k < 2) return filter(filterId(k), blur);
      return unfoldingTracks.map((_, i) => filter(filterId(k, i), blur)).join('');
    })
    .join('');
  const panels = unfoldingStages
    .map(([title, color, blur], k) => {
      const path = ([dx, dy], i) =>
        `<path data-track="${i}" d="M${x} ${y}l${dx * scale} ${dy * scale}"/>`;
      const lines =
        k === 2
          ? unfoldingTracks
              .map((track, i) => `<g filter="url(#${filterId(k, i)})">${path(track, i)}</g>`)
              .join('')
          : unfoldingTracks.map(path).join('');
      const tracks = `<g data-stage="${k}"${blur && k < 2 ? ` filter="url(#${filterId(k)})"` : ''} stroke="${color}" stroke-width="${wide ? 3 : 2.6}" stroke-linecap="round" fill="none">${lines}<circle cx="${x}" cy="${y}" r="4.5" fill="${color}" stroke="none"/></g>`;
      return wide
        ? `<g transform="translate(${k * 255} 0)">${tracks}<text x="120" y="188" text-anchor="middle">${title}</text></g>`
        : `<g transform="translate(0 ${k * 112})">${tracks}<text x="8" y="55">${title}</text></g>`;
    })
    .join('');
  const arrows = wide
    ? '<path d="M238 86h14m-5-5 5 5-5 5M493 86h14m-5-5 5 5-5 5" fill="none" stroke="#98795a" stroke-width="2"/>'
    : '<path d="M252 97v12m-5-5 5 5 5-5M252 209v12m-5-5 5 5 5-5" fill="none" stroke="#98795a" stroke-width="2"/>';
  return `<svg class="unfold-${layout}" data-unfolding-motion data-origin="${x} ${y}" data-scale="${scale}" viewBox="${wide ? '0 0 760 200' : '0 0 340 324'}" role="img" aria-label="Particle tracks: sharp, blurred by the detector, then sharpened again by unfolding"><defs>${filters}</defs>${panels}${arrows}</svg>`;
}

function researchDetails(copy) {
  return `<details class="research-more"><summary>Details</summary><div><p>${escape(copy.brief)}</p>${points(copy.points)}</div></details>`;
}

function researchLead(id) {
  const item = research.find((record) => record.id === id);
  const copy = sentences[id];
  const { stats } = researchVisuals[id];
  return `<article id="${id}" class="research-lead">
      <figure class="research-visual research-visual--lead"><a class="research-frame unfolding-link" id="unfolding-explanation" href="./unfolding/">${unfoldingSchematic('wide')}${unfoldingSchematic('tall')}<span class="preview-caption">What is unfolding? Try the interactive demo →</span></a><figcaption class="visually-hidden">The detector blurs what happened; unfolding estimates it back.</figcaption></figure>
      <header class="entry-heading"><h3>${titleLink(copy.title, researchEvidence(id, item)[0])}</h3><p class="entry-date">${escape(item.period)}</p></header>
      <div class="research-summary">
        <p>${escape(copy.brief)}</p>
        <p class="research-meta">${escape(copy.points[1])}</p>
      </div>
      <dl class="research-stats">${stats.map((stat) => `<div><dt>${escape(stat.label)}</dt><dd>${stat.value}</dd></div>`).join('')}</dl>
      ${links(researchEvidence(id, item))}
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
        <a class="observatory-open" href="/status/research.html" aria-label="Open mission control">Open <span aria-hidden="true">→</span></a>
      </aside>`;
}

function figureMedia(figure, title) {
  if (figure.svg) return `<div class="research-frame">${figure.svg}</div>`;
  return `<a class="research-frame" href="${escape(figure.src)}" target="_blank" rel="noopener noreferrer" aria-label="Open the full image: ${escape(title)}"><img src="${escape(figure.src)}" alt="${escape(figure.alt)}" width="${figure.width}" height="${figure.height}" loading="lazy"></a>`;
}

function researchCard(id) {
  const item = research.find((record) => record.id === id);
  const copy = sentences[id];
  const { result, figure } = researchVisuals[id];
  return `<li><article id="${id}" class="research-card">
      <figure class="research-visual">${figureMedia(figure, copy.title)}<figcaption class="visually-hidden">${escape(figure.caption)}</figcaption></figure>
      <header class="entry-heading"><h3>${titleLink(copy.title, researchEvidence(id, item)[0])}</h3><p class="entry-date">${escape(item.period)}</p></header>
      <p class="research-result">${escape(result)}</p>
      ${links(researchEvidence(id, item))}
      ${researchDetails(copy)}
    </article></li>`;
}

// Earlier research starts folded on phones, so Projects isn't many screens down.
// This runs before the first paint. Without JavaScript the group stays open.
const foldOnPhones = `<script>if (matchMedia('(max-width: 700px)').matches) document.getElementById('earlier-research').open = false;</script>`;

function researchList() {
  const cards = [
    'x17-bump-hunting',
    'collider-ml-slac',
    'am-cvn-photometry',
    'ligo-interferometry',
  ];
  return `${researchLead('minerva-omnifold')}<details class="earlier-research" id="earlier-research" open><summary class="group-label">Earlier research <span>${cards.length} projects</span></summary><ul class="research-grid">${cards.map(researchCard).join('')}</ul></details>${foldOnPhones}`;
}

function projectList(items, featured = false) {
  const descriptions = {
    'knowing-when-to-push-back': {
      brief:
        'When should an AI agent follow a request, and when should it check the workspace first?',
      points: ['48 interactive scenarios · recorded model decisions and tool calls'],
    },
    'predict-own-success': {
      brief:
        'An eval that asks Gemini how often it solves two orbit-forecasting tasks, one of which its data cannot answer.',
      points: [
        'For CS 329Z · Gemini rated itself 0–10% on a task it solves 4 times in 5, and 60–80% on the unsolvable one when shown it alone',
      ],
    },
    'probability-notebook': {
      brief:
        'A visual companion to Amir Dembo’s course notes on measure-theoretic probability, from σ-algebras to the central limit theorem.',
      points: ['416 entries beside the original pages · 244 with an interactive model or figure'],
    },
    'neutrino-video': {
      brief:
        'A five-minute animated film about how MINERvA measures the proton’s weak-force response inside a plastic detector.',
      points: ['Narrated and animated in Manim, with AI help on the script and storyboard'],
    },
    'agentabstain-video': {
      brief:
        'A 10-minute video on AgentAbstain, a benchmark for whether AI agents know when not to act, and what its pass/fail grade misses.',
      points: [
        'Six scripted runs through the benchmark’s own grading code · my script and narration, with AI help on the slides and code',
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
        'In our tests, no: simply averaging the video frames beat a model that learned which frames to focus on',
        'The add-on itself raised the matching score from 1.8% to 76.7% (mAP on the MARS benchmark)',
      ],
    },
    'soccer-gnn': {
      brief: 'Predicting the next action in a soccer match by treating each possession as a graph.',
      points: [
        'Compared GraphSAGE with a Relational Graph Transformer · wrote a blog post about it',
      ],
    },
    'minerva-omnifold-pipeline': {
      brief: 'The code behind my neutrino-unfolding research: OmniFold on MINERvA data.',
      points: [
        'Closure tests, generator stress tests, bootstrap resampling and bias–variance checks',
      ],
    },
    'lol-match-prediction': {
      brief:
        'Predicting professional League of Legends matches before they start, from each team’s draft and its players’ win rates on the champions they picked.',
      points: [
        'With Joshua Hsieh · compared logistic regression, gradient boosting, random forests and a neural network',
      ],
    },
    'systems-security': {
      brief: 'Three systems and security builds:',
      points: [
        'A 2-of-3 multisig Ethereum wallet in Solidity',
        'An end-to-end encrypted chat client using the Double Ratchet',
        'Pintos operating-system work on scheduling, system calls and virtual memory',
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
    ${links(item.links)}</div>
  </article></li>`,
    )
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
      <a class="life-photo" href="https://gostanford.com/sports/track-field/roster/player/joseph-bailey" target="_blank" rel="noopener noreferrer" aria-label="Joseph’s Stanford Track & Field profile">
        <img src="./img/home/track-start.webp" alt="Joseph in his Stanford uniform at the start line against a red backdrop" width="1672" height="941" loading="lazy">
        <span class="race-stamp"><strong>52.17</strong><span>400 m hurdles · ACC 2025</span></span>
      </a>
      <div class="life-copy"><h3>The 400-meter hurdles</h3>
        <p>I compete in the 400-meter hurdles for Stanford’s NCAA Division I Track &amp; Field. My personal best is 52.17 seconds, which I ran at the 2025 ACC Championships.</p>
        <p class="card-link">${link({ href: 'https://gostanford.com/sports/track-field/roster/player/joseph-bailey', label: 'Stanford Track & Field ↗' })}</p>
      </div>
    </article>
    <article class="life-card music-card" id="music">
      <div class="music-visual" aria-hidden="true"><span class="music-symbol">♮</span><span class="music-word">a little<br><em>jazz &amp; classical.</em></span>
        <div class="piano-stage" data-piano-roll data-notes="${personal.piano.notes}"><canvas class="piano-roll" hidden></canvas><div class="piano-keys">${pianoKeys(...personal.piano.range)}</div></div>
      </div>
      <div class="life-copy"><h3>Piano and saxophone</h3><p>${escape(personal.music)}</p><p class="card-link"><a class="personal-link music-link" href="${personal.saxUrl}" target="_blank" rel="noopener noreferrer">${escape(personal.saxCaption)} ↗</a></p>
        <figure class="piano-recording"><figcaption><strong>${escape(personal.piano.composer)} · ${escape(personal.piano.title)}</strong><span>${escape(personal.piano.collection)}</span></figcaption><audio controls preload="none" aria-label="Joseph performing Bach’s Fugue No. 2 in C minor, BWV 847"><source src="${personal.piano.src}" type="audio/mp4"><a href="${personal.piano.src}">Listen to the piano recording</a></audio></figure>
      </div>
    </article>
  </div>`;
}

function experienceList() {
  const brief = {
    wisdomtree: {
      brief:
        'In the Digital Assets division, I worked on WisdomTree Connect, the platform for WisdomTree’s tokenized funds (upwards of $1.2 billion in assets).',
      points: [
        'Produced the firm’s competitor analysis on tokenized money-market funds for its President and COO',
        'Built a prototype that flags large on-chain redemptions and links cross-chain asset flows',
      ],
    },
    polytec: {
      brief:
        'I wrote Python, MATLAB and Octave tools that customers used to analyze vibration data, and modeled and 3D-printed tools for the lab.',
    },
  };
  return `<ul class="work-list">${experience
    .map(
      (item) => `<li><article id="${item.id}">
    <header class="entry-heading"><h3>${escape(item.role)} at ${item.id === 'wisdomtree' ? 'WisdomTree' : escape(item.org)}</h3><p class="entry-date">${escape(item.period)}</p></header>
    <p>${escape(brief[item.id].brief)}</p>${points(brief[item.id].points)}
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
  `<aside class="ig ig-stack" data-instagram role="region" aria-roledescription="carousel" aria-label="${label}">`;
const igGlyph = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/></svg>`;
const igProfile = `<a class="ig-profile" href="${instagram.profileUrl}" target="_blank" rel="noopener noreferrer" aria-label="View @${instagram.username} on Instagram (opens in a new tab)"><img src="${instagram.avatar}" alt="" width="28" height="28"><span>${instagram.username}</span>${igGlyph}</a>`;
const chevron = (d) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`;

function instagramCarousel() {
  return `${igOpen(`Instagram posts by ${instagram.username}`)}
    <div class="ig-deck">${igSlides('ig-card', { extra: (i) => ` data-depth="${Math.min(i, 2)}" style="${igPoses[i]};z-index:${igPosts.length - i}"` })}</div>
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
    return `<a class="project-preview preview-soccer" href="./case-explorer/" aria-label="Open the Agent Case Explorer">${cupcakeFigure()}<span class="preview-caption">Try the Case Explorer →</span></a>`;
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
const homeSections = [
  ['research', 'Research'],
  ['projects', 'Projects'],
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['instruments', 'Hobbies'],
];

function pageIndex(sections) {
  return `<div class="page-index-bar"><nav class="page-index" aria-label="On this page">${sections
    .map(([id, label]) => `<a href="#${id}">${label}</a>`)
    .join('')}</nav></div>`;
}

export function siteNavigation(active = 'home', prefix = './') {
  return `<nav class="site-nav" aria-label="Main navigation"><a class="site-name" href="${prefix}"${active === 'home' ? ' aria-current="page"' : ''}>Joseph Bailey<span class="name-dot" aria-hidden="true">·</span></a><div class="site-links"><a href="/status/research.html" class="observatory-link" title="Mission control, live">Mission control</a></div></nav>`;
}

export function siteFooter(prefix = './') {
  return `<footer id="contact"><div><p>Feel free to email me about research, or anything else on here.</p><p>${link({ href: `mailto:${profile.email}`, label: profile.email })}</p></div><nav aria-label="More links"><a href="/status/research.html">Mission control</a><a href="${prefix}probability/">Probability</a><a href="${prefix}learning/space/">Concept Space</a><a href="${prefix}resume.pdf" target="_blank" rel="noopener noreferrer">CV</a>${link(profile.links.find((item) => item.id === 'github-link'))}${link(profile.links.find((item) => item.id === 'linkedin-link'))}<a href="#top">Back to top ↑</a></nav></footer>`;
}

export function renderHome() {
  const featured = [
    'knowing-when-to-push-back',
    'predict-own-success',
    'lord',
    'agentabstain-video',
    'probability-notebook',
  ];
  const sections = showNow
    ? [...homeSections.slice(0, 2), ['now', 'Now'], ...homeSections.slice(2)]
    : homeSections;
  return `<header class="introduction" id="top">
    <div class="intro-copy"><h1>Hi, I’m <em>Joseph.</em></h1>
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
  </header>
  ${pageIndex(sections)}
  <section id="research" aria-labelledby="research-heading"><div class="section-heading"><div><h2 id="research-heading">Research</h2></div></div>${researchList()}</section>
  <section id="projects" aria-labelledby="projects-heading"><div class="section-heading"><div><h2 id="projects-heading">Projects</h2></div></div>${projectList(
    featured.map((id) => projects.find((item) => item.id === id)),
    true,
  )}<details class="explanation more-projects" id="more-projects"><summary>${projects.length - featured.length} more projects</summary><div class="explanation-body">${projectList(projects.filter((item) => !featured.includes(item.id)))}</div></details></section>
  ${showNow ? renderNow(escape) : ''}
  <section id="experience" aria-labelledby="experience-heading"><div class="section-heading"><div><h2 id="experience-heading">Experience</h2></div></div>${experienceList()}</section>
  <section id="education" aria-labelledby="education-heading"><div class="section-heading"><div><h2 id="education-heading">Education</h2></div></div><p>${escape(education.degree)}, ${escape(education.school)}. Expected June 2027.</p>${renderCourseAtlas()}${conceptPreviewCard()}<div class="about-honors"><h3>Honors</h3><ul>${education.honors.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></div></section>
  <section id="instruments" aria-labelledby="instruments-heading"><div class="section-heading"><div><h2 id="instruments-heading">Hobbies</h2></div></div>${personalList()}</section>
  ${siteFooter()}`;
}
