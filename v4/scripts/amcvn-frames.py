"""Write the three pictures the AM CVn animation opens on (public/img/research/amcvn-*.webp).

Usage: python amcvn-frames.py <physics-100-project checkout>
Needs numpy and Pillow. The raw FITS frames are not public, so this reads two real
figures from that repository, both drawn from the May 20, 2026 data:

  - AM_CVn_sequence_reference_overlay.png: one calibrated V-band image of the AM CVn
    field. The labels and circles drawn on it are painted over with nearby sky.
  - flat_4s_masked_clipmean.png: the combined May 20 flat that calibrated that image.

The dots on the card come from the final run, which used the April 16 flats. Those show
the same rings in the same places (page 5 of the slides), and differ by about 0.3%.

amcvn-clean.webp is the calibrated image, amcvn-flat.webp the flat, and
amcvn-dusty.webp the calibrated image multiplied back by the flat, which undoes the
division and gives the image as it was before flat-fielding. All show the same patch.

The strength of the flat's marks is not a choice: the sky was about 315 counts (peak
raw pixel against flux for the unsaturated stars, less a bias of 502), and pixel noise
was 9.4 counts (from flux_err), which sets the grey scale of the figure at about 0.2
counts per level. So a 1% dip in the flat is about 16 grey levels. The flat figure
clips its darkest 2%, so the deepest rings are drawn slightly shallower than they were.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

root = Path(sys.argv[1]) / "analysis"
out = Path(__file__).resolve().parent.parent / "public/img/research"
W, H = 840, 427  # the 480 x 244 patch the animation shows, from the top of the frame, at 1.75x

# The calibrated image, inside the figure's axes.
rgb = np.asarray(
    Image.open(root / "am_cvn/photometry/sequence_X42421BZ/AM_CVn_sequence_reference_overlay.png").convert("RGB")
).astype(float)[44:937, 133:1473]
drawn = Image.fromarray(((np.ptp(rgb, axis=2) > 6) * 255).astype(np.uint8))
drawn = np.asarray(drawn.filter(ImageFilter.MaxFilter(5))) > 0
clean = rgb.mean(axis=2)
sky = np.median(clean[~drawn])
usable = ~drawn & (np.asarray(Image.fromarray(clean.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) < sky + 25)
for dy, dx in ((34, 0), (-34, 0), (0, 60), (0, -60), (50, 70), (-50, -70), (70, -40)):
    source = np.roll(usable, (dy, dx), (0, 1))
    fill = drawn & source
    clean[fill] = np.roll(clean, (dy, dx), (0, 1))[fill]
    drawn &= ~fill
print("labels left unpainted:", int(drawn.sum()), "pixels")

# The flat, inside its axes, as a fraction of its median.
grey = np.asarray(Image.open(root / "calibration/flat_4s_masked_clipmean.png").convert("L")).astype(float)[107:733, 21:959]
P99 = 1.0206  # analysis/calibration/flat_qc.csv
flat = 1 + (grey - np.median(grey)) * (P99 - 1) / (np.percentile(grey, 99) - np.median(grey))
print("flat, 2nd to 99th percentile:", np.percentile(flat, [2, 99]).round(4))

size = (W, round(W * clean.shape[0] / clean.shape[1]))
fit = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize(size, Image.LANCZOS))[:H]
clean, flat, grey = fit(clean), fit(flat), fit(grey)
SKY, COUNTS_PER_LEVEL = 315, 0.2
dusty = clean + SKY * (flat - 1) / COUNTS_PER_LEVEL
dusty = np.where(clean > 235, clean, dusty)  # star cores are white either way

for name, picture in (("clean", clean), ("dusty", dusty), ("flat", grey)):
    path = out / f"amcvn-{name}.webp"
    Image.fromarray(np.clip(picture, 0, 255).astype(np.uint8)).save(path, quality=42, method=6)
    print(path.name, path.stat().st_size // 1024, "KB")
