/* Letters drawn as single strokes, so they can stretch without distorting.
   Each function gets a width and height and returns an SVG path. */
(function () {
  const f = n => n.toFixed(2);
  const G = {
    N: (w, h, k) => { // the diagonal stays inside the two uprights; its ends are clipped by the svg
      const H = h + 2 * k, e = k * Math.hypot(w, H) / H, x1 = e - k, x2 = w + k - e, s = (x2 - x1) / H * k;
      return `M0 ${f(h + k)}V${f(-k)}M${f(w)} ${f(h + k)}V${f(-k)}M${f(x1 - s)} ${f(-2 * k)}L${f(x2 + s)} ${f(h + 2 * k)}`; },
    M: (w, h, k) => `M0 ${f(h + k)}V0H${f(w)}V${f(h + k)}M${f(w / 2)} 0V${f(h * .62)}`,
    C: (w, h, k, r) => `M${f(w)} ${f(h * .27)}V${f(r)}Q${f(w)} 0 ${f(w - r)} 0H${f(r)}Q0 0 0 ${f(r)}V${f(h - r)}Q0 ${f(h)} ${f(r)} ${f(h)}H${f(w - r)}Q${f(w)} ${f(h)} ${f(w)} ${f(h - r)}V${f(h * .73)}`,
    H: (w, h, k) => `M0 ${f(-k)}V${f(h + k)}M${f(w)} ${f(-k)}V${f(h + k)}M0 ${f(h / 2)}H${f(w)}`,
    A: (w, h, k, r) => `M0 ${f(h + k)}V${f(r)}Q0 0 ${f(r)} 0H${f(w - r)}Q${f(w)} 0 ${f(w)} ${f(r)}V${f(h + k)}M0 ${f(h * .58)}H${f(w)}`,
    I: (w, h, k) => `M0 ${f(-k)}V${f(h + k)}`,
    T: (w, h, k) => `M${f(-k)} 0H${f(w + k)}M${f(w / 2)} 0V${f(h + k)}`,
    E: (w, h, k, r, e = 0) => `M${f(w + k)} 0H0V${f(h)}H${f(w + k)}M0 ${f(h / 2)}H${f(w * .88 - e)}`,
    V: (w, h) => `M0 0L${f(w / 2)} ${f(h)}L${f(w)} 0`,
    U: (w, h, k, r) => `M0 ${f(-k)}V${f(h - r)}Q0 ${f(h)} ${f(r)} ${f(h)}H${f(w - r)}Q${f(w)} ${f(h)} ${f(w)} ${f(h - r)}V${f(-k)}`,
    O: (w, h, k, r) => `M${f(r)} 0H${f(w - r)}Q${f(w)} 0 ${f(w)} ${f(r)}V${f(h - r)}Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)}H${f(r)}Q0 ${f(h)} 0 ${f(h - r)}V${f(r)}Q0 0 ${f(r)} 0Z`,
    D: (w, h, k, r) => `M0 0H${f(w - r)}Q${f(w)} 0 ${f(w)} ${f(r)}V${f(h - r)}Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)}H0Z`,
    B: (w, h, k, r) => { const m = h * .48, q = Math.min(r, m / 2), v = w * .94;
      return `M0 0H${f(v - q)}Q${f(v)} 0 ${f(v)} ${f(q)}V${f(m - q)}Q${f(v)} ${f(m)} ${f(v - q)} ${f(m)}H0M${f(v - q)} ${f(m)}H${f(w - q)}Q${f(w)} ${f(m)} ${f(w)} ${f(m + q)}V${f(h - q)}Q${f(w)} ${f(h)} ${f(w - q)} ${f(h)}H0V${f(-k)}`; },
    G: (w, h, k, r, e = 0) => `M${f(w)} ${f(h * .27 - e)}V${f(r)}Q${f(w)} 0 ${f(w - r)} 0H${f(r)}Q0 0 0 ${f(r)}V${f(h - r)}Q0 ${f(h)} ${f(r)} ${f(h)}H${f(w - r)}Q${f(w)} ${f(h)} ${f(w)} ${f(h - r)}V${f(h * .52)}H${f(w * .5 + e)}`,
    S: (w, h, k, r, e = 0) => { const m = h / 2, q = Math.min(r, m / 2);
      return `M${f(w)} ${f(h * .25 - e)}V${f(q)}Q${f(w)} 0 ${f(w - q)} 0H${f(q)}Q0 0 0 ${f(q)}V${f(m - q)}Q0 ${f(m)} ${f(q)} ${f(m)}H${f(w - q)}Q${f(w)} ${f(m)} ${f(w)} ${f(m + q)}V${f(h - q)}Q${f(w)} ${f(h)} ${f(w - q)} ${f(h)}H${f(q)}Q0 ${f(h)} 0 ${f(h - q)}V${f(h * .75 + e)}`; },
    Q: (w, h, k, r) => G.O(w, h, k, r) + `M${f(w * .6)} ${f(h * .7)}L${f(w + k)} ${f(h + k)}`,
    R: (w, h, k, r) => { const m = h * .52, q = Math.min(r, m / 2);
      return `M0 ${f(h + k)}V0H${f(w - q)}Q${f(w)} 0 ${f(w)} ${f(q)}V${f(m - q)}Q${f(w)} ${f(m)} ${f(w - q)} ${f(m)}H0M${f(w * .45)} ${f(m)}L${f(w)} ${f(h + k)}`; }
  };
  const NS = "http://www.w3.org/2000/svg";
  const glyph = (c, w, h, t, e = 0) => { // e: how far the ends draw back, for the hollow inside of an outlined letter
    const r = Math.min(w / 2, h / 2, Math.max(t * 1.5, h * .16));
    return G[c](Math.max(w, 0), h, t / 2 - e, r, e);
  };
  window.Lettering = { glyph, NS };

  // Small fixed words (navigation mark, receipt, Quiver title)
  document.querySelectorAll("svg[data-word]").forEach(svg => {
    const word = svg.dataset.word, t = +svg.dataset.stroke;
    const [, , W, H] = svg.getAttribute("viewBox").split(" ").map(Number);
    const gap = word === "QUIVER" ? 22 : word === "NBS" ? 6 : 12, h = word === "QUIVER" ? H - t * 2 - 4 : H - t;
    const n = [...word].filter(c => c !== "I").length;
    const w = (W - t * (word.length + (word === "QUIVER" ? 1 : 0)) - gap * (word.length - 1)) / n;
    let x = word === "QUIVER" ? t : t / 2;
    [...word].forEach(c => {
      const p = document.createElementNS(NS, "path"), cw = c === "I" ? 0 : w;
      p.setAttribute("d", glyph(c, cw, h, t));
      p.setAttribute("transform", `translate(${x.toFixed(2)} ${word === "QUIVER" ? t : t / 2})`);
      p.setAttribute("stroke-width", t);
      svg.append(p);
      x += cw + t + gap;
    });
  });
})();
