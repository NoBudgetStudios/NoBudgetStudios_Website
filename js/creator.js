/* The Creator page: a hoop to shoot at, a guitar you can play and clips of the first games. */
(function () {
  const $ = id => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Small screens show a closer view of the hoop and the guitar ---------- */
  const small = matchMedia("(max-width:1180px)"), court = $("court"), box = $("strings");
  const views = () => { court.setAttribute("viewBox", small.matches ? "395 50 600 480" : "0 0 1440 860"); box.setAttribute("viewBox", small.matches ? "300 390 800 590" : "0 0 1440 860"); };
  small.addEventListener("change", views); views();

  /* ---------- Shooting: pull the ball back, or hold the button and let go ---------- */
  const G = 1500, R = 25, RIM = 226, HOOP = 800, SPOTS = [[560, 370], [500, 410], [625, 330], [465, 455]];
  const ball = $("ball"), grab = $("grab"), net = $("net"), aim = $("aim"), score = $("score"), shoot = $("shoot");
  const dots = Array.from({ length: 16 }, (_, i) => { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("r", 7 - i * .25); c.style.display = "none"; aim.append(c); return c; });
  let spot = 0, b = null, made = 0, run = 0, touched = false, charge = 0;
  function put(x, y, turn) { ball.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`); }
  function ready() { b = null; const [x, y] = SPOTS[spot]; put(x, y, 20); grab.setAttribute("cx", x); grab.setAttribute("cy", y); }
  function perfect() { // the speed that drops the ball through the middle of the rim
    const [x, y] = SPOTS[spot], top = 92, up = Math.sqrt(2 * G * (y - top)); return [(HOOP - x) / (up / G + Math.sqrt(2 * (RIM - top) / G)), -up];
  }
  function path(vx, vy, share) {
    const [x, y] = SPOTS[spot], end = vy ? (-vy + Math.sqrt(Math.max(0, vy * vy - 2 * G * (y - RIM)))) / G * share : 0;
    dots.forEach((d, i) => { const t = end * (i + 1) / dots.length; d.style.display = end > 0 ? "" : "none"; d.setAttribute("cx", x + vx * t); d.setAttribute("cy", y + vy * t + G * t * t / 2); });
  }
  const clear = () => dots.forEach(d => d.style.display = "none");
  function launch(vx, vy, own) {
    const [x, y] = SPOTS[spot]; clear(); b = { x, y, vx, vy, turn: 20, own, t: performance.now(), age: 0, hit: false, in: false, far: 0 }; requestAnimationFrame(fly);
  }
  function bump(px, py, r) { // bounce off a point of the rim or an end of the backboard
    const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy); if (d >= R + r || !d) return;
    const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x = px + nx * (R + r); b.y = py + ny * (R + r);
    if (v < 0) { b.vx -= 1.55 * v * nx; b.vy -= 1.55 * v * ny; b.hit = true; }
  }
  function fly(now) {
    if (!b) return;
    const all = Math.min(.05, Math.max(0, (now - b.t) / 1000)), n = 8, dt = all / n; b.t = now; b.age += all;
    for (let i = 0; i < n; i++) {
      const was = b.y; b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.turn -= b.vx * dt * .9;
      if (b.y > 96 && b.y < 262 && b.x + R > 858 && b.x < 862 && b.vx > 0) { b.x = 858 - R; b.vx *= -.55; b.hit = true; }
      bump(864, 96, 6); bump(756, RIM, 4); bump(848, RIM, 4);
      if (!b.in && was < RIM && b.y >= RIM && b.x > 762 && b.x < 842) { b.in = true; b.vx *= .25; b.vy *= .55; if (!calm.matches) { net.classList.remove("swish"); net.getBoundingClientRect(); net.classList.add("swish"); } }
      if (b.vy > 0 && was < RIM && b.y >= RIM) b.far = b.x;
    }
    put(b.x, b.y, b.turn);
    if (!b.rang && !small.matches && b.y > 860 * (1 - b.x / 1440) + 40) { b.rang = true; ring(b.x, b.y); } // it lands on the guitar
    if (b.y < 930 && b.age < 4) return requestAnimationFrame(fly);
    if (b.own) {
      if (b.in) { made++; run++; spot = (spot + 1) % SPOTS.length; score.textContent = `${b.hit ? "It drops in." : "Nothing but net."} ${made} scored${run > 1 ? `, ${run} in a row` : ""}. New spot.`; }
      else { run = 0; score.textContent = `${b.hit ? "Off the rim." : b.far > HOOP ? "Too long." : "Too short."} ${made} scored. Go again.`; }
    }
    ready();
  }
  const place = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(court.getScreenCTM().inverse()); return [p.x, p.y]; };
  let pull = null;
  const force = e => { const [x, y] = place(e); let dx = pull[0] - x, dy = pull[1] - y; const d = Math.hypot(dx, dy), k = d > 190 ? 190 / d : 1; return [dx * k * 6.5, dy * k * 6.5, d]; };
  grab.addEventListener("pointerdown", e => { if (b || charge) return; touched = true; pull = place(e); grab.setPointerCapture(e.pointerId); grab.classList.add("held"); e.preventDefault(); });
  grab.addEventListener("pointermove", e => {
    if (!pull) return; const [vx, vy, d] = force(e), [x, y] = SPOTS[spot]; put(x - vx / 15, y - vy / 15, 20);
    d > 12 && vy < 0 ? path(vx, vy, vy * vy > 2 * G * (y - RIM) ? .72 : 0) : clear();
  });
  const drop = e => { if (!pull) return; const [vx, vy, d] = force(e); pull = null; grab.classList.remove("held"); clear(); if (e.type === "pointerup" && d > 25) launch(vx, vy, true); else ready(); };
  grab.addEventListener("pointerup", drop); grab.addEventListener("pointercancel", drop);

  // The button: the arc swings between too short and too long until you let go
  let from = 0, held = 1;
  function swing(now) { if (!charge) return; held = .97 - .15 * Math.cos((now - from) / 520); const [vx, vy] = perfect(); path(vx * held, vy * held, 1); charge = requestAnimationFrame(swing); }
  function press() { if (b || charge || pull) return; touched = true; from = performance.now(); held = .82; charge = requestAnimationFrame(swing); }
  function release(ok) { if (!charge) return; cancelAnimationFrame(charge); charge = 0; clear(); if (ok) { const [vx, vy] = perfect(); launch(vx * held, vy * held, true); } }
  shoot.addEventListener("pointerdown", e => { if (e.button) return; shoot.setPointerCapture(e.pointerId); press(); });
  shoot.addEventListener("pointerup", () => release(true)); shoot.addEventListener("pointercancel", () => release(false)); shoot.addEventListener("contextmenu", e => e.preventDefault());
  shoot.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) press(); } });
  shoot.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); release(true); } });
  shoot.addEventListener("blur", () => release(false));
  shoot.addEventListener("click", e => { if (!e.detail && !b && !charge) { touched = true; const [vx, vy] = perfect(); launch(vx, vy, true); } }); // screen readers
  ready();
  if (!calm.matches) new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); setTimeout(() => { if (!touched) launch(...perfect(), false); }, 500); }, { threshold: .6 }).observe(court);

  /* ---------- The first games: each clip plays once when it comes into view ---------- */
  const clips = [...document.querySelectorAll(".clip video")], play = v => { v.currentTime = 0; v.play().catch(() => {}); };
  clips.forEach(v => v.parentNode.addEventListener("click", () => play(v)));
  if (!calm.matches) {
    const see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); play(e.target); } }), { threshold: .6 });
    clips.forEach(v => see.observe(v));
  }

  /* ---------- The awards: the laurels grow, confetti falls ---------- */
  (function () {
    const hall = $("awards"), cv = $("confetti"), g = cv.getContext("2d"), INK = ["#f5c451", "#ffe7a8", "#ff3b22", "#fff", "#58b7e8"];
    const NS = "http://www.w3.org/2000/svg", draw = (to, d, i, name) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("class", name); p.style.setProperty("--i", i); to.append(p); };
    document.querySelectorAll(".laurel svg").forEach(s => { // two slim branches on a thin stem, every leaf folded in light and shade
      const R = 126, N = 13, at = t => [Math.sin(t) * R, 146 + Math.cos(t) * R];
      for (const side of [-1, 1]) {
        const half = document.createElementNS(NS, "g"), [ax, ay] = at(.1), [bx, by] = at(2.62); half.setAttribute("transform", `translate(170 0) scale(${side} 1)`); s.append(half);
        draw(half, `M${ax} ${ay}A${R} ${R} 0 0 0 ${bx} ${by}`, 0, "stem");
        for (let i = 0; i <= N; i++) for (const out of i === N ? [0] : [1, -1]) {
          const t = .2 + i * .186 + (out < 0 ? .07 : 0), [x, y] = at(t), f = out * .5, L = (out < 0 ? 31 : 37) * (1 - i / N * .34), dx = Math.cos(t) * Math.cos(f) + Math.sin(t) * Math.sin(f), dy = -Math.sin(t) * Math.cos(f) + Math.cos(t) * Math.sin(f);
          const leaf = document.createElementNS(NS, "g"); leaf.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(dx, -dy) * 180 / Math.PI).toFixed(1)})`); half.append(leaf);
          for (const e of [-1, 1]) draw(leaf, `M0 0C${e * L * .2} ${-L * .22} ${e * L * .22} ${-L * .62} 0 ${-L}Z`, i, e === side ? "lit" : "shade");
        }
      }
    });
    let bits = [], last = 0, raf = 0;
    function confetti() {
      if (calm.matches) return; const k = Math.min(devicePixelRatio || 1, 1.5), w = hall.clientWidth, h = hall.clientHeight; cv.width = w * k; cv.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
      const top = Math.max(0, -hall.getBoundingClientRect().top), n = w < 700 ? 70 : 150; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * w, y: top - 20 - Math.random() * 420, v: 130 + Math.random() * 130, s: 5 + Math.random() * 6, a: Math.random() * 6, w: 2 + Math.random() * 4, c: INK[i % 5], end: top + innerHeight });
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(fall); }
    }
    function fall(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, cv.width, cv.height);
      bits = bits.filter(b => b.y < b.end); for (const b of bits) { b.y += b.v * dt; b.a += b.w * dt; b.x += Math.sin(b.a) * 40 * dt; g.globalAlpha = Math.min(1, (b.end - b.y) / 160); g.fillStyle = b.c; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, Math.cos(b.a * 1.7)); g.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * .6); g.restore(); }
      raf = bits.length ? requestAnimationFrame(fall) : 0;
    }
    let ctx = null, until = 0;
    function clap() { // a hall of people: hundreds of short claps, swelling and dying away
      ctx = ctx || new AudioContext(); ctx.resume(); if (ctx.currentTime < until) return; const len = 4.6, sr = ctx.sampleRate, buf = ctx.createBuffer(2, sr * len, sr); until = ctx.currentTime + len * .8;
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < 620; i++) { const t = Math.pow(Math.random(), 1.25) * (len - .3), at = Math.floor(t * sr), amp = (.12 + Math.random() * .3) * Math.min(1, t * 3 + .25) * Math.pow(1 - t / len, .8), n = Math.floor(sr * (.012 + Math.random() * .02)); for (let k = 0; k < n * 3 && at + k < d.length; k++) d[at + k] += (Math.random() * 2 - 1) * amp * Math.exp(-k / n * 2.2); } }
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = buf; f.type = "bandpass"; f.frequency.value = 1300; f.Q.value = .6; v.gain.value = .5; s.connect(f).connect(v).connect(ctx.destination); s.start();
    }
    $("applause").addEventListener("click", () => { clap(); confetti(); });
    if (calm.matches) return;
    hall.classList.add("wait"); new IntersectionObserver((e, o) => { if (!e[e.length - 1].isIntersecting) return; o.disconnect(); hall.classList.remove("wait"); setTimeout(confetti, 900); }, { rootMargin: "0px 0px -45% 0px" }).observe(hall);
  })();

  /* ---------- Six strings, tuned to an E minor chord ----------
     Each one runs from the nut (off screen on the left) to the bridge. */
  const wires = $("wires"), NOTES = [329.63, 246.94, 196, 164.81, 123.47, 82.41], NUT = -457, END = 1378;
  const strings = NOTES.map((f, i) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path"), k = (i - 2.5) / 2.5;
    el.setAttribute("stroke-width", 2.5 + i * 1.1); wires.append(el);
    const s = { f, el, a: 310 + k * 76, b: 310 + k * 100, amp: 0, x: 800, t: 0 }; shape(s, 0); return s;
  });
  function yAt(s, x) { return s.a + (s.b - s.a) * (x - NUT) / (END - NUT); }
  function shape(s, d) { s.el.setAttribute("d", `M${NUT} ${s.a}Q${s.x.toFixed(0)} ${(yAt(s, s.x) + d * 2).toFixed(2)} ${END} ${s.b}`); }

  let running = false;
  function frame(now) {
    let live = false;
    strings.forEach(s => {
      if (!s.amp) return;
      const t = (now - s.t) / 1000, a = s.amp * Math.exp(-t * 2.4);
      if (a < .15) { s.amp = 0; shape(s, 0); return; }
      live = true; shape(s, a * Math.cos(t * 55));
    });
    running = live; if (live) requestAnimationFrame(frame);
  }

  let ac = null, out = null; const tones = {};
  function sound(s) {
    try {
      if (!ac) {
        ac = new AudioContext();
        const drive = ac.createWaveShaper(), tone = ac.createBiquadFilter(); out = ac.createGain();
        drive.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * 3)); // a slightly overdriven amplifier
        tone.type = "lowpass"; tone.frequency.value = 3200;
        const vol = ac.createGain(); vol.gain.value = .16;
        out.gain.value = .55; out.connect(drive).connect(tone).connect(vol).connect(ac.destination);
      }
      ac.resume();
      if (!tones[s.f]) { // a plucked string: a short noise that is averaged as it repeats
        const R = ac.sampleRate, b = tones[s.f] = ac.createBuffer(1, R * 3, R), d = b.getChannelData(0), n = Math.round(R / s.f);
        for (let i = 0; i < d.length; i++) d[i] = i < n ? Math.random() * 2 - 1 : (d[i - n] + d[Math.max(0, i - n - 1)]) * .4985;
        for (let i = 0, L = d.length; i < 4000; i++) d[L - 1 - i] *= i / 4000;
      }
      if (s.src) s.src.stop();
      s.src = ac.createBufferSource(); s.src.buffer = tones[s.f]; s.src.connect(out); s.src.start();
    } catch (e) { /* no sound here: the strings still move */ }
  }
  function pluck(s, x, loud) {
    if (loud) sound(s);
    if (calm.matches) return;
    s.x = Math.max(200, Math.min(1250, x)); s.amp = loud ? 13 : 4; s.t = performance.now();
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(wires.getScreenCTM().inverse()); return [p.x, p.y]; };
  // The ball fell on the strings: they shake where it landed, without a sound
  function ring(x, y) { const p = new DOMPoint(x, y).matrixTransform(box.getScreenCTM()).matrixTransform(wires.getScreenCTM().inverse()); strings.forEach((s, i) => setTimeout(() => pluck(s, p.x), i * 25)); }

  let last = null;
  box.addEventListener("pointerdown", e => {
    const [x, y] = at(e), s = strings.reduce((a, b) => Math.abs(yAt(b, x) - y) < Math.abs(yAt(a, x) - y) ? b : a);
    last = y; if (Math.abs(yAt(s, x) - y) < 45) pluck(s, x, true);
  });
  box.addEventListener("pointermove", e => {
    const [x, y] = at(e);
    if (last !== null) strings.forEach(s => { const m = yAt(s, x); if ((last - m) * (y - m) < 0) pluck(s, x, e.buttons > 0); });
    last = y;
  });
  box.addEventListener("pointerleave", () => last = null);
  $("strum").addEventListener("click", () => [...strings].reverse().forEach((s, i) => setTimeout(() => pluck(s, 1100, true), i * 45)));
})();

/* ---------- Game pictures: on hover or focus they fade from one to the next, then back to the first ---------- */
(function () {
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(hover: none)");
  const FADE = 700, FIRST = 450, STAY = 2100;
  const reels = [...document.querySelectorAll(".reel")].map(box => {
    const imgs = [...box.children], pips = document.createElement("span");
    pips.className = "pips"; imgs.forEach(() => pips.append(document.createElement("i"))); box.append(pips);
    let cur = 0, next = 0, drop = 0;
    const mark = () => [...pips.children].forEach((p, i) => p.classList.toggle("on", i === cur));
    function show(i) { // the first picture always lies underneath, so going back to it is a plain fade-out
      const old = cur; cur = i; clearTimeout(drop);
      imgs.forEach((m, n) => m.classList.toggle("on", n === i || (i > 0 && n === old)));
      drop = setTimeout(() => imgs.forEach((m, n) => m.classList.toggle("on", n === cur)), FADE);
      mark();
    }
    function step() {
      const i = (cur + 1) % imgs.length, ready = imgs[i].complete && imgs[i].naturalWidth;
      if (ready) show(i); else imgs[i].loading = "eager";
      next = setTimeout(step, ready ? STAY : 200);
    }
    mark();
    return { box, play() { clearTimeout(next); box.classList.add("reel-on"); next = setTimeout(step, FIRST); },
      stop() { clearTimeout(next); box.classList.remove("reel-on"); if (cur) show(0); } };
  });
  reels.forEach(r => {
    const a = r.box.closest("a");
    a.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") r.play(); });
    a.addEventListener("pointerleave", e => { if (e.pointerType !== "touch" && !a.matches(":focus-visible")) r.stop(); });
    a.addEventListener("focus", () => { if (a.matches(":focus-visible")) r.play(); });
    a.addEventListener("blur", () => r.stop());
  });
  // Touch screens cannot hover: the picture in the middle of the screen plays instead
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!touch.matches || calm.matches) return;
    const r = reels.find(r => r.box === e.target); e.isIntersecting ? r.play() : r.stop();
  }), { rootMargin: "-49% 0px -49% 0px" });
  reels.forEach(r => io.observe(r.box));
})();
