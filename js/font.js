/* Tipografía de bloques 5x7 (esquinas llenas: sin uniones en diagonal) para convertir texto en trayectos (unión de celdas). */
(function () {
  const F = {
    A: ['11111', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10010', '10010', '11111', '10001', '10001', '11111'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    O: ['11111', '10001', '10001', '10001', '10001', '10001', '11111'],
    P: ['11111', '10001', '10001', '11111', '10000', '10000', '10000'],
    R: ['11110', '10010', '10010', '11111', '10001', '10001', '10001'],
    S: ['11111', '10000', '10000', '11111', '00001', '00001', '11111'],
  };

  // Devuelve [{ch, mp}] con un MultiPolygon por letra; cell = tamaño de celda en mm
  function textToLetters(str, x, y, cell) {
    const out = [];
    let cx = x;
    for (const ch of str) {
      const rows = F[ch];
      if (!rows) { cx += cell * 4; continue; }
      const cells = [];
      rows.forEach((row, j) => [...row].forEach((bit, i) => {
        if (bit === '1') {
          const x0 = cx + i * cell, y0 = y + j * cell;
          cells.push([[[x0, y0], [x0 + cell, y0], [x0 + cell, y0 + cell], [x0, y0 + cell], [x0, y0]]]);
        }
      }));
      // unión de celdas ligeramente engordadas para soldar diagonales
      const mp = G.union(...cells);
      out.push({ ch, mp });
      cx += cell * 6;
    }
    return out;
  }

  const textWidth = (str, cell) => str.length * cell * 6 - cell;

  window.BlockFont = { textToLetters, textWidth };
})();
