# QCM Entraînement — Santé

Site web d'entraînement aux QCM construit à partir des documents fournis (fiches de cours SupMédical / Medisup, sujets + corrigés).

## Fonctionnalités

- **Banque de questions** (8 chapitres, 87 questions, 418 items Vrai/Faux) extraite des sujets d'entraînement, avec les réponses issues des corrigés officiels.
- **Séries aléatoires** : l'utilisateur coche les chapitres voulus, choisit le nombre de questions, et une série est tirée au sort.
- **Correction automatique** après validation, item par item (juste / erreur / oublié).
- **Barème** : 0,2 point par item correctement jugé — une question à 5 items vaut 1 point ; avec 2 fautes, la question rapporte 0,6/1.
- **Système de points** cumulés entre les séries (affiché en haut à droite).
- **Historique** des séries (date, chapitres, nombre de questions, score, pourcentage) avec statistiques.
- **Thème bleu marine**, données stockées localement dans le navigateur (localStorage), aucun serveur requis.

## Utilisation

Ouvrir simplement `index.html` dans un navigateur (aucune installation). La base est embarquée dans `data/questions.js` (une version `data/questions.json` est aussi fournie pour un usage programmatique). Le site peut également être hébergé tel quel sur GitHub Pages.

## Chapitres disponibles

| Fiche | Chapitre | Questions |
|-------|----------|-----------|
| 6 | Anthropologie — L'histoire de la Terre | 9 |
| 8 | Anthropologie — L'évolution des espèces | 16 |
| 9 | Anthropologie — Les primates et la lignée humaine | 15 |
| 11 | Numérique et santé — Les données de santé | 14 |
| 12 | Numérique et santé — La cybersécurité | 10 |
| 13 | Numérique et santé — L'informatique de santé | 9 |
| 15 | Numérique et santé — La recherche des informations probantes | 7 |
| 16 | Numérique et santé — Les objets connectés et la télésanté | 7 |

## Structure

- `index.html` — page unique (accueil / quiz / correction / historique)
- `style.css` — thème bleu marine
- `app.js` — logique (tirage, scoring, historique, points)
- `data/questions.js` / `data/questions.json` — base de questions

> Remarque : quelques questions/items n'ont pas pu être relus avec certitude sur les scans et sont momentanément absents de la base ; ils peuvent être complétés dans `data/`.
