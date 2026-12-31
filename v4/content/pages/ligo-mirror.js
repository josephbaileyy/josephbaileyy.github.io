import { researchVisuals } from '../home.js';

// The LIGO note (public/papers/ligo-caltech-report.pdf) is the source for every number here.
const { figure } = researchVisuals['ligo-interferometry'];

export const ligoMirror = {
  path: 'research/ligo-mirror',
  id: 'ligo-interferometry',
  title: 'Measuring a mirror from one photo at Caltech LIGO',
  description:
    'At the Caltech LIGO Laboratory, Joseph Bailey measured a curved mirror’s focal length from the rings of light in a single photograph.',
  share: {
    image: '/img/share/ligo-mirror.jpg',
    alt: 'Glowing red and yellow rings of laser light, above the words: Measuring a mirror from one photo',
  },
  lede: 'Two laser beams make rings where they overlap. The rings in one photo told me how curved a mirror is.',
  about: '2023, Caltech LIGO Laboratory, with Dr. Gabriele Vajente',
  links: [{ label: 'LIGO technical note (PDF)', href: '/papers/ligo-caltech-report.pdf' }],
  figure: {
    svg: figure.svg,
    caption: 'From laser to photo to focal length.',
    making:
      'In the first picture, step 2 is a real photo and step 3 is its measured brightness. The numbers come from another photo of the same rings. The photo and the model’s picture lower down are cropped to about the same size, and their colors are as they are in the note.',
  },
  facts: [
    ['668 mm', 'from one photo'],
    ['670 mm', 'from measuring the beam directly'],
    ['750 mm', 'what the mirror is listed as'],
  ],
  scenes: [
    {
      line: 'A laser beam is split between two mirrors.',
      pictures: [
        {
          src: '/img/research/ligo-setup.webp',
          size: [1200, 675],
          alt: 'A black lab table with a laser, small mirrors and lenses on metal rails',
          caption: 'My setup at Caltech. One mirror is flat, the other is curved.',
        },
      ],
    },
    {
      line: 'Where the beams meet again, they make rings.',
      pictures: [
        {
          src: '/img/research/ligo-photo.webp',
          size: [760, 760],
          alt: 'A photo of a bright yellow spot with red rings around it',
          caption: 'The photo.',
        },
        {
          src: '/img/research/ligo-model.webp',
          size: [400, 400],
          alt: 'A computed picture of a bright yellow spot with red and yellow rings around it',
          caption: 'What my model predicts.',
        },
      ],
    },
  ],
  details: [
    [
      'Why LIGO cares',
      'LIGO finds gravitational waves with lasers and mirrors, so its beams have to be shaped with care. Lenses and curved mirrors do that, and their focal lengths have to be known.',
    ],
    [
      'The method',
      'I wrote a Python model of how a laser beam spreads, bends and overlaps with another. Then I found the ring centers in the photo and looked for the mirror that would make the same rings.',
    ],
    [
      'The three numbers',
      'The photo gave 668 mm. The same mirror measured with a beam profiler, an instrument that records a beam’s width, gave 670 mm. The two agree with each other but not with the 750 mm the mirror is listed as.',
    ],
    [
      'A first test',
      'Before the mirror, I measured a lens known to be 100.0 mm with the beam profiler and got 98.3 mm.',
    ],
    ['The note', 'It is LIGO technical note LIGO-T2300319, from August 2023.'],
  ],
};
