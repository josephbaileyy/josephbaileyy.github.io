// A page for each project, at its own address: /research/am-cvn/ and so on.
//
// To add one: write content/pages/<name>.js, list it here, add <path>/index.html holding only
// its PROJECT_PAGE line, its share picture and its line in public/sitemap.xml.
// tests/project-pages.test.js checks that none of those is missing.
//
// The whole page is written at build time and reads without JavaScript. js/project.js only
// adds the figure's animation.
import { escape, prose, siteFooter } from './home.js';
import { amCvn } from './pages/am-cvn.js';
import { dueDiligence } from './pages/due-diligence.js';
import { higgsFactory } from './pages/higgs-factory.js';
import { ligoMirror } from './pages/ligo-mirror.js';
import { neutrinos } from './pages/neutrinos.js';
import { peopleAcrossCameras } from './pages/people-across-cameras.js';
import { predictOwnSuccess } from './pages/predict-own-success.js';
import { splora } from './pages/splora.js';
import { x17 } from './pages/x17.js';

// In the order that each page's Next link follows.
export const projectPages = [
  neutrinos,
  amCvn,
  higgsFactory,
  x17,
  ligoMirror,
  dueDiligence,
  predictOwnSuccess,
  peopleAcrossCameras,
  splora,
];

const site = 'https://josephrbailey.com';
const groups = { research: 'Research', projects: 'Projects' };

function facts(page, url) {
  const [group] = page.path.split('/');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#page`,
        url,
        name: page.title,
        description: page.description,
        isPartOf: { '@id': `${site}/#website` },
        author: {
          '@type': 'Person',
          '@id': `${site}/#joseph`,
          name: 'Joseph Bailey',
          url: `${site}/`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          ['Joseph Bailey', `${site}/`],
          [groups[group], `${site}/#${group}`],
          [page.title, url],
        ].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
      },
    ],
  };
}

// What a scene shows: a photo or plot (src), a drawing (svg), or bars out of 100 as
// [label, value as written, value]. Words over it are placed in percent from its left and top.
function shown({ src, size, alt, svg, bars }) {
  if (bars) {
    return `<dl class="project-bars">${bars
      .map(
        ([label, value, percent]) =>
          `<div style="--value:${percent}%"><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`,
      )
      .join('')}</dl>`;
  }
  if (svg) return `<div class="project-drawing">${svg}</div>`;
  const [width, height] = size;
  return `<img src="${src}" alt="${escape(alt)}" width="${width}" height="${height}" loading="lazy">`;
}

function picture(item) {
  const { caption, labels = [], href, action, film } = item;
  const words = labels
    .map(
      ([text, x, y, side]) =>
        `<span${side ? ` class="from-${side}"` : ''} style="left:${x}%;top:${y}%" aria-hidden="true">${escape(text)}</span>`,
    )
    .join('');
  const more = href
    ? ` <a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(action)}</a>`
    : '';
  const moving = film ? ` data-film="${film[0]}" data-from="${film[1]}"` : '';
  return `<figure${moving}><div class="project-picture">${shown(item)}${words}</div><figcaption>${escape(caption)}${more}</figcaption></figure>`;
}

function scene({ line, pictures }) {
  return `<section><h2>${escape(line)}</h2><div class="project-pictures">${pictures.map(picture).join('')}</div></section>`;
}

// The main picture. One with an address opens it: the whole frame is the link.
function frame({ svg, href, action }) {
  return href
    ? `<a class="research-frame" href="${escape(href)}" aria-label="${escape(action)}">${svg}</a>`
    : `<div class="research-frame">${svg}</div>`;
}

// The longer text is folded, but it is in the page, so it can be searched and found.
function details(items) {
  return `<details class="project-details"><summary>More about how it was done</summary><dl>${items
    .map(([term, text]) => `<dt>${escape(term)}</dt><dd>${prose(text)}</dd>`)
    .join('')}</dl></details>`;
}

function links(items) {
  return `<ul class="project-links">${items
    .map(({ href, label }) => {
      const away = /^https?:|\.pdf$/.test(href);
      return `<li><a href="${escape(href)}"${away ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(label)}</a></li>`;
    })
    .join('')}</ul>`;
}

// The page after this one, so the end of a page isn't a dead end. A page can name its own
// (`next`), when something else on the site suits its visitors better.
function next(page) {
  const [group] = page.path.split('/');
  const at = projectPages.indexOf(page);
  const following = projectPages[(at + 1) % projectPages.length];
  const { href, title } = page.next ?? { href: `/${following.path}/`, title: following.title };
  return `<nav class="project-next" aria-label="More work"><a href="${href}"><small>Next</small>${escape(title)} <span aria-hidden="true">→</span></a><a href="/#${group}">All ${groups[group].toLowerCase()}</a></nav>`;
}

export function renderProjectPage(path) {
  const page = projectPages.find((item) => item.path === path);
  if (!page) throw new Error(`No project page is listed for ${path}`);
  const [group] = path.split('/');
  const url = `${site}/${path}/`;
  const { figure, share } = page;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>${escape(page.title)} | Joseph Bailey</title>
    <meta name="description" content="${escape(page.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Joseph Bailey" />
    <meta property="og:title" content="${escape(page.title)}" />
    <meta property="og:description" content="${escape(page.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${site}${share.image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escape(share.alt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#f9f8f3" />
    <link rel="stylesheet" href="/styles/home.css" />
    <link rel="stylesheet" href="/styles/project.css" />
    <script type="application/ld+json">${JSON.stringify(facts(page, url)).replaceAll('<', '\\u003c')}</script>
  </head>
  <body class="project-page">
    <a class="skip-link" href="#main-content">Skip to the content</a>
    <main id="main-content">
      <nav class="project-home" aria-label="Back to the homepage"><a href="/">Joseph Bailey</a><span aria-hidden="true">/</span><a href="/#${group}">${groups[group]}</a></nav>
      <article id="${page.id}">
        <header id="top">
          <h1>${escape(page.title)}</h1>
          <p class="project-lede">${prose(page.lede)}</p>
          <p class="project-about">${escape(page.about)}</p>
          ${links(page.links)}
        </header>
        <figure class="research-visual ${figure.kind ?? 'research-grid'}">${frame(figure)}<figcaption>${figure.description ? `<span class="visually-hidden">${escape(figure.description)}</span>` : ''}${escape(figure.caption)}</figcaption></figure>
        <dl class="project-facts">${page.facts.map(([value, label]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
        ${page.scenes.map(scene).join('\n        ')}
        ${details([...page.details, ['How the pictures were made', page.figure.making]].filter(([, text]) => text))}
      </article>
      ${next(page)}
      ${siteFooter('/')}
    </main>
    <script type="module" src="/js/project.js"></script>
  </body>
</html>
`;
}
