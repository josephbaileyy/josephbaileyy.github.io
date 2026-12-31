import { amcvnFolded } from '../amcvn-figure.js';

// The report (public/papers/am-cvn-report.pdf) is the source for every number here.

export const amCvn = {
  path: 'research/am-cvn',
  // The id carries the project's colors and is what its animation looks for.
  id: 'am-cvn-photometry',
  title: 'Measuring AM CVn, an ultra-compact binary star system',
  description:
    'Joseph Bailey and two classmates measured the 17.5-minute brightness cycle of the binary star AM CVn in one night at the Stanford Student Observatory.',
  share: {
    image: '/img/share/am-cvn.jpg',
    alt: 'An orange star spilling gas onto a bright disc around a white dwarf, above the words: Measuring AM CVn. Two stars circle each other every 17 minutes.',
  },
  lede: 'Two stars circle each other every 17 minutes. We watched them for one night and timed their light.',
  about: 'Spring 2026, with Libby Ye and Andrew Sung',
  links: [
    { label: 'Report (PDF)', href: '/papers/am-cvn-report.pdf' },
    { label: 'Slides (PDF)', href: '/papers/am-cvn-presentation.pdf' },
  ],
  figure: {
    svg: amcvnFolded,
    caption: 'Each gray dot is one of our images. The light rises twice in every cycle.',
    making:
      'In the animation, the image before cleaning is rebuilt from the cleaned one, and the brighter stars’ colors come from star catalogs (AAVSO, AT-HYG), made stronger. The picture of the two stars is a 3D drawing, with their sizes, spacing and tilt from published measurements: a companion star feeds a hot disc of gas around a white dwarf. The disc’s changing shape is a computer simulation. It brightens twice per cycle, first the whole disc and then the spot where the companion’s gas lands. Those two flares are drawn from the measured double wave and a published model, not shown by the simulation. Two features are exaggerated: the disc is much more oval than the real one, and the changes in its light are much stronger.',
  },
  facts: [
    ['1050 ± 7 s', 'the cycle we measured'],
    ['1051 s', 'the published cycle'],
    ['138 images', 'from one night'],
  ],
  next: { href: '/hidden-planet/', title: 'Is there a hidden planet?' },
  // The page's story: one short line and one picture each.
  scenes: [
    {
      line: 'A white dwarf pulls gas off its companion.',
      pictures: [
        {
          // One moment of the film, 7.3 seconds in; the film plays over it (js/components/tile-film.js).
          film: ['/img/research/amcvn.mp4', 7.3],
          src: '/img/research/amcvn-stars.webp',
          size: [1200, 700],
          alt: 'An orange star, drawn out to a point, spills a stream of gas onto a bright blue-white disc around a white dwarf',
          caption:
            'The orange star feeds the disc. The white dwarf sits in its bright middle. An illustration, with exaggerated features.',
          // Words over the picture, placed in percent from its left and top.
          labels: [
            ['companion star', 19.5, 57.2],
            ['white dwarf', 54, 21.7],
            ['disc of gas', 58, 61.1],
          ],
        },
      ],
    },
    {
      line: 'Every image had to be cleaned first.',
      pictures: [
        {
          src: '/img/research/amcvn-dusty.webp',
          size: [1200, 610],
          alt: 'A star field with a blue glow and dark rings across it',
          caption: 'Before. The rings are dust on the camera.',
        },
        {
          src: '/img/research/amcvn-clean.webp',
          size: [1200, 610],
          alt: 'The same star field on black, with the glow and the rings gone',
          caption: 'After subtracting the atmosphere and dividing out the dust.',
        },
      ],
    },
  ],
  // Folded, for anyone who wants the words.
  details: [
    [
      'The stars',
      'AM CVn is the star that a whole class of close pairs is named after. The two circle each other in about 17 minutes. Most of the light comes from the disc, and it changes by about 3%. The cycle is a little longer than the orbit because the disc is lopsided and slowly turns.',
    ],
    [
      'The night',
      'On May 20, 2026, we took 140 images in 111 minutes with the 0.7-meter telescope at the Stanford Student Observatory, and could use 138.',
    ],
    [
      'The measurement',
      'We compared AM CVn with six steady stars in the same images, so that air dimming them all at once cancels out. Then we fit a repeating wave and let the data choose its length, without giving it the published answer.',
    ],
    [
      'What one night can’t tell',
      'AM CVn has three rhythms within 40 seconds of each other. Telling them apart would take more than 13 hours of watching, so our result agrees with the published cycle but doesn’t make it more precise.',
    ],
    [
      'Who did what',
      'This was our final project for PHYSICS 100, Stanford’s observational astrophysics course. Libby Ye, Andrew Sung and I worked on every part together. We each wrote our own analysis code and compared results before combining them. We used AI to debug code and to refine the report’s writing.',
    ],
  ],
};
