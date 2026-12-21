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
