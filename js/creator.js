/* The Creator page: a basketball shot, a guitar you can play and clips of the first games. */
(function () {
  const $ = id => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- The shot, once, when the court comes into view ---------- */
  const court = $("court");
  if (!calm.matches) {
    court.classList.add("wait");
    new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); court.classList.add("go"); court.getBoundingClientRect(); court.classList.remove("wait"); }, { threshold: .45 }).observe(court);
    addEventListener("beforeprint", () => court.classList.remove("wait"));
  }

  /* ---------- The first games: each clip plays once when it comes into view ---------- */
  const clips = [...document.querySelectorAll(".clip video")], play = v => { v.currentTime = 0; v.play().catch(() => {}); };
  clips.forEach(v => v.parentNode.addEventListener("click", () => play(v)));
  if (!calm.matches) {
    const see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); play(e.target); } }), { threshold: .6 });
    clips.forEach(v => see.observe(v));
  }

  /* ---------- Six strings, tuned to an E minor chord ----------
     Each one runs from the nut (off screen on the left) to the bridge. */
  const box = $("strings"), wires = $("wires"), NOTES = [329.63, 246.94, 196, 164.81, 123.47, 82.41], NUT = -457, END = 1378;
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

  const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(box.getScreenCTM().inverse()); return [p.x, p.y]; };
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
