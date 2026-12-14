/* Flujo: portada, menú de minijuegos, retos, resultados, cuaderno de reglas y guardado. */
(function () {
  const RULES = {
    booleanas: 'Diferencia: el objeto de ARRIBA recorta al de abajo. Unión suma, Intersección deja solo lo común.',
    capas: 'Cada color es una orden para la máquina: rojo corta el contorno, magenta corta por dentro, azul marca una línea, negro rellena. Lo que no está en ninguna capa, no se hace.',
    cerrado: 'Solo un trayecto cerrado separa una pieza. Una línea abierta cortada hace una raja; rellenarla no hace nada.',
    duplicado: 'Dos líneas iguales una encima de otra = el láser pasa dos veces y quema el borde. Bórralas antes de cortar.',
    texto: 'Convierte el texto en trayecto (Trayecto › Objeto a trayecto) antes de llevarlo a la láser: otro ordenador puede no tener tu tipografía y pondría otra. No se cambia la letra: se convierte en dibujo.',
    islas: 'Las islas (el centro de la O, la A, la B…) se caen si las cortas sin puentes. Usa puentes o una letra de plantilla (stencil).',
    fino: 'Lo que es más fino que lo que aguanta el material no se puede cortar: márcalo con grabado de línea.',
    secuencia: 'Primero se graba y después se corta: una pieza suelta se mueve y el grabado sale torcido.',
    orden: 'Pon los cortes de dentro y el contorno en capas distintas, y corta primero los interiores y al final el contorno: si la pieza se suelta antes, se mueve.',
    energia: 'Energía = potencia ÷ velocidad × pasadas. Poca: no atraviesa. Mucha en una sola pasada: quema o arde. Mejor dos pasadas que una muy lenta.',
    grabado: 'El grabado necesita mucha menos energía que el corte: poca potencia y mucha velocidad.',
    material: 'Cada material pide sus ajustes. Antes de cortar todo, haz una prueba en una esquina.',
    separacion: 'Deja al menos 2 mm entre piezas y 3 mm con el borde de la plancha o con lo ya cortado.',
    aprovechar: 'Girar piezas y encajar unas en los huecos de otras ahorra plancha: lo que sobra en un bloque sirve para otro trabajo.',
  };
  const RULE_ORDER = Object.keys(RULES);

  // Iconos de línea propios (no emojis): se ven igual en todos los ordenadores del aula
  const MODE_ICONS = {
    design: '<svg class="mode-svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 38 C14 12 30 10 40 16"/><path d="M30 8 L40 16 L34 26" stroke-width="1.6" stroke-dasharray="3 3"/><rect x="5" y="35" width="6" height="6" fill="currentColor"/><rect x="37" y="13" width="6" height="6" fill="currentColor"/><circle cx="30" cy="8" r="2.5"/><circle cx="34" cy="26" r="2.5"/></svg>',
    prep: '<svg class="mode-svg" viewBox="0 0 48 48" fill="none" stroke-width="2.6" stroke-linejoin="round"><path d="M24 6 L42 15 L24 24 L6 15 Z" stroke="#2f80ed"/><path d="M6 24 L24 33 L42 24" stroke="#c43be0" stroke-dasharray="5 2.5"/><path d="M6 33 L24 42 L42 33" stroke="#e63946"/></svg>',
    nest: '<svg class="mode-svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="4" y="6" width="40" height="36" rx="2" stroke-opacity=".5"/><rect x="9" y="11" width="14" height="12" fill="currentColor" fill-opacity=".35"/><circle cx="34" cy="17" r="6" fill="currentColor" fill-opacity=".35"/><path d="M9 37 L18 27 L27 37 Z" fill="currentColor" fill-opacity=".35"/><rect x="30" y="27" width="9" height="10" fill="currentColor" fill-opacity=".35"/></svg>',
    full: '<svg class="mode-svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="5" y="10" width="38" height="28" rx="3"/><path d="M5 18 H43"/><path d="M14 18 V26" stroke="#e8603c"/><circle cx="14" cy="28" r="2.4" fill="#e8603c" stroke="none"/><rect x="10" y="31" width="28" height="3" fill="#d8b27a" stroke="none"/></svg>',
  };
  const MODES = {
    design: { title: 'Minijuego 1 · Diseño vectorial', short: 'Diseño vectorial', icon: 'design', color: '#e8603c', soft: 'Inkscape', desc: 'Reproduce bocetos con formas, Unión, Diferencia, Intersección y nodos. Cuantas menos operaciones, mejor.', list: () => DESIGN_CHALLENGES },
    prep: { title: 'Minijuego 2 · Preparar, grabar y cortar', short: 'Grabar y cortar', icon: 'prep', color: '#a0623a', soft: 'Falcon Design', desc: 'Llegan archivos de clientes. Asigna capas, arregla errores, ordena grabados y cortes y ajusta la energía.', list: () => PREP_CHALLENGES.map((p) => Object.assign({}, ORDERS[p.order], { id: 'p-' + p.order, prep: p, copies: p.copies, duplicateContour: !!p.dup })) },
    nest: { title: 'Minijuego 3 · Aprovechar la plancha', short: 'Aprovechar material', icon: 'nest', color: '#b98a4a', soft: 'Encaje', desc: 'Coloca piezas en planchas ya empezadas. Gira, encaja y deja separación suficiente.', list: () => NEST_CHALLENGES },
    full: { title: 'Modo taller · Encargos completos', short: 'Encargos completos', icon: 'full', color: '#5fb8a6', soft: 'Todo junto', desc: 'Diseña, prepara y encaja el mismo encargo de principio a fin.', list: () => LEVELS },
  };

  // Progreso en este navegador. Sin cuenta: 'hyc-save2'. Con cuenta de Google: uno por alumno
  // ('hyc-save2:<email>'), para que en un ordenador compartido no se mezclen las estrellas.
  const ANON_KEY = 'hyc-save2';
  let saveKey = ANON_KEY;
  const save = {
    load(key = saveKey) { try { const s = JSON.parse(localStorage.getItem(key)); return s && s.stars ? s : null; } catch (e) { return null; } },
    write(s) { localStorage.setItem(saveKey, JSON.stringify(s)); },
  };
  let S = save.load() || { stars: {}, rules: [], settings: null };
  const $ = (id) => document.getElementById(id);
  let current = null; // { mode, item, idx, design, prep, nest, phase, view, attempts }
  let openMode = null;

  function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id)); }
  function updateMute() { document.querySelectorAll('.mute-btn').forEach((b) => { b.textContent = Sound.muted ? '🔇' : '🔊'; b.title = Sound.muted ? 'Activar sonido' : 'Silenciar'; }); }
  document.querySelectorAll('.mute-btn').forEach((b) => b.onclick = () => { Sound.toggle(); updateMute(); });
  updateMute();
  const starsHTML = (n, max = 3) => { let h = ''; for (let i = 0; i < max; i++) h += i < n ? '★' : '<span class="off">★</span>'; return h; };
  const modeStars = (m) => MODES[m].list().reduce((a, it) => a + (S.stars[it.id] || 0), 0);

  function thumbMP(mp, color) {
    const b = G.bboxMP(mp), pad = 6;
    return `<svg viewBox="${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}"><path d="${G.pathFromMP(mp)}" fill="${color}" stroke="#e63946" stroke-width="${Math.max(b.w, b.h) / 150}" fill-rule="evenodd"/></svg>`;
  }
  function itemThumb(mode, it) {
    if (mode === 'nest') {
      const mps = it.pieces.map((p, i) => G.mapMP(p.shape(), (x, y) => [x + i * 0, y]));
      const one = it.pieces[0].shape();
      return thumbMP(one, MATERIALS[it.material].color) ;
    }
    if (mode === 'design') return thumbMP(it.target(), '#e6d3b5');
    return thumbMP(it.target(), MATERIALS[it.material].color);
  }

  // ---------- Menú ----------
  function board() {
    show('screen-board');
    const all = Object.keys(MODES).reduce((a, m) => a + MODES[m].list().length * 3, 0);
    const total = Object.keys(MODES).reduce((a, m) => a + modeStars(m), 0);
    $('star-total').innerHTML = `★ ${total} / ${all}`;
    const box = $('orders'); box.innerHTML = '';
    if (!openMode) {
      $('board-title').textContent = 'Elige minijuego';
      let pick = null;
      for (const [m, info] of Object.entries(MODES)) {
        const n = MODES[m].list().length;
        const d = document.createElement('div'); d.className = 'order'; d.style.setProperty('--mode', info.color);
        d.innerHTML = `<div class="mode-icon">${MODE_ICONS[info.icon]}</div><div class="row"><b>${info.title}</b></div>
          <div class="muted">${info.desc}</div><div class="row"><span class="muted">${n} retos · como en ${info.soft}</span><span class="spacer"></span><span class="stars">★ ${modeStars(m)}/${n * 3}</span></div>`;
        const n3 = MODES[m].list().length * 3;
        const isNext = !pick && modeStars(m) < n3; if (isNext) pick = m;
        const b = document.createElement('button'); b.className = isNext ? 'primary' : ''; b.textContent = isNext ? 'Sigue aquí →' : 'Entrar';
        const go = () => { Sound.click(); openMode = m; board(); };
        b.onclick = (e) => { e.stopPropagation(); go(); };
        d.classList.add('clickable'); d.tabIndex = 0; d.setAttribute('role', 'button');
        d.onclick = go; d.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
        d.appendChild(b); box.appendChild(d);
      }
    } else {
      const info = MODES[openMode];
      $('board-title').innerHTML = '';
      const back = document.createElement('button'); back.textContent = '← Minijuegos'; back.onclick = () => { Sound.click(); openMode = null; board(); };
      $('board-title').append(back, ' ', info.title);
      info.list().forEach((it, i) => {
        const prev = info.list()[i - 1];
        const unlocked = i === 0 || S.stars[prev.id] !== undefined;
        const d = document.createElement('div'); d.className = 'order' + (unlocked ? '' : ' locked');
        const sub = openMode === 'design' ? `Par: ${it.par} operación${it.par > 1 ? 'es' : ''}` : openMode === 'nest' ? `${MATERIALS[it.material].name} · ${it.pieces.reduce((s, p) => s + p.count, 0)} piezas` : `${it.client} · ${MATERIALS[it.material].name} · ${it.copies} copias`;
        d.innerHTML = `${itemThumb(openMode, it)}<div class="row"><b>${i + 1}. ${it.title}</b><span class="spacer"></span><span class="stars">${starsHTML(S.stars[it.id] || 0)}</span></div><div class="muted">${sub}</div>`;
        const b = document.createElement('button'); b.className = unlocked ? 'primary' : '';
        b.textContent = unlocked ? (S.stars[it.id] !== undefined ? 'Repetir' : 'Jugar') : '🔒 Termina el anterior';
        b.disabled = !unlocked; b.onclick = () => { Sound.click(); start(openMode, i); };
        d.appendChild(b); box.appendChild(d);
      });
    }
    const ul = $('rules-list'); ul.innerHTML = '';
    let locked = 0;
    for (const k of RULE_ORDER) {
      const has = S.rules.includes(k);
      if (!has) { locked++; if (locked > 3) continue; }
      const li = document.createElement('li');
      li.className = has ? '' : 'locked'; li.textContent = has ? RULES[k] : '🔒 Regla por descubrir';
      ul.appendChild(li);
    }
    if (locked > 3) { const li = document.createElement('li'); li.className = 'locked'; li.textContent = `… y ${locked - 3} reglas más por descubrir`; ul.appendChild(li); }
  }

  // ---------- Reto ----------
  function start(mode, idx) {
    const item = MODES[mode].list()[idx];
    current = { mode, idx, item, design: {}, prep: {}, nest: {}, phase: null, view: null, attempts: 0 };
    show('screen-work');
    const isOrder = mode === 'prep' || mode === 'full';
    current.who = isOrder ? item.client : '@' + mode;
    $('cl-avatar').className = 'avatar'; $('cl-avatar').innerHTML = Portrait.svg(current.who, '');
    $('cl-name').textContent = isOrder ? item.client : item.title;
    $('cl-role').textContent = isOrder ? item.clientRole : `${MODES[mode].short} · reto ${idx + 1} de ${MODES[mode].list().length}`;
    $('cl-request').textContent = isOrder ? item.request : mode === 'design'
      ? `Reproduce el boceto «${item.title}». Intenta usar como mucho ${item.par} operación${item.par > 1 ? 'es' : ''} de trayecto.`
      : `Hay que cortar todas estas piezas en la plancha que ha sobrado de otros trabajos. Aprovecha bien el material, pero sin pegarlas demasiado.`;
    const facts = document.querySelector('.order-facts');
    facts.style.display = mode === 'design' ? 'none' : '';
    $('cl-material').textContent = mode === 'design' ? '' : MATERIALS[item.material].name;
    $('cl-copies-label').textContent = mode === 'nest' ? 'Piezas' : 'Copias';
    $('cl-copies').textContent = mode === 'nest' ? item.pieces.reduce((s, p) => s + p.count, 0) : item.copies || '';
    const phases = { design: ['design'], prep: ['prep', 'cut'], nest: ['nest'], full: ['design', 'prep', 'nest'] }[mode];
    const labels = { design: '1 · Diseñar <small>Inkscape</small>', prep: (mode === 'full' ? '2' : '1') + ' · Preparar <small>Falcon Design</small>', cut: '2 · Cortar', nest: (mode === 'full' ? '3 · Encajar y cortar' : 'Encajar y cortar') };
    document.querySelector('.phases').innerHTML = phases.map((p) => `<span data-phase="${p}">${labels[p]}</span>`).join('');
    phase(phases[0]);
  }

  function phase(p) {
    Tutorial.stop();
    if (current.view && current.view.destroy) current.view.destroy();
    current.phase = p;
    const spans = [...document.querySelectorAll('.phases span')];
    const order = spans.map((s) => s.dataset.phase);
    spans.forEach((s) => { s.classList.toggle('on', s.dataset.phase === p); s.classList.toggle('done', order.indexOf(s.dataset.phase) < order.indexOf(p)); });
    const stage = $('stage'), side = $('phase-side');
    const { mode, item } = current;
    if (p === 'design') {
      current.view = new Design(item, current.design, stage, side, null, () => {
        if (mode === 'design') return designResult();
        Sound.good(); current.prep = {}; current.nest = {}; phase('prep');
      }, mode === 'design' ? { doneLabel: 'Terminar diseño ✔', task: 'Reproduce el boceto naranja. ★ al 80 %, ★ al 92 % y ★ si no pasas del par de operaciones.' } : {});
    } else if (p === 'prep') {
      const designMP = mode === 'full' ? current.design.result : item.target();
      const settings = mode === 'prep' ? item.prep.settings : fullSettings(item);
      current.view = new Prep(item, current.prep, designMP, stage, side, (dir) => {
        if (dir === 'back') { phase('design'); return; }
        phase(mode === 'prep' ? 'cut' : 'nest');
      }, { settings, noBack: mode === 'prep', nextLabel: mode === 'prep' ? '▶ Enviar a la láser' : undefined });
    } else if (p === 'cut') {
      current.attempts++;
      current.nest = {};
      const mp = item.target();
      const sheetW = 250, sheetH = 130;
      current.view = new Nest({ level: item, state: current.nest, host: stage, side, material: item.material, sheet: { w: sheetW, h: sheetH, used: [] },
        types: [{ mp, elements: current.prep.elements, count: item.copies }], settings: current.prep.settings, auto: true,
        task: '<div class="side-box"><h4>La máquina está trabajando</h4><div class="muted">Mira qué hace con cada capa y en qué orden.</div></div>',
        onDone: (res) => prepResult(res) });
    } else if (p === 'nest') {
      if (mode === 'nest') {
        current.attempts++;
        const types = item.pieces.map((pc) => ({ mp: pc.shape(), count: pc.count }));
        const good = { energy: { through: true, char: false, fire: false }, engrave: null, defects: [], rules: [] };
        current.view = new Nest({ level: item, state: current.nest, host: stage, side, material: item.material, sheet: item.sheet, types, ev: good, goal: item.use,
          settings: { order: ['fill', 'line', 'cutInner', 'cutOuter'] },
          task: `<div class="side-box"><h4>Tu tarea</h4><div class="muted">${item.intro}</div>
            <ol class="goal-list"><li>Coloca <b>todas</b> las piezas dentro de la línea discontinua (3 mm del borde) y fuera de lo oscuro.</li>
            <li>Los <b style="color:#9a5f10">halos amarillos</b> no se pueden pisar: así quedan 2 mm entre piezas. Si sale una raya roja con «1,2 mm», sepáralas.</li>
            <li>Deja los <b style="color:#2f7d55">retales verdes</b> lo más grandes posible: junta las piezas y no dejes huecos sueltos.</li></ol>
            <div class="muted">★ todas bien · ★ ${Math.round(item.use[0] * 100)} % · ★ ${Math.round(item.use[1] * 100)} % de aprovechamiento</div></div>
            <details class="side-box"><summary><h4>¿Cómo se calcula?</h4></summary><div class="muted">Aprovechamiento = área de las piezas ÷ plancha gastada. La plancha gastada es todo lo libre que <b>no</b> queda dentro de los <b>dos retales verdes</b> (los dos rectángulos libres más grandes, de al menos 15 × 15 mm), porque los trocitos sueltos acaban en la basura.</div></details>`,
          onDone: (res) => nestResult(res) });
      } else {
        current.view = new Nest({ level: item, state: current.nest, host: stage, side, material: item.material, sheet: item.sheet,
          types: [{ mp: current.design.result, elements: current.prep.elements, count: item.copies }], settings: current.prep.settings, backLabel: '← Volver a preparar',
          task: `<div class="side-box"><h4>Tu tarea</h4><div class="muted">Coloca las ${item.copies} copias en la plancha. Lo oscuro ya se usó. Cuanto más juntas (sin pasarte), más plancha queda para el próximo encargo.</div></div>`,
          onDone: (res) => { if (res.back) { phase('prep'); return; } fullResult(res); } });
      }
    }
    $('btn-help').style.display = TUTS[p] ? '' : 'none';
    runTutorial(p);
  }


  // ---------- Tutoriales ----------
  const q = (sel) => document.querySelector(sel);
  const qa = (sel) => [...document.querySelectorAll(sel)];
  const btnsWith = (...txt) => qa('#stage button').filter((b) => txt.some((t) => b.textContent.includes(t)));
  const parentBox = (sel) => { const e = q(sel); return e && e.closest('.side-box'); };
  // zona de la plancha o de la bandeja (los últimos 84 mm del dibujo) en coordenadas de pantalla
  function svgZone(tray) {
    const svg = q('#stage .canvas-wrap svg'), vb = svg.viewBox.baseVal, m = svg.getScreenCTM();
    const x0 = tray ? vb.x + vb.width - 84 : vb.x, x1 = tray ? vb.x + vb.width : vb.x + vb.width - 84;
    return { left: m.a * x0 + m.e, top: m.d * vb.y + m.f, width: m.a * (x1 - x0), height: m.d * vb.height };
  }

  // Ejemplos dibujados para el tutorial de encaje
  const exBox = (title, ok, inner) => `<figure class="ex"><svg viewBox="0 0 100 62">${inner}</svg><figcaption class="${ok ? 'ok' : 'ko'}">${ok ? '✔' : '✖'} ${title}</figcaption></figure>`;
  const halo = (x, y, w, h, bad) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bad ? '#f4a259' : '#fff8e6'}" stroke="${bad ? 'rgba(230,57,70,.55)' : 'rgba(224,176,64,.7)'}" stroke-width="4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bad ? '#f4a259' : '#fff8e6'}" stroke="#7a4a1e" stroke-width=".6"/>`;
  const EX_GAP = `<div class="ex-row">${exBox('Halos pisados', false, `<rect width="100" height="62" fill="#d8b27a"/>${halo(12, 14, 34, 34, true)}${halo(48, 14, 34, 34, true)}<line x1="46" y1="31" x2="48" y2="31" stroke="#e63946" stroke-width="1.2"/><text x="47" y="10" font-size="7" text-anchor="middle" fill="#b5172a" font-weight="900">0,8 mm</text>`)}${exBox('Halos tocándose', true, `<rect width="100" height="62" fill="#d8b27a"/>${halo(10, 14, 34, 34)}${halo(48, 14, 34, 34)}<text x="46" y="10" font-size="7" text-anchor="middle" fill="#2f7d55" font-weight="900">2 mm</text>`)}</div>`;
  const EX_LEFT = `<div class="ex-row">${exBox('Piezas repartidas', false, `<rect width="100" height="62" fill="#d8b27a"/>${halo(8, 8, 18, 12)}${halo(60, 10, 18, 12)}${halo(30, 36, 18, 12)}${halo(74, 42, 18, 12)}<rect x="30" y="2" width="27" height="30" fill="rgba(67,170,139,.25)" stroke="#2f9e6e" stroke-dasharray="3 1.5"/>`)}${exBox('Juntas en una esquina', true, `<rect width="100" height="62" fill="#d8b27a"/>${halo(4, 4, 18, 12)}${halo(24, 4, 18, 12)}${halo(4, 18, 18, 12)}${halo(24, 18, 18, 12)}<rect x="45" y="2" width="53" height="58" fill="rgba(67,170,139,.25)" stroke="#2f9e6e" stroke-dasharray="3 1.5"/>`)}</div>`;
  const TUTS = {
    design: [
      { title: 'Tu reto', text: 'Aquí tienes el boceto que hay que dibujar y cuántas operaciones deberías necesitar. Abajo hay una pista que puedes desplegar si te atascas.', el: () => q('#phase-side .side-box') },
      { title: 'La mesa de dibujo', text: 'Funciona como Inkscape. La silueta <b>naranja</b> es el boceto que tienes que copiar. Cada cuadrito mide 5 mm.', el: () => q('#stage .canvas-wrap') },
      { title: 'Añadir formas', text: 'Pulsa para añadir un rectángulo, una elipse o un polígono (elige antes cuántos lados). La forma nueva aparece en el centro.', els: () => btnsWith('+ ') },
      { title: 'Posición y tamaño exactos', text: 'Con una forma seleccionada, escribe su posición (<b>X</b>, <b>Y</b>) y su tamaño (<b>An</b>, <b>Al</b>) en milímetros. Es lo más preciso. También puedes arrastrar la forma o sus esquinas.', els: () => qa('#stage .toolbar input').map((i) => i.closest('label') || i) },
      { title: 'Operaciones de trayecto', text: 'Selecciona dos o más formas (<kbd>Mayús</kbd>+clic) y combínalas:<br>• <b>Unión</b>: las suma.<br>• <b>Diferencia</b>: la de ARRIBA recorta a la de abajo.<br>• <b>Intersección</b>: deja solo lo que tienen en común.<br>Cada operación cuenta para la estrella del «par».', els: () => btnsWith('Unión', 'Diferencia', 'Intersección') },
      { title: 'Qué forma va arriba', text: 'Antes de una Diferencia, decide qué forma queda encima con <b>Subir</b> y <b>Bajar</b>.', els: () => btnsWith('Subir', 'Bajar') },
      { title: 'Herramienta de nodos', text: 'Con <b>Nodos</b> puedes mover cada punto de la forma. Si arrastras el puntito del centro de un lado, ese lado se curva.', when: () => btnsWith('Nodos').length, els: () => btnsWith('Nodos') },
      { title: 'Medidor y estrellas', text: 'Indica cuánto se parece tu dibujo al boceto.<br>★ desde el 80 %<br>★ desde el 92 %<br>★ si no te pasas del par de operaciones', el: () => q('#stage .statusbar') },
      { title: 'Terminar', text: 'Cuando estés contento, pulsa aquí. Después puedes seguir retocando o repetir desde cero.', el: () => q('#stage .statusbar .primary') },
      { title: 'Atajos', text: 'Los mismos atajos de teclado que en Inkscape. Puedes volver a ver este tutorial con el botón <b>❓ Tutorial</b> de arriba.', el: () => { const k = q('#phase-side .keys'); if (k) k.open = true; return k; } },
    ],
    prep: [
      { title: 'Lo que pide el cliente', text: 'Léelo bien: qué tiene que ir <b>cortado</b>, qué <b>grabado como línea</b> y qué <b>relleno</b>. La máquina no adivina: hace lo que dice el archivo.', el: () => q('#cl-request') },
      { title: 'Vista de la máquina', text: 'Es el archivo tal como ha llegado. Haz clic en un trayecto para seleccionarlo. Si hay varios en el mismo sitio, vuelve a hacer clic para pasar al de debajo.', el: () => q('#stage .canvas-wrap') },
      { title: 'Trayectos del archivo', text: 'Aquí aparecen todos los trayectos, incluso los que se esconden debajo de otros. Fíjate si cada uno está <b>abierto</b> o <b>cerrado</b>. Al seleccionarlo, su ficha te avisa de cosas raras.', el: () => parentBox('#objlist') },
      { title: 'Capas: qué hace la láser', text: 'Asigna cada trayecto a una capa:<br><b style="color:#e63946">CE · Corte exterior</b> (rojo): el contorno de la pieza.<br><b style="color:#a92fc4">CI · Corte interior</b> (magenta, discontinuo): agujeros y letras caladas.<br><b style="color:#2f80ed">GL · Grabado de línea</b> (azul): marca solo la raya.<br><b>GR · Grabado de relleno</b> (negro): oscurece todo el interior.<br>Lo que se queda sin capa, la máquina se lo salta.', el: () => q('#layerbtns') },
      { title: 'Arreglar el archivo', text: 'Aquí salen los arreglos que puede necesitar este archivo (cambian según el encargo):<br><b>Eliminar</b>: borra lo que sobra, como una línea repetida.<br><b>Objeto a trayecto</b>: convierte un texto en dibujo, así la forma de las letras queda guardada en el archivo.<br><b>Añadir puentes</b>: sujeta las islas de las letras (el centro de la O).<br><b>Cerrar trayecto</b>: une el final con el principio. ¡Ojo! Una línea de dibujo no hay que cerrarla.', el: () => q('#fixbtns') },
      { title: 'Orden de las capas', text: 'La máquina hace las capas de arriba abajo. Usa ↑ y ↓ para moverlas. La regla es: <b>primero grabar</b>, luego los <b>cortes interiores</b> y <b>al final el contorno</b>. Si la pieza se suelta antes de tiempo, se mueve.', el: () => parentBox('#orderlist') },
      { title: 'Energía del corte', text: 'Energía = <b>potencia ÷ velocidad × pasadas</b>. Con poca, no atraviesa. Con mucha en una sola pasada, quema o arde. Pulsa <b>Prueba de corte</b> hasta que salga ✔.', el: () => parentBox('#s-cpower') },
      { title: 'Energía del grabado', text: 'El grabado necesita mucha menos energía: poca potencia y mucha velocidad. Pulsa <b>Prueba de grabado</b> hasta que salga ✔.<br>★ extra si pruebas los mismos ajustes con los que luego cortas.', el: () => parentBox('#s-epower') },
      { title: 'A la láser', text: 'Cuando lo tengas, envía el archivo y mira qué hace la máquina con cada capa y en qué orden. Si algo sale mal, el resultado te dirá qué tocar.', el: () => q('#stage .statusbar .primary') },
    ],
    nest: [
      { title: 'El objetivo', text: 'Hay que colocar todas las piezas en la plancha cumpliendo dos reglas de seguridad y gastando la menor cantidad de material posible. Ahora verás ejemplos.', el: () => q('#phase-side .side-box') },
      { title: 'La plancha', text: 'La zona <b>oscura</b> ya está cortada. La <b>línea discontinua</b> marca 3 mm desde el borde: las piezas tienen que quedar dentro.', rect: () => svgZone(false) },
      { title: 'La bandeja', text: 'Arrastra cada pieza desde aquí hasta la plancha. El número indica cuántas te quedan.', rect: () => svgZone(true) },
      { title: 'Regla 1: separación de 2 mm', text: 'El láser quema un poco alrededor. Cada pieza lleva un <b>halo amarillo de 1 mm</b>. Los halos pueden <b>tocarse</b>, pero no <b>pisarse</b>.' + EX_GAP, el: () => q('#stage .canvas-wrap') },
      { title: 'Regla 2: nada de solapes', text: 'Una pieza en <b style="color:#e63946">rojo</b> está encima de otra, fuera de la plancha o sobre lo oscuro. Así no se puede cortar.', el: () => q('#stage .canvas-wrap') },
      { title: 'Gastar poco: el retal verde', text: 'Cuando colocas piezas aparecen hasta <b style="color:#2f7d55">dos rectángulos verdes</b>: son los trozos grandes que sobran y se pueden guardar para otro trabajo (si miden al menos 15 × 15 mm). Lo demás que queda suelto acaba en la basura.' + EX_LEFT, el: () => q('#stage .canvas-wrap') },
      { title: 'Aprovechamiento', text: 'Aprovechamiento = área de las piezas ÷ plancha gastada (todo lo libre que <b>no</b> queda en los retales verdes). Para subirlo, <b>junta las piezas hacia un lado</b> y <b>gíralas con R</b> para que encajen. Aquí ves el valor en directo y lo que necesitas para cada estrella.', el: () => q('#nest-stats') },
      { title: 'Mover y girar', text: 'Haz clic en una pieza para seleccionarla.<br><kbd>R</kbd>: la gira 90°.<br>Flechas: la mueven 1 mm.<br><kbd>Supr</kbd>: la devuelve a la bandeja.', el: () => q('#stage .toolbar') },
      { title: 'Si te atascas', text: 'Mientras mantienes pulsado <b>💡 Pista</b> se ve una colocación sencilla; al soltar, desaparece. Si la usas, la tercera estrella ya no cuenta: tienes que mejorarla tú. Cuando estés listo, pulsa <b>¡CORTAR!</b>', els: () => btnsWith('Pista', 'CORTAR') },
    ],
  };
  function runTutorial(p, force) {
    if (!TUTS[p] || !current) return;
    S.tut = S.tut || {};
    if (!force && S.tut[p]) return;
    S.tut[p] = true; save.write(S);
    setTimeout(() => { if (current && current.phase === p) Tutorial.run(TUTS[p]); }, 350);
  }
  $('btn-help').onclick = () => { Sound.click(); if (current && TUTS[current.phase]) runTutorial(current.phase, true); else toastMsg('En esta pantalla la máquina trabaja sola: mira qué hace con cada capa.'); };
  function toastMsg(t) { const el = $('toast'); if (!el) return; el.textContent = t; el.classList.remove('hidden'); setTimeout(() => el.classList.add('hidden'), 3500); }

  function fullSettings(item) {
    const s = JSON.parse(JSON.stringify(S.settings && S.settings.cut ? S.settings : DEFAULT_SETTINGS));
    if (item.id === 'cartel') s.order = ['fill', 'line', 'cutOuter', 'cutInner'];
    return s;
  }

  function learn(list) {
    const fresh = list.filter((r) => RULES[r] && !S.rules.includes(r));
    S.rules = [...new Set([...S.rules, ...list])].filter((r) => RULES[r]);
    return fresh;
  }
  function award(id, stars) { S.stars[id] = Math.max(S.stars[id] || 0, stars); save.write(S); Cuenta.avisar(); }
  const row = (ok, txt, tip) => `<div class="starrow"><span class="stars">${ok ? '★' : '<span class="off">★</span>'}</span><span>${txt}${!ok && tip ? `<span class="tip">👉 ${tip}</span>` : ''}</span></div>`;
  const NEST_FIX = [[/borde de la plancha/, 'Aleja la pieza al menos 3 mm del borde (las flechas la mueven 1 mm).'], [/zona ya cortada/, 'Sepárala al menos 2 mm de la zona oscura.'], [/otra pieza/, 'Deja al menos 2 mm entre piezas.']];
  const rulesHTML = (fresh) => fresh.map((r) => `<div class="newrule">📒 <b>Nueva regla:</b> ${RULES[r]}</div>`).join('');
  function nextButton() {
    const list = MODES[current.mode].list();
    const has = current.idx + 1 < list.length;
    return [has ? 'Siguiente reto →' : 'Volver al menú', 'primary', () => { closeModal(); const m = current.mode, i = current.idx; destroyView(); if (has) start(m, i + 1); else { openMode = m; board(); } }];
  }
  function destroyView() { Tutorial.stop(); if (current && current.view && current.view.destroy) current.view.destroy(); current = null; }
  function defectList(ev, extra = []) {
    const lines = [];
    const sorted = [...ev.defects].sort((a, b) => (a.sev === 'fatal' ? 0 : 1) - (b.sev === 'fatal' ? 0 : 1));
    for (const d of sorted) lines.push(`<li class="${d.sev === 'fatal' ? 'bad' : 'meh'}">${d.msg}${d.fix ? `<span class="tip">👉 ${d.fix}</span>` : ''}</li>`);
    for (const d of extra) { const f = NEST_FIX.find(([re]) => re.test(d)); lines.push(`<li class="bad">${d}${f ? `<span class="tip">👉 ${f[1]}</span>` : ''}</li>`); }
    if (!lines.length) lines.push('<li class="good">Todo perfecto: la máquina ha hecho justo lo que querías.</li>');
    return `<ul class="result-list">${lines.join('')}</ul>`;
  }
  function mood(ok, some) {
    const m = ok ? 'happy' : some ? '' : 'sad';
    $('cl-avatar').className = 'avatar ' + m;
    if (current) $('cl-avatar').innerHTML = Portrait.svg(current.who, m);
  }

  // Cara del cliente en el diálogo de resultado: contenta con 3 ★, normal con 1–2, triste con 0
  function faceHTML(stars) {
    if (!current) return '';
    return `<div class="modal-face">${Portrait.svg(current.who, stars === 3 ? 'happy' : stars ? '' : 'sad')}</div>`;
  }

  function designResult() {
    const it = current.item, iou = current.design.iou || 0, ops = current.design.ops || 0;
    const s1 = iou >= 0.8, s2 = iou >= 0.92, s3 = s1 && ops <= it.par;
    const stars = [s1, s2, s3].filter(Boolean).length;
    const fresh = learn(['booleanas']);
    award(it.id, stars);
    stars ? Sound.good() : Sound.drop();
    modal(`${faceHTML(stars)}<h2>${it.title}</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${row(s1, `Coincidencia ${Math.round(iou * 100)} % (★ desde 80 %)`, `Pista: ${it.hint} Superpón tus formas al boceto naranja.`)}
      ${row(s2, 'Precisión: 92 % o más', 'Ajusta posición y tamaño escribiendo en los campos X, Y, An y Al (en mm) en vez de arrastrar. Las cuadrículas son de 5 mm.')}
      ${row(s3, `Operaciones de trayecto: ${ops} (par ${it.par})`, s1 ? `Se puede hacer con ${it.par}: apila primero todas las formas y combínalas a la vez (Mayús+clic para seleccionar varias). Pulsa «Repetir desde cero» para volver a contar.` : 'Primero consigue el 80 % de coincidencia.')}
      ${rulesHTML(fresh)}`,
      [['Seguir retocando', '', closeModal], ['Repetir desde cero', '', () => { closeModal(); const m = current.mode, i = current.idx; destroyView(); start(m, i); }], nextButton()]);
  }

  function prepResult(res) {
    const it = current.item, ev = res.ev;
    const st = current.prep, t = prepTestsOk(st);
    const nFatal = ev.defects.filter((d) => d.sev === 'fatal').length, nMeh = ev.defects.length - nFatal;
    const c1 = res.good === res.total, c2 = !ev.defects.length, c3 = t.all;
    const s1 = c1, s2 = s1 && c2, s3 = s2 && c3;
    const stars = [s1, s2, s3].filter(Boolean).length;
    const fresh = learn([...ev.rules, ...(current.prep.tests ? ['material'] : [])]);
    award(it.id, stars);
    mood(s2, res.good);
    $('cl-request').textContent = res.good === 0 ? '¿Y mis piezas? Así no me sirven…' : s2 ? '¡Perfectas! Justo lo que quería.' : 'Me las llevo… pero hay cosas que mejorar.';
    // Cada fila dice si su condición se cumple, aunque la estrella anterior falte
    const testTip = !t.cut ? 'Con los ajustes de corte con los que has cortado no hay ninguna «Prueba de corte» con ✔. Haz la prueba con esos ajustes (o vuelve a unos que ya dieron ✔).'
      : 'Con los ajustes de grabado con los que has grabado no hay ninguna «Prueba de grabado» con ✔. Haz la prueba con esos ajustes (o vuelve a unos que ya dieron ✔).';
    const line = (got, met, txt, tipMissing, blockedBy) => got ? row(true, txt)
      : met ? row(false, `${txt} <span class="done">✔ esto ya lo tienes</span>`, `La estrella se suma cuando consigas ${blockedBy}.`)
      : row(false, txt, tipMissing);
    modal(`${faceHTML(stars)}<h2>${it.title}: ${res.good} de ${res.total} piezas buenas</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${line(s1, c1, 'Todas las piezas se pueden entregar', nFatal ? `Hay ${nFatal} error${nFatal === 1 ? '' : 'es'} en rojo abajo: cada uno dice qué tocar.` : 'Mira abajo qué ha fallado.')}
      ${line(s2, c2, 'Acabado perfecto, sin ningún aviso', nMeh ? `Hay ${nMeh} aviso${nMeh === 1 ? '' : 's'} en amarillo abajo: cada uno dice qué tocar.` : 'Arregla los errores en rojo de abajo.', 'la primera')}
      ${line(s3, c3, 'Como en un taller de verdad: cortaste con ajustes que ya habías probado', testTip, s1 ? 'la segunda (sin avisos)' : 'las dos primeras')}
      <h3>Qué ha pasado en la máquina</h3>${defectList(ev)}${rulesHTML(fresh)}`,
      [['Corregir el archivo', '', () => { closeModal(); phase('prep'); }], nextButton()]);
  }

  function nestResult(res) {
    const it = current.item;
    const s1 = res.good === res.total, s2 = s1 && res.util >= it.use[0], s3 = s1 && res.util >= it.use[1] && !res.usedHint;
    const stars = [s1, s2, s3].filter(Boolean).length;
    const fresh = learn(['separacion', ...(s2 ? ['aprovechar'] : [])]);
    award(it.id, stars);
    modal(`${faceHTML(stars)}<h2>${it.title}: ${res.good} de ${res.total} piezas buenas</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${row(s1, 'Todas las piezas salen bien', 'Mira abajo qué pieza falló y por qué.')}
      ${row(s2, `Aprovechamiento ${Math.round(res.util * 100)} % (★ desde ${Math.round(it.use[0] * 100)} %)`, s1 ? 'Junta más las piezas (sin bajar de 2 mm) y ocupa un rectángulo lo más pequeño posible.' : 'Primero, que todas las piezas salgan bien.')}
      ${row(s3, `Encaje experto (★ desde ${Math.round(it.use[1] * 100)} %${res.usedHint ? ', sin usar la pista' : ''})`, !s1 ? 'Primero, que todas las piezas salgan bien.' : res.usedHint && res.util >= it.use[1] ? 'Lo has conseguido, pero con la 💡 Pista. Repite sin ella.' : 'Gira piezas con R para encajar unas en los huecos de otras, pega las filas a 2 mm (halos tocándose) y aprovecha los rincones junto a la zona oscura.')}
      ${res.leftover && res.leftover.length ? `<div class="muted">Retales que se guardan: ${res.leftover.map((r) => `${r.w} × ${r.h} mm`).join(' y ')}</div>` : ''}
      <h3>Qué ha pasado</h3>${defectList(res.ev, res.nestDefects)}${rulesHTML(fresh)}`,
      [['Recolocar', '', () => { closeModal(); current.nest = { copies: current.nest.copies.map((c) => Object.assign({}, c)), used: current.nest.used }; phase('nest'); }],
       ['Empezar de cero', '', () => { closeModal(); current.nest = {}; phase('nest'); }], nextButton()]);
  }

  function fullResult(res) {
    const it = current.item, ev = res.ev, iou = current.design.iou || 0;
    S.settings = JSON.parse(JSON.stringify(current.prep.settings));
    const sDesign = iou >= 0.9;
    const sCut = res.good === it.copies && !ev.defects.length && !res.nestDefects.length;
    const sUse = res.good === it.copies && res.util >= it.goodUse;
    const stars = [sDesign, sCut, sUse].filter(Boolean).length;
    const fresh = learn([...ev.rules, 'booleanas', 'separacion', ...(current.prep.tests ? ['material'] : []), ...(sUse ? ['aprovechar'] : [])]);
    award(it.id, stars);
    mood(res.good === it.copies && stars >= 2, res.good);
    $('cl-request').textContent = res.good === 0 ? '¿Y mis piezas? Así no me sirven…' : res.good < it.copies ? `Bueno… me llevo ${res.good}, pero pedí ${it.copies}.` : stars === 3 ? '¡Perfectas! Y has ahorrado plancha. ¡Vuelvo seguro!' : '¡Me las llevo! Aunque alguna cosa se podría mejorar.';
    modal(`${faceHTML(stars)}<h2>${it.title}: ${res.good} de ${it.copies} piezas buenas</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${row(sDesign, `Diseño: ${Math.round(iou * 100)} % de coincidencia con el boceto (★ desde 90 %)`)}
      ${row(sCut, 'Corte: todas las piezas salen bien y sin defectos')}
      ${row(sUse, `Plancha: aprovechamiento ${Math.round(res.util * 100)} % (★ desde ${Math.round(it.goodUse * 100)} % con todas las piezas buenas)`)}
      <h3>Qué ha pasado en la máquina</h3>${defectList(ev, res.nestDefects)}${rulesHTML(fresh)}`,
      [['Rediseñar', '', () => { closeModal(); current.prep = {}; current.nest = {}; phase('design'); }],
       ['Volver a preparar', '', () => { closeModal(); current.nest = {}; phase('prep'); }],
       ['Recolocar y cortar otra vez', '', () => { closeModal(); current.nest = {}; phase('nest'); }],
       nextButton()]);
  }

  function modal(html, buttons, cls) {
    const m = $('modal'); m.innerHTML = html; m.className = 'modal' + (cls ? ' ' + cls : '');
    const bar = document.createElement('div'); bar.className = 'buttons';
    for (const [label, cls, fn] of buttons) { const b = document.createElement('button'); b.textContent = label; b.className = cls; b.onclick = () => { Sound.click(); fn(); }; bar.appendChild(b); }
    m.appendChild(bar);
    $('overlay').classList.remove('hidden');
    const first = bar.querySelector('.primary') || bar.querySelector('button'); if (first) first.focus();
  }
  function closeModal() { $('overlay').classList.add('hidden'); }

  function pause() {
    if (!current) return;
    modal(`<div class="modal-face">${Portrait.svg(current.who, '')}</div><h2>Pausa</h2><p>Tu trabajo no se pierde mientras no salgas.</p>`, [
      ['❓ Tutorial', '', () => { closeModal(); $('btn-help').click(); }],
      ['Salir al menú', '', () => { closeModal(); const m = current.mode; destroyView(); openMode = m; board(); }],
      ['Seguir', 'primary', closeModal]], 'small');
  }

  function intro() {
    modal(`<h2>Bienvenida al taller</h2>
      <p>Tres minijuegos de unos 10 minutos y un modo final:</p>
      <ol><li><b>Diseño vectorial</b> (como en Inkscape): construye piezas con formas, operaciones de trayecto y nodos.</li>
      <li><b>Grabar y cortar</b> (como en Falcon Design): capas, orden de grabado y corte, errores del archivo y potencia.</li>
      <li><b>Aprovechar material</b>: encaja las piezas en la plancha sin desperdiciar.</li>
      <li><b>Modo taller</b>: un encargo completo de principio a fin.</li></ol>
      <p>La máquina no piensa: hace lo que dice el archivo. Lo que veas pasar, se apunta en tu cuaderno.</p>`,
      [['¡Vamos!', 'primary', closeModal]]);
  }

  $('btn-start').onclick = () => { Sound.click(); board(); if (!S.seenIntro) { S.seenIntro = true; save.write(S); intro(); } };
  $('btn-reset').onclick = () => {
    const msg = Cuenta.usuario ? '¿Borrar las estrellas y reglas guardadas en este ordenador? Las estrellas que ya se enviaron a tu cuenta se recuperarán al volver a entrar.' : '¿Borrar estrellas y reglas guardadas en este ordenador?';
    if (confirm(msg)) { localStorage.removeItem(saveKey); S = { stars: {}, rules: [], settings: null }; Sound.click(); }
  };

  // ---------- Cuenta de Google y Classroom ----------
  const refresh = () => { if ($('screen-board').classList.contains('active')) board(); };
  Cuenta.init({
    getStars: () => Object.assign({}, S.stars),
    onLogin(email) {
      const anon = save.load(ANON_KEY);
      saveKey = ANON_KEY + ':' + email;
      S = save.load() || { stars: {}, rules: [], settings: null, seenIntro: !!(anon && anon.seenIntro) };
      // Estrellas jugadas sin cuenta en este ordenador: se ofrecen al alumno que entra.
      const n = anon ? Object.values(anon.stars).reduce((a, v) => a + v, 0) : 0;
      if (n && confirm(`En este ordenador hay ${n} ★ conseguidas sin iniciar sesión. ¿Son tuyas? Si aceptas, se suman a tu cuenta.`)) {
        for (const [id, v] of Object.entries(anon.stars)) S.stars[id] = Math.max(S.stars[id] || 0, v);
        S.rules = [...new Set([...S.rules, ...(anon.rules || [])])];
        localStorage.removeItem(ANON_KEY);
      }
      save.write(S); refresh();
    },
    onLogout() { saveKey = ANON_KEY; S = save.load() || { stars: {}, rules: [], settings: null }; refresh(); },
    mergeStars(remote) {
      let changed = false;
      for (const [id, v] of Object.entries(remote)) if (v > (S.stars[id] ?? -1)) { S.stars[id] = v; changed = true; }
      if (changed) { save.write(S); refresh(); }
    },
  });
  $('btn-back').onclick = pause;
  $('btn-pause').onclick = pause;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!$('overlay').classList.contains('hidden')) closeModal(); else pause(); }
  });

  // Ganchos para pruebas automáticas
  window.HYC = { start, phase: (p) => phase(p), current: () => current, board, get save() { return S; } };
})();
