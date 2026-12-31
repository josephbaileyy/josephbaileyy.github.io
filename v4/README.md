# Current portfolio

The current site is an editorial homepage in this directory; `about.html` only
redirects to it. The earlier collision-chamber page (`/lab/`) and the Notes pages
were removed in December 2026.

From the repository root:

```sh
npm run dev       # http://localhost:5177
npm run build     # v4/dist
npm run preview   # http://localhost:4177
npm test
npm run lint
npm run test:e2e  # run with the preview server already running
npm run test:e2e:coursework # coursework filters, colors, and no-JavaScript fallback
```

The homepage is rendered at build time by `content/home.js`. The first visit in a tab opens
on the greeting, the photos and "How long do you have?" (`content/opening.js`,
`js/components/opening.js`): "30 sec" plays a short
film over the page and then leaves the whole page (see "The 30-second film"), "All of it" or
scrolling shows the page, and its minutes are counted at build. With reduced motion, "30 sec"
shows a short list instead. Links to a section,
reduced motion and no JavaScript skip the opening; `/#hello` replays it. The section links
sit under the introduction and stay pinned to the top once you scroll past it,
with the section in view marked, and none marked above the first section (`js/components/nav.js`). The home page has no top row
and opens on the introduction (Notes pages keep a row with a link home); Probability, Concept Space and the CV are linked
from the footer (the CV also from the introduction, and Probability from its tile). Research leads with
the neutrino work: a full-width unfolding schematic whose button opens the demo, one line, one number and the observatory card.
Everything else, in Research and in Projects alike, is a tile: a picture, a title and one short line, and the whole tile
opens the project's page (`tiles` in `content/home.js`). Projects without a tile are named in one line under them. The AM CVn tile
plays a small film of the two stars over its own first frame, only while it is on screen, with a pause button
(`js/components/tile-film.js`); it stays still with reduced motion or data saving. On phones that tile takes the whole width.

## Project pages

Nine projects have a page of their own, such as `/research/am-cvn/` and `/projects/splora/`. `content/project-pages.js` writes
each one at build time, head included, from its file in `content/pages/`: a figure, three facts, then the story as pictures
with one short line each, and the longer text folded. The pages read without JavaScript; `js/project.js` only adds the
figure's motion. `content/page-figures.js` draws their small pictures (counts, a balance, orbits), `styles/project.css` holds their look, and
`tests/project-pages.test.js` keeps the open text short and checks that no page misses its sitemap line, share picture or links.

## Figures

On phones the words inside the research and project pictures are larger (about 12 to 14 px on screen): `.on-wide` words are left
out, `.on-phone` ones take their place, and a label's `--phone` says where it moves (`styles/home.css`).
All research figures share the site palette and carry no visible caption or kind tag (each is labelled well enough to stand alone, and the full description stays for screen readers):
the X17 schematic and the LIGO focal-length diagram (which holds a real ring photo, its measured brightness and a
beam model fitted to it) come from `scripts/research-schematics.py` (writes
`content/research-figures.js`; `scripts/ligo-rings.py` prepares the photo and measures it); the Higgs factory card is a
drawing of one event in three dimensions (`js/components/higgs-scene.js`, made into the still figure by `content/higgs-event.js`);
the AM CVn card is the real light curve folded on its
1050 s period, drawn by `scripts/amcvn-folded-svg.py` from the light curve
behind the final report (writes `content/amcvn-figure.js`; that CSV is not public, and the one in
physics-100-project is an earlier run with different dots). The X17 schematic is a small simulation
made for the figure, in the shape of the ones in Joseph's talk, and is labelled as simulated. All five research figures move when JavaScript is on
and motion is allowed, and stay still otherwise: in the unfolding schematic what happened (dashed,
because nobody sees it) and what was measured hold still, and each estimated track sways inside a
pale wedge, the range the blurred measurement leaves possible, only while it is on screen
(`js/components/unfolding-motion.js`), slowly enough to need no pause button; the AM CVn card shows how the light curve was made, once, with no fades,
when it first comes into view: a real image of the field, with measured star colors, is cleaned with the May 20 flat, its sky glow subtracted, and closes in on the star,
which crosses the night leaving a dot per image (`js/components/amcvn-frame.js`; pictures from `scripts/amcvn-frames.py`);
then the night in time order slides smoothly into one cycle, then
the means are drawn from left to right, then the fit line and its shading (`js/components/amcvn-fold.js`) and stay there, because the finished wave is the point. The two stars move in the page's first picture below instead, with a pause button (`js/components/tile-film.js`; a film, `img/research/amcvn.mp4`, drawn frame by frame by `scripts/amcvn-film/`, whose README says what is measured, simulated or chosen and how to make it again); where it can't play by itself the still picture stays. The X17 card shows the search the same way, once: simulated dots are drawn from left to right, then the background learned from them, then the test signal rises from it (`js/components/x17-search.js`). The Higgs factory card draws two beams of light until they meet, the particles that fly out of the Higgs bosons there, then the pileup over them, then the low angles the cut removes grow and what the pileup left there goes pale, while the camera moves slowly round it all (`js/components/pileup-cut.js`). The LIGO card draws the light through the setup, the rings from their centre, their brightness beside a line reaching across the photo, then the fitted beam model and the result (`js/components/ligo-rings.js`). A button in each of these four figures' corners replays it (`js/components/replay-button.js`). They never play together: the first in view goes first and the others follow in page order, unless the visitor points at one that is waiting (`js/components/figure-turns.js`). These four play on their projects' own pages, where each is the only one. The figure on tracking people across cameras plays the same way on its page: someone walks through its three camera views, unmarked in each new one until the line from the last reaches them (`js/components/camera-walk.js`, which moves the still figure in `content/project-figures.js`). The 400-meter hurdles card has a “Run the race” button: Joseph's 52.17 through the runner's
eyes, in real time, drawn in 3D over the photo. Every hurdle comes at Joseph's own recorded time
(`content/hurdles-race.js`, from `public/data/acc-2025-400mh-splits.csv`); the track has a standard track's measurements; the lane,
the light and how the head moves are drawn (`js/components/hurdles-pov.js`, `hurdles-camera.js`, `hurdles-scene.js`; plain WebGL 2, loaded on the press).
With reduced motion there is no button. All
records and disclosures work without JavaScript. Hash links open any enclosing
disclosures when JavaScript is available. The homepage loads no Three.js or Rapier.

The homepage course atlas shows one dot per course (63 courses, 67 enrollments: the
October 10, 2026 transcript plus six Winter 2027 enrollments). `content/coursework.js`
holds full titles, quarters, units, subject groupings, and related work; it contains no
grades or student identifiers. Quarter status (`completed`, `in-progress`, `upcoming`) is a
dated snapshot, so update it each term. Dots stack by quarter, sorted by area.
Dots wear their area's color, the same circle as on the area's button (`areaColors` in `content/course-colors.js`).
Pressing an area fades the others and shows its subject colors, which only have to differ within that area; pointing at a subject or pressing it lights its dots. Upcoming courses are hollow rings. Hovering,
focusing, or tapping a dot opens a card with the full title, quarters, related work, and,
when the public record has concepts for it, a link to `learning/space/?course=<when>-<CODE>`,
which highlights that course in Concept Space. Cards work without JavaScript through
`:hover` and `:focus-within`. With JavaScript the chart is one Tab stop, and the arrow keys, Home and End move between dots.

The "What I'm Currently Doing" checklist is hidden by `showNow` in `content/home.js`;
set it to `true` to restore the section and its page-index link.

## The 30-second film

"30 sec" on the homepage plays a 35-second animated introduction. It is drawn live in the
browser, so there is no video file and nothing to render: edit, push to `main`, done.

- **Words and times:** `content/intro-film.js`. Each line is `[appears, leaves, words]`, in
  seconds. The same file has the highlight colors and the code the agents type.
- **Scenes:** `js/film/film.js`, one block per scene, with that scene's times at its top.
  Colors are at the top of the file. Scenes are drawn in a wide (1920 x 1080) or tall
  (1080 x 1350) frame, and backgrounds reach the edges of any screen.
- **Joseph, the runner and the saxophone:** `js/film/drawing.js`.
- **Playing it:** `js/components/intro-film.js` (pause, sound, skip, and handing the greeting
  over from the page and back).
- **Sound:** `public/audio/intro-film-pathetique-voice.m4a`, Joseph's voice over Joseph's own recording of
  the slow movement of Beethoven's Pathétique Sonata (bars 1 to 8, December 30, 2026, cleaned of hum).
  The piano alone is `public/audio/intro-film-pathetique.m4a`, and the falling notes come from
  `public/audio/pathetique-notes.json`. The first version, over the Bach fugue, used
  `intro-film-voice.m4a` and `intro-film.m4a`, which are still there.
- **Another piece:** the scenes follow the music through `pace` in `content/intro-film.js`, pairs of
  a second in the film and the time in the drawings that falls on it. Change those pairs, the line times,
  `music`, `notes` and `lastNote`; no drawing has to change.

To look at one moment, run `npm run dev`, press "30 sec" and pause.

If a line's words or time change, the voice has to change with them. Read the lines again while
the film plays with its sound off, then lay the reading over the piano, both starting at zero.
The piano steps back while the voice speaks:

```sh
ffmpeg -i v4/public/audio/intro-film-pathetique.m4a -i voice.wav -filter_complex \
  "[1]loudnorm=I=-18,aresample=48000,pan=stereo|c0=c0|c1=c0,asplit[v][key]; \
   [0]aresample=48000[p]; \
   [p][key]sidechaincompress=threshold=0.01:ratio=6:attack=80:release=600[m]; \
   [m][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.9" \
  -b:a 128k v4/public/audio/intro-film-pathetique-voice.m4a
```

## The three short demos

`/unfolding/`, `/hidden-planet/` and `/case-explorer/` each play by themselves: one picture, and a few lines that appear
under it and stay. Nobody has to press anything. A visitor may make one guess at the start; the scene waits a few
seconds for it and goes on either way. `public/quick.js` runs all three (pause, replay, the guess, and a finished still
picture for people who ask for less motion), and `public/quick.css` holds their look. Each page's own script only draws
the picture for a given time. Longer text goes in the one "How it works" fold, and the fuller page each demo grew from
is linked there: `unfolding/long.html`, `hidden-planet/long.html` and `case-explorer/runs.html`. Those keep the short
page's address as their canonical one. The demos link to each other in a loop. No build step.

- **Which result would you trust?** (`unfolding/quick-unfolding.js`) reads the worked example in `unfolding/story.js`.
  Result A is its first step (the guess) and Result B its last. Each card opens on its total, which then splits into
  the mistakes behind it, from slow particles to fast.
- **Is there a hidden planet?** (`hidden-planet/quick-planet.js`) moves the planet round its orbit until the predicted
  dots land on the ones that were seen; those never move. `search.js` holds the object's best orbit for each spot on the way; `node v4/scripts/hidden-planet-search.mjs` makes
  it from `data.json`. `orbits.js` holds the orbit maths for both planet pages.
- **Will the AI check first?** (`case-explorer/quick-cases.js`) shows the shortage from the first frame, before any words
  are read. It reads `quick-data.js`, which
  `node v4/scripts/case-explorer-quick-data.mjs` makes from `trials.js`; run it again if that file changes. Old links to one
  recorded run (`/case-explorer/#experiment=...`) go on to `runs.html`.

## Hidden-planet experiment, the long version

`/hidden-planet/long.html` (`public/hidden-planet/`) is a standalone interactive page built on
the predict-own-success task, in four steps: look at six years of a perturbed orbit;
pick a model on those six years (just the star, then up to three planets with chosen
mass, distance and position) and lock it in; do the same with all sixty years; see both forecasts
for years 65 to 130 beside Gemini 3.8 Flash's real forecasts from the task runs and the
true position, with a button back to the sixty-year model for another try. The models are fitted live
by a small N-body integrator in `orbits.js` (checked against the task's REBOUND truth to
1e-9 AU); on the six-year view differences from the star-only orbit are drawn 50 times larger,
and on the sixty-year view each measurement's miss from the model is drawn 20 times
larger, as the figures say. Under each figure the page gives the model's typical miss in AU, so a visitor can tell they are getting closer. The page of
“Can a model predict its own success?” links it. `data.json` holds only real task data, Gemini's forecasts and REBOUND fits; rebuild
it with `python v4/scripts/hidden-planet-data.py /path/to/predict-own-success` (needs
numpy, scipy and rebound).

## Observatory card

The neutrino entry ends with a small dark card in the research observatory's look
(`.observatory-card` in `styles/home.css`) that links to `/status/research.html` (not `/status/`, which loads the larger owner page first and then redirects). That page and
its data are published by a separate Pages project on the same domain, not by this
build, so `js/components/observatory.js` reads `/status/status.json` in the browser
and fills in how many agents are running and the last check-in. It leaves out
the milestones, whose names are the agents' working words. As on the observatory, colour
means status only: green running, a dashed gray dot when the check-in is stale. Without JavaScript, or when the file can't be read (as in local
preview), the card keeps its built-in sentence and link. The homepage e2e check
skips `/status/` in its local-link check.

## Probability reader

`/probability/` is the standalone, login-free probability companion, linked from
shared navigation. Its runtime lives in `public/probability/` and is copied as-is
through Vite. Edit the canonical private course repository, then use
`scripts/sync-probability.mjs` as documented in the root README. Do not independently
rewrite this snapshot or add personal notes to it.

## Content and assets

- `content/research.js`, `projects.js`, `experience.js`, and `education.js` hold
  the existing records. `content/home.js` supplies concise homepage contributions,
  the homepage layout and educational explanation. `content/personal.js` holds editable first-person introduction and music copy. Keep both in sync
  when changing facts. Research dates come from the shared records; project dates
  are omitted where none have been supplied.
- `public/papers/` and `public/resume.pdf` are the directly linked evidence.
  The CV is the supplied two-page `Bailey-Physics-CV-v4.pdf` (Dec 24, 2026),
  with three small edits made on Dec 25: the Mission control link, "Can a Model
  Predict Its Own Success?", and "four recovery strategies". On Dec 27 AM CVn
  became "verifying", and the MINERvA match became "182 of 205" muon momentum bins.
- `public/agentabstain/` is the standalone CS 329Z paper-video page (embedded
  video, slides PDF and the experiment code ZIP), served at `/agentabstain/`. It is
  a copied snapshot of the reviewed submission materials: replace the files from
  that source rather than rewriting them in place.
- `public/img/home/with-camera.jpg`, `amcvn-fit.png`, and
  `public/img/unfolding/face2024.png`, `face2025.png` were copied unchanged from
  the user-supplied design handoff. The camera photo remains the social preview.
- The header Instagram carousel is a stack of prints built from
  `content/instagram.js` and local covers in `public/img/instagram/`, saved from the
  public @josphbailey profile (October 7, 2026; the December 21, 2026 post added that
  day). This is a curated snapshot, not an automatically synchronized feed. To add
  a post, save its cover as `<post-id>.jpg` (4:5) and add its ID, date, label, and alt
  text at the top of the records. The top photo opens its Instagram post in a new
  tab; the profile chip (photo, handle, Instagram mark) opens the profile. Visitors
  can drag the top print and fling it to either side; a short drag springs back.
  Arrow buttons and keyboard Left/Right do the same toss, with wraparound: the top
  print swings out and tucks in at the back (no motion with reduced motion). Each
  print keeps its own tilt (seeded from the post ID), and a thrown print lands at a
  new angle. A record marked `pinned: true` opens the stack (currently the
  November 4, 2025 Stanford track photo); the rest follow newest first. Each print
  carries its posting date (month/day/year) on its white edge in Joseph's own
  handwriting: `content/jo-hand.js` holds digit strokes traced from Joseph's homework
  and drawn with one even pen width, and the dates are built as inline SVG at
  build time, so no font is loaded. Without JavaScript the first post and the
  profile link remain usable. No Instagram script, token, or third-party widget
  service is loaded.
- The main pages use local Outfit for headings and a native system sans-serif stack
  with Google Sans Flex as a fallback for text, navigation, and plots. Dates and code
  use Google Sans Code. These match the font families on tania.dev (checked October 10, 2026). No remote font service is requested. Licenses
  remain in `public/fonts/`. The greeting's own letters are also inlined in `styles/home.css`
  (`Outfit Greeting`), so it never changes font while the page loads; new greeting words need a new cut.
- Instagram photos appear only inside the header widget. The track card uses
  `public/img/home/track-start.png`, copied unchanged from the supplied image. Project previews
  `public/img/projects/splora-chart.webp` and `lord-model.webp` are complete,
  high-resolution crops of the original poster figures, linked to the full PDFs.
  `public/img/projects/lord-architecture.svg` reflows that same architecture into
  two rows for the LoRD thumbnail: per-frame DINO encoding above temporal
  aggregation, BNNeck, and cosine retrieval. The original labels and options
  are retained. Thumbnail frames preserve each figure's aspect ratio. The soccer graph
  is an explicitly labelled illustrative SVG, not measured model output.
- `public/img/projects/neutrino-video.webp` is an unaltered frame at 1:40 from
  the supplied V14 platform master of _The Proton Hidden in Plastic_, resized
  to 960 × 540. The video card links directly to the published YouTube film;
  it loads no embedded player or third-party script.
- `public/img/projects/agentabstain-video.webp` is the AgentAbstain video's opening
  slide, rendered from the slides PDF in `public/agentabstain/` at 960 × 540. The
  homepage tile uses `agentabstain-thumbnail.webp`.
- The music card links to the user-supplied Chino Hills HS 2023 indoor drumline
  show and includes the confirmed piano performance of Bach's Fugue No. 2 in
  C minor, BWV 847 (The Well-Tempered Clavier, Book I). The native audio player
  uses `public/audio/fugue.m4a` with `preload="none"` and no autoplay.

## Educational toy

The homepage no longer embeds this toy: “Which result would you trust? Watch the demo”
links to `/unfolding/` (see "The three short demos"), whose long version is `public/unfolding/long.html` (synthetic data, one
slider, no build step). `story.js` there holds its one worked example (the guess, the data,
every unfolding step); the graphs, cards and sentences all read their numbers from it, and
Results A and B are the slider's two ends. The notes below describe the earlier embedded toy, whose modules
stay in `js/demos/` for their unit tests. The interface has just two examples, one Play/Pause/Replay button,
and an iteration slider. Four images show the weighted estimate and reference
truth before the detector, with simulated detector output and measured data
below. Reference truth is always visible for comparison and never used to fit.
The event, histogram, per-step, and extra settings interfaces have been removed.
Method details are collapsed by default. Playback starts only on request, pauses
when its disclosure or enclosing disclosure closes, and pauses when the page is
hidden. Switching examples resets to the starting simulation.

`js/demos/unfolding.js` renders the images from `js/demos/omnifold-replay.js`.
The default is a three-color illustration of a hurdler. Its 100,000 simulated
event pairs and 100,000 synthetic data events have two position coordinates and
a categorical color feature. The detector adds Gaussian position noise (width
0.040) and misidentifies color with probability 0.20, selecting either other
category equally. The mild response uses width 0.015 and confusion probability
0.08. A shifted, broadened, recolored prior has full support and overlaps the
target. The interface offers two fixed examples: this distorted hurdler with the
stronger response, and the original-color intensity portrait with mild blur and
color confusion. Green, terracotta and ochre denote event categories, not learning stages.

`public/data/unfolding/` contains four version-2 color exports (`hurdler`/`flat`
and `015`/`040`) and the previous version-1 photo exports. The portrait preset
uses the intensity-channel model (`photo-intensity-015`, version 2). Other
response strengths, the uniform prior, continuous RGB (`photo-rgb`, version 3),
and grayscale (`photo`, version 1) exports remain for reference, but are not
choices in the interface.
Every experiment has 12 full iterations. Two separate neural-network
classifiers implement detector-space density-ratio estimation and truth-space
reweighting. Every iteration exports three beats: detector reweight, pairwise
pullback, truth learning/push. Two deliberately coincident truth events have
different detector outcomes, so their detector weights can differ while the
truth classifier assigns them the same weight.

The browser replays the computed weights and interpolates between beats for
motion. It does not retrain models, move the events, or use hidden truth to fit.
The completed-iteration slider selects full iterations. The portrait plays to its
independent-detector-validation stopping point (iteration 3); the hurdler shows
all 12 iterations. All exported later frames remain available for scientific
checks and reference, outside the visitor interface.
`unfolding-density.js` applies the same small, separable smoothing filter, fixed
tone curve (power 0.7), and saturation cap to every panel and iteration. It mixes
the three palette colors in proportion to their weighted density; it never uses
the reference to render a simulation estimate. Display scale is 0.0007 per
96×96 cell for color and 0.00175 per 64×64 cell for portraits. The reference projection utility sums channels for x/y or displays three masses
for color; these display bins do not feed the classifiers. All event features remain fixed, including both truth and
detector colors; weights change the joint distribution rather than recoloring
individual events. The exports retain a 2,048-event subset for inspecting paired weights; image
summaries use all events. Images crop
to [0,1]², while all detector outcomes enter training.

The original-color portrait now uses a joint (x, y, color-channel) density.
Each photo's three nonnegative RGB planes are normalized together, so their
relative color intensities are part of the learned distribution. The source
photo has simulated channel gains [0.80, 1.00, 1.20] and 5% uniform support;
no target pixels determine this prior. 995,328 stratified simulation points
cover all 96×96×3 cells, with initial importance weights from the source density.
The measured sample contains 995,328 unit-weight events sampled from the target
density and passed through the same detector response as the simulation.
Spatial blur widths are 0.040/0.015 and channel-confusion probabilities 0.35/0.15.
A mistaken channel is replaced by either other channel equally. This coupling
requires iterative correction of the deliberate color-calibration bias.

At each of the two learning steps, three independently initialized 128×128
SiLU classifiers are trained, then their class probabilities are averaged before
converting to a ratio. Fourier position frequencies are 1, 2, 4, 8, 16, 32; channel
inputs are one-hot. Adam uses learning rate 0.0015,
up to 1,000 steps in iteration 1 and 500 later, batch size 8,192, and checkpoint
early stopping. Logits are clipped to [-4,4] before ensemble probability
averaging. The 60/20/20 split separates training, checkpoint validation, and
independent detector stopping diagnostics. The suggested iteration is the
first completed iteration within 0.002 TV of the best independent detector
score, measured in 24×24×3 cells on [-0.2,1.2]², including smeared tails.
This predeclared toy heuristic is not an uncertainty estimate or a universal
OmniFold stopping rule. Hidden truth does not choose checkpoints or stopping.

The intensity export has three probability-density planes, not conditional RGB
moments. The renderer convolves each plane with one fixed seven-tap filter (approximately 1.3 display cells wide) and
adds the weighted red, green, and blue intensities with an opaque alpha channel.
One brightness scale, derived solely from the original source photo's total
intensity, is held fixed across panels and iterations. Clipping is the usual
RGB display limit. The target is therefore displayed at the same integrated
brightness as the source; no target-dependent brightness or sharpening is
applied to the estimate. Stratification reduces simulation display noise without
moving events. The starting-simulation toggle changes only the displayed image.

The RGB portrait is trained on one million simulation events and one million
synthetic data events, using the original `face2024.png` and `face2025.png`.
An event has `(x,y,r,g,b)` features. Positions are uniform within the image;
truth RGB values have narrow Gaussian noise (width 0.02) around the original
pixel colors. Simulation starts from the older photo, with 55% of events drawing
color from random pixels in that same older photo. An independent 5% uniform-RGB
component and RGB jitter (width 0.06) provide broad support. No target colors
enter construction of the starting simulation. Detector noise is 0.015/0.040
in position and 0.045/0.090 in each RGB channel, clipped to [0,1].

Version-3 image grids contain event mass and three sums of weight times RGB,
not four probability channels. Rendering smooths those sums and divides by mass
to show the conditional mean color, with opaque pixels where events exist.
The same fixed display smoothing applies to simulation, data, and reference;
it never blends in the target. Spatial histograms use the mass plane alone.
RGB intensity histograms use separate 64-bin summaries of all events, including
detector events outside the spatial image window. Event pairs keep all five
features per level, including identical truth features for the two twins.

Reproduce the exports from the repository root with a Python environment containing
NumPy, Pillow, SciPy and PyTorch:

```sh
python v4/scripts/train-intensity-unfolding.py --sigma .015 --device mps
python v4/scripts/train-intensity-unfolding.py --sigma .040 --device mps
python v4/scripts/train-rgb-unfolding.py --sigma .015 --device mps
python v4/scripts/train-rgb-unfolding.py --sigma .040 --device mps
python v4/scripts/train-color-unfolding.py --sigma .040 --prior hurdler
python v4/scripts/train-color-unfolding.py --sigma .040 --prior flat
python v4/scripts/train-color-unfolding.py --sigma .015 --prior hurdler
python v4/scripts/train-color-unfolding.py --sigma .015 --prior flat
python v4/scripts/train-unfolding.py --sigma .040 --prior photo --steps 240
python v4/scripts/train-unfolding.py --sigma .055 --prior photo --steps 240
python v4/scripts/train-unfolding.py --sigma .055 --prior uniform --steps 240
python v4/scripts/train-unfolding.py --sigma .015 --prior photo --steps 240
python v4/scripts/train-unfolding.py --sigma .015 --prior uniform --steps 240
```

The RGB recipe uses two 128-unit SiLU hidden layers, Fourier features of position
and RGB, Adam at 0.0015, up to 600 optimizer steps in the first iteration and 300
later, and held-out BCE checkpoint selection. The local GPU is used by default;
`--device cpu` supports systems without Apple's MPS backend. Metadata records
conditional RGB RMSE for display diagnostics only. It does not choose models or
iterations from reference-image agreement. Floating-point GPU results may differ
slightly across systems. The grayscale comparison has 40,000 events per sample.

The seed is 714. Networks have Fourier position features and two SiLU hidden
layers: 96 units plus one-hot color inputs for the illustration, 64 units for
the portrait. The color trainer uses at most 360 optimizer steps per classifier
in the first iteration, 180 later, with validation early stopping; the portrait
uses 240/120. Weighted binary cross entropy, held-out validation early stopping, and
clipped log-ratios bound classifier capacity and extreme weights. Both classifier
copies of each truth event stay in the same train/validation split. Normalization
keeps mean simulation weight at one. Metadata records losses, training steps,
effective sample size, descriptive smoothed histogram distances and the binary
buffer's SHA-256 digest. Reference-distance diagnostics are computed only for
export; model selection uses validation loss. The default's first iteration
accounts for about 54% of its 12-iteration reduction in the descriptive smoothed
joint-distribution distance. This is a toy diagnostic, not a measure of accuracy
or a training target. The remaining difference is visible rather than replaced
by the reference at the end of playback.

Playback starts only with Play and stops on closing either enclosing disclosure
or hiding the browser tab. Initial-data failures allow a retry; settings failures
preserve the current experiment and allow retrying the requested configuration.
The toy is synthetic, with position/color features: acceptance losses, backgrounds,
uncertainties and real MINERvA events are excluded. Later iterations can amplify
sampling and classifier fluctuations; no perfect recovery or monotonic improvement
is claimed.

The former histogram-ratio engine (`js/demos/omnifold-engine.js`) and July 16
presentation adaptation (`js/demos/unfolding-iteration.js`) remain as reference
implementations. The shared interactive experiment uses the neural classifier
exports instead.

## Concept Space

`/learning/space/` is the map of concepts from courses and projects. The older Learning Atlas and study atlas addresses redirect to it.

See [Concept Space](../docs/CONCEPT_SPACE.md) for how to read it and the refresh commands.
