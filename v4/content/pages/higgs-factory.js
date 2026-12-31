import { researchVisuals } from '../home.js';

// The poster (public/papers/xcc-pileup-poster.pdf) is the source for every number here.
const { figure } = researchVisuals['collider-ml-slac'];

export const higgsFactory = {
  path: 'research/higgs-factory',
  id: 'collider-ml-slac',
  title: 'Cutting the clutter at a Higgs factory',
  description:
    'At SLAC, Joseph Bailey simulated 1.5 million collisions at a proposed collider to find the best way to clear background from Higgs boson measurements.',
  share: {
    image: '/img/share/higgs-factory.jpg',
    alt: 'A drawing of particles flying out from a collision, above the words: Cutting the clutter at a Higgs factory',
  },
  lede: 'A proposed collider would make pairs of Higgs bosons, buried in extra collisions. I tested which particles to throw away.',
  about:
    'SLAC, June 2024 to January 2025, with Santiago Ampudia Castelazo, Tim Barklow and Prof. Ariel Schwartzman',
  links: [{ label: 'Poster (PDF)', href: '/papers/xcc-pileup-poster.pdf' }],
  figure: {
    svg: figure.svg,
    caption: 'The clutter flies out along the beam, so cutting the low angles removes much of it.',
    making:
      'The first picture is a drawing of one event. The detector pictures are from our poster and show simulated events.',
  },
  facts: [
    ['1.5 million', 'collisions simulated'],
    ['6.81', 'extra collisions in each, on average'],
    ['4 jets', 'to find in each one'],
  ],
  scenes: [
    {
      line: 'Two Higgs bosons turn into four sprays of particles.',
      pictures: [
        {
          src: '/img/research/higgs-jets.webp',
          size: [800, 588],
          alt: 'A see-through barrel-shaped detector with four yellow cones spreading from its center',
          caption: 'A simulated collision. The yellow cones mark the four sprays, called jets.',
        },
      ],
    },
    {
      line: 'Extra collisions bury them.',
      pictures: [
        {
          src: '/img/research/higgs-alone.webp',
          size: [800, 599],
          alt: 'The detector with a few dozen particle tracks from its center',
          caption: 'The collision by itself.',
        },
        {
          src: '/img/research/higgs-crowded.webp',
          size: [800, 600],
          alt: 'The same detector with many more tracks, most of them along the barrel',
          caption: 'With the extra collisions.',
        },
      ],
    },
  ],
  details: [
    [
      'The collider',
      'XCC is a proposal to make Higgs bosons by colliding two beams of very energetic light. Pairs of them would show how the Higgs boson acts on itself.',
    ],
    [
      'What worked best',
      'Two steps together: subtract the energy that the extra collisions add, then remove everything that leaves close to the beam (|cos θ| above 0.8). Most of the clutter went, and the Higgs signal stayed.',
    ],
    [
      'Who did what',
      'I did most of the study of the extra collisions, called pileup, in our team of four.',
    ],
  ],
};
