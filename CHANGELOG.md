# Changelog

## MCO-20261208-132015-2 — Afficher les définitions horizontales et verticales

- Ajout de `assets/js/mots.js` : liste d'une centaine de mots anglais avec leur définition.
- `assets/js/grille.js` : la grille 15×15 est désormais générée à partir de cette liste (mots croisés entre eux, cases vides = cases noires) au lieu d'un modèle fixe sans mots ; chaque mot placé garde son numéro, sa direction, ses cases et sa définition.
- `assets/js/main.js` : affichage des définitions dans deux listes « Across » et « Down », chacune précédée de son numéro ; un clic sur une définition sélectionne le mot dans la grille (cases surlignées) et met la définition en évidence ; rappel de la définition sélectionnée sous la grille (zone `aria-live`).
- `index.html` : sections des définitions, zone de rappel, chargement de `mots.js`.
- `assets/css/style.css` : styles des listes de définitions, surlignage du mot et de la définition sélectionnés, mise en page grille + définitions côte à côte sur grand écran.
- Mise à jour du `README.md`.

## MCO-20261208-132015 — Afficher une grille de mots croisés 15×15

- Création de `index.html` (écran du jeu, interface en anglais).
- Ajout de `assets/js/grille.js` : modèle de grille 15×15 à symétrie centrale et calcul des numéros de début de mot (Across / Down).
- Ajout de `assets/js/main.js` : affichage de la grille sous forme de tableau accessible (225 cases, libellé par case).
- Ajout de `assets/css/style.css` : variables CSS, grille carrée qui s'adapte à la largeur de l'écran (360 px et plus), cases noires distinctes.
- Mise à jour du `README.md`.
