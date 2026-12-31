/* The Creator page: a small 3D world, written directly in WebGL2 (no libraries).
   Everything you may want to change is in LEVELS: names, texts, skills and colours. */
(function () {
  const $ = id => document.getElementById(id), calmQ = matchMedia("(prefers-reduced-motion: reduce)"), canvas = $("world"), quest = $("quest");
  const LEN = 34; // length of one level
  const LEVELS = [
    { map: "Informatics", title: "Applied Informatics, BSc", text: "Where it started. I learned how software is built, and that I liked building it.", skills: ["Programming", "Algorithms", "Databases"], gain: "You gained a laptop", accent: "#35ffa0", fog: "#0a3a2d", sky: "#03110d", sun: "#7dffc4", amb: "#2b7a62", floor: "#0b2019", power: 1.1 },
    { map: "Robotics", title: "Educational Robotics", text: "I taught with robots made of motors, sensors and plenty of trial and error.", skills: ["Sensors", "Motors", "Teaching"], gain: "A robot joined your party", accent: "#ffc93c", fog: "#f7c68a", sky: "#57b7e8", sun: "#fff0cf", amb: "#8a97bb", floor: "#a88d68", power: 1.35 },
    { map: "AI", title: "Artificial Intelligence, MSc", text: "A master's in making machines learn. It still decides how my monsters think.", skills: ["Machine learning", "Neural networks", "Research"], gain: "Your robot can think now", accent: "#ff6bf0", fog: "#2a1268", sky: "#080320", sun: "#a98bff", amb: "#5a3fb0", floor: "#1b0f45", power: 1.2 },
    { map: "Unity", title: "Unity Instructor", text: "I teach people to make their first game, and then a better one. Press Play.", skills: ["C#", "Level design", "Patience"], gain: "Your students follow you", accent: "#6fd0ff", fog: "#8f959c", sky: "#6d747c", sun: "#ffffff", amb: "#8a9099", floor: "#74797f", power: 1.5 },
    { map: "Game dev", title: "Game Developer", text: "Escape rooms, horror, archery under an angry sun, cards, board games and bubble wrap.", skills: ["Atmosphere", "Game feel", "Finishing things"], gain: "Seven games follow you now", accent: "#ffb347", fog: "#e07a45", sky: "#3a1d55", sun: "#ffc58a", amb: "#7a5a90", floor: "#4a2c33", power: 2 },
    { map: "NBS", title: "Founder of NoBudgetStudios", text: "My own studio. Eight games in the making and a name that keeps it honest.", skills: ["Courage", "Coffee", "Zero budget"], gain: "Journey complete", accent: "#ff5a40", fog: "#ff8a5c", sky: "#7a1a2c", sun: "#ffe0b8", amb: "#a5566a", floor: "#2a1512", power: 2.2 }
  ];
  const END = LEN * 6 - 6;

  /* ---------- Page text ---------- */
  const map = $("map"), dots = LEVELS.map((l, i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.textContent = l.map; b.style.setProperty("--c", l.accent); b.setAttribute("aria-label", `Level ${i + 1}: ${l.title}`); b.addEventListener("click", () => jumpTo(i)); li.append(b); map.append(li); return b; });
  [...$("logList").children].forEach((li, i) => li.style.setProperty("--c", LEVELS[i].accent));
  let shown = -1, toastT = 0;
  function show(i) { if (i === shown) return; shown = i; const l = LEVELS[i]; $("lv").textContent = `Level ${i + 1} of 6`; $("lvTitle").textContent = l.title; $("lvText").textContent = l.text; quest.style.setProperty("--lv", l.accent); dots.forEach((d, k) => k === i ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")); skillText(); }
  function skillText() { const l = LEVELS[shown], have = l.skills.filter((_, k) => tokens[shown * 3 + k] && tokens[shown * 3 + k].got); $("skills").innerHTML = have.length ? `<b>${have.length} of 3 skills</b> ${have.join(", ")}` : "<b>3 skills</b> hidden in this level"; }
  function toast(t) { const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }

  /* ---------- Sound ---------- */
  let ac = null, loud = true;
  function note(f, d = .12, type = "triangle", v = .05, wait = 0) { if (!loud) return; try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) {} }
  const chord = (...n) => n.forEach((f, i) => note(f, .4, "triangle", .05, i * .09));
  $("snd").addEventListener("click", e => { loud = !loud; e.currentTarget.textContent = loud ? "Sound on" : "Sound off"; e.currentTarget.setAttribute("aria-pressed", String(loud)); });

  /* ---------- Small maths ---------- */
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, cache = {};
  const col = h => cache[h] || (cache[h] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  // A 3x4 matrix: three columns, then the position. Turn order: y, z, x
  function M(x, y, z, rx = 0, ry = 0, rz = 0) {
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz), t = (X, Y, Z) => { const u = X * e - Y * f, v = X * f + Y * e; return [u * c + Z * d, v, -u * d + Z * c]; };
    return [...t(1, 0, 0), ...t(0, a, b), ...t(0, -b, a), x, y, z];
  }
  function mul(A, B) { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o.push(A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2] + (c === 3 ? A[9 + r] : 0)); return o; }

  /* ---------- Things in the world: box, cylinder, ball, cone ---------- */
  const BOX = 0, CYL = 1, BALL = 2, CONE = 3, F = 17, still = [[], [], [], []], moving = [0, 1, 2, 3].map(() => ({ a: new Float32Array(F * 900), n: 0 }));
  function write(a, o, m, sx, sy, sz, c, e, k) { a[o] = m[9]; a[o + 1] = m[10]; a[o + 2] = m[11]; a[o + 3] = m[0] * sx; a[o + 4] = m[1] * sx; a[o + 5] = m[2] * sx; a[o + 6] = m[3] * sy; a[o + 7] = m[4] * sy; a[o + 8] = m[5] * sy; a[o + 9] = m[6] * sz; a[o + 10] = m[7] * sz; a[o + 11] = m[8] * sz; a[o + 12] = c[0]; a[o + 13] = c[1]; a[o + 14] = c[2]; a[o + 15] = e; a[o + 16] = k; }
  function put(g, m, sx, sy, sz, c, e = 0, k = 0) { const d = moving[g]; if (d.n >= 900) return; write(d.a, d.n++ * F, m, sx, sy, sz, col(c), e, k); }
  function fix(g, x, y, z, sx, sy, sz, c, o = {}) { const a = new Float32Array(F); write(a, 0, M(x, y, z, o.rx, o.ry, o.rz), sx, sy, sz, col(c), o.e || 0, o.k || 0); still[g].push(a); }
  const rod = (p, q, r) => { const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), y = d.map(v => v / l), h = Math.abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0]; let x = [y[1] * h[2] - y[2] * h[1], y[2] * h[0] - y[0] * h[2], y[0] * h[1] - y[1] * h[0]]; const n = Math.hypot(...x); x = x.map(v => v / n); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return [[...x, ...y, ...z, ...p.map((v, i) => (v + q[i]) / 2)], r, l, r]; };
  const plats = [], tokens = []; // solid blocks (left, right, top, thick: from the ground up unless given); skills to pick up
  const plat = (x0, x1, y, o = {}) => { const p = { x0, x1, y, rise: 0, ...o }; plats.push(p); return p; };
  const slab = (x, y, w, c, o = {}) => { fix(BOX, x, y / 2 + (o.up || 0) / 2, o.z || 0, w, y - (o.up || 0), o.d || 2.6, c, o); plat(x - w / 2, x + w / 2, y, o.up ? { thick: y - o.up } : {}); };
  const FONT = { A: "0111010001111111000110001", B: "1111010001111101000111110", C: "0111110000100001000001111", G: "0111110000101111000101111", I: "1111100100001000010011111", M: "1000111011101011000110001", N: "1000111001101011001110001", O: "0111010001100011000101110", R: "1111010001111101001010001", S: "0111110000011100000111110", T: "1111100100001000010000100", U: "1000110001100011000101110", Y: "1000101010001000010000100", E: "1111110000111101000011111" };
  function word(t, x, y, z, s, c, o = {}) { [...t].forEach((ch, i) => [...FONT[ch]].forEach((b, n) => { if (b === "1") fix(BOX, x + (i * 6 + n % 5) * s, y + (4.5 - Math.floor(n / 5)) * s, z, s * .97, s * .97, s, c, o); })); }

  /* ---------- The six levels ---------- */
  const X = i => i * LEN;
  LEVELS.forEach((l, i) => { // the road itself
    const x = X(i), k = [3, 0, 3, 4, 0, 0][i];
    if (i === 2) { fix(BOX, x + 2.5, -1, 0, 5, 2, 7, l.floor, { k }); fix(BOX, x + 30.5, -1, 0, 7, 2, 7, l.floor, { k }); plat(x, x + 5, 0); plat(x + 27, x + 34, 0); }
    else { fix(BOX, x + 17 - (i ? 0 : 8), -1, i === 3 ? -6 : 0, LEN + (i ? 0 : 16) + (i === 5 ? 30 : 0), 2, i === 3 ? 26 : 7, l.floor, { k }); plat(x - (i ? 0 : 16), x + 34, 0); }
    // the gate to the next level
    const gx = x + LEN - 1.2; if (i < 5) { [-2.5, 2.5].forEach(z => { fix(BOX, gx, 2, z, .5, 4, .5, "#1c1a1f"); fix(BOX, gx - .27, 2, z, .06, 3.6, .16, l.accent, { e: 2.4 }); }); fix(BOX, gx, 4.2, 0, .6, .5, 5.8, "#1c1a1f"); fix(BOX, gx - .32, 4.2, 0, .06, .18, 5, l.accent, { e: 2.4 }); }
  });
  const token = (i, dx, y) => tokens.push({ x: X(i) + dx, y, i, got: false, t: 0 });

  // 1. Applied Informatics: towers of code and a keyboard you can walk on
  const keys = [];
  (function () {
    for (let n = 0; n < 17; n++) { const x = -12 + n * 2.9, h = 3 + rnd(n) * 7, z = -6.5 - rnd(n + 9) * 5; fix(BOX, x, h / 2, z, 2.3, h, 1.6, "#0d1613"); for (let r = 0; r < h / .38 - 2; r++) { let u = -.85 + rnd(n * 31 + r) * .35; for (let w = 0; w < 3 && u < .7; w++) { const L = .15 + rnd(n * 17 + r * 5 + w) * .6; if (u + L < 1) fix(BOX, x + u + L / 2, .6 + r * .38, z + .82, L, .11, .05, ["#35ffa0", "#7df0ff", "#ffd76b", "#35ffa0"][Math.floor(rnd(n + r * 3 + w * 7) * 4)], { e: .5 + rnd(r + n) * 1.4 }); u += L + .1; } } }
    word("BSC", 9.5, .1, -4.8, .66, "#1fbf7a", { e: .35 });
    for (let n = 0; n < 7; n++) { const x = 9 + n * 1.9; keys.push(plat(x - .88, x + .88, .55 + (n % 2) * .25, { x, base: .55 + (n % 2) * .25, down: 0 })); }
    slab(24.4, 1.5, 2.2, "#14231d"); slab(27.4, 2.9, 2, "#14231d", { up: 2.5 }); [[24.4, 1.5], [27.4, 2.9]].forEach(([x, y]) => fix(BOX, x, y - .12, 1.32, 1.9, .1, .05, "#35ffa0", { e: 2 }));
    token(0, 12.8, 2.6); token(0, 18.5, 2.8); token(0, 27.4, 4);
  })();

  // 2. Educational Robotics: bricks, gears and an arm that lifts you
  let lift;
  (function () {
    const x = X(1), C = ["#e8432e", "#2d7be0", "#ffc21f", "#2fae5c", "#f4f0e6"];
    const brick = (bx, by, bz, w, h, d, c) => { fix(BOX, bx, by + h / 2, bz, w, h, d, c); for (let a = 0; a < w / .6 - .5; a++) for (let b = 0; b < d / .6 - .5; b++) fix(CYL, bx - w / 2 + .3 + a * .6, by + h + .06, bz - d / 2 + .3 + b * .6, .34, .13, .34, c); };
    for (let n = 0; n < 20; n++) { const h = 1 + Math.floor(rnd(n + 40) * 4); for (let r = 0; r < h; r++) brick(x + 1 + n * 1.75, r * .9, -7.4 - rnd(n + r) * .5, 1.8, .9, 1.2, C[Math.floor(rnd(n * 7 + r * 3) * 5)]); }
    word("ROBOTS", x + 5.4, .1, -4.9, .56, "#223247");
    [[x + 7, 1.2, 0], [x + 8.8, 1.2, 1]].forEach(([bx, h, c], n) => { brick(bx, 0, 0, 1.8, h + n * .9, 1.8, C[c]); plat(bx - .9, bx + .9, h + n * .9 + .1); });
    lift = plat(x + 14.4, x + 17.2, 1, { move: true, thick: .4, t: 0 });
    brick(x + 20.6, 0, 0, 2.4, 3.3, 1.8, C[2]); plat(x + 19.4, x + 21.8, 3.4); brick(x + 24, 0, 0, 1.8, 1.8, 1.8, C[3]); plat(x + 23.1, x + 24.9, 1.9);
    token(1, 8.8, 3.4); token(1, 15.8, 5.6); token(1, 20.6, 4.7);
  })();

  // 3. Artificial Intelligence: cross a neural network, layer by layer
  const net = [], wires = [], steps = [];
  (function () {
    const x = X(2), H = [.3, 1.1, .5, 1.1]; for (let L = 0; L < 4; L++) { const lx = x + 8 + L * 5, s = plat(lx - 1.35, lx + 1.35, H[L], { node: L, thick: .3 }); steps.push({ x: lx, y: H[L], lit: 0, p: s }); const layer = [[lx, H[L] - .15, 0]]; for (let n = 0; n < 4; n++) layer.push([lx + (rnd(L * 9 + n) - .5) * .8, -1 + n * 2.1 + rnd(L + n * 5), -4.2 - rnd(L * 3 + n) * 4]); net.push(layer); }
    for (let L = 0; L < 3; L++) net[L].forEach((a, i) => net[L + 1].forEach((b, j) => { if (!i || !j || rnd(L * 41 + i * 7 + j) > .35) wires.push([a, b, L, rnd(i * 13 + j * 3 + L)]); }));
    word("AI", x + 10.5, 1.2, -13, 1.2, "#6b35ff", { e: .8 }); for (let n = 0; n < 70; n++) fix(BALL, x - 4 + rnd(n) * 44, -5 + rnd(n + 100) * 16, -9 - rnd(n + 200) * 12, .1, .1, .1, n % 3 ? "#8f7bff" : "#ff6bf0", { e: 2.2 });
    token(2, 13, 2.5); token(2, 20.5, 3.1); token(2, 30, 1.2);
  })();

  // 4. Unity instructor: a grey scene until somebody presses Play
  const PLAY = X(3) + 11.5; let played = 0, press = 0;
  (function () {
    const x = X(3), k = 4, tree = (tx, tz, s) => { fix(CYL, tx, .7 * s, tz, .35 * s, 1.4 * s, .35 * s, "#8a5a33", { k }); fix(CONE, tx, 2.1 * s, tz, 2 * s, 2 * s, 2 * s, "#36a852", { k }); fix(CONE, tx, 3.1 * s, tz, 1.5 * s, 1.7 * s, 1.5 * s, "#4cc367", { k }); };
    for (let n = 0; n < 13; n++) tree(x + 1 + n * 2.7 + rnd(n), -8 - rnd(n + 3) * 7, .8 + rnd(n + 7) * .8);
    [[17, -7, "#ff7a59"], [24, -8.5, "#ffd15c"], [29.5, -7, "#5cc8ff"]].forEach(([a, z, c]) => { fix(BOX, x + a, 1.2, z, 2.8, 2.4, 2.4, c, { k }); fix(CONE, x + a, 3.1, z, 4.2, 1.5, 3.8, "#c7402d", { k }); fix(BOX, x + a, .7, z + 1.22, .7, 1.4, .06, "#5a3b28", { k }); });
    word("UNITY", x + 5.4, .1, -4.6, .56, "#6fd0ff", { k });
    fix(BOX, PLAY, .15, 0, 3.4, .3, 3, "#2b2f34"); plat(PLAY - 1.7, PLAY + 1.7, .3);
    [[17.2, 1.3], [19.2, 2.5]].forEach(([a, y]) => slab(x + a, y, 2, "#ff9d4d", { k }));
    // desks for the class
    for (let n = 0; n < 3; n++) { const a = x + 24 + n * 2; fix(BOX, a, .8, -2.2, 1.3, .1, .8, "#d9a066", { k }); fix(BOX, a - .5, .4, -2.2, .1, .8, .7, "#d9a066", { k }); fix(BOX, a + .5, .4, -2.2, .1, .8, .7, "#d9a066", { k }); fix(BOX, a, 1.08, -2.4, .7, .44, .05, "#20262c", { rx: -.2 }); fix(BOX, a, 1.08, -2.37, .62, .36, .05, "#7fe0ff", { rx: -.2, e: 1.2 }); }
    token(3, 11.5, 2.5); token(3, 19.2, 3.9); token(3, 28, 2.2);
  })();

  // 5. Game developer: a few steps through the games
  const bubbles = [], GAMES = ["#c8742c", "#e8cf5a", "#ffb12e", "#ff4a1c", "#b69ae8", "#5fd08a", "#e2574c", "#5c86ff"];
  (function () {
    const x = X(4);
    for (let n = 0; n < 9; n++) { const a = x + 5.6 + (n % 3) * 1.6, z = -2.7 - Math.floor(n / 3) * 1.9; if (n % 2 === 0) { fix(BOX, a, 1.7, z, .75, 3.4, .75, "#d8bd52"); } } fix(BOX, x + 7.2, 3.5, -4.4, 4.8, .15, 5, "#cdb768"); fix(BOX, x + 7.2, 3.4, -3.4, 1.6, .06, .5, "#fff3c4", { e: 5 }); // Vox Ultima
    for (let n = 0; n < 150; n++) { const a = x + 10 + rnd(n) * 4.4, z = rnd(n + 50) > .25 ? -1.7 - rnd(n + 90) * 5 : 2.6 + rnd(n + 9) * .8, h = .7 + rnd(n + 70) * .6; fix(CONE, a, h / 2, z, .11, h, .11, n % 3 ? "#e9a93a" : "#ffd070", { rz: (rnd(n + 4) - .5) * .4 }); } // Quiver
    [[10.6, -5], [12.2, -5], [13.8, -5]].forEach(([a, z], n) => { const h = [3.4, 2.2, 3.4][n]; fix(CYL, x + a, h / 2, z, .6, h, .6, "#fff3dc"); fix(BOX, x + a, .1, z, .95, .2, .95, "#efdfc2"); if (n !== 1) fix(BOX, x + a, h + .1, z, .95, .2, .95, "#efdfc2"); });
    for (let n = 0; n < 9; n++) { const a = x + 14.9 + (n % 5) * .8, z = -1.9 - Math.floor(n / 5) * 1.5 - rnd(n) * .5, h = .4 + rnd(n + 2) * 1; fix(CYL, a, h / 2, z, .24, h, .24, "#f3e2c4"); fix(BALL, a, h + .16, z, .13, .3, .13, "#ffae3d", { e: 7 }); } [-1, 0, 1].forEach(n => { fix(BOX, x + 16.6 + n * 1.15, 2.6 - Math.abs(n) * .25, -5, 1.1, 1.8, .08, "#2a0e0a", { rz: -n * .22 }); fix(BOX, x + 16.6 + n * 1.15, 2.6 - Math.abs(n) * .25, -4.95, .4, .4, .05, "#ff5a26", { rz: Math.PI / 4 - n * .22, e: 1.8 }); }); // Sanctum Ignis
    for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) fix(BOX, x + 22.4 + a * 1.05, .02, -2.9 + b * 1.5 - .4, 1.03, .06, 1.48, (a + b) % 2 ? "#e9d9b0" : "#39245e"); [["#4d3b86", 23, 1.5], ["#2f8f57", 24.6, 2.1], ["#c43c22", 26.1, 1.7]].forEach(([c, a, h]) => { fix(CYL, x + a, .15, -2.6, .9, .3, .9, "#241a3f"); fix(CONE, x + a, h / 2 + .2, -2.6, .75, h, .75, c); fix(BALL, x + a, h + .1, -2.6, .55, .55, .55, c); }); // Arena
    for (let a = 0; a < 9; a++) for (let b = 0; b < 5; b++) bubbles.push({ x: x + 28 + a * .5, z: -1.1 + b * .55, pop: 0, gold: a === 6 && b === 2 }); // 1 Million Bubbles
    fix(BOX, x + 30, .03, 0, 4.7, .06, 3, "#7f9ad8");
    token(4, 7.2, 2); token(4, 16.6, 2.1); token(4, 24.6, 2);
  })();

  // 6. Founder: climb to the sign
  (function () {
    const x = X(5); for (let n = 0; n < 6; n++) { const a = x + 7 + n * 2, y = .55 * (n + 1); fix(BOX, a + (n === 5 ? 9 : 0), y / 2, 0, n === 5 ? 20 : 2, y, 5.6, n % 2 ? "#3a1c17" : "#451f18"); plat(a - 1, a + (n === 5 ? 19 : 1), y); fix(BOX, a - .98, y - .04, 0, .06, .1, 5.4, "#ff5a40", { e: 1.8 }); }
    word("NBS", x + 14.2, 3.4, -3.2, .72, "#ff3b22", { e: .55 }); fix(BOX, x + 20.4, 3.36, -3.2, 15, .12, 2, "#1a0d0b");
    for (let n = 0; n < 34; n++) { const a = x - 6 + n * 2.1, h = 2 + rnd(n + 60) * 9; fix(BOX, a, h / 2 - 1, -13 - rnd(n + 61) * 8, 1.9, h, 2, "#6b2430"); for (let w = 0; w < 5; w++) if (rnd(n * 5 + w) > .45) fix(BOX, a - .5 + rnd(n + w * 7), rnd(n * 3 + w) * h * .8, -11.9 - rnd(n + 61) * 8, .2, .28, .05, "#ffd9a0", { e: 1.8 }); }
    token(5, 11, 2.9); token(5, 15, 4.5); token(5, 19, 5.4);
  })();
  still.forEach(l => l.sort((a, b) => a[0] - b[0]));
  const packed = still.map(l => { const a = new Float32Array(l.length * F); l.forEach((s, i) => a.set(s, i * F)); return a; }), wide = still.map(l => Math.max(0, ...l.map(s => Math.hypot(s[3], s[6], s[9]) / 2)));

  /* ---------- Drawing ---------- */
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 q;layout(location=2)in vec3 n;layout(location=3)in vec3 a;layout(location=4)in vec3 X;layout(location=5)in vec3 Y;layout(location=6)in vec3 Z;layout(location=7)in vec4 c;layout(location=8)in float k;
uniform mat4 V,L;uniform bool sh;out vec3 w,N;out vec4 C,S;flat out float K;
void main(){vec3 l=vec3(length(X),length(Y),length(Z));float b=min(.07,.24*min(l.x,min(l.y,l.z)));w=a+X*p.x+Y*p.y+Z*p.z-b*(X/l.x*q.x+Y/l.y*q.y+Z/l.z*q.z);N=X/(l.x*l.x)*n.x+Y/(l.y*l.y)*n.y+Z/(l.z*l.z)*n.z;C=c;K=k;S=L*vec4(w+normalize(N)*.03,1.);gl_Position=sh?L*vec4(w,1.):V*vec4(w,1.);}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 w,N;in vec4 C,S;flat in float K;out vec4 O;uniform sampler2DShadow D;uniform vec3 eye,sun,sunC,amb,fog,hero;uniform float T,play,playR,den;uniform vec4 lamp[3];uniform vec3 lampC[3];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 n=normalize(N),v=normalize(eye-w),c=C.rgb;float e=C.a,g=.18;
 if(K>3.5){float r=length(w.xz-vec2(${PLAY.toFixed(1)},0.)),on=smoothstep(playR,playR-2.5,r);vec3 real=c;if(n.y>.5&&w.y<.02)real=vec3(.16,.42,.13)*(.85+.3*h(floor(w.xz*3.)));vec3 gray=vec3(.33,.35,.37);if(w.y<.02&&n.y>.5){vec2 f=abs(fract(w.xz-.5)-.5)/fwidth(w.xz);gray=mix(vec3(.42),vec3(.24,.25,.27),min(1.,min(f.x,f.y)));}c=mix(gray,real,on);c+=vec3(.4,.8,1.)*smoothstep(1.2,0.,abs(r-playR+1.))*step(.1,playR)*step(playR,60.);}
 else if(K>2.5&&n.y>.5){vec2 z=w.xz*1.6;float row=floor(z.y),s=h(vec2(row,3.));float ln=smoothstep(.07,.03,abs(fract(z.y)-.5));float dash=step(.35,h(vec2(floor(z.x*.35+s*9.),row)));float pu=pow(fract(z.x*.06-T*(.25+s*.4)+s),14.);c+=sunC*ln*dash*(.16+pu*4.);}
 vec3 l=normalize(sun);float dn=max(dot(n,l),0.),sh=0.;vec3 s=S.xyz*.5+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)sh+=texture(D,vec3(s.xy+vec2(i,j)/1536.,s.z-.0012));sh/=9.;}else sh=1.;
 float up=n.y*.5+.5,ao=mix(.55,1.,smoothstep(-.1,1.2,w.y+n.y));vec3 col=c*(amb*(.35+.75*up)*ao+sunC*dn*sh);
 vec3 H=normalize(l+v);float sp=pow(max(dot(n,H),0.),48.);col+=sunC*sp*sh*g;float fr=pow(1.-max(dot(n,v),0.),4.);col+=fog*fr*.35;
 for(int i=0;i<3;i++){vec3 d=lamp[i].xyz-w;float r=length(d);col+=c*lampC[i]*max(dot(n,d/r)*.7+.3,0.)*lamp[i].w/(1.+r*r);}
 col+=C.rgb*e;float dist=length(eye-w);float f=1.-exp(-pow(max(dist-13.,0.)*den,1.35));f=max(f,smoothstep(-.6,-5.,w.y)*.9);O=vec4(mix(col,fog,f*(e>1.?.65:1.)),1.);}`;
  const QV = "#version 300 es\nlayout(location=0)in vec2 a;out vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,.99999,1.);}";
  const SKY = `#version 300 es
precision highp float;in vec2 u;out vec4 O;uniform vec3 fog,sky,sunC;uniform float asp,T,stars,off;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec2 p=vec2((u.x-.5)*asp,u.y);float t=smoothstep(.30,1.05,u.y);vec3 c=mix(fog,sky,t);float d=length(p-vec2(.42,.80));c+=sunC*(.05/(d*d*6.+.05))*.35;c+=sunC*smoothstep(.055,.05,d)*(1.-stars);vec2 g=(p+vec2(off,0.))*42.;vec2 i=floor(g);c+=stars*step(.93,h(i))*smoothstep(.16,.0,length(fract(g)-.5))*t*(.6+.4*sin(T*2.+h(i)*40.));O=vec4(c,1.);}`;
  const POST = `#version 300 es
precision highp float;in vec2 u;out vec4 O;uniform sampler2D t;uniform vec2 R;uniform float T,flash;
vec3 bl(float l){vec2 e=exp2(l)/R*.5;return(textureLod(t,u+e*vec2(1.,.4),l).rgb+textureLod(t,u+e*vec2(-.4,1.),l).rgb+textureLod(t,u+e*vec2(-1.,-.4),l).rgb+textureLod(t,u+e*vec2(.4,-1.),l).rgb)*.25;}
void main(){vec3 c=textureLod(t,u,0.).rgb;vec3 b=max(bl(2.)-.75,0.)*.35+max(bl(3.)-.7,0.)*.35+max(bl(4.)-.6,0.)*.35+max(bl(5.)-.5,0.)*.3;c+=b;vec2 v=u-.5;c*=1.-dot(v,v)*.55;c+=flash;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2))+T)*43758.5)-.5)/170.;O=vec4(c,1.);}`;
  let P = {}, geo = [], inst = [], fbM, fbR, rbC, rbD, tex, shFb, shT, W = 0, H = 0, W0 = 0, H0 = 0, qual = 1, slow = 0, tri;
  function program(v, f) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace("[0]", "")] = gl.getUniformLocation(p, a); } return { p, u }; }
  function shapes() {
    const out = [], v = (l, p, q, n) => l.push(...p, ...q, ...n);
    { const l = [], S = [-1, 1], pt = (c, a, n) => v(l, c.map(s => s * .5), c.map((s, i) => i === a ? 0 : s), n), quad = (a, b, c, d) => [a, b, c, a, c, d].forEach(f => f());
      for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of S) { const n = [0, 0, 0]; n[a] = s; const k = (x, y) => () => { const o = []; o[a] = s; o[b] = x; o[c] = y; pt(o, a, n); }; quad(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1)); for (const t of S) { const m = [0, 0, 0]; m[a] = s; m[b] = t; const e = (f, y) => () => { const o = []; o[a] = s; o[b] = t; o[c] = y; pt(o, f, m); }; quad(e(a, -1), e(a, 1), e(b, 1), e(b, -1)); } } }
      for (const x of S) for (const y of S) for (const z of S) for (let a = 0; a < 3; a++) pt([x, y, z], a, [x, y, z]); out.push(l); }
    const O3 = [0, 0, 0], ring = 20, A = i => i / ring * Math.PI * 2;
    { const l = []; for (let i = 0; i < ring; i++) { const c0 = Math.cos(A(i)) / 2, s0 = Math.sin(A(i)) / 2, c1 = Math.cos(A(i + 1)) / 2, s1 = Math.sin(A(i + 1)) / 2; [[c0, -.5, s0], [c1, -.5, s1], [c1, .5, s1], [c0, -.5, s0], [c1, .5, s1], [c0, .5, s0]].forEach(p => v(l, p, O3, [p[0] * 2, 0, p[2] * 2])); for (const y of [-.5, .5]) [[0, y, 0], [c0, y, s0], [c1, y, s1]].forEach(p => v(l, p, O3, [0, y * 2, 0])); } out.push(l); }
    { const l = [], q = (i, j) => { const a = A(i), b = j / 12 * Math.PI, p = [Math.cos(a) * Math.sin(b) / 2, Math.cos(b) / 2, Math.sin(a) * Math.sin(b) / 2]; v(l, p, O3, p.map(x => x * 2)); }; for (let i = 0; i < ring; i++) for (let j = 0; j < 12; j++) { q(i, j); q(i + 1, j); q(i + 1, j + 1); q(i, j); q(i + 1, j + 1); q(i, j + 1); } out.push(l); }
    { const l = []; for (let i = 0; i < ring; i++) { const p = [A(i), A(i + 1)].map(a => [Math.cos(a) / 2, -.5, Math.sin(a) / 2]), n = p.map(a => [a[0] * 1.8, .45, a[2] * 1.8]), m = [0, 1, 2].map(k => (n[0][k] + n[1][k]) / 2); v(l, p[0], O3, n[0]); v(l, p[1], O3, n[1]); v(l, [0, .5, 0], O3, m); v(l, p[0], O3, [0, -1, 0]); v(l, p[1], O3, [0, -1, 0]); v(l, [0, -.5, 0], O3, [0, -1, 0]); } out.push(l); }
    return out;
  }
  function init() {
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("no webgl2");
    P = { w: program(VS, FS), s: program(VS, "#version 300 es\nprecision mediump float;out vec4 O;void main(){O=vec4(1);}"), k: program(QV, SKY), p: program(QV, POST) };
    shapes().forEach((l, i) => { const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(l), gl.STATIC_DRAW); [0, 1, 2].forEach(k => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, k * 12); });
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, F * 4 * 3600, gl.DYNAMIC_DRAW); [[3, 3, 0], [4, 3, 3], [5, 3, 6], [6, 3, 9], [7, 4, 12], [8, 1, 16]].forEach(([k, n, o]) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, F * 4, o * 4); gl.vertexAttribDivisor(k, 1); }); geo[i] = { vao, ib, count: l.length / 9 }; });
    tri = gl.createVertexArray(); gl.bindVertexArray(tri); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    shT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1536, 1536); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]);
    fbM = gl.createFramebuffer(); fbR = gl.createFramebuffer(); rbC = gl.createRenderbuffer(); rbD = gl.createRenderbuffer();
  }
  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.6), a = Math.max(2, Math.round(canvas.clientWidth * d)), b = Math.max(2, Math.round(canvas.clientHeight * d)); if (a !== W0 || b !== H0) { W0 = canvas.width = a; H0 = canvas.height = b; }
    const s = Math.min(1, Math.sqrt(2.4e6 / (a * b))) * qual, w = Math.round(a * s), h = Math.round(b * s); if (w === W && h === H) return; W = w; H = h;
    const n = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)[0] || 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rbC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbD);
    if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA16F, W, H); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); gl.bindFramebuffer(gl.FRAMEBUFFER, fbR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function look(e, t) { const f = unit(e.map((v, i) => v - t[i])), r = unit(cross([0, 1, 0], f)), u = cross(f, r); return [r[0], u[0], f[0], 0, r[1], u[1], f[1], 0, r[2], u[2], f[2], 0, -dot(r, e), -dot(u, e), -dot(f, e), 1]; }
  function mul4(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }

  /* ---------- Playing ---------- */
  const me = { x: 1, y: 0, vx: 0, vy: 0, face: 1, yaw: 0, air: false, walk: 0, squash: 0, safe: 1, far: 0, dy: 0 }, input = { l: 0, r: 0, pad: 0 };
  const cam = { x: 3, y: 2.6, px: 0, py: 0, far: 0 }, party = [0, 0, 0, 0, 0, 0], pop = [0, 0, 0, 0, 0, 0], trail = [], sparks = [];
  let time = 0, level = 0, done = false, going = false, goal = null, seen = true, raf = 0, last = 0, flash = 0, ready = false, coyote = 0, wish = 0;
  for (let i = 0; i < 90; i++) trail.push({ x: me.x - i * .12, y: 0 });
  function burst(x, y, z, c, n = 16) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, b = Math.random() * 2 - .4, v = 2 + Math.random() * 4; sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: b * v, vz: Math.sin(a) * v, t: 1, c }); } if (sparks.length > 260) sparks.splice(0, sparks.length - 260); }
  function jump() { wish = .14; start(); wake(); }
  function start() { if (!going) { going = true; quest.classList.add("going"); } }
  function gainUpTo(i, quiet) { for (let k = 0; k <= i; k++) if (!party[k]) { party[k] = 1; if (!quiet) { toast(LEVELS[k].gain); chord(392, 523, 659, 784); burst(me.x, me.y + 1, 0, LEVELS[k].accent, 40); } } }
  function jumpTo(i) { start(); gainUpTo(i - 1, true); if (i > 3) { played = 1; press = 1; } me.x = me.safe = X(i) + 1.6; me.y = me.dy = 0; me.air = me.lock = false; me.on = null; me.vx = me.vy = 0; goal = null; cam.x = me.x + 2; trail.forEach((t, k) => { t.x = me.x - k * .12; t.y = 0; }); flash = calmQ.matches ? 0 : .6; canvas.focus({ preventScroll: true }); wake(); }
  // Colliders. The body is a box: WIDE to each side of me.x, TALL high. Up to CLIMB is walked up, anything higher is a wall.
  const WIDE = .3, TALL = 1.75, CLIMB = .62, EDGE = .18;
  const under = p => p.thick ? p.y - p.thick : p.y > 0 ? 0 : -2;
  const beside = (p, tol) => me.y < p.y - tol && me.y + TALL > under(p) + .001;
  function floorAt(x, from) { let best = -99, hit = null; for (const p of plats) if (x > p.x0 - EDGE && x < p.x1 + EDGE && p.y <= from + Math.max(0, p.rise) + .001 && p.y > best) { best = p.y; hit = p; } return [best, hit]; }
  function walls(ox, dt) { // stop at the side of a block; if already inside one, slide out the short way
    for (const p of plats) { const l = p.x0 - WIDE, r = p.x1 + WIDE; if (me.x <= l || me.x >= r || !beside(p, me.air ? .02 : CLIMB)) continue;
      if (me.air && me.vy <= 0 && p.y - me.y < .3 && (ox <= l + .001 || ox >= r - .001)) { me.dy += me.y - p.y; me.y = p.y; me.vy = 0; me.x = ox <= l + .001 ? p.x0 - EDGE + .02 : p.x1 + EDGE - .02; continue; } // a near miss still makes it onto the edge
      if (ox <= l + .001) { me.x = l; me.vx = Math.min(0, me.vx); } else if (ox >= r - .001) { me.x = r; me.vx = Math.max(0, me.vx); }
      else { const left = me.x - l < r - me.x; me.x = left ? Math.max(l, Math.min(me.x, ox) - 5 * dt) : Math.min(r, Math.max(me.x, ox) + 5 * dt); me.vx = 0; } }
  }
  function moveLift(dt) { // it waits rather than come down on somebody's head
    const y = 2.35 + Math.sin((lift.t + dt) * .9) * 1.85, old = lift.y, head = me.x > lift.x0 - WIDE && me.x < lift.x1 + WIDE && me.y < old - .3;
    lift.rise = 0; if (y < old && head && y - lift.thick < me.y + TALL + .05) return; lift.t += dt; lift.y = y; lift.rise = y - old;
  }
  function step(dt) {
    time += dt; const calm = calmQ.matches; moveLift(dt);
    let dir = me.lock ? 0 : clamp(input.r - input.l + input.pad, -1, 1); if (dir) goal = null; else if (goal !== null) { const d = goal - me.x; if (Math.abs(d) < .15) goal = null; else dir = Math.sign(d); } if (dir) { start(); me.face = dir; }
    me.vx += (dir * 6.3 - me.vx) * (1 - Math.exp(-dt * (me.air ? 6 : 13))); const ox = me.x; me.x = clamp(me.x + me.vx * dt, -3, END);
    if (!me.air && me.on === lift) me.y = lift.y;
    walls(ox, dt);
    // me.y is always exact; me.dy only smooths what is drawn when a step is walked up or down
    let [top, on] = floorAt(me.x, me.y + (me.air ? .02 : CLIMB)); wish -= dt; coyote = me.air ? coyote - dt : .1;
    if (!me.air) { if (on && me.y - top < CLIMB) { me.dy += me.y - top; me.y = top; if (on.x || on.node !== undefined) land(on, true); } else { me.air = true; me.vy = 0; } }
    if (wish > 0 && coyote > 0) { me.vy = 9.2; me.air = true; wish = coyote = 0; me.squash = -.25; note(280, .14, "sine", .06); note(420, .12, "sine", .04, .05); }
    if (me.air) { const py = me.y; me.vy = Math.max(-24, me.vy - 21 * dt); me.y += me.vy * dt; on = null;
      if (me.vy > 0) for (const p of plats) { const u = under(p); if (me.x > p.x0 - WIDE + .01 && me.x < p.x1 + WIDE - .01 && py + TALL <= u + .02 && me.y + TALL > u) { me.y = u - TALL; me.vy = 0; note(150, .06, "square", .02); } }
      const [t2, h2] = floorAt(me.x, py + .02); if (me.vy <= 0 && h2 && me.y <= t2) { me.y = t2; on = h2; me.air = false; me.lock = false; me.squash = Math.min(.3, -me.vy * .025); land(h2); me.vy = 0; } }
    me.on = me.air ? null : on; me.dy *= Math.exp(-dt * 20);
    if (!me.air && on && !on.move) { me.safe = on.x1 - on.x0 < 4 ? (on.x0 + on.x1) / 2 : clamp(me.x, on.x0 + 1.5, on.x1 - 1.5); me.safeY = on.y; }
    if (me.y < -7) { me.x = me.safe; me.y = (me.safeY || 0) + 2.4; me.lock = true; me.vy = me.vx = 0; me.air = true; goal = null; flash = calm ? 0 : .12; note(140, .3, "sawtooth", .03); }
    me.walk += Math.abs(me.vx) * dt * 2.1; me.squash *= Math.exp(-dt * 9); me.yaw += ((me.face > 0 ? .5 : Math.PI - .5) - me.yaw) * (1 - Math.exp(-dt * 13));
    const h = trail[0]; if (Math.abs(me.x - h.x) > .12) { trail.unshift({ x: me.x, y: me.y + me.dy }); trail.length = 90; }
    // skills
    tokens.forEach((t, n) => { if (!t.got && Math.abs(t.x - me.x) < .75 && Math.abs(t.y - me.y - .9) < 1.15) { t.got = true; toast(LEVELS[t.i].skills[n % 3]); note(660, .1); note(990, .25, "triangle", .05, .08); burst(t.x, t.y, 0, LEVELS[t.i].accent); if (t.i === shown) skillText(); if (tokens.every(q => q.got)) setTimeout(() => toast("All 18 skills found"), 2700); } });
    // levels
    level = clamp(Math.floor(me.x / LEN), 0, 5); show(level); for (let i = 0; i < 5; i++) if (me.x > X(i + 1) - 1.4 && !party[i]) gainUpTo(i);
    if (me.x > X(5) + 21 && !done) { done = true; party[5] = 1; toast(LEVELS[5].gain); $("lvText").textContent = "That's the road so far. The next level is one of my games."; $("goal").hidden = false; chord(392, 523, 659, 784, 1046); }
    if (done && !calm && Math.random() < dt * 2.2) burst(X(5) + 14 + Math.random() * 16, 7 + Math.random() * 4, -5, GAMES[Math.floor(Math.random() * GAMES.length)], 34);
    dots.forEach((d, i) => { const p = clamp((me.x - X(i)) / (i === 5 ? 21 : LEN)); if (Math.abs((d._p || 0) - p) > .004) { d._p = p; d.style.setProperty("--p", p.toFixed(3)); } });
    party.forEach((v, i) => pop[i] += (v - pop[i]) * (1 - Math.exp(-dt * 6)));
    if (press) played = calm ? 1 : Math.min(1, played + dt * .42);
    keys.forEach(k => { const o = !me.air && me.x > k.x0 && me.x < k.x1 && Math.abs(me.y - k.y) < .3; k.down += ((o ? .28 : 0) - k.down) * (1 - Math.exp(-dt * 16)); k.y = k.base - k.down; });
    if (!press && !me.air && Math.abs(me.x - PLAY) < 1.25) hitPlay();
    steps.forEach(s => s.lit = Math.max(0, s.lit - dt * .12)); bubbles.forEach(b => { if (!b.pop && !me.air && me.y < .4 && Math.abs(b.x - me.x) < .34 && Math.abs(b.z) < .62) { b.pop = 1; note(b.gold ? 880 : 180 + Math.random() * 160, b.gold ? .6 : .05, b.gold ? "triangle" : "square", b.gold ? .06 : .018); if (b.gold) { burst(b.x, .4, b.z, "#ffc21f", 30); toast("You found the golden bubble"); } } });
    for (const s of sparks) { s.t -= dt * 1.1; s.vy -= 9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; } while (sparks.length && sparks[0].t <= 0) sparks.shift(); flash = Math.max(0, flash - dt * 2);
    const show6 = done && level === 5 && me.x > X(5) + 17; cam.far += ((show6 ? 1 : 0) - cam.far) * (1 - Math.exp(-dt * 1.6)); const tx = show6 ? X(5) + 20.6 : me.x + (going ? me.face * 1.5 : -1.2), ty = Math.max(me.y, -.5) * .85; cam.x += (tx - cam.x) * (1 - Math.exp(-dt * 3.2)); cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 3));
  }
  let lastKey = null;
  function land(p, standing) { if (p.x && p !== lastKey) { lastKey = p; note(300 + p.x * 22, .09, "square", .02); } else if (!p.x) lastKey = null; if (p.node !== undefined) { if (steps[p.node].lit < .5) { note(330 * [1, 1.2, 1.5, 1.8, 2][p.node], .5, "sine", .06); } steps[p.node].lit = 1; } }
  function hitPlay() { press = 1; toast("Play"); chord(523, 659, 784, 1046); }

  /* ---------- People and machines ---------- */
  function person(B, o) { // B: where the feet are. o: colours, walk phase, speed 0..1, air
    const sw = Math.sin(o.walk) * o.run * .85, up = Math.abs(Math.cos(o.walk)) * o.run * .06, at = (x, y, z, rz = 0, rx = 0, ry = 0) => mul(B, M(x, y + up, z, rx, ry, rz)), b = (m, x, y, z, sx, sy, sz, c, e) => put(BOX, mul(m, M(x, y, z)), sx, sy, sz, c, e);
    b(at(0, 0, 0), 0, .94, 0, .36, .6, .5, o.shirt); b(at(0, 0, 0), .02, .68, 0, .37, .12, .51, o.shirt);
    const hd = at(0, 1.27, 0, o.run * -.05 + (o.nod || 0)); b(hd, 0, .22, 0, .42, .42, .42, o.skin); b(hd, -.02, .46, 0, .48, .14, .48, o.hair); b(hd, -.2, .3, 0, .12, .34, .47, o.hair); b(hd, .19, .41, 0, .08, .08, .46, o.hair); [-.1, .1].forEach(z => b(hd, .215, .22, z, .03, .085, .06, "#1a1210"));
    [-1, 1].forEach(s => { const arm = at(0, 1.17, s * .31, o.air ? 2.5 : o.wave && s > 0 ? 2.6 + Math.sin(time * 9) * .3 : sw * s, s * -.08); b(arm, 0, -.22, 0, .16, .46, .16, o.shirt); put(BALL, mul(arm, M(0, -.5, 0)), .17, .17, .17, o.skin); const leg = at(0, .62, s * .13, o.air ? s * .5 : -sw * s); b(leg, 0, -.24, 0, .19, .5, .19, o.legs); b(leg, .05, -.55, 0, .31, .13, .2, o.shoes); });
    return at;
  }
  function actors() {
    const run = clamp(Math.abs(me.vx) / 6), s = me.squash, B = mul(M(me.x, me.y + me.dy, 0, 0, -me.yaw, 0), [1 + s * .5, 0, 0, 0, 1 - s, 0, 0, 0, 1 + s * .5, 0, 0, 0]);
    const at = person(B, { walk: me.walk, run, air: me.air, shirt: "#ff3b22", skin: "#e8b08c", hair: "#2a1a14", legs: "#28324a", shoes: "#f6f1ea", wave: !going || done && run < .1 });
    if (pop[0] > .02) { const p = pop[0]; put(BOX, at(-.31, .98, 0), .2 * p, .5 * p, .42 * p, "#1f3a34"); put(BOX, at(-.42, 1, 0), .03, .3 * p, .34 * p, "#35ffa0", 1.6); }
    if (pop[5] > .02) put(BOX, at(-.3, .78, 0, -.35 - run * .7 + Math.sin(time * 7) * .06), .05, 1.05 * pop[5], .62, "#ffc21f");
    // the robot, later able to think and fly
    const tr = trail[clamp(Math.round(13), 0, 89)], smart = pop[2]; if (pop[1] > .02) { const p = pop[1], fy = tr.y + smart * (1.15 + Math.sin(time * 2.4) * .12), R = mul(M(tr.x, fy, .55 * (1 - smart * .4), 0, me.x > tr.x ? -.45 : .45 - Math.PI, 0), [p, 0, 0, 0, p, 0, 0, 0, p, 0, 0, 0]), b = (g, x, y, z, a, h, d, c, e, rx = 0, rz = 0) => put(g, mul(R, M(x, y, z, rx, 0, rz)), a, h, d, c, e);
      b(BOX, 0, .42, 0, .5, .38, .44, "#f4f0e6"); b(BOX, .02, .78, 0, .4, .3, .38, "#f4f0e6"); b(BOX, .21, .78, 0, .03, .19, .3, "#12181c"); [-.08, .08].forEach(z => b(BALL, .23, .79, z, .06, .1, .08, smart > .5 ? "#ff6bf0" : "#58e0ff", 4)); b(CYL, 0, 1.02, 0, .03, .2, .03, "#8a8f96"); b(BALL, 0, 1.14, 0, .1, .1, .1, "#ffc93c", 3);
      if (smart < .7) [-.26, .26].forEach(z => { b(CYL, .15, .15, z, .3, .1, .3, "#2b2f34", 0, Math.PI / 2); b(CYL, -.17, .15, z, .3, .1, .3, "#2b2f34", 0, Math.PI / 2); });
      if (smart > .05) { b(CONE, 0, .1, 0, .3 * smart, .26, .3 * smart, "#7be8ff", 3, Math.PI); for (let i = 0; i < 6; i++) { const a = time * 1.6 + i * 1.047; b(BALL, Math.cos(a) * .55, .86 + Math.sin(a * 2) * .08, Math.sin(a) * .55, .09 * smart, .09 * smart, .09 * smart, i % 2 ? "#ff6bf0" : "#7be8ff", 4); } } }
    // the class
    [["#2d7be0", "#f0c39e", "#5b3a22"], ["#ffc21f", "#8d5a3c", "#17100e"], ["#2fae5c", "#f5cfae", "#c9822f"]].forEach(([shirt, skin, hair], i) => { const o = { shirt, skin, hair, legs: "#3b4252", shoes: "#f2f2f2", run: 0, walk: 0 }, joined = pop[3], seat = [X(3) + 24 + i * 2, 0, -3.1];
      if (!party[3]) { if (Math.abs(me.x - seat[0]) < 34) person(mul(M(...seat, 0, me.x > seat[0] - 5 && press ? -Math.PI / 2 : -Math.PI / 2, 0), [.74, 0, 0, 0, .74, 0, 0, 0, .74, 0, 0, 0]), { ...o, wave: press && Math.abs(me.x - seat[0]) < 3 }); }
      else { const n = 24 + i * 10, t = trail[n], u = trail[n + 2], sp = clamp(Math.abs(me.vx) / 6), z = mix(-3, -.55 + i * .5, joined), k = .74; person(mul(M(mix(X(3) + 24 + i * 2, t.x, joined), t.y, z, 0, me.face > 0 ? -.4 : .4 - Math.PI, 0), [k, 0, 0, 0, k, 0, 0, 0, k, 0, 0, 0]), { ...o, run: sp, walk: me.walk * 1.3 + i * 2, air: Math.abs(t.y - u.y) > .1 && t.y > .1, wave: done && sp < .1 }); } });
    if (pop[4] > .02) GAMES.forEach((c, i) => { const a = time * .9 + i * Math.PI * 2 / GAMES.length; put(BOX, M(me.x + Math.cos(a) * 1.25, me.y + 1.9 + Math.sin(time * 1.7 + i) * .12, Math.sin(a) * 1.25, .4, time + i, .5), .2 * pop[4], .2 * pop[4], .2 * pop[4], c, 1.2); });
  }
  function props() {
    const near = (x, r = 30) => Math.abs(cam.x - x) < r;
    if (near(15, 45)) { keys.forEach((k, i) => { put(BOX, M(k.x, k.y / 2 - .1, 0), 1.72, k.y + .2, 2.3, "#1b2b26"); put(BOX, M(k.x, k.y - .05, 0), 1.6, .12, 2.1, k.down > .1 ? "#35ffa0" : "#dfe9e2", k.down * 3); put(BOX, M(k.x, k.y + .02, .2), .5, .03, .14, "#0d1613"); if (i % 2) put(BOX, M(k.x, k.y + .02, .2), .14, .031, .5, "#0d1613"); });
      for (let i = 0; i < 26; i++) { const x = -8 + i * 1.7, y = (rnd(i) * 9 + time * (.3 + rnd(i + 5) * .5)) % 9, z = -3.2 - rnd(i + 8) * 1.6, e = 1.6 * Math.sin(y / 9 * Math.PI); if (i % 2) put(BOX, M(x, y, z), .08, .34, .06, "#35ffa0", e); else { [-.11, .11].forEach(d => put(BOX, M(x + d, y, z), .06, .34, .06, "#35ffa0", e)); [-.15, .15].forEach(d => put(BOX, M(x, y + d, z), .2, .06, .06, "#35ffa0", e)); } } }
    if (near(X(1) + 17, 40)) { const x = X(1); [[4, 4.6, 2.6, 1, "#2d7be0"], [6.3, 6.1, 1.7, -1.53, "#ffc21f"], [27, 4.4, 3, .8, "#e8432e"], [29.7, 5.9, 1.8, -1.33, "#f4f0e6"], [18, 6.4, 2, 1, "#2fae5c"]].forEach(([a, y, r, v, c]) => { put(CYL, M(x + a, y, -6.2, Math.PI / 2), r * .82, .3, r * .82, c); put(CYL, M(x + a, y, -6.05, Math.PI / 2), r * .25, .4, r * .25, "#5a5f66"); for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283 + time * v * .7; put(BOX, M(x + a + Math.cos(t) * r * .45, y + Math.sin(t) * r * .45, -6.2, 0, 0, t), r * .16, r * .11, .28, c); } });
      // two bones that always reach the platform
      const bx = x + 12.2, bz = -2.6, by = .7, tx = x + 15.8, ty = lift.y - .25, tz = -.6, d = [tx - bx, ty - by, tz - bz], L = Math.hypot(...d), a = 3.1, h = Math.sqrt(Math.max(.05, a * a - L * L / 4)), mid = [bx + d[0] / 2 - .5 * h * .6, by + d[1] / 2 + h * .95, bz + d[2] / 2 - .3 * h]; put(CYL, M(bx, .35, bz), 1.6, .7, 1.6, "#2b2f34"); put(BALL, M(bx, by, bz), .8, .8, .8, "#ff8a1f"); [[[bx, by, bz], mid, .36], [mid, [tx, ty, tz], .28]].forEach(([p, q, r]) => put(CYL, ...rod(p, q, r), "#ff8a1f")); put(BALL, M(...mid), .55, .55, .55, "#2b2f34"); put(BALL, M(tx, ty, tz), .42, .42, .42, "#2b2f34"); put(BOX, M(x + 15.8, lift.y - .1, 0), 2.8, .2, 2.4, "#f4f0e6"); put(BOX, M(x + 15.8, lift.y - .1, 1.22), 2.6, .08, .04, "#ffc93c", 2);
      for (let i = 0; i < 3; i++) { const t = time * .5 + i * 2.1, rx = x + 7 + i * 9 + Math.cos(t) * 1.5, rz = -3 + Math.sin(t) * .55; put(BOX, M(rx, .3, rz, 0, -t - 1.57), .7, .3, .5, ["#e8432e", "#2d7be0", "#2fae5c"][i]); put(BOX, M(rx, .55, rz, 0, -t - 1.57), .3, .22, .34, "#f4f0e6"); [-.24, .24].forEach(o => put(CYL, M(rx - Math.sin(t) * 0, .16, rz + o, Math.PI / 2), .32, .1, .32, "#22262b")); } }
    if (near(X(2) + 17, 40)) { const pulse = L => steps[L].lit; wires.forEach(([p, q, L, o]) => { const e = pulse(L); put(CYL, ...rod(p, q, .035), "#7a5cff", .35 + e * 1.1); const t = (time * .35 + o) % 1; put(BALL, M(...p.map((v, i) => mix(v, q[i], t))), .13, .13, .13, e > .1 ? "#ff9df6" : "#8fdcff", 3 + e * 3); });
      net.forEach((l, L) => l.forEach((p, i) => { if (i) put(BALL, M(...p), .62, .62, .62, steps[L].lit > .1 ? "#ff6bf0" : "#7a5cff", .5 + steps[L].lit * 1.6); })); steps.forEach(s => { put(CYL, M(s.x, s.y - .14, 0), 2.7, .28, 2.7, "#3b2a86"); put(CYL, M(s.x, s.y - .01, 0), 2.3, .05, 2.3, s.lit > .1 ? "#ff6bf0" : "#8f7bff", .5 + s.lit * 1.8); put(BALL, M(s.x, s.y - .5, 0), 1.5, 1, 1.5, "#5b3fd0", .3 + s.lit); }); }
    if (near(PLAY, 45)) { const y = press ? .32 : .46; put(BOX, M(PLAY, y, 0), 2.5, .24, 2.2, press ? "#2f8fff" : "#5b6168", press ? 1.4 : 0); for (let i = 0; i < 6; i++) put(BOX, M(PLAY - .42 + i * .17, y + .14, 0), .16, .06, 1.05 * (1 - i / 6), "#ffffff", press ? 2 : .5);
      const gx = X(3) + 5, gy = 1.6 + Math.sin(time) * .15; put(BOX, M(gx, gy, -2.2, 0, press ? time * .8 : .5), 1.5, 1.5, 1.5, "#ff9d4d", 0, 4); [["#ff4d4d", [1, 0, 0]], ["#66e05a", [0, 1, 0]], ["#4d8dff", [0, 0, 1]]].forEach(([c, v]) => { const p = [gx, gy, -2.2], q = p.map((n, i) => n + v[i] * 2.1); put(CYL, ...rod(p, q, .09), c, 1.2); const t = rod(q, q.map((n, i) => n + v[i] * .45), .32); put(CONE, ...t, c, 1.2); }); }
    if (near(X(4) + 17, 40)) { const x = X(4); // Mechanis gears, the walking giant of Convergence, bubble wrap
      [[2.4, 2.2, 2.6, 1], [4.3, 3.5, 1.7, -1.53], [1.1, 4, 1.4, -1.86]].forEach(([a, y, r, v]) => { put(CYL, M(x + a, y, -3.6, Math.PI / 2), r * .84, .28, r * .84, "#a8672a"); put(CYL, M(x + a, y, -3.42, Math.PI / 2), r * .3, .2, r * .3, "#ff2a18", 2.4); for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283 + time * v * .6; put(BOX, M(x + a + Math.cos(t) * r * .46, y + Math.sin(t) * r * .46, -3.6, 0, 0, t), r * .15, r * .1, .27, "#c8842f"); } });
      const wx = x + 20 + Math.sin(time * .25) * 1.6, wy = 6.4 + Math.sin(time * 1.1) * .15; put(BALL, M(wx, wy, -9), 4.4, .9, 3, "#5a4468"); put(BALL, M(wx, wy + .3, -9), 2, .9, 1.6, "#5a4468"); put(CYL, M(wx + .4, wy + 1.3, -9), .08, 1.6, .08, "#5a4468"); [-1, 1].forEach((s, i) => [-1, 1].forEach((u, j) => { const ph = time * 1.1 + i * 3.14 + j * 1.6, f = [wx + s * 1.9 + Math.sin(ph) * .5, Math.max(0, Math.cos(ph)) * .6, -9 + u * 1.2], kn = [wx + s * 2.3, 3.5, -9 + u * 1.4]; put(CYL, ...rod([wx + s * 1.1, wy, -9 + u * .7], kn, .2), "#5a4468"); put(CYL, ...rod(kn, f, .14), "#5a4468"); put(BALL, M(...kn), .36, .36, .36, "#5a4468"); }));
      bubbles.forEach(b => put(BALL, M(b.x, .06, b.z), .44, b.pop ? .05 : .4, .44, b.gold ? "#ffc21f" : b.pop ? "#5f78b8" : "#b9ccff", b.gold ? .9 : 0)); }
    if (near(X(5) + 20, 45)) { const x = X(5) + 27.6; put(CYL, M(x, 6, -1.6), .14, 5.6, .14, "#e8d9c8"); for (let i = 0; i < 12; i++) put(BOX, M(x + .16 + i * .2, 8 + Math.sin(time * 4 - i * .55) * .035 * i, -1.6 + Math.cos(time * 4 - i * .55) * .02 * i), .21, 1.35, .05, i > 3 && i < 8 ? "#ffffff" : "#ff3b22", .15); }
    tokens.forEach((t, n) => { if (t.got || !near(t.x, 24)) return; const y = t.y + Math.sin(time * 2 + n) * .1; put(BOX, M(t.x, y, 0, .6, time * 1.5 + n, .78), .42, .42, .42, LEVELS[t.i].accent, 2.2); });
    sparks.forEach(s => { if (s.t > 0) { const r = .13 * s.t + .02; put(BOX, M(s.x, s.y, s.z, s.t * 6, s.t * 9), r, r, r, s.c, 3); } });
  }

  /* ---------- One frame ---------- */
  const zone = { fog: [0, 0, 0], sky: [0, 0, 0], sun: [0, 0, 0], amb: [0, 0, 0] };
  function weather() {
    const f = clamp(cam.x / LEN - .5, 0, 5), i = Math.min(4, Math.floor(f)), t = smooth((f - i - .5) * 4.2 + .5); // colours turn over around each gate
    const pick = (l, k) => { let c = col(LEVELS[l][k]); if (l === 3 && played) { const real = col({ fog: "#8cc4e6", sky: "#1f78cf", sun: "#ffe9bd", amb: "#5f86b0" }[k]); c = c.map((v, n) => mix(v, real[n], smooth(played * 1.5))); } return c.map(v => v * (k === "sun" ? LEVELS[l].power : k === "amb" ? 1.15 : 1)); };
    for (const k in zone) { const a = pick(i, k), b = pick(i + 1, k); zone[k] = a.map((v, n) => mix(v, b[n], t)); } return mix([1, 0, 1, 0, .25, 0][i], [1, 0, 1, 0, .25, 0][i + 1], t);
  }
  function draw() {
    size(); const asp = W / H, tall = asp < .9, stars = weather(); moving.forEach(m => m.n = 0); actors(); props();
    const back = (tall ? 14.5 : 12.6) + cam.far * (tall ? 13 : 5), sx = cam.px * .8, eye = [cam.x - 1.4 + sx, cam.y + (tall ? 4.6 : 3.9) + cam.py * .5, back], aim = [cam.x + .5, cam.y + (tall ? .35 : 1.15), 0], fv = 1 / Math.tan((tall ? 50 : 36) * Math.PI / 360), n = .5, f = 90;
    const V = mul4([fv / asp, 0, 0, 0, 0, fv, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0], look(eye, aim)), sun = unit([-.45, .95, .62]), c = [cam.x, 1, -3], L = mul4([1 / 19, 0, 0, 0, 0, 1 / 15, 0, 0, 0, 0, -1 / 30, 0, 0, 0, -1, 1], look(c.map((v, i) => v + sun[i] * 30), c));
    geo.forEach((g, i) => { const a = packed[i], cnt = a.length / F, w = wide[i], lo = cam.x - 27 - w, hi = cam.x + 27 + w; let s = 0, e = cnt; while (s < cnt && a[s * F] < lo) s++; e = s; while (e < cnt && a[e * F] < hi) e++; const m = moving[i]; g.n = Math.min(3600, e - s + m.n); gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); gl.bufferData(gl.ARRAY_BUFFER, F * 4 * 3600, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a.subarray(s * F, e * F)); if (m.n) gl.bufferSubData(gl.ARRAY_BUFFER, (e - s) * F * 4, m.a.subarray(0, m.n * F)); });
    const all = () => geo.forEach(g => { gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, g.count, g.n); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, 1536, 1536); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.s.p); gl.uniformMatrix4fv(P.s.u.L, false, L); gl.uniform1i(P.s.u.sh, 1); all();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, shT);
    let u = P.w.u; gl.useProgram(P.w.p); gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.L, false, L); gl.uniform1i(u.sh, 0); gl.uniform1i(u.D, 0); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.sunC, zone.sun); gl.uniform3fv(u.amb, zone.amb); gl.uniform3fv(u.fog, zone.fog); gl.uniform1f(u.T, time); gl.uniform1f(u.playR, press ? 1 + played * 75 : 0); gl.uniform1f(u.den, .048);
    const acc = col(LEVELS[level].accent); gl.uniform4fv(u.lamp, [me.x + .6, me.y + 1.6, 1.8, 1.6, X(4) + 7.2, 3, -2.8, 7, X(4) + 16.6, 1.6, -1.2, 5]); gl.uniform3fv(u.lampC, [...acc.map(v => v * .5 + .5), 1, .85, .45, 1, .42, .12]); all();
    u = P.k.u; gl.useProgram(P.k.p); gl.bindVertexArray(tri); gl.uniform3fv(u.fog, zone.fog); gl.uniform3fv(u.sky, zone.sky); gl.uniform3fv(u.sunC, zone.sun); gl.uniform1f(u.asp, asp); gl.uniform1f(u.T, time); gl.uniform1f(u.stars, stars); gl.uniform1f(u.off, cam.x * .012); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbM); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbR); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W0, H0); u = P.p.u; gl.useProgram(P.p.p); gl.uniform1i(u.t, 0); gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, time % 10); gl.uniform1f(u.flash, flash); gl.drawArrays(gl.TRIANGLES, 0, 3); game.frames++;
  }
  function wake() { if (!raf && ready && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; if (!ready || !seen) return; const real = now - last, dt = Math.min(.05, real / 1000); last = now;
    if (real < 200) { slow = real > 26 ? slow + 1 : Math.max(0, slow - .5); if (slow > 30 && qual > .45) { qual *= .82; slow = 0; } }
    const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) step(dt / n); draw(); raf = requestAnimationFrame(frame);
  }
  const game = window.CreatorGame = { me, frames: 0, jumpTo, step, jump, plats, tokens, info: () => ({ W, H, qual, n: geo.map(g => g.n), level, party: [...party], got: tokens.filter(t => t.got).length, done, played }), input };

  /* ---------- Controls ---------- */
  const hot = e => seen && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && scrollY < innerHeight * .6;
  addEventListener("keydown", e => { if (!ready || !hot(e)) return; const k = e.key.toLowerCase(), b = /^(A|BUTTON)$/.test(e.target.tagName); if (k === "arrowleft" || k === "a") input.l = 1; else if (k === "arrowright" || k === "d") input.r = 1; else if ((k === " " && !b) || k === "arrowup" || k === "w") { if (!e.repeat) jump(); } else return; e.preventDefault(); wake(); });
  addEventListener("keyup", e => { const k = e.key.toLowerCase(); if (k === "arrowleft" || k === "a") input.l = 0; if (k === "arrowright" || k === "d") input.r = 0; });
  addEventListener("blur", () => { input.l = input.r = input.pad = 0; });
  $("pad").querySelectorAll("button").forEach(b => { const k = +b.dataset.k; b.addEventListener("pointerdown", e => { e.preventDefault(); if (k) { input.pad = k; start(); } else jump(); }); if (k) ["pointerup", "pointercancel", "pointerleave"].forEach(n => b.addEventListener(n, () => { if (input.pad === k) input.pad = 0; })); b.addEventListener("contextmenu", e => e.preventDefault()); b.addEventListener("click", e => { if (e.detail) return; if (k) { goal = clamp(me.x + k * 4, -3, END); start(); } else jump(); }); });
  let down = null; canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) return; const r = canvas.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width * 2 - 1, tall = r.width / r.height < .9; goal = clamp(cam.x + .3 + nx * Math.tan((tall ? 25 : 18) * Math.PI / 180) * (tall ? 14.5 : 12.6) * r.width / r.height, -3, END); if ((e.clientY - r.top) / r.height < .4) jump(); start(); });
  quest.addEventListener("pointermove", e => { if (e.pointerType === "touch" || calmQ.matches) return; cam.px = e.clientX / innerWidth * 2 - 1; cam.py = 1 - e.clientY / innerHeight * 2; });

  show(0);
  try { init(); ready = true; new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (!seen) input.l = input.r = input.pad = 0; wake(); }).observe(canvas); canvas.addEventListener("webglcontextlost", () => { ready = false; quest.classList.add("nogl"); }); wake(); }
  catch (e) { console.info("Creator world: " + e.message); game.error = e.message; quest.classList.add("nogl"); canvas.remove(); $("now").innerHTML = '<p class="quest-t">Your browser can\'t show the 3D road, so here it is in writing.</p>'; }
})();
