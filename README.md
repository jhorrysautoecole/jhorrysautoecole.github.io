# Auto-École Jhorry's — site vitrine

Site statique (HTML, CSS, JavaScript) avec un assistant d'inscription conversationnel.

## Mettre à jour les contacts
Tout se règle dans `config.js` : numéro WhatsApp, TikTok, adresse, horaires.

## Activer l'envoi des inscriptions (Formspree)
1. Créer un formulaire sur https://formspree.io (gratuit) avec l'e-mail qui doit recevoir les demandes.
2. Copier son adresse `https://formspree.io/f/xxxxxxxx`.
3. La coller dans `config.js`, à la ligne `FORMSPREE_ENDPOINT`.

Tant que l'adresse contient `VOTRE_ID`, l'assistant propose d'envoyer la demande par WhatsApp (message prérempli).

## Charte
Couleurs : marine #0C284D, rouge #982128, blanc et gris #F4F4F4. Police : Source Sans 3.
Logo et photos (dossier img/) : captures issues du compte TikTok @jhorryslemoniteur, à remplacer par les fichiers originaux de l'auto-école.

## Publication
GitHub Pages, branche `main`, dossier racine.
