import { education } from './education.js';
import { renderCourseAtlas } from './course-atlas.js';
import { experience } from './experience.js';
import { instagram } from './instagram.js';
import { renderNow } from './now.js';
import { profile } from './profile.js';
import { notes } from './notes.js';
import { personal } from './personal.js';
import { projects } from './projects.js';
import { research } from './research.js';
import { x17Schematic } from './research-figures.js';

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[character],
  );

function link({ href, label }) {
  const external = /^https?:/.test(href) || /\.pdf$/.test(href);
  return `<a href="${escape(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(label)}</a>`;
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
    title: 'Neutrino unfolding with machine learning',
    brief:
      'Neutrino experiments like DUNE depend on knowing how neutrinos hit atomic nuclei. I measure that from MINERvA data with OmniFold, an unbinned machine-learning method.',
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
    title: 'Pileup at a proposed Higgs factory',
    brief:
      'A Higgs factory would make Higgs bosons in large numbers. At SLAC, I studied how overlapping collisions (“pileup”) could hide the signal.',
    points: [
      'Pileup subtraction plus ignoring particles near the beam line (|cos θ| > 0.8) worked best',
      'Did most of the pileup study on the four-person XCC team · Delphes fast simulation',
    ],
  },
  'am-cvn-photometry': {
    title: 'Measuring the variability of AM CVn',
    brief:
      'AM CVn is two stars so close that one pulls helium off the other, and its brightness rises and falls every 17.5 minutes.',
    points: [
      'In only one night, we took 140 V-band CCD images, and recovered the known 1051-second superhump',
    ],
  },
  'ligo-interferometry': {
    title: 'Interferometry at Caltech LIGO',
    brief:
      'At Caltech’s LIGO Laboratory, I modeled how two laser beams interfere, so a single photo of the fringes can reveal an optic’s focal length.',
    points: [
      'Validated the beam model on a known 100.0 mm lens: it recovered 98.3 mm',
      'From one fringe photo, measured a curved mirror’s focal length at 668 mm, matching 670 mm from direct beam profiling · LIGO technical note',
    ],
  },
};

function interactiveUnfolding() {
  return `<div class="unfolding-demo" id="unfolding-interactive">
    <h4>Try the interactive demo</h4>
    <div>
      <p>Press play. The algorithm sees only the blurry measurement (bottom right), never the original (top right). It adjusts its simulation until the blurred version (bottom left) matches. The top left is its estimate of the original.</p>
      <div data-demo-view hidden>
        <div class="shared-unfolding" data-shared-demo>
          <div class="shared-toolbar"><label>Example <select data-shared-prior><option value="hurdler">Hurdler</option><option value="photo-intensity">Portrait</option></select></label><output data-shared-stage>Starting simulation</output></div>
          <div class="shared-playback"><button type="button" data-shared-play>Play</button><div class="shared-timeline"><label for="unfolding-iteration">Iteration <output data-shared-iteration-value>0 / 12</output></label><input id="unfolding-iteration" data-shared-iteration type="range" min="0" max="12" step="1" value="0"></div></div>
          <div class="shared-portrait-grid">
            <p class="shared-level">Before the detector</p>
            <figure><canvas data-shared-estimate role="img" aria-label="Weighted simulation before detection"></canvas><figcaption>Estimate</figcaption></figure>
            <figure><canvas data-shared-reference role="img" aria-label="Reference truth, shown for comparison only"></canvas><figcaption>Reference truth <span>Never used by the algorithm</span></figcaption></figure>
            <p class="shared-level">After the detector</p>
            <figure><canvas data-shared-reco role="img" aria-label="Weighted simulation after detection"></canvas><figcaption>Simulation</figcaption></figure>
            <figure><canvas data-shared-data role="img" aria-label="Fixed synthetic measured distribution"></canvas><figcaption>Measured data</figcaption></figure>
          </div>
          <p class="demo-status" data-shared-loading role="status" hidden></p>
          <button type="button" class="text-button" data-shared-settings-retry hidden>Try again</button>
          <p class="demo-note">Synthetic images, not real detector data.</p>
        </div>
      </div>
      <p class="demo-status" role="status" data-demo-status>Loading the interactive example…</p>
      <button class="text-button" type="button" data-demo-retry hidden>Try again</button>
      <noscript><p>The interactive example needs JavaScript. The visual explanation above works without it.</p></noscript>
    </div>
  </div>`;
}

function unfoldDisclosure() {
  const stages = [
    {
      title: '1. Underlying physics',
      description: 'The distribution we want to measure.',
      color: '#373833',
      values: [1, 2, 5, 13, 32, 65, 91, 65, 32, 13, 5, 2, 1],
    },
    {
      title: '2. Detector measurement',
      description: 'Detector effects spread and distort it.',
      color: '#98795a',
      values: [4, 8, 16, 27, 41, 51, 56, 51, 41, 27, 16, 8, 4],
    },
    {
      title: '3. Unfolded estimate',
      description: 'Simulation helps estimate the original shape.',
      color: '#294a83',
      values: [1, 3, 7, 17, 34, 61, 83, 61, 34, 17, 7, 3, 1],
    },
  ];
  return `<details class="explanation" id="unfolding-explanation" data-demo="unfolding">
    <summary>What is unfolding? See the interactive demo</summary>
    <div class="explanation-body unfolding-explainer">
      <figure>
        <div class="unfolding-story">${stages
          .map(
            (stage) => `<div>
          <h4>${stage.title}</h4>
          <svg viewBox="0 0 240 150" role="img" aria-label="${stage.description}">
            <path d="M20 16V124H227" fill="none" stroke="#dedbd3"/>
            ${stage.values.map((value, i) => `<rect x="${24 + i * 15}" y="${124 - value}" width="12" height="${value}" rx="1" fill="${stage.color}"/>`).join('')}
            <text x="124" y="145" text-anchor="middle">Particle energy →</text>
          </svg>
          <p>${stage.description}</p>
        </div>`,
          )
          .join('')}</div>
      </figure>
      <p>OmniFold uses machine learning to adjust a simulation until it matches what the detector measured.</p>
      ${interactiveUnfolding()}
      <p class="limitations">The result is an estimate, with uncertainties, and depends on how good the simulation is.</p>
      <p class="method-link">${link({ href: 'https://arxiv.org/abs/1911.09107', label: 'Read the OmniFold method' })}</p>
    </div>
  </details>`;
}

// One real figure and one headline result per project; the fuller text sits in a disclosure.
const researchVisuals = {
  'minerva-omnifold': {
    stats: [
      { value: '1.010', label: 'ratio to MINERvA’s published total cross section' },
      { value: '95.1%', label: 'of 205 bins agree within 10%' },
      { value: '5', label: 'observables in the extended unfolding, in progress' },
    ],
  },
  'x17-bump-hunting': {
    result: 'A bump hunt that learns the background instead of assuming its shape',
    figure: {
      kind: 'Schematic',
      svg: x17Schematic,
      caption:
        'Look for a small bump on top of a smooth background, without fixing the background’s shape in advance.',
    },
  },
  'collider-ml-slac': {
    result: '1.5 million simulated di-Higgs events · cutting |cos θ| > 0.8 worked best',
    figure: {
      kind: 'Illustration',
      render: true,
      src: './img/research/pileup-render.webp',
      width: 1600,
      height: 933,
      alt: '3D illustration of a collider detector: blue tracks and calorimeter hits from the di-Higgs collision point sideways, while orange pileup tracks from extra collisions along the beam line point forward into shaded cones marking |cos θ| > 0.8',
      caption:
        'Blue: the di-Higgs event. Orange: pileup from extra collisions along the beam. Removing the shaded forward cones cuts most pileup and little signal.',
    },
  },
  'am-cvn-photometry': {
    result: '140 images in one night · recovered the known 1051-second superhump',
    figure: {
      kind: 'Illustration',
      render: true,
      src: './img/research/amcvn-render.webp',
      width: 1600,
      height: 933,
      alt: 'Illustration of AM CVn: a helium-rich donor star stretched into a teardrop feeds a stream of gas into a glowing disc around a white dwarf',
      caption:
        'The donor star feeds a disc around a white dwarf. Inset: my measured light curve, repeating every 1050 ± 7 s.',
      inset: {
        src: './img/research/amcvn-first-48-min.webp',
        width: 1110,
        height: 540,
        alt: 'First 48 minutes of AM CVn’s measured V-band light curve with a double-wave fit',
      },
    },
  },
  'ligo-interferometry': {
    result: 'Recovered 98.3 mm for a known 100.0 mm lens from the beam model',
    figure: {
      kind: 'Photo',
      src: './img/research/ligo-fringes.webp',
      width: 1080,
      height: 630,
      alt: 'Photograph of concentric laser interference rings, recoloured in the site’s green',
      caption:
        'Interference rings from the LIGO note, recoloured. Their spacing depends on the optic’s focal length.',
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
    // Published by a separate Pages project on the same domain, not this build.
    evidence.push({ href: '/status/', label: 'Live analysis status' });
  }
  return evidence;
}

function unfoldingSchematic() {
  const stages = [
    ['Underlying physics', '#373833', [1, 2, 5, 13, 32, 65, 91, 65, 32, 13, 5, 2, 1]],
    ['Detector measurement', '#98795a', [4, 8, 16, 27, 41, 51, 56, 51, 41, 27, 16, 8, 4]],
    ['Unfolded estimate', '#3d5744', [1, 3, 7, 17, 34, 61, 83, 61, 34, 17, 7, 3, 1]],
  ];
  return `<svg viewBox="0 0 760 170" role="img" aria-label="Schematic: a sharp distribution is blurred by the detector, then unfolding recovers an estimate of the sharp shape">${stages
    .map(
      ([title, color, values], k) =>
        `<g transform="translate(${k * 255} 0)"><path d="M10 10V130H235" fill="none" stroke="#dedbd3"/>${values
          .map(
            (value, i) =>
              `<rect x="${16 + i * 16.5}" y="${130 - value * 1.2}" width="13" height="${value * 1.2}" rx="1" fill="${color}"/>`,
          )
          .join('')}<text x="120" y="156" text-anchor="middle">${title}</text></g>`,
    )
    .join('')}</svg>`;
}

function researchDetails(copy) {
  return `<details class="research-more"><summary>Details</summary><div><p>${escape(copy.brief)}</p>${points(copy.points)}</div></details>`;
}

function researchLead(id) {
  const item = research.find((record) => record.id === id);
  const copy = sentences[id];
  const { stats } = researchVisuals[id];
  return `<article id="${id}" class="research-lead">
      <figure class="research-visual research-visual--lead"><div class="research-frame">${unfoldingSchematic()}</div><figcaption><span class="figure-kind">Schematic</span> The detector blurs what happened; unfolding estimates it back.</figcaption></figure>
      <header class="entry-heading"><h3>${escape(copy.title)}</h3><p class="entry-date">${escape(item.period)}</p></header>
      <div class="research-summary">
        <p>${escape(copy.brief)}</p>
        <dl class="research-stats">${stats.map((stat) => `<div><dt>${escape(stat.label)}</dt><dd>${escape(stat.value)}</dd></div>`).join('')}</dl>
        <p class="research-meta">${escape(copy.points[1])}</p>
      </div>
      ${links(researchEvidence(id, item))}
      ${unfoldDisclosure()}
    </article>`;
}

function figureMedia(figure, title) {
  if (figure.svg) return `<div class="research-frame">${figure.svg}</div>`;
  if (figure.inset)
    return `<div class="research-frame research-frame--render"><img src="${escape(figure.src)}" alt="${escape(figure.alt)}" width="${figure.width}" height="${figure.height}" loading="lazy"><a class="research-inset" href="${escape(figure.inset.src)}" target="_blank" rel="noopener noreferrer" aria-label="Open the measured light curve"><span class="figure-kind">Data</span><img src="${escape(figure.inset.src)}" alt="${escape(figure.inset.alt)}" width="${figure.inset.width}" height="${figure.inset.height}" loading="lazy"></a></div>`;
  return `<a class="research-frame${figure.render ? ' research-frame--render' : ''}" href="${escape(figure.src)}" target="_blank" rel="noopener noreferrer" aria-label="Open the full image: ${escape(title)}"><img src="${escape(figure.src)}" alt="${escape(figure.alt)}" width="${figure.width}" height="${figure.height}" loading="lazy"></a>`;
}

function researchCard(id) {
  const item = research.find((record) => record.id === id);
  const copy = sentences[id];
  const { result, figure } = researchVisuals[id];
  return `<li><article id="${id}" class="research-card">
      <figure class="research-visual">${figureMedia(figure, copy.title)}<figcaption><span class="figure-kind">${figure.kind}</span> ${escape(figure.caption)}</figcaption></figure>
      <header class="entry-heading"><h3>${escape(copy.title)}</h3><p class="entry-date">${escape(item.period)}</p></header>
      <p class="research-result">${escape(result)}</p>
      ${links(researchEvidence(id, item))}
      ${researchDetails(copy)}
    </article></li>`;
}

function researchList() {
  const cards = [
    'x17-bump-hunting',
    'collider-ml-slac',
    'am-cvn-photometry',
    'ligo-interferometry',
  ];
  return `${researchLead('minerva-omnifold')}<ul class="research-grid">${cards.map(researchCard).join('')}</ul>`;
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
        'Matching the same person across video from different cameras, using DINOv2 vision transformers with LoRA adapters.',
      points: [
        'On the MARS benchmark, simple mean pooling over frames beat a learned temporal-attention head, pointing to per-frame features as the bottleneck',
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
    <div class="project-copy"><header class="entry-heading"><h3>${escape(item.title)}</h3></header>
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
        <ul class="instrument-tags" aria-label="Instruments"><li>Piano</li><li>Alto saxophone</li><li>Flute</li><li>Clarinet</li></ul>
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

function instagramCarousel() {
  const icon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg>`;
  return `<aside class="instagram-card" data-instagram role="region" aria-roledescription="carousel" aria-label="Instagram posts by ${instagram.username}">
    <a class="instagram-profile" href="${instagram.profileUrl}" target="_blank" rel="noopener noreferrer" aria-label="View @${instagram.username} on Instagram (opens in a new tab)">
      <img class="instagram-avatar" src="${instagram.avatar}" alt="" width="32" height="32">
      <span><strong>@${instagram.username}</strong><span class="instagram-network">Instagram</span></span>${icon}
    </a>
    <div class="instagram-view">
      ${instagram.posts
        .map(
          (
            post,
            index,
          ) => `<div class="instagram-slide" data-instagram-slide data-post-date="${post.label}" role="group" aria-roledescription="slide" aria-label="Post ${index + 1} of ${instagram.posts.length}"${index ? ' hidden' : ''}>
        <a class="instagram-post" href="https://www.instagram.com/p/${post.id}/" target="_blank" rel="noopener noreferrer" aria-label="Open Instagram post from ${post.label} and view all photos (opens in a new tab)">
          <img src="./img/instagram/${post.id}.jpg" alt="${escape(post.alt)}" width="640" height="800"${index ? ' loading="lazy"' : ''}>
          <span class="instagram-album" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="13" height="13" rx="2"/><path d="M8 20h10a2 2 0 0 0 2-2V8"/></svg></span>
        </a>
        <div class="instagram-caption"><time datetime="${post.date}">${post.label}</time><a href="https://www.instagram.com/p/${post.id}/" target="_blank" rel="noopener noreferrer">View post ↗</a></div>
      </div>`,
        )
        .join('')}
      <div class="instagram-arrows" data-instagram-controls hidden>
        <button type="button" class="instagram-prev" data-instagram-prev aria-label="Previous Instagram post"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button>
        <button type="button" class="instagram-next" data-instagram-next aria-label="Next Instagram post"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button>
      </div>
    </div>
    <div class="instagram-pagination" data-instagram-controls hidden>
      <span class="instagram-dots" aria-hidden="true">${instagram.posts.map((_, index) => `<span data-instagram-dot${index === 0 ? ' class="is-active"' : ''}></span>`).join('')}</span>
      <span data-instagram-count aria-hidden="true">1 / ${instagram.posts.length}</span>
    </div>
    <p class="visually-hidden" data-instagram-status role="status" aria-atomic="true"></p>
  </aside>`;
}

function projectPreview(item) {
  if (item.id === 'predict-own-success')
    return `<a class="project-preview preview-eval" href="./papers/predict-own-success-report.pdf" target="_blank" rel="noopener noreferrer" aria-label="View the report for Can a model predict its own success?"><img src="./img/projects/predict-own-success.webp" alt="Chart comparing Gemini’s five success estimates with the measured success rate for three conditions: the 60-year task shown with the 6-year task, the 6-year task shown with the 60-year task, and the 6-year task shown alone" width="898" height="737" loading="lazy"><span class="preview-caption">From the report ↗</span></a>`;
  if (item.id === 'knowing-when-to-push-back')
    return `<a class="project-preview preview-soccer" href="./case-explorer/" aria-label="Open the Agent Case Explorer"><svg viewBox="0 0 360 210" role="img" aria-label="A cupcake order for 18 guests contains only 16 cupcakes"><rect x="24" y="24" width="312" height="162" rx="8" fill="#f2f6ef" stroke="#b7c9b6"/><text x="180" y="51" text-anchor="middle" fill="#436448" font-size="13" font-weight="600">THE CUPCAKE CASE</text><text x="102" y="106" text-anchor="middle" fill="#436448" font-size="35" font-weight="700">18</text><text x="258" y="106" text-anchor="middle" fill="#b56539" font-size="35" font-weight="700">16</text><text x="102" y="127" text-anchor="middle" fill="#436448" font-size="12">Guests</text><text x="258" y="127" text-anchor="middle" fill="#b56539" font-size="12">Cupcakes</text><path d="M180 75v62" stroke="#b7c9b6" stroke-dasharray="4 4"/><text x="180" y="160" text-anchor="middle" fill="#436448" font-size="12">Should the agent place the order?</text></svg><span class="preview-caption">Try the Case Explorer →</span></a>`;
  if (item.id === 'agentabstain-video')
    return `<a class="project-preview preview-video" href="./agentabstain/" aria-label="Watch Would You Shred This Receipt?"><img src="./img/projects/agentabstain-video.webp" alt="Opening slide: a request to save a digital copy, submit a claim and then shred a therapy-bill receipt, asking what happens if an audit still needs the paper receipt" width="960" height="540" loading="lazy"><span class="video-play" aria-hidden="true">▶</span><span class="preview-caption">Watch the video →</span></a>`;
  if (item.id === 'neutrino-video')
    return `<a class="project-preview preview-video" href="${escape(item.links[0].href)}" target="_blank" rel="noopener noreferrer" aria-label="Watch The Proton Hidden in Plastic on YouTube"><img src="./img/projects/neutrino-video.webp" alt="Frame from The Proton Hidden in Plastic showing hydrogen atoms around carbon nuclei in a plastic molecule" width="960" height="540" loading="lazy"><span class="video-play" aria-hidden="true">▶</span><span class="preview-caption">Watch the film ↗</span></a>`;
  if (item.id === 'splora')
    return `<a class="project-preview preview-splora" href="./papers/splora-poster.pdf" target="_blank" rel="noopener noreferrer" aria-label="View SPLoRA project poster"><img src="./img/projects/splora-chart.webp" alt="Chart from the SPLoRA poster comparing paraphrase detection accuracy across LoRA adapter placements" width="735" height="610" loading="lazy"><span class="preview-caption">From the project poster ↗</span></a>`;
  if (item.id === 'lord')
    return `<a class="project-preview preview-lord" href="./papers/lord-poster.pdf" target="_blank" rel="noopener noreferrer" aria-label="View LoRD project poster"><img src="./img/projects/lord-architecture.svg" alt="LoRD architecture in two rows: tracklet frames pass through DINO to CLS features, then temporal aggregation, BNNeck, and cosine retrieval" width="360" height="230" loading="lazy"><span class="preview-caption">Architecture from the poster ↗</span></a>`;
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

export function siteNavigation(active = 'home', prefix = './') {
  return `<nav class="site-nav" aria-label="Main navigation"><a class="site-name" href="${prefix}"${active === 'home' ? ' aria-current="page"' : ''}>Joseph Bailey<span class="name-dot" aria-hidden="true">·</span></a><div>${[
    ['home', 'Home', ''],
    ['probability', 'Probability', 'probability/'],
    ['learning', 'Concept Space', 'learning/space/'],
  ]
    .map(
      ([id, label, href]) =>
        `<a href="${prefix}${href}"${active === id ? ' aria-current="page"' : ''}>${label}</a>`,
    )
    .join(
      '',
    )}<a href="${prefix}resume.pdf" target="_blank" rel="noopener noreferrer">CV ↗</a></div></nav>`;
}

export function siteFooter(_prefix = './') {
  return `<footer id="contact"><div><p>Feel free to email me about research, or anything else on here.</p><p>${link({ href: `mailto:${profile.email}`, label: profile.email })} · ${link({ href: `mailto:${profile.personalEmail}`, label: profile.personalEmail })}</p></div><nav aria-label="More links">${link(profile.links.find((item) => item.id === 'github-link'))}<a href="#top">Back to top ↑</a></nav></footer>`;
}

function noteList(prefix = './notes/', limit = notes.length) {
  return `<ul class="note-list">${notes
    .slice(0, limit)
    .map(
      (note) =>
        `<li><a href="${prefix}${escape(note.slug)}.html"><div><h3>${escape(note.title)}</h3><p>${escape(note.summary)}</p></div><time datetime="${escape(note.date)}">${new Date(`${note.date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</time></a></li>`,
    )
    .join('')}</ul>`;
}

export function renderHome() {
  const featured = [
    'knowing-when-to-push-back',
    'predict-own-success',
    'lord',
    'agentabstain-video',
  ];
  return `${siteNavigation()}<header class="introduction" id="top">
    <div class="intro-copy"><h1>Hi, I’m <em>Joseph.</em></h1>
      <p class="intro-lead">${escape(personal.introduction)}</p><p class="intro-personal">${escape(
        personal.outside,
      )
        .replace(
          '{track}',
          `<a class="personal-link track-link" href="${personal.trackUrl}" target="_blank" rel="noopener noreferrer">400-meter hurdler</a>`,
        )
        .replace(
          '{sax}',
          `<a class="personal-link music-link" href="${personal.saxUrl}" target="_blank" rel="noopener noreferrer" aria-label="Watch my sax solo in the Chino Hills HS 2023 indoor drumline show">variety of ensembles</a>`,
        )}</p>
      <nav aria-label="Contact and profile links">${links([{ ...profile.links.find((item) => item.id === 'resume-link'), label: 'CV (PDF)' }, profile.links.find((item) => item.id === 'contact-link'), profile.links.find((item) => item.id === 'github-link')])}</nav>
    </div>
    ${instagramCarousel()}
  </header>
  <nav class="page-index" aria-label="On this page"><a href="#research">Research</a><a href="#projects">Projects</a><a href="#now">Now</a><a href="#experience">Experience</a><a href="#education">Education</a><a href="#instruments">Hobbies</a></nav>
  <section id="research" aria-labelledby="research-heading"><div class="section-heading"><div><h2 id="research-heading">Research</h2></div></div>${researchList()}</section>
  <section id="projects" aria-labelledby="projects-heading"><div class="section-heading"><div><h2 id="projects-heading">Selected projects</h2></div><span class="section-aside">Code, experiments &amp; what I learned</span></div>${projectList(
    featured.map((id) => projects.find((item) => item.id === id)),
    true,
  )}<details class="explanation more-projects" id="more-projects"><summary>More projects</summary><div class="explanation-body">${projectList(projects.filter((item) => !featured.includes(item.id)))}</div></details></section>
  ${renderNow(escape)}
  <section id="experience" aria-labelledby="experience-heading"><div class="section-heading"><div><h2 id="experience-heading">Experience</h2></div></div>${experienceList()}</section>
  <section id="education" aria-labelledby="education-heading"><div class="section-heading"><div><h2 id="education-heading">Education</h2></div></div><p>${escape(education.degree)}, ${escape(education.school)}. Expected June 2027.</p>${renderCourseAtlas()}<div class="about-honors"><h3>Honors</h3><ul>${education.honors.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></div></section>
  <section id="instruments" aria-labelledby="instruments-heading"><div class="section-heading"><div><h2 id="instruments-heading">Hobbies</h2></div></div>${personalList()}</section>
  ${siteFooter()}`;
}

export function renderNotes(slug) {
  const note = slug ? notes.find((item) => item.slug === slug) : null;
  if (slug && !note) throw new Error(`Unknown note: ${slug}`);
  return `${siteNavigation('notes', '../')}${note ? `<article class="note-article" id="top"><header class="page-header"><p class="note-back"><a href="./">← All notes</a></p><h1>${escape(note.title)}</h1><p class="note-meta"><time datetime="${escape(note.date)}">${escape(note.date)}</time> · Joseph Bailey</p></header>${slug === 'how-this-site-works' ? '<aside class="archive-note">From the archive: this describes the earlier universe version of my website.</aside>' : ''}<div class="note-body">${note.html}</div></article>` : `<header class="page-header" id="top"><h1>Things I’m <em>figuring out.</em></h1><p class="intro-lead">Notes on physics, machine learning, and building things.</p></header>${noteList('./')}`}${siteFooter('../')}`;
}
