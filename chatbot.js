/* Jae, assistant d'information et d'inscription — Auto-École Jhorry's
   Pas de dépendance. Les saisies sont affichées avec textContent (jamais innerHTML).
   Envoi : Formspree (JSON). Repli : message WhatsApp prérempli. */
(function () {
  "use strict";
  var C = window.SITE_CONFIG || {};
  var root = document.getElementById("chat");
  if (!root) return;
  var log = document.getElementById("chat-log");
  var inputBox = document.getElementById("chat-input");
  var launcher = document.getElementById("chat-launcher");
  var closeBtn = root.querySelector(".chat-close");

  var FORMATIONS = ["Formation normale", "Formation accélérée", "Formation express", "Recyclage", "Je ne sais pas encore"];
  var started = false, busy = false, sent = false, lastFocus = null;
  var data = {};
  var ref = "";
  var trap = null;

  /* Référence du reçu : JH-AAMMJJ-XXXX */
  function newRef() {
    var d = new Date(), two = function (n) { return (n < 10 ? "0" : "") + n; };
    var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", end = "";
    for (var i = 0; i < 4; i++) end += abc.charAt(Math.floor(Math.random() * abc.length));
    return "JH-" + String(d.getFullYear()).slice(2) + two(d.getMonth() + 1) + two(d.getDate()) + "-" + end;
  }
  /* Mesure d'audience : GA4, et GoatCounter si config.js contient un code */
  function track(name) {
    if (typeof window.gtag === "function") window.gtag("event", name.replace(/-/g, "_"));
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true });
  }

  /* Parcours : chaque étape pose une question et valide la réponse */
  var steps = [ /* la liste est filtrée si la formation est déjà connue */
    { key: "nom", ask: "Je vais vous poser quelques questions pour votre inscription.\n\nQuel est votre nom complet ?",
      type: "text", placeholder: "Nom et prénom", autocomplete: "name",
      validate: function (v) { return v.length >= 3 && /\S+\s+\S+|\S{3,}/.test(v) ? "" : "Indiquez votre nom (3 lettres minimum)."; } },
    { key: "telephone", ask: function () { return "Merci " + firstName(data.nom) + ". Quel est votre numéro WhatsApp ? Nous vous répondrons dessus."; },
      type: "tel", placeholder: "Ex. 066123456", autocomplete: "tel",
      normalize: normalizePhone,
      validate: function (v) { return normalizePhone(v) ? "" : "Numéro invalide. Exemple : 066123456 ou +241 66 12 34 56."; } },
    { key: "email", ask: C.SHEET_ENDPOINT ? "Votre adresse e-mail, pour recevoir un accusé de réception ? (facultatif)" : "Votre adresse e-mail ? (facultatif)", type: "text", placeholder: "Ex. nom@gmail.com", autocomplete: "email", optional: true,
      validate: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 80 ? "" : "Adresse e-mail invalide."; } },
    { key: "formation", ask: "Quelle formation vous intéresse ?", type: "choice", choices: FORMATIONS },
    { key: "code", ask: "Avez-vous déjà votre code (examen théorique) ?", type: "choice", choices: ["Oui", "Non", "En cours"] },
    { key: "quartier", ask: "Dans quel quartier de Libreville habitez-vous ? (facultatif)", type: "text", placeholder: "Ex. Akanda, Nzeng-Ayong…", optional: true,
      validate: function (v) { return v.length <= 80 ? "" : "Réponse trop longue."; } },
    { key: "disponibilite", ask: "Quand êtes-vous le plus disponible ?", type: "choice", choices: ["Matin", "Après-midi", "Soir", "Week-end", "Variable"] },
    { key: "message", ask: "Un message ou une question pour nous ? (facultatif)", type: "textarea", placeholder: "Votre message", optional: true,
      validate: function (v) { return v.length <= 500 ? "" : "500 caractères maximum."; } }
  ];
  var ALL_STEPS = steps.slice();
  var idx = 0;

  function firstName(n) { return (n || "").split(/\s+/)[0]; }

  function normalizePhone(v) {
    var d = String(v).replace(/[\s.\-()]/g, "");
    d = d.replace(/^\+?241/, "").replace(/^00241/, "");
    if (/^0\d{8}$/.test(d)) d = d.slice(1); // 066 87 71 05 -> 66 87 71 05
    if (!/^\d{8}$/.test(d)) return "";
    return "+241 " + d.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  }

  /* ---------- affichage ---------- */
  function add(text, who) {
    var el = document.createElement("div");
    el.className = "msg " + who;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function addNode(node) { log.appendChild(node); log.scrollTop = log.scrollHeight; }
  var turn = 0;
  function bot(text, cb) {
    var mine = ++turn;
    var t = document.createElement("div");
    t.className = "typing"; t.textContent = "L'assistant écrit…";
    addNode(t);
    setTimeout(function () { t.remove(); if (mine !== turn) return; add(text, "bot"); if (cb) cb(); }, 450);
  }
  if (window.ResizeObserver) new ResizeObserver(function () { log.scrollTop = log.scrollHeight; }).observe(inputBox);
  function clearInput() { while (inputBox.firstChild) inputBox.removeChild(inputBox.firstChild); }

  function renderChoice(step) {
    clearInput();
    var row = document.createElement("div");
    row.className = "row"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Choisissez une réponse");
    step.choices.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = c;
      b.addEventListener("click", function () { answer(c); });
      row.appendChild(b);
    });
    inputBox.appendChild(row);
    var first = row.querySelector("button"); if (first) first.focus();
  }

  function renderText(step) {
    clearInput();
    var form = document.createElement("form");
    form.noValidate = true;
    var field;
    if (step.type === "textarea") { field = document.createElement("textarea"); field.rows = 2; }
    else { field = document.createElement("input"); field.type = step.type === "tel" ? "tel" : "text"; if (step.type === "tel") field.inputMode = "tel"; }
    field.setAttribute("aria-label", typeof step.ask === "function" ? "Votre réponse" : step.ask.split("\n").pop());
    field.placeholder = step.placeholder || "";
    field.maxLength = step.type === "textarea" ? 500 : 80;
    if (step.autocomplete) field.autocomplete = step.autocomplete;
    if (step.type === "textarea") {
      // Entrée envoie, Maj+Entrée fait un retour à la ligne
      field.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
      });
    }
    var go = document.createElement("button");
    go.type = "submit"; go.className = "chip primary"; go.textContent = "Envoyer";
    form.appendChild(field); form.appendChild(go);
    var err = document.createElement("p");
    err.className = "err"; err.setAttribute("role", "alert");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = field.value.trim();
      if (!v && step.optional) { answer(""); return; }
      var msg = !v ? "Ce champ est nécessaire." : (step.validate ? step.validate(v) : "");
      if (msg) { err.textContent = msg; field.focus(); return; }
      answer(v);
    });
    inputBox.appendChild(form);
    if (step.optional) {
      var skip = document.createElement("button");
      skip.type = "button"; skip.className = "chip"; skip.style.marginTop = "8px"; skip.textContent = "Passer";
      skip.addEventListener("click", function () { answer(""); });
      inputBox.appendChild(skip);
    }
    inputBox.appendChild(err);
    field.focus();
  }

  function render(step) {
    if (step.type === "choice") renderChoice(step); else renderText(step);
  }

  /* ---------- déroulé ---------- */
  function ask() {
    var step = steps[idx];
    clearInput();
    var q = typeof step.ask === "function" ? step.ask() : step.ask;
    bot(q, function () { render(step); });
  }

  function answer(value) {
    var step = steps[idx];
    var stored = step.normalize ? step.normalize(value) : value;
    data[step.key] = stored;
    add(value === "" ? "(passé)" : stored, "me");
    clearInput();
    idx += 1;
    if (idx < steps.length) ask(); else recap();
  }

  function labelLines() {
    var lines = [
      "Nom : " + data.nom,
      "WhatsApp : " + data.telephone,
      "Formation : " + data.formation,
      "Code : " + data.code,
      "Quartier : " + (data.quartier || "non précisé"),
      "Disponibilité : " + data.disponibilite,
      "Message : " + (data.message || "aucun")
    ];
    if (data.email) lines.splice(2, 0, "E-mail : " + data.email);
    return lines;
  }

  function recap() {
    bot("Voici votre demande :\n\n" + labelLines().join("\n"), function () {
      clearInput();
      var wrap = document.createElement("div");
      var label = document.createElement("label");
      label.className = "consent";
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "chat-consent";
      var span = document.createElement("span");
      span.textContent = "J'accepte que l'Auto-École Jhorry's utilise ces informations pour me recontacter au sujet de mon inscription. Elles sont " + (aiReady() ? "traitées par Jae, une intelligence artificielle hébergée par Cloudflare, " : "") + "transmises par un service de formulaire en ligne (Formspree) et enregistrées dans un tableur Google Sheets et dans Airtable.";
      trap = document.createElement("input");
      trap.type = "text"; trap.name = "_gotcha"; trap.className = "hp"; trap.tabIndex = -1; trap.autocomplete = "off"; trap.setAttribute("aria-hidden", "true");
      label.appendChild(cb); label.appendChild(span);
      var err = document.createElement("p"); err.className = "err"; err.setAttribute("role", "alert");
      var row = document.createElement("div"); row.className = "row";
      var ok = document.createElement("button"); ok.type = "button"; ok.className = "chip primary"; ok.textContent = "Envoyer ma demande";
      var redo = document.createElement("button"); redo.type = "button"; redo.className = "chip"; redo.textContent = aiReady() ? "Corriger" : "Recommencer";
      ok.addEventListener("click", function () {
        if (!cb.checked) { err.textContent = "Cochez la case pour envoyer."; cb.focus(); return; }
        submit();
      });
      redo.addEventListener("click", function () {
        if (!aiReady()) { reset(); return; }
        clearInput(); bot("Que souhaitez-vous corriger ?", function () { messageForm(); });
      });
      row.appendChild(ok); row.appendChild(redo);
      wrap.appendChild(label); wrap.appendChild(trap); wrap.appendChild(row); wrap.appendChild(err);
      inputBox.appendChild(wrap);
      cb.focus();
    });
  }

  function whatsappLink() {
    var text = "Bonjour, je souhaite m'inscrire à l'Auto-École Jhorry's.\nRéférence : " + ref + "\n" + labelLines().join("\n");
    return "https://wa.me/" + (C.WHATSAPP_NUMBER || "") + "?text=" + encodeURIComponent(text);
  }

  function addWhatsAppLink(label) {
    var box = document.createElement("div");
    box.className = "msg bot";
    var a = document.createElement("a");
    a.href = whatsappLink(); a.target = "_blank"; a.rel = "noopener"; a.textContent = label;
    box.appendChild(a);
    addNode(box);
  }

  function configured() {
    var e = C.FORMSPREE_ENDPOINT || "";
    return /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(e) && e.indexOf("VOTRE_ID") === -1;
  }

  function submit() {
    if (busy || sent) return;
    busy = true;
    if (!ref) ref = newRef();
    var honey = trap ? trap.value : "";
    clearInput();
    add("Envoyer ma demande", "me");
    var wait = document.createElement("div"); wait.className = "typing"; wait.textContent = "Envoi en cours…";
    addNode(wait);

    function failed(reason) {
      busy = false; wait.remove();
      if (window.console && console.warn) console.warn("Chatbot : envoi non effectué (" + reason + ")");
      bot("Je n'ai pas pu envoyer votre demande automatiquement. Pour qu'elle nous parvienne, envoyez-la par WhatsApp : le message est déjà prêt.", function () {
        addWhatsAppLink("Envoyer par WhatsApp");
        var row = document.createElement("div"); row.className = "row";
        var retry = document.createElement("button"); retry.type = "button"; retry.className = "chip"; retry.textContent = "Réessayer l'envoi";
        retry.addEventListener("click", function () { submit(); });
        row.appendChild(retry); clearInput(); inputBox.appendChild(row);
      });
    }

    if (!configured()) { failed("formulaire Formspree non configuré"); return; }

    var payload = {
      _subject: "Nouvelle inscription " + ref + " — " + data.nom,
      reference: ref,
      nom: data.nom, telephone_whatsapp: data.telephone, formation: data.formation,
      code_obtenu: data.code, quartier: data.quartier || "", disponibilite: data.disponibilite,
      message: data.message || "", source: "Site Auto-École Jhorry's (assistant)",
      _gotcha: honey
    };
    if (data.email) payload.email = data.email;
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
    fetch(C.FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      sent = true; busy = false; wait.remove();
      track("inscription-envoyee");
      /* GA4 : inscription confirmée, sans nom, téléphone, e-mail ni référence */
      if (!honey && typeof window.gtag === "function") window.gtag("event", "generate_lead", { formation: data.formation });
      saveToSheet(payload);
      receipt();
    }).catch(function (e) { clearTimeout(timer); failed(e && e.message ? e.message : "erreur réseau"); });
  }

  /* Registre Google Sheet + accusé e-mail (facultatif, voir config.js) */
  function saveToSheet(payload) {
    if (!C.SHEET_ENDPOINT || payload._gotcha) return;
    fetch(C.SHEET_ENDPOINT, { method: "POST", mode: "no-cors", keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) }).catch(function () {});
  }

  /* Accusé de réception affiché à l'inscrit */
  function receipt() {
    var text = "✅ Accusé de réception\n\nMerci " + firstName(data.nom) + ", votre demande est bien envoyée.\n\nRéférence : " + ref +
      "\nFormation : " + data.formation + "\n\nL'auto-école vous répond sur WhatsApp au " + data.telephone + ".\nFaites une capture d'écran pour garder votre référence.";
    if (data.email && C.SHEET_ENDPOINT) text += "\nUn e-mail de confirmation doit aussi arriver à " + data.email + ".";
    bot(text, function () {
      var box = document.createElement("div");
      box.className = "msg bot";
      var a = document.createElement("a");
      a.href = "https://wa.me/" + (C.WHATSAPP_NUMBER || "") + "?text=" + encodeURIComponent(
        "Bonjour, je viens d'envoyer ma demande d'inscription (réf. " + ref + ", " + data.formation + "). Nom : " + data.nom + ".");
      a.target = "_blank"; a.rel = "noopener"; a.textContent = "Confirmer aussi sur WhatsApp";
      a.addEventListener("click", function () { track("clic-whatsapp-confirmation"); });
      box.appendChild(a);
      addNode(box);
      clearInput();
      var row = document.createElement("div"); row.className = "row";
      var done = document.createElement("button"); done.type = "button"; done.className = "chip primary"; done.textContent = "Fermer";
      done.addEventListener("click", close);
      var again = document.createElement("button"); again.type = "button"; again.className = "chip"; again.textContent = "Nouvelle inscription";
      again.addEventListener("click", reset);
      row.appendChild(done); row.appendChild(again); inputBox.appendChild(row);
    });
  }

  /* Formation choisie sur la page alors que l'assistant est déjà ouvert une première fois */
  function changeChoice(choice) {
    if (busy || data.formation === choice) return false;
    if (sent) { reset(choice); return true; }
    if (aiReady()) {
      if (fiche.formation === choice) return false;
      if (history.length) askJae("Je choisis : " + choice + ". Je veux m'inscrire."); else greet(true, choice);
      return true;
    }
    var at = -1;
    steps.forEach(function (s, i) { if (s.key === "formation") at = i; });
    var wasRecap = idx >= steps.length;
    var pending = at > -1 && idx <= at;
    data.formation = choice;
    if (at > -1) { steps.splice(at, 1); if (at < idx) idx -= 1; }
    add("Formation choisie : " + choice, "me");
    if (wasRecap) recap(); else if (pending && idx === at) ask(); else return false;
    return true;
  }

  function reset(preChoice) {
    data = {}; idx = 0; ref = ""; sent = false; busy = false; steps = ALL_STEPS.slice();
    while (log.firstChild) log.removeChild(log.firstChild);
    clearInput();
    var known = typeof preChoice === "string" && FORMATIONS.indexOf(preChoice) > -1;
    if (C.ASSISTANT_URL && C.TURNSTILE_SITEKEY) { manual = false; greet(true, known ? preChoice : ""); return; }
    if (known) preset(preChoice);
    ask();
  }

  /* ---------- Jae : l'IA répond aux questions et prend l'inscription ---------- */
  var history = [], fiche = {}, manual = false, widget = null, tokenWait = null;
  function aiReady() { return !manual && !!C.ASSISTANT_URL && !!C.TURNSTILE_SITEKEY; }

  function chip(label, fn, primary) {
    var b = document.createElement("button");
    b.type = "button"; b.className = primary ? "chip primary" : "chip"; b.textContent = label;
    b.addEventListener("click", fn);
    return b;
  }
  function questionLink(label, question) {
    var box = document.createElement("div"); box.className = "msg bot";
    var a = document.createElement("a");
    a.href = "https://wa.me/" + (C.WHATSAPP_NUMBER || "") + "?text=" + encodeURIComponent("Bonjour, " + (question || "j'ai une question."));
    a.target = "_blank"; a.rel = "noopener"; a.textContent = label;
    box.appendChild(a); addNode(box);
  }
  var NOTICE = "Je suis une intelligence artificielle (service Cloudflare) : je peux me tromper, l'auto-école confirme tout sur WhatsApp.";
  var FIRST = "Quelle formation vous intéresse : normale, accélérée, express ou recyclage ?";
  /* Première phrase, écrite d'avance ; la suite est menée par l'IA */
  function greet(enrolNow, choice) {
    history = []; fiche = {}; data = {};
    var text = "Bonjour, je suis Jae, l'assistant de l'Auto-École Jhorry's. ";
    if (enrolNow) {
      fiche = { inscription: true, formation: choice || "" };
      var q = choice ? "Quel est votre nom complet ?" : FIRST;
      text += "Je prends votre inscription" + (choice ? " (" + choice + ")" : "") + ".\n" + NOTICE + "\n\n" + q;
      history = [{ role: "user", content: "Je veux m'inscrire" + (choice ? " : " + choice : "") }, { role: "assistant", content: q }];
    } else text += "Je réponds à vos questions et je prends votre inscription.\n" + NOTICE + "\n\nQue puis-je faire pour vous ?";
    bot(text, function () { messageForm(enrolNow ? (choice ? [] : ["Formation normale", "Formation accélérée", "Formation express", "Recyclage"]) : ["Je veux m'inscrire", "Quels sont les tarifs ?", "Où êtes-vous et à quelle heure ?"]); });
  }
  function messageForm(suggestions) {
    clearInput();
    var form = document.createElement("form"); form.noValidate = true;
    var field = document.createElement("input");
    field.type = "text"; field.maxLength = 300; field.placeholder = "Votre message"; field.autocomplete = "off";
    field.setAttribute("aria-label", "Votre message à Jae");
    var go = document.createElement("button"); go.type = "submit"; go.className = "chip primary"; go.textContent = "Envoyer";
    form.appendChild(field); form.appendChild(go);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = field.value.trim();
      if (q) askJae(q); else field.focus();
    });
    if (suggestions && suggestions.length) {
      var row = document.createElement("div"); row.className = "row"; row.style.marginBottom = "8px";
      suggestions.forEach(function (t) { row.appendChild(chip(t, function () { askJae(t); })); });
      inputBox.appendChild(row);
    }
    inputBox.appendChild(form); field.focus();
    if (!spare) prepareToken();
  }
  /* Secours si l'IA est indisponible : le formulaire guidé reprend ce qui est déjà connu */
  function guided() {
    manual = true; started = true; idx = 0; data = {}; steps = ALL_STEPS.slice();
    if (fiche.formation) preset(fiche.formation);
    clearInput(); ask();
  }
  /* Fiche complète : récapitulatif, consentement puis envoi */
  function ficheToData() {
    var v = function (x) { return !x || x === "aucun" ? "" : x; };
    data = { nom: fiche.nom, telephone: fiche.telephone, email: v(fiche.email), formation: fiche.formation,
      code: fiche.code, quartier: v(fiche.quartier), disponibilite: fiche.disponibilite, message: "" };
  }
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    return new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.onload = ok; s.onerror = function () { s.remove(); ko(new Error("Turnstile")); };
      document.head.appendChild(s);
    });
  }
  /* Un jeton anti-robot neuf par message, préparé d'avance (valable 5 minutes) */
  var spare = null;
  function prepareToken() {
    if (!aiReady()) return;
    var s = spare = { at: Date.now(), p: newToken() };
    s.p.catch(function () { if (spare === s) spare = null; });
  }
  function getToken() {
    var s = spare; spare = null;
    return s && Date.now() - s.at < 240000 ? s.p.catch(newToken) : newToken();
  }
  function newToken() {
    return loadTurnstile().then(function () {
      return new Promise(function (ok, ko) {
        var timer = setTimeout(function () { ko(new Error("délai")); }, 30000);
        tokenWait = function (t) { clearTimeout(timer); if (t) ok(t); else ko(new Error("vérification")); };
        if (widget === null) {
          var box = document.createElement("div");
          root.insertBefore(box, inputBox);
          widget = window.turnstile.render(box, {
            sitekey: C.TURNSTILE_SITEKEY, execution: "execute", appearance: "interaction-only", language: "fr",
            callback: function (t) { tokenWait(t); }, "error-callback": function () { tokenWait(""); return true; }
          });
        } else window.turnstile.reset(widget);
        window.turnstile.execute(widget);
      });
    });
  }
  function askJae(q) {
    if (busy) return;
    var mine = ++turn;
    add(q, "me"); clearInput(); track("question-assistant");
    var wait = document.createElement("div"); wait.className = "typing"; wait.textContent = "Jae écrit…";
    addNode(wait);
    var ctrl = window.AbortController ? new AbortController() : null, timer;
    var sentMessages = history.concat([{ role: "user", content: q }]);
    getToken().then(function (jeton) {
      timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
      return fetch(C.ASSISTANT_URL, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: sentMessages, fiche: fiche, jeton: jeton }), signal: ctrl ? ctrl.signal : undefined
      });
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        clearTimeout(timer); wait.remove();
        if (mine !== turn) return;
        if (!d.texte) throw new Error("réponse vide");
        history = sentMessages.concat([{ role: "assistant", content: d.texte }]).slice(-12);
        if (d.fiche && d.fiche.inscription && !fiche.inscription) track("inscription-par-assistant");
        fiche = d.fiche || fiche;
        add(d.texte, "bot");
        if (d.pret) { ficheToData(); recap(); } else messageForm();
      }).catch(function () {
        clearTimeout(timer); wait.remove();
        if (mine !== turn) return;
        add("Je ne peux pas répondre pour le moment. Vous pouvez réessayer, vous inscrire par formulaire ou écrire à l'auto-école.", "bot");
        questionLink("Écrire sur WhatsApp", fiche.inscription ? "je souhaite m'inscrire." : q);
        messageForm();
        var row = document.createElement("div"); row.className = "row"; row.style.marginTop = "8px";
        row.appendChild(chip("M'inscrire par formulaire", guided)); inputBox.appendChild(row);
      });
  }

  /* ---------- ouverture / fermeture ---------- */
  function preset(choice) {
    // la formation est déjà choisie depuis la page : on saute cette question
    data.formation = choice;
    steps = steps.filter(function (s) { return s.key !== "formation"; });
  }

  function open(preChoice, withMenu) {
    track("ouverture-assistant");
    lastFocus = document.activeElement;
    root.hidden = false;
    launcher.hidden = true;
    if (!started && aiReady()) {
      started = true;
      greet(!withMenu, preChoice && FORMATIONS.indexOf(preChoice) > -1 ? preChoice : "");
    } else if (!started) {
      started = true;
      if (preChoice && FORMATIONS.indexOf(preChoice) > -1) preset(preChoice);
      ask();
    } else if (!(preChoice && FORMATIONS.indexOf(preChoice) > -1 && changeChoice(preChoice))) {
      var f = inputBox.querySelector("input,textarea,button"); if (f) f.focus();
    }
  }
  function close() {
    root.hidden = true; launcher.hidden = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus(); else launcher.focus();
  }

  document.querySelectorAll("[data-open-chat]").forEach(function (b) {
    if (b === launcher) { b.addEventListener("click", function () { open("", true); }); return; }
    b.addEventListener("click", function () { open(b.getAttribute("data-choice") || ""); });
  });
  closeBtn.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !root.hidden) close(); });
})();
