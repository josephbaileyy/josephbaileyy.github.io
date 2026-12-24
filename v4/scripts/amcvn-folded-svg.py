"""Write v4/content/amcvn-figure.js: AM CVn's light curve folded on the superhump period.

Usage: python amcvn-folded-svg.py <light curve CSV>
The CSV is the light curve behind the final report and slides: differential_light_curve.csv
as written by the project's final notebook (amcvn_final.ipynb), which cleans the images with
the April 16, 2026 flats. It is not in a public repository. The CSV of that name in
josephbaileyy/physics-100-project is an earlier run with the May 20 flats, and gives
different dots. Needs numpy only.

Same fit as amcvn-figure.py: weighted least squares of a constant plus fundamental
plus first harmonic at the report's period of 1050.05 s. Every good image is drawn
(faint, repeated over two cycles), with the mean in ten phase bins per cycle.
"""
import csv
import sys
from pathlib import Path

import numpy as np

rows = [r for r in csv.DictReader(open(sys.argv[1])) if r["good"] == "True"]
jd = np.array([float(r["jd"]) for r in rows])
flux = np.array([float(r["diff_flux"]) for r in rows])
norm = np.array([float(r["diff_flux_norm"]) for r in rows])
err = np.array([float(r["diff_flux_err"]) for r in rows]) / np.nanmedian(flux)
ok = np.isfinite(jd) & np.isfinite(norm) & np.isfinite(err) & (err > 0)
t = (jd[ok] - jd[ok].min()) * 86400.0  # seconds
y, s = 100 * (norm[ok] - 1), 100 * err[ok]  # percent
P = 1050.05


def design(tt):
    cols = [np.ones_like(tt)]
    for h in (1, 2):
        cols += [np.sin(2 * np.pi * h * tt / P), np.cos(2 * np.pi * h * tt / P)]
    return np.column_stack(cols)


beta = np.linalg.lstsq(design(t) / s[:, None], y / s, rcond=None)[0]
y = y - beta[0]  # centre on the fitted mean
phase = (t % P) / P
nb = 10
edges = np.linspace(0, 1, nb + 1)
centres, means, sems = [], [], []
for a, b in zip(edges[:-1], edges[1:]):
    m = (phase >= a) & (phase < b)
    w = 1 / s[m] ** 2
    centres.append((a + b) / 2)
    means.append(float(np.sum(w * y[m]) / np.sum(w)))
    sems.append(float(np.std(y[m], ddof=1) / np.sqrt(m.sum())))
grid = np.linspace(0, 2, 400)
model = design(grid * P) @ beta - beta[0]
rms = np.std(y - (design(t) @ beta - beta[0]))
print(f"N={len(t)} period={P} s bins={nb} rms={rms:.2f}% (the report: 138, 1.25%)")
assert np.abs(y).max() < 4.7, "a dot would be clipped: widen lo, hi"

W, H = 480, 280
x0, x1, y0, y1 = 52, 462, 214, 26
lo, hi = -4.7, 4.7  # wide enough that no image is clipped
X = lambda ph: x0 + ph / 2 * (x1 - x0)
Y = lambda v: y0 - (np.clip(v, lo, hi) - lo) / (hi - lo) * (y0 - y1)
ACC, INK, RULE, MUTED = "#6b5fa0", "#1b1b1a", "#dedbd3", "#b8b4c8"
acc = lambda prop: f'{prop}="{ACC}" style="{prop}: var(--accent, {ACC})"'
parts = [
    f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="AM CVn brightness folded on the 1050-second period: {len(t)} images, binned means and a double-wave fit, shown over two cycles">'
    f'<defs><filter id="amcvn-shadow" filterUnits="userSpaceOnUse" x="-20" y="-20" width="520" height="320"><feDropShadow dx="0" dy="2.2" stdDeviation="2.2" flood-color="#1b1b1a" flood-opacity="0.22"/></filter>'
    f'<linearGradient id="amcvn-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{ACC}" style="stop-color: var(--accent, {ACC})" stop-opacity="0.3"/><stop offset="1" stop-color="{ACC}" style="stop-color: var(--accent, {ACC})" stop-opacity="0.02"/></linearGradient>'
    f'<radialGradient id="amcvn-dot" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#6d6b66"/><stop offset="1" stop-color="{INK}"/></radialGradient></defs>'
]
for v in (-4, -2, 0, 2, 4):
    parts.append(f'<line x1="{x0}" x2="{x1}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{RULE}"/>')
    parts.append(f'<text x="{x0 - 8}" y="{Y(v) + 4:.1f}" text-anchor="end" class="tick">{v:+d}%</text>'.replace("+0%", "0%"))
# Groups and data-t (seconds since the first image) let js/components/amcvn-fold.js
# replay the fold: dots start in time order across the night, then slide onto the cycle.
span = float(t.max())
parts.append(f'<g data-amcvn="fold-axis"><line x1="{X(1):.1f}" x2="{X(1):.1f}" y1="{y1}" y2="{y0}" stroke="{RULE}" stroke-dasharray="3 4"/>')
for ph, lab in ((0, "0"), (0.5, "8.75"), (1, "17.5"), (1.5, "26.25"), (2, "35 min")):
    parts.append(f'<text x="{X(ph):.1f}" y="{y0 + 17}" text-anchor="middle" class="tick">{lab}</text>')
parts.append(f'<text x="{(x0 + x1) / 2:.0f}" y="{H - 12}" text-anchor="middle">Time within the 17.5-minute cycle (shown twice)</text></g>')
# The night's own time axis, shown only while the replay starts (opacity 0 when still).
TX = lambda sec: x0 + sec / span * (x1 - x0)
parts.append(f'<g data-amcvn="time-axis" opacity="0">')
for m in range(0, int(span // 60) + 1, 30):
    parts.append(f'<text x="{TX(m * 60):.1f}" y="{y0 + 17}" text-anchor="middle" class="tick">{m}</text>')
parts.append(f'<text x="{x1}" y="{y0 + 17}" text-anchor="end" class="tick">{span / 60:.0f} min</text>')
parts.append(f'<text x="{(x0 + x1) / 2:.0f}" y="{H - 12}" text-anchor="middle">AM CVn’s brightness in every image, through the night</text></g>')
for k in (0, 1):
    parts.append(f'<g data-amcvn="{"dots" if k == 0 else "echo"}" data-span="{span:.0f}" data-period="{P}">')
    for ph, v, tt in zip(phase, y, t):
        stamp = f' data-t="{tt:.0f}"' if k == 0 else ""
        parts.append(f'<circle cx="{X(ph + k):.1f}" cy="{Y(v):.1f}" r="1.9" fill="{MUTED}"{stamp}/>')
    parts.append("</g>")
pts = " ".join(f"{X(g):.1f},{Y(m):.1f}" for g, m in zip(grid, model))
parts.append(f'<g data-amcvn="fit"><polygon points="{pts} {X(2):.1f},{y0} {X(0):.1f},{y0}" fill="url(#amcvn-fade)"/>')
parts.append(f'<polyline points="{pts}" fill="none" {acc("stroke")} stroke-width="2.4" filter="url(#amcvn-shadow)"/>')
parts.append(f'<text x="{x1}" y="{y1 - 8}" text-anchor="end" {acc("fill")}>double-wave fit, 1050 s</text></g>')
parts.append('<g data-amcvn="means">')
for k in (0, 1):
    for c, m, e in zip(centres, means, sems):
        parts.append(f'<line x1="{X(c + k):.1f}" x2="{X(c + k):.1f}" y1="{Y(m - e):.1f}" y2="{Y(m + e):.1f}" stroke="{INK}" stroke-width="1.3"/>')
        parts.append(f'<circle cx="{X(c + k):.1f}" cy="{Y(m):.1f}" r="3.8" fill="url(#amcvn-dot)" filter="url(#amcvn-shadow)"/>')
parts.append(f'<text x="{x0}" y="{y1 - 8}">● mean of each tenth of a cycle</text></g>')
parts.append(f'<text transform="translate(13 {(y0 + y1) / 2:.0f}) rotate(-90)" text-anchor="middle" class="tick">brighter →</text>')
parts.append("</svg>")
out = Path(__file__).resolve().parent.parent / "content/amcvn-figure.js"
out.write_text(
    "// AM CVn light curve folded on the 1050 s superhump period, from real photometry.\n"
    "// Generated by v4/scripts/amcvn-folded-svg.py; regenerate rather than edit by hand.\n"
    f"export const amcvnFolded = `{''.join(parts)}`;\n"
)
print("wrote", out)
