'use strict';

// The ending of the hidden-planet experiment: the real system played out in 3D on a canvas,
// then a close-up of where each forecast put the object. app.js hands it every position.
//
// The system in the data is flat: star, planet and object all move in one plane. So nothing
// here is given a height. Only the viewpoint tilts.

(() => {
  const FOV = 1.45; // camera distance, in half-heights of the view
  const NIGHT = { mine: '#45c9bd', gemini: '#ab9df2', truth: '#f4f7fb', star: '#f5c56a', planet: '#7fb2dc', soft: '#a9b6c8' };
  // Seconds. The tilt, the years and the dive overlap, so the camera never stops dead.
  const TILT = [0.5, 3.2];
  const YEARS = [0.3, 8.4];
  const DIVE = [7.0, 10.4];
  const MARKS = [9.8, 10.8];
  const END = 10.9;

  const lerp = (a, b, f) => a + (b - a) * f;
  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const ease = (f) => f * f * f * (f * (6 * f - 15) + 10);
  const span = ([a, b], s) => clamp((s - a) / (b - a));
  const rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

  // A fixed scatter of far-away stars, as directions.
  const SKY = (() => {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 420 }, () => {
      const z = 2 * rnd() - 1;
      const a = 2 * Math.PI * rnd();
      const r = Math.sqrt(1 - z * z);
      return [r * Math.cos(a), r * Math.sin(a), z, 0.5 + rnd() ** 4 * 1.1, 0.15 + 0.55 * rnd()];
    });
  })();

  // scene: { from, to, truth(t), planet(t), planetOrbit, tracks: [{ color, hollow, at(t) }],
  //          marks: [{ who, years, color, hollow, pos }], tolerance, calm }
  function mount(canvas, button, scene) {
    const ctx = canvas.getContext('2d');
    const real = scene.truth(scene.to);
    const reach = Math.max(...scene.marks.map((m) => Math.hypot(m.pos[0] - real[0], m.pos[1] - real[1])), 0.05);
    // The dive ends with the star behind the object, so turn the shorter way to face it.
    const facing = Math.atan2(real[0], -real[1]);
    let W = 0;
    let H = 0;
    let far = 12;
    let near = 1;
    let clock = 0;
    let playing = false;
    let started = false;
    let frame = 0;
    let last = 0;

    // ---------- Camera ----------
    // tx, ty: the point it looks at. tilt: angle above the plane (90 degrees is straight down).
    // turn: which way it faces. half: how many AU fit in half the height.
    function camera(tx, ty, tilt, turn, half) {
      const d = half * FOV;
      const k = H / 2 / half;
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      return {
        k,
        half,
        // Screen x, y and pixels per AU at a point on the plane, or null behind the camera.
        at([x, y]) {
          const u = (x - tx) * c + (y - ty) * s;
          const v = (y - ty) * c - (x - tx) * s;
          const depth = d + v * ct;
          if (depth < d * 0.06) return null;
          const f = (k * d) / depth;
          return [W / 2 + u * f, H / 2 - v * st * f, f];
        },
        far([x, y, z]) {
          const v = y * c - x * s;
          const depth = v * ct - z * st;
          if (depth < 0.05) return null;
          const f = (k * d) / depth;
          return [W / 2 + (x * c + y * s) * f, H / 2 - (v * st + z * ct) * f];
        },
      };
    }
    const DOWN = Math.PI / 2;
    const low = () => (clamp(H / W - 0.625) * 30 + 27) * (Math.PI / 180); // steeper in a taller frame
    const CLOSE = (30 * Math.PI) / 180;
    const closeUp = (half) => camera(real[0], real[1], CLOSE, facing, half);
    function view(s, here) {
      const tilt = ease(span(TILT, s));
      const dive = ease(span(DIVE, s));
      const turn = facing * (0.25 * tilt + 0.75 * ease(span([TILT[0], DIVE[1]], s)));
      const wide = lerp(6.4 * Math.max(1, H / W), far, tilt);
      const half = Math.exp(lerp(Math.log(wide), Math.log(near), dive));
      // Closing in, the object drifts to the middle of the view and never leaves it.
      const to = 1 - ((1 - dive) * half) / wide;
      return camera(here[0] * to, here[1] * to, lerp(lerp(DOWN, low(), tilt), CLOSE, dive), turn, half);
    }
    function frameUp() {
      // Far enough for the planet's whole orbit; near enough that every forecast just fits.
      const inside = (cam, pts, mx, top, bottom) =>
        pts.every((p) => {
          const q = cam.at(p);
          return q && q[0] > mx && q[0] < W - mx && q[1] > top && q[1] < H - bottom;
        });
      for (far = 5; far < 40; far *= 1.04) {
        if ([0.25, 0.6, 1].every((f) => inside(camera(0, 0, low(), facing * f, far), scene.planetOrbit, 14, 40, 16))) break;
      }
      const pts = [real, ...scene.marks.map((m) => m.pos)];
      for (near = reach * 0.5; near < 60; near *= 1.04) if (inside(closeUp(near), pts, W * 0.17, H * 0.27, H * 0.14)) break;
    }

    // ---------- Drawing ----------
    function line(cam, pts, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      let on = false;
      for (const p of pts) {
        const q = cam.at(p);
        if (!q) on = false;
        else if (on) ctx.lineTo(q[0], q[1]);
        else {
          ctx.moveTo(q[0], q[1]);
          on = true;
        }
      }
      ctx.stroke();
    }
    const ring = (x, y, r) =>
      Array.from({ length: 97 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 48), y + r * Math.sin((i * Math.PI) / 48)]);
    // Where something has been, brightest at its end.
    function trail(cam, at, t, years, color, width, alpha) {
      const parts = 30;
      const each = 8;
      for (let i = 0; i < parts; i++) {
        const pts = Array.from({ length: each + 1 }, (_, j) => at(t - years * (1 - (i + j / each) / parts)));
        line(cam, pts, rgba(color, alpha * ((i + 1) / parts) ** 1.6), width);
      }
    }
    // A ball lit by the star.
    function ball(cam, p, r, color, alpha = 1) {
      const q = cam.at(p);
      if (!q) return;
      const sun = cam.at([0, 0]) || [W / 2, -H];
      const dx = sun[0] - q[0];
      const dy = sun[1] - q[1];
      const n = Math.hypot(dx, dy) || 1;
      const g = ctx.createRadialGradient(q[0] + (dx / n) * r * 0.45, q[1] + (dy / n) * r * 0.45, r * 0.1, q[0], q[1], r * 1.05);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, color);
      g.addColorStop(1, rgba(color, 0.55));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#0a1120';
      ctx.beginPath();
      ctx.arc(q[0], q[1], r, 0, 7);
      ctx.fill();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    function hoop(cam, p, r, color, alpha = 1) {
      const q = cam.at(p);
      if (!q) return;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(10,17,32,.8)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(q[0], q[1], r, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function glow(x, y, r, color, alpha) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(color, alpha));
      g.addColorStop(0.3, rgba(color, alpha * 0.3));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function star(cam) {
      const q = cam.at([0, 0]);
      if (!q) return;
      const r = Math.max(0.3 * q[2], 5);
      glow(q[0], q[1], r * 9, NIGHT.star, 0.55);
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(q[0], q[1], r, 0, 7);
      ctx.fill();
    }
    const small = () => (W < 480 ? 13 : 14);
    function text(words, x, y, { color = NIGHT.truth, size = small(), weight = 500, align = 'left', alpha = 1 } = {}) {
      ctx.globalAlpha = alpha;
      ctx.font = `${weight} ${size}px ${getComputedStyle(canvas).fontFamily}`;
      ctx.textAlign = align;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(8,12,22,.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(words, x, y);
      ctx.fillStyle = color;
      ctx.fillText(words, x, y);
      ctx.globalAlpha = 1;
    }

    // Rings around the real position, like a target, so a miss can be read off in any direction.
    const step = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].find((v) => reach / v <= 4) || 5;
    let sizeBox = null;
    function target(cam, alpha) {
      const [x, y] = real;
      const n = Math.ceil(reach / step) + 1;
      for (let i = n; i > 0; i--) line(cam, ring(x, y, i * step), rgba(NIGHT.soft, alpha * (i === n ? 0.16 : 0.34)), 1);
      const pass = ring(x, y, scene.tolerance).map((p) => cam.at(p));
      if (pass.every(Boolean)) {
        ctx.fillStyle = rgba(NIGHT.truth, 0.13 * alpha);
        ctx.beginPath();
        pass.forEach((q) => ctx.lineTo(q[0], q[1]));
        ctx.fill();
      }
      // One ring says how big it is, on the near side, turned away from where the forecasts landed.
      const c = Math.cos(facing);
      const d = Math.sin(facing);
      const right = scene.marks.reduce((sum, m) => sum + (m.pos[0] - x) * c + (m.pos[1] - y) * d, 0) > 0;
      const out = facing + (right ? -1 : 1);
      const edge = (i) => [x + i * step * Math.sin(out), y - i * step * Math.cos(out)];
      const last = closeUp(near).at(edge(2));
      const i = last && last[1] < H - 50 && last[0] > 60 && last[0] < W - 60 ? 2 : 1;
      const q = cam.at(edge(i));
      sizeBox = null;
      if (!q || q[1] > H - 50) return;
      const side = right ? -1 : 1;
      sizeBox = side > 0 ? [q[0] + 5, q[1] - 5, q[0] + 50, q[1] + 14] : [q[0] - 50, q[1] - 5, q[0] - 5, q[1] + 14];
      text(`${Number((i * step).toFixed(2))} AU`, q[0] + side * 6, q[1] + 9, { color: NIGHT.soft, size: 13, align: side > 0 ? 'left' : 'right', alpha });
    }
    // Names for the forecasts that landed clear of the real position. Two in one spot share a name.
    function names(cam, alpha) {
      const o = cam.at(real);
      const spots = [];
      for (const m of scene.marks) {
        const q = cam.at(m.pos);
        if (!q) continue;
        // On the real position: named only if yours is there too.
        if (Math.hypot(q[0] - o[0], q[1] - o[1]) < 14) {
          if (m.color === 'mine') spots.push({ x: o[0], y: o[1], who: [m.who], years: m.years, color: m.color });
          else spots.filter((g) => g.x === o[0] && g.years === m.years).forEach((g) => g.who.push(m.who));
          continue;
        }
        const same = spots.find((g) => g.years === m.years && Math.hypot(g.x - q[0], g.y - q[1]) < 16);
        if (same) same.who.push(m.who);
        else spots.push({ x: q[0], y: q[1], who: [m.who], years: m.years, color: m.color });
      }
      const taken = [];
      const tie = (x, y0, y1, color, a) => {
        ctx.strokeStyle = rgba(color, 0.7 * a);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y1);
        ctx.stroke();
      };
      const put = (who, years, x, y, color) => {
        const w = Math.max(ctx.measureText(who).width, ctx.measureText(years).width);
        const mid = Math.min(Math.max(x, 8 + w / 2), W - 8 - w / 2);
        // Below the mark, tied to it by a short line, or above it when another name is already there.
        for (const dy of [38, -46, 74, -82]) {
          const box = [mid - w / 2, y + dy - 13, mid + w / 2, y + dy + 21];
          if (box[3] > (box[0] < 90 ? H - 36 : H - 6) || taken.some((b) => box[0] < b[2] + 4 && box[2] > b[0] - 4 && box[1] < b[3] && box[3] > b[1])) continue;
          taken.push(box);
          tie(x, y + Math.sign(dy) * 13, dy > 0 ? box[1] - 2 : box[3], color, alpha);
          text(who, mid, y + dy, { color, align: 'center', alpha });
          text(years, mid, y + dy + 17, { color, align: 'center', alpha });
          return;
        }
      };
      ctx.font = `500 ${small()}px ${getComputedStyle(canvas).fontFamily}`;
      const w = ctx.measureText('where it really was').width;
      taken.push([o[0] - w / 2, o[1] - 50, o[0] + w / 2, o[1] - 30]);
      if (sizeBox) taken.push(sizeBox);
      scene.marks.forEach((m) => {
        const q = cam.at(m.pos);
        if (q) taken.push([q[0] - 8, q[1] - 8, q[0] + 8, q[1] + 8]);
      });
      tie(o[0], o[1] - 9, o[1] - 30, NIGHT.truth, alpha);
      text('where it really was', o[0], o[1] - 35, { align: 'center', alpha });
      // The one at the real position goes first, so it gets the place right under it.
      const offBy = (g) => Math.hypot(g.x - o[0], g.y - o[1]);
      spots.sort((a, b) => offBy(a) - offBy(b));
      spots.forEach((g) => put(g.who.join(' and '), g.years, g.x, g.y, g.who.length > 1 ? NIGHT.truth : NIGHT[g.color]));
    }

    function draw() {
      if (!W) return;
      const s = clock;
      const dive = ease(span(DIVE, s));
      const tilt = ease(span(TILT, s));
      const y = span(YEARS, s);
      // Even pace, easing in and out over the first and last fifth.
      const e = 0.2;
      const f = y < e ? (y * y) / (2 * e) : y > 1 - e ? 1 - e - (1 - y) ** 2 / (2 * e) : y - e / 2;
      const t = lerp(scene.from, scene.to, f / (1 - e));
      const show = ease(span(MARKS, s));
      const here = scene.truth(t);
      const cam = view(s, here);

      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75);
      bg.addColorStop(0, '#17233a');
      bg.addColorStop(1, '#080c16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (const p of SKY) {
        const q = cam.far(p);
        if (!q || q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) continue;
        ctx.fillStyle = `rgba(255,255,255,${p[4]})`;
        ctx.beginPath();
        ctx.arc(q[0], q[1], p[3], 0, 7);
        ctx.fill();
      }

      // The flat plane everything moves in.
      const plane = tilt * (1 - dive);
      if (plane > 0.01) {
        for (let r = 2; r <= 12; r += 2) line(cam, ring(0, 0, r), rgba(NIGHT.soft, 0.09 * plane), 1);
        for (let a = 0; a < 12; a++) {
          const c = Math.cos((a * Math.PI) / 6);
          const d = Math.sin((a * Math.PI) / 6);
          line(cam, [[c, d], [12 * c, 12 * d]], rgba(NIGHT.soft, 0.06 * plane), 1);
        }
      }
      if (dive > 0.3) target(cam, ease(span([0.3, 1], dive)));

      const planet = scene.planet(t);
      line(cam, scene.planetOrbit, rgba(NIGHT.planet, 0.35 * tilt), 1.2);
      trail(cam, scene.planet, t, 9, NIGHT.planet, 2, 0.7 * tilt);
      trail(cam, scene.truth, t, 8, NIGHT.truth, 2, 0.85);
      scene.tracks.forEach((k) => trail(cam, k.at, t, 5, NIGHT[k.color], 2, 0.75));

      const drawPlanet = () => {
        const q = cam.at(planet);
        if (!q) return;
        ball(cam, planet, Math.max(0.24 * q[2], 5), NIGHT.planet, tilt);
        const a = Math.min(span([0.6, 1], tilt), 1 - span([0, 0.35], dive));
        const up = q[1] < H / 2; // on the far side, keep clear of the object's path
        if (a > 0) text('the real planet', Math.min(Math.max(q[0], 60), W - 60), q[1] + (up ? -14 : 26), { color: NIGHT.planet, align: 'center', alpha: a });
      };
      // Whichever is nearer passes in front.
      const reachOf = (p) => (cam.at(p) || [0, 0, 1e9])[2];
      const behind = reachOf(planet) < reachOf([0, 0]);
      if (behind) drawPlanet();
      star(cam);
      if (!behind) drawPlanet();
      const q = cam.at(here);
      if (q) glow(q[0], q[1], 22, NIGHT.truth, 0.5);
      // Gemini's are a size larger and go under yours, so both show where they landed together.
      const mark = (hollow, p, r, color, alpha) => (hollow ? hoop : ball)(cam, p, r, color, alpha);
      if (show > 0) scene.marks.filter((m) => m.color === 'gemini').forEach((m) => mark(m.hollow, m.pos, m.hollow ? 11 : 9.5, NIGHT.gemini, show));
      scene.tracks.forEach((k) => mark(k.hollow, k.at(t), lerp(5, 6.5, dive), NIGHT[k.color], 1));
      ball(cam, here, lerp(4, 4.5, dive), NIGHT.truth);

      if (show > 0) names(cam, show);
      text(`Year ${Math.round(t)}`, 16, H - 18, { size: 17, weight: 600 });
    }

    // ---------- Playing ----------
    const ICON = {
      Pause: 'M7 5h3.4v14H7zM13.6 5H17v14h-3.4z',
      Play: 'M8 5l11 7-11 7z',
      Replay: 'M12 5V1.8L7 6.3l5 4.4V7.4a5.3 5.3 0 1 1-5.3 5.3H4.3A7.7 7.7 0 1 0 12 5z',
    };
    function label() {
      const name = playing ? 'Pause' : clock >= END && started ? 'Replay' : 'Play';
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}" fill="currentColor"/></svg>`;
      button.title = name;
      button.setAttribute('aria-label', `${name} the orbits`);
    }
    function tick(now) {
      clock = Math.min(clock + Math.min(now - last, 60) / 1000, END);
      last = now;
      draw();
      if (clock >= END) playing = false;
      if (playing) frame = requestAnimationFrame(tick);
      else label();
    }
    function play() {
      if (clock >= END) clock = 0;
      started = true;
      playing = true;
      last = performance.now();
      label();
      frame = requestAnimationFrame(tick);
    }
    button.onclick = () => {
      if (!playing) return play();
      playing = false;
      cancelAnimationFrame(frame);
      label();
    };

    const sized = new ResizeObserver(() => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      if (!W) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      frameUp();
      draw();
    });
    sized.observe(canvas);
    // It starts once most of it is on screen. With reduced motion it opens on its last frame.
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        seen.disconnect();
        play();
      },
      { threshold: 0.7 },
    );
    if (scene.calm) clock = END;
    else seen.observe(canvas);
    label();

    return () => {
      playing = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
    };
  }

  window.hiddenPlanetEnding = mount;
})();
