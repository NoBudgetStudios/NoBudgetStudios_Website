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
      el.innerHTML = `<a class="btn btn-main" href="#newsletter">Tell me when it's on Steam<span class="sr">: ${name}</span></a><p class="wish-note">In development for Windows. The Steam page isn't open yet.</p>`;
      el.querySelector("a").addEventListener("click", () => {
        document.querySelectorAll('#newsForm [name="tag"]').forEach(b => b.checked = b.value === key);
        setTimeout(() => $("email").focus({ preventScroll: true }), window.Motion.on ? 700 : 0);
      });
    }
  });

  document.querySelectorAll("[data-steam]").forEach(el => {
    const key = el.dataset.steam, id = String(C.steam[key] || "").trim(); if (!/^\d+$/.test(id)) return el.remove();
    el.innerHTML = `<iframe src="https://store.steampowered.com/widget/${id}/?utm_source=website&utm_campaign=${key}" title="${el.dataset.name} on Steam" loading="lazy" width="646" height="190"></iframe>`;
  });

  /* ---------- Screenshot rows: previous and next buttons ---------- */
  document.querySelectorAll(".strip").forEach(row => {
    const bar = document.createElement("div"), name = row.getAttribute("aria-label"); bar.className = "strip-nav wrap";
    bar.innerHTML = ["Previous", "Next"].map(t => `<button type="button" aria-label="${t}: ${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5.500 4.500 12 11 18.500"/></svg></button>`).join(""); row.after(bar);
    const [back, next] = bar.children, imgs = [...row.children], edge = () => parseFloat(getComputedStyle(row).paddingLeft);
    const ends = () => { back.disabled = row.scrollLeft < 8; next.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8; };
    const go = d => { // bring the next picture to the left edge of the page grid
      const at = imgs.map(i => i.offsetLeft - row.offsetLeft - edge()), x = row.scrollLeft, to = d > 0 ? at.find(v => v > x + 12) : at.filter(v => v < x - 12).pop();
      row.scrollTo({ left: to ?? (d > 0 ? row.scrollWidth : 0), behavior: window.Motion && !window.Motion.on ? "auto" : "smooth" });
    };
    back.addEventListener("click", () => go(-1)); next.addEventListener("click", () => go(1));
    row.addEventListener("scroll", ends, { passive: true }); new ResizeObserver(ends).observe(row); ends();
  });

  /* ---------- Newsletter ----------
     Buttondown asks for a normal form post (not fetch), because it may need
     to show a captcha. So the last step opens in a new tab. */
  const form = $("newsForm"), note = $("newsNote"), user = (C.newsletter.buttondownUsername || "").trim();
  if (user && form) form.action = "https://buttondown.com/api/emails/embed-subscribe/" + encodeURIComponent(user);
  if (form) form.addEventListener("submit", e => {
    if (!user) { e.preventDefault(); note.textContent = "Sign-up isn't open yet, so your address was not saved. Please come back soon."; note.classList.add("say"); return; }
    note.textContent = "Finish signing up in the tab that just opened."; note.classList.add("say");
  });
  if (!user) console.info("NoBudgetStudios: add your Buttondown username in js/config.js to open the newsletter.");

  /* ---------- Footer ---------- */
  Object.entries(C.links).forEach(([n, url]) => { if (!url) return; const a = document.createElement("a"); a.href = url; a.textContent = n; if (/^http/.test(url)) { a.target = "_blank"; a.rel = "noopener"; } $("links").append(a); });
  $("year").textContent = new Date().getFullYear();
})();
