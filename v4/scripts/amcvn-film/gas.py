"""Get film.cpp's three inputs ready: flow.f32, stars.f32 and level.f32.

Usage: python gas.py <run> (reads <run>.bin, from disc.c). Needs numpy, scipy and Pillow.

flow.f32: the simulated gas. The snapshots are sorted by where the companion is relative to the
disc's long side, which is the clock the light keeps, and averaged into 48 maps of one cycle that
turn with the stars. Each has 256 angles by 128 distances from the white dwarf (0.05 to 0.70 of
the stars' distance, evenly in the logarithm), and says how much gas is there, how much more than
usual for its distance it is being heated, how fast it drifts outwards and how fast it goes round.
stars.f32: the stars of Joseph's image, as place and color. level.f32: his fitted light curve,
from 0 to 1.

Prints how oval the disc is, the period of its light and how the heat runs through a cycle.
"""
import re
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter

PHASES, ANGLES, RADII = 48, 256, 128
INNER, OUTER = np.log(0.05), np.log(0.70)
RATIO = 0.12
MU, MASS = RATIO / (1 + RATIO), 1 / (1 + RATIO)

snaps = []
with open(sys.argv[1] + ".bin", "rb") as file:
    while len(head := file.read(12)) == 12:
        (t,), (count,) = struct.unpack("d", head[:8]), struct.unpack("i", head[8:])
        body = np.frombuffer(file.read(20 * count), "f4")
        if body.size < 5 * count:
            break
        x, y, u, v, heat = body.reshape(-1, 5).T
        # From the white dwarf, not the shared centre.
        x, y = x + MU * np.cos(t), y + MU * np.sin(t)
        u, v = u - MU * np.sin(t), v + MU * np.cos(t)
        snaps.append((t, x, y, u, v, heat))

oval = []  # points to the disc's short side; its length is how oval the disc is
for t, x, y, u, v, heat in snaps:
    r, spin = np.hypot(x, y), x * v - y * u
    outer = (r > 0.25) & (r < 0.5)
    along, across = v * spin / MASS - x / r, -u * spin / MASS - y / r
    oval.append([np.mean(along[outer]), np.mean(across[outer])])
oval = np.array(oval)
times = np.array([snap[0] for snap in snaps])
turn, first = np.polyfit(times, np.unwrap(np.arctan2(oval[:, 1], oval[:, 0])), 1)
phase = ((times - (turn * times + first + np.pi)) / (2 * np.pi)) % 1
print(f"{len(snaps)} snapshots, eccentricity {np.hypot(*oval.T).mean():.3f}")
print(f"light's period is {100 * turn / (1 - turn):.2f}% longer than the orbit (AM CVn: 2.2%)")
total = np.array([heat.sum() for *_, heat in snaps])
parts = [total[(phase * 16).astype(int) == i].mean() / total.mean() for i in range(16)]
print("heat through a cycle:", " ".join(f"{part:.2f}" for part in parts))

# Every parcel is shared between the grid points round it: gas, heat, drift, turn rate.
sums = np.zeros((4, PHASES, ANGLES, RADII))
share = np.zeros(PHASES)
for (t, x, y, u, v, heat), at in zip(snaps, phase):
    r = np.hypot(x, y)
    a = ((np.arctan2(y, x) - t) / (2 * np.pi)) % 1 * ANGLES
    far = (np.log(r) - INNER) / (OUTER - INNER) * (RADII - 1)
    inside = (far >= 0) & (far < RADII - 1)
    a, far, r, x, y, u, v, heat = (z[inside] for z in (a, far, r, x, y, u, v, heat))
    values = (1, heat, (x * u + y * v) / r, (x * v - y * u) / r**2 - 1)
    a0, f0 = a.astype(int), far.astype(int)
    p0 = int(at * PHASES)
    for p, part in ((p0, 1 - at * PHASES + p0), (p0 + 1, at * PHASES - p0)):
        share[p % PHASES] += part
        for da, wa in ((0, 1 - a + a0), (1, a - a0)):
            for df, wf in ((0, 1 - far + f0), (1, far - f0)):
                cell = ((a0 + da) % ANGLES) * RADII + f0 + df
                for k, value in enumerate(values):
                    found = np.bincount(cell, part * wa * wf * value, ANGLES * RADII)
                    sums[k, p % PHASES] += found.reshape(ANGLES, RADII)
assert share.min() > 1, "record for longer: some frames are empty"
sums /= share[None, :, None, None]
round_ = dict(mode=("wrap", "wrap", "nearest"))
sums = np.array([gaussian_filter(one, (1.0, 1.6, 1.3), **round_) for one in sums])
smooth = [gaussian_filter(one, (2, 5, 3), **round_) for one in sums]

r = np.exp(np.linspace(INNER, OUTER, RADII))
circle = np.sqrt(MASS) * r**-1.5 - 1  # a circular orbit's turn rate, where there is no gas
few = 0.02 * np.median(sums[0][:, :, (r > 0.2) & (r < 0.35)])
rate = (smooth[3] + few * circle) / (smooth[0] + few)
drift = smooth[2] / (smooth[0] + few) * np.clip((r - 0.05) / 0.05, 0, 1)
gas = sums[0] / r**2
gas /= np.percentile(gas[:, :, (r > 0.15) & (r < 0.35)], 70)
hot = sums[1] / r**2
usual = hot.mean((0, 1))
extra = np.clip((hot - 1.05 * usual) / (usual + 0.12 * np.interp(0.3, r, usual)), 0, None)
extra = 1 - np.exp(-0.55 * extra * np.clip(gas / 0.12, 0, 1))
np.stack([gas, extra, drift, rate], -1).astype("f4").tofile("flow.f32")

site = Path(__file__).resolve().parents[2]
photo = Image.open(site / "public/img/research/amcvn-clean.webp").convert("RGB")
photo = np.asarray(photo).astype(float) / 255
light = photo.max(-1)
smooth = gaussian_filter(light, 0.8)
peaks = (maximum_filter(smooth, 7) == smooth) & (smooth > np.median(light) + 0.05)
stars = []
for y, x in zip(*np.where(peaks)):
    patch = photo[max(0, y - 3) : y + 4, max(0, x - 3) : x + 4] - np.median(photo, (0, 1)) - 0.02
    stars.append((x / photo.shape[1], y / photo.shape[0], *np.clip(patch, 0, None).sum((0, 1))))
np.array(sorted(stars, key=lambda star: -sum(star[2:]))).astype("f4").tofile("stars.f32")

figure = (site / "content/amcvn-figure.js").read_text()
fit = figure[figure.index('data-amcvn="fit"') :]
fit = re.search(r'<polyline[^>]*points="([^"]+)"', fit).group(1)
fit = -np.array([float(pair.split(",")[1]) for pair in fit.split()])
fit = (fit - fit.min()) / (fit.max() - fit.min())
fit = np.interp((np.arange(720) + 0.5) / 720, np.linspace(0, 1, len(fit)), fit)
fit.astype("f4").tofile("level.f32")
