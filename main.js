/* Remplit les liens et contacts à partir de config.js */
(function () {
  var C = window.SITE_CONFIG || {};
  var wa = "https://wa.me/" + (C.WHATSAPP_NUMBER || "");
  document.querySelectorAll("[data-wa]").forEach(function (a) { a.href = wa; a.target = "_blank"; a.rel = "noopener"; });
  document.querySelectorAll("[data-wa-text]").forEach(function (s) { s.textContent = C.WHATSAPP_DISPLAY || ""; });
  document.querySelectorAll("[data-tiktok]").forEach(function (a) { a.href = C.TIKTOK_URL || "#"; });
  document.querySelectorAll("[data-fill]").forEach(function (el) { el.textContent = C[el.getAttribute("data-fill")] || ""; });
  document.querySelectorAll("[data-if]").forEach(function (el) {
    if (!C[el.getAttribute("data-if")]) el.remove();
  });
})();

/* Galerie : défilement de gauche à droite (désactivé si l'utilisateur limite les animations) */
(function () {
  var box = document.querySelector(".marquee");
  var btn = document.querySelector(".btn-pause");
  if (!box || !btn || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var track = box.querySelector(".track");
  Array.prototype.slice.call(track.children).forEach(function (fig) {
    var copy = fig.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.appendChild(copy);
  });
  box.classList.add("run");
  btn.hidden = false;
  btn.addEventListener("click", function () {
    var paused = box.classList.toggle("paused");
    btn.setAttribute("aria-pressed", String(paused));
    btn.textContent = paused ? "Reprendre le défilement" : "Mettre en pause";
  });
})();

/* Formations : choix par délai, apparition des cartes et prix animés */
(function () {
  var sec = document.getElementById("formations");
  var grid = sec && sec.querySelector(".cards");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.children);
  if (cards.length !== 4) return;

  var bar = document.createElement("div");
  bar.className = "chooser";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Choisir selon votre délai");
  bar.innerHTML = "<span>Vous voulez…</span>";
  [["2 semaines", 2], ["1 mois", 1], ["2 mois", 0], ["Reprendre le volant", 3]].forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = c[0];
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") !== "true";
      bar.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", String(on));
      grid.classList.toggle("choosing", on);
      cards.forEach(function (card, i) { card.classList.toggle("picked", on && i === c[1]); });
      if (on) cards[c[1]].scrollIntoView({ block: "nearest" });
    });
    bar.appendChild(b);
  });
  grid.parentNode.insertBefore(bar, grid);

  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  function count(card) {
    var node = card.querySelector(".price").firstChild;
    var text = node.textContent;
    var end = parseInt(text.replace(/\D/g, ""), 10);
    var start = null;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / 900, 1);
      if (p === 1) { node.textContent = text; return; }
      var v = Math.round(end * (1 - Math.pow(1 - p, 3)) / 1000) * 1000;
      node.textContent = String(v).replace(/\B(?=(\d{3})+$)/g, " ") + " FCFA";
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var seen = new IntersectionObserver(function (entries) {
    var delay = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      setTimeout(function () { e.target.classList.add("in"); count(e.target); }, delay);
      delay += 120;
    });
  }, { threshold: 0.25 });
  cards.forEach(function (card) { card.classList.add("reveal"); seen.observe(card); });
})();

/* Vidéo d'en-tête : non chargée en mode économie de données ou animations limitées */
(function () {
  var v = document.querySelector(".hero-video");
  var btn = document.querySelector(".video-toggle");
  if (!v || !btn) return;
  var saving = navigator.connection && navigator.connection.saveData;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  /* Connexion lente ou économie de données : image fixe, la vidéo se charge seulement sur demande */
  var net = navigator.connection;
  var slow = saving || (net && /(^|-)(2g|3g)$/.test(net.effectiveType || ""));
  function label() { btn.textContent = v.paused ? "Lire la vidéo" : "Pause vidéo"; }
  v.muted = true;
  v.addEventListener("play", label);
  v.addEventListener("pause", label);
  btn.addEventListener("click", function () { if (!v.getAttribute("src")) v.src = v.getAttribute("data-src");
    if (v.paused) v.play(); else v.pause(); });
  btn.hidden = false;
  if (slow) { label(); return; }
  v.src = v.getAttribute("data-src");
  var p = v.play();
  if (p && p.catch) p.catch(label);
})();

/* Apparition progressive des textes au défilement */
(function () {
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var groups = [
    [".trust li"], [".eyebrow"], [".sec h2"], [".sec-lead"], [".chooser"], [".exam h3"],
    [".exam li", "a-left"], [".exam .small"], [".facts li"], [".about p:not(.eyebrow)"],
    [".about .ticks li", "a-left"], [".about-photo figcaption", "a-left"], [".find"],
    [".steps li", "a-left"], [".ready h2"], [".ready p"]
  ];

  function count(node) {
    var text = node.textContent;
    var end = parseInt(text.replace(/\D/g, ""), 10);
    var start = null;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / 900, 1);
      if (p === 1) { node.textContent = text; return; }
      var v = Math.round(end * (1 - Math.pow(1 - p, 3)) / 1000) * 1000;
      node.textContent = String(v).replace(/\B(?=(\d{3})+$)/g, " ") + " FCFA";
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      seen.unobserve(el);
      el.classList.add("in");
      var price = el.matches(".exam li") && el.querySelector("b");
      if (price) count(price);
    });
  }, { threshold: 0.2 });

  groups.forEach(function (g) {
    document.querySelectorAll(g[0]).forEach(function (el) {
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      if (el.tagName === "LI") el.style.setProperty("--d", (i * 0.12) + "s");
      el.classList.add("a");
      if (g[1]) el.classList.add(g[1]);
      seen.observe(el);
    });
  });
})();

/* Icônes 3D : empile des copies pour donner de l'épaisseur, avec une face lisible à l'avant et à l'arrière */
document.querySelectorAll(".i3d > span").forEach(function (box) {
  var face = box.firstElementChild;
  function layer(z, flip, dark) {
    var c = face.cloneNode(true);
    c.style.transform = "translateZ(" + z + "px)" + (flip ? " rotateY(180deg)" : "");
    if (dark) { c.style.filter = "brightness(.55)"; c.style.backfaceVisibility = "visible"; }
    box.appendChild(c);
  }
  for (var z = -3; z <= 3; z++) layer(z, false, true);
  layer(4, false, false);
  layer(-4, true, false);
  box.removeChild(face);
});

/* Bouton flottant : affiché seulement une fois l'en-tête dépassé */
(function () {
  var hero = document.querySelector(".hero");
  var fab = document.getElementById("chat-launcher");
  if (!hero || !fab || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (entries) {
    fab.classList.toggle("away", entries[0].isIntersecting);
  }).observe(hero);
})();

/* Mesure d'audience GoatCounter : active seulement si config.js contient un code */
(function () {
  var code = (window.SITE_CONFIG || {}).GOATCOUNTER_CODE;
  if (!code) return;
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", "https://" + code + ".goatcounter.com/count");
  document.head.appendChild(s);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-wa]");
    if (a && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "clic-whatsapp", title: "clic-whatsapp", event: true });
  });
})();
