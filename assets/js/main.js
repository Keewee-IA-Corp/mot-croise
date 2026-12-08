/*
 * main.js — Affichage de la grille et des définitions (dessin dans le DOM), sélection, saisie
 * vérification (bouton « Check », lettres fausses, message de réussite), recommencer la même
 * grille (bouton « Reset ») et nouvelle grille (bouton « New grid », qui remet toute la partie à zéro),
 * chronomètre (démarre à la première lettre, s'arrête à la réussite, revient à 0:00 avec Reset / New grid),
 * rangée agrandie (le mot sélectionné en grandes cases sous la grille, pour écrire au doigt sur mobile).
 * La logique (génération de la grille, numérotation, mots, lettres tapées, comparaison
 * avec la solution) est dans grille.js.
 */
var DIRECTION_LABELS = { across: "Across", down: "Down" };
var OTHER_DIRECTION = { across: "down", down: "across" };
var ARROW_MOVES = {
  ArrowLeft: { dr: 0, dc: -1, direction: "across" },
  ArrowRight: { dr: 0, dc: 1, direction: "across" },
  ArrowUp: { dr: -1, dc: 0, direction: "down" },
  ArrowDown: { dr: 1, dc: 0, direction: "down" }
};

var cellElements = [];   // cellElements[row][col] → <td> de la case
var cellInputs = [];     // cellInputs[row][col] → <input> de la case (null pour une case noire)
var clueButtons = {};    // clueButtons[entry.id] → <button> de la définition
var selectedEntry = null;

var entriesByCell = [];  // entriesByCell[row][col] → { across, down } (voir grille.js)
var playerLetters = [];  // playerLetters[row][col] → lettre tapée ("" si vide)
var activeCell = null;   // { row, col } de la case où l'on écrit
var activeDirection = "across";
var pointerOnActiveCell = false;

var puzzleCells = [];    // puzzleCells[row][col] → case de la grille (avec sa solution)
var wrongCells = [];     // wrongCells[row][col] → true si la case est signalée fausse
var puzzleSolved = false;

var timerStart = null;   // instant (ms) de la première lettre saisie, null si le chronomètre attend
var timerElapsed = 0;    // secondes écoulées (figées à la réussite)
var timerInterval = null;

// Rangée agrandie : le mot sélectionné en grandes cases sous la grille (saisie confortable au doigt).
var stripInputs = {};    // stripInputs["row-col"] → <input> de la grande case
var stripCells = {};     // stripCells["row-col"] → bloc de la grande case
var lastPointerType = "mouse"; // "touch" après un appui au doigt : la saisie passe par la rangée agrandie

function cellKey(row, col) {
  return row + "-" + col;
}

/* ---------- Chronomètre ---------- */

/* Formate une durée en secondes au format m:ss (ex. 0:00, 3:07, 12:45). */
function formatTime(totalSeconds) {
  var minutes = Math.floor(totalSeconds / 60);
  var seconds = totalSeconds % 60;
  return minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
}

function renderTimer() {
  var display = document.getElementById("timer");
  if (display) {
    display.textContent = formatTime(timerElapsed);
  }
}

function updateTimer() {
  if (timerStart !== null) {
    timerElapsed = Math.floor((Date.now() - timerStart) / 1000);
  }
  renderTimer();
}

/* Démarre le chronomètre à 0:00 (sans effet s'il tourne déjà). */
function startTimer() {
  if (timerStart !== null) {
    return;
  }
  timerStart = Date.now();
  timerElapsed = 0;
  renderTimer();
  timerInterval = setInterval(updateTimer, 250);
}

/* Arrête le chronomètre et fige le temps affiché ; renvoie le temps en secondes. */
function stopTimer() {
  updateTimer();
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerStart = null;
  return timerElapsed;
}

/* Remet le chronomètre à 0:00 : il attend la prochaine première lettre. */
function resetTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerStart = null;
  timerElapsed = 0;
  renderTimer();
}

function renderGrid(container, cells) {
  var table = document.createElement("table");
  table.className = "grid";

  var caption = document.createElement("caption");
  caption.className = "visually-hidden";
  caption.textContent = "Crossword grid, " + GRID_SIZE + " rows by " + GRID_SIZE + " columns";
  table.appendChild(caption);

  cellElements = [];
  cellInputs = [];
  var body = document.createElement("tbody");
  cells.forEach(function (line) {
    var tr = document.createElement("tr");
    var rowElements = [];
    var rowInputs = [];
    line.forEach(function (cell) {
      var td = document.createElement("td");
      var inner = document.createElement("div");
      inner.className = "cell__inner";
      td.appendChild(inner);
      var label = "Row " + (cell.row + 1) + ", column " + (cell.col + 1);

      if (cell.black) {
        // Case noire : aucun champ de saisie, elle ne peut pas être sélectionnée.
        td.className = "cell cell--black";
        td.setAttribute("aria-label", label + ", black square");
        rowInputs.push(null);
      } else {
        td.className = "cell";
        if (cell.number !== null) {
          var num = document.createElement("span");
          num.className = "cell__number";
          num.setAttribute("aria-hidden", "true");
          num.textContent = cell.number;
          inner.appendChild(num);
          label += ", number " + cell.number;
        }
        var input = createCellInput(cell.row, cell.col, label);
        inner.appendChild(input);
        rowInputs.push(input);
      }
      tr.appendChild(td);
      rowElements.push(td);
    });
    body.appendChild(tr);
    cellElements.push(rowElements);
    cellInputs.push(rowInputs);
  });
  table.appendChild(body);

  container.innerHTML = "";
  container.appendChild(table);
}

/* Champ de saisie d'une case blanche : clavier physique et clavier virtuel (mobile). */
function createLetterInput(className, label) {
  var input = document.createElement("input");
  input.type = "text";
  input.className = className;
  input.setAttribute("aria-label", label);
  input.setAttribute("autocomplete", "off");
  input.setAttribute("autocapitalize", "characters");
  input.setAttribute("autocorrect", "off");
  input.setAttribute("spellcheck", "false");
  input.setAttribute("enterkeyhint", "next");
  return input;
}

function createCellInput(row, col, label) {
  var input = createLetterInput("cell__input", label);

  input.addEventListener("pointerdown", function () {
    pointerOnActiveCell = isActiveCell(row, col);
  });
  input.addEventListener("focus", function () {
    selectCell(row, col, activeDirection);
    input.select();
  });
  input.addEventListener("click", function () {
    // Un second clic sur la case active change de sens (Across ↔ Down).
    if (pointerOnActiveCell) {
      selectCell(row, col, OTHER_DIRECTION[activeDirection]);
    }
    pointerOnActiveCell = false;
    // Au doigt, les cases de la grille sont petites : on écrit dans la rangée agrandie.
    if (lastPointerType === "touch" && activeCell) {
      focusStripInput(activeCell.row, activeCell.col);
    }
  });
  input.addEventListener("keydown", function (event) {
    handleKeyDown(event, row, col);
  });
  input.addEventListener("input", function () {
    handleInput(input, row, col);
  });
  return input;
}

/* Affiche une liste de définitions (Across ou Down), chacune précédée de son numéro. */
function renderClueList(listElement, entries) {
  listElement.innerHTML = "";
  entries.forEach(function (entry) {
    var item = document.createElement("li");
    var button = document.createElement("button");
    button.type = "button";
    button.className = "clue";

    var number = document.createElement("span");
    number.className = "clue__number";
    number.textContent = entry.number;

    var text = document.createElement("span");
    text.className = "clue__text";
    text.textContent = entry.clue + " (" + entry.length + ")";

    button.appendChild(number);
    button.appendChild(document.createTextNode(" "));
    button.appendChild(text);
    button.addEventListener("click", function () {
      startEntry(entry);
    });

    clueButtons[entry.id] = button;
    item.appendChild(button);
    listElement.appendChild(item);
  });
}

/* Sélectionne un mot : surligne ses cases dans la grille et sa définition dans la liste. */
function selectEntry(entry) {
  if (selectedEntry) {
    selectedEntry.cells.forEach(function (pos) {
      cellElements[pos.row][pos.col].classList.remove("cell--selected");
    });
    var previousButton = clueButtons[selectedEntry.id];
    if (previousButton) {
      previousButton.classList.remove("clue--active");
      previousButton.removeAttribute("aria-current");
    }
  }

  selectedEntry = entry;
  entry.cells.forEach(function (pos) {
    cellElements[pos.row][pos.col].classList.add("cell--selected");
  });

  var button = clueButtons[entry.id];
  if (button) {
    button.classList.add("clue--active");
    button.setAttribute("aria-current", "true");
  }

  showStatus(entry.number + " " + DIRECTION_LABELS[entry.direction] + ": " +
    entry.clue + " (" + entry.length + " letters)");
  renderWordStrip(entry);
}

/* ---------- Rangée agrandie (mot sélectionné en grandes cases) ---------- */

/*
 * Affiche le mot sélectionné en grandes cases (au moins 44 × 44 px) sous la grille.
 * Chaque grande case est reliée à sa case de la grille : même lettre, même état.
 */
function renderWordStrip(entry) {
  var strip = document.getElementById("word-strip");
  if (!strip) {
    return;
  }
  var hadFocus = strip.contains(document.activeElement);
  stripInputs = {};
  stripCells = {};
  strip.innerHTML = "";
  if (!entry) {
    strip.hidden = true;
    return;
  }

  entry.cells.forEach(function (pos, index) {
    var key = cellKey(pos.row, pos.col);
    var box = document.createElement("div");
    box.className = "strip-cell";
    var input = createLetterInput("strip-cell__input", entry.number + " " +
      DIRECTION_LABELS[entry.direction] + ", letter " + (index + 1) + " of " + entry.length);
    input.value = playerLetters[pos.row][pos.col];
    if (wrongCells[pos.row][pos.col]) {
      box.classList.add("strip-cell--wrong");
      input.setAttribute("aria-invalid", "true");
    }
    if (puzzleSolved) {
      input.readOnly = true;
      input.setAttribute("aria-readonly", "true");
    }
    if (isActiveCell(pos.row, pos.col)) {
      box.classList.add("strip-cell--active");
    }

    input.addEventListener("focus", function () {
      // La case appartient au mot sélectionné : on garde ce mot et on y place la case active.
      selectCell(pos.row, pos.col, selectedEntry ? selectedEntry.direction : activeDirection);
      input.select();
    });
    input.addEventListener("keydown", function (event) {
      handleKeyDown(event, pos.row, pos.col);
    });
    input.addEventListener("input", function () {
      handleInput(input, pos.row, pos.col);
    });

    box.appendChild(input);
    strip.appendChild(box);
    stripInputs[key] = input;
    stripCells[key] = box;
  });
  strip.classList.toggle("word-strip--solved", puzzleSolved);
  strip.hidden = false;

  // Le mot a changé pendant la saisie dans la rangée : on y reste.
  if (hadFocus && activeCell) {
    focusStripInput(activeCell.row, activeCell.col);
  }
}

/* Place le curseur dans la grande case de (row, col) ; renvoie false si elle n'existe pas. */
function focusStripInput(row, col) {
  var input = stripInputs[cellKey(row, col)];
  if (!input) {
    return false;
  }
  if (document.activeElement !== input) {
    input.focus();
  }
  return true;
}

function setStripActive(row, col, active) {
  var box = stripCells[cellKey(row, col)];
  if (box) {
    box.classList.toggle("strip-cell--active", active);
  }
}

function isStripFocused() {
  var strip = document.getElementById("word-strip");
  return Boolean(strip && strip.contains(document.activeElement));
}

/* Verrouille (grille réussie) ou déverrouille les grandes cases. */
function setStripReadOnly(readOnly) {
  Object.keys(stripInputs).forEach(function (key) {
    var input = stripInputs[key];
    input.readOnly = readOnly;
    if (readOnly) {
      input.setAttribute("aria-readonly", "true");
    } else {
      input.removeAttribute("aria-readonly");
    }
  });
  var strip = document.getElementById("word-strip");
  if (strip) {
    strip.classList.toggle("word-strip--solved", readOnly);
  }
}

/* Clic sur une définition : sélectionne le mot et place le curseur sur sa première case vide. */
function startEntry(entry) {
  activeDirection = entry.direction;
  var target = entry.cells[0];
  for (var i = 0; i < entry.cells.length; i++) {
    var pos = entry.cells[i];
    if (!playerLetters[pos.row][pos.col]) {
      target = pos;
      break;
    }
  }
  selectCell(target.row, target.col, entry.direction);
  // Au doigt : on écrit dans la rangée agrandie plutôt que dans les petites cases de la grille.
  if (lastPointerType === "touch" && focusStripInput(target.row, target.col)) {
    return;
  }
  focusCell(target.row, target.col);
}

/* Sélectionne une case blanche et le mot qui la traverse (dans le sens souhaité si possible). */
function selectCell(row, col, preferredDirection) {
  var entries = entriesByCell[row][col];
  var direction = entries[preferredDirection] ? preferredDirection : OTHER_DIRECTION[preferredDirection];
  var entry = entries[direction];
  if (!entry) {
    return;
  }

  if (activeCell) {
    cellElements[activeCell.row][activeCell.col].classList.remove("cell--active");
    setStripActive(activeCell.row, activeCell.col, false);
  }
  activeCell = { row: row, col: col };
  cellElements[row][col].classList.add("cell--active");
  activeDirection = direction;

  if (entry !== selectedEntry) {
    selectEntry(entry);
  }
  setStripActive(row, col, true);
}

function isActiveCell(row, col) {
  return activeCell !== null && activeCell.row === row && activeCell.col === col;
}

/*
 * Place le curseur sur une case. Si l'on écrivait dans la rangée agrandie, on y reste :
 * la case de la grille est d'abord sélectionnée (la rangée affiche alors son mot).
 */
function focusCell(row, col) {
  var fromStrip = isStripFocused();
  if (fromStrip && focusStripInput(row, col)) {
    return;
  }
  var input = cellInputs[row] && cellInputs[row][col];
  if (input) {
    input.focus();
    if (fromStrip) {
      focusStripInput(row, col);
    }
  }
}

/*
 * Écrit une lettre (ou "" pour vider) dans une case : état du jeu + affichage.
 * Si la case était signalée fausse et que sa lettre change, le signalement disparaît.
 */
function setLetter(row, col, letter) {
  if (puzzleSolved) {
    return;
  }
  var changed = playerLetters[row][col] !== letter;
  playerLetters[row][col] = letter;
  cellInputs[row][col].value = letter;
  var stripInput = stripInputs[cellKey(row, col)];
  if (stripInput) {
    stripInput.value = letter;
  }
  if (changed) {
    setWrongMark(row, col, false);
    if (letter) {
      startTimer(); // première lettre saisie : le chronomètre démarre à 0:00
      checkCompletion();
    }
  }
}

/* ---------- Vérification ---------- */

/* Affiche ou retire le signalement « lettre fausse » d'une case. */
function setWrongMark(row, col, wrong) {
  if (!wrongCells[row] || wrongCells[row][col] === wrong) {
    return;
  }
  wrongCells[row][col] = wrong;
  cellElements[row][col].classList.toggle("cell--wrong", wrong);
  var key = cellKey(row, col);
  if (stripCells[key]) {
    stripCells[key].classList.toggle("strip-cell--wrong", wrong);
  }
  [cellInputs[row][col], stripInputs[key]].forEach(function (input) {
    if (!input) {
      return;
    }
    if (wrong) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  });
}

function clearWrongMarks() {
  for (var r = 0; r < GRID_SIZE; r++) {
    for (var c = 0; c < GRID_SIZE; c++) {
      setWrongMark(r, c, false);
    }
  }
}

/* Bouton « Check » : signale les lettres fausses, ou annonce la réussite. */
function checkGrid() {
  if (puzzleSolved) {
    return;
  }
  if (isGridSolved(puzzleCells, playerLetters)) {
    finishPuzzle();
    return;
  }
  clearWrongMarks();
  var wrong = findWrongCells(puzzleCells, playerLetters);
  wrong.forEach(function (pos) {
    setWrongMark(pos.row, pos.col, true);
  });

  if (wrong.length === 0) {
    showMessage("No wrong letters so far. Keep going!", "info");
  } else if (wrong.length === 1) {
    showMessage("1 letter is wrong. It is marked in red in the grid.", "error");
  } else {
    showMessage(wrong.length + " letters are wrong. They are marked in red in the grid.", "error");
  }
}

/* Après chaque lettre tapée : réussite automatique quand la dernière case est remplie correctement. */
function checkCompletion() {
  if (isGridSolved(puzzleCells, playerLetters)) {
    finishPuzzle();
  } else if (isGridFull(puzzleCells, playerLetters)) {
    showMessage("The grid is full, but some letters are wrong. Press “Check” to find them.", "info");
  }
}

/* Grille réussie : message de réussite et cases verrouillées. */
function finishPuzzle() {
  puzzleSolved = true;
  var seconds = stopTimer();
  clearWrongMarks();
  cellInputs.forEach(function (line) {
    line.forEach(function (input) {
      if (input) {
        input.readOnly = true;
        input.setAttribute("aria-readonly", "true");
      }
    });
  });
  setStripReadOnly(true);
  var grid = document.querySelector(".grid");
  if (grid) {
    grid.classList.add("grid--solved");
  }
  var checkButton = document.getElementById("check-button");
  if (checkButton) {
    checkButton.disabled = true;
  }
  showMessage("Congratulations! You solved the crossword in " + formatTime(seconds) + ".", "success");
}

/* Message de vérification (zone aria-live sous le bouton « Check »). */
function showMessage(text, kind) {
  var message = document.getElementById("game-message");
  if (!message) {
    return;
  }
  message.textContent = text;
  message.className = "game-message game-message--" + kind;
}

/* Tape une lettre puis avance à la case suivante du mot. */
function enterLetter(row, col, letter) {
  setLetter(row, col, letter);
  var next = selectedEntry ? neighbourInEntry(selectedEntry, row, col, 1) : null;
  if (next) {
    focusCell(next.row, next.col);
  } else {
    cellInputs[row][col].select();
  }
}

/*
 * Efface la lettre de la case. Avec Retour arrière sur une case déjà vide,
 * on recule d'une case dans le mot et on efface celle-ci.
 */
function eraseLetter(row, col, moveBack) {
  if (playerLetters[row][col]) {
    setLetter(row, col, "");
    return;
  }
  var previous = moveBack && selectedEntry ? neighbourInEntry(selectedEntry, row, col, -1) : null;
  if (previous) {
    setLetter(previous.row, previous.col, "");
    focusCell(previous.row, previous.col);
  }
}

/* Clavier physique (ordinateur, et la plupart des claviers mobiles qui transmettent la touche). */
function handleKeyDown(event, row, col) {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }
  var key = event.key;

  if (puzzleSolved && !ARROW_MOVES[key]) {
    // Grille réussie : les cases ne sont plus modifiables (seules les flèches restent actives).
    if (/^[a-z]$/i.test(key) || key === "Backspace" || key === "Delete") {
      event.preventDefault();
    }
    return;
  }

  if (/^[a-z]$/i.test(key)) {
    event.preventDefault();
    enterLetter(row, col, key.toUpperCase());
  } else if (key === "Backspace" || key === "Delete") {
    event.preventDefault();
    eraseLetter(row, col, key === "Backspace");
  } else if (ARROW_MOVES[key]) {
    event.preventDefault();
    moveWithArrow(row, col, ARROW_MOVES[key]);
  }
}

/* Flèches : passe à la case blanche voisine (en sautant les cases noires). */
function moveWithArrow(row, col, move) {
  activeDirection = move.direction;
  var r = row + move.dr;
  var c = col + move.dc;
  while (inBounds(r, c)) {
    if (cellInputs[r][c]) {
      focusCell(r, c);
      return;
    }
    r += move.dr;
    c += move.dc;
  }
  // Bord de la grille : on change seulement de sens si possible.
  selectCell(row, col, move.direction);
}

/*
 * Saisie par clavier virtuel (certains claviers Android ne transmettent pas la touche) :
 * on lit le contenu du champ après la frappe.
 */
function handleInput(input, row, col) {
  var previous = playerLetters[row][col];
  if (puzzleSolved) {
    input.value = previous;
    return;
  }
  if (input.value === "") {
    setLetter(row, col, "");
    return;
  }
  var letter = extractTypedLetter(input.value, previous);
  if (letter) {
    enterLetter(row, col, letter);
  } else {
    setLetter(row, col, previous); // caractère autre qu'une lettre : ignoré
  }
}

function showStatus(message) {
  var status = document.getElementById("selection-status");
  if (status) {
    status.textContent = message;
  }
}

var DEFAULT_STATUS = "Select a square or a clue, then type letters.";

/*
 * Génère une nouvelle grille à partir de WORD_LIST et l'affiche.
 * Tout l'état de la partie précédente est remis à zéro : lettres tapées,
 * cases signalées fausses, sélection, grille réussie, messages.
 */
function startNewPuzzle() {
  var container = document.getElementById("grid-container");
  if (!container) {
    return null;
  }
  var puzzle = buildPuzzle(WORD_LIST);

  entriesByCell = indexEntriesByCell(puzzle);
  playerLetters = createLetterGrid();
  puzzleCells = puzzle.cells;
  wrongCells = createMatrix(false);
  puzzleSolved = false;
  selectedEntry = null;
  activeCell = null;
  activeDirection = "across";
  pointerOnActiveCell = false;
  resetTimer();

  renderGrid(container, puzzle.cells);
  renderWordStrip(null);

  clueButtons = {};
  var acrossList = document.getElementById("clues-across");
  var downList = document.getElementById("clues-down");
  if (acrossList) {
    renderClueList(acrossList, puzzle.across);
  }
  if (downList) {
    renderClueList(downList, puzzle.down);
  }

  var checkButton = document.getElementById("check-button");
  if (checkButton) {
    checkButton.disabled = false;
  }
  showStatus(DEFAULT_STATUS);
  return puzzle;
}

/* Bouton « New grid » : nouvelle grille, et annonce dans la zone de message. */
function newGrid() {
  var puzzle = startNewPuzzle();
  if (puzzle) {
    showMessage("New grid ready: " + puzzle.across.length + " words across and " +
      puzzle.down.length + " words down.", "info");
  }
}

/*
 * Bouton « Reset » : efface toutes les lettres tapées et reprend la même grille
 * (mêmes mots, mêmes définitions). Les signalements de lettres fausses disparaissent,
 * et une grille réussie redevient modifiable.
 */
function resetGrid() {
  if (!puzzleCells.length) {
    return;
  }
  clearWrongMarks();
  playerLetters = createLetterGrid();
  cellInputs.forEach(function (line) {
    line.forEach(function (input) {
      if (input) {
        input.value = "";
        input.readOnly = false;
        input.removeAttribute("aria-readonly");
      }
    });
  });
  Object.keys(stripInputs).forEach(function (key) {
    stripInputs[key].value = "";
  });
  setStripReadOnly(false);
  puzzleSolved = false;
  resetTimer();
  var grid = document.querySelector(".grid");
  if (grid) {
    grid.classList.remove("grid--solved");
  }
  var checkButton = document.getElementById("check-button");
  if (checkButton) {
    checkButton.disabled = false;
  }
  showMessage("The grid has been reset. All your letters were cleared.", "info");
}

// Retient le type du dernier appui (souris, doigt, stylet) pour choisir où écrire.
document.addEventListener("pointerdown", function (event) {
  if (event.pointerType) {
    lastPointerType = event.pointerType;
  }
}, true);

document.addEventListener("DOMContentLoaded", function () {
  if (!startNewPuzzle()) {
    return;
  }

  var checkButton = document.getElementById("check-button");
  if (checkButton) {
    checkButton.addEventListener("click", checkGrid);
  }
  var resetButton = document.getElementById("reset-button");
  if (resetButton) {
    resetButton.addEventListener("click", resetGrid);
  }
  var newGridButton = document.getElementById("new-grid-button");
  if (newGridButton) {
    newGridButton.addEventListener("click", newGrid);
  }
});
