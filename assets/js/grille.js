/*
 * grille.js — Logique de la grille (aucun accès au DOM).
 * Modèle de grille 15×15 : "#" = case noire, "." = case blanche.
 * Les lignes 8 à 14 sont déduites des lignes 0 à 7 par symétrie centrale
 * (rotation de 180°), comme dans les grilles de mots croisés classiques.
 */
var GRID_SIZE = 15;

var GRID_TOP_HALF = [
  "....#.....#....",
  "....#.....#....",
  "...............",
  "...#.....#.....",
  "......#...#....",
  "###....#...#...",
  "....#....#.....",
  "...#...#...#..." // ligne centrale (palindrome)
];

/* Construit le modèle complet (tableau de 15 chaînes) par symétrie. */
function buildGridPattern() {
  var rows = GRID_TOP_HALF.slice();
  for (var r = GRID_SIZE - GRID_TOP_HALF.length - 1; r >= 0; r--) {
    rows.push(GRID_TOP_HALF[r].split("").reverse().join(""));
  }
  return rows;
}

function isBlack(pattern, row, col) {
  if (row < 0 || col < 0 || row >= GRID_SIZE || col >= GRID_SIZE) {
    return true; // les bords se comportent comme des cases noires
  }
  return pattern[row].charAt(col) === "#";
}

/*
 * Renvoie un tableau de 15 lignes × 15 cellules :
 * { row, col, black, number } — number vaut null si la case ne commence aucun mot.
 * Une case commence un mot horizontal (Across) si elle est blanche, que sa voisine
 * de gauche est noire (ou le bord) et que sa voisine de droite est blanche.
 * Même principe verticalement pour un mot Down.
 */
function buildGrid() {
  var pattern = buildGridPattern();
  var cells = [];
  var nextNumber = 1;

  for (var row = 0; row < GRID_SIZE; row++) {
    var line = [];
    for (var col = 0; col < GRID_SIZE; col++) {
      var black = isBlack(pattern, row, col);
      var number = null;
      if (!black) {
        var startsAcross = isBlack(pattern, row, col - 1) && !isBlack(pattern, row, col + 1);
        var startsDown = isBlack(pattern, row - 1, col) && !isBlack(pattern, row + 1, col);
        if (startsAcross || startsDown) {
          number = nextNumber;
          nextNumber++;
        }
      }
      line.push({ row: row, col: col, black: black, number: number });
    }
    cells.push(line);
  }
  return cells;
}
