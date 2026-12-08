# Mot croisé

Projet MCO, créé par le système multi-agents (DeveloppeurIA).

Jeu de mots croisés en anglais, entièrement dans le navigateur (sans serveur). L'interface est en anglais.

## Ouvrir le projet

Ouvrir `index.html` directement dans un navigateur (double-clic), aucune installation n'est nécessaire.

## Pages

- `index.html` : écran du jeu, avec la grille 15×15.

## Organisation du code

- `assets/js/grille.js` : logique de la grille (modèle des cases noires, numérotation des débuts de mots). Aucun accès à la page.
- `assets/js/main.js` : affichage de la grille dans la page.
- `assets/css/style.css` : feuille de style unique (variables dans `:root`).

## Comment jouer

Pour l'instant, la grille s'affiche avec ses cases noires et les numéros des débuts de mots. Les définitions et la saisie des lettres arriveront dans les prochaines user stories.
