/* The playable story: a small 3D world, written directly in WebGL2 (no libraries).
   Everything you may want to change is in LEVELS: names, texts, skills and colours. */
(function () {
  const $ = id => document.getElementById(id), calmQ = matchMedia("(prefers-reduced-motion: reduce)"), canvas = $("world"), quest = $("quest");
  const LEN = 34; // length of one level
  const LEVELS = [
    { map: "School", city: 0, title: "School years", text: "I grew up in Kozani, under the clock tower everybody calls Mamatsios.", skills: ["Curiosity", "Homework", "Good friends"], gain: "You packed your school bag", accent: "#ffd23f", fog: "#7fb0d2", sky: "#1f6fb8", sun: "#ffe6b8", amb: "#6f87ab", floor: "#8f7a5e", power: 1.25 },
    { map: "Basketball", city: 0, title: "Basketball, A.E. Kozanis", text: "I played from 7 to 18. It taught me to practise, to lose, and to come back. Jump near the hoop to shoot.", skills: ["Teamwork", "Discipline", "Jump shot"], gain: "The ball is yours now", accent: "#ff8a2b", fog: "#f0a468", sky: "#5566b0", sun: "#ffd9a0", amb: "#94789a", floor: "#b8622f", power: 1.6 },
    { map: "Guitar", city: 0, title: "Electric guitar", text: "Self-taught, loud, and then on stage with my metal band, Beyond Structure.", skills: ["Riffs", "Timing", "Stage nerve"], gain: "You packed your guitar", accent: "#ff3346", fog: "#4a0f1f", sky: "#0d0610", sun: "#ffb0a0", amb: "#7a4458", floor: "#1f1a22", power: 1.3 },
    { map: "Informatics", city: 1, title: "Applied Informatics, BSc", text: "Where the code started. I learned how software is built, and that I liked building it.", skills: ["Programming", "Algorithms", "Databases"], gain: "You gained a laptop", accent: "#35ffa0", fog: "#0a3a2d", sky: "#03110d", sun: "#7dffc4", amb: "#2b7a62", floor: "#0b2019", power: 1.1 },
    { map: "Robotics", city: 1, title: "Educational Robotics", text: "I taught with robots made of motors, sensors and plenty of trial and error.", skills: ["Sensors", "Motors", "Teaching"], gain: "A robot joined your party", accent: "#ffc93c", fog: "#f7c68a", sky: "#57b7e8", sun: "#fff0cf", amb: "#8a97bb", floor: "#a88d68", power: 1.35 },
    { map: "Unity", city: 1, title: "Unity Instructor", text: "I teach people to make their first game, and then a better one. Press Play.", skills: ["C#", "Level design", "Patience"], gain: "Your students follow you", accent: "#6fd0ff", fog: "#8f959c", sky: "#6d747c", sun: "#ffffff", amb: "#8a9099", floor: "#74797f", power: 1.5 },
    { map: "AI", city: 1, title: "Artificial Intelligence, MSc", text: "A master's in making machines learn. It still decides how my monsters think.", skills: ["Machine learning", "Neural networks", "Research"], gain: "Your robot can think now", accent: "#ff6bf0", fog: "#2a1268", sky: "#080320", sun: "#a98bff", amb: "#5a3fb0", floor: "#1b0f45", power: 1.2 },
    { map: "Game dev", city: 1, title: "Game Developer", text: "Mechanis Obscura and its two Hellenic Game Awards, then horror, archery under an angry sun, cards, board games and bubble wrap.", skills: ["Atmosphere", "Game feel", "Finishing things"], gain: "Eight games follow you now", accent: "#ffb347", fog: "#e07a45", sky: "#3a1d55", sun: "#ffc58a", amb: "#7a5a90", floor: "#4a2c33", power: 2 },
    { map: "NBS", city: 1, title: "Founder of NoBudgetStudios", text: "My own studio. Eight games in the making and a name that keeps it honest.", skills: ["Courage", "Coffee", "Zero budget"], gain: "Journey complete", accent: "#ff5a40", fog: "#ff8a5c", sky: "#7a1a2c", sun: "#ffe0b8", amb: "#a5566a", floor: "#2a1512", power: 2.2 }
  ];
  const [SCH, HOOPS, GTR, CS, ROB, UNI, AI, DEV, NBS] = LEVELS.keys(), N = LEVELS.length, END = LEN * N - 6;
  const CITIES = [["Kozani", "School, basketball and a metal band"], ["Thessaloniki", "Studies, robots, games and a studio"]];

  /* ---------- Page text ---------- */
  const map = $("map"), dots = LEVELS.map((l, i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.textContent = l.map; b.style.setProperty("--c", l.accent); b.setAttribute("aria-label", `Level ${i + 1}: ${l.title}`); b.addEventListener("click", () => jumpTo(i)); li.append(b); map.append(li); return b; });
  document.querySelectorAll("#log .log-list li").forEach((li, i) => li.style.setProperty("--c", LEVELS[i].accent));
  let shown = -1, toastT = 0;
  function show(i) { if (i === shown) return; shown = i; const l = LEVELS[i]; $("lv").textContent = `Level ${i + 1} of ${N}`; $("lvTitle").textContent = l.title; $("lvText").textContent = l.text; quest.style.setProperty("--lv", l.accent); dots.forEach((d, k) => k === i ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")); skillText(); if (going) arrive(); }
  function skillText() { const l = LEVELS[shown], have = l.skills.filter((_, k) => tokens[shown * 3 + k] && tokens[shown * 3 + k].got); $("skills").innerHTML = have.length ? `<b>${have.length} of 3 skills</b> ${have.join(", ")}` : "<b>3 skills</b> hidden in this level"; }
  function toast(t) { const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }

  let city = -1, cityT = 0;
  function arrive() { window.NBS.count?.(`cv-game-level-${shown + 1}`, LEVELS[shown].title); const c = LEVELS[shown].city; [...$("cities").children].forEach((e, i) => e.classList.toggle("on", i === c)); if (c === city) return; city = c; const e = $("city"); e.innerHTML = `<b>${CITIES[c][0]}</b> ${CITIES[c][1]}`; e.classList.add("on"); clearTimeout(cityT); cityT = setTimeout(() => e.classList.remove("on"), 3400); }

  /* ---------- Sound ---------- */
  let ac = null, loud = true;
  function note(f, d = .12, type = "triangle", v = .05, wait = 0) { if (!loud) return; try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) {} }
  const chord = (...n) => n.forEach((f, i) => note(f, .4, "triangle", .05, i * .09));
  const bell = () => [0, 1.1].forEach(w => [[196, .06], [392, .035], [523, .02], [784, .012]].forEach(([f, v]) => note(f, 2.2, "sine", v, w)));
  const riff = f => [1, 1.5, 2].forEach(k => note(f * k, .5, "sawtooth", .028));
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
  function put(g, m, sx, sy, sz, c, e = 0, k = 0) { const d = moving[g]; if (d.n >= 900) return; write(d.a, d.n++ * F, m, sx, sy, sz, col(c), e || spot, k); }
  let spot = 0; // stage light: a little glow on everything drawn while it is on
  function fix(g, x, y, z, sx, sy, sz, c, o = {}) { const a = new Float32Array(F); write(a, 0, M(x, y, z, o.rx, o.ry, o.rz), sx, sy, sz, col(c), o.e || 0, o.k || 0); still[g].push(a); }
  const rod = (p, q, r) => { const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), y = d.map(v => v / l), h = Math.abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0]; let x = [y[1] * h[2] - y[2] * h[1], y[2] * h[0] - y[0] * h[2], y[0] * h[1] - y[1] * h[0]]; const n = Math.hypot(...x); x = x.map(v => v / n); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return [[...x, ...y, ...z, ...p.map((v, i) => (v + q[i]) / 2)], r, l, r]; };
  const plats = [], tokens = []; // solid blocks (left, right, top, thick: from the ground up unless given); skills to pick up
  const plat = (x0, x1, y, o = {}) => { const p = { x0, x1, y, rise: 0, ...o }; plats.push(p); return p; };
  const slab = (x, y, w, c, o = {}) => { fix(BOX, x, y / 2 + (o.up || 0) / 2, o.z || 0, w, y - (o.up || 0), o.d || 2.6, c, o); plat(x - w / 2, x + w / 2, y, o.up ? { thick: y - o.up } : {}); };
  const FONT = { " ": "", ".": "0000000000000000000000100", A: "0111010001111111000110001", B: "1111010001111101000111110", C: "0111110000100001000001111", G: "0111110000101111000101111", I: "1111100100001000010011111", M: "1000111011101011000110001", N: "1000111001101011001110001", O: "0111010001100011000101110", R: "1111010001111101001010001", S: "0111110000011100000111110", T: "1111100100001000010000100", U: "1000110001100011000101110", Y: "1000101010001000010000100", E: "1111110000111101000011111", D: "1111010001100011000111110", H: "1000110001111111000110001", K: "1000110010111001001010001", L: "1000010000100001000011111", Z: "1111100010001000100011111" };
  function word(t, x, y, z, s, c, o = {}) { [...t].forEach((ch, i) => [...FONT[ch]].forEach((b, n) => { if (b === "1") fix(BOX, x + (i * 6 + n % 5) * s, y + (4.5 - Math.floor(n / 5)) * s, z, s * .97, s * .97, s, c, o); })); }

  /* ---------- The levels ---------- */
  const X = i => i * LEN;
  LEVELS.forEach((l, i) => { // the road itself
    const x = X(i), k = i === CS || i === AI ? 3 : i === UNI ? 4 : 0;
    if (i === AI) { fix(BOX, x + 2.5, -1, 0, 5, 2, 7, l.floor, { k }); fix(BOX, x + 30.5, -1, 0, 7, 2, 7, l.floor, { k }); plat(x, x + 5, 0); plat(x + 27, x + 34, 0); }
    else { fix(BOX, x + 17 - (i ? 0 : 8) + (i === NBS ? 15 : 0), -1, i === UNI || i === SCH ? -6 : i === HOOPS ? -.75 : 0, LEN + (i ? 0 : 16) + (i === NBS ? 30 : 0), 2, i === UNI ? 26 : i === SCH ? 26 : i === HOOPS ? 8.5 : 7, l.floor, { k }); plat(x - (i ? 0 : 16), x + 34, 0); }
    // the gate to the next level
    const gx = x + LEN - 1.2; if (i < N - 1) { [-2.5, 2.5].forEach(z => { fix(BOX, gx, 2, z, .5, 4, .5, "#1c1a1f"); fix(BOX, gx - .27, 2, z, .06, 3.6, .16, l.accent, { e: 2.4 }); }); fix(BOX, gx, 4.2, 0, .6, .5, 5.8, "#1c1a1f"); fix(BOX, gx - .32, 4.2, 0, .06, .18, 5, l.accent, { e: 2.4 }); }
  });
  const token = (i, dx, y) => tokens.push({ x: X(i) + dx, y, i, got: false, t: 0 });

  // Kozani 1. School: the square under the clock tower
  const tree = (x, z, s, c = "#5f9a45", o = {}) => { fix(CYL, x, .8 * s, z, .26 * s, 1.6 * s, .26 * s, "#6b4a31", o); [[0, 2.3, 0, 1.9], [-.55, 1.9, .2, 1.3], [.6, 2, -.1, 1.4]].forEach(([a, b, d, r]) => fix(BALL, x + a * s, b * s, z + d * s, r * s, r * .9 * s, r * s, c, o)); };
  (function () {
    for (let n = 0; n < 24; n++) fix(BOX, -14 + n * 2, .012, 0, .05, .03, 6.9, "#a8957a"); [-1.6, 1.6].forEach(z => fix(BOX, 9, .012, z, 50, .03, .05, "#a8957a"));
    // the town hall beside the tower
    fix(BOX, 1.6, 1.7, -12.5, 6.4, 3.4, 3, "#e6c878"); fix(BOX, 1.6, 3.5, -12.5, 6.8, .22, 3.4, "#f4ead2"); fix(BOX, 1.6, 3.8, -12.5, 6, .4, 2.6, "#b4573d"); for (let n = 0; n < 6; n++) fix(CYL, -.4 + n * .8, 1, -10.6, .22, 2, .22, "#f4ead2"); fix(BOX, 1.6, 2.1, -10.7, 4.7, .22, .7, "#f4ead2"); for (let n = 0; n < 5; n++) fix(BOX, -.8 + n * 1.2, 2.75, -10.98, .5, .7, .05, "#6d5a48");
    [[-4, -7, 1.1], [4.6, -7.4, .9], [12.6, -6.4, .85], [30.4, -6.2, 1.1]].forEach(([a, z, s], i) => tree(a, z, s, i % 2 ? "#7bab4c" : "#5f9a45"));
    [3, 13.6].forEach(a => { fix(CYL, a, 1.3, -4, .1, 2.6, .1, "#2b2d33"); [[0, 2.95], [-.26, 2.7], [.26, 2.7]].forEach(([b, h]) => fix(BALL, a + b, h, -4, .3, .3, .3, "#fff6df", { e: .7 })); });
    // the school
    fix(BOX, 21.6, 1.9, -8.2, 11.6, 3.8, 3, "#f2e6cf"); fix(BOX, 21.6, .3, -8.1, 11.8, .6, 3.1, "#b9764f"); fix(BOX, 21.6, 3.9, -8.2, 12.2, .22, 3.6, "#b4573d"); for (let n = 0; n < 8; n++) if (n !== 3 && n !== 4) [1.35, 2.85].forEach(h => { fix(BOX, 16.7 + n * 1.4, h, -6.68, .86, .92, .06, "#ffffff"); fix(BOX, 16.7 + n * 1.4, h, -6.64, .7, .76, .06, "#5f9ccc", { e: .15 }); fix(BOX, 16.7 + n * 1.4, h, -6.6, .05, .76, .04, "#ffffff"); }); fix(BOX, 21.6, 1, -6.66, 1.6, 2, .08, "#2f5f8f"); fix(BOX, 21.6, 1, -6.6, .05, 1.9, .04, "#f2e6cf"); word("SCHOOL", 20.13, 2.4, -6.62, .085, "#2f5f8f");
    // homework you can climb: books, a pencil and a ruler
    const book = (x, y, w, h, c) => { fix(BOX, x, y + h / 2, 0, w, h, 2.2, c); fix(BOX, x + .03, y + h / 2, .06, w - .12, h - .16, 2.2, "#fbf3e0"); fix(BOX, x, y + h - .04, 0, w, .08, 2.24, c); };
    book(12, 0, 2.6, .5, "#d8432f"); book(12.1, .5, 2.3, .45, "#2f74c4"); plat(10.7, 13.3, .95); book(15.4, 0, 2.4, .6, "#2f9a5c"); book(15.3, .6, 2.3, .6, "#f0b429"); book(15.5, 1.2, 2.2, .6, "#7a4fb0"); plat(14.2, 16.6, 1.8);
    fix(BOX, 19.8, 2.72, 0, 3.8, .16, 1.3, "#f3cf6b"); for (let n = 0; n < 16; n++) fix(BOX, 18.1 + n * .23, 2.81, .5 - (n % 4 ? 0 : .06), .03, .02, n % 4 ? .2 : .34, "#4a3a20"); plat(17.9, 21.7, 2.8, { thick: .16 }); [18.3, 21.3].forEach((a, i) => { fix(CYL, a, 1.32, -.42, .2, 2.64, .2, i ? "#2f9a5c" : "#d8432f"); fix(CYL, a, .06, -.42, .5, .12, .5, "#4a3a20"); });
    fix(CYL, 24.8, .5, 0, .9, 3.6, .9, "#ffb629", { rz: Math.PI / 2 }); fix(CONE, 22.65, .5, 0, .9, .7, .9, "#f3d5a5", { rz: Math.PI / 2 }); fix(CYL, 26.75, .5, 0, .92, .3, .92, "#c9ced4", { rz: Math.PI / 2 }); fix(CYL, 27.05, .5, 0, .9, .35, .9, "#f0788a", { rz: Math.PI / 2 }); plat(22.9, 27.2, .95);
    token(SCH, 12, 2.2); token(SCH, 19.8, 4.1); token(SCH, 25, 2.3);
  })();

  // Kozani 2. Basketball: jump near the hoop and you shoot
  const HOOP = X(HOOPS) + 21.5, RIM = 3.7, shots = []; let points = 0;
  (function () {
    const x = X(HOOPS), line = (a, z, w, d) => fix(BOX, x + a, .012, z, w, .03, d, "#fff3e2");
    line(16.5, 2.9, 30, .1); line(16.5, -4.7, 30, .1); line(16.5, .58, .1, 4.64); line(2, -.9, .1, 7.7); line(31, -.9, .1, 7.7); [6, 25].forEach(a => { line(a, 0, .1, 3); }); for (let n = 0; n < 28; n++) { const t = n / 28 * 6.283; fix(BOX, x + 16.5 + Math.cos(t) * 1.7, .012, Math.sin(t) * 1.7, .1, .03, .4, "#fff3e2", { ry: -t }); }
    // the stand and its crowd
    for (let r = 0; r < 4; r++) { fix(BOX, x + 16, .35 + r * .35, -6 - r * 1.1, 27, .7 + r * .7, 1.1, r % 2 ? "#7a4a3a" : "#8a5644"); for (let n = 0; n < 22; n++) if (rnd(n * 7 + r * 31) > .3) { const a = x + 3.4 + n * 1.18 + rnd(n + r) * .3, h = .7 + r * .7; fix(BOX, a, h + .32, -6 - r * 1.1, .46, .64, .4, ["#ff7a2a", "#23212a", "#f4efe6", "#c43c22"][Math.floor(rnd(n * 3 + r) * 4)]); fix(BALL, a, h + .84, -6 - r * 1.1, .36, .4, .36, ["#e8b08c", "#d79a74", "#f0c39e"][n % 3]); fix(BOX, a, h + 1, -6.05 - r * 1.1, .38, .16, .36, ["#2a1a14", "#5b3a22", "#17100e"][(n + r) % 3]); } }
    fix(BOX, x + 16, .56, -5.2, 27, 1.12, .16, "#1f1c24"); [3.6, 17.6].forEach(a => word("A.E.KOZANIS", x + a, .16, -5.08, .16, "#ff8a3a", { e: .5 })); // boards in front of the stand
    [[HOOP, 1]].forEach(([a]) => { fix(CYL, a + 1.5, 2, -1.5, .22, 4, .22, "#33363d"); fix(BOX, a + 1.1, 3.98, -.8, .16, .16, 1.56, "#33363d"); fix(BOX, a + 1.27, 3.98, -1.5, .5, .16, .16, "#33363d"); fix(BOX, a + .95, 4.35, 0, .1, 1.5, 2.3, "#f6f4ee"); fix(BOX, a + .88, 4.1, 0, .04, .6, .8, "#e8432e"); fix(BOX, a + .87, 4.1, 0, .05, .44, .64, "#f6f4ee"); fix(BOX, a + .65, RIM, 0, .5, .07, .14, "#ff5a1f"); for (let n = 0; n < 16; n++) { const t = n / 16 * 6.283; fix(BOX, a + Math.cos(t) * .44, RIM, Math.sin(t) * .44, .07, .07, .19, "#ff5a1f", { ry: -t, e: .5 }); if (n % 2) fix(CYL, a + Math.cos(t) * .36, RIM - .34, Math.sin(t) * .36, .035, .66, .035, "#ffffff", { rz: Math.cos(t) * -.22, rx: Math.sin(t) * .22 }); } });
    // boxes for jump training
    [[8, .8, 1.7, "#23212a"], [10.4, 1.7, 1.7, "#ff7a2a"]].forEach(([a, h, w, c]) => { fix(BOX, x + a, h / 2, 0, w, h, 2, c); fix(BOX, x + a, h - .1, 1.01, w - .3, .08, .03, "#fff3e2"); plat(x + a - w / 2, x + a + w / 2, h); });
    slab(x + 27, 1.1, 3.2, "#8a5644"); token(HOOPS, 10.4, 3); token(HOOPS, 16.5, 2.3); token(HOOPS, 27, 2.5);
  })();

  // Kozani 3. Electric guitar: walk up a giant fretboard, with the band behind you
  const SHOW_BAND = false; // true brings my bandmates and their names back on stage
  const frets = [], BAND = [["Harrys", 9.3, 2.75], ["Mitsos", 12.6, 2.95], ["Polydoros", 15.6, 3.4], ["Timmy", 18.6, 2.85], ["Mike", 21.9, 3.1]]; // name, place on the stage, height of the name
  (function () {
    const x = X(GTR), RIFF = [82.4, 98, 110, 82.4, 98, 116.5, 110, 82.4, 98];
    fix(BOX, x + 15.5, .3, -7, 25, .8, 5.4, "#1d181f"); fix(BOX, x + 15.5, .68, -4.28, 25, .07, .06, "#ff2f3f", { e: 2.2 }); [3.6, 27.4].forEach(a => { fix(BOX, x + a, 3.6, -8.6, .3, 7, .3, "#3a3640"); }); fix(BOX, x + 15.5, 6.6, -8.6, 24.2, .3, .3, "#3a3640");
    fix(BOX, x + 15.5, 3.6, -9.62, 23.8, 5.9, .1, "#050405", { e: 1, k: 12 }); for (let n = 0; n < 9; n++) fix(BOX, x + 15.5, 4.72, -9.42 + n * .03, 11.6, 3.19, .01, "#ffffff", { e: n / 8, k: n < 8 ? 11 : 10 }); // the band's logo: cut-out metal letters, nine slices deep, lit from behind
    fix(BOX, x + 15.6, 1, -8.55, 3.4, .66, 1.5, "#26202a");
    [5.4, 6.9, 24.2, 25.7].forEach((a, i) => { for (let r = 0; r < 2; r++) { fix(BOX, x + a, 1.35 + r * 1.3, -7.4, 1.4, 1.26, 1, "#131114"); fix(BOX, x + a, 1.27 + r * 1.3, -6.88, 1.2, .95, .05, "#2c2830"); [-.28, .28].forEach(b => [-.22, .22].forEach(c => fix(CYL, x + a + b, 1.27 + r * 1.3 + c, -6.85, .4, .04, .4, "#18161a", { rx: Math.PI / 2 }))); } fix(BOX, x + a, 3.72, -7.3, 1.4, .4, .9, "#17141a"); fix(BOX, x + a, 3.72, -6.83, 1.2, .14, .04, "#e8c06a", { e: .5 }); });
    // drums
    fix(CYL, x + 15.6, 1.35, -7.7, 1.3, .8, 1.3, "#c4202f", { rx: Math.PI / 2 }); fix(CYL, x + 15.6, 1.35, -7.28, 1.16, .05, 1.16, "#f4ece0", { rx: Math.PI / 2 }); [[-.55, 1.98, .55], [.5, 1.98, .6], [-1.2, 1.3, .7], [1.2, 1.25, .8]].forEach(([a, h, r]) => { fix(CYL, x + 15.6 + a, h, -7.7, r, .42, r, "#c4202f"); fix(CYL, x + 15.6 + a, h + .22, -7.7, r * .96, .04, r * .96, "#f4ece0"); }); [[-1.5, 2.7], [1.5, 2.8]].forEach(([a, h]) => { fix(CYL, x + 15.6 + a, h / 2 + .3, -8, .05, h - .5, .05, "#a8a4ac"); fix(CYL, x + 15.6 + a, h, -8, 1.1, .04, 1.1, "#e9b949", { rz: a * .12, e: .2 }); });
    // my own guitar, a black Flying V: pointed headstock, neck with saw-tooth inlays, two wings
    const edge = "#e9e4ea", ink = "#0c0b0e", chrome = "#d9d4dc";
    [[.07, .2, .4, ink], [.075, .42, .05, edge], [0, .25, .5, ink]].forEach(([g, y, h, c]) => { [-1, 1].forEach(s => fix(BOX, x + 6.55, y, s * .3, 3.1 + g, h, .78 + g * 2, c, { ry: s * .1 })); fix(BOX, x + 5.02, y, 0, .8 + g, h, .8 + g, c, { ry: Math.PI / 4 }); });
    plat(x + 5, x + 7.9, .5); for (let n = 0; n < 3; n++) [-1, 1].forEach(s => { const z = s * (.5 + n * .06), a = x + 5.9 + n * .62; fix(CYL, a, .54, z * .8, .16, .12, .16, chrome); fix(CYL, a, .3, z * 1.72, .18, .34, .18, chrome, { rx: Math.PI / 2 }); });
    for (let n = 0; n < 9; n++) { const a = x + 8.6 + n * 1.35; fix(BOX, a, .28, 0, 1.36, .56, 1.5, "#1d1413"); [-1, 1].forEach(s => fix(BOX, a, .545, s * .75, 1.36, .05, .04, edge)); fix(BOX, a + .66, .58, 0, .07, .07, 1.5, chrome); if (n) for (let t = 0; t < 5; t++) fix(BOX, a - .42 + t * .19, .566, .56 - (t + 1) * .11, .2, .02, (t + 1) * .22, "#f4f0ea", { e: .25 }); frets.push(plat(a - .675, a + .675, .6, { fret: n, hz: RIFF[n] })); }
    [[.08, .29, .58, ink], [.085, .61, .06, edge], [0, .35, .7, ink]].forEach(([g, y, h, c]) => [-1, 1].forEach(s => { const t = .33, at = (l, w) => [x + 19.75 + l * Math.cos(t) - w * Math.sin(t), y, s * (.3 + l * Math.sin(t) + w * Math.cos(t))]; // one wing: l along it, w across it
      fix(BOX, ...at(2.75, 0), 5.5 + g * 2, h, 1.6 + g * 2, c, { ry: -s * t }); fix(BOX, ...at(5.5, 0), .8 + g * 2, h, .8, c, { ry: -s * t }); [-.4, .4].forEach(w => fix(CYL, ...at(5.5, w), .8 + g * 2, h, .8 + g * 2, c)); }));
    [20.35, 21.35].forEach(a => { fix(BOX, x + a, .72, 0, .52, .12, 1.36, "#1f1c22"); for (let n = 0; n < 6; n++) fix(CYL, x + a, .79, -.5 + n * .2, .1, .04, .1, chrome); }); fix(BOX, x + 22.05, .76, 0, .24, .16, 1.4, chrome);
    for (let n = 0; n < 6; n++) fix(BOX, x + 14.75, .85, -.5 + n * .2, 14.6, .02, .025, "#f2eef4", { e: .3 }); [[22.7, 1.35], [23.4, 1.6], [24.1, 1.85]].forEach(([a, z]) => fix(CYL, x + a, .76, z, .3, .14, .3, chrome)); plat(x + 19.3, x + 22.5, .75, { thick: .75 });
    // the way out: a coach and a road sign
    fix(BOX, x + 31.2, 1.25, -4.9, 5.4, 1.7, 1.5, "#f2f4f6"); fix(BOX, x + 31.2, .85, -4.13, 5.4, .3, .06, "#1f6fd0", { e: .3 }); for (let n = 0; n < 5; n++) fix(BOX, x + 29.3 + n * .95, 1.55, -4.13, .84, .62, .05, "#ffe3a6", { e: .7 }); [29.6, 32.8].forEach(a => fix(CYL, x + a, .4, -4.2, .8, .3, .8, "#17171a", { rx: Math.PI / 2 }));
    [28.5, 34.4].forEach(a => fix(CYL, x + a, 2, -6, .14, 4.2, .14, "#8f959c")); fix(BOX, x + 31.45, 3.85, -5.95, 7.6, 1.15, .12, "#f4f6f8"); fix(BOX, x + 31.45, 3.85, -5.92, 7.4, .98, .14, "#1656b8", { e: .35 }); word("THESSALONIKI", x + 28.2, 3.65, -5.83, .088, "#ffffff", { e: .9 });
    token(GTR, 12.6, 2.1); token(GTR, 18, 2.4); token(GTR, 22.4, 2.4);
  })();

  // Thessaloniki 1. Applied Informatics: towers of code and a keyboard you can walk on
  const keys = [];
  (function () {
    const o = X(CS); 
    for (let n = 0; n < 7; n++) { const x = o + 13 + n * 2.9, h = 2.4 + rnd(n) * 2.6, z = -6.5 - rnd(n + 9) * 5; fix(BOX, x, h / 2, z, 2.3, h, 1.6, "#0d1613"); for (let r = 0; r < h / .38 - 2; r++) { let u = -.85 + rnd(n * 31 + r) * .35; for (let w = 0; w < 3 && u < .7; w++) { const L = .15 + rnd(n * 17 + r * 5 + w) * .6; if (u + L < 1) fix(BOX, x + u + L / 2, .6 + r * .38, z + .82, L, .11, .05, ["#35ffa0", "#7df0ff", "#ffd76b", "#35ffa0"][Math.floor(rnd(n + r * 3 + w * 7) * 4)], { e: .5 + rnd(r + n) * 1.4 }); u += L + .1; } } }
    fix(BOX, o + 7.4, 2.75, -7.2, 6.1, 4.1, .3, "#161c1a"); fix(BOX, o + 7.4, .45, -7.3, .8, .9, .3, "#161c1a"); fix(BOX, o + 7.4, .06, -7.1, 2.8, .12, 1.6, "#161c1a"); fix(BOX, o + 10, .86, -7.03, .16, .06, .04, "#35ffa0", { e: 3 }); // the computer of the University of Macedonia: its screen is in props()
    for (let n = 0; n < 7; n++) { const x = o + 9 + n * 1.9; keys.push(plat(x - .88, x + .88, .55 + (n % 2) * .25, { x, base: .55 + (n % 2) * .25, down: 0 })); }
    slab(o + 24.4, 1.5, 2.2, "#14231d"); slab(o + 27.4, 2.9, 2, "#14231d", { up: 2.5 }); [[24.4, 1.5], [27.4, 2.9]].forEach(([x, y]) => fix(BOX, o + x, y - .12, 1.32, 1.9, .1, .05, "#35ffa0", { e: 2 }));
    token(CS, 12.8, 2.6); token(CS, 18.5, 2.8); token(CS, 27.4, 4);
  })();

  // Thessaloniki 2. Educational Robotics: bricks, gears and an arm that lifts you
  let lift;
  (function () {
    const x = X(ROB), C = ["#e8432e", "#2d7be0", "#ffc21f", "#2fae5c", "#f4f0e6"];
    const brick = (bx, by, bz, w, h, d, c) => { fix(BOX, bx, by + h / 2, bz, w, h, d, c); for (let a = 0; a < w / .6 - .5; a++) for (let b = 0; b < d / .6 - .5; b++) fix(CYL, bx - w / 2 + .3 + a * .6, by + h + .06, bz - d / 2 + .3 + b * .6, .34, .13, .34, c); };
    for (let n = 0; n < 19; n++) { const h = n > 3 && n < 13 ? 1 : 2 + Math.floor(rnd(n + 40) * 3); for (let r = 0; r < h; r++) brick(x + 1 + n * 1.75, r * .9, -7.6, 1.73, .9, 1.2, C[Math.floor(rnd(n * 7 + r * 3) * 5)]); }
    word("ROBOTS", x + 8.3, 1.02, -7.6, .4, "#223247"); [[4, 4.6], [6.3, 6.1], [27, 4.4], [29.7, 5.9], [24.3, 6.4]].forEach(([a, h]) => fix(CYL, x + a, h / 2, -6.55, .16, h, .16, "#5a5f66")); // letters on the wall, gears on posts
    [[x + 7, 1.2, 0], [x + 8.8, 1.2, 1]].forEach(([bx, h, c], n) => { brick(bx, 0, 0, 1.8, h + n * .9, 1.8, C[c]); plat(bx - .9, bx + .9, h + n * .9 + .1); });
    lift = plat(x + 14.4, x + 17.2, 1, { move: true, thick: .4, t: 0 });
    brick(x + 20.6, 0, 0, 2.4, 3.3, 1.8, C[2]); plat(x + 19.4, x + 21.8, 3.4); brick(x + 24, 0, 0, 1.8, 1.8, 1.8, C[3]); plat(x + 23.1, x + 24.9, 1.9);
    token(ROB, 8.8, 3.4); token(ROB, 15.8, 5.6); token(ROB, 20.6, 4.7);
  })();

  // Thessaloniki 4. Artificial Intelligence: cross a neural network, layer by layer
  const net = [], wires = [], steps = [];
  (function () {
    const x = X(AI), H = [.3, 1.1, .5, 1.1]; for (let L = 0; L < 4; L++) { const lx = x + 8 + L * 5, s = plat(lx - 1.35, lx + 1.35, H[L], { node: L, thick: .3 }); steps.push({ x: lx, y: H[L], lit: 0, p: s }); const layer = [[lx, H[L] - .15, 0]]; for (let n = 0; n < 4; n++) layer.push([lx + (rnd(L * 9 + n) - .5) * .8, .5 + n * 1.9 + rnd(L + n * 5) * .8, -4.2 - rnd(L * 3 + n) * 4]); net.push(layer); }
    for (let L = 0; L < 3; L++) net[L].forEach((a, i) => net[L + 1].forEach((b, j) => { if (!i || !j || rnd(L * 41 + i * 7 + j) > .35) wires.push([a, b, L, rnd(i * 13 + j * 3 + L)]); }));
    word("AI", x + 12.6, -.5, -13, .8, "#6b35ff", { e: .8 }); for (let n = 0; n < 70; n++) fix(BALL, x - 4 + rnd(n) * 44, .4 + rnd(n + 100) * 11, -9 - rnd(n + 200) * 12, .1, .1, .1, n % 3 ? "#8f7bff" : "#ff6bf0", { e: 2.2 });
    token(AI, 13, 2.5); token(AI, 20.5, 3.1); token(AI, 30, 1.2);
  })();

  // Thessaloniki 3. Unity instructor: a grey scene until somebody presses Play
  const PLAY = X(UNI) + 11.5; let played = 0, press = 0;
  (function () {
    const x = X(UNI), k = 4, tree = (tx, tz, s) => { fix(CYL, tx, .7 * s, tz, .35 * s, 1.4 * s, .35 * s, "#8a5a33", { k }); fix(CONE, tx, 2.1 * s, tz, 2 * s, 2 * s, 2 * s, "#36a852", { k }); fix(CONE, tx, 3.1 * s, tz, 1.5 * s, 1.7 * s, 1.5 * s, "#4cc367", { k }); };
    for (let n = 0; n < 12; n++) tree(x + 1.4 + n * 2.7 + rnd(n) * .3, n % 2 ? -15 : -12, .8 + rnd(n + 7) * .4);
    [[21.4, -7.5, "#ff7a59"], [26, -7.5, "#ffd15c"], [30.6, -7.5, "#5cc8ff"]].forEach(([a, z, c]) => { fix(BOX, x + a, 1.2, z, 2.8, 2.4, 2.4, c, { k }); fix(CONE, x + a, 3.1, z, 4.2, 1.5, 3.8, "#c7402d", { k }); fix(BOX, x + a, .7, z + 1.22, .7, 1.4, .06, "#5a3b28", { k }); });
    word("UNITY", x + 7, 0, -5.4, .4, "#6fd0ff", { k });
    fix(BOX, PLAY, .15, 0, 3.4, .3, 3, "#2b2f34"); plat(PLAY - 1.7, PLAY + 1.7, .3);
    [[17.2, 1.3], [19.2, 2.5]].forEach(([a, y]) => slab(x + a, y, 2, "#ff9d4d", { k }));
    // desks for the class
    for (let n = 0; n < 3; n++) { const a = x + 24 + n * 2; fix(BOX, a, .8, -2.2, 1.3, .1, .8, "#d9a066", { k }); fix(BOX, a - .5, .4, -2.2, .1, .8, .7, "#d9a066", { k }); fix(BOX, a + .5, .4, -2.2, .1, .8, .7, "#d9a066", { k }); fix(BOX, a, 1.08, -2.4, .7, .44, .05, "#20262c", { rx: -.2 }); fix(BOX, a, 1.08, -2.37, .62, .36, .05, "#7fe0ff", { rx: -.2, e: 1.2 }); }
    token(UNI, 11.5, 2.5); token(UNI, 19.2, 3.9); token(UNI, 28, 2.2);
  })();

  // Thessaloniki 5. Game developer: a few steps through the games
  const bubbles = [], GAMES = ["#c8742c", "#e8cf5a", "#ffb12e", "#ff4a1c", "#b69ae8", "#5fd08a", "#e2574c", "#5c86ff"];
  (function () {
    const x = X(DEV), v = x + 3.4;
    // Mechanis Obscura: the panelled room of the order, and the desk it was made on
    fix(BOX, x + 4.2, .01, -2.2, 7.6, .03, 7, "#2b1712"); for (let n = 1; n < 9; n++) fix(BOX, x + .4 + n * .84, .03, -2.2, .03, .02, 6.9, "#160b08");
    fix(BOX, x + 4.2, 2.05, -5.8, 7.6, 4.1, .3, "#3c130d"); fix(BOX, x + 4.2, 4.15, -5.75, 7.9, .2, .5, "#260b07"); fix(BOX, x + 4.2, 1.42, -5.62, 7.6, .1, .1, "#5a2216"); fix(BOX, x + 4.2, .1, -5.6, 7.6, .06, .08, "#ff2414", { e: 3.2 });
    for (let n = 0; n < 7; n++) fix(BOX, x + .95 + n * 1.083, .78, -5.63, .86, .95, .06, "#4c1a11"); [.52, 7.88].forEach(a => { fix(BOX, x + a, 2.1, -5.5, .24, 4.2, .24, "#1c1816"); fix(BALL, x + a, 4.35, -5.5, .3, .3, .3, "#c8963c"); });
    fix(BOX, x + 4.2, 2.72, -5.6, 2.1, 2.1, .1, "#b8893c"); fix(BOX, x + 4.2, 2.72, -5.53, 1.9, 1.9, .06, "#ffffff", { k: 8, e: .9 }); // the eye
    fix(BOX, x + 4.2, .93, -3.1, 3.5, .1, 1.1, "#7a3522"); [2.62, 5.78].forEach(a => fix(BOX, x + a, .45, -3.1, .3, .88, 1, "#5a2317")); fix(BOX, x + 4.2, .55, -3.52, 2.8, .66, .08, "#5a2317"); [[2.62, .6], [2.62, .3], [5.78, .6], [5.78, .3]].forEach(([a, h]) => fix(BOX, x + a, h, -2.58, .14, .04, .05, "#d9a441"));
    fix(BOX, x + 4.2, 1.02, -3.4, .5, .05, .3, "#17171b"); fix(BOX, x + 4.2, 1.14, -3.45, .09, .24, .06, "#17171b"); fix(BOX, x + 4.2, 1.56, -3.42, 1.16, .7, .07, "#17171b"); fix(BOX, x + 4.2, 1.56, -3.38, 1.06, .6, .03, "#0a1a1e", { e: .4 }); // the screen, with code on it
    for (let r = 0; r < 6; r++) { const w = .2 + rnd(r + 4) * .5; fix(BOX, x + 3.76 + (r % 3) * .07 + w / 2, 1.77 - r * .085, -3.36, w, .035, .02, ["#ffb35c", "#7fe0ff", "#ff5a4a"][r % 3], { e: 1.6 }); }
    fix(BOX, x + 4.12, 1, -2.86, .82, .04, .26, "#22222a"); for (let r = 0; r < 3; r++) fix(BOX, x + 4.12, 1.025, -2.93 + r * .075, .74, .02, .05, "#b9b4c0"); fix(BALL, x + 4.74, 1, -2.84, .12, .07, .18, "#b9b4c0");
    fix(CYL, x + 5.72, 1, -3.4, .26, .04, .26, "#c8963c"); fix(CYL, x + 5.72, 1.2, -3.4, .04, .42, .04, "#c8963c"); fix(CYL, x + 5.62, 1.42, -3.36, .2, .5, .2, "#1fae5a", { rz: Math.PI / 2, e: 1.1 }); fix(CYL, x + 2.62, 1.07, -3.3, .16, .18, .16, "#e8e0d2");
    [3.12, 5.18].forEach(a => { fix(BOX, x + a, 1, -2.86, .78, .05, .24, "#e9f2fa"); fix(BOX, x + a, 1.5, -2.86, 1.02, 1.02, .06, "#ffffff", { k: 9, e: .35 }); }); // the two Hellenic Game Awards
    for (let n = 0; n < 9; n++) { const a = v + 5.6 + (n % 3) * 1.6, z = -2.7 - Math.floor(n / 3) * 1.9; if (n % 2 === 0) { fix(BOX, a, 1.7, z, .75, 3.4, .75, "#d8bd52"); } } fix(BOX, v + 7.2, 3.5, -4.4, 4.8, .15, 5, "#cdb768"); fix(BOX, v + 7.2, 3.4, -3.4, 1.6, .06, .5, "#fff3c4", { e: 5 }); // Vox Ultima
    for (let n = 0; n < 160; n++) { const a = v + 10 + rnd(n) * 4.4, z = rnd(n + 50) > .25 ? -1.7 - rnd(n + 90) * 5 : 2.6 + rnd(n + 9) * .8; if ([10.6, 12.2, 13.8].some(k => Math.hypot(a - v - k, z + 5) < .8)) continue; const h = .7 + rnd(n + 70) * .6; fix(CONE, a, h / 2, z, .11, h, .11, n % 3 ? "#e9a93a" : "#ffd070", { rz: (rnd(n + 4) - .5) * .4 }); } // Quiver
    [[10.6, -5], [12.2, -5], [13.8, -5]].forEach(([a, z], n) => { const h = [3.4, 2.2, 3.4][n]; fix(CYL, v + a, h / 2, z, .6, h, .6, "#fff3dc"); fix(BOX, v + a, .1, z, .95, .2, .95, "#efdfc2"); if (n !== 1) fix(BOX, v + a, h + .1, z, .95, .2, .95, "#efdfc2"); });
    for (let n = 0; n < 9; n++) { const a = v + 14.9 + (n % 5) * .8, z = -1.9 - Math.floor(n / 5) * 1.5 - rnd(n) * .5, h = .4 + rnd(n + 2) * 1; fix(CYL, a, h / 2, z, .24, h, .24, "#f3e2c4"); fix(BALL, a, h + .16, z, .13, .3, .13, "#ffae3d", { e: 7 }); } [-1, 0, 1].forEach(n => { fix(BOX, v + 16.6 + n * 1.15, 2.6 - Math.abs(n) * .25, -5, 1.1, 1.8, .08, "#2a0e0a", { rz: -n * .22 }); fix(BOX, v + 16.6 + n * 1.15, 2.6 - Math.abs(n) * .25, -4.95, .4, .4, .05, "#ff5a26", { rz: Math.PI / 4 - n * .22, e: 1.8 }); }); fix(BOX, v + 16.6, 3.62, -5.1, 4, .1, .1, "#6b4a31"); [14.7, 18.5].forEach(a => fix(CYL, v + a, 1.83, -5.1, .12, 3.66, .12, "#6b4a31")); // Sanctum Ignis
    for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) fix(BOX, x + 22.4 + a * 1.05, .02, -2.9 + b * 1.5 - .4, 1.03, .06, 1.48, (a + b) % 2 ? "#e9d9b0" : "#39245e"); [["#4d3b86", 23, 1.5], ["#2f8f57", 24.6, 2.1], ["#c43c22", 26.1, 1.7]].forEach(([c, a, h]) => { fix(CYL, x + a, .15, -2.6, .9, .3, .9, "#241a3f"); fix(CONE, x + a, h / 2 + .2, -2.6, .75, h, .75, c); fix(BALL, x + a, h + .1, -2.6, .55, .55, .55, c); }); // Arena
    for (let a = 0; a < 9; a++) for (let b = 0; b < 5; b++) bubbles.push({ x: x + 28 + a * .5, z: -1.1 + b * .55, pop: 0, gold: a === 6 && b === 2 }); // 1 Million Bubbles
    fix(BOX, x + 30, .03, 0, 4.7, .06, 3, "#7f9ad8");
    token(DEV, 8.6, 2.1); token(DEV, 20, 2.1); token(DEV, 24.6, 2);
  })();

  // Thessaloniki 6. Founder: climb to the sign
  (function () {
    const x = X(NBS); for (let n = 0; n < 6; n++) { const a = x + 7 + n * 2, y = .55 * (n + 1); fix(BOX, a + (n === 5 ? 9 : 0), y / 2, 0, n === 5 ? 20 : 2, y, 5.6, n % 2 ? "#3a1c17" : "#451f18"); plat(a - 1, a + (n === 5 ? 19 : 1), y); fix(BOX, a - .98, y - .04, 0, .06, .1, 5.4, "#ff5a40", { e: 1.8 }); }
    word("NBS", x + 14.2, 3.42, -3.4, .72, "#ff3b22", { e: .55 }); fix(BOX, x + 20.4, 1.71, -3.52, 15, 3.42, 1.4, "#1a0d0b");
    for (let n = 0; n < 34; n++) { const a = x - 6 + n * 2.1, h = 1.8 + rnd(n + 60) * 3, z = -9 - rnd(n + 61) * 6; fix(BOX, a, h / 2, z, 1.9, h, 2, "#6b2430"); for (let w = 0; w < 5; w++) if (rnd(n * 5 + w) > .45) fix(BOX, a - .5 + rnd(n + w * 7), .4 + rnd(n * 3 + w) * (h - .8), z + 1.01, .2, .28, .05, "#ffd9a0", { e: 1.8 }); }
    token(NBS, 11, 2.9); token(NBS, 15, 4.5); token(NBS, 19, 5.4);
  })();
  still.forEach(l => l.sort((a, b) => a[0] - b[0]));
  const packed = still.map(l => { const a = new Float32Array(l.length * F); l.forEach((s, i) => a.set(s, i * F)); return a; }), wide = still.map(l => Math.max(0, ...l.map(s => Math.hypot(s[3], s[6], s[9]) / 2)));

  /* ---------- Drawing ---------- */
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 q;layout(location=2)in vec3 n;layout(location=3)in vec3 a;layout(location=4)in vec3 X;layout(location=5)in vec3 Y;layout(location=6)in vec3 Z;layout(location=7)in vec4 c;layout(location=8)in float k;
uniform mat4 V,L;uniform bool sh;out vec3 w,N,Q,J;out vec4 C,S;flat out float K;
void main(){vec3 l=vec3(length(X),length(Y),length(Z));float b=min(.07,.24*min(l.x,min(l.y,l.z)));w=a+X*p.x+Y*p.y+Z*p.z-b*(X/l.x*q.x+Y/l.y*q.y+Z/l.z*q.z);N=X/(l.x*l.x)*n.x+Y/(l.y*l.y)*n.y+Z/(l.z*l.z)*n.z;C=c;K=k;Q=p;J=n;S=L*vec4(w+normalize(N)*.03,1.);gl_Position=sh?((k>6.5&&k<7.5)||(k>9.5&&k<11.5)?vec4(2.,2.,2.,1.):L*vec4(w,1.)):V*vec4(w,1.);}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 w,N,Q,J;in vec4 C,S;flat in float K;out vec4 O;uniform sampler2D pic,band;uniform sampler2DShadow D;uniform vec3 eye,sun,sunC,amb,fog,hero;uniform float T,play,playR,den;uniform vec4 lamp[4];uniform vec3 lampC[4];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){if(K>4.5&&K<5.95&&fract(K)*1.15>fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;vec3 n=normalize(N),v=normalize(eye-w),c=C.rgb,glow=vec3(0.);float e=C.a,g=.18,cut=1.;
 if(K>5.95){float id=floor(K-5.5),r=C.a;vec2 q=vec2(Q.x+.5,.5-Q.y),px=dFdx(q),py=dFdy(q);bool face=abs(J.z)>.5;e=0.;
  if(id<.5){if(face){if(abs(q.y-.5)>r*.5+.002)c=vec3(.01,.02,.02);else{float m=mix(14.,768.,pow(r,6.));vec2 z=(floor(q*m)+.5)/m;c=textureGrad(pic,vec2(clamp(z.x,.004,.996)*.25,z.y),px*vec2(.25,1.),py*vec2(.25,1.)).rgb;glow=c*c*(.42+.03*sin(q.y*260.-T*5.))+(1.-r)*vec3(.1,.5,.35);c*=.55;}}}
  else if(id<1.5){if(!face)discard;q.x+=(h(floor(q*vec2(1.,70.))+floor(T*8.))-.5)*(1.-r)*.5;float a=textureGrad(pic,vec2(.25+clamp(q.x,.004,.996)*.25,q.y),px*vec2(.25,1.),py*vec2(.25,1.)).a;if(length(q-.5)>.492||h(floor(q*110.))>r*1.02)discard;float y=fract(T*.16);glow=vec3(.012,.004,.03)+smoothstep(.12,.55,a)*C.rgb*(1.25+.2*sin(q.y*300.-T*7.)+2.*smoothstep(.05,0.,abs(1.1-q.y-y*1.2)));c=vec3(.004);g=0.;}
  else if(id<2.5){if(face)c=textureGrad(pic,vec2(.5+clamp(q.x,.004,.996)*.25,q.y),px*vec2(.25,1.),py*vec2(.25,1.)).rgb;glow=c*c*r;}
  else if(id>5.5){if(face){vec2 z=vec2(Q.x*23.8/11.6+.5,.5-(Q.y*5.9-1.12)/3.19);float b=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,d=.012+.0075*float(i);b+=textureLod(band,z+vec2(cos(a)*.275,sin(a))*d,4.5).r;}vec2 m=smoothstep(vec2(.62,.8),vec2(.45,.45),abs(z-.5));glow=vec3(1.,.035,.06)*b/12.*m.x*m.y*(.95+.25*sin(T*2.6));}}
  else if(id>3.5){if(!face)discard;float a=textureGrad(band,q,px*.7,py*.7).r;cut=smoothstep(.04,.7,a);if(cut<.1)discard;g=0.;
   if(id>4.5){c=vec3(.03,.012,.016);glow=vec3(.34,.03,.05)*(1.-r*.55);}
   else{vec2 o=vec2(.0016,.0058);float b=textureLod(band,q+o,1.).r-textureLod(band,q-o,1.).r;c=vec3(.05);glow=mix(vec3(.62,.58,.62),vec3(1.12,1.09,1.1),smoothstep(.85,.15,q.y))*(1.+.45*b);}}
  else{if(!face)discard;vec4 t=textureGrad(pic,vec2(.75+clamp(q.x,.004,.996)*.25,q.y),px*vec2(.25,1.),py*vec2(.25,1.));if(t.a<.5)discard;c=t.rgb;glow=c*r;g=1.2;}}
 if(K>3.5&&K<4.5){float r=length(w.xz-vec2(${PLAY.toFixed(1)},0.)),on=smoothstep(playR,playR-2.5,r);vec3 real=c;if(n.y>.5&&w.y<.02)real=vec3(.16,.42,.13)*(.85+.3*h(floor(w.xz*3.)));vec3 gray=vec3(.33,.35,.37);if(w.y<.02&&n.y>.5){vec2 f=abs(fract(w.xz-.5)-.5)/fwidth(w.xz);gray=mix(vec3(.42),vec3(.24,.25,.27),min(1.,min(f.x,f.y)));}c=mix(gray,real,on);c+=vec3(.4,.8,1.)*smoothstep(1.2,0.,abs(r-playR+1.))*step(.1,playR)*step(playR,60.);}
 else if(K>2.5&&K<3.5&&n.y>.5){vec2 z=w.xz*1.6;float row=floor(z.y),s=h(vec2(row,3.));float ln=smoothstep(.07,.03,abs(fract(z.y)-.5));float dash=step(.35,h(vec2(floor(z.x*.35+s*9.),row)));float pu=pow(fract(z.x*.06-T*(.25+s*.4)+s),14.);c+=sunC*ln*dash*(.16+pu*4.);}
 vec3 l=normalize(sun);float dn=max(dot(n,l),0.),sh=0.;vec3 s=S.xyz*.5+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)sh+=texture(D,vec3(s.xy+vec2(i,j)/1536.,s.z-.0012));sh/=9.;}else sh=1.;
 float up=n.y*.5+.5,ao=mix(.55,1.,smoothstep(-.1,1.2,w.y+n.y));vec3 col=c*(amb*(.35+.75*up)*ao+sunC*dn*sh);
 vec3 H=normalize(l+v);float sp=pow(max(dot(n,H),0.),48.);col+=sunC*sp*sh*g;float fr=pow(1.-max(dot(n,v),0.),4.);col+=fog*fr*.35;
 for(int i=0;i<4;i++){vec3 d=lamp[i].xyz-w;float r=length(d);col+=c*lampC[i]*max(dot(n,d/r)*.7+.3,0.)*lamp[i].w/(1.+r*r);}
 col+=C.rgb*e;float dist=length(eye-w);float f=1.-exp(-pow(max(dist-13.,0.)*den,1.35));f=max(f,smoothstep(-.6,-5.,w.y)*.9);if(K>4.5&&K<5.95)f=.4;if(K>5.95){if(K<11.5)f*=.35;col+=glow;}O=vec4(mix(col,fog,f*(e>1.?.65:1.)),cut);}`;
  const QV = "#version 300 es\nlayout(location=0)in vec2 a;out vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,.99999,1.);}";
  const SKY = `#version 300 es
precision highp float;in vec2 u;out vec4 O;uniform vec3 fog,sky,sunC;uniform float asp,T,stars,off;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec2 p=vec2((u.x-.5)*asp,u.y);float t=smoothstep(.70,1.12,u.y);vec3 c=mix(fog,sky,t);float d=length(p-vec2(.42,.86));c+=sunC*(.05/(d*d*6.+.05))*.35;c+=sunC*smoothstep(.055,.05,d)*(1.-stars);vec2 g=(p+vec2(off,0.))*42.;vec2 i=floor(g);c+=stars*step(.93,h(i))*smoothstep(.16,.0,length(fract(g)-.5))*t*(.6+.4*sin(T*2.+h(i)*40.));O=vec4(c,1.);}`;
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
    [["journey", 1], ["beyond-structure", 2]].forEach(([file, unit]) => { const t = gl.createTexture(), im = new Image(), use = src => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); src(); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); }; // the pictures: UoM, AUTH, Mechanis Obscura and the award, then the band's logo
      use(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))); im.onload = () => use(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im)); im.src = `assets/tex/${file}.webp`; });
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
  const cam = { x: 3, y: 2.6, px: 0, py: 0, far: 0 }, party = LEVELS.map(() => 0), pop = LEVELS.map(() => 0), trail = [], sparks = [];
  let time = 0, level = 0, done = false, going = false, goal = null, seen = true, raf = 0, last = 0, flash = 0, ready = false, coyote = 0, wish = 0;
  for (let i = 0; i < 90; i++) trail.push({ x: me.x - i * .12, y: 0 });
  function burst(x, y, z, c, n = 16) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, b = Math.random() * 2 - .4, v = 2 + Math.random() * 4; sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: b * v, vz: Math.sin(a) * v, t: 1, c }); } if (sparks.length > 260) sparks.splice(0, sparks.length - 260); }
  function jump() { wish = .14; start(); wake(); }
  function start() { if (!going) { going = true; quest.classList.add("going"); arrive(); } }
  function gainUpTo(i, quiet) { for (let k = 0; k <= i; k++) if (!party[k]) { party[k] = 1; if (!quiet) { toast(LEVELS[k].gain); chord(392, 523, 659, 784); burst(me.x, me.y + 1, 0, LEVELS[k].accent, 40); } } }
  function jumpTo(i) { start(); gainUpTo(i - 1, true); if (i > UNI) { played = 1; press = 1; } me.x = me.safe = X(i) + 1.6; me.y = me.dy = 0; me.air = me.lock = false; me.on = null; me.vx = me.vy = 0; goal = null; cam.x = me.x + 2; trail.forEach((t, k) => { t.x = me.x - k * .12; t.y = 0; }); flash = calmQ.matches ? 0 : .6; canvas.focus({ preventScroll: true }); wake(); }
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
    if (!me.air) { if (on && me.y - top < CLIMB) { me.dy += me.y - top; me.y = top; if (on.x || on.node !== undefined || on.fret !== undefined) land(on, true); } else { me.air = true; me.vy = 0; } }
    if (wish > 0 && coyote > 0) { me.vy = 9.2; me.air = true; wish = coyote = 0; me.squash = -.25; if (level === HOOPS && Math.abs(HOOP - me.x - 4) < 3.4 && shots.length < 3) shots.push({ t: 0, x: me.x + .4, y: me.y + 1.7 }); note(280, .14, "sine", .06); note(420, .12, "sine", .04, .05); }
    if (me.air) { const py = me.y; me.vy = Math.max(-24, me.vy - 21 * dt); me.y += me.vy * dt; on = null;
      if (me.vy > 0) for (const p of plats) { const u = under(p); if (me.x > p.x0 - WIDE + .01 && me.x < p.x1 + WIDE - .01 && py + TALL <= u + .02 && me.y + TALL > u) { me.y = u - TALL; me.vy = 0; note(150, .06, "square", .02); } }
      const [t2, h2] = floorAt(me.x, py + .02); if (me.vy <= 0 && h2 && me.y <= t2) { me.y = t2; on = h2; me.air = false; me.lock = false; me.squash = Math.min(.3, -me.vy * .025); land(h2); me.vy = 0; } }
    me.on = me.air ? null : on; me.dy *= Math.exp(-dt * 20);
    if (!me.air && on && !on.move) { me.safe = on.x1 - on.x0 < 4 ? (on.x0 + on.x1) / 2 : clamp(me.x, on.x0 + 1.5, on.x1 - 1.5); me.safeY = on.y; }
    if (me.y < -7) { me.x = me.safe; me.y = (me.safeY || 0) + 2.4; me.lock = true; me.vy = me.vx = 0; me.air = true; goal = null; flash = calm ? 0 : .12; note(140, .3, "sawtooth", .03); }
    me.walk += Math.abs(me.vx) * dt * 2.1; me.squash *= Math.exp(-dt * 9); me.yaw += ((me.face > 0 ? .5 : Math.PI - .5) - me.yaw) * (1 - Math.exp(-dt * 13));
    const h = trail[0]; if (Math.abs(me.x - h.x) > .12) { trail.unshift({ x: me.x, y: me.y + me.dy }); trail.length = 90; }
    // skills
    tokens.forEach((t, n) => { if (!t.got && Math.abs(t.x - me.x) < .75 && Math.abs(t.y - me.y - .9) < 1.15) { t.got = true; toast(LEVELS[t.i].skills[n % 3]); note(660, .1); note(990, .25, "triangle", .05, .08); burst(t.x, t.y, 0, LEVELS[t.i].accent); if (t.i === shown) skillText(); if (tokens.every(q => q.got)) setTimeout(() => toast(`All ${tokens.length} skills found`), 2700); } });
    for (const b of shots) { b.t += dt / .95; if (b.t >= 1 && !b.in) { b.in = true; points += 2; toast(`Swish! ${points} points`); note(1200, .18, "sawtooth", .012); note(784, .2); note(1046, .3, "triangle", .05, .08); burst(HOOP, RIM - .4, 0, "#ff8a2b", 22); } } while (shots.length && shots[0].t > 1.6) shots.shift();
    if (!me.rang && going && me.x > 6.5 && me.x < 14) { me.rang = true; bell(); }
    // levels
    level = clamp(Math.floor(me.x / LEN), 0, N - 1); show(level); for (let i = 0; i < N - 1; i++) if (me.x > X(i + 1) - 1.4 && !party[i]) gainUpTo(i);
    if (me.x > X(NBS) + 21 && !done) { done = true; window.NBS.count?.("cv-game-finished", "Finished the CV game"); party[NBS] = 1; toast(LEVELS[NBS].gain); $("lvText").textContent = "That's the road so far. The next level is one of my games."; $("goal").hidden = false; chord(392, 523, 659, 784, 1046); }
    if (done && !calm && Math.random() < dt * 2.2) burst(X(NBS) + 14 + Math.random() * 16, 7 + Math.random() * 4, -5, GAMES[Math.floor(Math.random() * GAMES.length)], 34);
    dots.forEach((d, i) => { const p = clamp((me.x - X(i)) / (i === NBS ? 21 : LEN)); if (Math.abs((d._p || 0) - p) > .004) { d._p = p; d.style.setProperty("--p", p.toFixed(3)); } });
    party.forEach((v, i) => pop[i] += (v - pop[i]) * (1 - Math.exp(-dt * 6)));
    if (press) played = calm ? 1 : Math.min(1, played + dt * .42);
    keys.forEach(k => { const o = !me.air && me.x > k.x0 && me.x < k.x1 && Math.abs(me.y - k.y) < .3; k.down += ((o ? .28 : 0) - k.down) * (1 - Math.exp(-dt * 16)); k.y = k.base - k.down; });
    if (!press && !me.air && Math.abs(me.x - PLAY) < 1.25) hitPlay();
    steps.forEach(s => s.lit = Math.max(0, s.lit - dt * .12)); bubbles.forEach(b => { if (!b.pop && !me.air && me.y < .4 && Math.abs(b.x - me.x) < .34 && Math.abs(b.z) < .62) { b.pop = 1; note(b.gold ? 880 : 180 + Math.random() * 160, b.gold ? .6 : .05, b.gold ? "triangle" : "square", b.gold ? .06 : .018); if (b.gold) { burst(b.x, .4, b.z, "#ffc21f", 30); toast("You found the golden bubble"); } } });
    for (const s of sparks) { s.t -= dt * 1.1; s.vy -= 9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; } while (sparks.length && sparks[0].t <= 0) sparks.shift(); flash = Math.max(0, flash - dt * 2);
    const show6 = done && level === NBS && me.x > X(NBS) + 17; cam.far += ((show6 ? 1 : 0) - cam.far) * (1 - Math.exp(-dt * 1.6)); const tx = show6 ? X(NBS) + 20.6 : me.x + (going ? me.face * 1.5 : -1.2), ty = Math.max(me.y, -.5) * .85; cam.x += (tx - cam.x) * (1 - Math.exp(-dt * 3.2)); cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 3));
  }
  let lastKey = null;
  let lastFret = null;
  function land(p, standing) { if (p.fret !== undefined) { if (p !== lastFret) { lastFret = p; riff(p.hz); burst((p.x0 + p.x1) / 2, .7, 0, "#ff5a3a", 7); } } else lastFret = null; if (p.x && p !== lastKey) { lastKey = p; note(300 + (p.x - X(CS)) * 22, .09, "square", .02); } else if (!p.x) lastKey = null; if (p.node !== undefined) { if (steps[p.node].lit < .5) { note(330 * [1, 1.2, 1.5, 1.8, 2][p.node], .5, "sine", .06); } steps[p.node].lit = 1; } }
  function hitPlay() { press = 1; toast("Play"); chord(523, 659, 784, 1046); }

  /* ---------- People and machines ---------- */
  function person(B, o) { // B: where the feet are. o: colours, walk phase, speed 0..1, air
    const sw = Math.sin(o.walk) * o.run * .85, up = Math.abs(Math.cos(o.walk)) * o.run * .06, at = (x, y, z, rz = 0, rx = 0, ry = 0) => mul(B, M(x, y + up, z, rx, ry, rz)), b = (m, x, y, z, sx, sy, sz, c, e) => put(BOX, mul(m, M(x, y, z)), sx, sy, sz, c, e);
    b(at(0, 0, 0), 0, .94, 0, .36, .6, .5, o.shirt); b(at(0, 0, 0), .02, .68, 0, .37, .12, .51, o.shirt);
    const hd = at(0, 1.27, 0, o.run * -.05 + (o.nod || 0)); b(hd, 0, .22, 0, .42, .42, .42, o.skin); [-.1, .1].forEach(z => b(hd, .215, .22, z, .03, .085, .06, "#1a1210"));
    if (o.me) { // Kostas: shaved sides, long top tied in a bun, a shadow of a beard, black hoodie
      const ball = (m, x, y, z, a, h, d, c) => put(BALL, mul(m, M(x, y, z)), a, h, d, c), sway = Math.sin(o.walk * 2) * o.run * .12;
      b(hd, -.05, .3, 0, .35, .2, .436, "#8a6550"); b(hd, -.07, .455, 0, .36, .1, .32, o.hair); b(mul(hd, M(.14, .44, 0, 0, 0, -.45)), 0, 0, 0, .15, .07, .29, o.hair); b(hd, -.17, .37, 0, .12, .16, .3, o.hair); [-.09, 0, .09].forEach(z => b(hd, -.02, .51, z, .36, .025, .05, "#5a3b27"));
      ball(hd, -.3, .5, 0, .21, .21, .21, o.hair); b(hd, -.225, .48, 0, .05, .13, .13, "#17141a"); b(mul(hd, M(-.31, .42, 0, 0, 0, -.25 - sway - o.run * .5)), 0, -.13, 0, .08, .26, .13, o.hair);
      b(hd, .03, .05, 0, .37, .09, .426, "#b28264"); b(hd, .2, .118, 0, .03, .022, .13, "#a8735a"); [-1, 1].forEach(z => { b(hd, .216, .3, z * .1, .02, .025, .09, o.hair); b(hd, -.02, .2, z * .225, .08, .1, .04, o.skin); });
      const t = at(0, 0, 0); b(t, -.14, 1.2, 0, .22, .16, .46, "#2b2b32"); b(t, .06, 1.235, 0, .26, .07, .4, "#2b2b32"); b(t, .185, .8, 0, .03, .17, .32, "#303038"); [-.07, .07].forEach(z => b(t, .192, 1.08, z, .02, .2, .022, "#f4f0ea")); b(t, .187, 1.05, .16, .015, .06, .08, "#ff3b22", .8); }
    else if (o.cut === "short") { b(hd, -.03, .445, 0, .41, .09, .44, o.hair); b(hd, -.2, .32, 0, .08, .24, .44, o.hair); [-1, 1].forEach(z => b(hd, -.05, .35, z * .212, .29, .17, .035, o.hair)); [-.14, -.03, .08, .15].forEach((z, i) => b(mul(hd, M(.17, .43, z, 0, 0, .2)), 0, 0, 0, .1, .07 + (i % 2) * .03, .1, o.hair)); }
    else if (o.cut === "quiff") { b(hd, -.06, .33, 0, .34, .22, .45, o.hair); b(hd, -.04, .46, 0, .4, .1, .42, o.hair); b(mul(hd, M(.15, .53, 0, 0, 0, -.3)), 0, 0, 0, .13, .24, .38, o.tip); [-.12, 0, .12].forEach((z, i) => b(mul(hd, M(.17, .64, z, 0, 0, -.45)), 0, 0, 0, .08, .13 - (i % 2) * .03, .09, o.tip)); }
    else if (o.cut === "curls") { b(hd, -.06, .34, 0, .36, .24, .46, o.hair); for (let i = 0; i < 9; i++) put(BALL, mul(hd, M(-.16 + (i % 3) * .15, .46, -.15 + (i / 3 | 0) * .15)), .2, .17, .2, o.hair); [-1, 1].forEach(z => b(mul(hd, M(.22, .315, z * .1, z * .12)), 0, 0, 0, .03, .04, .13, o.hair)); b(hd, .215, .135, 0, .04, .045, .22, o.hair); b(hd, .2, .0, 0, .09, .15, .17, o.hair); [-1, 1].forEach(z => b(hd, .212, .08, z * .1, .03, .1, .035, o.hair)); }
    else if (o.cut === "long") { [-1, 1].forEach(z => { b(hd, -.02, .45, z * .12, .46, .09, .235, o.hair); b(hd, -.02, .26, z * .235, .3, .36, .06, o.hair); b(hd, .11, -.04, z * .215, .2, .3, .09, o.mid); b(hd, .18, -.25, z * .19, .09, .24, .1, o.tip); }); b(hd, -.22, .24, 0, .08, .44, .46, o.hair); b(hd, -.22, -.08, 0, .09, .3, .46, o.mid); b(hd, -.22, -.3, 0, .07, .22, .4, o.tip); b(hd, .03, .045, 0, .375, .08, .41, "#8f6244"); b(hd, .213, .135, 0, .02, .03, .17, "#8f6244"); }
    else { b(hd, -.02, .46, 0, .48, .14, .48, o.hair); b(hd, -.2, .3, 0, .12, .34, .47, o.hair); b(hd, .19, .41, 0, .08, .08, .46, o.hair); if (o.long) b(hd, -.2, .02, 0, .14, .5, .46, o.hair); }
    [-1, 1].forEach(s => { const pose = o.pose && o.pose(s), arm = pose ? at(0, 1.17, s * .31, ...pose) : at(0, 1.17, s * .31, o.air ? 2.5 : o.wave && s > 0 ? 2.6 + Math.sin(time * 9) * .3 : sw * s, s * -.08); b(arm, 0, -.22, 0, .16, .46, .16, o.sleeve ? o.skin : o.shirt); if (o.sleeve === "short") b(arm, 0, -.09, 0, .18, .24, .18, o.shirt); put(BALL, mul(arm, M(0, -.5, 0)), .17, .17, .17, o.skin); const leg = at(0, .62, s * .13, o.air ? s * .5 : -sw * s); b(leg, 0, -.24, 0, o.slim || .19, .5, o.slim || .19, o.legs); b(leg, .05, -.55, 0, .31, .13, .2, o.shoes); });
    return at;
  }
  /* ---------- The two cities: one tower each, far behind the road. City, hills and tower stand on the ground together and move as one, very slowly ---------- */
  let haze = 5; // 5: far away in the haze, up to 5.9: faded out
  const stone = (E, x, y, z, s) => (g, a, b, c, w, h, d, k, o = {}) => E(g, x + a * s, y + b * s, z + c * s, w * s, h * s, d * s, k, o), drawn = (g, x, y, z, a, b, c, k, o) => put(g, M(x, y, z, o.rx, o.ry, o.rz), a, b, c, k, o.e, haze);
  function clockTower(x, y, z, s) { // Mamatsios, Kozani: pale stone, paired arches, the clock storey, a small belfry
    const e = stone(drawn, x, y, z, s), W = "#e6dac2", L = "#cdbfa3", D = "#33302e", I = "#4a4744", both = (a, b, w, h, k, r, o) => { e(BOX, a, b, r, w, h, .08, k, o); e(BOX, r, b, -a, .08, h, w, k, o); };
    e(BOX, 0, .25, 0, 3, .5, 3, L); e(BOX, 0, 3.4, 0, 2.7, 6.6, 2.7, W); [2.4, 4.1, 5].forEach(h => e(BOX, 0, h, 0, 2.76, .07, 2.76, L));
    [-.52, .52].forEach(a => { both(a, 5.55, .62, .74, D, 1.34); e(CYL, a, 5.92, 1.34, .62, .08, .62, D, { rx: Math.PI / 2 }); e(CYL, 1.34, 5.92, -a, .62, .08, .62, D, { rz: Math.PI / 2 }); both(a, 5.55, .06, .74, "#a58d6a", 1.37); });
    e(BOX, 0, 6.75, 0, 3, .16, 3, L); e(BOX, 0, 7.6, 0, 2.56, 1.6, 2.56, W); [-.42, .42].forEach(a => both(a, 7.12, .34, .5, D, 1.27)); both(0, 7.08, 1.7, .05, I, 1.45); both(0, 6.86, 1.7, .05, I, 1.45); for (let i = 0; i < 7; i++) both(-.8 + i * .267, 6.97, .04, .24, I, 1.45);
    e(CYL, 0, 7.86, 1.29, .98, .08, .98, L, { rx: Math.PI / 2 }); e(CYL, 0, 7.86, 1.32, .84, .08, .84, "#1c2026", { rx: Math.PI / 2 }); e(CYL, 1.29, 7.86, 0, .98, .08, .98, L, { rz: Math.PI / 2 }); e(CYL, 1.32, 7.86, 0, .84, .08, .84, "#1c2026", { rz: Math.PI / 2 });
    for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; e(BOX, Math.sin(t) * .34, 7.86 + Math.cos(t) * .34, 1.37, .04, .09, .03, "#f3d98a", { rz: -t, e: .8 }); }
    const now = new Date(), mi = now.getMinutes() / 60, hand = (t, l, w) => e(BOX, Math.sin(t) * l / 2, 7.86 + Math.cos(t) * l / 2, 1.39, w, l, .03, "#ffe9a8", { rz: -t, e: 1.2 }); hand((now.getHours() % 12 + mi) * Math.PI / 6, .2, .06); hand(mi * Math.PI * 2, .31, .04); // the visitor's own time
    e(BOX, 0, 8.45, 0, 2.86, .14, 2.86, L); [-1.32, 1.32].forEach(a => { [-1.32, 1.32].forEach(c => e(BOX, a, 8.78, c, .16, .56, .16, L)); e(BOX, a, 8.95, 0, .04, .05, 2.6, I); e(BOX, 0, 8.95, a, 2.6, .05, .04, I); }); for (let i = 0; i < 9; i++) both(-1.06 + i * .265, 8.72, .035, .44, I, 1.32);
    e(BOX, 0, 9.15, 0, 1.1, 1.3, 1.1, "#d9b99a"); both(0, 9.2, .44, .8, D, .53); e(BOX, 0, 9.84, 0, 1.3, .12, 1.3, L); e(BALL, 0, 9.9, 0, 1, .7, 1, "#8d8880"); e(BOX, 0, 10.5, 0, .06, .7, .06, I); e(BOX, 0, 10.6, 0, .34, .06, .06, I);
    e(BOX, .1, 7.1, 1.75, .05, 1.5, .05, "#efe9dc", { rx: .5 }); for (let i = 0; i < 5; i++) e(BOX, .42, 7.55 - i * .1, 2.02 + Math.sin(time * 3) * .03, .6, .1, .03, i % 2 ? "#ffffff" : "#1f5fbf");
  }
  function whiteTower(x, y, z, s) { // the White Tower, Thessaloniki, on the edge of the sea
    const e = stone(drawn, x, y, z, s), W = "#efe6d2", L = "#d8ccb2", D = "#3a332c", glow = cam.x < X(ROB) - 6 || level === AI ? .42 : .1, ring = (n, r, h, a, b, c, k) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n * Math.PI * 2; e(BOX, Math.cos(t) * r, h, Math.sin(t) * r, a, b, c, k, { ry: -t, e: glow }); } };
    e(CYL, 0, .05, 0, 6.6, .3, 6.6, "#8f8674"); e(CYL, 0, .45, 0, 4.9, .7, 4.9, L, { e: glow }); e(CYL, 0, 3.1, 0, 4.6, 5.4, 4.6, W, { e: glow }); [2.1, 3.7].forEach(h => e(CYL, 0, h, 0, 4.66, .07, 4.66, L));
    ring(24, 2.36, 5.62, .22, .3, .2, L); e(CYL, 0, 5.95, 0, 5, .36, 5, W, { e: glow }); ring(18, 2.36, 6.36, .24, .5, .46, W);
    e(CYL, 0, 6.8, 0, 2.7, 1.5, 2.7, W, { e: glow }); e(CYL, 0, 7.6, 0, 2.9, .18, 2.9, L); ring(12, 1.32, 7.88, .2, .4, .36, W); e(BOX, 0, 8.6, 0, .07, 1.5, .07, "#efe9dc"); for (let i = 0; i < 5; i++) e(BOX, .52, 9.2 - i * .12, Math.sin(time * 3) * .04, .96, .12, .04, i % 2 ? "#ffffff" : "#1f5fbf");
    [[-.5, 1.5], [.1, 2.8], [.75, 1.9], [-.95, 3], [.55, 4.4], [-.35, 4.5], [1.15, 3.6]].forEach(([a, h]) => { const t = a + .25; e(BOX, Math.sin(t) * 2.29, h, Math.cos(t) * 2.29, .24, .5, .1, D, { ry: t }); e(BOX, Math.sin(t) * 2.33, h, Math.cos(t) * 2.33, .1, .34, .08, "#ffd58a", { ry: t, e: .9 }); }); e(BOX, .55, .95, 2.36, .6, 1.2, .2, D, { ry: .24 });
  }
  const FAR = -42; // how far behind the road the city stands
  function cities() {
    const c = cam.x, B = X(CS), slim = W / H < .9, kozani = 1 - smooth((c - B + 16) / 8), thess = smooth((c - B + 8) / 7);
    // the land under everything, and the sea in front of Thessaloniki
    LEVELS.forEach((l, i) => { if (Math.abs(c - X(i) - 17) > 80) return; const a = X(i) - (i ? 0 : 60), b = X(i) + LEN + (i === N - 1 ? 70 : 0), x = (a + b) / 2, w = b - a, back = l.city ? -17 : -78; if (i !== AI) put(BOX, M(x, -.54, (7 + back) / 2), w, 1, 7 - back, l.floor, 0, i === UNI ? 4 : 0); if (l.city) { const front = i === AI ? 7 : -16.9; put(BOX, M(x, -1, (front - 78) / 2), w, 1, front + 78, "#0d4650"); } });
    if (c > B - 40) for (let n = Math.floor((c - 42) / 2.6), e = n + 32; n < e; n++) { const x = n * 2.6 + rnd(n) * 2, ai = x > X(AI) + 1 && x < X(DEV) - 1; if (x > B + 1) put(BOX, M(x + Math.sin(time * .4 + n) * .3, -.485, ai ? -5 - rnd(n + 5) * 30 : -18.5 - rnd(n + 5) * 18), .6 + rnd(n + 9) * 1.4, .02, .06, "#bfeee6", .35 + .3 * Math.sin(time + n * 2)); }
    if (kozani > .01) { // Mamatsios over the roofs of Kozani
      haze = 5 + (1 - kozani) * .9; const x = c + mix(slim ? 7 : 9, slim ? -5 : -9, clamp(c / B)), e = stone(drawn, x, 0, FAR, 1);
      [[-36, 54, 13, "#7f9a5e"], [4, 64, 17, "#6d8a58"], [42, 56, 12, "#89a066"]].forEach(([a, w, h, k], i) => e(BALL, a, -1, -24 - i * 2, w, h, 14, k));
      for (let n = 0; n < 24; n++) { const a = -48.3 + n * 4.2, h = 1.7 + rnd(n + 3) * 1.6, z = -5 - rnd(n + 8) * 2; e(BOX, a, h / 2, z, 3.4, h, 3, ["#efe2c6", "#e2c79a", "#e9d8c4", "#d9b28c"][n % 4]); e(BOX, a, h + .15, z, 3.8, .3, 3.4, "#b4573d"); [-.9, .9].forEach(b => e(BOX, a + b, h * .55, z + 1.52, .6, .7, .06, "#6d7f92")); }
      clockTower(x, 0, FAR, .8);
    }
    if (thess > .01) { // the White Tower on the seafront, across the water
      haze = 5 + (1 - thess) * .9; const x = c + mix(slim ? 5 : 6.5, slim ? -4 : -9, clamp((c - B) / (END - B))), e = stone(drawn, x, 0, FAR, 1);
      e(BOX, 0, -.45, -5, 130, .9, 18, "#b9ad96"); [[-34, 70, 11, "#5f7f78"], [30, 84, 14, "#54736f"]].forEach(([a, w, h, k], i) => e(BALL, a, -1, -22 - i * 2, w, h, 12, k));
      for (let n = 0; n < 28; n++) { const a = -59.4 + n * 4.4, h = 2.6 + rnd(n + 21) * 2; e(BOX, a, h / 2, -8, 4, h, 4, ["#e8dcc6", "#d6c3a8", "#efe6d8", "#cdb9a6"][n % 4]); e(BOX, a, h + .06, -8, 4.2, .14, 4.2, "#a89a86"); for (let r = 0; r < 2; r++) for (let b = 0; b < 3; b++) if (rnd(n * 7 + r * 3 + b) > .35) e(BOX, a - 1.2 + b * 1.2, h * (.3 + r * .4), -5.98, .5, .6, .05, "#ffd58a", { e: .5 }); }
      whiteTower(x, 0, FAR, .88);
    }
  }

  function basketball(m, d) { put(BALL, m, d, d, d, "#e8742a"); [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]].forEach(([a, c]) => put(CYL, mul(m, M(0, 0, 0, a, 0, c)), d * 1.02, d * .06, d * 1.02, "#2a1710")); }
  // Guitars: the neck runs along y, the front looks along x
  function flyingV(G, c, k = 1) { const p = (x, y, z, rx, a, h, d, q) => put(BOX, mul(G, M(x * k, y * k, z * k, rx)), a * k, h * k, d * k, q), ink = c === "#0c0b0e", edge = ink ? "#e9e4ea" : "#1a181d";
    [-1, 1].forEach(s => { p(0, -.27, s * .125, -s * .3, .09, .66, .2, c); p(0, -.27, s * .125, -s * .3, .07, .69, .23, edge); }); p(0, .36, 0, 0, .06, .8, .075, "#2a1a14"); p(0, .8, 0, 0, .06, .2, .12, ink ? c : "#1a181d"); p(0, .9, 0, Math.PI / 4, .06, .1, .1, ink ? c : "#1a181d"); [-.06, -.18].forEach(y => p(.05, y, 0, 0, .03, .06, .15, ink ? "#55505a" : "#1a181d")); p(.05, -.27, 0, 0, .03, .03, .15, "#d9d4dc"); }
  function bass(G, c) { const p = (g, x, y, z, a, h, d, q) => put(g, mul(G, M(x, y, z, 0, 0, g === CYL ? Math.PI / 2 : 0)), a, h, d, q);
    p(CYL, 0, -.34, 0, .44, .1, .44, c); p(CYL, 0, -.1, .02, .36, .1, .38, c); [[.06, .17], [.1, -.17]].forEach(([y, z]) => p(BALL, 0, y, z, .1, .3, .13, c)); p(CYL, .012, -.18, .04, .3, .1, .24, "#efe2c4"); p(BOX, .06, -.16, 0, .03, .07, .16, "#1a181d"); p(BOX, .06, -.4, 0, .03, .06, .14, "#d9d4dc"); p(BOX, .01, .46, 0, .06, 1, .075, "#4a2c1a"); p(BOX, .01, 1.04, .015, .05, .22, .12, "#c89a62"); [0, 1, 2, 3].forEach(i => p(BALL, .01, .97 + i * .05, -.08, .04, .04, .06, "#d9d4dc")); }
  function actors() {
    const run = clamp(Math.abs(me.vx) / 6), s = me.squash, grow = mix(.8, 1, clamp((me.x - 6) / (X(CS) - 6))), B = mul(M(me.x, me.y + me.dy, 0, 0, -me.yaw, 0), [(1 + s * .5) * grow, 0, 0, 0, (1 - s) * grow, 0, 0, 0, (1 + s * .5) * grow, 0, 0, 0]); // he grows up on the way to Thessaloniki
    const at = person(B, { walk: me.walk, run, air: me.air, me: true, shirt: "#1d1d22", skin: "#e8b08c", hair: "#3d2618", legs: "#46587c", shoes: "#f6f1ea", wave: !going || done && run < .1 });
    if (pop[SCH] > .02) { const p = pop[SCH], g = pop[CS]; put(BOX, at(-.31, .94, 0), .2 * p, .46 * p, .42 * p, "#2f5f8f"); put(BOX, at(-.42, .84, 0), .06, .2 * p, .3 * p, "#ffd23f"); if (g > .02) put(BOX, at(-.43, 1.05, 0), .03, .17 * g, .34 * g, "#35ffa0", 1.6); }
    if (pop[GTR] > .02) flyingV(mul(at(-.48, .98, 0), M(0, 0, 0, .55, Math.PI)), "#0c0b0e", 1.05 * pop[GTR]);
    if (pop[HOOPS] > .02) { const d = Math.abs(Math.sin(time * (run > .1 ? 6.5 : 4))), m = at(.34, .14 + d * .62, .5, -time * 4); basketball(m, .3 * pop[HOOPS]); }
    if (pop[NBS] > .02) put(BOX, at(-.3, .78, 0, -.35 - run * .7 + Math.sin(time * 7) * .06), .05, 1.05 * pop[NBS], .62, "#ffc21f");
    // the robot, later able to think and fly
    const tr = trail[clamp(Math.round(13), 0, 89)], smart = pop[AI]; if (pop[ROB] > .02) { const p = pop[ROB], fy = tr.y + smart * (1.15 + Math.sin(time * 2.4) * .12), R = mul(M(tr.x, fy, .55 * (1 - smart * .4), 0, me.x > tr.x ? -.45 : .45 - Math.PI, 0), [p, 0, 0, 0, p, 0, 0, 0, p, 0, 0, 0]), b = (g, x, y, z, a, h, d, c, e, rx = 0, rz = 0) => put(g, mul(R, M(x, y, z, rx, 0, rz)), a, h, d, c, e);
      b(BOX, 0, .42, 0, .5, .38, .44, "#f4f0e6"); b(BOX, .02, .78, 0, .4, .3, .38, "#f4f0e6"); b(BOX, .21, .78, 0, .03, .19, .3, "#12181c"); [-.08, .08].forEach(z => b(BALL, .23, .79, z, .06, .1, .08, smart > .5 ? "#ff6bf0" : "#58e0ff", 4)); b(CYL, 0, 1.02, 0, .03, .2, .03, "#8a8f96"); b(BALL, 0, 1.14, 0, .1, .1, .1, "#ffc93c", 3);
      if (smart < .7) [-.26, .26].forEach(z => { b(CYL, .15, .15, z, .3, .1, .3, "#2b2f34", 0, Math.PI / 2); b(CYL, -.17, .15, z, .3, .1, .3, "#2b2f34", 0, Math.PI / 2); });
      if (smart > .05) { b(CONE, 0, .1, 0, .3 * smart, .26, .3 * smart, "#7be8ff", 3, Math.PI); for (let i = 0; i < 6; i++) { const a = time * 1.6 + i * 1.047; b(BALL, Math.cos(a) * .55, .86 + Math.sin(a * 2) * .08, Math.sin(a) * .55, .09 * smart, .09 * smart, .09 * smart, i % 2 ? "#ff6bf0" : "#7be8ff", 4); } } }
    // the class
    [["#2d7be0", "#f0c39e", "#5b3a22"], ["#ffc21f", "#8d5a3c", "#17100e"], ["#2fae5c", "#f5cfae", "#c9822f"]].forEach(([shirt, skin, hair], i) => { const o = { shirt, skin, hair, legs: "#3b4252", shoes: "#f2f2f2", run: 0, walk: 0 }, joined = pop[UNI], seat = [X(UNI) + 24 + i * 2, 0, -3.1];
      if (!party[UNI]) { if (Math.abs(me.x - seat[0]) < 34) person(mul(M(...seat, 0, me.x > seat[0] - 5 && press ? -Math.PI / 2 : -Math.PI / 2, 0), [.74, 0, 0, 0, .74, 0, 0, 0, .74, 0, 0, 0]), { ...o, wave: press && Math.abs(me.x - seat[0]) < 3 }); }
      else { const n = 24 + i * 10, t = trail[n], u = trail[n + 2], sp = clamp(Math.abs(me.vx) / 6), z = mix(-3, -.55 + i * .5, joined), k = .74; person(mul(M(mix(X(UNI) + 24 + i * 2, t.x, joined), t.y, z, 0, me.face > 0 ? -.4 : .4 - Math.PI, 0), [k, 0, 0, 0, k, 0, 0, 0, k, 0, 0, 0]), { ...o, run: sp, walk: me.walk * 1.3 + i * 2, air: Math.abs(t.y - u.y) > .1 && t.y > .1, wave: done && sp < .1 }); } });
    if (pop[DEV] > .02) GAMES.forEach((c, i) => { const a = time * .9 + i * Math.PI * 2 / GAMES.length; put(BOX, M(me.x + Math.cos(a) * 1.25, me.y + 1.9 + Math.sin(time * 1.7 + i) * .12, Math.sin(a) * 1.25, .4, time + i, .5), .2 * pop[DEV], .2 * pop[DEV], .2 * pop[DEV], c, 1.2); });
  }
  // The masked order of Mechanis Obscura: black masks, long coats. They watch you, and they obey: jump, and they bow
  let bow = 0;
  function masks(x) {
    bow += ((me.air && !me.lock && Math.abs(me.x - x - 4.2) < 5 ? .55 : 0) - bow) * .12;
    [[1.3, -3.2, 1.22, 1], [7.1, -3.2, 1.22, 1], [2.25, -4.5, 1.32, 0], [6.15, -4.5, 1.32, 0]].forEach(([a, z, s, lamp], i) => {
      const turn = clamp(Math.atan2(me.x - x - a, 1 - z), -1, 1), sway = Math.sin(time * .9 + i * 1.7) * .012, S = [s, 0, 0, 0, s, 0, 0, 0, s, 0, 0, 0], B = mul(M(x + a, .03, z, 0, turn * .35, sway), S), T = mul(B, M(0, .8, 0, bow * .7)), H = mul(T, M(0, .72, .02, bow, turn * .65)), b = (m, g, px, py, pz, w, h, d, c, e = 0, rx = 0, rz = 0) => put(g, mul(m, M(px, py, pz, rx, 0, rz)), w, h, d, c, e), K = "#12100f", D = "#0a0808";
      b(B, CONE, 0, .74, 0, .86, 1.5, .74, K); b(B, BOX, 0, .5, .3, .03, .9, .05, D, 0, -.24); b(T, BOX, 0, .22, 0, .56, .66, .36, K); b(T, BOX, 0, .5, 0, .74, .14, .42, D); b(T, BOX, 0, .24, .185, .05, .6, .02, D); [.05, .22, .39].forEach(h => b(T, BALL, .07, h, .19, .045, .045, .03, "#c8963c"));
      [-1, 1].forEach(k => { b(T, BOX, k * .15, .62, .05, .1, .2, .34, K, 0, 0, k * -.3); const lift = lamp && k * (a > 4 ? -1 : 1) > 0, A = mul(T, M(k * .36, .5, 0, lift ? -.95 : -.08, 0, k * .06)); b(A, BOX, 0, -.27, 0, .17, .6, .2, K); b(A, BALL, 0, -.6, 0, .14, .14, .14, "#0c0b0c");
        if (lift) { const h = [0, 1, 2].map(n => A[9 + n] + A[3 + n] * -.62), P = M(h[0], h[1], h[2], 0, 0, Math.sin(time * 1.3 + i) * .06), l = (g, py, w, t, d, c, e) => put(g, mul(P, M(0, py, 0)), w, t, d, c, e); l(CYL, -.1, .02, .2, .02, "#2b2624"); l(CONE, -.24, .26, .12, .26, "#2b2624"); l(CYL, -.4, .15, .22, .15, "#ffc070", 3.4); [-.09, .09].forEach(u => [-.09, .09].forEach(w => put(BOX, mul(P, M(u, -.4, w)), .02, .24, .02, "#2b2624"))); l(CYL, -.53, .26, .05, .26, "#2b2624"); } });
      b(H, BALL, 0, .2, -.03, .48, .56, .5, D); b(H, BALL, 0, .17, .07, .37, .47, .4, "#17171c"); b(H, BOX, 0, .15, .275, .05, .13, .06, "#24242b"); [-.085, .085].forEach(u => { b(H, BOX, u, .2, .25, .09, .035, .03, "#050506"); b(H, BOX, u, .245, .25, .1, .02, .04, "#24242b"); }); b(H, BOX, 0, .045, .245, .1, .018, .03, "#050506");
      [[0, .3, .13, 0], [-.032, .355, .125, -.53], [.032, .355, .125, .53]].forEach(([u, h, w, r]) => b(H, BOX, u, h, .268 - (h - .3) * .5, r ? .016 : w, r ? w : .016, .02, "#ffe9c4", 1.1, 0, r)); b(H, BALL, 0, .342, .262, .035, .03, .02, "#ffe9c4", 1.1); }); // the sign on the forehead
  }
  function props() {
    const near = (x, r = 30) => Math.abs(cam.x - x) < r;
    shots.forEach(b => { const t = b.t, u = Math.min(t, 1), y = t < 1 ? mix(b.y, RIM, u) + 4 * 1.5 * u * (1 - u) : Math.max(.15, RIM - 11 * (t - 1) * (t - 1) - 2.4 * (t - 1)); basketball(M(mix(b.x, HOOP, u), y, 0, 0, 0, t * 9), .34); });
    if (near(X(GTR) + 15, 42)) { // the band, the lights and the flames
      const x = X(GTR), beat = time * 5.2, hit = Math.sin(beat * 2), rock = p => -Math.abs(Math.sin(beat / 2 + p)) * .4;
      const member = (i, y, z, [wide, tall], o) => person(mul(M(x + BAND[i][1], .7 + y, z, 0, -Math.PI / 2 + (o.turn || 0), 0), [wide, 0, 0, 0, tall, 0, 0, 0, wide, 0, 0, 0]), { skin: "#e8b08c", legs: "#26262c", shoes: "#0f0f12", run: 0, walk: 0, ...o });
      const strum = s => s > 0 ? [.59 + hit * .1, .43] : [.95, .1], sling = (at, up = -1.2) => mul(at(.29, .8, .08), M(0, 0, 0, up));
      if (SHOW_BAND) { spot = .55;
      bass(sling(member(0, 0, -5.9, [1.13, .95], { shirt: "#1d5a36", sleeve: "short", hair: "#15110f", cut: "short", legs: "#2b3347", pose: strum, nod: rock(1), turn: .2 })), "#7a431f"); // Harrys
      const wild = member(1, Math.abs(Math.sin(beat / 2)) * .22, -5.3, [1, 1], { shirt: "#121115", sleeve: "none", hair: "#c79a4e", tip: "#f0cf7c", cut: "quiff", legs: "#3a4868", slim: .145, nod: hit * .08, turn: Math.sin(beat / 4) * .35, pose: s => s > 0 ? [2.02, .5] : [2.75 + hit * .2, .25] }); // Mitsos
      put(BALL, wild(.36, 1.44, .02), .13, .13, .13, "#4a4652"); put(BOX, wild(.37, 1.34, .08, .5), .05, .17, .05, "#17141a");
      const drum = member(2, .64, -8.5, [1, 1], { shirt: "#141317", sleeve: "short", hair: "#17100e", cut: "curls", nod: rock(0) * .6, pose: s => [.95 + Math.max(0, Math.sin(beat * 2 + (s > 0 ? 0 : Math.PI))) * .7, .12] }); // Polydoros
      [-1, 1].forEach(s => { const r = .95 + Math.max(0, Math.sin(beat * 2 + (s > 0 ? 0 : Math.PI))) * .7; put(BOX, mul(drum(0, 1.17, s * .31, r, .12), M(.2, -.56, 0, 0, 0, .25)), .46, .035, .035, "#e8cfa0"); });
      const calm = member(3, 0, -5.3, [.96, 1.03], { shirt: "#a3122c", hair: "#3f2616", mid: "#7a4c28", tip: "#c08a4e", cut: "long", legs: "#20222c", slim: .145, nod: Math.sin(beat / 4) * .05, turn: Math.sin(beat / 8) * .15, pose: s => s > 0 ? [1.5, .5] : [1.25, -.5] }); // Timmy
      put(BALL, calm(.42, 1.36, 0), .12, .12, .12, "#3a3640");
      flyingV(sling(member(4, 0, -5.9, [.93, 1.13], { shirt: "#8fcdf2", sleeve: "short", hair: "#e6c26c", cut: "short", legs: "#2b3347", pose: strum, nod: rock(2), turn: -.2 })), "#f4f2f5", 1.1); spot = 0; /* Mike */ } else put(BALL, M(x + BAND[3][1], 2.14, -4.86), .15, .15, .15, "#4a4652"); // an empty stage: the microphone waits on its stand
      put(CYL, M(x + BAND[3][1], 1.4, -4.86), .04, 1.4, .04, "#a8a4ac"); put(CYL, M(x + BAND[3][1], .73, -4.86), .5, .05, .5, "#3a3640");
      for (let i = 0; i < 9; i++) { const a = x + 5 + i * 2.62, on = .5 + .5 * Math.sin(beat / 2 + i * 1.9), c = ["#ff2f3f", "#ffb347", "#ff6bf0"][i % 3]; put(CYL, M(a, 6.25, -8.4, .6, 0, Math.sin(time * 1.3 + i) * .4), .4, .5, .4, "#26232b"); put(BALL, M(a, 6, -8.2), .34, .34, .34, c, 1 + on * 6); }
      [4.2, 10.95, 20.25, 26.9].forEach((a, i) => { const h = Math.max(0, Math.sin(beat / 4 + (i % 2) * Math.PI)) * 1.7; if (h > .1) { put(CONE, M(x + a, .7 + h / 2, -4.7), .5, h, .5, "#ff7a1f", 3); put(CONE, M(x + a, .7 + h * .3, -4.68), .3, h * .6, .32, "#ffe08a", 5); } put(CYL, M(x + a, .75, -4.7), .5, .12, .5, "#3a3640"); });
    }
    if (near(X(CS) + 6, 40)) put(BOX, M(X(CS) + 7.4, 2.75, -7.04), 5.7, 3.7, .06, "#ffffff", smooth((me.x - X(CS) + 3) / 5), 6); // University of Macedonia: the screen switches on
    if (near(X(AI) + 5, 40)) { // Aristotle University: its seal in light, over the water
      const x = X(AI) + 4.4, on = smooth((me.x - X(AI) + 4) / 6); put(BOX, M(x, 3.25, -6.6, 0, Math.sin(time * .35) * .22), 5, 5, .02, "#ff5c63", on, 7); put(CYL, M(x, -.3, -6.6), 2.6, .5, 2.6, "#241a55"); put(CYL, M(x, -.03, -6.6), 1.9, .06, 1.9, "#ff5c63", .4 + on * 1.8);
      for (let i = 0; i < 16; i++) { const t = (time * .22 + rnd(i)) % 1, a = rnd(i + 30) * 6.28 + time * .4, r = .3 + t * 1.6; put(BALL, M(x + Math.cos(a) * r, t * 1.5, -6.6 + Math.sin(a) * r * .4), .06, .06, .06, "#ff9aa0", 3 * on * (1 - t)); } }
    if (near(X(CS) + 15, 45)) { keys.forEach((k, i) => { put(BOX, M(k.x, k.y / 2 - .1, 0), 1.72, k.y + .2, 2.3, "#1b2b26"); put(BOX, M(k.x, k.y - .05, 0), 1.6, .12, 2.1, k.down > .1 ? "#35ffa0" : "#dfe9e2", k.down * 3); put(BOX, M(k.x, k.y + .02, .2), .5, .03, .14, "#0d1613"); if (i % 2) put(BOX, M(k.x, k.y + .02, .2), .14, .031, .5, "#0d1613"); });
      for (let i = 0; i < 26; i++) { const x = X(CS) + 11 + i * .9, y = (rnd(i) * 9 + time * (.3 + rnd(i + 5) * .5)) % 9, z = -3.2 - rnd(i + 8) * 1.6, e = 1.6 * Math.sin(y / 9 * Math.PI); if (i % 2) put(BOX, M(x, y, z), .08, .34, .06, "#35ffa0", e); else { [-.11, .11].forEach(d => put(BOX, M(x + d, y, z), .06, .34, .06, "#35ffa0", e)); [-.15, .15].forEach(d => put(BOX, M(x, y + d, z), .2, .06, .06, "#35ffa0", e)); } } }
    if (near(X(ROB) + 17, 40)) { const x = X(ROB); [[4, 4.6, 2.6, 1, "#2d7be0"], [6.3, 6.1, 1.7, -1.53, "#ffc21f"], [27, 4.4, 3, .8, "#e8432e"], [29.7, 5.9, 1.8, -1.33, "#f4f0e6"], [24.3, 6.4, 2, 1, "#2fae5c"]].forEach(([a, y, r, v, c]) => { put(CYL, M(x + a, y, -6.2, Math.PI / 2), r * .82, .3, r * .82, c); put(CYL, M(x + a, y, -6.05, Math.PI / 2), r * .25, .4, r * .25, "#5a5f66"); for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283 + time * v * .7; put(BOX, M(x + a + Math.cos(t) * r * .45, y + Math.sin(t) * r * .45, -6.2, 0, 0, t), r * .16, r * .11, .28, c); } });
      // two bones that always reach the platform
      const bx = x + 12.2, bz = -2.6, by = .7, tx = x + 15.8, ty = lift.y - .25, tz = -.6, d = [tx - bx, ty - by, tz - bz], L = Math.hypot(...d), a = 3.1, h = Math.sqrt(Math.max(.05, a * a - L * L / 4)), mid = [bx + d[0] / 2 - .5 * h * .6, by + d[1] / 2 + h * .95, bz + d[2] / 2 - .3 * h]; put(CYL, M(bx, .35, bz), 1.6, .7, 1.6, "#2b2f34"); put(BALL, M(bx, by, bz), .8, .8, .8, "#ff8a1f"); [[[bx, by, bz], mid, .36], [mid, [tx, ty, tz], .28]].forEach(([p, q, r]) => put(CYL, ...rod(p, q, r), "#ff8a1f")); put(BALL, M(...mid), .55, .55, .55, "#2b2f34"); put(BALL, M(tx, ty, tz), .42, .42, .42, "#2b2f34"); put(BOX, M(x + 15.8, lift.y - .1, 0), 2.8, .2, 2.4, "#f4f0e6"); put(BOX, M(x + 15.8, lift.y - .1, 1.22), 2.6, .08, .04, "#ffc93c", 2);
      for (let i = 0; i < 3; i++) { const t = time * .5 + i * 2.1, rx = x + 7 + i * 9 + Math.cos(t) * 1.5, rz = -3 + Math.sin(t) * .55; put(BOX, M(rx, .3, rz, 0, -t - 1.57), .7, .3, .5, ["#e8432e", "#2d7be0", "#2fae5c"][i]); put(BOX, M(rx, .55, rz, 0, -t - 1.57), .3, .22, .34, "#f4f0e6"); [-.24, .24].forEach(o => put(CYL, M(rx - Math.sin(t) * 0, .16, rz + o, Math.PI / 2), .32, .1, .32, "#22262b")); } }
    if (near(X(AI) + 17, 40)) { const pulse = L => steps[L].lit; wires.forEach(([p, q, L, o]) => { const e = pulse(L); put(CYL, ...rod(p, q, .035), "#7a5cff", .35 + e * 1.1); const t = (time * .35 + o) % 1; put(BALL, M(...p.map((v, i) => mix(v, q[i], t))), .13, .13, .13, e > .1 ? "#ff9df6" : "#8fdcff", 3 + e * 3); });
      net.forEach((l, L) => l.forEach((p, i) => { if (i) put(BALL, M(...p), .62, .62, .62, steps[L].lit > .1 ? "#ff6bf0" : "#7a5cff", .5 + steps[L].lit * 1.6); })); steps.forEach(s => { put(CYL, M(s.x, s.y - .14, 0), 2.7, .28, 2.7, "#3b2a86"); put(CYL, M(s.x, s.y - .01, 0), 2.3, .05, 2.3, s.lit > .1 ? "#ff6bf0" : "#8f7bff", .5 + s.lit * 1.8); put(BALL, M(s.x, s.y - .5, 0), 1.5, 1, 1.5, "#5b3fd0", .3 + s.lit); }); }
    if (near(PLAY, 45)) { const y = press ? .32 : .46; put(BOX, M(PLAY, y, 0), 2.5, .24, 2.2, press ? "#2f8fff" : "#5b6168", press ? 1.4 : 0); for (let i = 0; i < 6; i++) put(BOX, M(PLAY - .42 + i * .17, y + .14, 0), .16, .06, 1.05 * (1 - i / 6), "#ffffff", press ? 2 : .5);
      const gx = X(UNI) + 5, gy = 1.6 + Math.sin(time) * .15; put(BOX, M(gx, gy, -2.2, 0, press ? time * .8 : .5), 1.5, 1.5, 1.5, "#ff9d4d", 0, 4); [["#ff4d4d", [1, 0, 0]], ["#66e05a", [0, 1, 0]], ["#4d8dff", [0, 0, 1]]].forEach(([c, v]) => { const p = [gx, gy, -2.2], q = p.map((n, i) => n + v[i] * 2.1); put(CYL, ...rod(p, q, .09), c, 1.2); const t = rod(q, q.map((n, i) => n + v[i] * .45), .32); put(CONE, ...t, c, 1.2); }); }
    if (near(X(DEV) + 17, 40)) { const x = X(DEV); // Mechanis gears, the walking giant of Convergence, bubble wrap
      masks(x); [[1.68, 2.5, 2, 1], [2.05, 3.86, 1.05, -1.9], [6.72, 2.5, 2, -1], [6.35, 3.86, 1.05, 1.9]].forEach(([a, y, r, v]) => { put(CYL, M(x + a, y, -5.42, Math.PI / 2), r * .84, .28, r * .84, "#a8672a"); put(CYL, M(x + a, y, -5.26, Math.PI / 2), r * .3, .2, r * .3, "#c8963c"); for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283 + time * v * .6; put(BOX, M(x + a + Math.cos(t) * r * .46, y + Math.sin(t) * r * .46, -5.42, 0, 0, t), r * .15, r * .1, .22, "#c8842f"); } });
      const wx = x + 23.4 + Math.sin(time * .25) * 1.6, wy = 6.4 + Math.sin(time * 1.1) * .15; put(BALL, M(wx, wy, -9), 4.4, .9, 3, "#5a4468"); put(BALL, M(wx, wy + .3, -9), 2, .9, 1.6, "#5a4468"); put(CYL, M(wx + .4, wy + 1.3, -9), .08, 1.6, .08, "#5a4468"); [-1, 1].forEach((s, i) => [-1, 1].forEach((u, j) => { const ph = time * 1.1 + i * 3.14 + j * 1.6, f = [wx + s * 1.9 + Math.sin(ph) * .5, Math.max(0, Math.cos(ph)) * .6, -9 + u * 1.2], kn = [wx + s * 2.3, 3.5, -9 + u * 1.4]; put(CYL, ...rod([wx + s * 1.1, wy, -9 + u * .7], kn, .2), "#5a4468"); put(CYL, ...rod(kn, f, .14), "#5a4468"); put(BALL, M(...kn), .36, .36, .36, "#5a4468"); }));
      bubbles.forEach(b => put(BALL, M(b.x, .06, b.z), .44, b.pop ? .05 : .4, .44, b.gold ? "#ffc21f" : b.pop ? "#5f78b8" : "#b9ccff", b.gold ? .9 : 0)); }
    if (near(X(NBS) + 20, 45)) { const x = X(NBS) + 27.6; put(CYL, M(x, 6, -1.6), .14, 5.6, .14, "#e8d9c8"); for (let i = 0; i < 12; i++) put(BOX, M(x + .16 + i * .2, 8 + Math.sin(time * 4 - i * .55) * .035 * i, -1.6 + Math.cos(time * 4 - i * .55) * .02 * i), .21, 1.35, .05, i > 3 && i < 8 ? "#ffffff" : "#ff3b22", .15); }
    tokens.forEach((t, n) => { if (t.got || !near(t.x, 24)) return; const y = t.y + Math.sin(time * 2 + n) * .1; put(BOX, M(t.x, y, 0, .6, time * 1.5 + n, .78), .42, .42, .42, LEVELS[t.i].accent, 2.2); });
    sparks.forEach(s => { if (s.t > 0) { const r = .13 * s.t + .02; put(BOX, M(s.x, s.y, s.z, s.t * 6, s.t * 9), r, r, r, s.c, 3); } });
  }

  /* ---------- One frame ---------- */
  const zone = { fog: [0, 0, 0], sky: [0, 0, 0], sun: [0, 0, 0], amb: [0, 0, 0] };
  function weather() {
    const f = clamp(cam.x / LEN - .5, 0, N - 1), i = Math.min(N - 2, Math.floor(f)), t = smooth((f - i - .5) * 4.2 + .5); // colours turn over around each gate
    const pick = (l, k) => { let c = col(LEVELS[l][k]); if (l === UNI && played) { const real = col({ fog: "#8cc4e6", sky: "#1f78cf", sun: "#ffe9bd", amb: "#5f86b0" }[k]); c = c.map((v, n) => mix(v, real[n], smooth(played * 1.5))); } return c.map(v => v * (k === "sun" ? LEVELS[l].power : k === "amb" ? 1.15 : 1)); };
    for (const k in zone) { const a = pick(i, k), b = pick(i + 1, k); zone[k] = a.map((v, n) => mix(v, b[n], t)); } const S = [0, 0, 1, 1, 0, 0, 1, .25, 0]; return mix(S[i], S[i + 1], t);
  }
  // The band's names, written over their heads
  const names = !SHOW_BAND ? [] : BAND.map(([n]) => { const e = document.createElement("span"); e.textContent = n; $("names").append(e); return e; });
  function nameTags(V) { if (!SHOW_BAND) return; const on = smooth((13.5 - Math.abs(me.x - X(GTR) - 15.5)) / 3); $("names").style.opacity = on.toFixed(2); if (!on) return;
    BAND.forEach(([, a, y], i) => { const p = [X(GTR) + a, y, i === 2 ? -8.5 : -5.6], c = r => V[r] * p[0] + V[4 + r] * p[1] + V[8 + r] * p[2] + V[12 + r], w = c(3), u = (c(0) / w * .5 + .5) * canvas.clientWidth, v = (.5 - c(1) / w * .5) * canvas.clientHeight; names[i].style.transform = `translate(${u.toFixed(1)}px,${v.toFixed(1)}px) translate(-50%,-100%)`; names[i].hidden = aside() ? u < canvas.clientWidth * .47 : canvas.clientWidth < 700 && v < 300; /* never over the words */ }); }
  const aside = () => canvas.clientHeight < 500 ? .34 : 0; // phone held sideways: the words stand on the left, so the view moves right
  function draw() {
    size(); const asp = W / H, tall = asp < .9, stars = weather(); moving.forEach(m => m.n = 0); actors(); props(); cities();
    const near = Math.max(1 - Math.abs(cam.x - 5) / 13, 1 - Math.abs(cam.x - X(CS) - 5) / 13), wideShot = smooth(near * 1.6) * (tall ? 2 : 3.6), back = (tall ? 14.5 : 12.6) + wideShot + cam.far * (tall ? 13 : 5), sx = cam.px * .8, eye = [cam.x - 1.4 + sx, cam.y + (tall ? 4.6 : 3.9) + cam.py * .5, back], aim = [cam.x + .5, cam.y + (tall ? .35 : 1.45), 0], fv = 1 / Math.tan((tall ? 50 : 36) * Math.PI / 360), n = .5, f = 160;
    const V = mul4([fv / asp, 0, 0, 0, 0, fv, 0, 0, -aside(), tall ? .43 : 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0], look(eye, aim)), sun = unit([-.45, .95, .62]), c = [cam.x, 1, -3], L = mul4([1 / 19, 0, 0, 0, 0, 1 / 15, 0, 0, 0, 0, -1 / 30, 0, 0, 0, -1, 1], look(c.map((v, i) => v + sun[i] * 30), c));
    nameTags(V);
    geo.forEach((g, i) => { const a = packed[i], cnt = a.length / F, w = wide[i], lo = cam.x - 27 - w, hi = cam.x + 27 + w; let s = 0, e = cnt; while (s < cnt && a[s * F] < lo) s++; e = s; while (e < cnt && a[e * F] < hi) e++; const m = moving[i]; g.n = Math.min(3600, e - s + m.n); gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); gl.bufferData(gl.ARRAY_BUFFER, F * 4 * 3600, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a.subarray(s * F, e * F)); if (m.n) gl.bufferSubData(gl.ARRAY_BUFFER, (e - s) * F * 4, m.a.subarray(0, m.n * F)); });
    const all = () => geo.forEach(g => { gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, g.count, g.n); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, 1536, 1536); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.s.p); gl.uniformMatrix4fv(P.s.u.L, false, L); gl.uniform1i(P.s.u.sh, 1); all();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, shT);
    let u = P.w.u; gl.useProgram(P.w.p); gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.L, false, L); gl.uniform1i(u.sh, 0); gl.uniform1i(u.D, 0); gl.uniform1i(u.pic, 1); gl.uniform1i(u.band, 2); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.sunC, zone.sun); gl.uniform3fv(u.amb, zone.amb); gl.uniform3fv(u.fog, zone.fog); gl.uniform1f(u.T, time); gl.uniform1f(u.playR, press ? 1 + played * 75 : 0); gl.uniform1f(u.den, .048);
    const acc = col(LEVELS[level].accent); gl.uniform4fv(u.lamp, [me.x + .6, me.y + 1.6, 1.8, 1.6, X(DEV) + 10.6, 3, -2.8, 7, X(DEV) + 20, 1.6, -1.2, 5, X(DEV) + 4.2, 2.9, -2, 6]); gl.uniform3fv(u.lampC, [...acc.map(v => v * .5 + .5), 1, .85, .45, 1, .42, .12, 1, .62, .34]); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); all(); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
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
  canvas.addEventListener("pointerup", e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) return; const r = canvas.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width * 2 - 1 - aside(), tall = r.width / r.height < .9; goal = clamp(cam.x + .3 + nx * Math.tan((tall ? 25 : 18) * Math.PI / 180) * (tall ? 14.5 : 12.6) * r.width / r.height, -3, END); if ((e.clientY - r.top) / r.height < .4) jump(); start(); });
  quest.addEventListener("pointermove", e => { if (e.pointerType === "touch" || calmQ.matches) return; cam.px = e.clientX / innerWidth * 2 - 1; cam.py = 1 - e.clientY / innerHeight * 2; });

  show(0);
  try { init(); ready = true; new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (!seen) input.l = input.r = input.pad = 0; wake(); }).observe(canvas); canvas.addEventListener("webglcontextlost", () => { ready = false; quest.classList.add("nogl"); }); wake(); }
  catch (e) { console.info("Creator world: " + e.message); game.error = e.message; quest.classList.add("nogl"); canvas.remove(); $("now").innerHTML = '<p class="quest-t">Your browser can\'t show the 3D road, so here it is in writing.</p>'; }
})();
