/* Réglages du site Auto-École Jhorry's.
   Seul ce fichier est à modifier pour mettre à jour les contacts. */
window.SITE_CONFIG = {
  // 1) Formspree : créer un formulaire sur https://formspree.io puis coller ici son adresse,
  //    de la forme https://formspree.io/f/xxxxxxxx
  //    Tant que cette valeur contient "VOTRE_ID", le chatbot propose un envoi par WhatsApp à la place.
  FORMSPREE_ENDPOINT: "https://formspree.io/f/mjyggroo",

  // 2) Numéro WhatsApp au format international, sans + ni espaces (Gabon = 241)
  WHATSAPP_NUMBER: "24166877105",
  WHATSAPP_DISPLAY: "+241 66 87 71 05",

  // 3) Réseaux
  TIKTOK_URL: "https://www.tiktok.com/@jhorryslemoniteur",

  // 4) À compléter quand l'auto-école les confirme (laisser vide pour masquer la ligne)
  ADDRESS: "Derrière l'ambassade du Cameroun, Libreville",
  HOURS: "Du lundi au vendredi, de 8h à 18h (samedi : formation express)",

  BUSINESS_NAME: "Auto-École Jhorry's",

  // 5) Registre Google Sheet + accusé de réception par e-mail : adresse de l'application Web
  //    Apps Script (https://script.google.com/macros/s/.../exec). Vide = désactivé.
  SHEET_ENDPOINT: "https://script.google.com/macros/s/AKfycbxVYDzOb6usJezBAsPtinqlVflzrE2oPw53pqzSwb_wCkx4UBz9CSmpQUJtPS8-HtZmjg/exec",

  // 6) Mesure d'audience GoatCounter : code du compte (ex. "jhorrys"). Vide = désactivé.
  GOATCOUNTER_CODE: "",

  // 7) Assistant IA (Cloudflare Workers AI, offre gratuite) : adresse du Worker et clé de site
  //    Turnstile (publique). Vide = les questions libres sont renvoyées vers WhatsApp.
  ASSISTANT_URL: "https://jae.abaghaabessolo.workers.dev",
  TURNSTILE_SITEKEY: "0x4AAAAAAHGKEJYFP3_bO1Rm"
};
