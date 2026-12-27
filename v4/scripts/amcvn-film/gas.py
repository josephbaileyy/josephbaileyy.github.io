"""Get film.cpp's three inputs ready: gas.f32, stars.f32 and level.f32.

Usage: python gas.py <run> (reads <run>.bin, from disc.c). Needs numpy, scipy and Pillow.

gas.f32: the simulated disc. The snapshots are sorted by where the companion is relative to
the disc's long side, which is the clock the light keeps, and averaged into 48 maps of one
cycle that turn with the stars. Each has 512 angles by 192 distances from the white dwarf
(0.04 to 0.66 of the stars' distance, evenly in the logarithm), and says how much gas is
there and how much more than usual for its distance it is being heated. stars.f32: the stars
of Joseph's image, as place and color. level.f32: his fitted light curve, from 0 to 1.

Prints the disc's shape, the period of its light and how the heat runs through a cycle.
"""
import re
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter

FRAMES, SIZE, REACH = 48, 144, 0.70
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
    oval.append([np.mean((v * spin / MASS - x / r)[outer]), np.mean((-u * spin / MASS - y / r)[outer])])
oval = np.array(oval)
times = np.array([snap[0] for snap in snaps])
turn, first = np.polyfit(times, np.unwrap(np.arctan2(oval[:, 1], oval[:, 0])), 1)
phase = ((times - (turn * times + first + np.pi)) / (2 * np.pi)) % 1
print(f"{len(snaps)} snapshots, eccentricity {np.hypot(*oval.T).mean():.3f}")
print(f"light's period is {100 * turn / (1 - turn):.2f}% longer than the orbit (AM CVn: 2.2%)")
for name, inside in (("whole disc", 0), ("beyond 0.2", 0.2)):
    total = np.array([heat[np.hypot(x, y) > inside].sum() for _, x, y, _, _, heat in snaps])
    parts = [total[(phase * 16).astype(int) == i].mean() / total.mean() for i in range(16)]
    print(name, "heat through a cycle:", " ".join(f"{part:.2f}" for part in parts))

gas, hot = np.zeros((2, FRAMES, SIZE, SIZE))
share = np.zeros(FRAMES)
edges = np.linspace(-REACH, REACH, SIZE + 1)
for (t, x, y, _, _, heat), at in zip(snaps, phase):
    across, along = (y * np.cos(t) - x * np.sin(t)), (x * np.cos(t) + y * np.sin(t))
    here, _, _ = np.histogram2d(across, along, [edges, edges])
    warm, _, _ = np.histogram2d(across, along, [edges, edges], weights=heat)
    f = int(at * FRAMES)
    for frame, part in ((f, 1 - at * FRAMES + f), ((f + 1) % FRAMES, at * FRAMES - f)):
        share[frame] += part
        gas[frame] += part * here
        hot[frame] += part * warm
assert share.min() > 1, "record for longer: some frames are empty"
soft = dict(sigma=(1, 1.5, 1.5), mode=("wrap", "nearest", "nearest"))
gas = gaussian_filter(gas / share[:, None, None], **soft)
hot = gaussian_filter(hot / share[:, None, None], **soft)

r = np.geomspace(0.04, 0.66, 192)
angle, far = np.meshgrid(np.arange(512) / 512 * 2 * np.pi, r, indexing="ij")
at = [(side / REACH + 1) / 2 * SIZE - 0.5 for side in (far * np.sin(angle), far * np.cos(angle))]
gas, hot = [np.array([map_coordinates(m, at, order=1) for m in maps]) for maps in (gas, hot)]
gas /= np.percentile(gas[:, :, (r > 0.15) & (r < 0.35)], 70)
usual = hot.mean((0, 1))
extra = np.clip((hot - 1.05 * usual) / (usual + 0.12 * np.interp(0.3, r, usual)), 0, None)
extra = 1 - np.exp(-0.55 * extra * np.clip(gas / 0.12, 0, 1))
np.stack([gas, extra], -1).astype("f4").tofile("gas.f32")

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
