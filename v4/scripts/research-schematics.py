"""Regenerate v4/content/research-figures.js (homepage research schematics). Needs numpy.

The drawings are explanations, not data:
- X17: a small simulation made for this figure, in the shape of the ones in Joseph's
  APS Far West talk (public/papers/x17-bump-hunt-apsfws.pdf). Each dot is a count of
  simulated events: the talk's falling background (slide 9) with random scatter, plus a
  test signal added at 17 MeV as wide as the talk's mass resolution there (0.51 MeV) and
  a quarter of the background's height (slide 14). The background line is a real
  Gaussian-process fit to those dots, with the talk's kernel length of 5 MeV. The fit
  leaves out 16 to 18 MeV, the window marked in slide 14, so the added signal can't pull it.
- XCC pileup: a side view with the main collision's jets, pileup collisions
  along the beam line, and the |cos θ| > 0.8 forward regions shaded (the cut
  from the SLAC poster).
"""
import math
import random
from pathlib import Path

import numpy as np

INK, ACCENT, BROWN, RULE = "#1b1b1a", "#3d5744", "#98795a", "#dedbd3"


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
        f'<text x="{mx(28):.1f}" y="{vy(truth(27.5)) - 28:.1f}" fill="{INK}">background learned</text>'
        f'<text x="{mx(28):.1f}" y="{vy(truth(27.5)) - 11:.1f}" fill="{INK}">from the data</text></g>'
        f'<polyline data-x17="signal" points="{pts(near, peak)}" fill="none" stroke="{accent}" style="stroke: var(--accent, {accent})" stroke-width="2.4" stroke-linejoin="round"/>'
        f'<g data-x17="label"><path d="M{mx(17) + 8:.1f} {tip - 5:.1f}l13 -11" fill="none" stroke="{accent}" style="stroke: var(--accent, {accent})" stroke-width="1.5"/>'
        f'<text x="{mx(17) + 26:.1f}" y="{tip - 14:.1f}" fill="{accent}" style="fill: var(--accent-text, {accent})">test signal, added at 17 MeV</text></g>'
        f'<circle cx="{x0 + 10}" cy="1.5" r="3" fill="#8f8c84"/><text x="{x0 + 18}" y="6">simulated data</text>'
        f'<text x="{(x0 + x1) / 2:.0f}" y="{H - 14}" text-anchor="middle">Electron–positron pair mass (MeV) →</text>'
        + "".join(f'<text x="{mx(q):.1f}" y="{y0 + 16}" text-anchor="middle" class="tick">{q}</text>' for q in (10, 17, 25, 40))
        + f'<text x="{x0 - 10}" y="{(y0 + y1) / 2}" text-anchor="middle" transform="rotate(-90 {x0 - 10} {(y0 + y1) / 2})">Events →</text></svg>'
    )


def pileup():
    """Three panels: the signal event, the same event with pileup, then the |cos θ| > 0.8 cut."""
    hw, hh = 68, 80  # half width / height of each detector box
    th = math.acos(0.8)
    acc = lambda prop, var, col: f'{prop}="{col}" style="{prop}: var({var}, {col})"'
    random.seed(7)
    pile = []
    for vx in (-54, -38, -22, 20, 36, 52):
        tracks = []
        for _ in range(random.randint(3, 4)):
            a = random.uniform(0.1, 0.62) * random.choice([-1, 1])
            d = random.choice([-1, 1])
            r = random.uniform(22, 40)
            x2 = max(-hw + 2, min(hw - 2, vx + d * r * math.cos(a)))
            tracks.append((vx, x2, -r * math.sin(a)))
        pile.append(tracks)
    jets = []
    for deg in (64, 103, 236, 292):
        a = math.radians(deg)
        r = (hh - 3) / abs(math.sin(a))
        jets.append((r * math.cos(a), -r * math.sin(a)))

    def panel(cx, cy, title, show_pile, cut):
        out = []
        if cut:
            for sg in (1, -1):
                # wedge from the collision point out to the box end, |cos θ| > 0.8
                dy = min(hh, hw * math.tan(th))
                out.append(
                    f'<path d="M{cx} {cy} L{cx + sg * hw} {cy - dy:.1f} L{cx + sg * hw} {cy + dy:.1f} Z" {acc("fill", "--accent", BROWN)} opacity="0.2"/>'
                )
        out.append(f'<rect x="{cx - hw}" y="{cy - hh}" width="{2 * hw}" height="{2 * hh}" rx="5" fill="none" stroke="{RULE}"/>')
        out.append(f'<line x1="{cx - hw - 8}" x2="{cx + hw + 8}" y1="{cy}" y2="{cy}" stroke="#c9c5bb" stroke-dasharray="2 3"/>')
        if show_pile:
            style = f'{acc("stroke", "--accent", BROWN)} stroke-width="1.3"' + (' opacity="0.35" stroke-dasharray="2 2"' if cut else "")
            g = []
            for tracks in pile:
                for vx, x2, dy in tracks:
                    g.append(f'<line x1="{cx + vx}" y1="{cy}" x2="{cx + x2:.1f}" y2="{cy + dy:.1f}"/>')
            out.append(f"<g {style}>{''.join(g)}</g>")
            out.append(
                "".join(
                    f'<circle cx="{cx + tracks[0][0]}" cy="{cy}" r="2.4" {acc("fill", "--accent", BROWN)}{' opacity="0.45"' if cut else ""}/>'
                    for tracks in pile
                )
            )
        out.append(
            f'<g {acc("stroke", "--signal", ACCENT)} stroke-width="3" stroke-linecap="round">'
            + "".join(f'<line x1="{cx}" y1="{cy}" x2="{cx + x:.1f}" y2="{cy + y:.1f}"/>' for x, y in jets)
            + "</g>"
        )
        out.append(f'<circle cx="{cx}" cy="{cy}" r="3" fill="{INK}"/>')
        out.append(f'<text x="{cx}" y="{cy + hh + 22}" text-anchor="middle" fill="{INK}">{title}</text>')
        return "".join(out)

    cy = 120
    xs = (82, 240, 398)
    arrows = "".join(
        f'<path d="M{x + hw + 6} {cy}h{158 - 2 * hw - 12}m-5 -4 5 4 -5 4" fill="none" stroke="#b9b5ab" stroke-width="1.4"/>'
        for x in xs[:2]
    )
    return (
        '<svg viewBox="0 0 480 250" role="img" aria-label="Three side views of a detector. First: four signal jets from the di-Higgs collision. Second: the same jets plus short pileup tracks from extra collisions along the beam line, mostly at small angles. Third: the forward regions with |cos θ| greater than 0.8 are shaded and the pileup inside them is removed, while the jets are kept.">'
        + panel(xs[0], cy, "1. Di-Higgs event", False, False)
        + panel(xs[1], cy, "2. Add pileup", True, False)
        + panel(xs[2], cy, "3. Drop |cos θ| > 0.8", True, True)
        + arrows
        + f'<text x="{xs[0]}" y="{cy - hh - 12}" text-anchor="middle" {acc("fill", "--signal", ACCENT)} class="tick">signal jets</text>'
        + f'<text x="{xs[1]}" y="{cy - hh - 12}" text-anchor="middle" {acc("fill", "--accent", BROWN)} class="tick">extra collisions along the beam</text>'
        + f'<text x="{xs[2]}" y="{cy - hh - 12}" text-anchor="middle" fill="#62605a" class="tick">forward region removed</text>'
        + "</svg>"
    )


def ligo():
    """How the focal length comes out of one fringe photo (LIGO-T2300319): setup, rings, radial fit, result."""
    TEAL = "#007d75"
    acc = lambda prop: f'{prop}="{TEAL}" style="{prop}: var(--accent, {TEAL})"'
    o = ['<svg viewBox="0 0 480 280" role="img" aria-label="How the focal length comes from the fringes: a Michelson interferometer with a flat and a curved mirror makes ring-shaped fringes on a camera; the brightness measured outward from the ring centre is fitted with a Gaussian-beam model; the fitted curvature of the curved beam, put through the Gaussian-beam lens equation, gives a focal length of 668 millimetres, against 670 from beam profiling.">']
    o.append(f'<defs><clipPath id="ligo-ring-clip"><circle cx="240" cy="104" r="62"/></clipPath>{depth_defs("ligo", TEAL)}</defs>')
    # 1. Michelson interferometer
    bs = (78, 104)
    o.append('<rect x="14" y="96" width="22" height="16" rx="2" fill="url(#ligo-metal)" filter="url(#ligo-shadow)"/>')
    o.append(f'<path d="M36 104H{bs[0]}" {acc("stroke")} stroke-width="2"/>')
    o.append(f'<line x1="{bs[0] - 9}" y1="{bs[1] + 9}" x2="{bs[0] + 9}" y2="{bs[1] - 9}" stroke="{INK}" stroke-width="2.4"/>')
    o.append(f'<path d="M{bs[0]} 104V52M{bs[0]} 104H128M{bs[0]} 104V156" {acc("stroke")} stroke-width="2" opacity="0.85"/>')
    o.append(f'<line x1="{bs[0] - 13}" x2="{bs[0] + 13}" y1="48" y2="48" stroke="{INK}" stroke-width="3" filter="url(#ligo-shadow)"/>')
    o.append(f'<path d="M132 91Q124 104 132 117" fill="none" stroke="{INK}" stroke-width="3" filter="url(#ligo-shadow)"/>')
    o.append(f'<rect x="{bs[0] - 10}" y="156" width="20" height="12" rx="2" fill="url(#ligo-metal)" filter="url(#ligo-shadow)"/>')
    o.append(f'<text x="{bs[0]}" y="38" text-anchor="middle" class="tick">flat mirror</text>')
    o.append('<text x="132" y="134" text-anchor="middle" class="tick">curved</text><text x="132" y="146" text-anchor="middle" class="tick">mirror</text>')
    o.append(f'<text x="{bs[0]}" y="182" text-anchor="middle" class="tick">camera</text>')
    o.append('<text x="25" y="90" text-anchor="middle" class="tick">laser</text>')
    # 2. the real photo, cropped round
    o.append('<circle cx="240" cy="104" r="62" fill="#f4f1ea" filter="url(#ligo-shadow)"/>')
    o.append('<image href="./img/research/ligo-fringes.webp" x="108" y="29.4" width="259.2" height="151.2" clip-path="url(#ligo-ring-clip)" preserveAspectRatio="none"/>')
    o.append(f'<circle cx="240" cy="104" r="62" fill="none" stroke="{RULE}"/>')
    o.append(f'<line x1="240" y1="104" x2="296" y2="80" stroke="{INK}" stroke-width="1.6"/><circle cx="240" cy="104" r="2.6" fill="{INK}"/>')
    o.append(f'<text x="276" y="84" fill="{INK}" class="tick">r</text>')
    # 3. brightness vs r: rings bunch up outward because the phase grows like r²
    x0, x1, yb = 346, 468, 160
    pts = []
    for i in range(301):
        rr = i / 300
        env = math.exp(-((rr / 0.85) ** 2))
        val = env * (0.5 + 0.5 * math.cos(2 * math.pi * 5.5 * rr * rr))
        pts.append(f"{x0 + rr * (x1 - x0):.1f},{yb - val * 100:.1f}")
    o.append(f'<path d="M{x0} 52V{yb}H{x1}" fill="none" stroke="{RULE}"/>')
    o.append(f'<polygon points="{" ".join(pts)} {x1},{yb} {x0},{yb}" fill="url(#ligo-fade)"/>')
    o.append(f'<polyline points="{" ".join(pts)}" fill="none" {acc("stroke")} stroke-width="2" filter="url(#ligo-shadow)"/>')
    o.append(f'<text x="{(x0 + x1) / 2}" y="{yb + 16}" text-anchor="middle" class="tick">distance from centre, r →</text>')
    o.append(f'<text x="{x0 - 8}" y="{(yb + 52) / 2}" text-anchor="middle" class="tick" transform="rotate(-90 {x0 - 8} {(yb + 52) / 2})">brightness</text>')
    # arrows and step labels
    for xa in (150, 310):
        o.append(f'<path d="M{xa} 104h12m-5 -4 5 4 -5 4" fill="none" stroke="#b9b5ab" stroke-width="1.4"/>')
    for x, t in ((78, "1. Two beams interfere"), (240, "2. Ring photo"), (398, "3. Fit a beam model")):
        o.append(f'<text x="{x}" y="206" text-anchor="middle" fill="{INK}">{t}</text>')
    o.append('<rect class="ligo-note" x="24" y="224" width="432" height="40" rx="8" fill="#ffffff" fill-opacity="0.7" filter="url(#ligo-shadow)"/>')
    o.append(f'<text x="240" y="241" text-anchor="middle" fill="{INK}">Ring spacing sets the curved beam’s curvature → lens equation →</text>')
    o.append(f'<text x="240" y="258" text-anchor="middle"><tspan fill="{TEAL}" style="fill: var(--accent-text, {TEAL})" font-weight="600">f = 668 mm</tspan> from the photo · 670 mm from beam profiling</text>')
    o.append("</svg>")
    return "".join(o)


out = Path(__file__).resolve().parent.parent / "content/research-figures.js"
out.write_text(
    "// Explanatory schematics for the homepage research cards, drawn in the site palette.\n"
    "// They illustrate each method and contain no measured data. Generated by\n"
    "// v4/scripts/research-schematics.py; edit there and regenerate rather than by hand.\n"
    f"export const x17Schematic = `{x17()}`;\n\nexport const pileupSchematic = `{pileup()}`;\n\nexport const ligoDiagram = `{ligo()}`;\n"
)
print("wrote", out)
