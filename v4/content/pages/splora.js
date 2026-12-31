import { oneInAHundred } from '../page-figures.js';

// The report and poster (public/papers/splora-*.pdf) are the source for every number here.
export const splora = {
  path: 'projects/splora',
  id: 'splora',
  title: 'SPLoRA: training 1% of a language model',
  description:
    'Joseph Bailey and Maya Vendhan trained about 1% of the language model GPT-2 to spot paraphrases and write sonnets, and it kept up with training all of it.',
  share: {
    image: '/img/share/splora.jpg',
    alt: '100 squares with one colored, above the words: Training 1% of a language model',
  },
  lede: 'GPT-2 is made of 124 million numbers. We trained about 1% as many, and it did about as well.',
  about: 'Winter 2026, with Maya Vendhan, for Stanford’s CS 224N',
  links: [
    { label: 'Report (PDF)', href: '/papers/splora-report.pdf' },
    { label: 'Poster (PDF)', href: '/papers/splora-poster.pdf' },
    { label: 'Code (GitHub)', href: 'https://github.com/josephbaileyy/splora' },
  ],
  figure: {
    svg: oneInAHundred(),
    caption: 'One square in 100: that’s how much we trained.',
    making: 'The first picture is a count: 1.33 million of 124 million is about 1 in 100.',
  },
  facts: [
    ['1.33 million', 'numbers trained'],
    ['124 million', 'numbers in the model'],
    ['2 tasks', 'paraphrases and sonnets'],
  ],
  scenes: [
    {
      line: 'It spots when two questions mean the same thing.',
      pictures: [
        {
          bars: [
            ['Training 1%', '88.8%', 88.8],
            ['Training everything', '89.3%', 89.3],
          ],
          caption: 'Answers it got right.',
        },
      ],
    },
    {
      line: 'It writes Shakespeare-style sonnets, too.',
      pictures: [
        {
          bars: [
            ['Training 1%', '41.9', 41.94],
            ['Training everything', '40.4', 40.417],
          ],
          caption: 'How close they come to Shakespeare’s own, out of 100 (chrF).',
        },
      ],
    },
  ],
  details: [
    [
      'The method',
      'LoRA (low-rank adaptation) leaves the model as it is and trains small extra pieces beside it. We wrote our own version and tried it in different parts of the model.',
    ],
    [
      'What we found',
      'Adapting two kinds of layers together, attention and MLP, worked best for both tasks. The other settings had to be chosen for each task.',
    ],
    [
      'What to keep in mind',
      'Each setting was run once, so small differences may be chance. The sonnet score compares short runs of letters. It doesn’t judge the poetry.',
    ],
    [
      'Who did what',
      'I built GPT-2 and the paraphrase part. Maya Vendhan built the sentiment and sonnet parts.',
    ],
  ],
};
