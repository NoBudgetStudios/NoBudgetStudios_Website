/* Navigation, Steam wishlist and newsletter. */
(function () {
  const C = window.NBS, $ = id => document.getElementById(id);

  const nav = $("nav"), hero = $("hero") || $("quest");
  new IntersectionObserver(e => nav.classList.toggle("solid", !e[0].isIntersecting), { rootMargin: "-70px 0px 0px 0px" }).observe(hero);

  /* ---------- Steam ---------- */
  const STEAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.500 19.500 7" fill="none" stroke="currentColor" stroke-width="2.600"/></svg>';
  document.querySelectorAll("[data-wish]").forEach(el => {
    const key = el.dataset.wish, name = el.dataset.name, id = String(C.steam[key] || "").trim();
    if (/^\d+$/.test(id)) {
      const from = "utm_source=website&utm_campaign=" + key;
      const d = String((C.demo || {})[key] || "").trim();
      const demo = /^\d+$/.test(d) ? `<a class="btn btn-second" href="https://store.steampowered.com/app/${d}/?${from}" target="_blank" rel="noopener">Play the free demo<span class="sr"> (${name}, opens a new tab)</span></a>` : "";
      el.innerHTML = `<a class="btn btn-main" href="https://store.steampowered.com/app/${id}/?${from}" target="_blank" rel="noopener">${STEAM}Wishlist on Steam<span class="sr"> (${name}, opens a new tab)</span></a>${demo}`;
    } else {
      el.innerHTML = `<a class="btn btn-main" href="#newsletter">Tell me when it's on Steam<span class="sr">: ${name}</span></a>`;
      el.querySelector("a").addEventListener("click", () => {
        document.querySelectorAll('#newsForm [name="tag"]').forEach(b => b.checked = b.value === key);
        setTimeout(() => $("email").focus({ preventScroll: true }), window.Motion.on ? 700 : 0);
      });
    }
  });

  document.querySelectorAll("[data-steam]").forEach(el => {
    const key = el.dataset.steam, id = String(C.steam[key] || "").trim(); if (!/^\d+$/.test(id)) return el.remove();
    el.innerHTML = `<iframe src="https://store.steampowered.com/widget/${id}/?utm_source=website&utm_campaign=${key}" title="${el.dataset.name} on Steam" loading="lazy" width="646" height="190"></iframe>`;
    new ResizeObserver(() => el.style.setProperty("--fit", Math.min(1, el.clientWidth / 400))).observe(el);
  });

  /* ---------- One viewer per game: pick what it shows with the small pictures ---------- */
  document.querySelectorAll("[data-gallery]").forEach(g => {
    const panes = [...g.querySelectorAll(".pane")], bar = document.createElement("div"); let shot = 0;
    bar.className = "thumbs"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", g.dataset.gallery + ": choose what to see");
    panes.forEach((p, i) => {
      const b = document.createElement("button"), label = p.dataset.label; b.type = "button"; b.setAttribute("aria-pressed", !p.hidden);
      b.innerHTML = `<img src="assets/img/thumb/${p.dataset.thumb}.webp" width="320" height="180" loading="lazy" alt="">` + (label ? `<span>${label === "Film" ? '<i class="play" aria-hidden="true"></i>' : ""}${label}</span>` : `<span class="sr">Screenshot ${++shot}</span>`);
      b.addEventListener("click", () => { panes.forEach((q, k) => { q.hidden = k !== i; bar.children[k].setAttribute("aria-pressed", k === i); }); if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: b.offsetLeft - bar.offsetLeft - bar.clientWidth / 2 + b.offsetWidth / 2, behavior: window.Motion.on ? "smooth" : "auto" }); });
      bar.append(b);
    });
    g.append(bar);
  });

  /* ---------- Newsletter ----------
     The answers go to a Google Form. Google doesn't let the page read its reply,
     so only a failed connection can be noticed here. */
  const form = $("newsForm"), note = $("newsNote"), N = C.newsletter;
  if (form) form.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = form.querySelector("button"), label = btn.textContent, data = new URLSearchParams();
    data.append(N.email, form.email.value.trim());
    form.querySelectorAll('[name="tag"]:checked').forEach(b => data.append(N.games, b.parentNode.querySelector("span").textContent));
    const say = t => { note.textContent = t; note.classList.add("say"); };
    btn.disabled = true; btn.textContent = "Sending...";
    try {
      await fetch(`https://docs.google.com/forms/d/e/${N.form}/formResponse`, { method: "POST", mode: "no-cors", body: data });
      window.NBS.count?.("newsletter-signup", "Joined the newsletter"); btn.textContent = "Thank you!"; form.email.value = ""; say("You're on the list. I'll write when there's news."); fireworks(btn);
      setTimeout(() => { btn.disabled = false; btn.textContent = label; }, 6000);
    } catch (err) { btn.disabled = false; btn.textContent = label; say("That didn't go through. Please check your connection and try again."); }
  });

  // Fireworks for a new subscriber: for a few seconds it is night, rockets rise from the button and burst in the colours of the games
  function fireworks(from) {
    if (!window.Motion.on || document.querySelector(".fireworks")) return;
    const sky = document.createElement("div"), c = document.createElement("canvas"), g = c.getContext("2d"), d = Math.min(devicePixelRatio || 1, 1.5), w = innerWidth, h = innerHeight, r = from.getBoundingClientRect();
    sky.className = "fireworks"; sky.setAttribute("aria-hidden", "true"); sky.innerHTML = "<p>Thank you!<span>You just made my day.</span></p>"; sky.prepend(c); c.width = w * d; c.height = h * d; document.body.append(sky); requestAnimationFrame(() => sky.classList.add("on"));
    const COLORS = ["#ffc23a", "#ff4a2e", "#35c8ff", "#7dff6a", "#b56bff", "#ff8a1f", "#ff4f9e"], pick = a => a[Math.random() * a.length | 0], size = Math.min(1.25, .62 + w / 2200);
    const rockets = [.15, .4, .62, .95, 1.2, 1.5, 1.72, 2.1, 2.2, 2.3, 2.4].map((at, i, all) => ({ at, x0: r.left + r.width * (.2 + Math.random() * .6), y0: Math.min(r.top, h), x: w * (.1 + .8 * ((i * .382 + .5) % 1)), y: h * (.14 + Math.random() * .3), big: i >= all.length - 4 ? 1.3 : 1, done: false }));
    let sparks = [], start = 0, last = 0;
    const burst = k => {
      const a = pick(COLORS), b = pick(COLORS), ring = Math.random() < .25, willow = !ring && Math.random() < .35, n = Math.round(130 * size * k.big);
      for (let i = 0; i < n; i++) { const t = Math.random() * 6.283, v = (ring ? 400 + Math.random() * 30 : 480 * Math.sqrt(Math.random())) * size * k.big; sparks.push({ x: k.x, y: k.y, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 40, life: 1, fade: (willow ? .42 : .6) + Math.random() * .35, c: willow ? "#ffc23a" : i % 3 ? a : b, r: 1.5 + Math.random() * 1.5 }); }
      sparks.push({ x: k.x, y: k.y, life: 1, fade: 2.6, c: a, r: 210 * size * k.big, flash: true });
    };
    (function frame(now) {
      if (!start) start = last = now; const t = (now - start) / 1000, dt = Math.min(.034, (now - last) / 1000); last = now;
      // the last picture fades instead of being wiped, so every spark leaves a tail
      g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1 - Math.exp(-dt * 10); g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      let busy = false;
      rockets.forEach(k => { if (k.done) return; busy = true; const u = (t - k.at) / .7, at = q => [k.x0 + (k.x - k.x0) * q, k.y0 + (k.y - k.y0) * (1 - (1 - q) ** 2)]; if (u < 0) return; if (u >= 1) { k.done = true; burst(k); return; }
        g.strokeStyle = "#ffdf9a"; g.globalAlpha = 1; g.lineWidth = 3; g.beginPath(); g.moveTo(...at(Math.max(0, u - .05))); g.lineTo(...at(u)); g.stroke(); });
      sparks = sparks.filter(p => (p.life -= dt * p.fade) > 0);
      sparks.forEach(p => {
        if (p.flash) { const f = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); f.addColorStop(0, p.c); f.addColorStop(1, p.c + "00"); g.globalAlpha = p.life * p.life * .018; g.fillStyle = f; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); return; }
        const x = p.x, y = p.y, drag = Math.exp(-dt * 2); p.vx *= drag; p.vy = p.vy * drag + 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const a = Math.min(1, p.life * 1.6) * (p.life < .45 && Math.random() < .35 ? .25 : 1); g.strokeStyle = p.c; g.beginPath(); g.moveTo(x, y); g.lineTo(p.x, p.y); g.globalAlpha = a * .28; g.lineWidth = p.r * 4.5; g.stroke(); g.globalAlpha = a; g.lineWidth = p.r; g.stroke(); if (p.life > .55) { g.strokeStyle = "#fff"; g.globalAlpha = (p.life - .55) * 1.1; g.stroke(); } });
      if (t > 4.3) sky.classList.remove("on");
      if (busy || t < 5.1) requestAnimationFrame(frame); else sky.remove();
    })(performance.now());
  }

  /* ---------- Footer ---------- */
  Object.entries(C.links).forEach(([n, url]) => { if (!url) return; const a = document.createElement("a"); a.href = url; a.textContent = n; if (/^http/.test(url)) { a.target = "_blank"; a.rel = "noopener"; } $("links").append(a); });
  $("year").textContent = new Date().getFullYear();
})();
