import { researchVisuals } from '../home.js';
import { balance } from '../page-figures.js';

// The talk (public/papers/x17-bump-hunt-apsfws.pdf) is the source for every number here.
const { figure } = researchVisuals['x17-bump-hunting'];

export const x17 = {
  path: 'research/x17',
  id: 'x17-bump-hunting',
  title: 'Searching for the hypothetical X17 particle',
  description:
    'Joseph Bailey built a method to search for the hypothetical X17 particle at Jefferson Lab, and tested it by hiding a fake signal in simulated data.',
  share: {
    image: '/img/share/x17.jpg',
    alt: 'Simulated data with a small bump at 17 MeV, above the words: Searching for the X17 particle',
  },
  lede: 'Some experiments see hints of a new particle. To get ready for the search, I hid a fake one in simulated data and found it.',
  about: '2025, for Jefferson Lab’s X17 search, with Emrys Peets',
  links: [
    { label: 'Talk (PDF)', href: '/papers/x17-bump-hunt-apsfws.pdf' },
    { label: 'What is the X17?', href: 'https://en.wikipedia.org/wiki/X17_particle' },
  ],
  figure: {
    svg: figure.svg,
    caption: 'Simulated data, not a measurement. The bump is the test signal.',
    making:
      'The dots in the first picture are a new simulation modeled on the one in my talk. The balance is a drawing: 17 MeV is about 33 times an electron’s 0.511 MeV.',
  },
  facts: [
    ['17 MeV', 'where the hints are, and the test signal'],
    ['40 days', 'of data taking, simulated'],
    ['Oct 2025', 'presented at a physics meeting'],
  ],
  scenes: [
    {
      line: 'It would weigh as much as 33 electrons.',
      pictures: [{ svg: balance(), caption: 'If it exists.' }],
    },
    {
      line: 'The method learns the smooth part by itself.',
      pictures: [
        {
          src: '/img/research/x17-learned.webp',
          size: [686, 470],
          alt: 'A jagged blue line of event counts that falls as mass rises, with a smooth red line through its middle and a pale red band around it',
          caption: 'Red is what it learned, with how sure it is. A new particle would stick out.',
        },
      ],
    },
  ],
  details: [
    [
      'The hints',
      'Experiments in Hungary first saw too many pairs of electrons and positrons near 17 MeV. Groups in Vietnam and Russia have reported signs of it too. Nobody knows yet whether it is a new particle.',
    ],
    [
      'The method',
      'A bump hunt usually needs a formula for the smooth background. I used Gaussian process regression, which learns the background from the data and says how sure it is at each point.',
    ],
    [
      'What’s next',
      'The goal is a package that Jefferson Lab’s experiment can use on its own data. These tests used simulated data only.',
    ],
    [
      'Who did what',
      'I built on code by Aidan Hsu and presented this work with Emrys Peets at the American Physical Society’s Far West Section meeting at UC Santa Cruz on October 12, 2025.',
    ],
  ],
};
