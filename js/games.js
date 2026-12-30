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
      lens.style.setProperty("--x", (x * b.width).toFixed(1) + "px"); lens.style.setProperty("--y", (y * b.height).toFixed(1) + "px");
      const s = statue(b), r = clamp(b.width * .13, 90, 200), d = Math.hypot(x * b.width - s.x, y * b.height - s.y);
      if (touched && d < r * .7 && !near) { near = seen = true; lens.classList.add("found"); hint.textContent = "There he is. Now hold still, and hope he has not heard you."; }
      else if (near && d > r * 1.3) { near = false; lens.classList.remove("found"); hint.textContent = "He is still out there. You just can't see him."; }
      if (on && (Motion.on || Math.abs(tx - x) + Math.abs(ty - y) > .001)) wake();
    }
    Motion.subs.push(wake);
  })();

  /* ---------- Arena: film, dice and monsters ---------- */
  (function () {
    const loop = $("arenaLoop"); let on = false;
    const sync = () => { if (on && Motion.on && !$("film").open) loop.play().catch(() => {}); else loop.pause(); };
    new IntersectionObserver(e => { on = e[0].isIntersecting; sync(); }, { threshold: .15 }).observe(loop);
    Motion.subs.push(sync);
    const film = $("film"), v = $("filmVideo");
    $("playTrailer").addEventListener("click", () => { film.showModal(); v.play().catch(() => {}); sync(); });
    $("filmClose").addEventListener("click", () => film.close());
    film.addEventListener("click", e => { if (e.target === film) film.close(); });
    film.addEventListener("close", () => { v.pause(); sync(); });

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

  /* ---------- Foul Province: the first lines of chapter one ---------- */
  (function () {
    const img = n => `assets/img/foul-${n}.webp`;
    const S = {
      start: { bg: "bedroom", t: ["Shadows are dancing on the walls.", "You are staring at them and they are staring back at you."], go: "ask" },
      ask: { t: [], c: [["Even the pain?", "pain"], ["What about the monster behind my eyes?", "monster"], ["How can I make it go away?", "face"]] },
      pain: { t: ["The pain fades only temporarily, but it can never be completely forgotten. You always feel it on your chest.", "Your voice is gone, but since that fateful day of horror you feel like your heart has been torn from you."], go: "ask" },
      monster: { t: ["Each time you close your eyes you feel its presence, watching, always watching.", "It is lurking still, patiently waiting in the lake of your mind for you to make a mistake and finally sleep."], go: "ask" },
      face: { t: ["A nightmare is only a nightmare until you face it.", "It seems like the world is about to get destroyed."], c: [["You wish for it.", "right"], ["You are afraid.", "left"]] },
      right: { bg: "window", rain: 1, t: ["It has been raining for 9 days straight now.", "9 days since that incident that left you hollow. That took your father in the abyss. That took your voice away."], go: "rhyme" },
      left: { bg: "chair", rain: 1, t: ["It has been raining for 9 days straight now.", "9 days since that incident that left you hollow. That took your father in the abyss. That took your voice away."], go: "rhyme" },
      rhyme: { bg: "lake", rain: 1, t: ["Father used to say something when it was raining.", "“The lake is mourning when the dead are calling, when the night is falling and vicious shadows crawling, don't be afraid, soon it will be morning.”"], c: [["Start again", "start"]] }
    };
    const text = $("talkText"), box = $("talkChoices"), stage = $("stage"); let a = $("stageA"), b = $("stageB"), node, line, timer, bg = "bedroom", asked = {}, used = false;
    function back(n) {
      if (!n || n === bg) return; bg = n;
      b.onload = () => { b.classList.add("on"); a.classList.remove("on"); [a, b] = [b, a]; }; b.alt = ""; b.src = img(n);
    }
    function type(s, done) {
      clearTimeout(timer); box.innerHTML = "";
      if (!Motion.on || !used) { text.textContent = s; return done(); }
      const live = document.createElement("span"), rest = document.createElement("span"); rest.style.opacity = 0; text.replaceChildren(live, rest);
      let i = 0; const finish = () => { clearTimeout(timer); text.onclick = null; text.textContent = s; done(); };
      text.onclick = finish;
      (function tick() { i += 1; live.textContent = s.slice(0, i); rest.textContent = s.slice(i); if (i >= s.length) return finish(); timer = setTimeout(tick, ",.".includes(s[i - 1]) ? 130 : 20); })();
      const skip = button("Skip", finish, true); box.append(skip);
    }
    const button = (label, fn, quiet) => { const q = document.createElement("button"); q.type = "button"; q.textContent = label; if (quiet) q.className = "quiet"; q.addEventListener("click", () => { used = true; const f = box.contains(document.activeElement); fn(); if (f && box.firstChild) box.firstChild.focus({ preventScroll: true }); }); return q; };
    function show(id) {
      if (id === "start") asked = {}; asked[id] = 1; node = S[id]; line = 0; back(node.bg); stage.classList.toggle("wet", !!node.rain); next();
    }
    function next() {
      if (line < node.t.length) return type(node.t[line++], () => { const had = document.activeElement === document.body && used; if (line < node.t.length || node.go) box.replaceChildren(button("Continue", next)); else choices(); });
      if (node.go) return show(node.go);
      choices();
    }
    function choices() { box.replaceChildren(...node.c.filter(([, to]) => to === "start" || !asked[to]).map(([l, to]) => button(l, () => show(to)))); }
    show("start");
  })();
})();
