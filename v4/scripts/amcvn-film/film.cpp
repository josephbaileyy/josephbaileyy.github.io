// Draws the film the AM CVn card ends on (js/components/amcvn-finale.js). See README.md here.
//
//   g++ -Ofast -march=native -fopenmp film.cpp -o film
//   ./film out.rgb 1200 700 300 0 1 9
//
// Arguments: output (raw RGB frames), width, height, frames in the loop, first frame, the one
// after the last, samples per pixel. Reads gas.f32, stars.f32 and level.f32, from gas.py.
// Lengths are in units of the distance between the two stars.
#include <omp.h>

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
using namespace std;
typedef float f;
struct V {
  f x, y, z;
  V(f a = 0, f b = 0, f c = 0) : x(a), y(b), z(c) {}
};
static inline V operator+(V a, V b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V operator-(V a, V b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V operator*(V a, f s) { return V(a.x * s, a.y * s, a.z * s); }
static inline V operator*(V a, V b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline f dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline f len(V a) { return sqrtf(dot(a, a)); }
static inline V nrm(V a) { return a * (1 / len(a)); }
static inline f mixf(f a, f b, f t) { return a + (b - a) * t; }
static inline V mixv(V a, V b, f t) { return a + (b - a) * t; }
static inline f cl(f x, f a = 0, f b = 1) { return x < a ? a : x > b ? b : x; }
static inline f ss(f a, f b, f x) {
  x = cl((x - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const f PI = 3.14159265f, TAU = 2 * PI;

// ---- noise: gradient noise in 3D, periodic along x
static inline unsigned hs(int x, int y, int z, int s) {
  unsigned h =
      x * 374761393u + y * 668265263u + z * 2147483647u * 0 + z * 1274126177u + s * 3266489917u;
  h = (h ^ (h >> 13)) * 1274126177u;
  h ^= h >> 16;
  h *= 2246822519u;
  return h ^ (h >> 13);
}
static inline f gr(unsigned h, f x, f y, f z) {  // 12 edges
  switch (h & 15) {
    case 0:
      return x + y;
    case 1:
      return -x + y;
    case 2:
      return x - y;
    case 3:
      return -x - y;
    case 4:
      return x + z;
    case 5:
      return -x + z;
    case 6:
      return x - z;
    case 7:
      return -x - z;
    case 8:
      return y + z;
    case 9:
      return -y + z;
    case 10:
      return y - z;
    case 11:
      return -y - z;
    case 12:
      return y + x;
    case 13:
      return -y + z;
    case 14:
      return y - x;
    default:
      return -y - z;
  }
}
static inline f noise(f x, f y, f z, int per, int s) {
  int X = (int)floorf(x), Y = (int)floorf(y), Z = (int)floorf(z);
  x -= X;
  y -= Y;
  z -= Z;
  int X1 = X + 1;
  if (per) {
    X %= per;
    if (X < 0) X += per;
    X1 %= per;
    if (X1 < 0) X1 += per;
  }
  f u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10),
    w = z * z * z * (z * (z * 6 - 15) + 10);
#define G(a, A, b, c) gr(hs(A, Y + b, Z + c, s), x - a, y - b, z - c)
  f r = mixf(
      mixf(mixf(G(0, X, 0, 0), G(1, X1, 0, 0), u), mixf(G(0, X, 1, 0), G(1, X1, 1, 0), u), v),
      mixf(mixf(G(0, X, 0, 1), G(1, X1, 0, 1), u), mixf(G(0, X, 1, 1), G(1, X1, 1, 1), u), v), w);
  return r;
}
// the same, for a whole column of heights at once
static const f GX[16] = {1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0, 1, 0, -1, 0},
               GY[16] = {1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, -1, 1, -1},
               GZ[16] = {0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1, 0, 1, 0, -1};
static inline void column(f x, f y, const f* z, int n, int per, int s, f k, f* out) {
  int X = (int)floorf(x), Y = (int)floorf(y);
  x -= X;
  y -= Y;
  int X1 = X + 1;
  X %= per;
  if (X < 0) X += per;
  X1 %= per;
  if (X1 < 0) X1 += per;
  f u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
#pragma omp simd
  for (int i = 0; i < n; i++) {
    f fz = floorf(z[i]);
    int Z = (int)fz;
    f t = z[i] - fz, w = t * t * t * (t * (t * 6 - 15) + 10);
#define C(A, b, c, dx)                                    \
  ({                                                      \
    unsigned h = hs(A, Y + b, Z + c, s) & 15;             \
    GX[h] * (x - dx) + GY[h] * (y - b) + GZ[h] * (t - c); \
  })
    f a = mixf(mixf(C(X, 0, 0, 0), C(X1, 0, 0, 1), u), mixf(C(X, 1, 0, 0), C(X1, 1, 0, 1), u), v),
      b = mixf(mixf(C(X, 0, 1, 0), C(X1, 0, 1, 1), u), mixf(C(X, 1, 1, 0), C(X1, 1, 1, 1), u), v);
    out[i] += k * mixf(a, b, w);
  }
}
static inline f fbm(V p, int o, int s, f g = .5f) {
  f a = 1, t = 0, n = 0;
  for (int i = 0; i < o; i++) {
    t += a * noise(p.x, p.y, p.z, 0, s + i);
    n += a;
    p = p * 2.03f + V(3.1f, 1.7f, 9.2f);
    a *= g;
  }
  return t / n;
}

// ---- the simulated gas: 48 frames, 512 angles, 192 log radii; r channel gas, g extra heat
const int SF = 48, SA = 512, SR = 192;
vector<f> sim;
const f U0 = logf(.04f), U1 = logf(.66f);
static inline void simAt(f a, f u, f fr, f& g, f& h) {
  a = a / TAU;
  a -= floorf(a);
  a *= SA;
  int a0 = (int)a;
  f fa = a - a0;
  a0 %= SA;
  int a1 = (a0 + 1) % SA;
  f x = cl((u - U0) / (U1 - U0), 0, .99999f) * (SR - 1);
  int x0 = (int)x;
  f fx = x - x0;
  fr -= floorf(fr);
  fr *= SF;
  int f0 = (int)fr;
  f ff = fr - f0;
  f0 %= SF;
  int f1 = (f0 + 1) % SF;
  g = h = 0;
  for (int i = 0; i < 8; i++) {
    f w = ((i & 1) ? fa : 1 - fa) * ((i & 2) ? fx : 1 - fx) * ((i & 4) ? ff : 1 - ff);
    size_t k = 2 * ((size_t)((i & 4) ? f1 : f0) * SA * SR + (size_t)((i & 1) ? a1 : a0) * SR + x0 +
                    ((i & 2) ? 1 : 0));
    g += w * sim[k];
    h += w * sim[k + 1];
  }
}

// ---- system
const f Q = .12f, MU = Q / (1 + Q);
f TIP, LOBE;
const f DW = .043f;
static f lobe(V p) {
  f r1 = len(p), r2 = len(p - V(1, 0, 0));
  return -1 / r1 - Q / r2 - .5f * (1 + Q) * ((p.x - MU) * (p.x - MU) + p.y * p.y) - LOBE;
}
static V spun(V v, f a) {
  f c = cosf(a), s = sinf(a);
  return V(c * v.x + s * v.y, c * v.y - s * v.x, v.z);
}

// ---- the disc on a grid turning with nothing: angle, log radius, height over the local thickness
const int NA = 3072, NR = 640, NZ = 18;
const f ZM = 2.4f;
const f R0 = .040f, R1 = .70f;
const f L0 = logf(R0), L1 = logf(R1), DL = (L1 - L0) / (NR - 1);
struct Cell {
  f d, e, s;
};  // density (optical depth per unit length), own light, light from the middle that gets here
vector<Cell> grid((size_t)NA* NR* NZ);
static inline f thick(f r) { return .018f * powf(r / .4f, 1.12f) + .0012f; }
static f W(f r) { return .5f * 3.1f * powf(max(r, .09f) / .45f, -1.5f); }  // laps per loop
void build(f t, f comp, f film) {
  const int L = (int)7;
  const f pre = .55f;
  const f con = 2.4f, fib = 1.4f, tau0 = 7.f;

#pragma omp parallel for schedule(dynamic, 16)
  for (int ia = 0; ia < NA; ia++) {
    f a = ia * TAU / NA;
    vector<f> dens(NR * NZ), em(NR * NZ);
    for (int ir = 0; ir < NR; ir++) {
      f u = L0 + ir * DL, r = expf(u), h = thick(r);
      f g, q;
      simAt(a - comp, u, film, g, q);
      g = powf(max(g, 0.f), .6f);
      g = max(g, .30f * ss(.52f, .36f, r)) * ss(.68f, .56f, r);
      f in = ss(.19f, .11f, r);
      g = mixf(g, .95f, in);
      q = mixf(q, .1f, in);
      f hole = ss(DW * .95f, DW * 1.35f, r);
      f nz[NZ];
      // two sets of streaks take turns, each wound up by the orbits while it lasts
      f nA[NZ] = {0}, nB[NZ] = {0}, nL[NZ] = {0}, ww = 0;
      for (int k = 0; k < 2; k++) {
        f x = t * L + .5f * k;
        int id = ((int)floorf(x)) % L;
        f tk = x - floorf(x);
        f w = sinf(PI * tk);
        w *= w;
        ww += w * w;
        if (w < 1e-4f) continue;
        f turn = TAU * W(r) * (tk + pre) / L;
        f wind = 1.5f * (r > .09f ? turn : 0);
        f s = (a - turn) / TAU;
        int sd = 1000 * (k + 1) + 37 * id;
        f amp = 1;
        for (int o = 0; o < 7; o++) {
          int m = 5 << o;
          f kr = 1.5f * (1 << o);
          f cyc = (kr + m / TAU * wind) * DL;
          f keep = amp * (1 - ss(.14f, .30f, cyc));
          if (keep > .004f) {
            f zs[NZ];
            for (int iz = 0; iz < NZ; iz++)
              zs[iz] = ((iz + .5f) / NZ * 2 - 1) * ZM * (.32f + .07f * o) + 7.7f * o;
            column(s * m, u * kr, zs, NZ, m, sd + o, w * keep, nA);
            if (o < 2) column(s * m, u * kr, zs, NZ, m, sd + o, w * keep, nL);
          }
          amp *= .84f;
        }
        amp = 1;
        for (int o = 0; o < 5; o++) {
          int m = 3 + 3 * o;
          f kr = 9.f * (1 << o);
          f cyc = (kr + m / TAU * wind) * DL;
          f keep = amp * (1 - ss(.16f, .34f, cyc));
          if (keep > .004f) {
            f zs[NZ];
            for (int iz = 0; iz < NZ; iz++)
              zs[iz] = ((iz + .5f) / NZ * 2 - 1) * ZM * .22f + 3.3f * o;
            column(s * m, u * kr, zs, NZ, m, sd + 20 + o, w * keep, nB);
          }
          amp *= .86f;
        }
      }
      f nn = 1 / sqrtf(max(ww, .05f));
      f base = tau0 / (h * 1.77f) * mixf(.62f, 1.f, ss(.5f, .2f, r));
      for (int iz = 0; iz < NZ; iz++) {
        f z = ((iz + .5f) / NZ * 2 - 1) * ZM;
        f A = nA[iz] * nn, B = nB[iz] * nn, l = nL[iz] * nn;
        f puff = 1 + .55f * l + .25f * q;
        f edge = g + 1.1f * A * ss(.0f, .40f, g) * ss(1.1f, .4f, g);  // the rim frays
        f body = ss(.05f, .62f, edge) * (.35f + .65f * min(edge, 1.4f));
        f sd = a - comp - .15f;
        sd -= TAU * floorf(sd / TAU + .5f);
        body *= 1 - ss(.45f, .54f, r) * expf(-sd * sd / .10f);
        body *= ss(.665f, .44f, r);
        f d = base * body * expf(con * A + fib * B) * expf(-z * z / (puff * puff));
        d *= ss(.0f, .06f, d / base);
        dens[ir * NZ + iz] = d * hole;
        em[ir * NZ + iz] = (1 + 2.6f * q) * expf(2.4f * A + 2.6f * B);
      }
    }
    // light from the middle, dimmed by the gas it passes on its way out
    vector<f> tr(NZ, 0.f);
    const f sig = .055f;
    for (int ir = 0; ir < NR; ir++) {
      f r = expf(L0 + ir * DL), r0 = expf(L0 + (ir - 1) * DL), k = thick(r) / r / (thick(r0) / r0),
        dr = r - r0;
      vector<f> nt(NZ);
      for (int iz = 0; iz < NZ; iz++) {
        f z = ((iz + .5f) / NZ * 2 - 1) * ZM * k;
        f x = (z / ZM * .5f + .5f) * NZ - .5f;
        f t0 = 0, d0 = 0;
        if (ir > 0) {
          x = cl(x, 0, NZ - 1.001f);
          int i = (int)x;
          f fx = x - i;
          t0 = mixf(tr[i], tr[i + 1], fx);
          d0 = mixf(dens[(ir - 1) * NZ + i], dens[(ir - 1) * NZ + i + 1], fx);
        }
        nt[iz] = t0 + .5f * (d0 + dens[ir * NZ + iz]) * dr * sig;
      }
      tr = nt;
      // and, from above and below, how deep it lies
      f h = thick(r) * 2 * ZM / NZ;
      f up = 0;
      vector<f> dep(NZ);
      f tot = 0;
      for (int iz = 0; iz < NZ; iz++) tot += dens[ir * NZ + iz] * h;
      for (int iz = 0; iz < NZ; iz++) {
        f m = dens[ir * NZ + iz] * h;
        f below = up + .5f * m;
        dep[iz] = min(below, tot - below);
        up += m;
      }
      for (int iz = 0; iz < NZ; iz++) {
        Cell& c = grid[((size_t)ia * NR + ir) * NZ + iz];
        c.d = dens[ir * NZ + iz];
        c.e = em[ir * NZ + iz] * expf(-.55f * dep[iz]);
        c.s = expf(-tr[iz]) * expf(-.35f * dep[iz]);
      }
    }
  }
}
static inline bool at(V p, f da, Cell& o) {
  f r = sqrtf(p.x * p.x + p.y * p.y);
  if (r < R0 || r >= R1) return false;
  f h = thick(r);
  f z = (p.z / h / ZM * .5f + .5f) * NZ - .5f;
  if (z < 0 || z > NZ - 1.001f) return false;
  f a = (atan2f(p.y, p.x) - da * W(r) * TAU) / TAU;
  a -= floorf(a);
  a *= NA;
  int a0 = (int)a;
  f fa = a - a0;
  a0 %= NA;
  int a1 = (a0 + 1) % NA;
  f x = (logf(r) - L0) / DL;
  int x0 = min((int)x, NR - 2);
  f fx = x - x0;
  int z0 = (int)z;
  f fz = z - z0;
  o.d = o.e = o.s = 0;
  for (int i = 0; i < 4; i++) {
    f w = ((i & 1) ? fa : 1 - fa) * ((i & 2) ? fx : 1 - fx);
    const Cell* c = &grid[((size_t)((i & 1) ? a1 : a0) * NR + x0 + ((i & 2) ? 1 : 0)) * NZ + z0];
    f w0 = w * (1 - fz), w1 = w * fz;
    o.d += w0 * c[0].d + w1 * c[1].d;
    o.e += w0 * c[0].e + w1 * c[1].e;
    o.s += w0 * c[0].s + w1 * c[1].s;
  }
  return o.d > 1e-3f;
}

// ---- colour of a hot body, linear, brightest channel 1
static V black(f T) {
  T /= 100;
  f r, g, b;  // fit after T. Helland, undone to linear
  if (T <= 66) {
    r = 255;
    g = 99.47f * logf(T) - 161.12f;
  } else {
    r = 329.7f * powf(T - 60, -.1332f);
    g = 288.12f * powf(T - 60, -.0755f);
  }
  b = T >= 66 ? 255 : T <= 19 ? 0 : 138.52f * logf(T - 10) - 305.04f;
  auto l = [](f v) { return powf(cl(v / 255), 2.2f); };
  V c(l(r), l(g), l(b));
  return c;
}

struct Cam {
  V eye, right, up, ahead;
  f foc, cx, cy;
};
struct Hit {
  V col;
  f t;
};
static V discTint(f heat) {  // one family: deep blue where cool, through pale blue, to white
  V a(.10f, .20f, .78f), b(.34f, .60f, 1.f), c(.86f, .94f, 1.f);
  return heat < .5f ? mixv(a, b, heat * 2) : mixv(b, c, min(1.f, (heat - .5f) * 2));
}

// the companion's skin. p is measured from the white dwarf, turning with the stars
static V skin(V p, V n, V e, f t) {
  V s = p - V(1, 0, 0);
  f face = cl(dot(n, e * -1.f));
  V q = s * (1 / .2f);
  V drift(cosf(TAU * t) * .10f, sinf(TAU * t) * .10f, 0);  // slow boiling that closes on itself
  V w(fbm(q * 1.6f + drift, 3, 11), fbm(q * 1.6f + V(5, 2, 1) - drift, 3, 12),
      fbm(q * 1.6f + V(1, 7, 3), 3, 13));
  f big = fbm(q * 1.7f + w * 1.3f, 5, 21, .55f);
  f fine = fbm(q * 13.f + w * 1.8f + drift * 3, 4, 31, .6f);
  f cell = 1 - fabsf(noise(q.x * 15 + w.x * 6, q.y * 15 + w.y * 6, q.z * 15 + w.z * 6, 0, 41));
  f v = .5f + .6f * big + .8f * fine + .6f * (cell - .8f);
  f T = 2650 + 1400 * (v - .5f);
  // light and heat from the middle of the disc
  V sun = nrm(p * -1.f);
  f mu = dot(n, sun);
  f lit = mu > -.12f ? powf(ss(-.12f, 1.f, mu), 1.25f) : 0;
  f near_ = .25f / dot(p, p);
  f irr = lit * near_;
  f T4 = powf(T, 4) + 1.0e15f * irr;
  f Te = powf(T4, .25f);
  V c = black(Te);
  f pu = mixf(1.9f, 1.f, ss(2400, 6800, Te));
  c = V(c.x, powf(c.y, pu), powf(c.z, pu)) * (.21f * powf(Te / 3000.f, 4.4f));
  c = c * (.55f + .9f * v);
  c = c + V(.62f, .78f, 1.f) * (.16f * irr * (.75f + .5f * v));  // reflected
  f limb = mixf(.16f, 1.f, powf(face, .75f));
  V lc(limb, powf(limb, 1.25f), powf(limb, 1.5f));
  return c * lc + V(1.f, .36f, .12f) * (.16f * powf(1 - face, 3.5f) * (.5f + 1.2f * lit));
}

int main(int n, char** v) {
  int Wd = atoi(v[2]), Ht = atoi(v[3]), F = atoi(v[4]), f0 = atoi(v[5]), f1 = atoi(v[6]),
      spp = atoi(v[7]);
  sim.resize((size_t)2 * SF * SA * SR);
  FILE* q = fopen("gas.f32", "rb");
  if (fread(sim.data(), 4, sim.size(), q) != sim.size()) return 1;
  fclose(q);
  vector<f> levels;
  q = fopen("level.f32", "rb");
  if (q) {
    f z;
    while (fread(&z, 4, 1, q) == 1) levels.push_back(z);
    fclose(q);
  }
  vector<f> st;
  q = fopen("stars.f32", "rb");
  f b[5];
  while (fread(b, 4, 5, q) == 5) st.insert(st.end(), b, b + 5);
  fclose(q);
  {
    f lo = .3, hi = .95;
    for (int i = 0; i < 60; i++) {
      f x = (lo + hi) / 2;
      f p = -1 / (x * x) + Q / ((1 - x) * (1 - x)) + (1 + Q) * (x - MU);
      if (p > 0)
        hi = x;
      else
        lo = x;
    }
    TIP = lo;
    LOBE = 0;
    LOBE = lobe(V(TIP, 0, 0));
  }
  FILE* out = strcmp(v[1], "-") ? fopen(v[1], "wb") : stdout;
  const f PEAK = .249f, PLACE = -.35f, BRIGHT = .28f;
  for (int fr = f0; fr < f1; fr++) {
    double T0 = omp_get_wtime();
    f t = (fr + .5f) / F;
    f comp = PLACE + TAU * (t - PEAK), film = t - PEAK + BRIGHT;
    build(t, comp, film);
    double T1 = omp_get_wtime();
    Cam C;
    f tilt = 69 * PI / 180, roll = -14 * PI / 180, away = 3.3f;
    C.ahead = V(0, sinf(tilt), -cosf(tilt));
    V rr(1, 0, 0), uu(0, cosf(tilt), sinf(tilt));
    C.right = rr * cosf(roll) + uu * sinf(roll);
    C.up = uu * cosf(roll) - rr * sinf(roll);
    f px = Wd / 480.f;
    C.foc = 236 * px * away;
    C.cx = 240 * px;
    C.cy = 116 * px;
    vector<V> img((size_t)Wd * Ht);
    // stars, as points of light, with a faint band of far-off haze
    vector<V> sky(img.size());
#pragma omp parallel for
    for (int y = 0; y < Ht; y++)
      for (int x = 0; x < Wd; x++) {
        V p(x / (f)Wd * 3.2f, y / (f)Wd * 3.2f, .5f);
        f band = ss(
            .25f, 1.f,
            .5f + .9f * fbm(p * .9f + V(4, 1, 0), 5, 71) + .25f * (p.x * .35f - p.y * .6f + .1f));
        f fine = .5f + fbm(p * 2.6f + V(1, 8, 0), 5, 81);
        sky[(size_t)y * Wd + x] =
            (V(.0006f, .0007f, .0014f) + V(.0036f, .0034f, .0080f) * (band * fine * fine * 2.f)) *
            1.f;
      }
    for (size_t i = 0; i + 4 < st.size(); i += 5) {
      f X = st[i] * .86f + .07f;
      X *= Wd;
      f Y = st[i + 1] * Ht;
      f fl = (st[i + 2] + st[i + 3] + st[i + 4]) / 3;
      f B = .55f * powf(fl / 26.f, 3.0f);
      f s = .62f * px / 2.5f + .12f * powf(fl / 20, .5f);
      V c(st[i + 2], st[i + 3], st[i + 4]);
      c = c * (1 / fl);
      c = V(powf(c.x, 2.2f), powf(c.y, 2.2f), powf(c.z, 2.2f));
      if (hypotf(X / Wd - .21f * .86f - .07f, (Y / Ht - .256f) * .58f) < .02f) continue;
      for (int y = max(0, (int)Y - 7); y < min(Ht, (int)Y + 8); y++)
        for (int x = max(0, (int)X - 7); x < min(Wd, (int)X + 8); x++) {
          f d = ((x + .5f - X) * (x + .5f - X) + (y + .5f - Y) * (y + .5f - Y)) / (2 * s * s);
          sky[(size_t)y * Wd + x] = sky[(size_t)y * Wd + x] + c * (B * expf(-d));
        }
    }
    {
      unsigned h = 99;
      auto rn = [&]() {
        h = h * 1664525u + 1013904223u;
        return (h >> 8) / 16777216.f;
      };  // fainter ones between, drawn
      for (int i = 0; i < (int)420; i++) {
        f X = rn() * Wd, Y = rn() * Ht, m = powf(rn(), 5.f) * .16f + .012f, k = rn();
        V c = mixv(V(1, .80f, .62f), V(.68f, .80f, 1), k);
        f s = .5f * px / 2.5f;
        for (int y = max(0, (int)Y - 3); y < min(Ht, (int)Y + 4); y++)
          for (int x = max(0, (int)X - 3); x < min(Wd, (int)X + 4); x++) {
            f d = ((x + .5f - X) * (x + .5f - X) + (y + .5f - Y) * (y + .5f - Y)) / (2 * s * s);
            sky[(size_t)y * Wd + x] = sky[(size_t)y * Wd + x] + c * (m * expf(-d));
          }
      }
    }
    const f LIGHT = .0055f, OWN = .05f;
    const f lv = levels.empty()
                     ? 1
                     : .86f + .28f * levels[min((size_t)(t * levels.size()), levels.size() - 1)];
#pragma omp parallel for schedule(dynamic, 4)
    for (int y = 0; y < Ht; y++)
      for (int x = 0; x < Wd; x++) {
        V sum;
        for (int k = 0; k < spp; k++) {
          unsigned h = hs(x, y, fr * 0 + k, 5);
          f j1 = (h & 1023) / 1024.f, j2 = ((h >> 10) & 1023) / 1024.f,
            j3 = ((h >> 20) & 1023) / 1024.f;
          int g = (int)ceilf(sqrtf(spp));
          f ox = ((k % g) + j1) / g, oy = ((k / g) + j2) / ((spp + g - 1) / g);
          f sh = ((k * 7 % spp + j3) / spp - .5f) * .55f / F;  // where the shutter is
          f ang = comp + TAU * sh;
          V way(cosf(ang), sinf(ang), 0);
          V eye = C.ahead * (-away) + way * MU;
          V d = nrm(C.ahead * C.foc + C.right * (x + ox - C.cx) + C.up * (C.cy - (y + oy)));
          f clear = 1;
          V c;
          f nearest = 1e9;
          V solid;
          f halo = 0;
          f bq = dot(eye, d), gap = bq * bq - dot(eye, eye) + DW * DW;
          if (gap > 0) {
            nearest = -bq - sqrtf(gap);
            V nn = nrm(eye + d * nearest);
            solid = V(.80f, .90f, 1.f) * (22.f * (.55f + .45f * max(dot(nn, d * -1.f), 0.f)));
          }
          // companion
          V o = spun(eye, ang), e = spun(d, ang);
          V mid((TIP + 1.24f) / 2, 0, 0);
          f R = (1.24f - TIP) / 2 + .04f;
          f b2 = dot(o - mid, e), g2 = b2 * b2 - dot(o - mid, o - mid) + R * R;
          if (g2 > 0) {
            f sq = sqrtf(g2), from = -b2 - sq, stp = 2 * sq / 70, tt = from, least = 1e9;
            bool hit = false;
            f tl = 0;
            for (int i = 0; i <= 70; i++) {
              V p = o + e * tt;
              f l = p.x > TIP ? lobe(p) : 1e3f;
              if (l < 0) {
                hit = true;
                break;
              }
              if (p.x > TIP + .02f && l < least) {
                least = l;
                tl = tt;
              }
              tt += stp;
            }
            if (hit) {
              f lo = tt - stp, hi = tt;
              for (int i = 0; i < 14; i++) {
                f m = (lo + hi) / 2;
                V p = o + e * m;
                if (p.x > TIP && lobe(p) < 0)
                  hi = m;
                else
                  lo = m;
              }
              if (hi < nearest) {
                nearest = hi;
                V p = o + e * hi;
                f E = .0008f;
                V nn = nrm(V(lobe(p + V(E, 0, 0)) - lobe(p - V(E, 0, 0)),
                             lobe(p + V(0, E, 0)) - lobe(p - V(0, E, 0)),
                             lobe(p + V(0, 0, E)) - lobe(p - V(0, 0, E))));
                solid = skin(p, nn, e, t);
              }
            } else if (least < 1.f) {
              V p = o + e * tl;
              V s = nrm(p - V(1, 0, 0));
              f w = 1.f + .8f * fbm(s * 5.f + V(2, 0, 1), 4, 91);
              f lit = ss(-.5f, 1.f, -s.x);
              f E = .002f;
              V gd(lobe(p + V(E, 0, 0)) - lobe(p - V(E, 0, 0)),
                   lobe(p + V(0, E, 0)) - lobe(p - V(0, E, 0)),
                   lobe(p + V(0, 0, E)) - lobe(p - V(0, 0, E)));
              f far_ = least / max(len(gd) / (2 * E), .05f);
              halo = expf(-far_ * 55.f / max(w, .45f)) * (.16f + 1.2f * lit);
              halo *= ss(TIP + .03f, TIP + .27f, p.x);
              if (tl > nearest) halo = 0;
            }
          }
          // the stream: strands of gas falling ahead of the companion
          // sampled along the ray where it crosses the slab around the orbit plane, with the disc
          f hm = thick(R1) * ZM;
          f tA = (hm - eye.z) / d.z, tB = (-hm - eye.z) / d.z;
          if (tA > tB) swap(tA, tB);
          // only where it is inside the disc's cylinder or near the stream
          f A2 = d.x * d.x + d.y * d.y, B2 = eye.x * d.x + eye.y * d.y,
            C2 = eye.x * eye.x + eye.y * eye.y - .78f * .78f, D2 = B2 * B2 - A2 * C2;
          if (D2 > 0) {
            f s2 = sqrtf(D2);
            tA = max(tA, (-B2 - s2) / A2);
            tB = min(tB, (-B2 + s2) / A2);
          } else
            tB = tA - 1;
          f tt = tA + j3 * .004f;
          while (tt < tB && tt < nearest && clear > .004f) {
            V p = eye + d * tt;
            f r = sqrtf(p.x * p.x + p.y * p.y);
            f ds = cl(.13f * thick(r) / max(fabsf(d.z), .2f), .0005f, .006f);
            Cell g_;
            f sg = 0;
            V src;
            if (at(p, sh, g_)) {
              sg = g_.d;
              f ro = max(r, .085f);
              f own = lv * OWN * powf(ro / .4f, -.95f) * g_.e;
              f sc = lv * LIGHT / (r * r + .010f) * g_.s;
              f heat = cl(mixf(.24f, 1.05f, powf(ss(.50f, .06f, r), 1.3f)) +
                          .16f * log10f(g_.e + 1e-3f));
              src = discTint(heat) * own +
                    mixv(V(.50f, .70f, 1.f), V(.86f, .94f, 1.f), ss(.4f, .1f, r)) * sc;
            }
            // stream
            if (r > .20f && r < .78f) {
              V c0 = spun(p, ang);
              f fall = TIP - c0.x;
              if (fall > -.02f && fall < .50f) {
                f mid_ = .48f * fall - .25f * fall * fall, sl = .48f - .5f * fall;
                f off = (c0.y - mid_) / sqrtf(1 + sl * sl);
                f wid =
                    mixf(.021f, .0085f, ss(-.03f, .13f, fall)) * (1 + 1.6f * ss(.15f, .40f, fall));
                f wz = wid * .8f;
                f rr = (off * off / (wid * wid) + c0.z * c0.z / (wz * wz));
                if (rr < 9) {
                  int LN = 6;
                  V np(fall * 5.f, off / wid * 1.5f, c0.z / wz * 1.0f);
                  f n0 = 0, wsum = 0;
                  for (int k2 = 0; k2 < 2; k2++) {
                    f x_ = t * LN + .5f * k2;
                    int id = ((int)floorf(x_)) % LN;
                    f tk = x_ - floorf(x_);
                    f w_ = sinf(PI * tk);
                    w_ *= w_;
                    V q_ = np;
                    q_.x -= tk * 2.2f;
                    n0 +=
                        w_ *
                        (noise(q_.x, q_.y, q_.z, 0, 300 + id * 7 + k2) +
                         .6f * noise(q_.x * 2.1f, q_.y * 2.2f, q_.z * 2.2f, 0, 301 + id * 7 + k2) +
                         .4f * noise(q_.x * 3.6f, q_.y * 4.6f, q_.z * 4.6f, 0, 302 + id * 7 + k2));
                    wsum += w_ * w_;
                  }
                  n0 /= sqrtf(max(wsum, .05f));
                  f g1, q1;
                  simAt(atan2f(c0.y, c0.x), logf(max(r, .05f)), film, g1, q1);
                  f dn = expf(-rr * 1.1f) * expf(1.2f * n0) * ss(-.02f, .02f, fall) *
                         ss(1.2f, .45f, g1 * ss(.12f, .25f, fall)) * ss(.36f, .19f, fall);
                  dn = max(dn - .05f, 0.f);
                  f sgs = dn * 110.f * mixf(1.f, .8f, ss(0, .2f, fall));
                  V sc = mixv(V(1.f, .50f, .20f), V(.62f, .76f, 1.f), ss(.0f, .17f, fall));
                  f li = .14f / (r * r) * (.55f + .9f * max(n0 + .35f, 0.f));
                  if (sgs > 1e-3f) {
                    src = (src * sg + sc * (li * sgs)) * (1 / (sg + sgs));
                    sg += sgs;
                  }
                }
              }
            }
            if (sg > 1e-3f) {
              f a = 1 - expf(-sg * ds);
              c = c + src * (clear * a);
              clear *= 1 - a;
            }
            tt += ds;
          }
          if (nearest < 1e8f)
            c = c + solid * clear;
          else {
            V s = sky[(size_t)y * Wd + x];
            c = c + (s + V(1.f, .40f, .16f) * (halo * .19f)) * clear;
          }
          f mx = max(c.x, max(c.y, c.z));
          sum = sum + c * (1 / (1 + mx));
        }
        img[(size_t)y * Wd + x] = sum * (1.f / spp);
        V& I = img[(size_t)y * Wd + x];
        f mx = max(I.x, max(I.y, I.z));
        I = I * (1 / max(1 - mx, .02f));
      }
    double T2 = omp_get_wtime();
    // ---- the lens: light spreads at several widths
    int hw = Wd / 2, hh = Ht / 2;
    vector<V> sm((size_t)hw * hh);
#pragma omp parallel for
    for (int y = 0; y < hh; y++)
      for (int x = 0; x < hw; x++) {
        V s = img[(size_t)2 * y * Wd + 2 * x] + img[(size_t)2 * y * Wd + 2 * x + 1] +
              img[(size_t)(2 * y + 1) * Wd + 2 * x] + img[(size_t)(2 * y + 1) * Wd + 2 * x + 1];
        sm[(size_t)y * hw + x] = s * .25f;
      }
    vector<V> glow(sm.size());
    f sg[5] = {1.6f, 5, 14, 38, 95}, wt[5] = {.10f, .075f, .05f, .022f, .013f};
    vector<V> cur = sm;
    f have = 0;
    for (int l = 0; l < 5; l++) {
      f s = sg[l] * px / 2.5f;
      f add = sqrtf(max(s * s - have * have, .01f));
      have = s;
      // three box passes each way come close to a bell curve
      int rad = max(1, (int)roundf((sqrtf(12 * add * add / 3 + 1) - 1) / 2));
      for (int pass = 0; pass < 3; pass++) {
        vector<V> t2(cur.size());
        f iv = 1.f / (2 * rad + 1);
#pragma omp parallel for
        for (int y = 0; y < hh; y++) {
          V s_;
          auto g = [&](int x) { return (x < 0 || x >= hw) ? V() : cur[(size_t)y * hw + x]; };
          for (int x = -rad; x <= rad; x++) s_ = s_ + g(x);
          for (int x = 0; x < hw; x++) {
            t2[(size_t)y * hw + x] = s_ * iv;
            s_ = s_ + g(x + rad + 1) - g(x - rad);
          }
        }
#pragma omp parallel for
        for (int x = 0; x < hw; x++) {
          V s_;
          auto g = [&](int y) { return (y < 0 || y >= hh) ? V() : t2[(size_t)y * hw + x]; };
          for (int y = -rad; y <= rad; y++) s_ = s_ + g(y);
          for (int y = 0; y < hh; y++) {
            cur[(size_t)y * hw + x] = s_ * iv;
            s_ = s_ + g(y + rad + 1) - g(y - rad);
          }
        }
      }
      V tn = l < 2    ? V(1, 1, 1)
             : l == 2 ? V(.80f, .92f, 1.1f)
             : l == 3 ? V(.55f, .78f, 1.2f)
                      : V(.42f, .66f, 1.25f);
      for (size_t i = 0; i < glow.size(); i++) glow[i] = glow[i] + cur[i] * tn * wt[l];
    }
    vector<unsigned char> o8((size_t)Wd * Ht * 3);
    const f EXPO = 1.35f;
    auto look = [&](f x, f y) {
      x = cl(x * .5f - .25f, 0, hw - 1.001f);
      y = cl(y * .5f - .25f, 0, hh - 1.001f);
      int X = (int)x, Y = (int)y;
      x -= X;
      y -= Y;
      return mixv(mixv(glow[(size_t)Y * hw + X], glow[(size_t)Y * hw + X + 1], x),
                  mixv(glow[(size_t)(Y + 1) * hw + X], glow[(size_t)(Y + 1) * hw + X + 1], x), y);
    };
#pragma omp parallel for
    for (int y = 0; y < Ht; y++)
      for (int x = 0; x < Wd; x++) {
        V c = (img[(size_t)y * Wd + x] * (1 - .10f) + look(x, y)) * EXPO;
        f vx = (x + .5f) / Wd - .5f, vy = ((y + .5f) / Ht - .45f) * .58f;
        c = c * (1 - 1.1f * (vx * vx + vy * vy));
        // film: bright colours drift to white, darks keep theirs
        const f X_ = .09f;
        V m(c.x * (1 - 2 * X_) + (c.y + c.z) * X_, c.y * (1 - 2 * X_) + (c.x + c.z) * X_,
            c.z * (1 - 2 * X_) + (c.x + c.y) * X_);
        auto cv = [&](f z) {
          z = max(z, 0.f) * .82f;
          return cl((z * (2.51f * z + .03f)) / (z * (2.43f * z + .59f) + .14f));
        };
        m = V(cv(m.x), cv(m.y), cv(m.z));
        f l = .2126f * m.x + .7152f * m.y + .0722f * m.z;
        f sa = 1.22f;
        m = V(l + (m.x - l) * sa, l + (m.y - l) * sa, l + (m.z - l) * sa);
        unsigned h = hs(x, y, fr, 9), h2 = hs(x, y, fr, 10);
        f gn = ((h & 65535) / 65536.f + (h >> 16) / 65536.f - 1) * .011f;
        f fl[3] = {.0009f, .0010f, .0019f};
        f a[3] = {m.x, m.y, m.z};
        for (int k = 0; k < 3; k++) {
          f z = powf(max(a[k], 0.f) + fl[k], 1 / 2.2f) + gn;
          o8[((size_t)y * Wd + x) * 3 + k] =
              (unsigned char)cl(z * 255 + ((h2 >> (8 * k)) & 255) / 256.f, 0, 255);
        }
      }
    fwrite(o8.data(), 1, o8.size(), out);
    fflush(out);
    fprintf(stderr, "%d grid %.1f march %.1f lens %.1f\n", fr, T1 - T0, T2 - T1,
            omp_get_wtime() - T2);
  }
}
