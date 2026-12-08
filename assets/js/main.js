/*
 * main.js — Affichage de la grille et des définitions (dessin dans le DOM), sélection et saisie.
 * La logique (génération de la grille, numérotation, mots, lettres tapées) est dans grille.js.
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
function createCellInput(row, col, label) {
  var input = document.createElement("input");
  input.type = "text";
  input.className = "cell__input";
  input.setAttribute("aria-label", label);
  input.setAttribute("autocomplete", "off");
  input.setAttribute("autocapitalize", "characters");
  input.setAttribute("autocorrect", "off");
  input.setAttribute("spellcheck", "false");
  input.setAttribute("enterkeyhint", "next");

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
  if (isActiveCell(target.row, target.col)) {
    selectCell(target.row, target.col, entry.direction);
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
  }
  activeCell = { row: row, col: col };
  cellElements[row][col].classList.add("cell--active");
  activeDirection = direction;

  if (entry !== selectedEntry) {
    selectEntry(entry);
  }
}

function isActiveCell(row, col) {
  return activeCell !== null && activeCell.row === row && activeCell.col === col;
}

function focusCell(row, col) {
  var input = cellInputs[row] && cellInputs[row][col];
  if (input) {
    input.focus();
  }
}

/* Écrit une lettre (ou "" pour vider) dans une case : état du jeu + affichage. */
function setLetter(row, col, letter) {
  playerLetters[row][col] = letter;
  cellInputs[row][col].value = letter;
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

document.addEventListener("DOMContentLoaded", function () {
  var container = document.getElementById("grid-container");
  if (!container) {
    return;
  }
  var puzzle = buildPuzzle(WORD_LIST);
  entriesByCell = indexEntriesByCell(puzzle);
  playerLetters = createLetterGrid();
  renderGrid(container, puzzle.cells);

  clueButtons = {};
  var acrossList = document.getElementById("clues-across");
  var downList = document.getElementById("clues-down");
  if (acrossList) {
    renderClueList(acrossList, puzzle.across);
  }
  if (downList) {
    renderClueList(downList, puzzle.down);
  }
});
