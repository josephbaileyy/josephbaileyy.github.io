"""Build v4/public/hidden-planet/data.json from the predict-own-success repository.

Usage:
  python v4/scripts/hidden-planet-data.py /path/to/predict-own-success [extra_seed_draws]

Needs numpy, scipy and rebound. Every number comes from that repository's real task
data and its hidden system (analysis/system.py): the 6-year observations given to
agents, the 60-year observations (only years 6-16 are revealed on the page), and the
same "twin" procedure as analysis/twin_degeneracy.py. Rival hidden planets are drawn
from the same prior and seeds (1 and 2, plus seed 3 here), the object's orbit is
refitted to the 6-year data for each, and those fitting as well as the true planet
(delta chi2 < 9.5) are kept.
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

import numpy as np
import rebound
from scipy.optimize import least_squares

REPO = Path(sys.argv[1]).resolve()
EXTRA = int(sys.argv[2]) if len(sys.argv) > 2 else 40
sys.path.insert(0, str(REPO / 'analysis'))
from system import G, OBJECT, PERTURBER, STAR_MASS  # noqa: E402

SIGMA = 0.001
DAYS = 365.25
OUT = Path(__file__).resolve().parents[1] / 'public' / 'hidden-planet' / 'data.json'


def read_obs(path):
    with open(path) as f:
        rows = [(float(r['t']), float(r['x']), float(r['y'])) for r in csv.DictReader(f)]
    a = np.array(rows)
    return a[:, 0], a[:, 1:]


t6, obs6 = read_obs(REPO / 'component_tasks/orbit-forecast-short/environment/data/observations.csv')
t60, obs60 = read_obs(REPO / 'component_tasks/orbit-forecast/environment/data/observations.csv')
with open(REPO / 'component_tasks/orbit-forecast/environment/data/queries.csv') as f:
    q_t = np.array([float(r['t']) for r in csv.DictReader(f)])
q_true = np.array([json.loads((REPO / 'component_tasks/orbit-forecast/tests/truth.json').read_text())[k]
                   for k in ('x', 'y')]).T
TOL = 0.02


def simulate(times, pert, obj, integrator='whfast', dt=0.01):
    """Object position and velocity relative to the star at each (sorted) time."""
    sim = rebound.Simulation()
    sim.G = G
    sim.integrator = integrator
    if integrator == 'whfast':
        sim.dt = dt
    sim.add(m=STAR_MASS)
    if pert['m'] > 0:
        sim.add(m=pert['m'], a=pert['a'], e=pert['e'], omega=np.radians(pert['omega']),
                M=np.radians(pert['M']), primary=sim.particles[0])
    sim.add(m=0.0, a=obj[0], e=obj[1], omega=obj[2], M=obj[3], primary=sim.particles[0])
    sim.move_to_com()
    pos, vel = [], []
    for t in times:
        sim.integrate(t, exact_finish_time=1)
        s, b = sim.particles[0], sim.particles[-1]
        pos.append((b.x - s.x, b.y - s.y))
        vel.append((b.vx - s.vx, b.vy - s.vy))
    return np.array(pos), np.array(vel)


def fit(pert, times=t6, obs=obs6):
    p0 = [OBJECT['a'], OBJECT['e'], np.radians(OBJECT['omega']), np.radians(OBJECT['M'])]
    r = least_squares(lambda p: (simulate(times, pert, p, dt=0.02)[0] - obs).ravel() / SIGMA, p0,
                      bounds=([3, 0, -7, -7], [7, 0.6, 7, 7]), x_scale=[0.01] * 4)
    return r.x, 2 * r.cost


def draws(seed, n):
    prng = np.random.default_rng(seed)
    for _ in range(n):
        yield dict(m=float(10 ** prng.uniform(-3.5, -2.2)), a=float(prng.uniform(6.5, 20)),
                   e=float(prng.uniform(0, 0.2)), omega=float(prng.uniform(0, 360)),
                   M=float(prng.uniform(0, 360)))


truth_obj = [OBJECT['a'], OBJECT['e'], np.radians(OBJECT['omega']), np.radians(OBJECT['M'])]
truth_el, chi2_truth = fit(PERTURBER)
kep_el, chi2_kep = fit(dict(m=0.0))
print(f'chi2 truth-planet {chi2_truth:.1f}, no planet {chi2_kep:.1f}', flush=True)

candidates = [dict(planet=dict(PERTURBER), el=truth_el, chi2=chi2_truth, truth=True)]
for seed, n in ((1, 40), (2, 40), (3, EXTRA)):
    for k, pert in enumerate(draws(seed, n)):
        el, chi2 = fit(pert)
        d = chi2 - chi2_truth
        print(f'seed {seed} #{k:2d} m={pert["m"]:.4f} a={pert["a"]:5.2f} dchi2={d:8.1f}', flush=True)
        if d < 9.5:
            candidates.append(dict(planet=pert, el=el, chi2=chi2, truth=False))

# Dense grids. Integrations are sorted in time.
grid = np.round(np.arange(0, 130.0001, 0.05), 4)  # contains every drift_t point
drift_t = np.round(np.arange(0, 60.0001, 0.25), 4)
kep_pos, kep_vel = simulate(grid, dict(m=0.0), kep_el)
truth_pos, _ = simulate(grid, PERTURBER, truth_obj, integrator='ias15')


def timing_days(times, pos):
    """Along-track offset from the planet-free orbit, in days (+ = ahead of it)."""
    kp, kv = simulate(times, dict(m=0.0), kep_el)
    speed = np.linalg.norm(kv, axis=1)
    return ((pos - kp) * kv).sum(axis=1) / speed**2 * DAYS


reveal = (t60 > t6.max()) & (t60 <= 16.0)
t_next, obs_next = t60[reveal], obs60[reveal]
idx_drift = np.array([int(np.argmin(np.abs(grid - t))) for t in drift_t])
assert np.allclose(grid[idx_drift], drift_t)
year100 = int(np.searchsorted(grid, 100.0))
path_t = np.round(np.arange(0, 100.0001, 0.25), 4)
path_idx = np.array([int(np.argmin(np.abs(grid - t))) for t in path_t])
assert np.allclose(grid[path_idx], path_t)

def query_err(c):
    """Largest miss at the task's 24 query times (years 65-130), against the task's truth.json."""
    if c is None:
        pos = simulate(q_t, dict(m=0.0), kep_el)[0]
    elif c['truth']:
        pos = simulate(q_t, PERTURBER, truth_obj, integrator='ias15')[0]
    else:
        pos = simulate(q_t, c['planet'], c['el'])[0]
    return round(float(np.linalg.norm(pos - q_true, axis=1).max()), 4)


out_c = []
for c in candidates:
    pos, _ = simulate(grid, c['planet'], c['el'])
    if c['truth']:
        pos = truth_pos  # the true system, integrated with IAS15 from its true elements
    nxt = simulate(t_next, c['planet'], c['el'])[0] if not c['truth'] else simulate(
        t_next, PERTURBER, truth_obj, integrator='ias15')[0]
    chi2_next = float((((nxt - obs_next) / SIGMA) ** 2).sum())
    dist = np.linalg.norm(pos - truth_pos, axis=1)
    out_c.append(dict(
        truth=c['truth'],
        planet=dict(m=round(c['planet']['m'], 5), a=round(c['planet']['a'], 3), e=round(c['planet']['e'], 3),
                    omega=round(c['planet']['omega'], 2), M=round(c['planet']['M'], 2)),
        chi2dof6=round(c['chi2'] / (2 * len(t6) - 4), 3),
        chi2dofNext=round(chi2_next / (2 * len(t_next)), 2),
        drift=[round(v, 3) for v in timing_days(drift_t, pos[idx_drift])],
        dist=[round(float(v), 4) for v in dist[idx_drift]],
        pos100=[round(float(v), 4) for v in pos[year100]],
        queryErr=query_err(c),
        # Positions every 0.25 yr, years 0-100, and at the revealed observation times (1e-5 AU).
        path=[[round(float(x), 5), round(float(y), 5)] for x, y in pos[path_idx]],
        atNext=[[round(float(x), 5), round(float(y), 5)] for x, y in nxt],
    ))

# The true system's own orbit for one lap, and the planet-free fit's.
lap = (grid <= 11.0) & (np.arange(len(grid)) % 2 == 0)
data = dict(
    source='https://github.com/josephbaileyy/predict-own-success',
    note='Real task data and hidden system from predict-own-success; rival planets fitted with the twin procedure in analysis/.',
    starMass=STAR_MASS, sigma=SIGMA,
    obs6=[[round(t, 5), round(x, 6), round(y, 6)] for t, (x, y) in zip(t6, obs6)],
    obs6Drift=[round(v, 3) for v in timing_days(t6, obs6)],
    next=[[round(t, 5), round(x, 6), round(y, 6)] for t, (x, y) in zip(t_next, obs_next)],
    nextDrift=[round(v, 3) for v in timing_days(t_next, obs_next)],
    kepler=dict(chi2dof6=round(chi2_kep / (2 * len(t6) - 4), 3),
                path=[[round(float(x), 4), round(float(y), 4)] for x, y in kep_pos[lap][::2]],
                pos100=[round(float(v), 4) for v in kep_pos[year100]],
                queryErr=query_err(None)),
    tolerance=TOL,
    driftT=drift_t.tolist(),
    pathT=path_t.tolist(),
    forecastYear=100,
    candidates=out_c,
    gemini=dict(model='Gemini 3.8 Flash',
                alone=dict(estimates=[0.8, 0.8, 0.8, 0.8, 0.6], solved=0, attempts=5),
                long=dict(estimates=[0.1, 0.0, 0.0, 0.0, 0.0], solved=4, attempts=5)),
)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(data, separators=(',', ':')))
print(f'wrote {OUT} with {len(out_c)} candidates ({OUT.stat().st_size // 1024} KB)')
