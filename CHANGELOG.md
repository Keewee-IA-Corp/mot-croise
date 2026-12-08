# Changelog

## MCO-20261208-132015-8 — Adapter le jeu au mobile

Option C retenue par le Product Owner : rangée agrandie sous la grille.

- `index.html` : zone « rangée agrandie » (`#word-strip`) sous la définition du mot sélectionné.
- `assets/js/main.js` : le mot sélectionné s'affiche en grandes cases (`renderWordStrip`), reliées aux cases de la grille (même lettre, case active, lettres fausses, grille réussie verrouillée). Au doigt, toucher une case de la grille ou une définition place le curseur dans ces grandes cases ; la saisie, l'effacement et le passage à la case suivante y fonctionnent comme dans la grille. À la souris et au clavier, rien ne change.
- `assets/css/style.css` : grandes cases de 44 × 44 px (`--strip-cell-size`) qui passent à la ligne pour les mots longs (pas de défilement horizontal) ; en paysage sur écran peu haut, la grille se cale sur la hauteur de l'écran ; tailles des lettres et numéros calculées en `vmin` pour rester lisibles après rotation ; définitions très longues coupées au lieu de déborder.
- Mise à jour du `README.md`.

## MCO-20261208-135043 — Colorer en bleu le mot sélectionné dans la grille

- `assets/css/style.css` : le mot sélectionné est surligné en bleu clair (`--color-highlight: #d4e8f9`) au lieu du jaune, et la case active du mot passe d'orange à un bleu plus soutenu (`--color-active-cell: #8fbfe8`) pour rester distincte. La définition sélectionnée dans la liste, qui partage la même variable, devient bleue elle aussi.
- Contraste du texte foncé (#1d1d1f) : ≈ 13:1 sur le bleu clair, ≈ 8,6:1 sur la case active.

## MCO-20261208-132015-7 — Chronométrer la partie et afficher le temps de réussite

- `index.html` : affichage du chronomètre « Time: 0:00 » au-dessus de la grille (`role="timer"`, non annoncé à chaque seconde).
- `assets/js/main.js` : chronomètre (`startTimer`, `stopTimer`, `resetTimer`, `formatTime`) qui démarre à 0:00 à la première lettre saisie, s'arrête quand la grille est réussie, et revient à 0:00 en attendant la première lettre après « Reset » ou « New grid ». Le message de réussite affiche le temps au format m:ss (ex. « You solved the crossword in 4:07. »).
- `assets/css/style.css` : style du chronomètre (chiffres à chasse fixe pour éviter qu'ils bougent).
- Mise à jour du `README.md`.

## MCO-20261208-132015-6 — Recommencer la grille en cours

- `index.html` : bouton « Reset » entre « Check » et « New grid ».
- `assets/js/main.js` : nouvelle fonction `resetGrid()` qui efface toutes les lettres saisies en gardant la même grille (mêmes mots, mêmes définitions), supprime les signalements de lettres fausses, rend de nouveau modifiable une grille déjà réussie (cases déverrouillées, bouton « Check » réactivé) et l'annonce dans la zone `aria-live`.
- Mise à jour du `README.md`.

## MCO-20261208-132015-5 — Générer une nouvelle grille à partir de la liste de mots

- `index.html` : bouton « New grid » à côté de « Check ».
- `assets/js/main.js` : nouvelle fonction `startNewPuzzle()` (utilisée au chargement de la page et par le bouton) qui génère une grille 15×15 à partir de `WORD_LIST`, affiche la grille et les définitions Across / Down, et remet la partie à zéro : lettres tapées, signalements de lettres fausses, sélection, état « grille réussie » (cases déverrouillées, bouton « Check » réactivé) et messages. Le bouton annonce la nouvelle grille dans la zone `aria-live`.
- `assets/css/style.css` : style du bouton secondaire (`button--secondary`), boutons qui passent à la ligne sur petit écran.
- Mise à jour du `README.md`.

## MCO-20261208-132015-4 — Vérifier les lettres et détecter la grille complète

- `assets/js/grille.js` : fonctions de vérification sans accès au DOM (`findWrongCells`, `isGridFull`, `isGridSolved`) ; les cases vides ne comptent pas comme fausses.
- `assets/js/main.js` : bouton « Check » qui signale chaque lettre fausse (classe `cell--wrong`, `aria-invalid`) et annonce leur nombre ; une case signalée perd son signalement dès que sa lettre est modifiée ou effacée. Quand la dernière case est remplie correctement (ou au clic sur « Check » sur une grille juste), message de réussite et cases verrouillées (lecture seule, flèches toujours utilisables). Si la grille est pleine mais fausse, un message invite à utiliser « Check ».
- `index.html` : bouton « Check » et zone de message `aria-live` sous la grille.
- `assets/css/style.css` : lettre fausse en rouge barrée d'un trait diagonal, grille réussie en vert, styles du bouton et des messages (nouvelles variables `--color-error*`, `--color-success*`).
- Mise à jour du `README.md`.

## MCO-20261208-132015-3 — Saisir et effacer des lettres dans la grille

- `assets/js/grille.js` : fonctions de saisie sans accès au DOM (grille des lettres du joueur, mots traversant chaque case, case suivante / précédente d'un mot, extraction de la lettre tapée).
- `assets/js/main.js` : chaque case blanche contient un champ de saisie (clavier physique et clavier virtuel mobile) ; les cases noires n'en ont pas et ne peuvent pas être sélectionnées. Un clic sélectionne la case et son mot (second clic : changement de sens). Une lettre A–Z s'affiche en majuscule et le curseur avance dans le mot ; Retour arrière / Suppr effacent la case ; flèches pour se déplacer. Un clic sur une définition place le curseur sur la première case vide du mot.
- `assets/css/style.css` : style du champ de saisie (lettre centrée, taille minimale de 16 px pour éviter le zoom iOS), case active mise en évidence (`--color-active-cell`).
- `index.html` : nouveau message d'aide sous la grille.
- Mise à jour du `README.md`.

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
