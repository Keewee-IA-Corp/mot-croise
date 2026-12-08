/*
 * main.js — Affichage de la grille et des définitions (dessin dans le DOM).
 * La logique (génération de la grille, numérotation, mots) est dans grille.js.
 */
var DIRECTION_LABELS = { across: "Across", down: "Down" };

var cellElements = [];   // cellElements[row][col] → <td> de la case
var clueButtons = {};    // clueButtons[entry.id] → <button> de la définition
var selectedEntry = null;

function renderGrid(container, cells) {
  var table = document.createElement("table");
  table.className = "grid";

  var caption = document.createElement("caption");
  caption.className = "visually-hidden";
  caption.textContent = "Crossword grid, " + GRID_SIZE + " rows by " + GRID_SIZE + " columns";
  table.appendChild(caption);

  cellElements = [];
  var body = document.createElement("tbody");
  cells.forEach(function (line) {
    var tr = document.createElement("tr");
    var rowElements = [];
    line.forEach(function (cell) {
      var td = document.createElement("td");
      var inner = document.createElement("div");
      inner.className = "cell__inner";
      td.appendChild(inner);
      var label = "Row " + (cell.row + 1) + ", column " + (cell.col + 1);

      if (cell.black) {
        td.className = "cell cell--black";
        label += ", black square";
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
      }
      td.setAttribute("aria-label", label);
      tr.appendChild(td);
      rowElements.push(td);
    });
    body.appendChild(tr);
    cellElements.push(rowElements);
  });
  table.appendChild(body);

  container.innerHTML = "";
  container.appendChild(table);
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
      selectEntry(entry);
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
