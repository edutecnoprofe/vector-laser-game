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
  const tri = (ax, ay, bx, by, cx, cy) => mp([[[G.node(ax, ay), G.node(bx, by), G.node(cx, cy)]]]);
  // formas de los encargos del modo taller
  const luggageTag = () => G.difference(G.union(R(35, 35, 60, 30), tri(35, 35, 35, 65, 20, 50)), E(31, 50, 3));
  const firTree = () => G.difference(G.union(tri(60, 14, 80, 44, 40, 44), tri(60, 28, 85, 62, 35, 62), R(55, 62, 10, 10)), E(60, 31, 2.5));
  const bookmark = () => G.difference(G.union(R(45, 20, 30, 72), E(60, 20, 15)), E(60, 16, 3), tri(60, 82, 75, 93, 45, 93));
  const rocket = () => G.difference(G.union(R(50, 32, 20, 42),
    mp([[[G.node(50, 32, { x: 51, y: 20 }), G.node(60, 10, { x: 69, y: 20 }), G.node(70, 32)]]]),
    tri(60, 54, 80, 80, 40, 80)), E(60, 44, 5));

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
    // Encargos del modo taller (distintos de los del minijuego 2). El id es el del hueco que ocupan
    // (antes había llavero/posavasos/cartel/peces): así se conservan las estrellas y la nota de Classroom.
    etiqueta: {
      id: 'llavero', title: 'Etiquetas de mochila', client: 'Hugo', clientRole: 'delegado de 2º ESO', avatar: '#f4a259',
      material: 'carton', copies: 8,
      request: 'Para la excursión queremos 8 etiquetas de cartón para las mochilas, con forma de etiqueta de maleta y el agujero para el cordón. El nombre del grupo, LOBOS, grabado y relleno, y dos renglones marcados para escribir el nombre.',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference'], target: luggageTag, par: 2,
      hint: 'Un rectángulo y un triángulo girado 90° (o −90°) para la punta. Luego, el círculo del agujero.',
      extras: () => [
        { id: 'grupo', name: 'Texto «LOBOS»', kind: 'text', text: 'LOBOS', box: { x: 45, y: 38, cell: 1.4 }, want: ['fill'] },
        { id: 'renglones', name: 'Trayecto', kind: 'path', closed: false, lines: [[[42, 54], [90, 54]], [[42, 60], [90, 60]]], want: ['line'], badCut: 'slit' },
      ],
      sheet: { w: 300, h: 180, used: [[[0, 180], [0, 110], [60, 130], [80, 180], [0, 180]]] },
      goodUse: 0.57,
    },
    abeto: {
      id: 'posavasos', title: 'Adornos de abeto', client: 'Rosa', clientRole: 'AMPA del instituto', avatar: '#2a9d8f',
      material: 'contrachapado', copies: 6,
      request: 'Para el mercadillo: 6 abetos para colgar. El agujerito de arriba, para la cuerda. Las bolas, rellenas; la guirnalda, solo marcada. El archivo es el de la otra vez… revísalo.',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference'], target: firTree, par: 2,
      hint: 'Dos triángulos de distinto tamaño, uno encima del otro, y un rectángulo para el tronco. Une los tres a la vez y quita el agujero.',
      extras: () => [
        { id: 'bolas', name: 'Trayecto', kind: 'path', closed: true, mp: G.union(E(52, 50, 2.2), E(68, 54, 2.2), E(60, 40, 2)), want: ['fill'], badCut: 'island', label: 'las bolas', islandMsg: 'Las bolas se han cortado y se han caído: ahora el abeto tiene agujeros.' },
        { id: 'guirnalda', name: 'Trayecto', kind: 'path', closed: false, lines: [[[49, 47], [56, 44], [64, 49], [71, 46]], [[42, 58], [52, 57], [62, 60], [76, 57]]], want: ['line'], badCut: 'slit' },
      ],
      duplicateContour: true,
      sheet: { w: 300, h: 180, used: [[[300, 0], [300, 80], [240, 60], [220, 0], [300, 0]]] },
      goodUse: 0.38,
    },
    marcapaginas: {
      id: 'cartel', title: 'Marcapáginas calados', client: 'Paula', clientRole: 'biblioteca del instituto', avatar: '#b5838d',
      material: 'cartulina', copies: 10,
      request: 'Para el día del libro: 10 marcapáginas de cartulina con la palabra LEER calada (que se vea a contraluz), el agujero de arriba para la cinta y el corte en V de abajo. La rayita de debajo de la palabra, solo marcada.',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference'], target: bookmark, par: 2,
      hint: 'Rectángulo con un círculo arriba (únelos). Luego quita a la vez el agujero y un triángulo abajo para la V.',
      extras: () => [
        { id: 'palabra', name: 'Trayecto «LEER»', kind: 'letters', text: 'LEER', box: { x: 47.4, y: 40, cell: 1.1 }, want: ['cut'] },
        { id: 'raya', name: 'Trayecto', kind: 'path', closed: true, mp: R(50, 51.5, 20, 0.3), want: ['line'], badCut: 'thin' },
      ],
      sheet: { w: 300, h: 180, used: [[[110, 180], [130, 130], [190, 140], [200, 180], [110, 180]]] },
      goodUse: 0.64,
    },
    cohete: {
      id: 'peces', title: 'Cohetes de la feria', client: 'Nora', clientRole: 'club de ciencia', avatar: '#577590',
      material: 'contrachapado', copies: 4,
      request: 'Para la feria de ciencias: 4 cohetes de madera. La punta tiene los lados curvos. La ventanilla redonda, hueca. La franja de en medio, rellena, y los dos remaches solo marcados.',
      tools: ['rect', 'polygon', 'ellipse', 'union', 'difference', 'nodes'], target: rocket, par: 2,
      hint: 'Rectángulo para el cuerpo, un triángulo arriba (curva sus lados con la herramienta de nodos, N) y otro triángulo más ancho abajo para las aletas. Une todo y quita la ventanilla.',
      extras: () => [
        { id: 'franja', name: 'Trayecto', kind: 'path', closed: true, mp: R(52, 58, 16, 4), want: ['fill'], badCut: 'island', label: 'la franja', islandMsg: 'La franja se ha cortado y se ha caído: el cohete se ha partido.' },
        { id: 'remaches', name: 'Trayecto', kind: 'path', closed: true, mp: G.union(E(54, 67, 1.2), E(66, 67, 1.2)), want: ['line'], badCut: 'island', label: 'los remaches', islandMsg: 'Los remaches se han cortado y se han caído: dos agujeros que nadie pidió.' },
      ],
      sheet: { w: 300, h: 180, used: [[[140, 0], [220, 0], [200, 45], [150, 40], [140, 0]]] },
      goodUse: 0.32,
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

  const FULL = ['etiqueta', 'abeto', 'marcapaginas', 'cohete'].map((k) => ORDERS[k]);

  window.MATERIALS = MATERIALS;
  window.DESIGN_CHALLENGES = DESIGN;
  window.PREP_CHALLENGES = PREP;
  window.NEST_CHALLENGES = NEST;
  window.ORDERS = ORDERS;
  window.LEVELS = FULL;
  window.makeLetters = (str, x, y, cell) => BlockFont.textToLetters(str, x, y, cell);
})();
