# The film of AM CVn in 3D

The AM CVn page's first picture plays `public/img/research/amcvn.mp4`: ten seconds, one cycle of the light,
joined up with itself. No telescope can see this close, so it is a drawing, and the card says
so. `js/components/tile-film.js` plays it.

**Measured.** Lengths are to scale, in units of the distance between the stars (about
150,000 km), and the view is from the angle the system is thought to be tilted at. Both are
from Smak 2023 (Acta Astronomica 73, 227; arXiv:2312.16506): masses 0.86 and 0.103 suns, a
disc reaching half way to the companion, seen 69 degrees from above. Roelofs et al. 2006
(MNRAS 371, 1231) got 43 degrees, from a distance Gaia has since revised. The companion fills
its Roche lobe, whose shape is worked out from the mass ratio. The light follows Joseph's
fitted curve, made much stronger (the real change is 3%). The brighter stars behind are the
ones in his image.

**Simulated.** Where the gas is and how it flows. `disc.c` lets about 30,000 parcels of gas go
round these two stars until the companion's pull has made the disc oval, as in published
simulations (Wood et al. 2011, ApJ 741, 105). The film's gas is millions of specks carried by
that flow, so its arms, its changing shape and the way it stretches clumps into threads are the
simulation's. The disc is far more oval (0.25) than the 0.04 Roelofs et al. measured, which
makes its bending easy to see. The stream falls from the companion's tip along the path gravity
gives it, until the simulated disc brakes it, and lands where the braking is strongest.

**The two brightenings.** They are drawn, not simulated. When and how much the light changes is
Joseph's fitted curve, deepened. What lights up follows Wood et al. (section 2.1): first the
disc itself, squeezed on the side away from the companion, then the spot where the stream lands,
brighter when it falls deeper before landing. The two are about opposite in phase, and they note
that AM CVn stars' light is strongly double-humped. Our simulation has both causes: the rest of the disc is heated most at 0.28 of a cycle and the landing place at about
0.64. But they nearly cancel into one main peak, and Joseph's second peak comes later, 0.46 after
the first instead of 0.36.

**The landing spot.** Gas falling faster than sound hits the disc's edge there, splashes on
downstream and in part skims over the edge (Armitage & Livio 1998, arXiv:astro-ph/9707354). Roelofs et al.
see AM CVn's own spot throughout the cycle. How bright, wide and splashy it is here is chosen.

**Exaggerated.** The card's caption says only that some features are. They are the disc's oval
shape (0.25 against 0.04) and the changes in the light (the real ones are 3%), the landing
spot's flare among them.

**Chosen for looks.** The colors (the real disc is blue-white all over, and the companion's
color has never been measured), the companion's surface and how far its gas reaches out, how
wide the stream is, which way it all turns and leans, and the clumps the specks start in and how
far they stray from level circles, which make the wisps. The gas moves at half its real speed.
The companion goes round once per film; really it is 1.02 times per cycle. The fainter stars and
the haze behind are drawn.

## Making it again

```sh
gcc -O3 -march=native -ffast-math -fopenmp disc.c -o disc -lm
./disc 0.12 0.043 0.0115 18000 80 66 3 1 run 1.1 0.0029   # about 25 minutes on four cores
python gas.py run                                         # flow.f32, stars.f32, level.f32
g++ -Ofast -march=native -fopenmp film.cpp -o film
./film film.rgb 1200 700 300 0 300                        # about 30 minutes, 8 GB of memory
ffmpeg -f rawvideo -pix_fmt rgb24 -s 1200x700 -r 30 -i film.rgb \
  -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset slower -crf 18 \
  -tune animation -level 4.0 -refs 4 -aq-mode 3 -pix_fmt yuv420p -colorspace bt709 \
  -color_primaries bt709 -color_trc bt709 -movflags +faststart -an ../../public/img/research/amcvn.mp4
```
