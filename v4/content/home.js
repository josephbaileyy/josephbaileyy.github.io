import { education } from './education.js';
import { renderCourseAtlas } from './course-atlas.js';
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
import { higgsEvent } from './higgs-event.js';
import { glancePanel, lengthPicker, middleScript, openingScript, typedHeading } from './opening.js';
import { x17Schematic } from './research-figures.js';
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

function links(items) {
  return `<ul class="evidence-links">${items.map((item) => `<li>${link(item)}</li>`).join('')}</ul>`;
}

// What the cross section means: an area that stands for the chance of a hit. Neutrinos that
// meet it scatter, each at its own angle. Small enough to sit beside the number, it shows the
// idea and not the value, so it stays right when the result changes. The label says the same
// in words, so screen readers skip the drawing.
export const crossSectionFigure = `<svg class="cross-section" viewBox="0 0 116 48" aria-hidden="true"><path d="M0 15H56M0 24H56M0 33H56" class="arriving"/><path d="M56 15 95 3M56 24l44-3M56 33l39 11" class="scattered"/><path d="m88 1 7 2-5 6M94 17l6 4-6 4M91 38l4 6-7 2" class="scattered"/><ellipse cx="56" cy="24" rx="6" ry="15" class="target"/></svg>`;

// How the neutrino result compares: 182 of the 205 muon momentum bins, for the five-variable
// result (vp-bins10 in the note). It leads because it checks the shape: the unfolding demo
// shows how a total can match while the shape is wrong.
export const neutrinoCheck = {
  value: '88.8%',
  label: 'of 205 results are within 10% of MINERvA’s published ones',
};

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

export function unfoldingSchematic(layout = 'wide') {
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
      .map(
        (track) => `<path data-track data-sway="${track[3]}" d="${line(end(track, track[2]))}"/>`,
      )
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
export const unfoldingCaption = `One collision, three times: a neutrino hits an atom and particles fly out. ${unfoldingStages
  .map(([title, , meaning]) => `${title}: ${meaning}`)
  .join('. ')}. The estimate comes close to what happened, but never matches it exactly.`;

// The lead: the unfolding figure, which opens its demo, one line and one number. The rest is
// on the project's own page (content/pages/neutrinos.js).
function researchLead() {
  const page = './research/neutrinos/';
  const { period } = research.find(({ id }) => id === 'minerva-omnifold');
  return `<article id="minerva-omnifold" class="research-lead">
      <figure class="research-visual research-visual--lead"><a class="research-frame unfolding-link" id="unfolding-explanation" href="./unfolding/">${unfoldingSchematic('wide')}${unfoldingSchematic('tall')}<span class="preview-caption">What is unfolding? Try the demo →</span></a><figcaption class="visually-hidden">${unfoldingCaption}</figcaption></figure>
      <header class="entry-heading"><h3><a class="title-link" href="${page}">Measuring how neutrinos hit atoms</a></h3><p class="entry-date">${escape(period)}</p></header>
      <div class="research-summary">
        <p>Neutrinos slip through almost everything. I measure what happens when one doesn’t.</p>
        <p class="lead-more"><a href="${page}">More about this →</a></p>
      </div>
      <dl class="research-stats"><div><dt>${escape(neutrinoCheck.label)}</dt><dd><span>${neutrinoCheck.value}</span></dd></div></dl>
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
        <a class="observatory-open" href="/status/" aria-label="Open mission control">Open <span aria-hidden="true">→</span></a>
      </aside>`;
}

// Everything but the lead is a tile: a picture, a title and one short line, and the whole tile
// opens the project's page. A visitor can look instead of read; the rest is one press away.
// Research and projects are laid out the same way, on phones too.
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
      // The first frame of the film that plays over it (js/components/tile-film.js).
      picture: tilePicture.photo('./img/research/amcvn-tile.webp'),
      film: true,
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
    .map(({ id, href, title, line, place, picture, film }) => {
      const away = /^https?:/.test(href);
      return `<li${film ? ' class="tile-film" data-tile-film' : ''}><a class="tile" id="${id}" href="${href}"${away ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="tile-picture">${picture}</span><span class="tile-words"><strong>${escape(title)}</strong><span>${escape(line)}</span>${place ? `<small>${escape(place)}</small>` : ''}</span></a></li>`;
    })
    .join('')}</ul>`;
}

// Projects without a tile, by name only. Each keeps its id, so older links to it still land.
function alsoList() {
  const shown = new Set(tiles.projects.map(({ id }) => id));
  const pages = { splora: './projects/splora/' };
  const names = projects
    .filter(({ id }) => !shown.has(id) && id !== 'minerva-omnifold-pipeline')
    .map(({ id, title, links: [main] }) => {
      const href = pages[id] ?? main?.href;
      return `<span id="${id}">${href ? link({ href, label: title }) : escape(title)}</span>`;
    });
  return `<p class="more-list">Also: ${names.join(', ')}.</p>`;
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
      <div class="life-copy"><h3>Piano and saxophone</h3><p>${escape(personal.music)}</p><p class="card-link">${link({ href: personal.saxUrl, label: `${personal.saxCaption} ↗` })}</p>
        <figure class="piano-recording"><figcaption><strong>${escape(personal.piano.composer)} · ${escape(personal.piano.title)}</strong><span>${escape(personal.piano.collection)}</span></figcaption><audio controls preload="none" aria-label="Joseph performing Bach’s Fugue No. 2 in C minor, BWV 847"><source src="${personal.piano.src}" type="audio/mp4"><a href="${personal.piano.src}">Listen to the piano recording</a></audio></figure>
      </div>
    </article>
  </div>`;
}

// Each job in one line, with the rest of it folded.
function experienceList() {
  const brief = {
    wisdomtree: {
      line: 'I worked on WisdomTree’s tokenized funds (upwards of $1.2 billion in assets).',
      more: [
        'Worked on WisdomTree Connect, the funds’ platform, in the Digital Assets division',
        'Produced the firm’s competitor analysis on tokenized money-market funds for its President and COO',
        'Built a prototype that flags large on-chain redemptions and links cross-chain asset flows',
      ],
    },
    polytec: {
      line: 'I wrote tools that customers used to analyze vibration data.',
      more: ['Wrote them in Python, MATLAB and Octave', 'Modeled and 3D-printed tools for the lab'],
    },
  };
  return `<ul class="work-list">${experience
    .map(({ id, role, org, period }) => {
      const { line, more } = brief[id];
      return `<li><article id="${id}">
    <header class="entry-heading"><h3>${escape(role)} at ${id === 'wisdomtree' ? 'WisdomTree' : escape(org)}</h3><p class="entry-date">${escape(period)}</p></header>
    <p>${escape(line)}</p>
    <details class="work-more"><summary>What I did</summary><ul class="entry-points">${more.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></details>
  </article></li>`;
    })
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
    .join(
      '',
    )}</nav><a class="page-index-cv" href="./resume.pdf" target="_blank" rel="noopener noreferrer" aria-label="CV (PDF)">CV</a><a class="page-index-name" href="#top" aria-label="Joseph Bailey, back to top">Joseph Bailey</a></div>`;
}

export function siteNavigation(active = 'home', prefix = './') {
  return `<nav class="site-nav" aria-label="Main navigation"><a class="site-name" href="${prefix}"${active === 'home' ? ' aria-current="page"' : ''}>Joseph Bailey<span class="name-dot" aria-hidden="true">·</span></a><div class="site-links"><a href="/status/" class="observatory-link" title="Mission control, live">Mission control</a></div></nav>`;
}

export function siteFooter(prefix = './') {
  return `<footer id="contact"><div><p class="footer-name">${escape(profile.name)}</p><p>Feel free to email me about research, or anything else on here.</p><p>${link({ href: `mailto:${profile.email}`, label: profile.email })}</p></div><nav aria-label="More links"><a href="/status/">Mission control</a><a href="${prefix}probability/">Probability</a><a href="${prefix}learning/space/">Concept Space</a><a href="${prefix}resume.pdf" target="_blank" rel="noopener noreferrer">CV</a>${link(profile.links.find((item) => item.id === 'github-link'))}${link(profile.links.find((item) => item.id === 'linkedin-link'))}<a href="#top">Back to top ↑</a></nav></footer>`;
}

export function renderHome() {
  const sections = showNow
    ? [...homeSections.slice(0, 2), ['now', 'Now'], ...homeSections.slice(2)]
    : homeSections;
  const body = `<section id="research" aria-labelledby="research-heading">${sectionHeading('research')}${researchLead()}<h3 class="group-label tiles-label">Earlier research</h3>${tileList('research')}</section>
  <section id="projects" aria-labelledby="projects-heading">${sectionHeading('projects')}${tileList('projects')}${alsoList()}</section>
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
