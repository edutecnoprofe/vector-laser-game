/* Fase 2: preparar el archivo para la láser (capas, errores del archivo, potencia/velocidad/pasadas). */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const LAYER = { cutOut: 'Corte exterior', cutIn: 'Corte interior', line: 'Grabado de línea', fill: 'Grabado de relleno' };
  const COLOR = { cutOut: '#e63946', cutIn: '#c43be0', line: '#2f80ed', fill: '#111' };
  const isCut = (l) => l === 'cutOut' || l === 'cutIn';

  // Construye la lista de objetos del archivo a partir del diseño del alumno y los extras del cliente
  function buildElements(level, designMP) {
    const tb = G.bboxMP(level.target()), db = G.bboxMP(designMP);
    const dx = db.cx - tb.cx, dy = db.cy - tb.cy;
    const mv = (x, y) => [x + dx, y + dy];
    const els = [];
    const holes = [];
    designMP.forEach((poly, pi) => {
      els.push({ id: 'c' + pi, role: 'outer', kind: 'path', closed: true, mp: [[poly[0]]], nodes: poly[0].length - 1 });
      poly.slice(1).forEach((ring, ri) => holes.push({ id: `h${pi}_${ri}`, role: 'hole', kind: 'path', closed: true, mp: [[ring]], nodes: ring.length - 1 }));
    });
    for (const x of level.extras()) {
      const e = Object.assign({ role: 'extra' }, x);
      if (e.mp) { e.mp = G.mapMP(e.mp, mv); e.nodes = e.mp.reduce((s, p) => s + p.reduce((t, r) => t + r.length - 1, 0), 0); }
      if (e.lines) { e.lines = G.mapLines(e.lines, mv); e.nodes = e.lines.reduce((s, l) => s + l.length, 0); }
      if (e.box) { e.box = { x: e.box.x + dx, y: e.box.y + dy, cell: e.box.cell }; }
      if (e.kind === 'letters') {
        const ls = makeLetters(e.text, e.box.x, e.box.y, e.box.cell);
        e.letters = ls; e.mp = ls.flatMap((l) => l.mp); e.closed = true;
        e.islands = ls.reduce((s, l) => s + l.mp.reduce((t, p) => t + p.length - 1, 0), 0);
        e.nodes = e.mp.reduce((s, p) => s + p.reduce((t, r) => t + r.length - 1, 0), 0);
      }
      els.push(e);
    }
    els.push(...holes);
    if (level.duplicateContour && els[0]) els.push(Object.assign({}, els[0], { id: 'dup', dupOf: els[0].id }));
    let n = 1;
    for (const e of els) { if (!e.name || e.name === 'Trayecto') e.name = 'Trayecto ' + n; n++; e.layer = null; }
    return els;
  }

  const key = (o) => JSON.stringify({ power: o.power, speed: o.speed, passes: o.passes });
  function remember(state, list, settings) { state[list] = state[list] || []; const k = key(settings); if (!state[list].includes(k)) state[list].push(k); }
  // ¿Los ajustes finales son unos que ya dieron ✔ en una prueba?
  function testsOk(state) {
    const usesEng = state.elements.some((e) => !e.deleted && (e.layer === 'fill' || e.layer === 'line'));
    const cut = (state.okCuts || []).includes(key(state.settings.cut));
    const eng = (state.okEngs || []).includes(key(state.settings.eng));
    return { cut, eng, usesEng, all: cut && (!usesEng || eng) };
  }

  function energy(settings, mat) {
    const perPass = (settings.power / settings.speed) * mat.k;
    return { perPass, total: perPass * settings.passes, through: perPass * settings.passes >= 1, char: perPass > mat.char, fire: !!mat.fire && perPass > mat.fire };
  }
  // Grabado: una pasada. Ideal entre 0,08 y 0,45 del grosor.
  function engraveEnergy(eng, mat) {
    const e = (eng.power / eng.speed) * mat.k;
    return { e, faint: e < 0.08, dark: e > 0.45 && e < 1, through: e >= 1, fire: !!mat.fire && e > mat.fire };
  }
  const ORDER_LABEL = { fill: 'Grabado de relleno', line: 'Grabado de línea', cutInner: 'Corte interior (agujeros, letras…)', cutOuter: 'Corte exterior (contorno)' };
  const ORDER_SHORT = { fill: 'Grabado relleno', line: 'Grabado línea', cutInner: 'Corte interior', cutOuter: 'Corte exterior' };
  const DEFAULT_SETTINGS = { cut: { power: 100, speed: 6, passes: 1 }, eng: { power: 40, speed: 20 }, order: ['fill', 'line', 'cutInner', 'cutOuter'] };
  const cloneSettings = (s) => JSON.parse(JSON.stringify(s && s.cut ? s : DEFAULT_SETTINGS));

  function Prep(level, state, designMP, host, side, onDone, opts = {}) {
    this.level = level; this.state = state; this.host = host; this.side = side; this.onDone = onDone; this.opts = opts;
    this.mat = MATERIALS[level.material];
    if (!state.elements) {
      state.elements = buildElements(level, designMP);
      state.settings = cloneSettings(opts.settings);
      state.tests = 0;
    }
    this.selId = null;
    this.build();
    this.render();
  }

  Prep.prototype.build = function () {
    this.host.innerHTML = '';
    const lay = document.createElement('div'); lay.className = 'prep-layout';
    const left = document.createElement('div'); left.style.display = 'flex'; left.style.flexDirection = 'column'; left.style.minHeight = 0;
    const tb = document.createElement('div'); tb.className = 'toolbar';
    tb.innerHTML = '<b>Vista de la máquina</b><span class="hint-line">Haz clic en un objeto. Si hay varios en el mismo sitio, vuelve a hacer clic para pasar al de debajo.</span>';
    left.appendChild(tb);
    const wrap = document.createElement('div'); wrap.className = 'canvas-wrap machine';
    const mbody = document.createElement('div'); mbody.className = 'machine-body'; wrap.appendChild(mbody);
    this.led = document.createElement('div'); this.led.className = 'machine-led'; this.led.textContent = 'Láser lista'; mbody.appendChild(this.led);
    const all = this.state.elements.flatMap((e) => e.mp ? e.mp.flat() : e.lines ? e.lines : []);
    const b = G.bboxPts(all.flat().length ? all.flat() : [[0, 0]]);
    const pad = 8;
    this.svg = el('svg', { class: 'canvas', viewBox: `${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}` });
    const defs = el('defs', {}, this.svg);
    const pat = el('pattern', { id: 'hc2', width: 3, height: 2.6, patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: 'M0.75 0 L2.25 0 L3 1.3 L2.25 2.6 L0.75 2.6 L0 1.3 Z', fill: 'none', stroke: '#465656', 'stroke-width': 0.15 }, pat);
    el('rect', { x: b.x - pad * 3, y: b.y - pad * 3, width: b.w + pad * 6, height: b.h + pad * 6, fill: '#2f3b3b' }, this.svg);
    el('rect', { x: b.x - pad * 3, y: b.y - pad * 3, width: b.w + pad * 6, height: b.h + pad * 6, fill: 'url(#hc2)' }, this.svg);
    el('rect', { x: b.x - pad + 2, y: b.y - pad + 2, width: b.w + pad * 2 - 4, height: b.h + pad * 2 - 4, fill: this.mat.color, rx: 0.5 }, this.svg);
    this.g = el('g', {}, this.svg);
    mbody.insertBefore(this.svg, this.led); left.appendChild(wrap);
    const sb = document.createElement('div'); sb.className = 'statusbar';
    sb.innerHTML = '<span class="hint-line" id="prep-hint"></span><span class="spacer"></span>';
    if (!this.opts.noBack) { const back = document.createElement('button'); back.textContent = '← Volver a diseñar'; back.onclick = () => this.onDone('back'); sb.appendChild(back); }
    const next = document.createElement('button'); next.className = 'primary'; next.textContent = this.opts.nextLabel || 'Llevar a la plancha →'; next.onclick = () => this.onDone('next');
    sb.appendChild(next);
    left.appendChild(sb);
    lay.appendChild(left);

    const els0 = this.state.elements;
    const has = { open: els0.some((e) => e.lines && (!e.closed || e.closedByTool)), text: els0.some((e) => e.kind === 'text' || e.converted), islands: els0.some((e) => e.islands) };
    const panel = document.createElement('div'); panel.className = 'prep-panel';
    panel.innerHTML = `
      <div class="side-box"><h4>Trayectos del archivo</h4><div class="objlist" id="objlist"></div></div>
      <div class="side-box"><h4 id="sel-title">Nada seleccionado</h4><div class="props" id="props"></div>
        <div class="layerbtns" id="layerbtns">
          <button data-l="cutOut" class="cutOut"><span class="sw cutOut"></span> Corte exterior</button><button data-l="cutIn" class="cutIn"><span class="sw cutIn"></span> Corte interior</button>
          <button data-l="line" class="line"><span class="sw line"></span> Grabado línea</button><button data-l="fill" class="fill"><span class="sw fill"></span> Grabado relleno</button>
        </div>
        <div class="layerbtns fixbtns" id="fixbtns">
          <button data-l="none" title="Quita el trayecto de cualquier capa: la máquina se lo salta">Sin procesar</button>
          ${has.open ? '<button data-f="close">Cerrar trayecto</button>' : ''}${has.text ? '<button data-f="convert">Objeto a trayecto</button>' : ''}
          ${has.islands ? '<button data-f="bridges">Añadir puentes</button>' : ''}<button data-f="delete" title="Eliminar trayecto">Eliminar</button>
        </div></div>
      <div class="side-box"><h4 title="La láser hace las capas de arriba abajo">Orden de las capas</h4><div class="orderlist" id="orderlist"></div></div>
      <div class="side-box"><div class="boxhead"><h4 title="Corte exterior (CE) y corte interior (CI) · ${this.mat.name}">Ajustes de corte</h4><button id="btn-test" class="mini2" title="Gasta un trocito de plancha">Prueba de corte</button></div>
        <div class="slider"><span>Potencia</span><input type="range" id="s-cpower" min="10" max="100" step="5"><output id="o-cpower"></output></div>
        <div class="slider"><span>Velocidad</span><input type="range" id="s-cspeed" min="1" max="60" step="1"><output id="o-cspeed"></output></div>
        <div class="slider"><span>Pasadas</span><input type="range" id="s-cpasses" min="1" max="3" step="1"><output id="o-cpasses"></output></div>
</div>
      <div class="side-box"><div class="boxhead"><h4 title="Grabado de línea (GL) y grabado de relleno (GR)">Ajustes de grabado</h4><button id="btn-etest" class="mini2" title="Graba un cuadradito en una esquina">Prueba de grabado</button></div>
        <div class="slider"><span>Potencia</span><input type="range" id="s-epower" min="5" max="100" step="5"><output id="o-epower"></output></div>
        <div class="slider"><span>Velocidad</span><input type="range" id="s-espeed" min="5" max="200" step="5"><output id="o-espeed"></output></div>
</div>`;
    lay.appendChild(panel);
    this.host.appendChild(lay);
    this.panel = panel;

    panel.querySelectorAll('[data-l]').forEach((bt) => bt.onclick = () => this.setLayer(bt.dataset.l));
    panel.querySelectorAll('[data-f]').forEach((bt) => bt.onclick = () => this.fix(bt.dataset.f));
    const st = this.state.settings;
    const bind2 = (id, obj, key, fmt) => {
      const i = panel.querySelector('#s-' + id), o = panel.querySelector('#o-' + id);
      i.value = obj[key]; o.textContent = fmt(obj[key]);
      i.oninput = () => { obj[key] = +i.value; o.textContent = fmt(obj[key]); this.renderCheck(); };
    };
    bind2('cpower', st.cut, 'power', (v) => v + ' %');
    bind2('cspeed', st.cut, 'speed', (v) => v + ' mm/s');
    bind2('cpasses', st.cut, 'passes', (v) => v + (v > 1 ? ' pasadas' : ' pasada'));
    bind2('epower', st.eng, 'power', (v) => v + ' %');
    bind2('espeed', st.eng, 'speed', (v) => v + ' mm/s');
    panel.querySelector('#btn-test').onclick = () => this.test();
    panel.querySelector('#btn-etest').onclick = () => this.etest();
    this.renderOrder();

    this.side.innerHTML = `<div class="side-box"><h4>Tu tarea</h4><div class="muted">Pon cada trayecto en su capa y revisa el archivo: la máquina no adivina.</div>
        <ul class="legend"><li title="Corte exterior: el contorno de la pieza"><span class="sw cutOut"></span> contorno</li><li title="Corte interior: agujeros y letras caladas"><span class="sw cutIn"></span> por dentro</li><li title="Grabado de línea: marca solo la raya"><span class="sw line"></span> línea</li><li title="Grabado de relleno: oscurece el interior"><span class="sw fill"></span> relleno</li></ul></div>
      <div class="side-box"><h4>Consejo · ${this.mat.name}</h4><div class="muted">${this.mat.tip}</div></div>
      <div class="side-box"><h4>Antes de enviar</h4><div class="testres" id="testres">Sin pruebas todavía.</div><ul class="checklist" id="prepcheck"></ul></div>`;

    this.svg.addEventListener('pointerdown', (e) => this.pick(e));
  };

  Prep.prototype.destroy = function () {};

  Prep.prototype.pick = function (e) {
    const hits = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.dataset && n.dataset.el).filter(Boolean);
    const uniq = [...new Set(hits)];
    if (!uniq.length) { this.selId = null; this.render(); return; }
    const i = uniq.indexOf(this.selId);
    this.selId = i >= 0 ? uniq[(i + 1) % uniq.length] : uniq[0];
    Sound.click();
    this.render();
  };

  Prep.prototype.cur = function () { return this.state.elements.find((e) => e.id === this.selId && !e.deleted); };

  Prep.prototype.setLayer = function (l) {
    const e = this.cur(); if (!e) return this.hint('Selecciona primero un objeto.');
    e.layer = l === 'none' ? null : l; Sound.click(); this.render();
  };

  Prep.prototype.fix = function (f) {
    const e = this.cur(); if (!e) return this.hint('Selecciona primero un objeto.');
    if (f === 'close') { if (e.closed || !e.lines) return this.hint('Este trayecto ya está cerrado.'); e.closed = true; e.closedByTool = true; }
    if (f === 'convert') { if (e.kind !== 'text') return this.hint('Solo los objetos de texto se pueden convertir a trayecto.'); e.kind = 'path'; e.converted = true; e.closed = true; const ls = makeLetters(e.text, e.box.x, e.box.y, e.box.cell); e.mp = ls.flatMap((l) => l.mp); e.nodes = e.mp.reduce((s, p) => s + p.reduce((t, r) => t + r.length - 1, 0), 0); e.name = 'Trayecto (antes texto)'; }
    if (f === 'bridges') { if (!e.islands) return this.hint('Este objeto no tiene islas (partes sueltas dentro de otras).'); e.bridges = true; }
    if (f === 'delete') {
      // Las dos copias de un contorno duplicado son idénticas: da igual cuál borre el alumno.
      const twin = this.state.elements.find((o) => !o.deleted && o !== e && (o.dupOf === e.id || e.dupOf === o.id));
      if (twin && !e.dupOf) { e.name = twin.name; e.layer = twin.layer; twin.deleted = true; }
      else e.deleted = true;
      this.selId = null;
    }
    Sound.snap(); this.render();
  };

  Prep.prototype.renderOrder = function () {
    const box = this.panel.querySelector('#orderlist'); box.innerHTML = '';
    const ord = this.state.settings.order;
    ord.forEach((k, i) => {
      const row = document.createElement('div'); row.className = 'ochip';
      const sw = { fill: 'fill', line: 'line', cutInner: 'cutIn', cutOuter: 'cutOut' }[k];
      row.innerHTML = `<b>${i + 1}</b><span class="sw ${sw}"></span><span class="olabel">${ORDER_SHORT[k]}</span><span class="meta"></span>`;
      row.title = ORDER_LABEL[k];
      const up = document.createElement('button'); up.textContent = '↑'; up.disabled = i === 0; up.title = 'Subir';
      const dn = document.createElement('button'); dn.textContent = '↓'; dn.disabled = i === ord.length - 1; dn.title = 'Bajar';
      for (const b of [up, dn]) { b.className = 'mini'; }
      up.onclick = (ev) => { ev.stopPropagation(); [ord[i - 1], ord[i]] = [ord[i], ord[i - 1]]; Sound.click(); this.renderOrder(); };
      dn.onclick = (ev) => { ev.stopPropagation(); [ord[i + 1], ord[i]] = [ord[i], ord[i + 1]]; Sound.click(); this.renderOrder(); };
      row.querySelector('.meta').append(up, dn);
      box.appendChild(row);
    });
  };

  Prep.prototype.etest = function () {
    const r = engraveEnergy(this.state.settings.eng, this.mat);
    this.state.tests++;
    let msg;
    if (r.fire) { msg = '🔥 ¡El grabado ha prendido el material!'; Sound.fire(); }
    else if (r.through) { msg = 'El grabado ha atravesado el material: ¡eso ya es un corte!'; Sound.bad(); }
    else if (r.faint) { msg = 'Grabado casi invisible: le falta energía.'; Sound.drop(); }
    else if (r.dark) { msg = 'Grabado muy hondo y quemado, con humo marrón alrededor.'; Sound.drop(); }
    else { msg = '✔ Grabado nítido y de buen tono.'; Sound.good(); }
    if (msg.startsWith('✔')) remember(this.state, 'okEngs', this.state.settings.eng);
    this.side.querySelector('#testres').textContent = `Prueba ${this.state.tests} (grabado): ${msg}`;
    this.renderCheck();
  };

  Prep.prototype.test = function () {
    const r = energy(this.state.settings.cut, this.mat);
    this.state.tests++;
    const box = this.side.querySelector('#testres');
    let msg;
    if (r.fire) { msg = '🔥 ¡La prueba ha prendido! Demasiada energía en cada pasada.'; Sound.fire(); }
    else if (!r.through) { msg = `El cuadradito no se suelta: el láser no ha atravesado (≈${Math.round(Math.min(r.total, 1) * 100)} % del grosor).`; Sound.bad(); }
    else if (r.char) { msg = 'Se suelta, pero con los bordes negros y carbonizados.'; Sound.drop(); }
    else { msg = '✔ El cuadradito cae limpio, con el borde dorado.'; Sound.good(); }
    if (msg.startsWith('✔')) remember(this.state, 'okCuts', this.state.settings.cut);
    box.textContent = `Prueba ${this.state.tests} (corte): ${msg}`;
    this.state.lastTest = msg;
    this.renderCheck();
  };

  Prep.prototype.hint = function (m) { const h = this.host.querySelector('#prep-hint'); h.textContent = m; clearTimeout(this.ht); this.ht = setTimeout(() => { h.textContent = ''; }, 3500); };

  Prep.prototype.render = function () {
    const g = this.g; g.innerHTML = '';
    const vis = this.state.elements.filter((e) => !e.deleted);
    for (const e of vis) {
      const sel = e.id === this.selId;
      const stroke = e.layer ? COLOR[e.layer] : '#8a7258';
      const common = { 'data-el': e.id, style: 'cursor:pointer' };
      if (e.kind === 'text') {
        const t = el('text', Object.assign({ x: e.box.x, y: e.box.y + e.box.cell * 7, 'font-size': e.box.cell * 8, 'font-family': 'Arial Black, Arial, sans-serif', 'font-weight': 900, fill: e.layer === 'fill' ? '#111' : 'none', stroke: e.layer === 'fill' ? 'none' : stroke, 'stroke-width': 0.3, textLength: BlockFont.textWidth(e.text, e.box.cell), lengthAdjust: 'spacingAndGlyphs' }, common), g);
        t.textContent = e.text;
        if (sel) { const bb = { x: e.box.x - 1, y: e.box.y - 1, w: BlockFont.textWidth(e.text, e.box.cell) + 2, h: e.box.cell * 7 + 2 }; el('rect', { x: bb.x, y: bb.y, width: bb.w, height: bb.h, fill: 'none', stroke: '#e8603c', 'stroke-width': 0.4, 'stroke-dasharray': '1 0.6', 'pointer-events': 'none' }, g); }
        continue;
      }
      let d;
      if (e.lines) d = e.lines.map((l) => G.pathFromLine(e.closed ? l.concat([l[0]]) : l)).join(' ');
      else d = G.pathFromMP(e.mp);
      const fill = e.layer === 'fill' && (e.closed || !e.lines) ? '#111' : 'transparent';
      const attrs = Object.assign({ d, fill, 'fill-rule': 'evenodd', stroke: e.layer === 'fill' ? '#111' : stroke, 'stroke-width': e.layer ? 0.45 : 0.35, 'stroke-dasharray': !e.layer ? '1.2 0.8' : e.bridges ? '5 1.2' : e.layer === 'cutIn' ? '2.4 0.7' : 'none' }, common);
      el('path', attrs, g);
      if (sel) el('path', { d, fill: 'none', stroke: '#e8603c', 'stroke-width': 1.4, opacity: 0.45, 'pointer-events': 'none' }, g);
      // zona de clic más gruesa para trayectos finos
      el('path', Object.assign({ d, fill: 'none', stroke: 'transparent', 'stroke-width': 2.5 }, common), g);
    }
    // lista de objetos
    const list = this.panel.querySelector('#objlist'); list.innerHTML = '';
    for (const e of vis) {
      const row = document.createElement('div'); row.className = 'objrow' + (e.id === this.selId ? ' sel' : '');
      row.innerHTML = `<span class="sw ${e.layer || ''}"></span><span>${e.name}</span><span class="meta">${this.meta(e)}</span>`;
      row.onclick = () => { this.selId = e.id; Sound.click(); this.render(); };
      list.appendChild(row);
    }
    const e = this.cur();
    this.panel.querySelector('#sel-title').textContent = e ? e.name : 'Nada seleccionado';
    this.panel.querySelector('#props').innerHTML = e ? this.props(e) : '<span class="muted">Haz clic en un objeto de la vista o de la lista.</span>';
    this.panel.querySelectorAll('[data-l]').forEach((bt) => { bt.disabled = !e; bt.classList.toggle('on', !!e && (e.layer || 'none') === bt.dataset.l); });
    const fb = this.panel.querySelectorAll('[data-f]');
    fb.forEach((bt) => { bt.disabled = !e; });
    this.renderCheck();
  };

  // Lista en vivo de lo que la máquina comprueba con las pruebas (no desvela los errores del archivo)
  Prep.prototype.renderCheck = function () {
    const box = this.side && this.side.querySelector('#prepcheck'); if (!box) return;
    const t = testsOk(this.state);
    const li = (ok, txt) => `<li class="${ok ? 'ok' : 'no'}">${ok ? '✔' : '○'} ${txt}</li>`;
    box.innerHTML = li(t.cut, t.cut ? 'Corte probado con estos ajustes' : 'Corte sin probar con estos ajustes')
      + (t.usesEng ? li(t.eng, t.eng ? 'Grabado probado con estos ajustes' : 'Grabado sin probar con estos ajustes')
        : '<li class="na">– Sin capas de grabado: no hace falta probarlo</li>')
;
  };

  Prep.prototype.meta = function (e) {
    if (e.kind === 'text') return 'texto';
    return `${e.closed ? 'cerrado' : 'abierto'} · ${e.nodes} nodos`;
  };

  Prep.prototype.props = function (e) {
    const rows = [];
    if (e.kind === 'text') rows.push('Tipo: <b><span title="Un texto guarda solo las letras y el nombre de la tipografía («Arial Black»): la forma la pone el ordenador que abre el archivo." style="text-decoration: underline dotted">Texto</span></b>');
    if (e.kind !== 'text') {
      let r = `<b>${e.closed ? 'Cerrado' : 'Abierto'}</b> · ${e.nodes} nodos`;
      if (e.mp) {
        const bb = G.bboxMP(e.mp), thin = G.thinness(e.mp);
        r += ` · <b>${bb.w.toFixed(1)} × ${bb.h.toFixed(1)} mm</b>`;
        if (thin < 3) r += `<br><span title="Grosor aproximado del trazo más fino">Grosor</span> <b>${thin.toFixed(1).replace('.', ',')} mm</b>`;
      }
      rows.push(r);
    }
    if (e.lines) { const L = e.lines.reduce((s, l) => s + G.lineLength(l), 0); rows.push(`Longitud: <b>${L.toFixed(0)} mm</b> en ${e.lines.length} tramos`); }
    if (e.islands) { const isl = `<span title="Partes encerradas dentro de otras" style="text-decoration: underline dotted">Islas</span>: <b>${e.islands}</b>${e.bridges ? ' · con puentes' : ''}`; if (rows.length) rows[rows.length - 1] += ' · ' + isl; else rows.push(isl); }
    if (e.mp) {
      const bb = G.bboxMP(e.mp), same = (a, b) => Math.abs(a - b) < 0.05;
      const twin = this.state.elements.find((o) => o !== e && !o.deleted && o.mp && o.kind !== 'text' && (() => { const ob = G.bboxMP(o.mp); return same(ob.x, bb.x) && same(ob.y, bb.y) && same(ob.w, bb.w) && same(ob.h, bb.h) && o.nodes === e.nodes; })());
      if (twin) rows.push(`<span style="color:#9a5f10" title="Ocupa exactamente el mismo sitio: es una copia encima">⚠ Encima de «${twin.name}»</span>`);
    }
    return rows.join('<br>');
  };

  // Qué tiene que tocar el alumno para arreglar cada defecto
  function fixFor(rule, msg) {
    if (rule === 'energia') {
      if (/grabado/i.test(msg)) return 'En «Capas de grabado» cambia potencia y velocidad y comprueba con «Prueba de grabado» hasta que salga ✔.';
      if (/no ha atravesado/.test(msg)) return 'En «Capas de corte» sube la potencia, baja la velocidad o añade una pasada. Comprueba con «Prueba de corte».';
      return 'En «Capas de corte» baja la potencia o sube la velocidad (y añade una pasada si deja de atravesar). Comprueba con «Prueba de corte».';
    }
    if (rule === 'islas') return /letras/.test(msg) ? 'Selecciona las letras y pulsa «Añadir puentes».' : 'Ese dibujo va grabado, no cortado: ponlo en «Grabado línea» o «Grabado relleno».';
    if (rule === 'cerrado') return /eliminado el contorno/.test(msg) ? 'Pulsa «Corregir el archivo» y no borres el contorno de la pieza.' : 'Las líneas abiertas van en «Grabado línea». No las cierres ni las cortes.';
    return {
      capas: 'Selecciona ese trayecto (en la vista o en la lista «Trayectos del archivo») y pulsa el botón de la capa que pide el cliente.',
      duplicado: 'Busca el trayecto cuya ficha dice «⚠ Encima de…» y pulsa «Eliminar».',
      texto: 'Selecciona el texto y pulsa «Objeto a trayecto».',
      fino: 'Pon la rayita en «Grabado línea».',
      secuencia: 'En «Orden de las capas en la máquina», sube los grabados con ↑ para que vayan antes que los cortes.',
      orden: 'Contorno en «Corte exterior» y agujeros o letras caladas en «Corte interior». En el orden de capas, «Corte interior» va antes que «Corte exterior».',
    }[rule] || '';
  }

  // Evalúa el archivo: qué pasará con cada pieza (igual para todas las copias)
  function evaluatePrep(level, state) {
    const mat = MATERIALS[level.material];
    const en = energy(state.settings.cut, mat);
    const ee = engraveEnergy(state.settings.eng, mat);
    const defects = [], rules = new Set();
    const add = (sev, msg, rule) => { defects.push({ sev, msg, fix: fixFor(rule, msg) }); if (rule) rules.add(rule); };
    const els = state.elements.filter((e) => !e.deleted);
    rules.add('capas');
    if (en.fire) add('fatal', `¡El material (${mat.name.toLowerCase()}) ha prendido! Demasiada energía en cada pasada.`, 'energia');
    else if (!en.through) add('fatal', `El láser no ha atravesado el material (≈${Math.round(en.total * 100)} % del grosor): las piezas no se sueltan.`, 'energia');
    else if (en.char) add('meh', 'Bordes carbonizados: mucha energía en una sola pasada. Mejor más velocidad y otra pasada.', 'energia');
    if (state.tests) rules.add('material');

    const outers = els.filter((e) => e.role === 'outer' && !e.dupOf);
    if (!els.some((e) => e.role === 'outer')) add('fatal', 'Has eliminado el contorno de la pieza: no hay nada que la separe de la plancha.', 'cerrado');
    for (const o of outers) {
      const tw = els.find((d) => d.dupOf === o.id);
      if (!isCut(o.layer) && tw && isCut(tw.layer)) continue; // corta la otra copia, que es idéntica
      if (!isCut(o.layer)) add('fatal', o.layer ? `El contorno está en «${LAYER[o.layer]}»: la pieza no se separa de la plancha.` : 'El contorno no está asignado a ninguna capa: la máquina se lo salta y la pieza no sale.', 'capas');
    }
    const dup = els.find((e) => e.dupOf);
    const dupTwin = dup && els.find((o) => o.id === dup.dupOf);
    if (dup && isCut(dup.layer) && dupTwin && isCut(dupTwin.layer)) add('meh', 'El contorno estaba duplicado: el láser pasó dos veces y quemó el borde.', 'duplicado');
    else if (level.duplicateContour && !dup) rules.add('duplicado');

    const holes = els.filter((e) => e.role === 'hole');
    for (const h of holes) if (!isCut(h.layer)) add('fatal', 'Un agujero que el cliente necesita no se ha cortado.', 'capas');
    if (state.elements.some((e) => e.role === 'hole' && e.deleted)) add('fatal', 'Has eliminado un agujero que el cliente necesitaba.', null);

    let hasInner = holes.some((h) => isCut(h.layer));
    const effLayer = (o) => { const tw = els.find((d) => d.dupOf === o.id); return !isCut(o.layer) && tw && isCut(tw.layer) ? tw.layer : o.layer; };
    const outerInInner = outers.some((o) => effLayer(o) === 'cutIn');
    let innerInOuter = holes.some((h) => h.layer === 'cutOut');
    for (const x of els.filter((e) => e.role === 'extra')) {
      const L = x.layer;
      if (x.kind === 'text') {
        if (!L) add('meh', `Falta «${x.text}»: el texto no estaba en ninguna capa.`, 'capas');
        else { add('meh', `«${x.text}» ha salido con otra letra: el ordenador de la láser no tiene esa tipografía y ha puesto otra. No hay que cambiar la tipografía: hay que convertir el texto en trayecto, así la forma de las letras va dentro del archivo.`, 'texto'); if (isCut(L)) add('fatal', 'Además, las letras se han cortado y se han caído.', 'islas'); }
        continue;
      }
      if (x.converted) rules.add('texto');
      if (x.kind === 'letters' || x.converted) {
        if (isCut(L)) {
          hasInner = true;
          if (L === 'cutOut' && x.want.includes('cut')) innerInOuter = true;
          if (x.islands && !x.bridges) add('fatal', `Las islas de las letras (${x.islands}) se han caído por la rejilla: el nombre no se lee.`, 'islas');
          else if (x.want.includes('cut')) rules.add('islas');
          if (!x.want.includes('cut')) add('fatal', 'Las letras se han cortado y se han caído: el cliente las quería grabadas.', 'capas');
        } else if (!L) add('meh', 'Las letras no estaban en ninguna capa: no aparecen.', 'capas');
        else if (!x.want.includes(L)) add('meh', `Las letras están en «${LAYER[L]}», pero el cliente las quería ${x.want.includes('cut') ? 'caladas (cortadas)' : 'rellenas'}.`, 'capas');
        continue;
      }
      if (!x.closed && x.lines) {
        if (isCut(L)) add('fatal', 'Un trayecto abierto se ha cortado: ha hecho una raja en la pieza.', 'cerrado');
        else if (L === 'fill') add('meh', 'Un trayecto abierto no tiene interior que rellenar: no se ha grabado nada.', 'cerrado');
        else if (!L) add('meh', 'Faltan las líneas de dibujo: no estaban en ninguna capa.', 'capas');
        continue;
      }
      if (x.closedByTool) {
        if (isCut(L)) add('fatal', 'Cerraste las líneas y luego las cortaste: se han caído tiras de la pieza.', 'cerrado');
        else if (L === 'fill') add('meh', 'Cerrar y rellenar las líneas las ha convertido en manchas raras.', 'cerrado');
        else if (!L) add('meh', 'Faltan las líneas de dibujo.', 'capas');
        continue;
      }
      if (x.badCut === 'island') {
        if (isCut(L)) { hasInner = true; add('fatal', x.islandMsg || 'Se ha cortado algo que debía ir grabado y se ha caído por la rejilla.', 'islas'); }
        else if (!L) add('meh', `Falta ${x.label || 'un dibujo'}: no estaba en ninguna capa.`, 'capas');
        else if (!x.want.includes(L)) add('meh', `${x.label ? x.label[0].toUpperCase() + x.label.slice(1) : 'Un dibujo'} está en «${LAYER[L]}», pero el cliente lo quería en «${LAYER[x.want[0]]}».`, 'capas');
      } else if (x.badCut === 'thin') {
        if (isCut(L)) add('meh', 'La rayita (0,4 mm) es más fina que lo que aguanta la madera: se ha quemado y roto.', 'fino');
        else if (!L) add('meh', 'Falta la rayita de debajo del nombre.', 'capas');
        else rules.add('fino');
      }
    }
    // grabados presentes y calidad del grabado
    const engr = els.filter((e) => e.layer === 'fill' || e.layer === 'line');
    const usesFill = engr.some((e) => e.layer === 'fill'), usesLine = engr.some((e) => e.layer === 'line');
    if (engr.length && !en.fire) {
      if (ee.fire) add('fatal', '¡El grabado ha prendido el material!', 'energia');
      else if (ee.through) add('fatal', 'Los ajustes de grabado tienen tanta energía que han atravesado el material: el grabado se ha convertido en corte.', 'energia');
      else if (ee.faint) add('meh', 'El grabado casi no se ve: poca potencia o demasiada velocidad.', 'energia');
      else if (ee.dark) add('meh', 'El grabado ha salido muy hondo y quemado, con manchas de humo.', 'energia');
      else rules.add('grabado');
    }
    // orden de capas
    const ord = state.settings.order;
    const pos = (k) => ord.indexOf(k);
    const cutsInner = hasInner;
    const lastEng = Math.max(usesFill ? pos('fill') : -1, usesLine ? pos('line') : -1);
    if (en.through && !en.fire) {
      if (lastEng > pos('cutOuter')) add('fatal', 'Se cortó el contorno antes de grabar: la pieza suelta se movió y el grabado salió torcido.', 'secuencia');
      else if (cutsInner && lastEng > pos('cutInner')) add('meh', 'Se cortaron los interiores antes de grabar: la pieza se debilitó y el grabado salió un poco movido.', 'secuencia');
      else if (engr.length) rules.add('secuencia');
      let skewInner = false;
      if (cutsInner && pos('cutOuter') < pos('cutInner')) { skewInner = true; add('fatal', 'Se cortó el contorno antes que los interiores: la pieza se movió en la rejilla y los agujeros salieron desplazados.', 'orden'); }
      else if (outerInInner && cutsInner) { skewInner = true; add('fatal', 'El contorno estaba en la capa de corte interior: se cortó a la vez que los agujeros, la pieza se soltó antes de tiempo y salió desplazada.', 'orden'); }
      else if (innerInOuter) { skewInner = true; add('fatal', 'Un corte de dentro estaba en la capa de corte exterior: la máquina lo hizo al final, con la pieza ya suelta, y salió desplazado.', 'orden'); }
      else if (cutsInner) rules.add('orden');
      var skewI = skewInner;
    }
    const msgs = defects.map((d) => d.msg).join(' ');
    return { energy: en, engrave: ee, defects, rules: [...rules], hasInner, skewEngrave: /antes de grabar/.test(msgs), skewInner: !!skewI };
  }

  window.Prep = Prep;
  window.evaluatePrep = evaluatePrep;
  window.prepEnergy = energy;
  window.prepTestsOk = testsOk;
  window.engraveEnergy = engraveEnergy;
  window.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  window.isCutLayer = isCut;
})();
