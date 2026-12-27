// Draws the 3D view for hurdles-pov.js: a track at night in the red light and on the
// polished floor of Joseph's start-line photo. It is a drawing, not footage, and nobody
// else is on the track.
//
// The floor, lane lines and sky are worked out for each pixel in one shader; only the
// hurdles are solid shapes. They are drawn twice, once upside down as the floor's reflection.

import {
  EDGE,
  HURDLES,
  LANE,
  LANES,
  STRAIGHT,
  placeAt,
  stagger,
} from '../../content/hurdles-race.js';

const SKY = `
uniform vec3 eye;
uniform float time;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// Red smoke, brightest just over the horizon, and a floodlight at each corner of the track.
vec3 sky(vec3 d){
  float h = max(d.z, 0.);
  vec2 p = d.xy / (length(d.xy) + .001);
  float smoke = noise(p * 3.1 + vec2(h * 3., time * .02)) * .6 + noise(p * 7.3 + vec2(time * .03, h * 9.)) * .4;
  float glow = exp(-h * 3.4);
  vec3 c = mix(vec3(.05, .0, .006), vec3(.80, .035, .05), glow * (.32 + .95 * smoke));
  c += vec3(.55, .10, .08) * exp(-h * 22.) * (.35 + .65 * smoke);
  for (int i = 0; i < 4; i++) {
    vec2 at = vec2(i < 2 ? 96. : -96., (i == 0 || i == 3) ? 62. : -62.);
    vec2 row = normalize(vec2(-at.y, at.x)) * 2.6;
    float s = max(dot(d, normalize(vec3(at, 30.) - eye)), 0.);
    for (int j = -1; j < 2; j++) {
      float lamp = dot(d, normalize(vec3(at + row * float(j), 30.) - eye));
      c += vec3(1., .82, .76) * exp((lamp - 1.) * 16000.) * 1.5;
    }
    c += vec3(1., .72, .66) * exp((s - 1.) * 420.) * .26 + vec3(.9, .16, .12) * exp((s - 1.) * 26.) * .20;
  }
  return c;
}`;

const FLOOR_VERTEX = `#version 300 es
in vec2 corner; out vec2 at;
void main(){ at = corner; gl_Position = vec4(corner, 1., 1.); }`;

const FLOOR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; out vec4 color;
uniform vec3 right, up, ahead;
uniform vec2 lens;
uniform float staggers[${LANES}];
${SKY}
float stripe(float away, float half_, float blur){
  return clamp((half_ + blur * .5 - away) / blur, 0., 1.) * min(1., 2. * half_ / blur);
}
void main(){
  vec3 d = normalize(ahead + at.x * lens.x * right + at.y * lens.y * up);
  vec3 c;
  if (d.z >= 0.) c = sky(d);
  else {
    float reach = -eye.z / d.z;
    vec2 p = eye.xy + d.xy * reach;
    float half_ = ${(STRAIGHT / 2).toFixed(3)};
    vec2 q = vec2(p.x - clamp(p.x, -half_, half_), p.y);
    float r = length(q);
    float lane = (r - ${EDGE.toFixed(2)}) / ${LANE.toFixed(2)};
    float onTrack = smoothstep(-.05, .05, lane) * smoothstep(${LANES}.05, ${LANES}. - .05, lane);
    float foot = reach * lens.y * .0045;                 // about a pixel, across the view
    float slant = foot / max(-d.z, .004);                // and along it
    vec2 out_ = q / max(r, .001);
    float across = mix(foot, slant, abs(dot(out_, normalize(d.xy))));
    float along = mix(foot, slant, abs(dot(vec2(-out_.y, out_.x), normalize(d.xy))));

    // The floor mirrors the sky, more so far away.
    vec3 m = sky(vec3(d.xy, -d.z));
    float shine = mix(.20, .85, pow(1. + d.z, 5.));
    float grain = noise(p * 38.) * .6 + noise(p * 11.) * .4;
    float near = exp(-reach * .10);
    c = m * shine + mix(vec3(.012, .001, .002), vec3(.085, .008, .010), onTrack);
    c *= 1. + (grain - .5) * .9 * near * onTrack;

    float line = 0.;
    float k = clamp(floor(lane + .5), 0., ${LANES}.);
    line = stripe(abs(lane - k) * ${LANE.toFixed(2)}, .026, max(across, .004));
    if (onTrack > .5) {
      // The finish, across every lane, and each lane's own start further round the bend.
      if (p.y < 0. && abs(p.x - half_) < 3.) line = max(line, stripe(abs(p.x - half_), .05, max(along, .004)));
      int n = int(clamp(floor(lane), 0., ${LANES - 1}.));
      float angle = atan(p.y, p.x - half_) + 1.5707963;
      float s = angle * (${EDGE.toFixed(2)} + float(n) * ${LANE.toFixed(2)} + (n == 0 ? .3 : .2));
      if (p.x > half_ - .5) line = max(line, stripe(abs(s - staggers[n]), .026, max(along, .004)));
    }
    c = mix(c, vec3(.96, .90, .88), line * .92);
    c = mix(c, sky(normalize(vec3(d.xy, .001))), max(1. - exp(-reach / 95.), smoothstep(-.012, 0., d.z)));
  }
  c *= 1. - .30 * dot(at * vec2(.8, .7), at * vec2(.8, .7));
  c += (hash(gl_FragCoord.xy) - .5) / 200.;
  color = vec4(c, 1.);
}`;

const HURDLE_VERTEX = `#version 300 es
in vec3 position; in vec3 normal; in float tone;
uniform vec3 right, up, ahead; uniform vec2 lens; uniform float flip;
uniform vec3 eye;
out vec3 at; out vec3 facing; out float shade;
void main(){
  at = vec3(position.xy, position.z * flip); facing = vec3(normal.xy, normal.z * flip); shade = tone;
  vec3 v = at - eye;
  float z = dot(v, ahead);
  gl_Position = vec4(dot(v, right) / lens.x, dot(v, up) / lens.y, z * 1.0004 - .10, z);
}`;

const HURDLE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 at; in vec3 facing; in float shade; out vec4 color;
uniform float flip;
${SKY}
void main(){
  vec3 v = at - eye; float far = length(v); vec3 d = v / far;
  vec3 n = normalize(facing);
  // Lit softly from behind the runner, with red light catching the edges.
  float front = .55 + .45 * max(dot(n, -d), 0.);
  vec3 c = shade * vec3(1., .94, .92) * front + vec3(.30, .02, .02) * (1. - shade) * .35;
  c += vec3(.35, .05, .04) * max(n.z * flip, 0.);
  c = mix(c, sky(normalize(vec3(d.xy, .02))), 1. - exp(-far / 95.));
  color = vec4(c, flip < 0. ? .40 * exp(at.z * 2.2) : 1.);
}`;

// Every lane's ten hurdles: a striped top bar, two uprights and two feet, 91.4 cm high.
function hurdleShapes() {
  const data = [];
  const box = (spot, [x0, x1], [y0, y1], [z0, z1], tone) => {
    // x runs across the lane to the right, y along the race, z up.
    const [sin, cos] = [Math.sin(spot.heading), Math.cos(spot.heading)];
    const turn = (x, y) => [x * sin + y * cos, -x * cos + y * sin];
    const face = (corners, normal) => {
      const [nx, ny] = turn(normal[0], normal[1]);
      [0, 1, 2, 0, 2, 3].forEach((i) => {
        const [x, y, z] = corners[i];
        const [px, py] = turn(x, y);
        data.push(spot.x + px, spot.y + py, z, nx, ny, normal[2], tone);
      });
    };
    const square = (axis, value, sign) => {
      const [a, b] = [
        [y0, y1],
        [z0, z1],
      ];
      const spans = { 0: [a, b], 1: [[x0, x1], b], 2: [[x0, x1], a] }[axis];
      const corners = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ].map(([i, j]) => {
        const [u, v] = [spans[0][i], spans[1][j]];
        return axis === 0 ? [value, u, v] : axis === 1 ? [u, value, v] : [u, v, value];
      });
      face(
        corners,
        [0, 1, 2].map((i) => (i === axis ? sign : 0)),
      );
    };
    [
      [0, x0, x1],
      [1, y0, y1],
      [2, z0, z1],
    ].forEach(([axis, low, high]) => {
      square(axis, low, -1);
      square(axis, high, 1);
    });
  };
  for (let lane = 0; lane < LANES; lane++) {
    HURDLES.forEach((meters) => {
      const spot = placeAt(meters, lane);
      // The bar: white, with dark blocks toward the ends.
      const cuts = [-0.59, -0.5, -0.32, 0.32, 0.5, 0.59];
      cuts.slice(1).forEach((x, i) => {
        box(spot, [cuts[i], x], [-0.012, 0.012], [0.844, 0.914], i % 2 ? 0.05 : 0.97);
      });
      [-0.56, 0.56].forEach((x) => {
        box(spot, [x - 0.017, x + 0.017], [-0.012, 0.012], [0.03, 0.85], 0.42);
        box(spot, [x - 0.022, x + 0.022], [-0.68, 0.02], [0.005, 0.045], 0.3);
      });
    });
  }
  return new Float32Array(data);
}

function program(gl, vertex, fragment) {
  const made = gl.createProgram();
  [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ].forEach(([kind, source]) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(`Hurdles view: ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(made, shader);
  });
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS))
    throw new Error(`Hurdles view: ${gl.getProgramInfoLog(made)}`);
  const cache = new Map();
  const uniform = (name) => {
    if (!cache.has(name)) cache.set(name, gl.getUniformLocation(made, name));
    return cache.get(name);
  };
  return { made, uniform };
}

// Returns { draw(camera, seconds), resize(width, height), destroy() }, or throws where the browser can't.
// A camera is { eye: [x, y, z], heading, pitch, roll } in meters and radians, as
// hurdles-camera.js makes it.
export function createScene(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) throw new Error('Hurdles view: no WebGL 2');
  const floor = program(gl, FLOOR_VERTEX, FLOOR_FRAGMENT);
  const solid = program(gl, HURDLE_VERTEX, HURDLE_FRAGMENT);

  const buffer = (made, data, parts) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = parts.reduce((sum, [, n]) => sum + n, 0) * 4;
    let offset = 0;
    parts.forEach(([name, n]) => {
      const place = gl.getAttribLocation(made, name);
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, n, gl.FLOAT, false, stride, offset);
      offset += n * 4;
    });
    return array;
  };
  const screen = buffer(floor.made, new Float32Array([-1, -1, 3, -1, -1, 3]), [['corner', 2]]);
  const shapes = hurdleShapes();
  const hurdles = buffer(solid.made, shapes, [
    ['position', 3],
    ['normal', 3],
    ['tone', 1],
  ]);
  const count = shapes.length / 7;
  gl.useProgram(floor.made);
  gl.uniform1fv(
    floor.uniform('staggers'),
    Array.from({ length: LANES }, (_, lane) => stagger(lane)),
  );
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  let lens = [1, 1];
  return {
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      // Wide enough to see the lanes on both sides, a little less so on a narrow picture.
      const across = Math.tan((width / height > 1.4 ? 41 : 36) * (Math.PI / 180));
      lens = [across, (across * height) / width];
    },
    draw({ eye, heading, pitch, roll }, seconds) {
      const [ch, sh, cp, sp] = [
        Math.cos(heading),
        Math.sin(heading),
        Math.cos(pitch),
        Math.sin(pitch),
      ];
      const ahead = [ch * cp, sh * cp, sp];
      const flat = [sh, -ch, 0];
      const top = [-ch * sp, -sh * sp, cp];
      const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
      const right = flat.map((v, i) => v * cr + top[i] * sr);
      const up = top.map((v, i) => v * cr - flat[i] * sr);
      const aim = ({ made, uniform }) => {
        gl.useProgram(made);
        gl.uniform3fv(uniform('eye'), eye);
        gl.uniform3fv(uniform('right'), right);
        gl.uniform3fv(uniform('up'), up);
        gl.uniform3fv(uniform('ahead'), ahead);
        gl.uniform2fv(uniform('lens'), lens);
        gl.uniform1f(uniform('time'), seconds);
      };
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      aim(floor);
      gl.bindVertexArray(screen);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      aim(solid);
      gl.bindVertexArray(hurdles);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.uniform1f(solid.uniform('flip'), -1);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(solid.uniform('flip'), 1);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
