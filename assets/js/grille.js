/*
 * grille.js — Logique de la grille (aucun accès au DOM).
 * La grille 15×15 est générée dans le navigateur à partir de WORD_LIST (mots.js) :
 * les mots sont placés un par un en se croisant ; les cases restées vides
 * deviennent des cases noires. Chaque mot placé garde sa définition.
 */
var GRID_SIZE = 15;
var MAX_WORDS = 45;            // nombre maximum de mots placés dans une grille
var GENERATION_ATTEMPTS = 20;  // on garde la meilleure de plusieurs tentatives

var DIRECTIONS = {
  across: { dr: 0, dc: 1 },
  down: { dr: 1, dc: 0 }
};

function shuffle(list) {
  var copy = list.slice();
  for (var i = copy.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function createMatrix(value) {
  var matrix = [];
  for (var r = 0; r < GRID_SIZE; r++) {
    var line = [];
    for (var c = 0; c < GRID_SIZE; c++) {
      line.push(value);
    }
    matrix.push(line);
  }
  return matrix;
}

function inBounds(row, col) {
  return row >= 0 && col >= 0 && row < GRID_SIZE && col < GRID_SIZE;
}

function createLayout() {
  return {
    letters: createMatrix(null),
    used: { across: createMatrix(false), down: createMatrix(false) },
    placements: []
  };
}

function hasLetter(layout, row, col) {
  return inBounds(row, col) && layout.letters[row][col] !== null;
}

/*
 * Vérifie si un mot peut être placé à partir de (row, col) dans une direction.
 * Renvoie le nombre de croisements avec les mots déjà placés, ou -1 si c'est interdit :
 * - le mot doit tenir dans la grille ;
 * - les cases juste avant et juste après le mot doivent être vides ;
 * - une case déjà remplie doit porter la même lettre et appartenir à un mot de l'autre direction ;
 * - une case vide ne doit pas toucher de lettre sur les côtés (sinon un mot parasite apparaîtrait).
 */
function scorePlacement(layout, answer, row, col, direction) {
  var d = DIRECTIONS[direction];
  var other = direction === "across" ? "down" : "across";
  var endRow = row + d.dr * (answer.length - 1);
  var endCol = col + d.dc * (answer.length - 1);

  if (!inBounds(row, col) || !inBounds(endRow, endCol)) {
    return -1;
  }
  if (hasLetter(layout, row - d.dr, col - d.dc) || hasLetter(layout, endRow + d.dr, endCol + d.dc)) {
    return -1;
  }

  var crossings = 0;
  for (var i = 0; i < answer.length; i++) {
    var r = row + d.dr * i;
    var c = col + d.dc * i;
    var existing = layout.letters[r][c];
    if (existing !== null) {
      if (existing !== answer.charAt(i) || layout.used[direction][r][c] || !layout.used[other][r][c]) {
        return -1;
      }
      crossings++;
    } else if (hasLetter(layout, r + d.dc, c + d.dr) || hasLetter(layout, r - d.dc, c - d.dr)) {
      return -1;
    }
  }
  return crossings;
}

function placeWord(layout, word, row, col, direction) {
  var d = DIRECTIONS[direction];
  for (var i = 0; i < word.answer.length; i++) {
    var r = row + d.dr * i;
    var c = col + d.dc * i;
    layout.letters[r][c] = word.answer.charAt(i);
    layout.used[direction][r][c] = true;
  }
  layout.placements.push({ word: word, row: row, col: col, direction: direction });
}

/* Cherche l'emplacement qui croise le plus de mots déjà placés (au moins un). */
function findBestPlacement(layout, word) {
  var answer = word.answer;
  var best = [];
  var bestScore = 0;

  for (var r = 0; r < GRID_SIZE; r++) {
    for (var c = 0; c < GRID_SIZE; c++) {
      var letter = layout.letters[r][c];
      if (letter === null) {
        continue;
      }
      for (var i = 0; i < answer.length; i++) {
        if (answer.charAt(i) !== letter) {
          continue;
        }
        for (var direction in DIRECTIONS) {
          var d = DIRECTIONS[direction];
          var startRow = r - d.dr * i;
          var startCol = c - d.dc * i;
          var score = scorePlacement(layout, answer, startRow, startCol, direction);
          if (score > bestScore) {
            bestScore = score;
            best = [];
          }
          if (score > 0 && score === bestScore) {
            best.push({ row: startRow, col: startCol, direction: direction });
          }
        }
      }
    }
  }
  return best.length ? best[Math.floor(Math.random() * best.length)] : null;
}

function generateLayout(words) {
  var layout = createLayout();
  // Mélange puis tri par longueur décroissante : les longs mots structurent la grille.
  var pool = shuffle(words).sort(function (a, b) {
    return b.answer.length - a.answer.length;
  });

  var first = pool[0];
  placeWord(layout, first, Math.floor(GRID_SIZE / 2), Math.floor((GRID_SIZE - first.answer.length) / 2), "across");

  var remaining = pool.slice(1);
  for (var pass = 0; pass < 2; pass++) {
    var notPlaced = [];
    for (var i = 0; i < remaining.length; i++) {
      var word = remaining[i];
      var spot = layout.placements.length < MAX_WORDS ? findBestPlacement(layout, word) : null;
      if (spot) {
        placeWord(layout, word, spot.row, spot.col, spot.direction);
      } else {
        notPlaced.push(word);
      }
    }
    remaining = notPlaced;
  }
  return layout;
}

function makeEntry(placement, number) {
  var d = DIRECTIONS[placement.direction];
  var answer = placement.word.answer;
  var cells = [];
  for (var i = 0; i < answer.length; i++) {
    cells.push({ row: placement.row + d.dr * i, col: placement.col + d.dc * i });
  }
  return {
    id: number + "-" + placement.direction,
    number: number,
    direction: placement.direction,
    row: placement.row,
    col: placement.col,
    length: answer.length,
    answer: answer,
    clue: placement.word.clue,
    cells: cells
  };
}

/*
 * Transforme une disposition en grille numérotée :
 * - cells : 15 lignes × 15 cellules { row, col, black, number, solution } ;
 * - across / down : les mots (entries) triés par numéro, avec leur définition.
 * Les numéros sont attribués de gauche à droite puis de haut en bas.
 */
function layoutToPuzzle(layout) {
  var starts = {};
  layout.placements.forEach(function (p) {
    var key = p.row + "," + p.col;
    (starts[key] = starts[key] || []).push(p);
  });

  var cells = [];
  var across = [];
  var down = [];
  var nextNumber = 1;

  for (var row = 0; row < GRID_SIZE; row++) {
    var line = [];
    for (var col = 0; col < GRID_SIZE; col++) {
      var letter = layout.letters[row][col];
      var number = null;
      var starting = starts[row + "," + col];
      if (starting) {
        number = nextNumber;
        nextNumber++;
        starting.forEach(function (p) {
          (p.direction === "across" ? across : down).push(makeEntry(p, number));
        });
      }
      line.push({ row: row, col: col, black: letter === null, number: number, solution: letter });
    }
    cells.push(line);
  }
  return { size: GRID_SIZE, cells: cells, across: across, down: down };
}

/* ---------- Saisie du joueur (logique pure, sans accès au DOM) ---------- */

/* Grille des lettres tapées par le joueur : "" = case vide. */
function createLetterGrid() {
  return createMatrix("");
}

/*
 * Pour chaque case, les mots qui la traversent : index[row][col] = { across, down }
 * (null si aucun mot dans cette direction, ou si la case est noire).
 */
function indexEntriesByCell(puzzle) {
  var index = [];
  for (var r = 0; r < GRID_SIZE; r++) {
    var line = [];
    for (var c = 0; c < GRID_SIZE; c++) {
      line.push({ across: null, down: null });
    }
    index.push(line);
  }
  puzzle.across.concat(puzzle.down).forEach(function (entry) {
    entry.cells.forEach(function (pos) {
      index[pos.row][pos.col][entry.direction] = entry;
    });
  });
  return index;
}

/* Case suivante (step = 1) ou précédente (step = -1) dans un mot, ou null en bout de mot. */
function neighbourInEntry(entry, row, col, step) {
  for (var i = 0; i < entry.cells.length; i++) {
    if (entry.cells[i].row === row && entry.cells[i].col === col) {
      return entry.cells[i + step] || null;
    }
  }
  return null;
}

/*
 * Lettre réellement tapée dans un champ (saisie mobile) : seules les lettres A à Z comptent,
 * en majuscules. Si le champ contient l'ancienne lettre plus la nouvelle, on garde la nouvelle.
 * Renvoie null si aucune lettre n'a été tapée.
 */
function extractTypedLetter(value, previous) {
  var letters = String(value || "").toUpperCase().match(/[A-Z]/g) || [];
  if (letters.length > 1 && previous) {
    var index = letters.indexOf(previous);
    if (index !== -1) {
      letters.splice(index, 1);
    }
  }
  return letters.length ? letters[letters.length - 1] : null;
}

/* ---------- Vérification (logique pure, sans accès au DOM) ---------- */

/*
 * Cases remplies dont la lettre ne correspond pas à la solution.
 * Les cases vides ne sont pas considérées comme fausses.
 * Renvoie une liste de { row, col }.
 */
function findWrongCells(cells, letters) {
  var wrong = [];
  cells.forEach(function (line) {
    line.forEach(function (cell) {
      var typed = letters[cell.row][cell.col];
      if (!cell.black && typed && typed !== cell.solution) {
        wrong.push({ row: cell.row, col: cell.col });
      }
    });
  });
  return wrong;
}

/* Vrai si toutes les cases blanches sont remplies (justes ou non). */
function isGridFull(cells, letters) {
  return cells.every(function (line) {
    return line.every(function (cell) {
      return cell.black || letters[cell.row][cell.col] !== "";
    });
  });
}

/* Vrai si toutes les cases blanches portent la bonne lettre. */
function isGridSolved(cells, letters) {
  return cells.every(function (line) {
    return line.every(function (cell) {
      return cell.black || letters[cell.row][cell.col] === cell.solution;
    });
  });
}

/* Génère une nouvelle grille : plusieurs essais, on garde celui qui place le plus de mots. */
function buildPuzzle(words) {
  words = words || WORD_LIST;
  var best = null;
  for (var attempt = 0; attempt < GENERATION_ATTEMPTS; attempt++) {
    var layout = generateLayout(words);
    if (!best || layout.placements.length > best.placements.length) {
      best = layout;
    }
  }
  return layoutToPuzzle(best);
}
