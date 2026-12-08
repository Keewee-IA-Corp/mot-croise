/*
 * main.js — Affichage de la grille (dessin dans le DOM).
 * La logique (cases noires, numérotation) est dans grille.js.
 */
function renderGrid(container, cells) {
  var table = document.createElement("table");
  table.className = "grid";

  var caption = document.createElement("caption");
  caption.className = "visually-hidden";
  caption.textContent = "Crossword grid, " + GRID_SIZE + " rows by " + GRID_SIZE + " columns";
  table.appendChild(caption);

  var body = document.createElement("tbody");
  cells.forEach(function (line) {
    var tr = document.createElement("tr");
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
    });
    body.appendChild(tr);
  });
  table.appendChild(body);

  container.innerHTML = "";
  container.appendChild(table);
}

document.addEventListener("DOMContentLoaded", function () {
  var container = document.getElementById("grid-container");
  if (container) {
    renderGrid(container, buildGrid());
  }
});
