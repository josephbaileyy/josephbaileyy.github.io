// The script on every project page. It only adds motion to the page's figure: each mount
// looks for its own project and does nothing on the other pages.
import { mountAmcvnFold } from './components/amcvn-fold.js';
import { mountCameraWalk } from './components/camera-walk.js';
import { mountLigoRings } from './components/ligo-rings.js';
import { mountPileupCut } from './components/pileup-cut.js';
import { mountTileFilm } from './components/tile-film.js';
import { mountUnfoldingMotion } from './components/unfolding-motion.js';
import { mountX17Search } from './components/x17-search.js';

mountUnfoldingMotion(document.getElementById('minerva-omnifold'));
mountAmcvnFold(document.getElementById('am-cvn-photometry'));
const film = document.querySelector('[data-film]');
if (film) {
  mountTileFilm(film, {
    picture: '.project-picture',
    src: film.dataset.film,
    from: Number(film.dataset.from),
  });
}
mountPileupCut(document.getElementById('collider-ml-slac'));
mountX17Search(document.getElementById('x17-bump-hunting'));
mountLigoRings(document.getElementById('ligo-interferometry'));
mountCameraWalk(document.querySelector('#lord .research-frame > svg'));
