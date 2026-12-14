"""Regenerate v4/content/research-figures.js (homepage research schematics).

Both drawings are explanations, not data:
- X17: a smooth falling background (illustrative shape) with a Gaussian bump at
  17 MeV and a shaded band for the Gaussian-process uncertainty.
- XCC pileup: a side view with the main collision's jets, pileup collisions
  along the beam line, and the |cos θ| > 0.8 forward regions shaded (the cut
  from the SLAC poster).
"""
import math
import random
from pathlib import Path

INK, ACCENT, BROWN, RULE = "#1b1b1a", "#3d5744", "#98795a", "#dedbd3"


def x17():
    W, H = 480, 280
    x0, x1, y0, y1 = 48, 460, 232, 24
    mx = lambda m: x0 + (m - 10) / 45 * (x1 - x0)
    vy = lambda v: y0 - v / 70 * (y0 - y1)
    b = lambda m: 52 / (1 + math.exp((m - 32) / 6))
    ms = [10 + i * 0.05 for i in range(901)]
    pts = lambda f: " ".join(f"{mx(m):.1f},{vy(f(m)):.1f}" for m in ms)
    bump = lambda m: b(m) + 16 * math.exp(-0.5 * ((m - 17) / 0.9) ** 2)
    up = [f"{mx(m):.1f},{vy(b(m) * 1.08 + 1.2):.1f}" for m in ms[::10]]
    dn = [f"{mx(m):.1f},{vy(max(b(m) * 0.92 - 1.2, 0)):.1f}" for m in ms[::10]][::-1]
    top = vy(bump(17))
    return (
        f'<svg viewBox="0 -14 {W} {H + 14}" role="img" aria-label="Schematic: a smooth falling background with an uncertainty band, and a small bump at 17 MeV that rises above it">'
        f'<path d="M{x0} {y1 - 6}V{y0}H{x1 + 6}" fill="none" stroke="{RULE}"/>'
        f'<polygon points="{" ".join(up + dn)}" fill="{ACCENT}" style="fill: var(--accent, {ACCENT})" opacity="0.16"/>'
        f'<polyline points="{pts(bump)}" fill="none" stroke="{INK}" stroke-width="2"/>'
        f'<polyline points="{pts(b)}" fill="none" stroke="{ACCENT}" style="stroke: var(--accent, {ACCENT})" stroke-width="2" stroke-dasharray="5 4"/>'
        f'<line x1="{mx(17):.1f}" x2="{mx(17):.1f}" y1="{top - 10:.1f}" y2="{top - 34:.1f}" stroke="{INK}" stroke-width="1.5"/>'
        f'<text x="{mx(17) + 6:.1f}" y="{top - 30:.1f}" fill="{INK}">excess at 17 MeV?</text>'
        f'<text x="{mx(33):.1f}" y="{vy(b(33)) - 26:.1f}" fill="{ACCENT}" style="fill: var(--accent, {ACCENT})">background learned by the</text>'
        f'<text x="{mx(33):.1f}" y="{vy(b(33)) - 10:.1f}" fill="{ACCENT}" style="fill: var(--accent, {ACCENT})">Gaussian process</text>'
        f'<text x="{(x0 + x1) / 2:.0f}" y="{H - 14}" text-anchor="middle">Electron–positron pair mass (MeV) →</text>'
        + "".join(f'<text x="{mx(m):.1f}" y="{y0 + 16}" text-anchor="middle" class="tick">{m}</text>' for m in (10, 17, 55))
        + f'<text x="{x0 - 10}" y="{(y0 + y1) / 2}" text-anchor="middle" transform="rotate(-90 {x0 - 10} {(y0 + y1) / 2})">Events →</text></svg>'
    )


def pileup():
    cx, cy, R, L = 240, 124, 86, 180
    th = math.acos(0.8)

    def wedge(sign):
        xr, xe = cx + sign * R / math.tan(th), cx + sign * L
        return f"M{cx} {cy} L{xr:.1f} {cy - R} L{xe} {cy - R} L{xe} {cy + R} L{xr:.1f} {cy + R} Z"

    random.seed(7)
    pile = []
    for vx in (-150, -110, -70, -35, 40, 80, 120, 155):
        x0 = cx + vx
        pile.append(f'<circle cx="{x0}" cy="{cy}" r="1.8" fill="{BROWN}" stroke="none"/>')
        for _ in range(random.randint(3, 4)):
            a = random.uniform(0.12, 0.75) * random.choice([-1, 1])
            d = random.choice([-1, 1])
            r = random.uniform(22, 48)
            x2 = max(cx - L + 3, min(cx + L - 3, x0 + d * r * math.cos(a)))
            pile.append(f'<line x1="{x0}" y1="{cy}" x2="{x2:.1f}" y2="{cy - r * math.sin(a):.1f}"/>')
    jets = []
    for deg in (62, 100, 228, 292):
        a = math.radians(deg)
        r = (R - 4) / abs(math.sin(a))
        jets.append(f'<line x1="{cx}" y1="{cy}" x2="{cx + r * math.cos(a):.1f}" y2="{cy - r * math.sin(a):.1f}"/>')
    return (
        '<svg viewBox="0 0 480 280" role="img" aria-label="Schematic side view of a collider detector: signal jets point out sideways from the main collision, extra pileup collisions along the beam line send tracks mostly forward, and the forward regions with |cos θ| greater than 0.8 are shaded as removed">'
        f'<path d="{wedge(1)}" fill="{BROWN}" style="fill: var(--accent, {BROWN})" opacity="0.16"/><path d="{wedge(-1)}" fill="{BROWN}" style="fill: var(--accent, {BROWN})" opacity="0.16"/>'
        f'<rect x="{cx - L}" y="{cy - R}" width="{2 * L}" height="{2 * R}" rx="6" fill="none" stroke="{RULE}"/>'
        f'<line x1="{cx - L - 22}" x2="{cx + L + 22}" y1="{cy}" y2="{cy}" stroke="#c9c5bb" stroke-dasharray="3 4"/>'
        f'<g stroke="{BROWN}" style="stroke: var(--accent, {BROWN}); fill: var(--accent, {BROWN})" stroke-width="1.2">{"".join(pile)}</g>'
        f'<g stroke="{ACCENT}" style="stroke: var(--signal, {ACCENT})" stroke-width="3.2" stroke-linecap="round">{"".join(jets)}</g>'
        f'<circle cx="{cx}" cy="{cy}" r="4" fill="{INK}"/>'
        f'<text x="{cx}" y="{cy - R - 10}" text-anchor="middle" fill="{ACCENT}" style="fill: var(--signal, {ACCENT})">signal jets from the di-Higgs collision</text>'
        f'<text x="{cx}" y="{cy + R + 20}" text-anchor="middle" fill="{BROWN}" style="fill: var(--accent, {BROWN})">pileup collisions along the beam line</text>'
        f'<text x="{cx}" y="{cy + R + 38}" text-anchor="middle">shaded: |cos θ| &gt; 0.8, removed</text></svg>'
    )


out = Path(__file__).resolve().parent.parent / "content/research-figures.js"
out.write_text(
    "// Explanatory schematics for the homepage research cards, drawn in the site palette.\n"
    "// They illustrate each method and contain no measured data. Generated by\n"
    "// v4/scripts/research-schematics.py; edit there and regenerate rather than by hand.\n"
    f"export const x17Schematic = `{x17()}`;\n\nexport const pileupSchematic = `{pileup()}`;\n"
)
print("wrote", out)
