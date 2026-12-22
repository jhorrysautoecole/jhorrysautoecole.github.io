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
