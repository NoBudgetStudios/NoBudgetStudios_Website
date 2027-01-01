/* The small playable piece inside each game's section. */
(function () {
  const $ = id => document.getElementById(id), Motion = window.Motion;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Quiver: find the statue with the moonlight ---------- */
  (function () {
    const lens = $("lens"), hint = $("lensHint"), STATUE = { x: .582, y: .46 };
    let x = .75, y = .45, tx = .75, ty = .45, touched = 0, seen = false, near = false, on = false, raf = 0;
    new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) wake(); }).observe(lens);
    const move = e => {
      const b = lens.getBoundingClientRect();
      tx = (e.clientX - b.left) / b.width; ty = (e.clientY - b.top) / b.height; touched = performance.now(); wake();
    };
    lens.addEventListener("pointermove", move); lens.addEventListener("pointerdown", move);
    lens.addEventListener("keydown", e => {
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault();
      tx = clamp(tx + k[0] * .05, 0, 1); ty = clamp(ty + k[1] * .07, 0, 1); touched = performance.now(); wake();
    });
    function statue(b) { // where the statue ends up after object-fit: cover
      const s = Math.max(b.width / 1600, b.height / 900);
      return { x: (b.width - 1600 * s) / 2 + STATUE.x * 1600 * s, y: (b.height - 900 * s) / 2 + STATUE.y * 900 * s };
    }
    function wake() { if (!raf) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      const b = { width: lens.clientWidth, height: lens.clientHeight };
      const idle = now - touched > 4000;
      if (idle && Motion.on && !seen) { tx = .5 + .36 * Math.cos(now / 2600); ty = .36 + .08 * Math.sin(now / 1700); }
      const ease = Motion.on ? .12 : 1;
      x += (tx - x) * ease; y += (ty - y) * ease;
      lens.style.setProperty("--moon-x", (x * b.width).toFixed(1) + "px"); lens.style.setProperty("--moon-y", (y * b.height).toFixed(1) + "px");
      const s = statue(b), r = clamp(b.width * .13, 90, 200), d = Math.hypot(x * b.width - s.x, y * b.height - s.y);
      if (touched && d < r * .7 && !near) { near = seen = true; window.NBS.count?.("play-quiver", "Found the statue"); lens.classList.add("found"); hint.textContent = "There he is. Now hold still, and hope he has not heard you."; }
      else if (near && d > r * 1.3) { near = false; lens.classList.remove("found"); hint.textContent = "He is still out there. You just can't see him."; }
      if (on && (Motion.on || Math.abs(tx - x) + Math.abs(ty - y) > .001)) wake();
    }
    Motion.subs.push(wake);
  })();

  /* ---------- Trailers and looping clips ---------- */
  (function () {
    const film = $("film"), v = $("filmVideo"), loops = [...document.querySelectorAll("video[data-loop]")], seen = new Set();
    const sync = () => loops.forEach(l => { if (seen.has(l) && Motion.on && !film.open) l.play().catch(() => {}); else l.pause(); });
    const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); sync(); }, { threshold: .15 });
    loops.forEach(l => io.observe(l)); Motion.subs.push(sync);
    document.querySelectorAll("[data-film]").forEach(b => b.addEventListener("click", () => {
      const src = `assets/video/${b.dataset.film}.mp4`; if (v.getAttribute("src") !== src) v.src = src;
      film.setAttribute("aria-label", b.dataset.title); film.showModal(); v.play().catch(() => {}); sync();
    }));
    $("filmClose").addEventListener("click", () => film.close());
    film.addEventListener("click", e => { if (e.target === film) film.close(); });
    film.addEventListener("close", () => { v.pause(); sync(); });
  })();

  /* ---------- Nexus Mortis: dice and monsters ---------- */
  (function () {
    // Numbers from the game's own rules file
    const M = [
      ["stalker", "Gale Stalker", 2, 7, 4, 1, 6, 1, "Sky Leap", "Jump up to 4 squares, over anything.", "#7fd4ff"],
      ["bombard", "Venom Bombard", 3, 6, 4, 1, 2, 6, "Acid Shot", "An attack that ignores Defense.", "#a6f04a"],
      ["elderheart", "Elderheart", 4, 18, 4, 2, 2, 1, "Regrowth", "Heal itself or a neighbor by 6.", "#6fd65a"],
      ["bulwark", "Bulwark", 4, 12, 4, 3, 2, 1, "Stone Guard", "+3 Defense until your next turn, then it rests a turn.", "#a9d3e8"],
      ["ravager", "Ravager", 6, 10, 6, 2, 2, 1, "Cleave", "Attack every enemy beside it.", "#ff7a3c"],
      ["weaver", "Astral Weaver", 6, 8, 5, 1, 2, 4, "Astral Blast", "Attack a target and all enemies beside it.", "#c78bff"]
    ];
    const squad = $("squad"), card = $("card");
    const btns = M.map((m, i) => {
      const b = document.createElement("button"); b.type = "button"; b.style.setProperty("--c", m[10]);
      b.innerHTML = `<img src="assets/img/m-${m[0]}.webp" width="384" height="384" alt="" loading="lazy"><span>${m[1]}</span><i aria-label="costs ${m[2]}">${m[2]}</i>`;
      b.addEventListener("click", () => pick(i)); squad.append(b); return b;
    });
    function pick(i) {
      const m = M[i]; btns.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
      card.style.setProperty("--c", m[10]);
      card.innerHTML = `<img src="assets/img/m-${m[0]}.webp" width="384" height="384" alt=""><div><h4>${m[1]}</h4>
        <dl>${["Cost", "Health", "Attack", "Defense", "Speed", "Range"].map((n, k) => `<div><dt>${n}</dt><dd>${m[k + 2]}</dd></div>`).join("")}</dl>
        <p><b>${m[8]}.</b> ${m[9]}</p></div>`;
    }
    pick(4);
    const dice = [...document.querySelectorAll(".die")], pips = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
    const face = (d, n) => { d.innerHTML = Array.from({ length: 9 }, (_, i) => `<b class="${pips[n].includes(i + 1) ? "p" : ""}"></b>`).join(""); };
    dice.forEach(d => face(d, +d.dataset.n));
    const r6 = () => 1 + Math.floor(Math.random() * 6);
    $("roll").addEventListener("click", () => {
      $("roll").disabled = true; let n = 0;
      dice.forEach(d => d.classList.add("rolling"));
      const step = () => {
        const a = [r6(), r6()]; dice.forEach((d, i) => face(d, a[i]));
        if (Motion.on && ++n < 9) return setTimeout(step, 60 + n * 10);
        dice.forEach(d => d.classList.remove("rolling")); $("roll").disabled = false;
        const sum = a[0] + a[1], can = M.filter(m => m[2] <= sum);
        btns.forEach((b, i) => b.classList.toggle("out", M[i][2] > sum));
        const best = M.reduce((q, m, i) => m[2] <= sum && m[2] >= M[q][2] ? i : q, 0); pick(best);
        $("rollText").textContent = sum === 2 ? "Snake eyes. 2 points buys a Gale Stalker and nothing else."
          : can.length < 6 ? `${sum} points. ${can.length} of the 6 are within reach.`
          : sum === 6 ? "6 points. Any monster you like, but only just." : `${sum} points. Any monster you like, with ${sum - M[best][2]} left to spend.`;
      };
      step();
    });
  })();

  /* ---------- 1 Million Bubbles: a sheet you can pop ---------- */
  (function () {
    const cv = $("sheet"), ctx = cv.getContext("2d"), text = $("sheetText"), end = $("sheetEnd");
    let W, H, R, dpr, cells = [], gold = 0, popped = 0, found = false, sprites, bits = [], raf = 0, burst = 0, sound = true, ac;
    let life = 0; try { life = +localStorage.getItem("nbs-pops") || 0; } catch (e) {}
    const fmt = n => n.toLocaleString("en-US");

    function sprite(paint) { const c = document.createElement("canvas"), s = Math.ceil(R * 2.1 * dpr); c.width = c.height = s; const g = c.getContext("2d"); g.translate(s / 2, s / 2); g.scale(dpr, dpr); paint(g); return c; }
    function makeSprites() {
      const r = R * .92;
      const dome = (a, b, c, hi) => sprite(g => {
        let q = g.createRadialGradient(-r * .3, -r * .38, r * .05, 0, 0, r);
        q.addColorStop(0, a); q.addColorStop(.45, b); q.addColorStop(1, c);
        g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
        g.strokeStyle = hi; g.globalAlpha = .35; g.lineWidth = r * .07; g.beginPath(); g.arc(0, 0, r * .84, .5, 2.2); g.stroke();
        g.globalAlpha = 1; g.fillStyle = hi; g.beginPath(); g.ellipse(-r * .34, -r * .42, r * .2, r * .12, -.7, 0, 7); g.fill();
      });
      sprites = {
        full: dome("#9fb4d6", "#3b4d73", "#111a2e", "#eef5ff"), gold: dome("#fff3c0", "#ffb81f", "#8a4a00", "#fffbe8"),
        flat: [0, 1, 2].map(k => sprite(g => {
          g.fillStyle = "#0b1120"; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
          g.strokeStyle = "#5a6d94"; g.lineWidth = 1; g.globalAlpha = .7;
          for (let i = 0; i < 5; i++) { const a = i * 1.26 + k * .7; g.beginPath(); g.moveTo(Math.cos(a) * r * .9, Math.sin(a) * r * .9); g.quadraticCurveTo(Math.cos(a + 1) * r * .4, Math.sin(a + 1) * r * .4, Math.cos(a + .5) * r * .15, Math.sin(a + .5) * r * .15); g.stroke(); }
        }))
      };
    }
    function layout() {
      const w = cv.clientWidth; if (!w || w === W) return;
      W = w; H = cv.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
      R = W < 700 ? 19 : 24; makeSprites(); fresh();
    }
    function fresh() {
      cells = []; bits = []; popped = 0; found = false; burst = 0; end.hidden = true;
      const dy = R * 1.76, rows = Math.ceil(H / dy) + 1, cols = Math.ceil(W / (R * 2)) + 1;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cells.push({ x: i * R * 2 + (j % 2 ? R : 0), y: j * dy + R * .4, up: true, k: (i * 7 + j * 3) % 3, w: 0, s: 0 });
      const inside = cells.filter(c => c.x > R * 2 && c.x < W - R * 2 && c.y > R * 2 && c.y < H - R * 2);
      gold = cells.indexOf(inside[Math.floor(Math.random() * inside.length)]);
      wake();
    }
    const heat = w => w < .5 ? `rgba(70,140,255,${.16 + .2 * w})` : `rgba(255,${Math.round(190 - 110 * w)},40,${.1 + .62 * (w - .3)})`;
    function wake() { if (!raf) raf = requestAnimationFrame(draw); }
    function draw() {
      raf = 0; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = "#070b16"; ctx.fillRect(0, 0, W, H);
      const S = R * 2.1; let live = false;
      cells.forEach((c, i) => {
        if (c.up) ctx.drawImage(sprites.full, c.x - S / 2, c.y - S / 2, S, S);
        else {
          c.s = Math.min(1, c.s + .12); if (c.s < 1) live = true;
          if (i === gold) { ctx.drawImage(sprites.gold, c.x - S / 2, c.y - S / 2, S, S); return; }
          ctx.drawImage(sprites.flat[c.k], c.x - S / 2, c.y - S / 2, S, S);
          ctx.fillStyle = heat(c.w); ctx.beginPath(); ctx.arc(c.x, c.y, R * .9 * c.s, 0, 7); ctx.fill();
        }
      });
      bits = bits.filter(b => (b.t -= .035) > 0);
      for (const b of bits) { live = true; b.x += b.vx; b.y += b.vy; b.vy += .18; ctx.globalAlpha = b.t; ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, 2.5, 2.5); }
      ctx.globalAlpha = 1;
      if (found) {
        const c = cells[gold]; burst = Motion.on ? Math.min(1, burst + .02) : 1; if (burst < 1) live = true;
        const e = 1 - (1 - burst) ** 3, q = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(W, H) * e + 1);
        q.addColorStop(0, "rgba(255,214,92,.95)"); q.addColorStop(.25, "rgba(255,160,20,.6)"); q.addColorStop(1, "rgba(120,50,0,.12)");
        ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = q; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(sprites.gold, c.x - S * .75, c.y - S * .75, S * 1.5, S * 1.5);
      }
      if (live) wake();
    }
    function noise(golden) {
      if (!sound) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
        const t = ac.currentTime, tone = (f, to, at, len, vol, type) => {
          const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(to, t + at + len);
          g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + at + len); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + len + .02);
        };
        if (golden) [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .09, .8, .09, "sine"));
        else { const f = 520 + Math.random() * 260; tone(f, f * .25, 0, .06, .16, "triangle"); tone(f * 4, f * 2, 0, .015, .05, "square"); }
      } catch (e) {}
    }
    function pop(c) {
      if (!c || !c.up || found) return;
      const i = cells.indexOf(c), g = cells[gold]; c.up = false; popped++; life++;
      c.w = clamp(1 - Math.hypot(c.x - g.x, c.y - g.y) / (Math.max(W, H) * .5), 0, 1);
      if (Motion.on) for (let n = 0; n < 6; n++) bits.push({ x: c.x, y: c.y, vx: (Math.random() - .5) * 4, vy: -Math.random() * 3.4, t: 1, c: i === gold ? "#ffd45c" : "#9fb4d6" });
      try { localStorage.setItem("nbs-pops", life); } catch (e) {}
      noise(i === gold);
      if (i === gold) {
        found = true; $("sheetEndText").textContent = popped === 1 ? "First pop. That is not supposed to happen." : `It took you ${fmt(popped)} pops. In the game, there are a million.`;
        setTimeout(() => { if (found) end.hidden = false; }, Motion.on ? 700 : 0);
      }
      text.textContent = `${fmt(life)} popped, ${fmt(Math.max(0, 1e6 - life))} to go. ${found ? "And the golden one is yours." : c.w > .88 ? "Very hot." : c.w > .7 ? "Getting hot." : c.w > .5 ? "Warm." : "Cold."}`;
      wake();
    }
    const at = e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = R * R; for (const c of cells) { const q = (c.x - x) ** 2 + (c.y - y) ** 2; if (q < d) { d = q; best = c; } } return best; };
    let down = false;
    cv.addEventListener("pointerdown", e => { if (e.button) return; down = e.pointerType !== "touch"; if (down) pop(at(e)); });
    cv.addEventListener("click", e => pop(at(e))); // touch taps; harmless after a mouse press
    cv.addEventListener("pointermove", e => { if (down) pop(at(e)); });
    addEventListener("pointerup", () => down = false);
    $("popOne").addEventListener("click", () => { const c = cells.filter(c => c.up && c.x > 0 && c.x < W && c.y < H); pop(c[Math.floor(Math.random() * c.length)]); });
    $("newSheet").addEventListener("click", () => { fresh(); $("popOne").focus({ preventScroll: true }); });
    $("sound").addEventListener("click", e => { sound = !sound; e.target.textContent = sound ? "Sound on" : "Sound off"; e.target.setAttribute("aria-pressed", String(sound)); });
    if (life) text.textContent = `Welcome back. ${fmt(life)} popped, ${fmt(Math.max(0, 1e6 - life))} to go.`;
    new ResizeObserver(layout).observe(cv); layout();
  })();

  /* ---------- Mechanis Obscura: three rings, some of them linked ---------- */
  (function () {
    const svg = $("lockSvg"), text = $("lockText"), reset = $("lockReset"), box = $("lock"), NS = window.Lettering.NS;
    const make = (tag, at, to) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); to.append(e); return e; };
    const names = ["Outer ring", "Middle ring", "Inner ring"], radii = [168, 118, 68], links = [[0, 1], [1, 2], [2]];
    let turn = [0, 0, 0], open = false, focused = -1, scene = null;
    const rings = radii.map((r, i) => {
      const g = make("g", { class: "ring", tabindex: 0, role: "button", "aria-label": names[i] }, svg);
      const spin = make("g", { class: "spin" }, g);
      make("circle", { cx: 200, cy: 200, r, class: "ring-body" }, spin);
      const n = 40 - i * 10, len = 2 * Math.PI * (r + 21) / n;
      make("circle", { cx: 200, cy: 200, r: r + 21, class: "ring-teeth", "stroke-dasharray": `${len * .5} ${len * .5}` }, spin);
      for (let k = 1; k < 8; k++) make("circle", { cx: 200 + r * Math.sin(k * Math.PI / 4), cy: 200 - r * Math.cos(k * Math.PI / 4), r: 3.5, class: "ring-hole" }, spin);
      make("circle", { cx: 200, cy: 200 - r, r: 9, class: "ring-light" }, spin);
      g.addEventListener("click", () => rotate(i));
      g.addEventListener("focus", () => { focused = g.matches(":focus-visible") ? i : -1; }); g.addEventListener("blur", () => { focused = -1; });
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); rotate(i); } });
      return { g, spin };
    });
    const eye = make("g", { class: "eye" }, svg);
    make("circle", { cx: 200, cy: 200, r: 40, class: "eye-back" }, eye);
    make("path", { d: "M168 200Q200 170 232 200Q200 230 168 200Z", class: "eye-line" }, eye);
    make("circle", { cx: 200, cy: 200, r: 8, class: "eye-line" }, eye);
    const show = () => rings.forEach((r, i) => {
      r.spin.style.transform = `rotate(${turn[i] * 45}deg)`; r.g.classList.toggle("set", turn[i] % 8 === 0);
      r.g.setAttribute("aria-label", `${names[i]}, light at ${turn[i] % 8 * 45} degrees`);
      if (scene) scene.wake();
    });
    function rotate(i) {
      if (open) return;
      links[i].forEach(k => turn[k]++); show();
      const left = turn.filter(t => t % 8).length;
      if (!left) {
        open = true; box.classList.add("open"); rings.forEach(r => r.g.setAttribute("tabindex", -1));
        text.textContent = "It opens. The seats are empty, but the screen is on."; reset.hidden = false;
      } else text.textContent = left === 1 ? "One light left." : `${left} lights still out of place.`;
    }
    function scramble() { // four outer, five middle, two inner turns undo this start
      turn = [4, 7, 1]; open = false; box.classList.remove("open"); reset.hidden = true; rings.forEach(r => r.g.setAttribute("tabindex", 0)); show();
    }
    reset.addEventListener("click", () => { scramble(); text.textContent = "Turn the rings until all three lights point up."; rings[0].g.focus({ preventScroll: true }); });
    scramble();

    // The same lock in 3D
    Scenes.near(box, () => {
      // Every gear: centre x, y, z and radius, then teeth, spokes and metal
      const GEARS = [2.119, -1.127, 0, .8, 1.8657, 1.1658, 0, .6, -2.1298, 1.4913, 0, 1, -2.0543, -.9579, 0, .6667, 3.25, .15, -.34, 1.35, -3.35, .35, -.34, 1.45], KIND = [24, 5, 7, 18, 4, 8, 30, 6, 8, 20, 5, 7, 36, 7, 9, 40, 7, 9];
      const canvas = $("lockCanvas"), Q = Math.PI / 4, cur = turn.map(t => t * Q), vel = [0, 0, 0], lit = [0, 0, 0], tilt = [0, 0], lamp = [-.9, 1.1], look = [0, 0], aim = { x: -.35, y: .4, on: false };
      let gap = 0, blink = 0, nextBlink = 3, hover = -1, jolt = 0, old = 0;
      // Gears that mesh with the outer ring: direction from its centre, number of teeth
      const mesh = [[-28, 24], [32, 18], [145, 30], [205, 20]].map(([d, n]) => [d * Math.PI / 180, n]);
      scene = Scenes.stage(canvas, Scenes.LOCK, { pixels: 1.5e6, textures: { face: "assets/img/mo-room.webp" }, onstart: () => box.classList.add("soon"), onready: () => box.classList.add("gl"), onfail: () => { box.classList.remove("gl", "soon"); scene = null; },
        tick(dt, time) {
          const calm = !Motion.on, ease = (a, b, k) => calm ? b : a + (b - a) * (1 - Math.exp(-dt * k)); let moving = false;
          for (let i = 0; i < 3; i++) {
            const goal = turn[i] * Q + (open ? Math.PI * 2 * [1, -1, 1][i] * Math.min(1, gap * 1.4) : 0);
            if (calm) { cur[i] = goal; vel[i] = 0; } else { vel[i] += ((goal - cur[i]) * 95 - vel[i] * 11) * dt; cur[i] += vel[i] * dt; }
            if (Math.abs(goal - cur[i]) > .002 || Math.abs(vel[i]) > .01) moving = true;
            const on = turn[i] % 8 === 0 && Math.abs(goal - cur[i]) < .12 || open ? 1 : 0; lit[i] = ease(lit[i], on, 9);
          }
          const speed = Math.abs(vel[0]) + Math.abs(vel[1]) + Math.abs(vel[2]); if (old > 1.2 && speed < old * .8) jolt = Math.min(1, old * .14); old = speed; jolt *= Math.exp(-dt * 9);
          gap = calm ? (open ? 1 : 0) : open ? Math.min(1, gap + dt * .42) : Math.max(0, gap - dt * 1.1);
          if (gap > 0 && gap < 1) moving = true;
          const wx = aim.on ? aim.x : Math.sin(time * .35) * .5, wy = aim.on ? aim.y : .35 + Math.sin(time * .27) * .3, asp = canvas.clientWidth / canvas.clientHeight, wide = Math.max(1, Math.min(asp, 2));
          tilt[0] = ease(tilt[0], calm ? .25 : wx * .9, 3); tilt[1] = ease(tilt[1], calm ? .2 : wy * .8, 3);
          lamp[0] = ease(lamp[0], wx * 1.9 * wide, 5); lamp[1] = ease(lamp[1], wy * 1.7 + .25, 5); look[0] = ease(look[0], wx * 1.1, 7); look[1] = ease(look[1], wy * .8 - .1, 7);
          if (!calm) { nextBlink -= dt; if (nextBlink < 0) { nextBlink = 2.5 + Math.random() * 4; blink = 1.9; } blink = Math.max(0, blink - dt * 7); }
          const shake = calm ? 0 : jolt * .05, ring = -cur[0];
          scene.u = { G: GEARS, G2: KIND, NG: 6, NR: 3, NI: 136, ang: cur, tilt: [tilt[0] + (Math.random() - .5) * shake, tilt[1] + (Math.random() - .5) * shake], lamp, lit, look, open: gap, hover: hover >= 0 ? hover : focused, blink: Math.max(Math.min(1, blink > 1 ? 1.9 - blink + .1 : blink), open ? Math.min(1, gap * 6) : 0), lit0: lit[0] * lit[1] * lit[2],
            g: [...mesh.map(([d, n]) => d + Math.PI + (48 * (d - ring) - Math.PI) / n), ring * .7 + time * .05, -ring * .6 - time * .05] };
          scene.post = { glow: .13 };
          return moving;
        } });
      if (!scene) return;
      const at = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, b.width / b.height]; };
      const which = e => { // a ray from the camera to the face of the rings, the same maths as the shader
        const [x, y, asp] = at(e), zoom = Math.min(1, asp / 1.02), ro = [tilt[0] * 1.25, tilt[1] * .95 - .24, 5.85 / zoom], tg = [tilt[0] * .18, tilt[1] * .14 - .25, 0];
        const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
        const f = unit(sub(tg, ro)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), d = f.map((v, i) => v * 2.55 + r[i] * x * asp + u[i] * y), hit = z => { const t = (z - ro[2]) / d[2]; return Math.hypot(ro[0] + d[0] * t, ro[1] + d[1] * t); };
        if (hit(.24) < .69) return hit(.24) < .3 ? -1 : 2; if (hit(.16) < 1.11) return 1; return hit(.07) < 1.64 ? 0 : -1;
      };
      canvas.addEventListener("pointermove", e => { const p = at(e); aim.x = p[0]; aim.y = p[1]; aim.on = true; hover = open || e.pointerType === "touch" ? -1 : which(e); canvas.style.cursor = hover >= 0 ? "pointer" : ""; scene && scene.wake(); });
      canvas.addEventListener("pointerleave", () => { aim.on = false; hover = -1; scene && scene.wake(); });
      canvas.addEventListener("click", e => { const i = which(e); if (i >= 0) rotate(i); });
      window.addEventListener("scroll", () => { hover = -1; }, { passive: true });
    });
  })();

  /* ---------- Vox Ultima: walk to the exit without being heard ---------- */
  (function () {
    const stage = $("walk"), hall = $("walkHall"), btn = $("walkBtn"), bar = $("noise"), text = $("walkText");
    let held = false, dist = 0, noise = 0, over = false, last = 0, raf = 0, step = 0;
    let scene = null, fate = "", since = 0;
    const say = t => { if (text.textContent !== t) text.textContent = t; };
    function restart() { dist = noise = step = 0; over = false; fate = ""; stage.classList.remove("heard", "out"); btn.textContent = "Hold to walk"; say("The exit is right there. Stop before the noise reaches the red line."); paint(); }
    function paint() {
      hall.style.transform = `translateY(${Motion.on ? Math.sin(step * 7) * .5 : 0}%) scale(${Math.exp(dist * 1.75).toFixed(4)})`;
      bar.style.transform = `scaleX(${noise.toFixed(3)})`; stage.style.setProperty("--dark", (noise * .72).toFixed(3));
    }
    function end(cls, t) { over = true; held = false; fate = cls; since = 0; if (scene) scene.wake(); stage.classList.add(cls); btn.textContent = "Try again"; say(t); }
    function frame(now) {
      raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (held) { dist += dt * .12; step += dt; noise += dt * .33; } else noise = Math.max(0, noise - dt * .45);
      if (noise >= 1) { noise = 1; paint(); return end("heard", "It heard you."); }
      if (dist >= 1) { paint(); return end("out", "You made it to the door. In the game, it also hears your voice."); }
      if (noise > .72) say("Too loud. Stand still."); else if (held && dist > .55) say("Almost there."); else if (!held && noise < .15 && dist > 0) say("Quiet again. Keep going.");
      paint(); if (held || noise > 0) wake();
    }
    function wake() { if (!raf) raf = requestAnimationFrame(frame); if (scene) scene.wake(); }
    const start = () => { if (over) return restart(); held = true; last = performance.now(); wake(); }, stop = () => { held = false; };
    btn.addEventListener("pointerdown", e => { if (e.button) return; try { btn.setPointerCapture(e.pointerId); } catch (x) {} start(); });
    ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(ev => btn.addEventListener(ev, stop));
    btn.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) start(); } });
    btn.addEventListener("keyup", stop);
    btn.addEventListener("contextmenu", e => e.preventDefault());
    paint();

    // The same walk in 3D. Lights die from the far end as the noise grows, and it stands under the nearest dead one.
    // It is never pushed along: it stays on its spot, and when you walk up to it unheard it flickers and is gone.
    Scenes.near(stage, () => {
      const NEAR = 4.6, canvas = $("walkCanvas"), tape = $("walkTape"), GOAL = 26.6, L = [1, 1, 1, 1, 1, 1], lag = [0, 0, 0, 0, 0, 0], look = [0, 0], aim = [0, 0], T = f => "assets/tex/" + f + ".webp";
      let z = 0, hz = -99, red = 0, post = -99, flick = 0, since2 = 9, quiet = 0, sway = 0, clockText = "";
      scene = Scenes.stage(canvas, Scenes.VOX, { pixels: 1e6, textures: { wall: T("wall"), walln: T("wall-n"), carpet: T("carpet"), ceil_: T("ceiling"), exit_: T("exit"), hears: T("hears") },
        onready: () => stage.classList.add("gl"), onfail: () => { stage.classList.remove("gl"); scene = null; },
        tick(dt, time) {
          const calm = !Motion.on, ease = (a, b, k) => calm ? b : a + (b - a) * (1 - Math.exp(-dt * k)); since += dt;
          const goal = dist * GOAL; z = Math.abs(goal - z) > 6 ? goal : ease(z, goal, 9);
          const caught = fate === "heard", out = fate === "out";
          const ahead = L.map((_, i) => i).filter(i => 2.5 + i * 5 > z + 1.2).reverse(); let stand = -99;
          L.forEach((v, i) => {
            const rank = ahead.indexOf(i), dead = caught || rank >= 0 && noise > .16 + .7 * rank / Math.max(1, ahead.length - 1 || 1);
            if (dead && !caught && rank >= 0 && stand < 0 && 1.6 + i * 5 > z + NEAR + 1.5) stand = 1.6 + i * 5;
            lag[i] = dead ? Math.min(1, lag[i] + dt * 3.2) : Math.max(0, lag[i] - dt * 1.4);
            const stutter = calm ? 1 : lag[i] > 0 && lag[i] < 1 ? (Math.sin(lag[i] * 23 + i) > -.1 ? 1 : .25) : 1, hum = calm ? 1 : 1 - .05 * Math.max(0, Math.sin(time * 9 + i * 2.1)) - (i === 2 ? .25 * (Math.sin(time * 1.7) > .93) : 0);
            L[i] = (1 - lag[i]) * stutter * hum;
          });
          let open = 0, lunge = 0, wantRed = 0, pitch = 0, shake = 0;
          if (caught) { // darkness first, then the face
            const s = calm ? 9 : since; if (s < .55) { hz = -99; red = 0; } else {
              const k = 1 - Math.exp(-(s - .55) * 7); hz = z + 2.6 - 1.32 * k; open = .25 + .75 * k + (calm ? 0 : .06 * Math.sin(time * 5)); lunge = k; wantRed = .95; pitch = .34 * k; shake = calm ? 0 : Math.exp(-(s - .55) * 1.6);
              const near = L.findIndex((_, i) => 2.5 + i * 5 > z + .5); if (near >= 0) L[near] = .42 * k; if (s < .7) red = .95; }
          } else {
            // it takes one spot and keeps it until the lights are back or you are close; only then it stutters out
            since2 += dt; const leave = out || post > 0 && (z > post - NEAR || lag.every(v => v < .5));
            if (post < 0 && stand > 0 && !out && since2 > .7) { post = stand; since2 = flick = 0; }
            else if (post > 0 && (leave || flick)) { flick += dt; if (calm || flick > .5) { post = -99; since2 = flick = 0; } }
            const near = Math.max(0, 1 - (post - z) / 16), twitch = held && Math.sin(time * 17) + Math.sin(time * 6.3) > 1.75 - .75 * near; // the closer you walk, the more it twitches
            const gone = !calm && (flick ? Math.sin(flick * 50) < flick * 3 - .7 : since2 < .3 ? Math.sin(since2 * 42) < 0 : twitch);
            hz = post > 0 && !gone ? post : -99; wantRed = post > 0 ? (.35 + noise * .8) * (gone ? .3 : flick ? 1.5 : 1) : 0; open = Math.max(0, noise - .7) * 1.2;
          }
          red = hz < -50 ? 0 : ease(red, wantRed, flick ? 40 : 6);
          sway += dt; const st = calm ? 0 : step * 6.2, b = calm ? 0 : 1; quiet = ease(quiet, held ? 1 : 0, 6);
          look[0] = ease(look[0], aim[0] * (caught ? .04 : .16), 4); look[1] = ease(look[1], aim[1] * .07 + pitch, caught ? 12 : 4);
          scene.u = { NM: 82, NB: 2, Z: z + (out ? Math.min(1.1, since * 1.2) : 0), EX: caught ? .12 : 1 - .55 * noise, HZ: hz, OP: open, LU: lunge, RED: red, L, fov: canvas.clientWidth < canvas.clientHeight ? 1.25 : 1.32,
            look: [look[0] + b * Math.sin(sway * .43) * .012, look[1] + b * Math.sin(sway * .61) * .008, 0], bob: [b * Math.sin(st * .5) * .035 * quiet, b * (Math.abs(Math.sin(st * .5)) * .05 * quiet + Math.sin(sway * 1.3) * .008), b * (Math.sin(st * .5) * .006 * quiet + shake * .03 * Math.sin(time * 31))] };
          scene.post = { vhs: 1, glow: .17, noise: calm ? noise * .3 : caught ? .5 + shake * .5 : noise, white: out ? Math.min(.88, calm ? .88 : since * .9) : Math.max(0, (z / GOAL - .93) * 3), shake };
          const t = 187 * 60 + Math.floor(time), s = [t / 3600 | 0, (t / 60 | 0) % 60, t % 60].map(n => String(n).padStart(2, "0")).join(":"); if (s !== clockText) { clockText = s; tape.innerHTML = "OCT 30 1987<br>" + s; }
          return held || flick || since2 < .4 || noise > 0 && !over || over && since < 3 || lag.some(v => v > 0 && v < 1);
        } });
      if (!scene) return;
      stage.addEventListener("pointermove", e => { const r = stage.getBoundingClientRect(); aim[0] = (e.clientX - r.left) / r.width * 2 - 1; aim[1] = 1 - (e.clientY - r.top) / r.height * 2; scene && scene.wake(); });
    });
  })();

  /* ---------- Sanctum Ignis: play a card, watch it happen in the game ---------- */
  (function () {
    const C = [["salt", "Salt Line", 1, "Gain 1 Defense.", "Deal 1 Damage."], ["oil", "Blessed Oil", 1, "Heal 1 Life.", "Deal 1 Damage."],
      ["psalm", "Whispered Psalm", 1, "Draw 2 Cards.", "The Opponent discards 2 Cards."], ["chalk", "Chalk Circle", 2, "Gain 2 Defense.", "Deal 2 Damage."]];
    const hand = $("riteHand"), v = $("riteVideo"), text = $("riteText"); let busy = null;
    function play(card, k, name, rev, words) {
      if (busy) busy.classList.remove("up", "down"); busy = card; card.classList.add(rev ? "down" : "up");
      text.textContent = `${name}, ${rev ? "reversed" : "upright"}. ${words}`; $("rite").classList.toggle("burn", rev);
      v.src = `assets/video/rite-${k}-${rev ? 1 : 0}.mp4`; v.controls = !Motion.on; if (Motion.on) v.play().catch(() => {});
    }
    v.addEventListener("ended", () => { if (busy) busy.classList.remove("up", "down"); busy = null; $("rite").classList.remove("burn"); });
    // Built like the game's cards: a room far behind, a relic standing out of it, and a bronze frame over both.
    // The two buttons lie flat on top and never turn, so the half under the pointer stays the half you play.
    const A = "assets/rite/", face = (cost, name, words, rev) => `<div class="rite-face${rev ? " rev" : ""}"><i>${cost}</i><b>${name}</b><span>${words}</span></div>`;
    C.forEach(([k, name, cost, up, down], i) => {
      const card = document.createElement("div"); card.className = "rite-card"; card.style.setProperty("--i", i);
      card.innerHTML = `<div class="rite-in" aria-hidden="true"><div class="rite-slab"></div><div class="rite-room"><img src="${A + k}-room.webp" width="400" height="600" loading="lazy" alt=""></div>`
        + `<img class="rite-relic" src="${A + k}.webp" width="340" height="310" loading="lazy" alt=""><img class="rite-frame" src="${A}frame.webp" width="480" height="720" loading="lazy" alt=""><div class="rite-shine"></div>${face(cost, name, up)}${face(cost, name, down, true)}</div>`;
      [[up, false], [down, true]].forEach(([words, rev]) => {
        const b = document.createElement("button"); b.type = "button"; b.className = rev ? "rite-half rev" : "rite-half";
        b.setAttribute("aria-label", `Play ${name} ${rev ? "reversed" : "upright"}: ${words}`);
        const lean = on => card.classList.toggle("lean", on && rev);
        b.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") lean(true); });
        b.addEventListener("focus", () => { if (b.matches(":focus-visible")) lean(true); }); b.addEventListener("blur", () => lean(false));
        b.addEventListener("click", () => play(card, k, name, rev, words)); card.append(b);
      });
      const tilt = (x, y) => { card.style.setProperty("--x", x.toFixed(3)); card.style.setProperty("--y", y.toFixed(3)); };
      card.addEventListener("pointermove", e => { if (!Motion.on || e.pointerType === "touch") return; const r = card.getBoundingClientRect(), c = v => Math.max(-1, Math.min(1, v)); tilt(c((e.clientX - r.left) / r.width * 2 - 1), c((e.clientY - r.top) / r.height * 2 - 1)); });
      card.addEventListener("pointerleave", () => { card.classList.remove("lean"); tilt(0, 0); });
      hand.append(card);
    });
  })();

  Scenes.near($("sigilFire"), () => { const c = $("sigilFire"), s = Scenes.stage(c, Scenes.FIRE, { pixels: 2.2e5, onready: () => c.classList.add("on"), tick: () => false }); if (s) s.u.cx = .572; else c.remove(); });

  /* ---------- Convergence: when a giant crosses the sun, the other street shows itself ---------- */
  (function () {
    const stage = $("town"), canvas = $("townCanvas"), text = $("townText"), btn = $("townBtn"), D = Math.PI / 180;
    // Where the blue door stands in each view, in degrees (written by the renderer that made the pictures)
    const SPOTS = [{ start: 0, yaw: -78, pitch: -3.9, dist: 5.4 }, { start: 15, yaw: -110, pitch: 18.8, dist: 7.4 }, { start: 15, yaw: -168, pitch: -4.2, dist: 7 }];
    const say = t => { if (text.textContent !== t) text.textContent = t; }, turn = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    let scene = null, spot = 0, phase = "day", since = 0, E = 0, gx = -1.4, stop = 0, white = 0, misses = 0, seen = false, drag = null, hover = false;
    let yaw = 0, pitch = 0, goalYaw = 0, goalPitch = 0, fov = 1.25, sway = [0, 0], swayGoal = [0, 0], keys = 0;
    const door = () => [SPOTS[spot].yaw * D, SPOTS[spot].pitch * D, Math.max(.10, 1.25 / SPOTS[spot].dist)];
    const enter = i => { spot = i; phase = "day"; since = i ? 3 : 0; misses = 0; yaw = goalYaw = SPOTS[i].start * D; pitch = goalPitch = .15; E = 0; gx = -1.4; stop = 0; };
    // Six giants, as the game builds and walks them: diagonal legs move together and a foot on the ground stays there
    const HIPS = [[-8, -4, -16], [8, -4, -16], [-8, -4, 16], [8, -4, 16]], THIGH = 55, SHIN = 62, TALL = 105.2, STEP = 17, SUN = 15 * D;
    const herd = { G: new Float32Array(24), GB: new Float32Array(24), LG: new Float32Array(216), EY: new Float32Array(18) }; let walked = 0, lastX = 0;
    function giant(i, az, far, turned, crouch, gone, look, open) {
      const px = Math.sin(az) * far, pz = Math.cos(az) * far, h = az - Math.PI / 2 * (1 - turned), phase = gone / (STEP * 4) * Math.PI * 2, tilt = .20 * crouch;
      const y = TALL - 27 * crouch + Math.abs(Math.sin(phase)) * 1.6, ct = Math.cos(tilt), st = Math.sin(tilt), ch = Math.cos(h), sh = Math.sin(h);
      const vx = -px * ch + pz * sh, vz = -px * sh - pz * ch, twist = Math.max(-1.45, Math.min(1.45, Math.atan2(-vx, -vz))) * look, nod = (Math.atan2(y, far) * .95 - tilt) * look;
      herd.G.set([px, pz, h, y], i * 4); herd.GB.set([tilt, twist, nod, open], i * 4);
      HIPS.forEach(([hx, hy, hz], k) => {
        const t = ((phase / Math.PI + (k === 0 || k === 3 ? 0 : 1)) % 2 + 2) % 2, s = t - 1, swing = t < 1 ? 1 - 2 * t : -1 + 2 * s * s * (3 - 2 * s), side = Math.sign(hx);
        const H = [hx, y + hy * ct + hz * st, -hy * st + hz * ct], F = [side * (13.3 + 12 * crouch), t < 1 ? 0 : Math.sin(s * Math.PI) * 9, hz * (1 + .25 * crouch) - swing * STEP];
        const v = F.map((n, j) => n - H[j]), d = Math.min(THIGH + SHIN - .01, Math.hypot(...v)), u = v.map(n => n / d), a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), out = Math.sqrt(Math.max(0, THIGH * THIGH - a * a));
        const w = [side - u[0] * side * u[0], -u[1] * side * u[0], -u[2] * side * u[0]], l = Math.hypot(...w); // the knee folds outwards
        herd.LG.set([...H, ...H.map((n, j) => n + u[j] * a + w[j] / l * out), ...F], (i * 4 + k) * 9);
      });
      // where its eye is in the sky, for the glow
      const cn = Math.cos(nod), sn = Math.sin(nod), ex = -Math.sin(twist) * 10.2 * cn, ez0 = -21 - Math.cos(twist) * 10.2 * cn, ey0 = .5 - sn * 10.2, ey = y + ey0 * ct + ez0 * st, ez = -ey0 * st + ez0 * ct, wx = px + ex * ch + ez * sh, wz = pz - ex * sh + ez * ch;
      const facing = Math.max(0, Math.cos(Math.atan2(-vx, -vz) - twist)) ** 3; herd.EY.set([Math.atan2(wx, wz), Math.atan2(ey - 1.6, Math.hypot(wx, wz)), E * look * facing * (i ? .55 : 1 + 2.2 * open)], i * 3);
    }
    function march(time) {
      const s = stop * stop * (3 - 2 * stop), move = Math.abs(gx - lastX); if (move < .2) walked += move * 197; lastX = gx;
      giant(0, SUN + gx, 197 - 86 * s, s, s, walked + 21 + s * 102, phase === "day" ? 0 : Math.max(E * E, s), s);
      for (let i = 0; i < 5; i++) { const far = (300 + 46 * Math.sin(i * 2.3)) * (spot === 2 ? .74 : 1), az = .024 * time * (.8 + .1 * i) + i * 1.31 + 2.2; giant(i + 1, az, far, 0, 0, az * far, E * E, 0); }
    }
    const offset = () => { const d = door(); return [turn(d[0] - yaw), d[1] - pitch]; };
    const inView = () => { const o = offset(), w = Math.atan(canvas.clientWidth / Math.max(1, canvas.clientHeight) / fov); return Math.abs(o[0]) < w * .92 && Math.abs(o[1]) < .6; };
    function open() {
      if (phase === "end") { enter(0); say("The same street. The same afternoon."); label(); scene && scene.wake(); return; }
      if (phase !== "dark" || !inView()) return;
      phase = "open"; since = 0; const d = door(); goalYaw = yaw + turn(d[0] - yaw); goalPitch = d[1]; label();
      say(["Nobody has ever lived at number 14.", "It's the same door.", "Don't look up."][spot]); scene && scene.wake();
    }
    function label() {
      const can = phase === "dark" && inView(); btn.disabled = !(can || phase === "end");
      const t = phase === "end" ? "Start the afternoon again" : can ? "Open the door" : "Find the blue door"; if (btn.textContent !== t) btn.textContent = t;
      btn.classList.toggle("gone", phase === "open" || phase === "look"); stage.classList.toggle("dark", phase !== "day");
    }
    const where = () => { const o = offset()[0]; return Math.abs(o) > 2.1 ? "It's behind you." : o < 0 ? "It's to your left." : "It's to your right."; };
    function rules(dt) {
      since += dt; const calm = !Motion.on;
      if (phase === "day") {
        const len = spot || misses ? 8 : 9; E = Math.max(0, E - dt * 1.1); const x = Math.min(1, since / len); gx = calm ? (x < 1 ? -.35 : 0) : -1.25 * (1 - x);
        if (since > .3 && since < len - 4.5) { if (misses) say("The light is back. Nobody saw anything."); else if (spot) say(["", "You're further down the street. You didn't walk here.", "They were not this close before."][spot]); }
        if (since > len - 3.5) say("Something is crossing the sun.");
        if (since >= len) { phase = "dark"; since = 0; }
      } else if (phase === "dark") {
        E = Math.min(1, E + dt * .85); gx = 0; const len = 12 + misses * 5;
        if (since > 1) say(inView() ? "There. That door wasn't here a moment ago." : since > 4.5 ? where() : ["There is a blue door in this street now. Find it.", "They can see you now. Find the door.", "Don't stop for them. Find the door."][spot]);
        if (since > len) { phase = "day"; since = 0; misses++; }
      } else if (phase === "open") {
        white = Math.max(0, Math.min(1, (since - 1.1) / .9));
        if (since > 2.3) { if (spot < 2) enter(spot + 1); else { phase = "look"; since = 0; E = 1; gx = 0; goalYaw = 15 * D; yaw = goalYaw + .9; pitch = 0; goalPitch = .50; say("It has stopped walking."); } }
      } else if (phase === "look") { E = 1; gx = 0; stop = calm ? 1 : Math.max(0, Math.min(1, (since - 1.6) / 2.4)); if (since > 4) { say("It looked back."); } if (since > 6.5) { phase = "end"; say("It looked back. The afternoon starts again."); } }
      if (phase !== "open") white = Math.max(0, white - dt * 1.3);
      label();
    }
    Scenes.near(stage, () => {
      if (!SPOTS.length) return; enter(0); const T = f => "assets/town/" + f + ".webp", tex = {}; for (let i = 0; i < 3; i++) for (const n of ["day", "other", "mask"]) tex[n + i] = T(n + i); tex.hull = T("hull");
      scene = Scenes.stage(canvas, Scenes.TOWN, { pixels: 1.5e6, textures: tex, onready: () => { stage.classList.add("gl"); since = 0; }, onfail: () => { stage.classList.remove("gl"); scene = null; },
        tick(dt, time) {
          const calm = !Motion.on, ease = (a, b, k) => calm ? b : a + (b - a) * (1 - Math.exp(-dt * k)); if (seen) rules(dt);
          if (keys && phase !== "open" && phase !== "look") goalYaw += keys * dt * 1.7;
          yaw = ease(yaw, goalYaw, phase === "look" ? 1.4 : phase === "open" ? 4 : 11); pitch = ease(pitch, goalPitch, phase === "look" ? 1.4 : 9);
          const narrow = canvas.clientWidth < canvas.clientHeight; const zoom = phase === "open" ? 1 + 2.6 * Math.min(1, since / 2) ** 2 : 1; fov = (narrow ? 1.45 : 1.2) * zoom * (phase === "look" || phase === "end" ? 1 + .35 * stop : 1);
          for (let i = 0; i < 2; i++) sway[i] = ease(sway[i], swayGoal[i], 3);
          const shake = calm ? 0 : phase === "day" ? .0025 * Math.max(0, Math.sin(time * 2.3)) ** 12 * Math.min(1, since / 5) : phase === "look" ? .004 * Math.max(0, 1 - since / 3) : 0;
          march(time);
          scene.u = { ...herd, K: spot, yaw: yaw + sway[0] * .07 + (calm ? 0 : Math.sin(time * .31) * .010) + (Math.random() - .5) * shake * 4, pitch: pitch + sway[1] * .035 + (calm ? 0 : Math.sin(time * .53) * .006) + (Math.random() - .5) * shake * 6, fov, E, stop, hot: hover ? 1 : .45, calm: calm ? 1 : 0, door: door() };
          scene.post = { vhs: calm ? 0 : .22 + .5 * E * (1 - E) * 4, glow: .15 + .07 * E, noise: .12 + .35 * E, white, shake: 0 };
          return true; // the afternoon keeps going even with motion paused: only the changes are then instant
        } });
      if (!scene) return;
      new IntersectionObserver(e => { seen = e[e.length - 1].intersectionRatio > .45; }, { threshold: [0, .45, .6] }).observe(stage);
      const aimAt = e => { const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) * 2 - r.width) / r.height / fov, y = (1 - (e.clientY - r.top) / r.height * 2) / fov, o = offset(); return Math.hypot(Math.atan(x) - o[0], Math.atan(y) - o[1]) < Math.max(.12, door()[2] * 1.05); };
      canvas.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, yaw: goalYaw, pitch: goalPitch, far: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
      canvas.addEventListener("pointermove", e => {
        const h = canvas.clientHeight; if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (phase === "day" || phase === "dark") { goalYaw = drag.yaw - dx / h * 2.6; if (e.pointerType !== "touch") goalPitch = Math.max(-.35, Math.min(.75, drag.pitch + dy / h * 1.8)); } }
        else if (e.pointerType !== "touch") { const r = canvas.getBoundingClientRect(); swayGoal = [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; }
        hover = phase === "dark" && aimAt(e); canvas.style.cursor = hover ? "pointer" : drag ? "grabbing" : "grab"; scene && scene.wake();
      });
      canvas.addEventListener("pointerup", e => { if (drag && drag.far < 9 && phase === "dark" && aimAt(e)) open(); drag = null; canvas.style.cursor = "grab"; });
      ["pointercancel", "lostpointercapture"].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
      canvas.addEventListener("pointerleave", () => { swayGoal = [0, 0]; hover = false; });
      canvas.addEventListener("keydown", e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { keys = k; e.preventDefault(); scene && scene.wake(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) open(); } });
      ["keyup", "blur"].forEach(n => canvas.addEventListener(n, () => { keys = 0; }));
    });
    btn.addEventListener("click", open);
    // The title is drawn very small and enlarged, like the game's own picture
    const c = $("pixelTitle"), g = c.getContext("2d"), font = "800 25px Manrope";
    document.fonts.load(font).finally(() => { g.font = font; g.textBaseline = "alphabetic"; const w = g.measureText("Convergence").width; g.setTransform(194 / w, 0, 0, 1, 1, 0); g.fillText("Convergence", 0, 20);
      const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 255; d.data[i + 1] = 226; d.data[i + 2] = 168; d.data[i + 3] = d.data[i + 3] > 110 ? 255 : 0; } g.putImageData(d, 0, 0); });
  })();
})();
