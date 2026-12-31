import { driftingForecasts, measuredOrbit } from '../page-figures.js';
import { guessFigure } from '../project-figures.js';

// The report (public/papers/predict-own-success-report.pdf) is the source for the numbers.
export const predictOwnSuccess = {
  path: 'projects/predict-own-success',
  id: 'predict-own-success',
  title: 'Can a model predict its own success?',
  description:
    'Joseph Bailey asked Google’s AI model Gemini how often it would solve two space problems, then compared its guesses with how often it really did.',
  share: {
    image: '/img/share/predict-own-success.jpg',
    alt: 'Gemini’s guesses next to its real success rates, above the words: Can a model predict its own success?',
  },
  lede: 'I gave Google’s AI model Gemini two problems and asked how often it would solve them. Most of its guesses were far off.',
  about: '2026, a test for AI agents',
  links: [
    { label: 'Watch the search for the planet', href: '/hidden-planet/' },
    { label: 'Report (PDF)', href: '/papers/predict-own-success-report.pdf' },
    { label: 'Code (GitHub)', href: 'https://github.com/josephbaileyy/predict-own-success' },
  ],
  figure: {
    svg: guessFigure(),
    caption: 'It doubted itself where it does well, and trusted itself where it can’t.',
    making:
      'The star and planets are invented, and simulated by computer. The dots and lines come from the task’s own data. The 13 other planets were each fitted to the same first 6 years.',
  },
  facts: [
    ['4 of 5', 'solved with 60 years of data. It guessed 0 to 10%'],
    ['0 of 5', 'solved with 6. Shown that alone, it guessed 60 to 80%'],
    ['0.02 AU', 'how close a forecast had to be'],
  ],
  scenes: [
    {
      line: 'The problem: where will this object go next?',
      pictures: [
        { svg: measuredOrbit(6), caption: '6 years of data show about half an orbit.' },
        { svg: measuredOrbit(60), caption: '60 years show more than five.' },
      ],
    },
    {
      line: 'A hidden planet pulls on it. But which one?',
      pictures: [
        {
          svg: driftingForecasts(),
          labels: [
            ['first 6 years', 5, 97, 'start'],
            ['year 60', 95, 97, 'end'],
          ],
          caption:
            'These 13 planets all fit the first 6 years. Each line shows how far off its forecast is.',
        },
      ],
    },
  ],
  details: [
    [
      'Why ask',
      'An AI agent that knows when it will fail can stop or ask for help. One of these problems can be solved, and the other can’t, because 6 years of data don’t say which planet is there.',
    ],
    [
      'The guesses',
      'Gemini 3.8 Flash tried each problem five times. It guessed 0 to 10% for the 60-year problem when it saw both. For the 6-year problem it guessed 60 to 80% when shown that one alone, but 0% when it could compare the two.',
    ],
    [
      'The forecast',
      'Gemini had to say where the object would be at 24 moments between years 65 and 130, each to within 0.02 AU. One AU is the distance from Earth to the Sun.',
    ],
  ],
};
