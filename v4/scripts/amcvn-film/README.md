# The film of AM CVn in 3D

The AM CVn card ends on `public/img/research/amcvn.mp4`: ten seconds, one cycle of the light,
joined up with itself. No telescope can see this close, so it is a drawing, and the card says
so. `js/components/amcvn-finale.js` plays it.

**Measured.** Lengths are to scale, in units of the distance between the stars (about
150,000 km), and the view is from the angle the system is thought to be tilted at. Both are
from Smak 2023 (Acta Astronomica 73, 227; arXiv:2312.16506): masses 0.86 and 0.103 suns, a
disc reaching half way to the companion, seen 69 degrees from above. Roelofs et al. 2006
(MNRAS 371, 1231) got 43 degrees, from a distance Gaia has since revised. The companion fills
its Roche lobe, whose surface is worked out from the mass ratio. The light follows Joseph's
fitted curve, made much stronger (the real change is 3%). The brighter stars behind are the
ones in his image.

**Simulated.** How the disc changes shape. `disc.c` lets thousands of parcels of gas go round
these two stars until the companion's pull has made the disc oval, as in published simulations
(Wood et al. 2011, ApJ 741, 105). Its heat then peaks twice a cycle, as AM CVn's light does.
It is far more oval (0.34) than the 0.04 Roelofs et al. measured, which makes its bending easy
to see. A gentler run, near 0.15, gave one broad peak per cycle, not two, so the simulation
doesn't show why AM CVn has two. The light's taller peak is lined up with the simulation's.

**Chosen for looks.** The colors (the real disc is blue-white all over), the companion's
surface and color, which way it all turns and leans, and everything in the gas finer than the
simulation: the streaks and wisps are noise, wound up by the way the gas orbits, at half its
real speed. The companion goes round once per film; really it is 1.02 times per cycle. The
fainter stars and the haze behind are drawn.

## Making it again

```sh
gcc -O3 -march=native -ffast-math -fopenmp disc.c -o disc -lm
./disc 0.12 0.045 0.014 12000 90 74 5 1 run 1.0
python gas.py run            # gas.f32, stars.f32, level.f32
g++ -Ofast -march=native -fopenmp film.cpp -o film
./film film.rgb 1200 700 300 0 300 9     # about 20 minutes on four cores
ffmpeg -f rawvideo -pix_fmt rgb24 -s 1200x700 -r 30 -i film.rgb \
  -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset slower -crf 20 \
  -tune animation -level 4.0 -refs 4 -aq-mode 3 -pix_fmt yuv420p -colorspace bt709 \
  -color_primaries bt709 -color_trc bt709 -movflags +faststart -an ../../public/img/research/amcvn.mp4
```
