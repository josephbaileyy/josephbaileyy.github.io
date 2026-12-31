// The globe's body, painted per pixel on its own canvas under the marks. One quad and one
// small texture, so a phone's graphics chip has little to do, and it only runs when the
// view changes. Without WebGL 2 this returns null and the caller draws a plain sphere.
const VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0., 1.); }`;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 size, center;
uniform float r, eye, quiet, scale;
uniform mat3 rest;
uniform sampler2D field;
out vec4 color;
const vec3 L = normalize(vec3(-.45, -.55, .7));
const float PI = 3.14159265;

vec2 uv(vec3 p) { return vec2(atan(p.x, p.z) / (2. * PI) + .5, asin(clamp(p.y, -1., 1.)) / PI + .5); }
vec4 land(vec3 p) { return texture(field, uv(p)); }

float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1103, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

// Latitude and longitude lines every 30 degrees, one even width whatever the angle.
float grid(vec3 p, float width) {
  float lat = asin(clamp(p.y, -1., 1.)), lon = atan(p.x, p.z), round = cos(lat);
  float a = abs(fract(lat / (PI / 6.) + .5) - .5) * (PI / 6.);
  float b = abs(fract(lon / (PI / 6.) + .5) - .5) * (PI / 6.) * round;
  float px = width / r;
  float m = smoothstep(px * 1.6, px * .4, a) * step(abs(lat), 1.2);
  return max(m, smoothstep(px * 1.6, px * .4, b) * smoothstep(.17, .4, round));
}
`;

const BODY = `
// A planet seen from orbit: land where a subject holds together, water between.
float ground(vec3 p) {
  return land(p).a + (noise(p * 9.) - .5) * .16 + (noise(p * 23.) - .5) * .07;
}
vec4 body(vec3 N, vec3 V) {
  vec3 p = rest * N;
  vec4 f = land(p);
  float e = .012, h = ground(p);
  // The slope of the ground, read on two short steps across the surface.
  vec3 X = normalize(cross(vec3(0, 1, 0), N)), Y = cross(N, X);
  float hx = ground(rest * normalize(N + X * e)) - h, hy = ground(rest * normalize(N + Y * e)) - h;
  float shore = .34, px = 1.4 / r;
  float isLand = smoothstep(shore - .012, shore + .012, h);
  float up = max(0., h - shore);
  vec3 bump = normalize(N - (X * hx + Y * hy) / e * .12 * isLand);
  float sun = max(0., dot(bump, L)), day = smoothstep(-.35, .75, dot(N, L));
  float facing = max(0., dot(N, V));

  vec3 tone = f.rgb;
  vec3 deep = mix(pow(tone, vec3(1.7)), vec3(dot(tone, vec3(.3, .55, .15))) * vec3(.5, .62, .8), .22);
  vec3 dry = deep * (.17 + .20 * smoothstep(0., 1.6, up)) * (.40 + 1.05 * sun);
  // Contour lines, as on a walking map: more of them where more ideas sit together.
  float steps = sqrt(up) * 5., near = abs(fract(steps) - .5), w = fwidth(steps);
  dry += tone * .085 * smoothstep(.5 - 1.3 * w, .5 - .2 * w, near) * isLand;
  float shelf = smoothstep(shore - .24, shore, h);
  vec3 wet = mix(vec3(.010, .026, .052), vec3(.022, .070, .112), day);
  wet += vec3(.03, .12, .16) * shelf * day;
  wet += vec3(.5, .75, 1.) * grid(p, .7) * .05 * facing;
  float glint = pow(max(0., dot(reflect(-V, N), L)), 22.);
  wet += vec3(.45, .7, .95) * glint * .20;
  vec3 c = mix(wet, dry, isLand);
  c += tone * .34 * smoothstep(.028, 0., abs(h - shore)) * (.3 + .7 * day);
  c *= .34 + .66 * day;
  c *= .55 + .45 * smoothstep(0., .45, facing);
  c += vec3(.28, .60, 1.) * pow(1. - facing, 4.2) * (.16 + .62 * day);
  return vec4(c * (1. - .62 * quiet), 1.);
}
vec4 around(vec2 p, float d) {
  float day = smoothstep(.9, -.9, p.x + p.y);
  return vec4(vec3(.26, .56, 1.) * (exp(-d * 30.) * .46 + exp(-d * 8.) * .09) * (.25 + .9 * day) * (1. - .5 * quiet), 0.);
}`;

// Where a line of sight meets the globe. The same lens places
// the marks (see `lens` in globe.js), so they sit exactly on this surface.
const MAIN = `
void main() {
  vec2 p = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / scale - center) / r;
  float q = length(p), px = 1. / r;
  vec4 outside = q > 1. - 2. * px ? around(p, max(0., q - 1.)) : vec4(0.);
  if (q >= 1. + px) { color = outside; return; }
  vec2 s = q > .9995 ? p / q * .9995 : p;
  vec3 dir = vec3(s / sqrt(eye * eye - 1.), -1.);
  float a = dot(dir, dir), root = sqrt(max(0., eye * eye - a * (eye * eye - 1.)));
  vec3 N = vec3(0., 0., eye) + dir * (eye - root) / a;
  vec4 c = body(normalize(N), normalize(-dir));
  color = mix(c, outside, smoothstep(1. - px, 1. + px, q));
}`;

const WIDE = 512,
  TALL = 256;
export const SPREAD = 0.115; // how far one concept's ground reaches, in radians
const wave = (n, f) => Float32Array.from({ length: n }, (_, i) => f((i + 0.5) / n - 0.5));
const EAST = wave(WIDE, (t) => Math.sin(t * 2 * Math.PI)),
  NORTH = wave(WIDE, (t) => Math.cos(t * 2 * Math.PI)),
  DOWN = wave(TALL, (t) => Math.sin(t * Math.PI)),
  ROUND = wave(TALL, (t) => Math.cos(t * Math.PI));

// The ground, built up from each concept's own patch. The strongest subject wins a place,
// less so where others crowd in, so subjects that hold together become land. `marks` is a
// list of { id, x, y, z, group }. Calling the result with a weight for each mark, from 0 to
// 1, only redoes the patches that changed, so a replay can raise the land as it goes.
export function terrain(marks, colors) {
  const groups = colors.length;
  const sums = new Float32Array(WIDE * TALL * groups);
  const had = new Float32Array(marks.length);
  const pixels = new Float32Array(WIDE * TALL * 4),
    owner = new Uint8Array(WIDE * TALL);
  const reach = 2.7 * SPREAD,
    edge = Math.cos(reach),
    sharp = 1 / SPREAD ** 2;
  function patch({ x, y, z, group }, change) {
    const lat = Math.asin(Math.max(-1, Math.min(1, y))),
      lon = Math.atan2(x, z),
      round = Math.cos(lat);
    const top = Math.max(0, Math.floor(((lat - reach) / Math.PI + 0.5) * TALL)),
      end = Math.min(TALL - 1, Math.ceil(((lat + reach) / Math.PI + 0.5) * TALL));
    for (let row = top; row <= end; row++) {
      // How far east and west this row stays within reach.
      const part = (edge - DOWN[row] * y) / (ROUND[row] * round || 1e-6);
      if (part > 1) continue;
      const half = part < -1 ? Math.PI : Math.acos(part);
      const from = Math.floor(((lon - half) / (2 * Math.PI) + 0.5) * WIDE),
        to = part < -1 ? from + WIDE - 1 : Math.ceil(((lon + half) / (2 * Math.PI) + 0.5) * WIDE);
      const px = ROUND[row] * x,
        pz = ROUND[row] * z,
        level = DOWN[row] * y - 1;
      for (let i = from; i <= to; i++) {
        const col = (i + WIDE) % WIDE;
        const near = EAST[col] * px + NORTH[col] * pz + level;
        sums[(row * WIDE + col) * groups + group] += change * Math.exp(near * sharp);
      }
    }
  }
  return (weigh) => {
    for (const [i, mark] of marks.entries()) {
      // Sixteenths are fine enough to look smooth.
      const weight = Math.round(16 * weigh(mark)) / 16;
      if (weight === had[i]) continue;
      patch(mark, weight - had[i]);
      had[i] = weight;
    }
    for (let i = 0, at = 0; i < WIDE * TALL; i++, at += groups) {
      let best = 0,
        all = 0;
      for (let g = 0; g < groups; g++) {
        const v = sums[at + g];
        all += v;
        if (v > best) {
          best = v;
          owner[i] = g;
        }
      }
      let share = 0,
        red = 0,
        green = 0,
        blue = 0;
      if (best > 0.001)
        for (let g = 0; g < groups; g++) {
          const v = sums[at + g] / best;
          if (v < 0.3) continue;
          const w = v * v * v * v * v * v,
            c = colors[g];
          share += w;
          red += w * c[0];
          green += w * c[1];
          blue += w * c[2];
        }
      pixels[4 * i] = red / (share || 1);
      pixels[4 * i + 1] = green / (share || 1);
      pixels[4 * i + 2] = blue / (share || 1);
      pixels[4 * i + 3] = best - 0.55 * (all - best);
    }
    return { pixels, owner, wide: WIDE, tall: TALL };
  };
}

export function createPlanet(canvas) {
  const gl = canvas.getContext?.('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const p = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, COMMON + BODY + MAIN],
  ]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'at');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p);
  const at = Object.fromEntries(
    ['size', 'center', 'r', 'eye', 'quiet', 'scale', 'rest'].map((k) => [
      k,
      gl.getUniformLocation(p, k),
    ]),
  );
  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return {
    ground(pixels) {
      if (gl.isContextLost()) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, WIDE, TALL, 0, gl.RGBA, gl.FLOAT, pixels);
    },
    clear() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    draw({ width, height, ratio, circle, rest, quiet }) {
      if (gl.isContextLost()) return;
      // Large screens get slightly fewer pixels here than the marks do. The body is soft.
      const scale = Math.min(ratio, Math.sqrt(3.2e6 / (width * height)));
      const w = Math.round(width * scale),
        h = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(at.size, w, h);
      gl.uniform2f(at.center, circle.x, circle.y);
      gl.uniform1f(at.r, circle.r);
      gl.uniform1f(at.eye, circle.eye);
      gl.uniform1f(at.quiet, quiet);
      gl.uniform1f(at.scale, scale);
      gl.uniformMatrix3fv(at.rest, false, rest);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
