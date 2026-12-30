/* The Creator page: a basketball shot and a guitar you can play. */
(function () {
  const $ = id => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- The shot, once, when the court comes into view ---------- */
  const court = $("court");
  if (!calm.matches) {
    court.classList.add("wait");
    new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); court.classList.add("go"); court.getBoundingClientRect(); court.classList.remove("wait"); }, { threshold: .45 }).observe(court);
    addEventListener("beforeprint", () => court.classList.remove("wait"));
  }

  /* ---------- Six strings, tuned to an E minor chord ---------- */
  const box = $("strings"), NOTES = [329.63, 246.94, 196, 164.81, 123.47, 82.41], GAP = 50;
  const strings = NOTES.map((f, i) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path"), y = 25 + i * GAP;
    el.setAttribute("stroke-width", 1.5 + i * .9); box.append(el);
    const s = { f, y, el, amp: 0, x: 500, t: 0 }; shape(s, 0); return s;
  });
  function shape(s, d) { s.el.setAttribute("d", `M0 ${s.y}Q${s.x} ${(s.y + d * 2).toFixed(2)} 1000 ${s.y}`); }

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
    s.x = Math.max(120, Math.min(880, x)); s.amp = loud ? 15 : 5; s.t = performance.now();
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  const at = e => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 300]; };
  let last = null;
  box.addEventListener("pointerdown", e => { const [x, y] = at(e); last = y; pluck(strings[Math.max(0, Math.min(5, Math.round((y - 25) / GAP)))], x, true); });
  box.addEventListener("pointermove", e => {
    const [x, y] = at(e);
    if (last !== null) strings.forEach(s => { if ((last - s.y) * (y - s.y) < 0) pluck(s, x, e.buttons > 0); });
    last = y;
  });
  box.addEventListener("pointerleave", () => last = null);
  $("strum").addEventListener("click", () => [...strings].reverse().forEach((s, i) => setTimeout(() => pluck(s, 620, true), i * 45)));
})();
