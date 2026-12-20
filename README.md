# Site du Trinquet Saint Martin

Site en une page de l'association Gure Etxea, publié sur Netlify.

- `site/` : le site (HTML, CSS, images). C'est ce dossier que Netlify publie.
- `site/data/parties.js` : les parties du tournoi, régénérées chaque vendredi à 12 h.
- `site/data/actus.js` : les actualités du club, à modifier à la main.
- `outils/maj_parties.py` : lit l'export .xlsx du tableur du tournoi (onglets PLANNING et EQUIPES) et réécrit `site/data/parties.js`. Il ne reprend ni téléphone ni adresse mail.

Mise à jour du calendrier :

    python3 outils/maj_parties.py chemin/vers/tournoi.xlsx
