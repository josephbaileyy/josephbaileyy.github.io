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


out = Path(__file__).resolve().parent.parent / "content/research-figures.js"
out.write_text(
    "// Explanatory schematics for the homepage research cards, drawn in the site palette.\n"
    "// They illustrate each method and contain no measured data. Generated by\n"
    "// v4/scripts/research-schematics.py; edit there and regenerate rather than by hand.\n"
    f"export const x17Schematic = `{x17()}`;\n\nexport const pileupSchematic = `{pileup()}`;\n"
)
print("wrote", out)
