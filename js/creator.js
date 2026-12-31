/* The AboutMe page: clips of the first games, the awards and the game pictures. */
(function () {
  const $ = id => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");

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
