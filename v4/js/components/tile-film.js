// The two stars of AM CVn, circling in their tile on the homepage.
//
// The tile's picture is the film's first frame, so the film starts from it without a jump. It
// is a small copy of the one that the project's own page ends on (scripts/amcvn-film/). It loads
// only when the tile is near, runs only while it is on screen, and can be paused. With reduced
// motion or data saving, or where the film can't play by itself, the picture stays.

import { pauseButton } from './pause-button.js';

const FILM = '/img/research/amcvn-tile.mp4';

export function mountTileFilm(item) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const still = item?.querySelector('.tile-picture img');
  if (
    !still ||
    !('IntersectionObserver' in window) ||
    reduce?.matches ||
    navigator.connection?.saveData
  )
    return { destroy() {} };

  let film = null;
  let button = null;
  let seen = false;
  let paused = false;

  const destroy = () => {
    near.disconnect();
    sight.disconnect();
    reduce?.removeEventListener?.('change', destroy);
    film?.pause();
    film?.remove();
    button?.remove();
    film = null;
  };

  // Plays or holds the film, whichever fits now. The first time it runs, the button joins it.
  const update = () => {
    if (!film) return;
    if (!seen || paused) {
      film.pause();
      return;
    }
    film.play().then(
      () => {
        if (button || !film) return;
        button = pauseButton('film of the two stars', (held) => {
          paused = held;
          update();
        });
        item.append(button);
      },
      // Pausing while it is still starting also lands here; only a refusal ends it.
      (error) => {
        if (error.name === 'NotAllowedError' || error.name === 'NotSupportedError') destroy();
      },
    );
  };

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      film = document.createElement('video');
      film.muted = true;
      film.loop = true;
      film.playsInline = true;
      film.disablePictureInPicture = true;
      film.setAttribute('aria-hidden', 'true');
      film.addEventListener('error', destroy);
      film.src = FILM;
      still.after(film);
      update();
    },
    { rootMargin: '300px 0px' },
  );
  const sight = new IntersectionObserver(
    (entries) => {
      seen = entries.at(-1).isIntersecting;
      update();
    },
    { threshold: 0.2 },
  );
  near.observe(item);
  sight.observe(still.parentElement);
  reduce?.addEventListener?.('change', destroy);
  return { destroy };
}
