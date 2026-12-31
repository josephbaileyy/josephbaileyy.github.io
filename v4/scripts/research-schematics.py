"""Regenerate v4/content/research-figures.js (homepage research schematics). Needs numpy.

The drawings are explanations, not data:
- X17: a small simulation made for this figure, in the shape of the ones in Joseph's
  APS Far West talk (public/papers/x17-bump-hunt-apsfws.pdf). Each dot is a count of
  simulated events: the talk's falling background (slide 9) with random scatter, plus a
  test signal added at 17 MeV as wide as the talk's mass resolution there (0.51 MeV) and
  a quarter of the background's height (slide 14). The background line is a real
  Gaussian-process fit to those dots, with the talk's kernel length of 5 MeV. The fit
  leaves out 16 to 18 MeV, the window marked in slide 14, so the added signal can't pull it.
- LIGO: a drawing of the setup, then a real ring photo from Joseph's technical note
  (public/papers/ligo-caltech-report.pdf, figure 7) and its real brightness, averaged all
  the way round at each distance from the centre, as in the note's figure 12. The teal line
  is a least-squares fit of the note's model, two interfering Gaussian beams. The note's
  668 mm comes from its own fit to another photo of the same rings (figures 11 to 13).
The Higgs factory card is drawn by js/components/higgs-scene.js.
"""
import math
from pathlib import Path

import numpy as np

INK, RULE = "#1b1b1a", "#dedbd3"


def phone(x, y):
    """Where a label moves on phones, in the figure's units, to make room for the larger
    letters there. styles/home.css applies it, and shows .on-phone words in place of .on-wide."""
    return f"--phone: translate({x}px, {y}px)"


def depth_defs(pid, col):
    """Soft shadow plus fading accent gradients, shared by all figures so the flat drawings
    pick up some of the 3D render's depth. Ids are prefixed per figure (inline SVGs share a page)."""
    stop = lambda off, op: f'<stop offset="{off}" stop-color="{col}" style="stop-color: var(--accent, {col})" stop-opacity="{op}"/>'
    return (
        f'<filter id="{pid}-shadow" filterUnits="userSpaceOnUse" x="-20" y="-40" width="520" height="340"><feDropShadow dx="0" dy="2.2" stdDeviation="2.2" flood-color="#1b1b1a" flood-opacity="0.22"/></filter>'
        f'<linearGradient id="{pid}-fade" x1="0" y1="0" x2="0" y2="1">{stop(0, 0.34)}{stop(1, 0.02)}</linearGradient>'
        f'<radialGradient id="{pid}-glow">{stop(0, 0.45)}{stop(1, 0)}</radialGradient>'
        f'<linearGradient id="{pid}-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5953"/><stop offset="1" stop-color="#1b1b1a"/></linearGradient>'
    )


def x17():
    W, H = 480, 280
    x0, x1, y0, y1 = 48, 460, 232, 24
    lo, hi, top = 10, 40, 74
    mx = lambda m: x0 + (m - lo) / (hi - lo) * (x1 - x0)
    vy = lambda v: y0 - v / top * (y0 - y1)
    truth = lambda m: 52 / (1 + np.exp((m - 32) / 6))
    signal = lambda m: 0.25 * truth(17) * np.exp(-0.5 * ((m - 17) / 0.51) ** 2)
    # The simulated counts, one dot per quarter MeV, with 3% scatter.
    rng = np.random.default_rng(7)
    m = np.arange(lo + 0.125, hi, 0.25)
    noise = 0.03 * truth(m)
    counts = truth(m) + signal(m) + noise * rng.standard_normal(len(m))
    # The learned background: Gaussian-process regression on the dots outside the window.
    out = (m < 16) | (m > 18)
    kernel = lambda a, b: 40**2 * np.exp(-0.5 * ((a[:, None] - b[None, :]) / 5) ** 2)
    mean = counts[out].mean()
    weights = np.linalg.solve(
        kernel(m[out], m[out]) + np.diag(noise[out] ** 2), counts[out] - mean
    )
    learned = lambda q: mean + kernel(np.atleast_1d(q), m[out]) @ weights
    pts = lambda xs, ys: " ".join(f"{mx(q):.1f},{vy(v):.1f}" for q, v in zip(xs, ys))
    line = np.arange(lo, hi + 0.01, 0.5)
    near = np.arange(15, 19.01, 0.1)
    peak = learned(near) + signal(near)
    base = learned(near)
    tip = vy(float((learned(17) + signal(17))[0]))
    accent = "#aa5643"
    # The groups let js/components/x17-search.js draw the dots, then the learned
    # background, then raise the signal from it.
    return (
        f'<svg viewBox="0 -14 {W} {H + 14}" role="img" aria-label="Simulated data: dots follow a smooth falling background, drawn as a line learned from the dots, except near 17 MeV, where a test signal added to the simulation stands above the line as a small bump">'
        f'<defs>{depth_defs("x17", accent)}</defs>'
        f'<path d="M{x0} {y1 - 6}V{y0}H{x1 + 6}" fill="none" stroke="{RULE}"/>'
        f'<polygon data-x17="fill" points="{pts(near, peak)} {pts(near[::-1], base[::-1])}" fill="{accent}" style="fill: var(--accent, {accent})" fill-opacity="0.3"/>'
        '<g data-x17="dots" fill="#8f8c84">'
        + "".join(f'<circle cx="{mx(q):.1f}" cy="{vy(v):.1f}" r="2"/>' for q, v in zip(m, counts))
        + "</g>"
        f'<g data-x17="background"><polyline points="{pts(line, learned(line))}" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round" filter="url(#x17-shadow)"/>'
        f'<text x="{mx(28):.1f}" y="{vy(truth(27.5)) - 28:.1f}" style="{phone(-14, -8)}" fill="{INK}">background learned</text>'
        f'<text x="{mx(28):.1f}" y="{vy(truth(27.5)) - 11:.1f}" style="{phone(-14, -4)}" fill="{INK}">from the data</text></g>'
        f'<polyline data-x17="signal" points="{pts(near, peak)}" fill="none" stroke="{accent}" style="stroke: var(--accent, {accent})" stroke-width="2.4" stroke-linejoin="round"/>'
        f'<g data-x17="label"><path d="M{mx(17) + 8:.1f} {tip - 5:.1f}l13 -11" fill="none" stroke="{accent}" style="stroke: var(--accent, {accent})" stroke-width="1.5"/>'
        f'<text x="{mx(17) + 26:.1f}" y="{tip - 14:.1f}" fill="{accent}" style="fill: var(--accent-text, {accent})">test signal, added at 17 MeV</text></g>'
        f'<circle cx="{x0 + 10}" cy="1.5" r="3" fill="#8f8c84"/><text x="{x0 + 18}" y="6">simulated data</text>'
        f'<text x="{(x0 + x1) / 2:.0f}" y="{H - 14}" style="{phone(0, 5)}" text-anchor="middle">Electron–positron pair mass (MeV) →</text>'
        + "".join(f'<text x="{mx(q):.1f}" y="{y0 + 16}" text-anchor="middle" class="tick">{q}</text>' for q in (10, 17, 25, 40))
        + f'<text x="{x0 - 10}" y="{(y0 + y1) / 2}" text-anchor="middle" transform="rotate(-90 {x0 - 10} {(y0 + y1) / 2})">Events →</text></svg>'
    )


# Average brightness of the ring photo (0 to 255) at every second pixel out from the centre
# of the rings, from ligo-rings.py, which also makes the picture.
RINGS = [
    154, 155, 155, 155, 154, 153, 152, 151, 150, 150, 149, 149, 149, 150, 151, 154, 157, 160, 165, 171,
    177, 183, 191, 198, 206, 212, 215, 217, 217, 216, 211, 205, 196, 185, 173, 161, 150, 140, 133, 129,
    129, 131, 137, 146, 156, 165, 173, 177, 176, 170, 161, 149, 138, 129, 117, 107, 120, 129, 137, 145,
    151, 153, 150, 143, 134, 124, 98, 79, 112, 128, 134, 140, 142, 138, 132, 123, 93, 76, 104, 126, 130,
    133, 132, 128, 123, 98, 78, 104, 124, 128, 130, 128, 124, 104, 84, 103, 123, 126, 127, 125, 112, 93,
    101, 120, 124, 124, 123, 112, 100, 105, 118, 122, 122, 119, 112, 107, 112, 117, 119, 118, 115, 111,
    111, 114, 116, 115
]


def beam_model(r, seen):
    """Two interfering Gaussian beams plus stray light, fitted to the brightness seen at r.
    One beam is flat, so the phase between them grows like r squared."""

    def model(t):
        a, w, b, k, phase, stray = t
        one, two = a * np.exp(-((r / w) ** 2)), b * np.exp(-((r / 400) ** 2))
        return one**2 + two**2 + 2 * one * two * np.cos(k * r * r + phase) + stray

    fits = []
    for k in np.linspace(0.9e-3, 1.4e-3, 26):
        t, damp = np.array([9, 200, 3, k, 2.8, 90.0]), 1e-2
        off = model(t) - seen
        for _ in range(150):
            step = 1e-6 * np.abs(t)
            slope = np.stack([(model(t + d) - model(t)) / d.sum() for d in np.diag(step)], 1)
            normal = slope.T @ slope
            t2 = t - np.linalg.solve(normal + damp * np.diag(np.diag(normal)), slope.T @ off)
            off2 = model(t2) - seen
            if off2 @ off2 < off @ off:
                t, off, damp = t2, off2, damp / 3
            else:
                damp = min(damp * 4, 1e8)
        fits.append((off @ off, tuple(t)))
    return model(np.array(min(fits)[1]))


def ligo():
    """How the focal length comes out of one fringe photo (LIGO-T2300319): setup, rings, radial fit, result."""
    TEAL = "#007d75"
    acc = lambda prop: f'{prop}="{TEAL}" style="{prop}: var(--accent, {TEAL})"'
    o = ['<svg viewBox="0 0 480 280" role="img" aria-label="How the focal length comes from the fringes: a Michelson interferometer with a flat and a curved mirror makes ring-shaped interference fringes, photographed by a camera; the brightness in that photo, measured outward from the ring center, is fitted with a Gaussian-beam model; the fitted curvature of the curved beam, put through the Gaussian-beam lens equation, gives a focal length of 668 millimetres, against 670 from beam profiling.">']
    o.append(f'<defs><clipPath id="ligo-ring-clip"><circle cx="240" cy="104" r="62"/></clipPath>{depth_defs("ligo", TEAL)}</defs>')
    # 1. Michelson interferometer
    bs = (78, 104)
    o.append('<rect x="14" y="96" width="22" height="16" rx="2" fill="url(#ligo-metal)" filter="url(#ligo-shadow)"/>')
    # Thin lines out, thicker ones where the light comes back; js/components/ligo-rings.js
    # draws them in this order.
    beam = lambda name, d, width: f'<path data-ligo="{name}" d="{d}" fill="none" {acc("stroke")} stroke-width="{width}"/>'
    o.append(beam("in", f"M36 104H{bs[0]}", 1.6))
    o.append(f'<line x1="{bs[0] - 9}" y1="{bs[1] + 9}" x2="{bs[0] + 9}" y2="{bs[1] - 9}" stroke="{INK}" stroke-width="2.4"/>')
    o.append(beam("out", f"M{bs[0]} 104V50", 1) + beam("out", f"M{bs[0]} 104H131", 1))
    o.append(beam("back", f"M{bs[0]} 50V104", 2.4) + beam("back", f"M131 104H{bs[0]}", 2.4))
    o.append(beam("camera", f"M{bs[0]} 104V156", 2.4))
    o.append(f'<line x1="{bs[0] - 13}" x2="{bs[0] + 13}" y1="48" y2="48" stroke="{INK}" stroke-width="3" filter="url(#ligo-shadow)"/>')
    o.append(f'<path d="M129 91Q137 104 129 117" fill="none" stroke="{INK}" stroke-width="3" filter="url(#ligo-shadow)"/>')
    o.append(f'<rect x="{bs[0] - 10}" y="156" width="20" height="12" rx="2" fill="url(#ligo-metal)" filter="url(#ligo-shadow)"/>')
    o.append(f'<text x="{bs[0]}" y="38" text-anchor="middle" class="tick">flat mirror</text>')
    o.append(f'<text x="132" y="134" style="{phone(0, 2)}" text-anchor="middle" class="tick">curved</text><text x="132" y="146" style="{phone(0, 7)}" text-anchor="middle" class="tick">mirror</text>')
    o.append(f'<text x="{bs[0]}" y="182" style="{phone(0, 2)}" text-anchor="middle" class="tick">camera</text>')
    o.append('<text x="25" y="90" text-anchor="middle" class="tick">laser</text>')
    # 2. the real photo, cropped round
    o.append('<circle cx="240" cy="104" r="62" fill="#052b29" filter="url(#ligo-shadow)"/>')
    o.append('<image href="./img/research/ligo-rings.webp" x="175.2" y="39.2" width="129.6" height="129.6" clip-path="url(#ligo-ring-clip)"/>')
    o.append(f'<circle cx="240" cy="104" r="62" fill="none" stroke="{RULE}"/>')
    # 3. its brightness against r. r runs as far in the plot as the line does in the photo:
    # 0.24 units a pixel there, so 60 units are 250 pixels, where the note's own fit stops.
    reach, scale = 60, 0.24
    tip = (240 + reach * math.cos(0.4), 104 - reach * math.sin(0.4))
    o.append(f'<line data-ligo="radius" x1="240" y1="104" x2="{tip[0]:.1f}" y2="{tip[1]:.1f}" stroke="#ffffff" stroke-width="1.6"/><circle data-ligo="centre" cx="240" cy="104" r="2.6" fill="#ffffff" stroke="#052b29" stroke-width="0.8"/>')
    o.append(f'<text data-ligo="r" x="277" y="83" fill="#ffffff" class="tick">r</text>')
    x0, x1, yb = 346, 468, 160
    r = np.arange(len(RINGS)) * 2.0
    seen = np.array(RINGS, float)
    height = lambda v: yb - 8 - (v - 60) / (seen.max() - 60) * 92
    pts = lambda v: " ".join(f"{x0 + q * scale / reach * (x1 - x0):.1f},{height(u):.1f}" for q, u in zip(r, v))
    o.append(f'<path d="M{x0} 52V{yb}H{x1}" fill="none" stroke="{RULE}"/>')
    o.append(f'<g data-ligo="brightness"><polygon points="{pts(seen)} {x1},{yb} {x0},{yb}" fill="url(#ligo-fade)"/>')
    o.append(f'<polyline points="{pts(seen)}" fill="none" stroke="#6f6c64" stroke-width="1.5" stroke-linejoin="round"/></g>')
    o.append(f'<polyline data-ligo="fit" points="{pts(beam_model(r, seen))}" fill="none" {acc("stroke")} stroke-width="1.8" stroke-linejoin="round"/>')
    o.append(f'<text x="{(x0 + x1) / 2}" y="{yb + 16}" text-anchor="middle" class="tick"><tspan class="on-wide">distance from center, </tspan>r →</text>')
    o.append(f'<text x="{x0 - 8}" y="{(yb + 52) / 2}" text-anchor="middle" class="tick" transform="rotate(-90 {x0 - 8} {(yb + 52) / 2})">brightness</text>')
    o.append(f'<text data-ligo="photo-key" x="{x1 + 2}" y="66" style="{phone(0, -34)}" text-anchor="end" fill="#6f6c64" class="tick">photo</text>')
    o.append(f'<text data-ligo="fit-key" x="{x1 + 2}" y="81" text-anchor="end" fill="{TEAL}" style="fill: var(--accent-text, {TEAL}); {phone(0, -30)}" class="tick">beam model</text>')
    # arrows and step labels
    for xa in (150, 310):
        o.append(f'<path d="M{xa} 104h12m-5 -4 5 4 -5 4" fill="none" stroke="#b9b5ab" stroke-width="1.4"/>')
    for x, t in ((78, "1. Two beams interfere"), (240, "2. Ring photo of"), (398, "3. Fit a beam model")):
        o.append(f'<text x="{x}" y="206" text-anchor="middle" fill="{INK}" class="on-wide">{t}</text>')
    o.append(f'<text x="240" y="222" text-anchor="middle" fill="{INK}" class="on-wide">interference fringes</text>')
    for x, t, u in ((78, "1. Two beams", "interfere"), (240, "2. Ring photo", "of fringes"), (398, "3. Fit a beam", "model")):
        o.append(f'<text x="{x}" y="209" text-anchor="middle" fill="{INK}" class="on-phone">{t}</text>')
        o.append(f'<text x="{x}" y="229" text-anchor="middle" fill="{INK}" class="on-phone">{u}</text>')
    o.append('<rect x="100" y="239" width="280" height="28" rx="8" fill="#ffffff" fill-opacity="0.7" filter="url(#ligo-shadow)"/>')
    o.append(f'<text data-ligo="answer" x="240" y="258" text-anchor="middle" fill="{INK}">Mirror’s focal length: <tspan fill="{TEAL}" style="fill: var(--accent-text, {TEAL})" font-weight="600">668 mm</tspan></text>')
    o.append("</svg>")
    return "".join(o)


out = Path(__file__).resolve().parent.parent / "content/research-figures.js"
out.write_text(
    "// Explanatory schematics for the homepage research cards, drawn in the site palette.\n"
    "// They illustrate each method; the script says which parts are real data. Generated by\n"
    "// v4/scripts/research-schematics.py; edit there and regenerate rather than by hand.\n"
    f"export const x17Schematic = `{x17()}`;\n\nexport const ligoDiagram = `{ligo()}`;\n"
)
print("wrote", out)
