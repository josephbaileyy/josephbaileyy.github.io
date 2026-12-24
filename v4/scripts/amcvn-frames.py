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

How they are shown:
  - The sky's own glow is subtracted from the clean image, as photometry does around each
    star, so what is left is stars on black. Only light standing 4.5 times above the noise
    is kept.
  - The image was taken through one filter (V), so it holds brightness but no color. The
    stars in COLORS get the color measured for them (B-V), as a black body of that color
    index, with the differences made stronger (BOOST). Every other star stays white.
  - The glow around the stars is the image's own starlight, blurred.
  - The glow of the sky and the flat have no color either: brightness maps to NIGHT, a run
    of blues, and brighter always stays brighter.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

root = Path(sys.argv[1]) / "analysis"
out = Path(__file__).resolve().parent.parent / "public/img/research"
W, H = 1200, 610  # the 480 x 244 patch the animation shows, from the top of the frame, at 2.5x

# The calibrated image, inside the figure's axes.
rgb = np.asarray(
    Image.open(root / "am_cvn/photometry/sequence_X42421BZ/AM_CVn_sequence_reference_overlay.png").convert("RGB")
).astype(float)[44:937, 133:1473]
drawn = Image.fromarray(((np.ptp(rgb, axis=2) > 6) * 255).astype(np.uint8))
drawn = np.asarray(drawn.filter(ImageFilter.MaxFilter(5))) > 0
clean = rgb.mean(axis=2)
sky = np.median(clean[~drawn])
usable = ~drawn & (np.asarray(Image.fromarray(clean.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) < sky + 25)
# The circle drawn round the brightest star hides the star's own edge: bridge it from the
# star's white disc to the glow just outside the circle.
yy, xx = np.mgrid[: clean.shape[0], : clean.shape[1]]
r = np.hypot(xx - 1013.6, yy - 295.5)
ring = drawn & (r < 13)
clean[ring] = np.interp(r[ring], [8.7, 13], [255, np.median(clean[~drawn & (r > 12) & (r < 14.5)])])
drawn &= ~ring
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

# Stars with a measured color: detector x and y, and B-V.
COLORS = {
    "AM CVn": (502.9, 1283.9, -0.23),  # SIMBAD value, as given by Wikipedia
    # The class's comparison stars, from AAVSO sequence X42421BZ (analysis/am_cvn/aavso).
    "96": (1808.5, 1067.7, 0.509),
    "112": (1273.2, 1329.0, 0.716),
    "125": (389.7, 1174.7, 0.587),
    "143": (826.9, 1385.3, 0.635),
    "144": (285.1, 1362.1, 0.609),
    # AT-HYG 3.2 (astronexus, CC BY-SA 4.0), placed with the comparison stars' coordinates.
    "TYC 3018-2532-1": (843.0, 732.0, 0.323),
    "TYC 3018-2435-1": (2168.0, 1009.0, 1.128),
}
BOOST = 3.6
SPACE = "#05060d"
NIGHT = ["#02030a", "#0a1230", "#1d2f63", "#4a64a4", "#a9bde0", "#f4f7ff"]
LMS = np.array([[0.41222147, 0.53633254, 0.05144599], [0.2119035, 0.68069955, 0.10739696], [0.08830246, 0.28171884, 0.6299787]])
LAB = np.array([[0.21045426, 0.79361779, -0.00407205], [1.9779985, -2.42859221, 0.45059371], [0.02590404, 0.78277177, -0.80867577]])


def oklab(light):
    return LAB @ np.cbrt(LMS @ light)


def hex_oklab(color):
    c = np.array([int(color[i : i + 2], 16) for i in (1, 3, 5)]) / 255
    return oklab(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4))


def star_tint(bv):
    """OKLab a and b of a black body with this B-V, against daylight white (6504 K)."""
    kelvin = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62))
    wave = np.array([612, 549, 465]) * 1e-9
    body = lambda t: 1 / (np.exp(0.014388 / (wave * t)) - 1)
    light = body(kelvin) / body(6504)
    return BOOST * oklab(light / light.max())[1:]


def blur(a, sigma):
    reach = int(4 * sigma + 1)
    kernel = np.exp(-(np.arange(-reach, reach + 1) ** 2) / (2 * sigma**2))
    along = lambda b: np.apply_along_axis(np.convolve, 1, np.pad(b, ((0, 0), (reach, reach)), "edge"), kernel / kernel.sum(), "valid")
    return along(along(a).T).T


spread = lambda a: 1.4826 * np.median(np.abs(a - np.median(a)))

# The sky's glow: the median of 60-pixel blocks, which stars hardly move, smoothed.
clean, dusty, grey = (a.astype(float) for a in (clean, dusty, grey))
B = 60
rows, columns = -(-H // B), -(-W // B)
blocks = np.array([[np.median(clean[y * B : (y + 1) * B, x * B : (x + 1) * B]) for x in range(columns)] for y in range(rows)])
sky = np.asarray(Image.fromarray(blocks.astype(np.float32)).resize((columns * B, rows * B), Image.BICUBIC))[:H, :W]
above = clean - blur(sky, 30)

# Where there is a star, and how bright: 0 to 1, where the figure's own white is 1.
found = blur(above, 2.2)
near = blur((found > 4.5 * spread(found)).astype(float), 2) > 0.12
near = np.clip(blur(near.astype(float), 1.2), 0, 1)
soft = blur(above, 1.3)
stars = blur(np.clip((soft - spread(soft)) / (158 - spread(soft)), 0, 1) * near, 0.8)
core = np.clip(np.arcsinh(8 * stars) / np.arcsinh(8), 0, 1)
halo = np.clip(0.75 * blur(stars, 4) + 1.5 * blur(stars, 11), 0, 1)
bright = 1 - (1 - 0.97 * core) * (1 - halo)

yy, xx = np.mgrid[:H, :W]
tint = np.zeros((2, H, W))
for name, (x, y, bv) in COLORS.items():
    away = np.hypot(xx - x * W / 2392, yy - (1596 - y) * W / 2392)
    tint[:, away < (18 if name == "AM CVn" else 34)] = star_tint(bv)[:, None]
tint = np.array([blur(t, 1.5) for t in tint])


def night(levels, low, high):
    stops = np.array([hex_oklab(color) for color in NIGHT])
    u = np.clip((levels - low) / (high - low), 0, 1)
    return np.array([np.interp(u, np.linspace(0, 1, len(stops)), stops[:, i]) for i in range(3)])


def with_stars(ground):
    # Color is strongest in the glow and pales toward the core, as in a photo.
    shown = np.clip(2.2 * bright, 0, 1) * (1 - 0.62 * np.clip((bright - 0.55) / 0.45, 0, 1))
    lightness = ground[0] + (1 - ground[0]) * bright - 0.5 * np.hypot(*tint) * shown
    return np.array([lightness, *(ground[1:] * (1 - bright) + tint * shown)])


def picture(lab):
    light = np.clip(np.linalg.inv(LMS) @ (np.linalg.inv(LAB) @ lab.reshape(3, -1)) ** 3, 0, 1)
    rgb = np.where(light <= 0.0031308, light * 12.92, 1.055 * light ** (1 / 2.4) - 0.055)
    return Image.fromarray((rgb.T.reshape(H, W, 3) * 255).round().astype(np.uint8))


space = np.repeat(hex_oklab(SPACE), H * W).reshape(3, H, W)
glow = blur(dusty - above * near, 2.6)
pictures = {
    "clean": with_stars(space),
    "dusty": with_stars(night(glow, 45, 205)),
    "flat": night(blur(grey, 1.3), -10, 262),
}
for name, lab in pictures.items():
    path = out / f"amcvn-{name}.webp"
    picture(lab).save(path, quality=82, method=6)
    print(path.name, path.stat().st_size // 1024, "KB")
