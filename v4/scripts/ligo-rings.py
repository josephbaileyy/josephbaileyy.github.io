"""Prepares the ring photo for the LIGO card from Joseph's technical note. Needs numpy,
Pillow and pdfimages (poppler).

Takes the full-size photo of figure 7 out of public/papers/ligo-caltech-report.pdf, finds
the centre of the rings, crops round it, and colours it by brightness alone: brighter
light is always a lighter colour. Writes public/img/research/ligo-rings.webp, and prints
the average brightness at every second pixel from the centre, which is RINGS in
research-schematics.py.
"""
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

PUBLIC = Path(__file__).resolve().parent.parent / "public"
HALF = 270  # pixels from the centre to the crop's edge
# Brightness to colour, dark to light.
RAMP = [(60, "#052b29"), (100, "#0f5f59"), (150, "#4fb3a5"), (225, "#f2fffa")]

with tempfile.TemporaryDirectory() as folder:
    pdf = PUBLIC / "papers/ligo-caltech-report.pdf"
    subprocess.run(["pdfimages", "-f", "8", "-l", "11", "-png", pdf, f"{folder}/p"], check=True)
    photos = [Image.open(f) for f in sorted(Path(folder).glob("*.png"))]
    photo = next(p for p in photos if p.size == (1390, 1038)).convert("L")
light = np.asarray(photo).astype(float)
ys, xs = np.indices(light.shape)


def average(cx, cy, reach=250):
    """Average brightness all the way round, at each whole pixel from (cx, cy)."""
    r = np.round(np.hypot(xs - cx, ys - cy)).astype(int)
    near = r <= reach
    return np.bincount(r[near], light[near]) / np.bincount(r[near])


# The centre is where the averaged rings come out sharpest.
glow = np.clip(light - np.percentile(light, 80), 0, None)
centre = (round((glow * xs).sum() / glow.sum()), round((glow * ys).sum() / glow.sum()))
for step in (8, 3, 1):
    around = [(centre[0] + i * step, centre[1] + j * step) for i in range(-4, 5) for j in range(-4, 5)]
    centre = max(around, key=lambda c: np.var(np.diff(average(*c)[10:])))
cx, cy = centre
print("centre", centre)
print(", ".join(f"{v:.0f}" for v in average(cx, cy)[::2]))

crop = light[cy - HALF : cy + HALF, cx - HALF : cx + HALF]
stops = [level for level, _ in RAMP]
colour = np.stack([np.interp(crop, stops, [int(c[i : i + 2], 16) for _, c in RAMP]) for i in (1, 3, 5)], -1)
out = PUBLIC / "img/research/ligo-rings.webp"
Image.fromarray(colour.round().astype(np.uint8)).save(out, quality=82, method=6)
print("wrote", out, out.stat().st_size)
