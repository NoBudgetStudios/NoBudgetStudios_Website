/* The studio sign on the start page: the original NBS logo as a neon sign you can touch.
   It leans towards the mouse, letters light up like neon tubes in the colour of the game behind them,
   and the gamepad lifts off the sign. On a phone it leans as you tilt the phone and follows your finger. Its cross and its buttons change the game. */
(function () {
  const sign = document.getElementById("sign"); if (!sign) return;
  const { Motion, Hero } = window, X0 = 164, Y0 = 668, W = 1640, H = 712; // the units of the original artwork
  const at = e => { const r = sign.getBoundingClientRect(); return { x: 174 + (e.x - r.left) / r.width * 1579, y: 678 + (e.y - r.top) / r.height * 617 }; }; // screen to artwork
  const PATHS = {"B":"M7.5 7.5H58a17.5 17.5 0 0 1 17.5 17.5V37a17.5 17.5 0 0 1-17.5 17.5a17.5 17.5 0 0 1 17.5 17.5V84a17.5 17.5 0 0 1-17.5 17.5H7.5ZM7.5 54.5H58","D":"M7.5 7.5H58a17.5 17.5 0 0 1 17.5 17.5V84a17.5 17.5 0 0 1-17.5 17.5H7.5Z","E":"M71.5 7.5H7.5V101.5H71.5M7.5 54.5H64","G":"M75.5 28V25a17.5 17.5 0 0 0-17.5-17.5H25a17.5 17.5 0 0 0-17.5 17.5V84a17.5 17.5 0 0 0 17.5 17.5H58a17.5 17.5 0 0 0 17.5-17.5V54.5H47","I":"M11 7.5H72M11 101.5H72M41.5 7.5V101.5","N":"M7.5 101.5V7.5H13L68 50.5M75.5 7.5V101.5","O":"M25 7.5H58a17.5 17.5 0 0 1 17.5 17.5V84a17.5 17.5 0 0 1-17.5 17.5H25a17.5 17.5 0 0 1-17.5-17.5V25a17.5 17.5 0 0 1 17.5-17.5Z","S":"M75.5 27V25a17.5 17.5 0 0 0-17.5-17.5H25a17.5 17.5 0 0 0-17.5 17.5V37a17.5 17.5 0 0 0 17.5 17.5H58a17.5 17.5 0 0 1 17.5 17.5V84a17.5 17.5 0 0 1-17.5 17.5H25a17.5 17.5 0 0 1-17.5-17.5V82","T":"M7.5 7.5H75.5M41.5 7.5V101.5","U":"M7.5 7.5V84a17.5 17.5 0 0 0 17.5 17.5H58a17.5 17.5 0 0 0 17.5-17.5V7.5"};
  const letters = [["NO", 749], ["BUDGET", 904], ["STUDIOS", 1058]].flatMap(([word, y]) =>
    [...word].map((c, i) => ({ path: new Path2D(PATHS[c]), x: 288 + i * 108, y, solid: !i, cut: word === "NO" && i === 1, heat: 0, lit: -1e9 })));

  /* ---------- Layers ---------- */
  const tilt = sign.querySelector(".sign-tilt"), pad = sign.querySelector(".sign-pad"), shade = sign.querySelector(".sign-shade");
  const cable = sign.querySelector(".sign-cable"), keys = [...sign.querySelectorAll("[data-key]")].map(el => ({ el, x: +el.dataset.x, y: +el.dataset.y, on: 0, press: 0 }));
  const canvas = sign.querySelector("canvas"), g = canvas.getContext("2d");
  let k = 0;
  new ResizeObserver(() => {
    const w = Math.round(tilt.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!w || canvas.width === w) return;
    canvas.width = w; canvas.height = Math.round(w * H / W); k = w / W; glow = null; wake();
  }).observe(tilt);

  /* ---------- Colour: every game lights the sign in its own ---------- */
  const COLORS = { mechanis: [255, 174, 92], sanctum: [255, 96, 44], nexus: [96, 232, 140], vox: [240, 216, 96], quiver: [255, 190, 70], cards: [186, 120, 255], bubbles: [104, 206, 255], convergence: [232, 84, 150] };
  let color = [...COLORS.mechanis], goal = COLORS.mechanis, glow = null, wave = -1e9;
  Hero.onScene.push(name => { goal = COLORS[name] || goal; wave = performance.now(); wake(); });
  const rgb = c => `rgb(${c.map(Math.round)})`;

  // The glow is blurred once per colour and then only drawn as a picture, so lighting a letter stays cheap
  const M = 60;
  function makeGlow() {
    glow = letters.map(l => {
      const c = document.createElement("canvas"), q = c.getContext("2d");
      c.width = Math.ceil((83 + 2 * M) * k); c.height = Math.ceil((109 + 2 * M) * k);
      q.setTransform(k, 0, 0, k, M * k, M * k); tube(q); q.strokeStyle = q.shadowColor = rgb(color);
      for (const b of [44, 16]) { q.shadowBlur = b * k; q.stroke(l.path); }
      return c;
    });
  }
  const tube = q => { q.lineWidth = 15.5; q.lineCap = "square"; q.lineJoin = "round"; };

  /* ---------- Springs: everything that moves has some weight ---------- */
  const spring = (s, d) => ({ x: 0, v: 0, step(to) { this.v = (this.v + (to - this.x) * s) * d; this.x += this.v; } });
  const rx = spring(.05, .8), ry = spring(.05, .8), lift = spring(.07, .8), roll = spring(.12, .86), tx = spring(.045, .9), ty = spring(.045, .9);

  let mouse = null, over = false, before = 0;
  const hero = document.getElementById("hero");
  hero.addEventListener("pointermove", e => { if (e.pointerType !== "touch") { mouse = { x: e.clientX, y: e.clientY }; wake(); } });
  hero.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") { mouse = null; over = false; wake(); } });

  /* ---------- Phones: a finger works like the mouse, tilting the phone leans the sign ---------- */
  const handheld = matchMedia("(hover:none),(pointer:coarse)");
  let letGo = 0, rest = null; const gyro = { x: 0, y: 0, on: false };
  ["pointerdown", "pointermove"].forEach(n => sign.addEventListener(n, e => { if (e.pointerType === "touch") { clearTimeout(letGo); mouse = { x: e.clientX, y: e.clientY }; wake(); } }));
  ["pointerup", "pointercancel"].forEach(n => sign.addEventListener(n, e => { if (e.pointerType === "touch") { clearTimeout(letGo); letGo = setTimeout(() => mouse = null, n === "pointerup" ? 450 : 0); } }));
  addEventListener("deviceorientation", e => {
    if (e.gamma === null || e.beta === null || !visible || !handheld.matches) return;
    const turn = (screen.orientation ? screen.orientation.angle : 0) * Math.PI / 180, c = Math.cos(turn), s = Math.sin(turn);
    const a = e.gamma * c + e.beta * s, b = e.beta * c - e.gamma * s, cap = v => Math.max(-1, Math.min(1, v / 16));
    if (!rest || Math.abs(a - rest.a) > 60 || Math.abs(b - rest.b) > 60) rest = { a, b };
    rest.a += (a - rest.a) * .004; rest.b += (b - rest.b) * .004; // however the phone is held soon counts as level
    gyro.x = cap(a - rest.a); gyro.y = cap(b - rest.b); gyro.on = true;
  });
  // With no finger on the sign, a light wanders over it and goes where the phone is tilted
  const wander = now => { const r = gyro.on ? .45 : .85; return { x: 984 + Math.sin(now / 1900) * 800 * r + gyro.x * 760, y: 1010 + Math.sin(now / 1300) * 240 * r + gyro.y * 300 }; };

  function frame(now) {
    raf = 0; if (!k) return;
    const live = Motion.on;
    // The mouse in the units of the artwork
    const hand = handheld.matches, p = mouse ? at(mouse) : live && hand ? wander(now) : null;
    over = !!p && p.x > X0 - 40 && p.x < X0 + W + 40 && p.y > Y0 - 40 && p.y < Y0 + H + 40;

    /* Light */
    if (color.some((c, i) => Math.abs(c - goal[i]) > 1)) { color = color.map((c, i) => c + (goal[i] - c) * (live ? .14 : 1)); glow = null; }
    if (!glow) makeGlow();
    const front = (now - wave) / 1100 * 1300 + 150; // a light that runs over the letters when the game changes
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    let busy = false;
    letters.forEach((l, i) => {
      const cx = l.x + 41, cy = l.y + 54;
      let t = p ? Math.min(1, 1.35 * Math.exp(-((Math.hypot(p.x - cx, p.y - cy) / 105) ** 2))) : 0;
      if (live) t = Math.max(t, Math.exp(-(((cx + (cy - 900) * .5 - front) / 110) ** 2)));
      if (t > .55 && l.heat < .12) l.lit = now;
      l.heat += (t - l.heat) * (t > l.heat ? .4 : live ? .035 : .2);
      if (l.heat < .004) l.heat = 0; else busy = true;
      const age = now - l.lit, blink = live && age < 260 && (age / 42 | 0) % 3 === 1 ? .3 : 1; // a tube catching
      const h = l.heat * blink, x = (l.x - X0) * k, y = (l.y - Y0) * k;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = l.solid ? .5 + .5 * h : h; g.drawImage(glow[i], x - M * k, y - M * k);
      if (l.solid || h) {
        g.setTransform(k, 0, 0, k, x, y); g.globalAlpha = l.solid ? 1 : h;
        if (l.cut) { g.beginPath(); g.rect(-20, -20, 130, 44); g.rect(-20, 24, 62, 63); g.rect(-20, 87, 130, 42); g.clip(); }
        tube(g); g.strokeStyle = "#fff"; g.stroke(l.path);
      }
      g.restore();
    });

    /* Weight */
    const far = p ? Math.max(-1.2, Math.min(1.2, (p.x - 984) / 820)) : 0, high = p ? Math.max(-1.2, Math.min(1.2, (p.y - 1000) / 420)) : 0;
    const drift = live && !p ? Math.sin(now / 1700) : 0;
    ry.step(live ? far * (hand ? 17 : 9) + drift * 2.4 : 0); rx.step(live ? -high * (hand ? 13 : 7) + drift : 0);
    const near = p ? Math.exp(-((Math.hypot(p.x - 1450, p.y - 1030) / 330) ** 2)) : 0;
    lift.step(live ? .3 + near * .7 : 0); roll.step(0);
    const push = Math.max(-1, Math.min(1, ry.v - before)); before = ry.v;
    tx.v += push * 26 - roll.v * 2.4; ty.v += roll.v * 3.2; // the cable swings when the sign or the pad moves
    tx.step(live ? ry.x * -1.6 : 0); ty.step(live ? drift * 5 + near * -14 : 0);
    tilt.style.transform = `rotateX(${rx.x.toFixed(3)}deg) rotateY(${ry.x.toFixed(3)}deg)`;
    pad.style.transform = `translateZ(1px) rotateY(${(-15 * lift.x).toFixed(3)}deg) rotate(${roll.x.toFixed(3)}deg)`;
    shade.style.transform = `translate(${(-1.2 * lift.x - ry.x * .12).toFixed(3)}%, ${(3.4 * lift.x + rx.x * .15).toFixed(3)}%)`;
    shade.style.opacity = Math.min(1, lift.x * 1.6).toFixed(3);
    const a = tx.x, b = ty.x;
    cable.setAttribute("d", `M1556 855C1575 833 1592 826 1611 826C${1655 + a * .2} ${828 + b * .2} ${1675 + a * .4} ${882 + b * .5} ${1721 + a * .6} ${883 + b * .7}C${1745 + a * .8} ${882 + b * .9} ${1760 + a} ${866 + b} ${1771 + a} ${849 + b}`);
    sign.style.setProperty("--shine-x", p ? ((p.x - 174) / 15.79).toFixed(1) + "%" : "30%"); sign.style.setProperty("--shine-y", p ? ((p.y - 678) / 6.17).toFixed(1) + "%" : "0%");
    sign.style.setProperty("--l", over ? 1 : 0);

    /* Buttons on the pad: the closer the mouse, the brighter */
    keys.forEach(q => {
      const t = Math.max(p ? Math.exp(-((Math.hypot(p.x - q.x, p.y - q.y) / (q.el.dataset.key === "prev" ? 74 : 50)) ** 2)) : 0, q.press);
      q.on += (t - q.on) * .22; q.press *= .9; if (q.press < .01) q.press = 0;
      q.el.style.fill = q.el.style.stroke = rgb(color.map((c, i) => [11, 9, 8][i] + (c - [11, 9, 8][i]) * Math.min(1, q.on * 1.3)));
      q.el.style.transform = `scale(${(1 - .1 * q.on - .12 * q.press).toFixed(3)})`;
      if (q.on > .01) busy = true;
    });
    if (visible && (live || busy || mouse)) wake();
  }

  /* ---------- The cross goes back one game, the round buttons go to the next ---------- */
  sign.querySelectorAll("button").forEach(b => b.addEventListener("click", e => {
    const next = b.dataset.go === "1", mine = keys.filter(q => (q.el.dataset.key === "prev") !== next);
    let hit = mine;
    if (next) { // light the round button that was pressed, or the first one from the keyboard
      const { x, y } = at({ x: e.clientX, y: e.clientY });
      hit = [e.detail ? mine.reduce((m, q) => Math.hypot(q.x - x, q.y - y) < Math.hypot(m.x - x, m.y - y) ? q : m) : mine[0]];
    }
    hit.forEach(q => q.press = 1);
    if (Motion.on) { roll.v += next ? 1.5 : -1.5; lift.v -= .12; }
    Hero.step(next ? 1 : -1); wake();
  }));

  let raf = 0, visible = true;
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(sign);
  Motion.subs.push(wake); wave = performance.now() + 350; wake();
})();
