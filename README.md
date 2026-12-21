# Site du Trinquet Saint Martin

Site en une page de l'association Gure Etxea, publié sur Netlify.

- `site/` : le site (HTML, CSS, images). C'est ce dossier que Netlify publie.
- `site/data/parties.js` : les parties du tournoi, régénérées chaque vendredi à 12 h.
- `site/data/actus.js` : les nouvelles et rendez-vous du club, à modifier à la main (une date future s'affiche « À venir »).
- `site/data/planning.js` : le planning de la semaine (samedi → vendredi), relevé sur Giltza chaque vendredi à 12 h.
- `outils/maj_planning.py` : transforme les réservations Giltza (lignes `début|fin|récurrent`) en `site/data/planning.js`. Les heures Giltza sont déjà à l'heure de Paris malgré le « Z ».
- `outils/maj_parties.py` : lit l'export .xlsx du tableur du tournoi (onglets PLANNING et EQUIPES) et réécrit `site/data/parties.js`. Il ne reprend ni téléphone ni adresse mail.

Mise à jour du calendrier :

    python3 outils/maj_parties.py chemin/vers/tournoi.xlsx
