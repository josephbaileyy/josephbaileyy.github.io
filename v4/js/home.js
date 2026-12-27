import { mountInstagramCarousel } from './components/instagram.js';
import mountPianoRoll from './components/piano-roll.js';
import { mountCourseAtlas } from './components/course-atlas.js';
import mountNav from './components/nav.js';
import { mountObservatory } from './components/observatory.js';
import { mountConceptPreview } from './components/concept-preview.js';
import { mountUnfoldingMotion } from './components/unfolding-motion.js';
import { mountX17Search } from './components/x17-search.js';
import { mountPileupCut } from './components/pileup-cut.js';
import { mountAmcvnFold } from './components/amcvn-fold.js';
import { mountLigoRings } from './components/ligo-rings.js';
import { mountCameraWalk } from './components/camera-walk.js';
import { mountHurdlesPov } from './components/hurdles-pov.js';
import { mountOpening } from './components/opening.js';

mountInstagramCarousel(document.querySelector('[data-instagram]'));
mountObservatory(document.querySelector('[data-observatory]'));
mountUnfoldingMotion(document.querySelector('.research-visual--lead'));
mountX17Search(document.getElementById('x17-bump-hunting'));
mountPileupCut(document.getElementById('collider-ml-slac'));
mountAmcvnFold(document.getElementById('am-cvn-photometry'));
mountLigoRings(document.getElementById('ligo-interferometry'));
mountCameraWalk(document.querySelector('.preview-lord'));
mountHurdlesPov(document.getElementById('athletics'));
mountOpening(document.querySelector('.length'));

// Highlight the section in view. When the section row scrolls sideways (phones),
// keep the highlighted link visible without moving the page.
const pageIndex = document.querySelector('.page-index');
if (pageIndex) {
  const ids = [...pageIndex.querySelectorAll('a[href^="#"]')].map((a) => a.hash.slice(1));
  mountNav(pageIndex, ids.map((id) => document.getElementById(id)).filter(Boolean), {
    onChange(link) {
      if (pageIndex.scrollWidth <= pageIndex.clientWidth) return;
      const left = link ? link.offsetLeft - (pageIndex.clientWidth - link.offsetWidth) / 2 : 0;
      pageIndex.scrollTo({ left, behavior: 'smooth' });
    },
  });
}
mountPianoRoll(document.querySelector('#music'));

const nowItems = document.querySelector('[data-now-items]');
if (nowItems) {
  const showStaleNotice = () => {
    for (const task of nowItems.querySelectorAll('[data-now-transient]')) task.hidden = true;
    document.querySelector('[data-now-fallback]').hidden = false;
  };
  const remaining = Number(nowItems.dataset.expires) - Date.now();
  if (remaining <= 0) showStaleNotice();
  else setTimeout(showStaleNotice, remaining);
}

// The recording stays unloaded with the page. Once the music card is close to
// the viewport, fetch only its metadata so the player shows the real duration
// instead of 0:00.
const recording = document.querySelector('#music audio');
if (recording && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (recording.preload === 'none' && recording.paused && !recording.currentTime) {
        recording.preload = 'metadata';
        recording.load();
      }
    },
    { rootMargin: '300px 0px' },
  );
  observer.observe(recording);
}
mountCourseAtlas(document.querySelector('[data-course-atlas]'));
mountConceptPreview(document.querySelector('[data-concept-preview]'));

// Section links and Back to top glide to their target. Only these clicks animate,
// so the page never smooth-scrolls on its own; reduced motion jumps instead.
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
document.addEventListener('click', (event) => {
  const link = event.target.closest?.('.page-index a[href^="#"], .page-index-name, footer a[href="#top"]');
  if (!link || event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: reduceMotion?.matches ? 'auto' : 'smooth', block: 'start' });
  history.pushState(null, '', link.hash);
});

// Deep links to a figure reveal its native disclosure without intercepting
// anchor navigation or taking control of scrolling.
function revealLinkedExplanation() {
  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  const target = document.getElementById(id);
  if (target instanceof HTMLDetailsElement) target.open = true;
  let ancestor = target?.parentElement;
  while (ancestor) {
    if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
    ancestor = ancestor.parentElement;
  }
}

addEventListener('hashchange', revealLinkedExplanation);
revealLinkedExplanation();
