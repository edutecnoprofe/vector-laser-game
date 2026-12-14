/* Retos de los tres minijuegos y encargos completos. Coordenadas en mm. */
(function () {
  const mp = (polys) => G.toMP(polys);
  const R = (x, y, w, h) => mp(G.rect(x, y, w, h));
  const E = (cx, cy, rx, ry = rx) => mp(G.ellipse(cx, cy, rx, ry));

  // Materiales: k = profundidad relativa por (potencia% / velocidad mm/s) en una pasada.
  // Atraviesa si k·P/v·pasadas ≥ 1. Si una sola pasada supera "quema", los bordes se carbonizan;
  // si supera "llama", el material arde. Valores inventados para el juego: la relación sí es real.
  const MATERIALS = {
    contrachapado: { name: 'Contrachapado 3 mm', k: 0.08, char: 1.7, fire: null, color: '#d8b27a', grain: '#c49a5c', edge: '#7a4a1e', tip: 'Madera de 3 mm: hace falta mucha energía para atravesarla. Las pasadas extra queman menos que ir muy despacio.' },
    carton: { name: 'Cartón 2 mm', k: 0.4, char: 1.8, fire: 3.0, color: '#c9a574', grain: '#b48f5f', edge: '#5e3d1c', tip: 'Cartón: se corta con mucha menos energía que la madera y puede prender si te pasas.' },
    cartulina: { name: 'Cartulina', k: 1.5, char: 1.6, fire: 2.4, color: '#e9e4f2', grain: '#d9d2ea', edge: '#6b5a3a', tip: 'Cartulina: muy fina. Con potencia alta y velocidad baja arde enseguida.' },
  };

  // ---------- formas ----------
  const house = () => G.difference(G.union(R(40, 45, 40, 35), mp([[[G.node(35, 45), G.node(60, 22), G.node(85, 45)]]])), E(60, 34, 4));
  const leaf = () => G.intersection(E(45, 50, 35), E(75, 50, 35));
  const plaque = () => G.difference(G.union(R(20, 35, 80, 30), E(20, 50, 15), E(100, 50, 15)), E(12, 50, 3), E(108, 50, 3));
  const fish = () => G.difference(G.union(E(52, 50, 28, 18), mp([[[G.node(76, 50), G.node(100, 32, { x: 90, y: 50 }), G.node(100, 68)]]])), E(38, 46, 3));
  const frame = () => G.difference(R(30, 25, 60, 50), R(40, 35, 40, 30));
  const moon = () => G.difference(E(55, 50, 30), E(70, 42, 26));
  const heart = () => {
    const sq = mp(G.mapPolys(G.rect(45, 43, 30, 30), G.rotateFn(60, 58, 45)));
    return G.union(sq, E(49.4, 47.4, 15), E(70.6, 47.4, 15));
  };
  const flower = () => G.difference(G.union(E(60, 50, 11), E(60, 34, 10), E(76, 50, 10), E(60, 66, 10), E(44, 50, 10)), E(60, 50, 4));
  const medal = () => G.difference(E(60, 52, 28), E(60, 31, 3));
  const disc = () => E(20, 20, 20);
  const starShape = () => mp(G.star(20, 20, 20, 5, 0.45));

  // ---------- Minijuego 1: diseño vectorial ----------
  const DESIGN = [
    { id: 'd-marco', title: 'Marco de foto', tools: ['rect', 'difference'], target: frame, par: 1, hint: 'Dos rectángulos. El de arriba recorta al de abajo.' },
    { id: 'd-casa', title: 'Casita', tools: ['rect', 'polygon', 'ellipse', 'union', 'difference'], target: house, par: 2, hint: 'Un rectángulo, un triángulo (polígono de 3 lados) y un círculo para el agujero.' },
    { id: 'd-luna', title: 'Luna', tools: ['ellipse', 'difference', 'union'], target: moon, par: 1, hint: 'Un círculo que se come a otro.' },
    { id: 'd-hoja', title: 'Hoja', tools: ['ellipse', 'union', 'difference', 'intersection'], target: leaf, par: 1, hint: '¿Qué tienen en común dos círculos que se solapan?' },
    { id: 'd-corazon', title: 'Corazón', tools: ['rect', 'ellipse', 'union', 'difference', 'intersection'], target: heart, par: 1, hint: 'Un cuadrado girado 45° y dos círculos.' },
    { id: 'd-cartel', title: 'Cartel colgante', tools: ['rect', 'ellipse', 'union', 'difference', 'intersection'], target: plaque, par: 3, hint: 'Rectángulo con extremos redondos y dos agujeros.' },
    { id: 'd-flor', title: 'Flor', tools: ['ellipse', 'union', 'difference', 'intersection'], target: flower, par: 2, hint: 'Duplicar (Ctrl D) y los campos X/Y te ayudan a colocar los pétalos.' },
    { id: 'd-pez', title: 'Pez', tools: ['rect', 'polygon', 'ellipse', 'union', 'difference', 'intersection', 'nodes'], target: fish, par: 2, hint: 'La cola es un triángulo con un lado curvado con la herramienta de nodos (N). Curva antes de unir.' },
  ];

  // ---------- Encargos (archivo del cliente con extras) ----------
  const ORDERS = {
    llavero: {
      id: 'llavero', title: 'Llaveros casita', client: 'Lucía', clientRole: 'club de lectura', avatar: '#e07a5f',
      material: 'contrachapado', copies: 6,
      request: '¡Hola! Quiero 6 llaveros con forma de casita para el club. El agujero del tejado es para la anilla. La ventana, que se vea dibujada… ¡no quiero un agujero ahí!',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference'], target: house, par: 2,
      extras: () => [{ id: 'ventana', name: 'Trayecto', kind: 'path', closed: true, mp: R(52, 54, 16, 14), want: ['line', 'fill'], badCut: 'island', label: 'la ventana', islandMsg: 'La ventana se ha cortado y se ha caído: ¡ahora hay un agujero!' }],
      sheet: { w: 300, h: 180, used: [[[0, 0], [70, 0], [58, 60], [30, 120], [0, 135], [0, 0]]] },
      goodUse: 0.51,
    },
    posavasos: {
      id: 'posavasos', title: 'Posavasos hoja', client: 'Bar Sol', clientRole: 'cafetería del barrio', avatar: '#f2cc8f',
      material: 'carton', copies: 8,
      request: 'Necesitamos 8 posavasos con forma de hoja, en cartón. Que lleven el nombre SOL grabado y relleno, y el nervio de la hoja grabado. ¡El archivo te lo mando tal cual lo hicimos!',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference', 'intersection'], target: leaf, par: 1,
      extras: () => [
        { id: 'nervio', name: 'Trayecto', kind: 'path', closed: false, lines: [[[60, 56], [60, 80]], [[60, 66], [53, 60]], [[60, 72], [67, 66]]], want: ['line'], badCut: 'slit' },
        { id: 'texto', name: 'Texto «SOL»', kind: 'text', text: 'SOL', box: { x: 46.6, y: 35, cell: 1.6 }, want: ['fill'] },
      ],
      sheet: { w: 300, h: 180, used: [[[300, 0], [300, 70], [250, 55], [215, 0], [300, 0]]] },
      goodUse: 0.52,
    },
    cartel: {
      id: 'cartel', title: 'Cartel con nombre', client: 'Pablo', clientRole: 'alumno de 3º B', avatar: '#81b29a',
      material: 'contrachapado', copies: 2,
      request: 'Quiero 2 carteles con mi nombre calado (que atraviese la madera) para poner una luz detrás. Los dos agujeritos de los lados son para colgarlo. La rayita de debajo del nombre, solo marcada.',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference', 'intersection'], target: plaque, par: 3,
      extras: () => [
        { id: 'nombre', name: 'Trayecto «PABLO»', kind: 'letters', text: 'PABLO', box: { x: 22.3, y: 39.5, cell: 2.6 }, want: ['cut'] },
        { id: 'raya', name: 'Trayecto', kind: 'path', closed: true, mp: R(25, 60.6, 70, 0.4), want: ['line'], badCut: 'thin' },
      ],
      duplicateContour: true,
      sheet: { w: 300, h: 180, used: [[[0, 180], [0, 95], [90, 120], [140, 180], [0, 180]]] },
      goodUse: 0.47,
    },
    peces: {
      id: 'peces', title: 'Peces para un móvil', client: 'Marta', clientRole: 'profe de Plástica', avatar: '#3d5a80',
      material: 'cartulina', copies: 10,
      request: 'Para el móvil de la clase necesito 10 peces de cartulina. Fíjate en la cola: es curva. El ojo, hueco, para pasar el hilo. Las escamas, solo dibujadas.',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference', 'intersection', 'nodes'], target: fish, par: 2,
      extras: () => [{ id: 'escamas', name: 'Trayecto', kind: 'path', closed: false, lines: [[[50, 40], [55, 46], [50, 52]], [[58, 40], [63, 46], [58, 52]], [[54, 50], [59, 56], [54, 62]]], want: ['line'], badCut: 'slit' }],
      sheet: { w: 300, h: 180, used: [[[120, 0], [210, 0], [190, 40], [140, 45], [120, 0]]] },
      goodUse: 0.44,
    },
    medalla: {
      id: 'medalla', title: 'Medallas del torneo', client: 'Iván', clientRole: 'entrenador de baloncesto', avatar: '#e9c46a',
      material: 'contrachapado', copies: 4,
      request: 'Medallas para el torneo: la estrella del centro bien rellena y oscura, el aro de dentro solo marcado y el agujero de arriba para la cinta. El archivo lo copié de otro y lo pegué encima… revísalo bien.',
      target: medal,
      extras: () => [
        { id: 'estrella', name: 'Trayecto', kind: 'path', closed: true, mp: mp(G.star(60, 54, 15, 5, 0.45)), want: ['fill'], badCut: 'island', label: 'la estrella', islandMsg: 'La estrella se ha cortado y se ha caído por la rejilla.' },
        { id: 'aro', name: 'Trayecto', kind: 'path', closed: true, mp: E(60, 52, 23), want: ['line'], badCut: 'island', label: 'el aro', islandMsg: 'El aro se ha cortado: todo el centro de la medalla se ha caído.' },
      ],
      sheet: { w: 300, h: 180, used: [] },
    },
  };
  // ajustes con los que llega la máquina en cada reto de preparación (el último trabajo que se hizo)
  const PREP = [
    { order: 'llavero', copies: 3, settings: { cut: { power: 100, speed: 6, passes: 1 }, eng: { power: 40, speed: 20 }, order: ['fill', 'line', 'cutInner', 'cutOuter'] } },
    { order: 'medalla', copies: 3, dup: true, settings: { cut: { power: 100, speed: 6, passes: 1 }, eng: { power: 30, speed: 60 }, order: ['cutInner', 'cutOuter', 'fill', 'line'] } },
    { order: 'posavasos', copies: 4, settings: { cut: { power: 100, speed: 6, passes: 1 }, eng: { power: 40, speed: 20 }, order: ['fill', 'line', 'cutInner', 'cutOuter'] } },
    { order: 'cartel', copies: 2, settings: { cut: { power: 100, speed: 4, passes: 1 }, eng: { power: 40, speed: 20 }, order: ['fill', 'line', 'cutOuter', 'cutInner'] } },
    { order: 'peces', copies: 4, settings: { cut: { power: 60, speed: 10, passes: 1 }, eng: { power: 40, speed: 20 }, order: ['line', 'cutOuter', 'fill', 'cutInner'] } },
  ];

  // ---------- Minijuego 3: encaje (nesting) ----------
  const label = () => R(0, 0, 45, 30);
  const strip = () => R(0, 0, 60, 22);
  const pennant = () => mp([[[G.node(0, 0), G.node(40, 0), G.node(20, 42)]]]);
  const coaster = () => E(20, 20, 18);
  const NEST = [
    { id: 'n-rect', title: 'Etiquetas', intro: 'Empieza fácil: rectángulos en una plancha nueva. Júntalos en una esquina respetando la separación.', material: 'contrachapado', sheet: { w: 170, h: 110, used: [] }, pieces: [{ shape: label, count: 6 }], use: [0.68, 0.78] },
    { id: 'n-tiras', title: 'Tiras para cajas', intro: 'La plancha ya está empezada. Gira las tiras con R si así caben mejor.', material: 'contrachapado', sheet: { w: 200, h: 130, used: [[[0, 0], [70, 0], [0, 55], [0, 0]]] }, pieces: [{ shape: strip, count: 7 }], use: [0.56, 0.64] },
    { id: 'n-discos', title: 'Posavasos redondos', intro: 'Los círculos dejan huecos entre sí. Si desplazas media pieza cada fila, encajan mejor.', material: 'carton', sheet: { w: 200, h: 130, used: [] }, pieces: [{ shape: coaster, count: 9 }], use: [0.53, 0.61] },
    { id: 'n-banderines', title: 'Banderines', intro: 'Triángulos: si giras uno de cada dos (R dos veces = 180°), encajan como un puzle.', material: 'cartulina', sheet: { w: 220, h: 120, used: [] }, pieces: [{ shape: pennant, count: 10 }], use: [0.49, 0.56] },
    { id: 'n-casas', title: 'Seis casitas', intro: 'Formas más complicadas en una plancha empezada.', material: 'contrachapado', sheet: { w: 220, h: 150, used: [[[0, 0], [45, 0], [30, 60], [0, 75], [0, 0]]] }, pieces: [{ shape: house, count: 6 }], use: [0.50, 0.57] },
    { id: 'n-mezcla', title: 'Carteles y posavasos', intro: 'Dos tipos de pieza: coloca primero las grandes y rellena los huecos con las pequeñas.', material: 'contrachapado', sheet: { w: 300, h: 180, used: [[[300, 180], [300, 110], [240, 140], [220, 180], [300, 180]]] }, pieces: [{ shape: plaque, count: 2 }, { shape: disc, count: 6 }], use: [0.49, 0.56] },
    { id: 'n-gran', title: 'El gran pedido', intro: 'Prueba final: cuatro tipos de pieza.', material: 'contrachapado', sheet: { w: 300, h: 180, used: [[[100, 0], [170, 0], [150, 50], [110, 40], [100, 0]]] }, pieces: [{ shape: house, count: 3 }, { shape: heart, count: 3 }, { shape: leaf, count: 3 }, { shape: disc, count: 3 }], use: [0.48, 0.54] },
  ];

  const FULL = ['llavero', 'posavasos', 'cartel', 'peces'].map((k) => ORDERS[k]);

  window.MATERIALS = MATERIALS;
  window.DESIGN_CHALLENGES = DESIGN;
  window.PREP_CHALLENGES = PREP;
  window.NEST_CHALLENGES = NEST;
  window.ORDERS = ORDERS;
  window.LEVELS = FULL;
  window.makeLetters = (str, x, y, cell) => BlockFont.textToLetters(str, x, y, cell);
})();
