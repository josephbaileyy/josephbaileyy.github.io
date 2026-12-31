import {
  crossSectionFigure,
  neutrinoCheck,
  unfoldingCaption,
  unfoldingSchematic,
} from '../home.js';
import { dots } from '../page-figures.js';

export const neutrinos = {
  path: 'research/neutrinos',
  id: 'minerva-omnifold',
  title: 'Measuring how neutrinos hit atoms',
  description:
    'Joseph Bailey uses machine learning on 4.1 million collisions from Fermilab’s MINERvA detector to measure how neutrinos hit atoms.',
  share: {
    image: '/img/share/neutrinos.jpg',
    alt: 'One particle collision drawn three times: what happened, the blurred measurement and the estimate, above the words: Measuring how neutrinos hit atoms',
  },
  lede: 'Neutrinos slip through almost everything. I measure what happens when one doesn’t.',
  about: '2026 to now, with Prof. Benjamin Nachman, on data from Fermilab’s MINERvA detector',
  links: [
    { label: 'Try the demo', href: '/unfolding/' },
    { label: 'Watch the AI agents at work', href: '/status/' },
    { label: 'Code (GitHub)', href: 'https://github.com/josephbaileyy/MINERvA-OmniFold' },
  ],
  figure: {
    // One layout for wide screens and one for phones; the styles show one of them.
    svg: unfoldingSchematic('wide') + unfoldingSchematic('tall'),
    description: unfoldingCaption,
    kind: 'research-visual--lead',
    caption: 'The detector blurs every collision. Machine learning works back to what happened.',
    making:
      'The first picture is a drawing of one collision, not a recorded one. The dots are a count: 182 of the 205 results.',
  },
  facts: [
    [neutrinoCheck.value, neutrinoCheck.label],
    ['4.1 million', 'neutrino collisions'],
    ['5 variables', 'measured together, in progress. MINERvA’s result has 2'],
  ],
  scenes: [
    {
      line: 'First, I check it against the published answer.',
      pictures: [
        {
          svg: dots({
            total: 205,
            marked: 182,
            across: 41,
            label: '205 dots, 182 of them blue',
          }),
          caption: 'Each dot is one result. The 182 blue ones are within 10% of MINERvA’s.',
        },
      ],
    },
    {
      line: 'The answer is an area.',
      pictures: [
        {
          svg: crossSectionFigure,
          // 3.066e-38 in the analysis note of December 27, 2026, against 3.039e-38 published.
          caption:
            '3.07 × 10⁻³⁸ cm²: it stands for a neutrino’s chance of a hit. That’s 1% above MINERvA’s published total.',
        },
      ],
    },
    {
      line: 'The detector is made of plastic.',
      pictures: [
        {
          src: '/img/projects/neutrino-video.webp',
          size: [960, 540],
          alt: 'Frame from the film: hydrogen atoms around carbon nuclei in a plastic molecule',
          caption: 'I made a five-minute film about why that helps.',
          href: 'https://www.youtube.com/watch?v=AqWGbHiEFBw',
          action: 'Watch The Proton Hidden in Plastic',
        },
      ],
    },
  ],
  details: [
    [
      'Why it matters',
      'Big experiments like [DUNE](https://lbnf-dune.fnal.gov/) (Deep Underground Neutrino Experiment) need to know what happens when a neutrino does hit an atom. I measure that with data from [MINERvA](https://minerva.fnal.gov/), a detector at Fermilab.',
    ],
    [
      'The method',
      'I use OmniFold, a machine-learning method that keeps every collision instead of sorting them into bins first. It starts from a simulation and corrects it until it agrees with what the detector recorded.',
    ],
    [
      'The number',
      'Physicists call that area a cross section. The larger it is, the more often neutrinos hit. This one adds up all the results.',
    ],
    [
      'What’s still open',
      'The five variables together pass the first checks, but their uncertainties are still being worked out, so they can’t be quoted as a measurement yet. An analysis note is in preparation.',
    ],
    [
      'Support',
      'I presented this work to the MINERvA collaboration in July 2026. A 2026 Stanford Major Grant supports it.',
    ],
    [
      'Read more',
      'My [class paper on OmniFold](/papers/neutrino-unfolding.pdf) explains the method (Physics 191, March 2026).',
    ],
  ],
};
