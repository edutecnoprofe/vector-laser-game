/* Fase 1: editor vectorial al estilo Inkscape. Formas con nodos, booleanas y herramienta de nodos. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const VB = { w: 120, h: 100 };
  const TOOL_LABEL = { rect: 'Rectángulo', polygon: 'Polígono', ellipse: 'Elipse' };
  const OP_LABEL = { union: 'Unión', difference: 'Diferencia', intersection: 'Intersección' };
  const OP_KEY = { union: 'Ctrl +', difference: 'Ctrl −', intersection: 'Ctrl *' };

  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const snap = (v, s = 0.5) => Math.round(v / s) * s;

  function Design(level, state, host, side, onChange, onDone, opts = {}) {
    this.opts = opts;
    this.level = level; this.state = state; this.host = host; this.side = side; this.onChange = onChange; this.onDone = onDone;
    if (!state.shapes) { state.shapes = []; state.undo = []; state.ops = 0; }
    this.sel = new Set();
    this.nodeMode = false;
    this.targetMP = level.target();
    this.build();
    this.render();
  }

  Design.prototype.build = function () {
    const lv = this.level, t = lv.tools;
    this.host.innerHTML = '';
    const tb = document.createElement('div');
    tb.className = 'toolbar';
    const btn = (label, title, fn, cls = '') => { const b = document.createElement('button'); b.textContent = label; b.title = title; b.className = cls; b.onclick = () => { Sound.click(); fn(); }; tb.appendChild(b); return b; };
    const sep = () => { const s = document.createElement('div'); s.className = 'sep'; tb.appendChild(s); };
    this.btnSel = btn('↖ Selector', 'Selector (S)', () => this.setNodeMode(false), 'on');
    if (t.includes('nodes')) this.btnNodes = btn('◇ Nodos', 'Editar nodos (N). Arrastra un nodo o el punto medio de un segmento para curvarlo', () => this.setNodeMode(true));
    sep();
    for (const k of ['rect', 'ellipse', 'polygon']) if (t.includes(k)) btn('+ ' + TOOL_LABEL[k], 'Añadir ' + TOOL_LABEL[k].toLowerCase(), () => this.add(k));
    if (t.includes('polygon')) {
      const lab = document.createElement('label'); lab.textContent = 'lados';
      this.sides = document.createElement('input'); this.sides.type = 'number'; this.sides.min = 3; this.sides.max = 8; this.sides.value = 3;
      lab.appendChild(this.sides); tb.appendChild(lab);
    }
    sep();
    this.opBtns = {};
    for (const k of ['union', 'difference', 'intersection']) if (t.includes(k)) this.opBtns[k] = btn(OP_LABEL[k], `${OP_LABEL[k]} (${OP_KEY[k]})`, () => this.op(k));
    sep();
    btn('⤒', 'Subir al frente (Re Pág)', () => this.raise(1));
    btn('⤓', 'Bajar al fondo (Av Pág)', () => this.raise(-1));
    btn('⟳ 15°', 'Girar 15° (R)', () => this.rotate(15));
    btn('Duplicar', 'Duplicar (Ctrl D)', () => this.duplicate());
    btn('Centrar', 'Alinear los centros de lo seleccionado con el objeto más grande', () => this.alignCenters());
    btn('Borrar', 'Borrar (Supr)', () => this.remove());
    btn('↶', 'Deshacer (Ctrl Z)', () => this.undo());
    this.inputs = {};
    const coords = document.createElement('span'); coords.className = 'coords'; coords.title = 'Posición y tamaño de lo seleccionado, en mm';
    for (const k of ['X', 'Y', 'An', 'Al']) {
      const lab = document.createElement('label'); lab.textContent = k;
      const i = document.createElement('input'); i.type = 'number'; i.step = '0.5';
      i.onchange = () => this.applyBox(); lab.appendChild(i); coords.appendChild(lab); this.inputs[k] = i;
    }
    const mm = document.createElement('label'); mm.textContent = 'mm'; coords.appendChild(mm);
    this.host.appendChild(tb);

    const wrap = document.createElement('div'); wrap.className = 'canvas-wrap';
    this.svg = el('svg', { class: 'canvas', viewBox: `-4 -4 ${VB.w + 8} ${VB.h + 8}`, preserveAspectRatio: 'xMidYMid meet' });
    wrap.appendChild(this.svg); this.host.appendChild(wrap);
    const defs = el('defs', {}, this.svg);
    const pat = el('pattern', { id: 'grid5', width: 5, height: 5, patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: 'M5 0 L0 0 0 5', fill: 'none', stroke: '#ecdcc0', 'stroke-width': 0.1 }, pat);
    el('rect', { x: 0, y: 0, width: VB.w, height: VB.h, fill: '#fffaf2' }, this.svg);
    el('rect', { x: 0, y: 0, width: VB.w, height: VB.h, fill: 'url(#grid5)' }, this.svg);
    for (let x = 0; x <= VB.w; x += 10) el('text', { x, y: -0.8, 'font-size': 2, fill: '#6f5843', 'text-anchor': 'middle' }, this.svg).textContent = x;
    for (let y = 10; y <= VB.h; y += 10) el('text', { x: -0.8, y: y + 0.6, 'font-size': 2, fill: '#6f5843', 'text-anchor': 'end' }, this.svg).textContent = y;
    el('path', { d: G.pathFromMP(this.targetMP), fill: 'rgba(244,162,89,0.13)', stroke: '#e07a2f', 'stroke-width': 0.35, 'stroke-dasharray': '1.2 0.8', 'fill-rule': 'evenodd', 'pointer-events': 'none' }, this.svg);
    this.gShapes = el('g', {}, this.svg);
    this.gUI = el('g', {}, this.svg);

    const sb = document.createElement('div'); sb.className = 'statusbar';
    sb.innerHTML = '<b title="Coincidencia con el boceto">Coincidencia</b><div class="meter"><div></div><span class="mark" style="left:90%"></span></div><span class="pct">0 %</span><span class="hint-line"></span><span class="spacer"></span>';
    this.meter = sb.querySelector('.meter > div');
    if (this.level.par) { this.opsLabel = document.createElement('span'); this.opsLabel.className = 'hint-line ops'; this.opsLabel.textContent = `Operaciones: ${this.state.ops || 0} (par ${this.level.par})`; sb.insertBefore(this.opsLabel, sb.querySelector('.hint-line')); } this.pct = sb.querySelector('.pct'); this.hint = sb.querySelector('.hint-line');
    sb.insertBefore(coords, sb.querySelector('.spacer'));
    this.btnDone = document.createElement('button'); this.btnDone.className = 'primary'; this.btnDone.textContent = this.opts.doneLabel || 'Enviar a preparar →';
    this.btnDone.onclick = () => this.finish();
    sb.appendChild(this.btnDone);
    this.host.appendChild(sb);

    this.side.innerHTML = `<div class="side-box"><h4>Tu tarea</h4><div class="muted">${this.opts.task || 'Reproduce el boceto naranja con formas y operaciones de trayecto. El ★ de diseño llega al 90 % de coincidencia.'}</div>${lv.hint ? `<details><summary class="muted" style="cursor:pointer">Pista</summary><div class="muted">${lv.hint}</div></details>` : ''}</div>
      <details class="side-box keys"><summary><b>Atajos de teclado (como en Inkscape)</b></summary><ul class="keylist">${[
        ['Arrastrar', 'mover'],
        ['Esquinas', 'escalar'],
        ['<kbd>Mayús</kbd> + esquina', 'escalar sin deformar'],
        ['<kbd>Mayús</kbd> + clic', 'añadir a la selección'],
        ['<kbd>Ctrl</kbd> <kbd>D</kbd>', 'duplicar'],
        t.includes('union') && ['<kbd>Ctrl</kbd> <kbd>+</kbd>', 'unión'],
        t.includes('difference') && ['<kbd>Ctrl</kbd> <kbd>−</kbd>', 'diferencia'],
        t.includes('intersection') && ['<kbd>Ctrl</kbd> <kbd>*</kbd>', 'intersección'],
        ['<kbd>Re Pág</kbd>', 'subir al frente'],
        ['<kbd>Av Pág</kbd>', 'bajar al fondo'],
        ['<kbd>R</kbd>', 'girar 15°'],
        ['<kbd>Mayús</kbd> <kbd>R</kbd>', 'girar −15°'],
        ['Flechas', 'mover 0,5 mm'],
        ['<kbd>Mayús</kbd> + flechas', 'mover 5 mm'],
        ['<kbd>Supr</kbd>', 'borrar'],
        ['<kbd>Ctrl</kbd> <kbd>Z</kbd>', 'deshacer'],
        t.includes('nodes') && ['<kbd>N</kbd>', 'herramienta de nodos'],
        t.includes('nodes') && ['<kbd>S</kbd>', 'selector'],
      ].filter(Boolean).map(([k, d]) => `<li><span>${k}</span><span>${d}</span></li>`).join('')}</ul></details>`;

    this.svg.addEventListener('pointerdown', (e) => this.down(e));
    this.svg.addEventListener('pointermove', (e) => this.move(e));
    this.svg.addEventListener('pointerup', (e) => this.up(e));
    this.svg.addEventListener('pointercancel', (e) => this.up(e));
    this.keyHandler = (e) => this.key(e);
    window.addEventListener('keydown', this.keyHandler);
  };

  Design.prototype.destroy = function () { window.removeEventListener('keydown', this.keyHandler); };

  Design.prototype.pt = function (e) {
    const p = this.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const m = this.svg.getScreenCTM().inverse();
    const q = p.matrixTransform(m);
    return { x: q.x, y: q.y };
  };

  Design.prototype.push = function () {
    this.state.undo.push(clone(this.state.shapes));
    if (this.state.undo.length > 60) this.state.undo.shift();
  };
  Design.prototype.undo = function () {
    if (!this.state.undo.length) return;
    this.state.shapes = this.state.undo.pop();
    this.sel = new Set([...this.sel].filter((id) => this.state.shapes.some((s) => s.id === id)));
    this.render();
  };

  Design.prototype.add = function (kind) {
    this.push();
    let polys;
    const cx = 60 + (Math.random() * 10 - 5), cy = 50 + (Math.random() * 10 - 5);
    if (kind === 'rect') polys = G.rect(cx - 15, cy - 10, 30, 20);
    if (kind === 'ellipse') polys = G.ellipse(cx, cy, 12, 12);
    if (kind === 'polygon') polys = G.polygon(cx, cy, 14, Math.max(3, Math.min(8, +this.sides.value || 3)));
    const s = { id: G.uid(), kind, polys };
    this.state.shapes.push(s);
    this.sel = new Set([s.id]);
    this.render();
  };

  Design.prototype.selected = function () { return this.state.shapes.filter((s) => this.sel.has(s.id)); };

  Design.prototype.op = function (kind) {
    const sel = this.selected();
    if (sel.length < 2) return this.say('Selecciona dos o más objetos (Mayús + clic).');
    if (kind === 'difference' && sel.length !== 2) return this.say('La diferencia funciona con dos objetos: el de arriba recorta al de abajo.');
    this.push();
    const ordered = this.state.shapes.filter((s) => this.sel.has(s.id)); // orden de apilado: el primero está abajo
    const mps = ordered.map((s) => G.toMP(s.polys));
    let res;
    if (kind === 'union') res = G.union(...mps);
    if (kind === 'difference') res = G.difference(mps[0], mps[1]);
    if (kind === 'intersection') res = G.intersection(...mps);
    const idx = this.state.shapes.indexOf(ordered[0]);
    this.state.shapes = this.state.shapes.filter((s) => !this.sel.has(s.id));
    if (!res.length) { this.sel.clear(); this.say('El resultado está vacío: las formas no se tocaban.'); this.render(); return; }
    const s = { id: G.uid(), kind: 'path', polys: G.fromMP(res) };
    this.state.shapes.splice(Math.min(idx, this.state.shapes.length), 0, s);
    this.sel = new Set([s.id]);
    this.state.ops = (this.state.ops || 0) + 1;
    this.opsLabel && (this.opsLabel.textContent = `Operaciones: ${this.state.ops} (par ${this.level.par})`);
    Sound.snap();
    this.render();
  };

  Design.prototype.raise = function (dir) {
    const sel = this.selected(); if (!sel.length) return;
    this.push();
    const rest = this.state.shapes.filter((s) => !this.sel.has(s.id));
    this.state.shapes = dir > 0 ? rest.concat(sel) : sel.concat(rest);
    this.render();
  };

  Design.prototype.selBox = function () {
    const all = this.selected().flatMap((s) => s.polys);
    return all.length ? G.bboxPolys(all) : null;
  };

  Design.prototype.transformSel = function (f) {
    for (const s of this.selected()) s.polys = G.mapPolys(s.polys, f);
  };

  Design.prototype.rotate = function (deg) {
    const b = this.selBox(); if (!b) return;
    this.push(); this.transformSel(G.rotateFn(b.cx, b.cy, deg)); this.render();
  };
  Design.prototype.duplicate = function () {
    const sel = this.selected(); if (!sel.length) return;
    this.push();
    const copies = sel.map((s) => ({ id: G.uid(), kind: s.kind, polys: G.mapPolys(s.polys, (x, y) => [x + 3, y + 3]) }));
    this.state.shapes.push(...copies);
    this.sel = new Set(copies.map((c) => c.id));
    this.render();
  };
  Design.prototype.remove = function () {
    if (!this.sel.size) return;
    this.push();
    this.state.shapes = this.state.shapes.filter((s) => !this.sel.has(s.id));
    this.sel.clear(); this.render();
  };
  Design.prototype.alignCenters = function () {
    const sel = this.selected(); if (sel.length < 2) return this.say('Selecciona al menos dos objetos para centrarlos.');
    this.push();
    const boxes = sel.map((s) => G.bboxPolys(s.polys));
    let big = 0; boxes.forEach((b, i) => { if (b.w * b.h > boxes[big].w * boxes[big].h) big = i; });
    const ref = boxes[big];
    sel.forEach((s, i) => { if (i === big) return; const dx = ref.cx - boxes[i].cx; s.polys = G.mapPolys(s.polys, (x, y) => [x + dx, y]); });
    this.render();
  };
  Design.prototype.applyBox = function () {
    const b = this.selBox(); if (!b) return;
    const X = +this.inputs.X.value, Y = +this.inputs.Y.value, W = Math.max(0.5, +this.inputs.An.value), H = Math.max(0.5, +this.inputs.Al.value);
    this.push();
    const sx = b.w ? W / b.w : 1, sy = b.h ? H / b.h : 1;
    this.transformSel((x, y) => [X + (x - b.x) * sx, Y + (y - b.y) * sy]);
    this.render();
  };

  Design.prototype.setNodeMode = function (on) {
    this.nodeMode = on && !!this.btnNodes;
    this.btnSel.classList.toggle('on', !this.nodeMode);
    if (this.btnNodes) this.btnNodes.classList.toggle('on', this.nodeMode);
    if (this.nodeMode && this.sel.size > 1) this.sel = new Set([[...this.sel][0]]);
    this.render();
  };

  Design.prototype.say = function (msg) { this.hint.textContent = msg; clearTimeout(this.hintT); this.hintT = setTimeout(() => { this.hint.textContent = ''; }, 4000); };

  Design.prototype.down = function (e) {
    const p = this.pt(e);
    const t = e.target;
    this.svg.setPointerCapture(e.pointerId);
    if (t.dataset.handle) {
      this.push();
      this.drag = { type: 'scale', corner: t.dataset.handle, box: this.selBox(), start: p, orig: this.selected().map((s) => clone(s.polys)) };
      return;
    }
    if (t.dataset.node) {
      this.push();
      const [pi, ri, ni] = t.dataset.node.split(',').map(Number);
      this.drag = { type: 'node', pi, ri, ni };
      return;
    }
    if (t.dataset.mid) {
      this.push();
      const [pi, ri, ni] = t.dataset.mid.split(',').map(Number);
      this.drag = { type: 'mid', pi, ri, ni };
      return;
    }
    const id = t.dataset.shape;
    if (id) {
      if (e.shiftKey) { this.sel.has(id) ? this.sel.delete(id) : this.sel.add(id); }
      else if (!this.sel.has(id)) this.sel = new Set([id]);
      if (this.nodeMode) this.sel = new Set([id]);
      this.push();
      this.drag = { type: 'move', start: p, last: { x: 0, y: 0 }, moved: false };
      this.render();
      return;
    }
    this.sel.clear();
    this.render();
  };

  Design.prototype.move = function (e) {
    if (!this.drag) return;
    const p = this.pt(e), d = this.drag;
    if (d.type === 'move') {
      const dx = snap(p.x - d.start.x), dy = snap(p.y - d.start.y);
      const ddx = dx - d.last.x, ddy = dy - d.last.y;
      if (ddx || ddy) { this.transformSel((x, y) => [x + ddx, y + ddy]); d.last = { x: dx, y: dy }; d.moved = true; this.render(true); }
    } else if (d.type === 'scale') {
      const b = d.box, c = d.corner;
      const ax = c.includes('l') ? b.x + b.w : b.x, ay = c.includes('t') ? b.y + b.h : b.y;
      let sx = (snap(p.x) - ax) / ((c.includes('l') ? b.x : b.x + b.w) - ax);
      let sy = (snap(p.y) - ay) / ((c.includes('t') ? b.y : b.y + b.h) - ay);
      if (!isFinite(sx) || Math.abs(sx) < 0.02) sx = 0.02 * Math.sign(sx || 1);
      if (!isFinite(sy) || Math.abs(sy) < 0.02) sy = 0.02 * Math.sign(sy || 1);
      if (e.shiftKey) { const m = Math.max(Math.abs(sx), Math.abs(sy)); sx = m * Math.sign(sx); sy = m * Math.sign(sy); }
      this.selected().forEach((s, i) => { s.polys = G.mapPolys(d.orig[i], (x, y) => [ax + (x - ax) * sx, ay + (y - ay) * sy]); });
      this.render(true);
    } else if (d.type === 'node' || d.type === 'mid') {
      const s = this.selected()[0]; if (!s) return;
      const ring = s.polys[d.pi][d.ri];
      if (d.type === 'node') {
        const n = ring[d.ni], nx = snap(p.x), ny = snap(p.y), dx = nx - n.x, dy = ny - n.y;
        n.x = nx; n.y = ny;
        // los controles adyacentes se mueven la mitad para que la curva siga al nodo
        if (n.c) { n.c.x += dx / 2; n.c.y += dy / 2; }
        const prev = ring[(d.ni - 1 + ring.length) % ring.length];
        if (prev.c) { prev.c.x += dx / 2; prev.c.y += dy / 2; }
      } else {
        const a = ring[d.ni], b = ring[(d.ni + 1) % ring.length];
        a.c = { x: 2 * p.x - (a.x + b.x) / 2, y: 2 * p.y - (a.y + b.y) / 2 };
      }
      s.kind = 'path';
      this.render(true);
    }
  };

  Design.prototype.up = function () {
    if (this.drag && this.drag.type === 'move' && !this.drag.moved) this.state.undo.pop();
    if (this.drag) { this.drag = null; this.render(); }
  };

  Design.prototype.key = function (e) {
    if (e.target.tagName === 'INPUT' || document.getElementById('overlay').classList.contains('hidden') === false) return;
    const k = e.key;
    if (e.ctrlKey || e.metaKey) {
      if (k === '+' || k === '=') { e.preventDefault(); if (this.opBtns.union) this.op('union'); }
      else if (k === '-') { e.preventDefault(); if (this.opBtns.difference) this.op('difference'); }
      else if (k === '*') { e.preventDefault(); if (this.opBtns.intersection) this.op('intersection'); }
      else if (k.toLowerCase() === 'd') { e.preventDefault(); this.duplicate(); }
      else if (k.toLowerCase() === 'z') { e.preventDefault(); this.undo(); }
      return;
    }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this.remove(); }
    else if (k === 'PageUp') { e.preventDefault(); this.raise(1); }
    else if (k === 'PageDown') { e.preventDefault(); this.raise(-1); }
    else if (k === 'r' || k === 'R') this.rotate(e.shiftKey ? -15 : 15);
    else if (k === 'n' || k === 'N') this.setNodeMode(true);
    else if (k === 's' || k === 'S') this.setNodeMode(false);
    else if (k.startsWith('Arrow') && this.sel.size) {
      e.preventDefault();
      const st = e.shiftKey ? 5 : 0.5;
      const dx = k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, dy = k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0;
      this.push(); this.transformSel((x, y) => [x + dx, y + dy]); this.render();
    }
  };

  Design.prototype.resultMP = function () {
    const mps = this.state.shapes.map((s) => G.toMP(s.polys));
    return mps.length ? G.union(...mps) : [];
  };

  Design.prototype.score = function () {
    const r = this.resultMP();
    return r.length ? G.iou(r, this.targetMP) : 0;
  };

  Design.prototype.render = function (light) {
    const g = this.gShapes; g.innerHTML = '';
    for (const s of this.state.shapes) {
      const on = this.sel.has(s.id);
      el('path', { d: G.pathFromPolys(s.polys), 'fill-rule': 'evenodd', fill: on ? 'rgba(232,96,60,0.22)' : 'rgba(58,42,28,0.16)', stroke: on ? '#b9462a' : '#3a2a1c', 'stroke-width': 0.35, 'data-shape': s.id, style: 'cursor:move' }, g);
    }
    const ui = this.gUI; ui.innerHTML = '';
    const b = this.selBox();
    if (b && !this.nodeMode) {
      el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: 'none', stroke: '#b9462a', 'stroke-width': 0.25, 'stroke-dasharray': '1 0.7', 'pointer-events': 'none' }, ui);
      for (const [c, x, y] of [['tl', b.x, b.y], ['tr', b.x + b.w, b.y], ['bl', b.x, b.y + b.h], ['br', b.x + b.w, b.y + b.h]]) {
        el('rect', { x: x - 1.2, y: y - 1.2, width: 2.4, height: 2.4, fill: '#fff', stroke: '#b9462a', 'stroke-width': 0.3, 'data-handle': c, style: `cursor:${c === 'tl' || c === 'br' ? 'nwse' : 'nesw'}-resize` }, ui);
      }
    }
    if (this.nodeMode) {
      const s = this.selected()[0];
      if (s) {
        if (G.countNodes(s.polys) > 40) this.say('Este trayecto tiene demasiados nodos para editarlos a mano.');
        else s.polys.forEach((poly, pi) => poly.forEach((ring, ri) => ring.forEach((n, ni) => {
          const nb = ring[(ni + 1) % ring.length];
          const mx = n.c ? 0.25 * n.x + 0.5 * n.c.x + 0.25 * nb.x : (n.x + nb.x) / 2;
          const my = n.c ? 0.25 * n.y + 0.5 * n.c.y + 0.25 * nb.y : (n.y + nb.y) / 2;
          if (n.c) el('path', { d: `M${n.x},${n.y} L${n.c.x},${n.c.y} L${nb.x},${nb.y}`, stroke: '#a08a70', 'stroke-width': 0.15, fill: 'none', 'pointer-events': 'none' }, ui);
          el('circle', { cx: mx, cy: my, r: 0.9, fill: '#fff', stroke: '#e07a2f', 'stroke-width': 0.3, 'data-mid': `${pi},${ri},${ni}`, style: 'cursor:grab' }, ui);
          el('rect', { x: n.x - 1, y: n.y - 1, width: 2, height: 2, fill: '#fde2d6', stroke: '#b9462a', 'stroke-width': 0.3, 'data-node': `${pi},${ri},${ni}`, style: 'cursor:move', transform: `rotate(45 ${n.x} ${n.y})` }, ui);
        })));
      }
    }
    if (b) {
      this.inputs.X.value = b.x.toFixed(1); this.inputs.Y.value = b.y.toFixed(1);
      this.inputs.An.value = b.w.toFixed(1); this.inputs.Al.value = b.h.toFixed(1);
    } else for (const k in this.inputs) this.inputs[k].value = '';
    for (const k in this.opBtns) this.opBtns[k].disabled = this.sel.size < 2 || (k === 'difference' && this.sel.size !== 2);
    if (!light) {
      const sc = this.score();
      this.state.iou = sc;
      this.meter.style.width = Math.round(sc * 100) + '%';
      this.pct.textContent = Math.round(sc * 100) + ' %';
      this.btnDone.disabled = sc < 0.6;
      this.btnDone.title = sc < 0.6 ? 'El diseño aún no se parece al boceto (mínimo 60 %)' : '';
      this.onChange && this.onChange();
    }
  };

  Design.prototype.finish = function () {
    const r = this.resultMP();
    if (!r.length) return;
    this.state.result = r;
    this.state.iou = this.score();
    this.onDone();
  };

  window.Design = Design;
})();
