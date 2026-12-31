// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountTileFilm } from '../js/components/tile-film.js';

let watchers;
let play;

function tile() {
  document.body.innerHTML =
    '<ul><li data-tile-film><a href="./research/am-cvn/"><span class="tile-picture"><img alt=""></span></a></li></ul>';
  return document.querySelector('[data-tile-film]');
}

const settle = () => new Promise((done) => setTimeout(done));
// The first watcher loads the film when the tile is near, the second runs it while in view.
const see = (which, isIntersecting) => watchers[which].report([{ isIntersecting }]);

beforeEach(() => {
  watchers = [];
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(report) {
        this.report = report;
        watchers.push(this);
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the film of the two stars', () => {
  it('loads nothing until the tile is near, and plays only in view', async () => {
    const item = tile();
    mountTileFilm(item);
    expect(item.querySelector('video')).toBeNull();
    see(0, true);
    expect(item.querySelector('.tile-picture video').muted).toBe(true);
    expect(play).not.toHaveBeenCalled();
    see(1, true);
    await settle();
    expect(play).toHaveBeenCalledTimes(1);
    see(1, false);
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it('can be paused with a button that is not part of the link', async () => {
    const item = tile();
    mountTileFilm(item);
    see(0, true);
    see(1, true);
    await settle();
    const button = item.querySelector('button');
    expect(button.closest('a')).toBeNull();
    button.click();
    see(1, true);
    expect(play).toHaveBeenCalledTimes(1);
    button.click();
    expect(play).toHaveBeenCalledTimes(2);
  });

  it('keeps the still picture where the film is refused or motion is reduced', async () => {
    play.mockRejectedValue(Object.assign(new Error(), { name: 'NotAllowedError' }));
    const refused = tile();
    mountTileFilm(refused);
    see(0, true);
    see(1, true);
    await settle();
    expect(refused.querySelector('video, button')).toBeNull();

    watchers = [];
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    mountTileFilm(tile());
    expect(watchers).toHaveLength(0);
  });
});
