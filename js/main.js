/* Flujo: portada, menú de minijuegos, retos, resultados, cuaderno de reglas y guardado. */
(function () {
  const RULES = {
    booleanas: 'Diferencia: el objeto de ARRIBA recorta al de abajo. Unión suma, Intersección deja solo lo común.',
    capas: 'Cada color es una orden para la máquina: rojo corta el contorno, magenta corta por dentro, azul marca una línea, negro rellena. Lo que no está en ninguna capa, no se hace.',
    cerrado: 'Solo un trayecto cerrado separa una pieza. Una línea abierta cortada hace una raja; rellenarla no hace nada.',
    duplicado: 'Dos líneas iguales una encima de otra = el láser pasa dos veces y quema el borde. Bórralas antes de cortar.',
    texto: 'Convierte el texto en trayecto (Trayecto › Objeto a trayecto) antes de llevarlo a la láser: otro ordenador puede no tener tu tipografía.',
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

  const MODES = {
    design: { title: 'Minijuego 1 · Diseño vectorial', short: 'Diseño vectorial', icon: '✏️', soft: 'Inkscape', desc: 'Reproduce bocetos con formas, Unión, Diferencia, Intersección y nodos. Cuantas menos operaciones, mejor.', list: () => DESIGN_CHALLENGES },
    prep: { title: 'Minijuego 2 · Preparar, grabar y cortar', short: 'Grabar y cortar', icon: '🔴', soft: 'Falcon Design', desc: 'Llegan archivos de clientes. Asigna capas, arregla errores, ordena grabados y cortes y ajusta la energía.', list: () => PREP_CHALLENGES.map((p) => Object.assign({}, ORDERS[p.order], { id: 'p-' + p.order, prep: p, copies: p.copies, duplicateContour: !!p.dup })) },
    nest: { title: 'Minijuego 3 · Aprovechar la plancha', short: 'Aprovechar material', icon: '🧩', soft: 'Encaje', desc: 'Coloca piezas en planchas ya empezadas. Gira, encaja y deja separación suficiente.', list: () => NEST_CHALLENGES },
    full: { title: 'Modo taller · Encargos completos', short: 'Encargos completos', icon: '🏭', soft: 'Todo junto', desc: 'Diseña, prepara y encaja el mismo encargo de principio a fin.', list: () => LEVELS },
  };

  const save = {
    load() { try { const s = JSON.parse(localStorage.getItem('hyc-save2')); return s && s.stars ? s : null; } catch (e) { return null; } },
    write(s) { localStorage.setItem('hyc-save2', JSON.stringify(s)); },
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
    if (mode === 'design') return thumbMP(it.target(), '#cfd6e6');
    return thumbMP(it.target(), MATERIALS[it.material].color);
  }

  // ---------- Menú ----------
  function board() {
    show('screen-board');
    const all = Object.keys(MODES).reduce((a, m) => a + MODES[m].list().length * 3, 0);
    const total = Object.values(S.stars).reduce((a, b) => a + b, 0);
    $('star-total').innerHTML = `★ ${total} / ${all}`;
    const box = $('orders'); box.innerHTML = '';
    if (!openMode) {
      $('board-title').textContent = 'Elige minijuego';
      for (const [m, info] of Object.entries(MODES)) {
        const n = MODES[m].list().length;
        const d = document.createElement('div'); d.className = 'order';
        d.innerHTML = `<div class="mode-icon">${info.icon}</div><div class="row"><b>${info.title}</b></div>
          <div class="muted">${info.desc}</div><div class="row"><span class="muted">${n} retos · como en ${info.soft}</span><span class="spacer"></span><span class="stars">★ ${modeStars(m)}/${n * 3}</span></div>`;
        const b = document.createElement('button'); b.className = 'primary'; b.textContent = 'Entrar';
        b.onclick = () => { Sound.click(); openMode = m; board(); };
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
    for (const k of RULE_ORDER) {
      const li = document.createElement('li'); const has = S.rules.includes(k);
      li.className = has ? '' : 'locked'; li.textContent = has ? RULES[k] : '??? (aún no lo has visto pasar)';
      ul.appendChild(li);
    }
  }

  // ---------- Reto ----------
  function start(mode, idx) {
    const item = MODES[mode].list()[idx];
    current = { mode, idx, item, design: {}, prep: {}, nest: {}, phase: null, view: null, attempts: 0 };
    show('screen-work');
    const isOrder = mode === 'prep' || mode === 'full';
    $('cl-avatar').style.background = isOrder ? item.avatar : mode === 'design' ? '#6c7bd0' : '#43aa8b';
    $('cl-avatar').className = 'avatar';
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
        current.view = new Nest({ level: item, state: current.nest, host: stage, side, material: item.material, sheet: item.sheet, types, ev: good,
          settings: { order: ['fill', 'line', 'cutInner', 'cutOuter'] },
          task: `<div class="side-box"><h4>Tu tarea</h4><div class="muted">Coloca todas las piezas. Lo oscuro ya se usó en otros trabajos. ★ si todas salen bien, ★ con un ${Math.round(item.use[0] * 100)} % de aprovechamiento y ★ con un ${Math.round(item.use[1] * 100)} %.</div></div>`,
          onDone: (res) => nestResult(res) });
      } else {
        current.view = new Nest({ level: item, state: current.nest, host: stage, side, material: item.material, sheet: item.sheet,
          types: [{ mp: current.design.result, elements: current.prep.elements, count: item.copies }], settings: current.prep.settings, backLabel: '← Volver a preparar',
          task: `<div class="side-box"><h4>Tu tarea</h4><div class="muted">Coloca las ${item.copies} copias en la plancha. Lo oscuro ya se usó. Cuanto más juntas (sin pasarte), más plancha queda para el próximo encargo.</div></div>`,
          onDone: (res) => { if (res.back) { phase('prep'); return; } fullResult(res); } });
      }
    }
  }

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
  function award(id, stars) { S.stars[id] = Math.max(S.stars[id] || 0, stars); save.write(S); }
  const row = (ok, txt) => `<div class="starrow"><span class="stars">${ok ? '★' : '<span class="off">★</span>'}</span><span>${txt}</span></div>`;
  const rulesHTML = (fresh) => fresh.map((r) => `<div class="newrule">📒 <b>Nueva regla:</b> ${RULES[r]}</div>`).join('');
  function nextButton() {
    const list = MODES[current.mode].list();
    const has = current.idx + 1 < list.length;
    return [has ? 'Siguiente reto →' : 'Volver al menú', 'primary', () => { closeModal(); const m = current.mode, i = current.idx; destroyView(); if (has) start(m, i + 1); else { openMode = m; board(); } }];
  }
  function destroyView() { if (current && current.view && current.view.destroy) current.view.destroy(); current = null; }
  function defectList(ev, extra = []) {
    const lines = [];
    for (const d of ev.defects) lines.push(`<li class="${d.sev === 'fatal' ? 'bad' : 'meh'}">${d.msg}</li>`);
    for (const d of extra) lines.push(`<li class="bad">${d}</li>`);
    if (!lines.length) lines.push('<li class="good">Todo perfecto: la máquina ha hecho justo lo que querías.</li>');
    return `<ul class="result-list">${lines.join('')}</ul>`;
  }
  function mood(ok, some) { $('cl-avatar').className = 'avatar ' + (ok ? 'happy' : some ? '' : 'sad'); }

  function designResult() {
    const it = current.item, iou = current.design.iou || 0, ops = current.design.ops || 0;
    const s1 = iou >= 0.8, s2 = iou >= 0.92, s3 = s1 && ops <= it.par;
    const stars = [s1, s2, s3].filter(Boolean).length;
    const fresh = learn(['booleanas']);
    award(it.id, stars);
    stars ? Sound.good() : Sound.drop();
    modal(`<h2>${it.title}</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${row(s1, `Coincidencia ${Math.round(iou * 100)} % (★ desde 80 %)`)}
      ${row(s2, 'Precisión: 92 % o más')}
      ${row(s3, `Operaciones de trayecto: ${ops} (par ${it.par})`)}
      ${rulesHTML(fresh)}`,
      [['Seguir retocando', '', closeModal], ['Repetir desde cero', '', () => { closeModal(); const m = current.mode, i = current.idx; destroyView(); start(m, i); }], nextButton()]);
  }

  function prepResult(res) {
    const it = current.item, ev = res.ev;
    const s1 = res.good === res.total, s2 = s1 && !ev.defects.length, s3 = s2 && current.attempts === 1;
    const stars = [s1, s2, s3].filter(Boolean).length;
    const fresh = learn([...ev.rules, ...(current.prep.tests ? ['material'] : [])]);
    award(it.id, stars);
    mood(s2, res.good);
    $('cl-request').textContent = res.good === 0 ? '¿Y mis piezas? Así no me sirven…' : s2 ? '¡Perfectas! Justo lo que quería.' : 'Me las llevo… pero hay cosas que mejorar.';
    modal(`<h2>${it.title}: ${res.good} de ${res.total} piezas buenas</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${row(s1, 'Todas las piezas se pueden entregar')}
      ${row(s2, 'Acabado perfecto, sin ningún defecto')}
      ${row(s3, `A la primera (intentos: ${current.attempts})`)}
      <h3>Qué ha pasado en la máquina</h3>${defectList(ev)}${rulesHTML(fresh)}`,
      [['Corregir el archivo', '', () => { closeModal(); phase('prep'); }], nextButton()]);
  }

  function nestResult(res) {
    const it = current.item;
    const s1 = res.good === res.total, s2 = s1 && res.util >= it.use[0], s3 = s1 && res.util >= it.use[1];
    const stars = [s1, s2, s3].filter(Boolean).length;
    const fresh = learn(['separacion', ...(s2 ? ['aprovechar'] : [])]);
    award(it.id, stars);
    modal(`<h2>${it.title}: ${res.good} de ${res.total} piezas buenas</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${row(s1, 'Todas las piezas salen bien')}
      ${row(s2, `Aprovechamiento ${Math.round(res.util * 100)} % (★ desde ${Math.round(it.use[0] * 100)} %)`)}
      ${row(s3, `Encaje experto (★ desde ${Math.round(it.use[1] * 100)} %)`)}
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
    modal(`<h2>${it.title}: ${res.good} de ${it.copies} piezas buenas</h2><div class="bigstars">${starsHTML(stars)}</div>
      ${row(sDesign, `Diseño: ${Math.round(iou * 100)} % de coincidencia con el boceto (★ desde 90 %)`)}
      ${row(sCut, 'Corte: todas las piezas salen bien y sin defectos')}
      ${row(sUse, `Plancha: aprovechamiento ${Math.round(res.util * 100)} % (★ desde ${Math.round(it.goodUse * 100)} % con todas las piezas buenas)`)}
      <h3>Qué ha pasado en la máquina</h3>${defectList(ev, res.nestDefects)}${rulesHTML(fresh)}`,
      [['Rediseñar', '', () => { closeModal(); current.prep = {}; current.nest = {}; phase('design'); }],
       ['Volver a preparar', '', () => { closeModal(); current.nest = {}; phase('prep'); }],
       ['Recolocar y cortar otra vez', '', () => { closeModal(); current.nest = {}; phase('nest'); }],
       nextButton()]);
  }

  function modal(html, buttons) {
    const m = $('modal'); m.innerHTML = html;
    const bar = document.createElement('div'); bar.className = 'buttons';
    for (const [label, cls, fn] of buttons) { const b = document.createElement('button'); b.textContent = label; b.className = cls; b.onclick = () => { Sound.click(); fn(); }; bar.appendChild(b); }
    m.appendChild(bar);
    $('overlay').classList.remove('hidden');
    const first = bar.querySelector('.primary') || bar.querySelector('button'); if (first) first.focus();
  }
  function closeModal() { $('overlay').classList.add('hidden'); }

  function pause() {
    if (!current) return;
    modal('<h2>Pausa</h2><p>Tu trabajo no se pierde mientras no salgas.</p>', [
      ['Salir al menú', '', () => { closeModal(); const m = current.mode; destroyView(); openMode = m; board(); }],
      ['Seguir', 'primary', closeModal]]);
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
  $('btn-reset').onclick = () => { if (confirm('¿Borrar estrellas y reglas guardadas en este ordenador?')) { localStorage.removeItem('hyc-save2'); S = { stars: {}, rules: [], settings: null }; Sound.click(); } };
  $('btn-back').onclick = pause;
  $('btn-pause').onclick = pause;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!$('overlay').classList.contains('hidden')) closeModal(); else pause(); }
  });

  // Ganchos para pruebas automáticas
  window.HYC = { start, phase: (p) => phase(p), current: () => current, board, get save() { return S; } };
})();
