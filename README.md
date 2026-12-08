# Mot croisé

Projet MCO, créé par le système multi-agents (DeveloppeurIA).

Jeu de mots croisés en anglais, entièrement dans le navigateur (sans serveur). L'interface est en anglais.

## Ouvrir le projet

Ouvrir `index.html` directement dans un navigateur (double-clic), aucune installation n'est nécessaire.

## Pages

- `index.html` : écran du jeu, avec la grille 15×15 et les définitions « Across » et « Down ».

## Organisation du code

- `assets/js/mots.js` : liste des mots (réponses) et de leurs définitions en anglais. Pour ajouter un mot, ajouter une ligne `{ answer: "WORD", clue: "..." }` (majuscules A à Z uniquement).
- `assets/js/grille.js` : logique de la grille (génération à partir de la liste de mots, cases noires, numérotation, liste des mots Across / Down) et fonctions de saisie (lettres tapées, case suivante d'un mot) et de vérification (lettres fausses, grille pleine, grille réussie). Aucun accès à la page.
- `assets/js/main.js` : affichage de la grille et des définitions, sélection d'une case ou d'un mot, saisie et effacement des lettres, vérification (bouton « Check », message de réussite), recommencer la même grille (bouton « Reset »), nouvelle grille (bouton « New grid »), chronomètre.
- `assets/css/style.css` : feuille de style unique (variables dans `:root`).

## Comment jouer

À chaque ouverture de la page, une nouvelle grille est générée à partir de la liste de mots. Les définitions sont listées sous la grille (à droite sur grand écran), dans les sections « Across » (horizontal) et « Down » (vertical), précédées de leur numéro. Cliquer sur une définition surligne le mot correspondant dans la grille et met la définition en évidence.

Pour remplir la grille :

- cliquer (ou toucher, sur mobile) une case blanche : elle devient la case active et le mot qui la traverse est surligné ; un second clic sur la même case change de sens (Across ↔ Down) ; les cases noires ne peuvent pas être sélectionnées ;
- cliquer sur une définition place le curseur sur la première case vide du mot ;
- taper une lettre de A à Z : elle s'affiche en majuscule et le curseur passe à la case suivante du mot (sur mobile, le clavier du téléphone s'ouvre automatiquement) ;
- Retour arrière ou Suppr efface la lettre de la case ; Retour arrière sur une case déjà vide recule d'une case dans le mot et l'efface ;
- les flèches du clavier déplacent le curseur d'une case blanche à l'autre.

Sur mobile :

- la grille 15×15 tient entièrement dans la largeur de l'écran (dès 360 px), sans défilement horizontal ;
- sous la grille et sa définition, le mot sélectionné s'affiche en grandes cases (44 × 44 px) : c'est là qu'on écrit au doigt. Toucher une case de la grille ou une définition sélectionne le mot et place le curseur dans ces grandes cases ; toucher une grande case y déplace le curseur. Les lettres sont les mêmes que dans la grille (et les lettres fausses y sont aussi signalées) ;
- en paysage, la grille se cale sur la hauteur de l'écran pour rester visible en entier.

Pour vérifier la grille :

- le bouton « Check » signale chaque lettre fausse (en rouge, barrée d'un trait) et indique combien il y en a ; les cases vides ne sont pas signalées ;
- corriger ou effacer une lettre signalée retire son signalement ;
- dès que la dernière case est remplie et que toutes les lettres sont justes (ou au clic sur « Check » si la grille est juste), un message de réussite s'affiche et les cases ne sont plus modifiables.

Chronomètre :

- le temps (« Time ») est affiché au-dessus de la grille ; il démarre à 0:00 à la première lettre saisie et s'arrête quand la grille est réussie ;
- le message de réussite indique le temps mis, au format m:ss.

Pour rejouer :

- le bouton « Reset » efface toutes les lettres saisies et reprend la même grille depuis le début ; les signalements de lettres fausses et le message de réussite disparaissent, et le chronomètre revient à 0:00 en attendant la première lettre ;
- le bouton « New grid » génère à tout moment une nouvelle grille 15×15 à partir de la liste de mots, avec ses définitions ; les lettres saisies, les signalements et le message de réussite de la grille précédente disparaissent, et le chronomètre revient à 0:00 en attendant la première lettre.
