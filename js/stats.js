/* Visitor counting with GoatCounter: page visits and the clicks that matter. No cookies.
   The account name is `stats` in config.js; while it is empty nothing is counted. */
(function () {
  const C = window.NBS = window.NBS || {}, sent = new Set(), waiting = [];
  C.count = () => {};
  if (!C.stats) return;

  const ROOT = "/NoBudgetStudios_Website";
  const page = p => { p = p.split(/[?#]/)[0]; if (p.startsWith(ROOT)) p = p.slice(ROOT.length); return p.replace(/index\.html$/, "") || "/"; };
  window.goatcounter = { path: page, no_events: true };

  // Each event is sent once per page view. If the counter is blocked, nothing happens.
  C.count = (name, title) => {
    if (sent.has(name)) return; sent.add(name);
    const hit = { path: name, title: title || name, event: true };
    if (window.goatcounter.count) window.goatcounter.count(hit); else waiting.push(hit);
  };

  const load = () => {
    const s = document.createElement("script");
    s.async = true; s.src = "https://gc.zgo.at/count.js"; s.dataset.goatcounter = `https://${C.stats}.goatcounter.com/count`;
    s.onload = () => waiting.splice(0).forEach(h => window.goatcounter.count(h));
    document.head.append(s);
  };
  load(); // straight away, so that short visits count too; it does not hold up the page

  /* ---------- Links and trailers ---------- */
  const game = (list, id) => Object.keys(list || {}).find(k => list[k] === id);
  function link(a) {
    const h = a.href, app = /store\.steampowered\.com\/app\/(\d+)/.exec(h);
    if (app) { const d = game(C.demo, app[1]); return d ? ["steam-demo-" + d, "Steam demo button"] : ["steam-" + (game(C.steam, app[1]) || app[1]), "Steam button"]; }
    if (h.includes("/press-kit/")) return ["press-kit", "Press kit button"];
    if (h.includes("drive.google.com")) return ["cv-download", "Download my CV"];
    if (h.startsWith("mailto:")) return ["email", "Email button"];
    if (h.includes("linkedin.com")) return ["linkedin", "LinkedIn button"];
  }

  /* ---------- Mini-games: the first real click or key press ---------- */
  const GAMES = { lock: "mechanis", rite: "sanctum", table: "nexus", walk: "vox", sheet: "bubbles", popOne: "bubbles", town: "convergence" };
  const PARTS = "#lock [role=button],#lock canvas,#rite button,#table button,#walkBtn,#sheet,#popOne,#townCanvas,#townBtn";
  function played(t) {
    const part = t.closest(PARTS); if (!part) return;
    const g = GAMES[part.closest(Object.keys(GAMES).map(k => "#" + k).join()).id];
    C.count("play-" + g, "Played the mini-game");
  }

  const click = e => {
    if (!e.target.closest || e.type === "auxclick" && e.button !== 1) return;
    const a = e.target.closest("a[href]"), l = a && link(a); if (l) C.count(...l);
    if (e.type === "auxclick") return;
    const f = e.target.closest("[data-film]"); if (f) C.count(f.dataset.film, f.dataset.title);
    played(e.target);
  };
  addEventListener("click", click, true); addEventListener("auxclick", click, true);
  addEventListener("keydown", e => { if (e.target.closest && /^(Enter| |ArrowLeft|ArrowRight)$/.test(e.key)) played(e.target); }, true);
})();
