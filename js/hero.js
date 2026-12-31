/* Hero: the stretching wordmark and the scene that changes behind it. */
(function () {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const Motion = window.Motion = { on: !calm.matches, subs: [], set(v) { this.on = v; this.subs.forEach(s => s(v)); } };
  const hero = document.getElementById("hero");
  let visible = true;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(hero);

  /* ---------- Wordmark: every row has a fixed budget of width ---------- */
  const mark = document.getElementById("wordmark"), { glyph, NS } = window.Lettering;
  let rows = [], pointer = null, stretch = 0;
  function build() {
    mark.querySelectorAll("svg").forEach(s => s.remove());
    const W = mark.clientWidth, narrow = W < 700;
    const words = narrow ? ["NO", "BUDGET", "STUDIOS"] : ["NOBUDGETSTUDIOS"];
    const H = narrow ? Math.min(W * .2, innerHeight * .105) : Math.min(W * .15, innerHeight * .3);
    const t = narrow ? H * .17 : Math.min(W * .0125, H * .125), gap = t * .85;
    rows = words.map(word => {
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("aria-hidden", "true");
      svg.style.height = H + "px";
      // As in the logo: N, B and S are solid, the other letters are outlines (a white stroke with its inside cut away)
      const el = (n, to, a = {}) => { const o = document.createElementNS(NS, n); for (const k in a) o.setAttribute(k, a[k]); to.append(o); return o; };
      const line = Math.max(1.6, t * .15), id = "hollow" + word, mask = el("mask", svg, { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H });
      el("rect", mask, { width: W, height: H, fill: "#fff" }); const hollow = el("g", svg, { mask: `url(#${id})` });
      const letters = [...word].map((c, i) => {
        const solid = word.length < 8 ? !i : i === 0 || i === 2 || i === 8;
        return { c, k: 1, v: 0, x: 0, line, p: el("path", solid ? svg : hollow, { "stroke-width": t }), in: solid ? null : el("path", mask, { "stroke-width": t - 2 * line, class: "in" }) };
      });
      mark.append(svg);
      const free = W - letters.length * t - gap * (letters.length - 1);
      return { svg, letters, W, H, t, gap, free };
    });
    draw(0, true);
  }
  function draw(time, settle) {
    for (const r of rows) {
      const box = pointer && r.svg.getBoundingClientRect();
      const reach = r.W * .09;
      const near = box && pointer.y > box.top - 180;
      r.letters.forEach((l, i) => {
        if (l.c === "I") return;
        const own = l.c === "N" ? 1.25 : l.c === "T" ? .85 : 1; let goal = own;
        const mid = l.x + l.k / sum(r) * r.free / 2;
        if (near) goal += 2.1 * Math.exp(-(((pointer.x - box.left - mid) / reach) ** 2));
        else if (Motion.on) goal += .75 * Math.max(0, Math.sin(time / 1500 - i * .42)) ** 3;
        if (settle) { l.k = Motion.on ? goal : own; return; }
        l.v = (l.v + (goal - l.k) * .035) * .82; l.k += l.v;
      });
      const total = sum(r); let x = r.t / 2;
      for (const l of r.letters) {
        const w = l.c === "I" ? 0 : l.k / total * r.free;
        l.x = x;
        l.p.setAttribute("d", glyph(l.c, w, r.H - r.t, r.t));
        const at = `translate(${x.toFixed(2)} ${(r.t / 2).toFixed(2)})`; l.p.setAttribute("transform", at);
        if (l.in) { l.in.setAttribute("d", glyph(l.c, w, r.H - r.t, r.t, l.line)); l.in.setAttribute("transform", at); }
        x += w + r.t + r.gap;
      }
    }
  }
  const sum = r => r.letters.reduce((a, l) => a + (l.c === "I" ? 0 : l.k), 0);
  hero.addEventListener("pointermove", e => { if (e.pointerType !== "touch" && Motion.on) { pointer = { x: e.clientX, y: e.clientY }; wake(); } });
  hero.addEventListener("pointerleave", () => pointer = null);
  let lastW = 0;
  new ResizeObserver(() => { if (mark.clientWidth !== lastW) { lastW = mark.clientWidth; build(); } }).observe(mark);

  /* ---------- Scenes: WebGL stretch, with a plain cross-fade as fallback ---------- */
  const imgs = [...hero.querySelectorAll(".hero-scene img")], links = [...hero.querySelectorAll(".hero-games a")];
  const canvas = document.getElementById("heroCanvas");
  let cur = 0, prev = 0, start = -1e9, since = performance.now(), hold = false, gl = null, u = {}, tex = [];
  const DUR = 1300, STAY = 6500;

  function go(i) {
    if (i === cur || !imgs[i].complete) return;
    prev = cur; cur = i; start = since = performance.now();
    imgs.forEach((m, n) => m.classList.toggle("on", n === i));
    links.forEach((a, n) => a.classList.toggle("on", n === i));
    wake();
  }
  links.forEach((a, i) => {
    a.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") { hold = true; go(i); } });
    a.addEventListener("focus", () => { hold = true; go(i); });
    ["pointerleave", "blur"].forEach(ev => a.addEventListener(ev, () => { hold = false; since = performance.now(); }));
  });

  function initGL() {
    if (location.protocol === "file:") return; // browsers block image textures from local files
    const g = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!g) return;
    const vs = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
    const fs = `precision highp float;varying vec2 v;uniform sampler2D a,b;uniform vec2 ra,rb,res,m;uniform float p,z;
      vec2 cover(vec2 q,vec2 r){float s=res.x/res.y,i=r.x/r.y;vec2 k=s>i?vec2(1.,i/s):vec2(s/i,1.);return (q-.5)*k*z+.5+m;}
      void main(){float w=.38,f=p*(1.+2.*w)-w,d=v.x-f;
        float k=1.-smoothstep(0.,w,abs(d));k=k*k*(3.-2.*k);
        vec2 qa=vec2(mix(v.x,f+w,k),v.y),qb=vec2(mix(v.x,f-w,k),v.y);
        vec3 A=texture2D(a,cover(clamp(qa,0.,1.),ra)).rgb,B=texture2D(b,cover(clamp(qb,0.,1.),rb)).rgb;
        gl_FragColor=vec4(mix(B,A,smoothstep(-.09,.09,d)),1.);}`;
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
    const pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, vs)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return;
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, "p");
    const loc = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    ["a", "b", "ra", "rb", "res", "m", "p", "z"].forEach(n => u[n] = g.getUniformLocation(pr, n));
    g.uniform1i(u.a, 0); g.uniform1i(u.b, 1);
    gl = g;
    canvas.addEventListener("webglcontextlost", () => { gl = null; canvas.classList.remove("on"); });
  }
  function texture(i) {
    if (tex[i]) return tex[i];
    if (!imgs[i].complete || !imgs[i].naturalWidth) return null;
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imgs[i]);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    return tex[i] = t;
  }
  let mx = 0, my = 0;
  function scene(now) {
    if (!gl) return;
    const A = texture(prev), B = texture(cur); if (!A || !B) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.75), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    const q = Math.min(1, (now - start) / DUR), p = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2;
    const tx = pointer ? (pointer.x / innerWidth - .5) * .022 : 0, ty = pointer ? -(pointer.y / innerHeight - .5) * .022 : 0;
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B);
    gl.uniform2f(u.ra, imgs[prev].naturalWidth, imgs[prev].naturalHeight);
    gl.uniform2f(u.rb, imgs[cur].naturalWidth, imgs[cur].naturalHeight);
    gl.uniform2f(u.res, W, H); gl.uniform2f(u.m, mx, my);
    gl.uniform1f(u.z, .96); gl.uniform1f(u.p, Motion.on ? p : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.classList.add("on");
  }

  let raf = 0;
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (Motion.on && !hold && now - since > STAY) go((cur + 1) % imgs.length);
    links[cur].style.setProperty("--p", Motion.on && !hold ? Math.min(1, (now - since) / STAY) : 1);
    draw(now, !Motion.on); scene(now);
    if (visible && Motion.on) wake();
  }
  initGL();
  imgs.forEach(m => m.addEventListener("load", wake));
  addEventListener("resize", wake);
  const btn = document.getElementById("motion");
  const label = v => { btn.textContent = v ? "Pause motion" : "Play motion"; btn.setAttribute("aria-pressed", String(!v)); document.documentElement.classList.toggle("still", !v); };
  Motion.subs.push(v => { label(v); since = performance.now(); if (!v) pointer = null; wake(); });
  btn.addEventListener("click", () => Motion.set(!Motion.on));
  calm.addEventListener("change", () => Motion.set(!calm.matches));
  label(Motion.on);
  build(); wake();
})();
