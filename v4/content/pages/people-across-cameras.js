import { camerasFigure } from '../project-figures.js';

// The report and poster (public/papers/lord-*.pdf) are the source for every number here.
export const peopleAcrossCameras = {
  path: 'projects/people-across-cameras',
  id: 'lord',
  title: 'Does time information help track people across cameras?',
  description:
    'Joseph Bailey and two classmates taught an AI vision model to recognize the same person on different cameras, and tested whether time information helps.',
  share: {
    image: '/img/share/people-across-cameras.jpg',
    alt: 'Three camera views with the same person marked in each, above the words: Does time information help track people across cameras?',
  },
  lede: 'Not in our test. Averaging the video frames worked better than learning which ones matter.',
  about: 'Spring 2026, with Andres Garcia and Anand Krishnan',
  links: [
    { label: 'Poster (PDF)', href: '/papers/lord-poster.pdf' },
    { label: 'Report (PDF)', href: '/papers/lord-report.pdf' },
    { label: 'Code (GitHub)', href: 'https://github.com/anandkrishnan27/lord' },
  ],
  figure: {
    svg: camerasFigure(),
    caption: 'The task: find the same person again on another camera.',
    making: 'The camera views are drawn. No real footage is shown.',
  },
  facts: [
    ['6', 'cameras in the test videos'],
    ['1,191', 'people to tell apart'],
    ['76.7%', 'our best matching score'],
  ],
  scenes: [
    {
      line: 'A small add-on taught the model to recognize people.',
      pictures: [
        {
          bars: [
            ['Without it', '1.8%', 1.8],
            ['With it', '76.7%', 76.7],
          ],
          caption: 'Matching score (mAP), out of 100%.',
        },
      ],
    },
    {
      line: 'Plain averaging did a little better.',
      pictures: [
        {
          bars: [
            ['Average the frames', '76.7%', 76.7],
            ['Learn which frames matter', '75.1%', 75.1],
          ],
          caption: 'It is also simpler: 2.6 million trained numbers instead of 15.2 million.',
        },
      ],
    },
  ],
  details: [
    [
      'The model',
      'DINOv2 is a general vision model from Meta. We left it as it was and trained a small add-on (LoRA) on MARS, a standard set of videos for this task.',
    ],
    [
      'Why time didn’t help',
      'Once the add-on was trained, the frames of one person already looked nearly the same to the model, so there was little left to gain from choosing between them.',
    ],
    [
      'What it doesn’t show',
      'We tried one way of using time, with up to 12 frames at once. More frames or another method could still help.',
    ],
    ['The name', 'We call the project LoRD: LoRA-adapted re-identification with DINO.'],
  ],
};
