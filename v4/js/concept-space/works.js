// Projects with a page of their own, by the entry in the record that came out of each one.
// A project shows on a land when that entry used an idea that lives there.
export const works = [
  {
    entry: 'am-cvn-report',
    title: 'Two stars, 17 minutes a lap',
    href: '/research/am-cvn/',
    picture: 'share/am-cvn.jpg',
    across: 12,
  },
  {
    entry: 'ligo-caltech-report',
    title: 'A mirror, from one photo',
    href: '/research/ligo-mirror/',
    picture: 'share/ligo-mirror.jpg',
  },
  {
    entry: 'minerva-benchmark',
    title: 'How neutrinos hit atoms',
    href: '/research/neutrinos/',
    picture: 'share/neutrinos.jpg',
    across: 8,
  },
  {
    entry: 'xcc-pileup-poster',
    title: 'Clutter at a Higgs factory',
    href: '/research/higgs-factory/',
    picture: 'share/higgs-factory.jpg',
  },
  {
    entry: 'diligence',
    title: 'Does the AI check first?',
    href: '/projects/due-diligence/',
    picture: 'share/due-diligence.jpg',
  },
  {
    entry: 'lord-report',
    title: 'People across cameras',
    href: '/projects/people-across-cameras/',
    picture: 'share/people-across-cameras.jpg',
  },
  {
    entry: 'splora-report',
    title: '1% of a language model',
    href: '/projects/splora/',
    picture: 'share/splora.jpg',
  },
  {
    entry: 'x17-bump-hunt-apsfws',
    title: 'Hunting for X17',
    href: '/research/x17/',
    picture: 'share/x17.jpg',
  },
  // `across` is which part of a wide picture shows in a small frame, from 0 to 100.
  {
    concept: 'varsity_sport',
    title: 'The 400-meter hurdles',
    href: '/#athletics',
    picture: 'home/track-start.webp',
  },
  // Subjects without a project show one of their ideas, drawn in pictures.js.
  { concept: 'cube_symmetry_group', title: '24 ways to turn a cube', draw: 'cubes' },
  { concept: 'fourier_series', title: 'A square, built from waves', draw: 'waves' },
  { concept: 'dfa', title: 'A machine that reads', draw: 'machine' },
];
