/* Encajar piezas en la plancha (uno o varios tipos) y simular el corte. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const MIN_GAP = 2, MIN_EDGE = 3;

  // Elementos de corte por defecto para una forma: contornos y agujeros a la capa de corte
  function autoElements(mp) {
    const els = [];
    mp.forEach((poly, pi) => {
      els.push({ id: 'c' + pi, role: 'outer', kind: 'path', closed: true, mp: [[poly[0]]], layer: 'cutOut' });
      poly.slice(1).forEach((r, ri) => els.push({ id: `h${pi}_${ri}`, role: 'hole', kind: 'path', closed: true, mp: [[r]], layer: 'cutIn' }));
    });
    return els;
  }

  /* opts: { level, state, host, side, onDone, types:[{mp, elements, count}], settings, ev, material, sheet,
             auto (colocar y cortar solo), task, backLabel } */
  function Nest(opts) {
    this.o = opts; this.level = opts.level; this.state = opts.state; this.host = opts.host; this.side = opts.side; this.onDone = opts.onDone;
    this.mat = MATERIALS[opts.material];
    this.sheet = opts.sheet;
    this.types = opts.types.map((t) => {
      const b = G.bboxMP(t.mp);
      return { base: G.mapMP(t.mp, (x, y) => [x - b.x, y - b.y]), bw: b.w, bh: b.h, offset: { x: b.x, y: b.y }, count: t.count, elements: t.elements || autoElements(t.mp) };
    });
    this.total = this.types.reduce((s, t) => s + t.count, 0);
    const st = this.state;
    if (!st.copies) st.copies = [];
    if (!st.used) { const u0 = JSON.parse(JSON.stringify(this.sheet.used || [])); st.used = !u0.length ? [] : typeof u0[0][0][0] === 'number' ? [u0] : u0; }
    this.selId = null;
    if (opts.auto && !st.copies.length) this.autoPlace();
    this.build();
    this.render();
    if (opts.auto) setTimeout(() => this.cut(), 600);
  }

  Nest.prototype.size = function (c) { const t = this.types[c.t]; return c.rot % 180 ? { w: t.bh, h: t.bw } : { w: t.bw, h: t.bh }; };
  Nest.prototype.xf = function (c) {
    const t = this.types[c.t];
    const rot = G.rotateFn(t.bw / 2, t.bh / 2, c.rot);
    const s = this.size(c);
    const ox = c.x + s.w / 2 - t.bw / 2, oy = c.y + s.h / 2 - t.bh / 2;
    return (x, y) => { const p = rot(x - t.offset.x, y - t.offset.y); return [p[0] + ox, p[1] + oy]; };
  };
  Nest.prototype.pieceMP = function (c) {
    const t = this.types[c.t], f = this.xf(c);
    return G.mapMP(t.base, (x, y) => f(x + t.offset.x, y + t.offset.y));
  };

  // colocación automática en filas con 6 mm de separación (para el minijuego de preparar)
  Nest.prototype.autoPlace = function () {
    let x = 8, y = 8, rowH = 0;
    this.types.forEach((t, ti) => {
      for (let i = 0; i < t.count; i++) {
        if (x + t.bw > this.sheet.w - 8) { x = 8; y += rowH + 6; rowH = 0; }
        this.state.copies.push({ id: G.uid(), t: ti, x: Math.round(x), y: Math.round(y), rot: 0 });
        x += t.bw + 6; rowH = Math.max(rowH, t.bh);
      }
    });
  };

  Nest.prototype.build = function () {
    const S = this.sheet;
    this.host.innerHTML = '';
    const tb = document.createElement('div'); tb.className = 'toolbar';
    tb.innerHTML = this.o.auto ? `<b>La láser trabaja: plancha de ${this.mat.name.toLowerCase()}</b>`
      : `<b>Plancha de ${this.mat.name.toLowerCase()} · ${S.w} × ${S.h} mm</b><span class="hint-line">Arrastra desde la bandeja · <kbd>R</kbd> gira 90° · flechas: mover 1 mm · <kbd>Supr</kbd> devolver · halo amarillo = 1 mm de cada pieza: los halos no se pueden pisar</span>`;
    this.host.appendChild(tb);
    const wrap = document.createElement('div'); wrap.className = 'canvas-wrap machine';
    const mbody = document.createElement('div'); mbody.className = 'machine-body'; wrap.appendChild(mbody);
    this.led = document.createElement('div'); this.led.className = 'machine-led'; this.led.textContent = 'Láser lista'; mbody.appendChild(this.led);
    const trayW = this.o.auto ? 0 : 84;
    this.svg = el('svg', { class: 'canvas', viewBox: `-8 -8 ${S.w + 16 + trayW} ${S.h + 16}` });
    const defs = el('defs', {}, this.svg);
    const pat = el('pattern', { id: 'hc3', width: 6, height: 5.2, patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: 'M1.5 0 L4.5 0 L6 2.6 L4.5 5.2 L1.5 5.2 L0 2.6 Z', fill: 'none', stroke: '#465656', 'stroke-width': 0.3 }, pat);
    const grid = el('pattern', { id: 'g10', width: 10, height: 10, patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: 'M10 0 L0 0 0 10', fill: 'none', stroke: 'rgba(90,60,20,0.18)', 'stroke-width': 0.2 }, grid);
    const glow = el('radialGradient', { id: 'lg' }, defs);
    el('stop', { offset: 0, 'stop-color': '#fff' }, glow); el('stop', { offset: 0.3, 'stop-color': '#ff5a4e' }, glow); el('stop', { offset: 1, 'stop-color': '#ff5a4e', 'stop-opacity': 0 }, glow);
    el('rect', { x: -8, y: -8, width: S.w + 16 + trayW, height: S.h + 16, fill: '#2f3b3b' }, this.svg);
    el('rect', { x: -8, y: -8, width: S.w + 16, height: S.h + 16, fill: 'url(#hc3)' }, this.svg);
    el('rect', { x: 0, y: 0, width: S.w, height: S.h, fill: this.mat.color }, this.svg);
    for (let i = 0; i < Math.floor((S.h - 14) / 20) + 1; i++) el('path', { d: `M0 ${10 + i * 20} Q${S.w / 2} ${4 + i * 20 + (i % 3) * 4} ${S.w} ${14 + i * 20}`, stroke: this.mat.grain, 'stroke-width': 0.8, fill: 'none', opacity: 0.6 }, this.svg);
    el('rect', { x: 0, y: 0, width: S.w, height: S.h, fill: 'url(#g10)' }, this.svg);
    for (let x = 0; x <= S.w; x += 50) el('text', { x, y: -2, 'font-size': 3.5, fill: '#cfe0da', 'text-anchor': 'middle' }, this.svg).textContent = x;
    this.gUsed = el('g', {}, this.svg);
    this.gPieces = el('g', {}, this.svg);
    this.gHint = el('g', {}, this.svg);
    this.gFx = el('g', {}, this.svg);
    this.trays = [];
    if (!this.o.auto) {
      const tx = S.w + 12;
      el('rect', { x: tx, y: 1.5, width: 76, height: S.h, rx: 5, fill: '#dcc6a3' }, this.svg);
      el('rect', { x: tx, y: 0, width: 76, height: S.h, rx: 5, fill: '#fffaf2', stroke: '#e6d3b5', 'stroke-width': 0.8 }, this.svg);
      el('text', { x: tx + 38, y: 8, 'font-size': 5, 'font-weight': 700, fill: '#a0623a', 'text-anchor': 'middle' }, this.svg).textContent = 'Bandeja';
      const slotH = (S.h - 12) / this.types.length;
      this.types.forEach((t, ti) => {
        const top = 12 + ti * slotH;
        const sc = Math.min(60 / t.bw, (slotH - 16) / t.bh, 1.2);
        const g = el('g', { transform: `translate(${tx + 38 - (t.bw * sc) / 2} ${top}) scale(${sc})`, style: 'cursor:grab' }, this.svg);
        el('path', { d: G.pathFromMP(t.base), fill: this.mat.color, stroke: '#7a4a1e', 'stroke-width': 0.6 / sc, 'fill-rule': 'evenodd', 'data-tray': ti }, g);
        const cnt = el('text', { x: tx + 38, y: top + t.bh * sc + 7, 'font-size': 4.6, 'font-weight': 700, fill: '#a0623a', 'text-anchor': 'middle' }, this.svg);
        this.trays.push({ g, cnt });
      });
    }
    mbody.insertBefore(this.svg, this.led); this.host.appendChild(wrap);

    const sb = document.createElement('div'); sb.className = 'statusbar';
    sb.innerHTML = '<span id="nest-stats"></span><span class="hint-line" id="nest-hint"></span><span class="spacer"></span>';
    if (this.o.backLabel) { const back = document.createElement('button'); back.textContent = this.o.backLabel; back.onclick = () => { this.destroy(); this.onDone({ back: true }); }; sb.appendChild(back); }
    this.btnCut = document.createElement('button'); this.btnCut.className = 'primary'; this.btnCut.textContent = '▶ ¡CORTAR!';
    this.btnCut.onclick = () => this.cut();
    if (!this.o.auto) {
      // La pista se ve solo mientras se mantiene pulsado el botón (ratón, dedo, Espacio o Intro)
      const hb = this.btnHint = document.createElement('button'); hb.textContent = '💡 Pista (mantén pulsado)'; hb.title = 'Mantén pulsado para ver una colocación sencilla; al soltar desaparece';
      hb.addEventListener('pointerdown', (e) => { if (e.button) return; this.showHint(); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) hb.addEventListener(ev, () => this.hideHint());
      hb.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this.showHint(); } });
      hb.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.hideHint(); } });
      hb.onclick = (e) => e.preventDefault();
      sb.appendChild(hb);
    }
    if (!this.o.auto) sb.appendChild(this.btnCut);
    this.btnFast = document.createElement('button'); this.btnFast.style.display = 'none';
    this.btnFast.onclick = () => { this.speed = this.speed === 1 ? 4 : 1; this.btnFast.textContent = this.speed === 1 ? '⏩ Más rápido' : '▶ Velocidad normal'; };
    sb.appendChild(this.btnFast);
    this.host.appendChild(sb);

    if (this.o.task) this.side.innerHTML = this.o.task;

    this.svg.addEventListener('pointerdown', (e) => this.down(e));
    this.svg.addEventListener('pointermove', (e) => this.move(e));
    this.svg.addEventListener('pointerup', () => { if (this.drag) { this.drag = null; this.render(); } });
    this.keyHandler = (e) => this.key(e);
    window.addEventListener('keydown', this.keyHandler);
  };
  Nest.prototype.destroy = function () { window.removeEventListener('keydown', this.keyHandler); cancelAnimationFrame(this.raf); clearTimeout(this.doneT); Sound.buzzStop(); this.dead = true; };

  Nest.prototype.pt = function (e) {
    const p = this.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(this.svg.getScreenCTM().inverse()); return { x: q.x, y: q.y };
  };
  Nest.prototype.placed = function (ti) { return this.state.copies.filter((c) => c.t === ti).length; };

  Nest.prototype.down = function (e) {
    if (this.cutting || this.o.auto) return;
    const p = this.pt(e), t = e.target;
    this.svg.setPointerCapture(e.pointerId);
    if (t.dataset.tray !== undefined) {
      const ti = +t.dataset.tray, ty = this.types[ti];
      if (this.placed(ti) >= ty.count) return this.hint('Ya están todas las piezas de este tipo en la plancha.');
      const c = { id: G.uid(), t: ti, x: Math.round(p.x - ty.bw / 2), y: Math.round(p.y - ty.bh / 2), rot: 0 };
      this.state.copies.push(c); this.selId = c.id;
      this.drag = { id: c.id, dx: ty.bw / 2, dy: ty.bh / 2 };
      Sound.click(); this.render(); return;
    }
    const id = t.dataset.copy;
    if (id) {
      const c = this.state.copies.find((k) => k.id === id);
      this.selId = id; this.drag = { id, dx: p.x - c.x, dy: p.y - c.y };
      this.render(); return;
    }
    this.selId = null; this.render();
  };
  Nest.prototype.move = function (e) {
    if (!this.drag) return;
    const p = this.pt(e), c = this.state.copies.find((k) => k.id === this.drag.id);
    const nx = Math.round(p.x - this.drag.dx), ny = Math.round(p.y - this.drag.dy);
    if (nx !== c.x || ny !== c.y) { c.x = nx; c.y = ny; this.render(true); }
  };
  Nest.prototype.key = function (e) {
    if (this.cutting || !document.getElementById('overlay').classList.contains('hidden')) return;
    const c = this.state.copies.find((k) => k.id === this.selId); if (!c) return;
    if (e.key === 'r' || e.key === 'R') {
      const s0 = this.size(c); c.rot = (c.rot + 90) % 360; const s1 = this.size(c);
      c.x = Math.round(c.x + (s0.w - s1.w) / 2); c.y = Math.round(c.y + (s0.h - s1.h) / 2);
      Sound.click(); this.render();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault(); this.state.copies = this.state.copies.filter((k) => k !== c); this.selId = null; this.render();
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      const st = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft') c.x -= st; if (e.key === 'ArrowRight') c.x += st; if (e.key === 'ArrowUp') c.y -= st; if (e.key === 'ArrowDown') c.y += st;
      this.render();
    }
  };
  Nest.prototype.hint = function (m) { const h = this.host.querySelector('#nest-hint'); h.textContent = m; clearTimeout(this.ht); this.ht = setTimeout(() => { h.textContent = ''; }, 3500); };

  // ---------- Comprobaciones en vivo ----------
  // bad: piezas que impiden cortar (solapadas, fuera, sobre lo usado)
  // warn: piezas que se cortarán mal (demasiado juntas o pegadas al borde)
  Nest.prototype.analyze = function () {
    const S = this.sheet, cs = this.state.copies;
    const mps = cs.map((c) => this.pieceMP(c));
    const bad = new Set(), warn = {}, pairs = [], edges = [];
    const w = (id, m) => { (warn[id] = warn[id] || []).includes(m) || warn[id].push(m); };
    cs.forEach((c, i) => {
      const s = this.size(c);
      if (c.x < 0 || c.y < 0 || c.x + s.w > S.w || c.y + s.h > S.h) bad.add(c.id);
      else {
        const edge = Math.min(c.x, c.y, S.w - c.x - s.w, S.h - c.y - s.h);
        if (edge < MIN_EDGE) { w(c.id, 'Pegada al borde de la plancha: el borde suele estar dañado y la pieza ha salido mordida.'); edges.push(c.id); }
      }
      if (this.state.used.length) {
        if (G.overlapArea(mps[i], this.state.used) > 0.05) bad.add(c.id);
        else { const k = G.closestOuter(mps[i], this.state.used); if (k.d < MIN_GAP) { w(c.id, 'Demasiado cerca de la zona ya cortada: el borde se ha quemado y roto.'); pairs.push(k); } }
      }
      for (let j = 0; j < i; j++) {
        if (G.overlapArea(mps[i], mps[j]) > 0.05) { bad.add(c.id); bad.add(cs[j].id); continue; }
        const k = G.closestOuter(mps[i], mps[j]);
        if (k.d < MIN_GAP) { w(c.id, 'Demasiado pegada a otra pieza: el calor ha quemado y unido los bordes.'); w(cs[j].id, 'Demasiado pegada a otra pieza: el calor ha quemado y unido los bordes.'); pairs.push(k); }
      }
    });
    return { bad, warn, pairs, edges, mps };
  };
  Nest.prototype.blocking = function () { return this.analyze().bad; };
  Nest.prototype.copyDefects = function () { const a = this.analyze(), out = {}; for (const c of this.state.copies) out[c.id] = a.warn[c.id] || []; return out; };

  // ---------- Retal libre: el rectángulo vacío más grande que queda ----------
  // Se dibuja la plancha a 1 px/mm con lo usado y las piezas engordadas 2 mm (lo que quema el láser)
  Nest.prototype.occupancy = function (pad, extraMPs = [], border = 0) {
    const S = this.sheet, W = Math.ceil(S.w), H = Math.ceil(S.h);
    const cv = this._cv || (this._cv = document.createElement('canvas'));
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#000'; ctx.strokeStyle = '#000'; ctx.lineWidth = pad * 2; ctx.lineJoin = 'round';
    const draw = (mp) => { const p = new Path2D(G.pathFromMP(mp)); ctx.fill(p, 'evenodd'); if (pad) ctx.stroke(p); };
    if (this.state.used.length) draw(this.state.used);
    for (const m of extraMPs) draw(m);
    if (border) { ctx.fillRect(0, 0, W, border); ctx.fillRect(0, H - border, W, border); ctx.fillRect(0, 0, border, H); ctx.fillRect(W - border, 0, border, H); }
    const d = ctx.getImageData(0, 0, W, H).data, occ = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) occ[i] = d[i * 4] < 128 ? 1 : 0;
    return { occ, W, H };
  };
  function maxRect(occ, W, H) {
    const h = new Int32Array(W); let best = { a: 0, x: 0, y: 0, w: 0, h: 0 };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) h[x] = occ[y * W + x] ? 0 : h[x] + 1;
      const st = [];
      for (let x = 0; x <= W; x++) {
        const cur = x < W ? h[x] : 0; let start = x;
        while (st.length && st[st.length - 1][1] >= cur) {
          const [sx, sh] = st.pop(), a = sh * (x - sx);
          if (a > best.a) best = { a, x: sx, y: y - sh + 1, w: x - sx, h: sh };
          start = sx;
        }
        st.push([start, cur]);
      }
    }
    return best;
  }
  // Dos retales: el rectángulo libre más grande y, quitándolo, el siguiente más grande.
  // Solo cuentan si miden al menos MIN_OFFCUT mm de lado (si no, no sirven para otro trabajo).
  const MIN_OFFCUT = 15;
  function twoRects(occ, W, H) {
    const out = [];
    for (let k = 0; k < 2; k++) {
      const r = maxRect(occ, W, H);
      if (!r.a || Math.min(r.w, r.h) < MIN_OFFCUT) break;
      out.push(r);
      for (let y = r.y; y < r.y + r.h; y++) occ.fill(1, y * W + r.x, y * W + r.x + r.w);
    }
    return out;
  }
  Nest.prototype.leftovers = function (copies = this.state.copies) {
    const { occ, W, H } = this.occupancy(MIN_GAP, copies.map((c) => this.pieceMP(c)));
    return twoRects(occ, W, H);
  };
  Nest.prototype.leftover = function () { return this.leftovers()[0] || null; };
  // Aprovechamiento = área de las piezas ÷ plancha gastada (todo lo libre que NO queda en los dos retales)
  Nest.prototype.utilization = function () {
    if (!this.state.copies.length) return 0;
    const S = this.sheet;
    const pieces = this.state.copies.reduce((s, c) => s + G.areaMP(this.pieceMP(c)), 0);
    const usedA = this.state.used.length ? G.areaMP(this.state.used) : 0;
    const left = this.leftovers(); this.lastLeft = left;
    const leftA = left.reduce((s, r) => s + r.a, 0);
    return Math.min(1, pieces / Math.max(1, S.w * S.h - usedA - leftA));
  };

  // ---------- Colocación automática (para la pista y para calibrar) ----------
  Nest.prototype.greedy = function (colFirst) {
    const S = this.sheet, saved = this.state.copies;
    const order = [];
    this.types.forEach((t, ti) => { for (let i = 0; i < t.count; i++) order.push(ti); });
    order.sort((a, b) => G.areaMP(this.types[b].base) - G.areaMP(this.types[a].base));
    const placed = [];
    const masks = {};
    const maskOf = (ti, rot) => {
      const k = ti + '_' + rot; if (masks[k]) return masks[k];
      const c = { t: ti, x: 0, y: 0, rot }, sz = this.size(c), mp = this.pieceMP(c);
      const cv = document.createElement('canvas'); cv.width = Math.ceil(sz.w) + 1; cv.height = Math.ceil(sz.h) + 1;
      const ctx = cv.getContext('2d'); ctx.fill(new Path2D(G.pathFromMP(mp)), 'evenodd');
      const dd = ctx.getImageData(0, 0, cv.width, cv.height).data, cells = [], edge = [];
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (dd[(y * cv.width + x) * 4 + 3] > 20) cells.push([x, y]);
      const set = new Set(cells.map(([x, y]) => x + ',' + y));
      for (const [x, y] of cells) if (!set.has(x + 1 + ',' + y) || !set.has(x - 1 + ',' + y) || !set.has(x + ',' + (y + 1)) || !set.has(x + ',' + (y - 1))) edge.push([x, y]);
      return (masks[k] = { cells, edge, w: Math.ceil(sz.w), h: Math.ceil(sz.h) });
    };
    for (const ti of order) {
      const { occ, W, H } = this.occupancy(MIN_GAP + 0.9, placed.map((c) => this.pieceMP(c)), MIN_EDGE + 1);
      const fits = (m, x, y) => { for (const [a, b] of m.edge) if (occ[(y + b) * W + x + a]) return false; for (const [a, b] of m.cells) if (occ[(y + b) * W + x + a]) return false; return true; };
      // para cada giro, el primer hueco; luego se elige el que deja más retal aprovechable
      const cands = [];
      for (const rot of [0, 90, 180, 270]) {
        const m = maskOf(ti, rot);
        outer: for (let u = 0; u < (colFirst ? W : H); u++) for (let v = 0; v < (colFirst ? H : W); v++) {
          const x = colFirst ? u : v, y = colFirst ? v : u;
          if (x + m.w >= W || y + m.h >= H) continue;
          if (fits(m, x, y)) { cands.push({ score: u * 10000 + v, x, y, rot }); break outer; }
        }
      }
      if (!cands.length) { this.state.copies = saved; return null; }
      for (const c of cands) {
        c.left = this.leftovers(placed.concat([{ t: ti, x: c.x, y: c.y, rot: c.rot }])).reduce((s, r) => s + r.a, 0);
      }
      cands.sort((a, b) => (b.left - a.left) || (a.score - b.score));
      const best = cands[0];
      placed.push({ id: G.uid(), t: ti, x: best.x, y: best.y, rot: best.rot });
    }
    this.state.copies = saved;
    return placed;
  };
  Nest.prototype.bestGreedy = function () {
    const saved = this.state.copies; let best = null;
    for (const cf of [false, true]) {
      const pl = this.greedy(cf); if (!pl) continue;
      this.state.copies = pl; const u = this.utilization(), ok = !Object.values(this.copyDefects()).some((d) => d.length) && !this.blocking().size;
      if (ok && (!best || u > best.u)) best = { u, pl };
    }
    this.state.copies = saved;
    return best;
  };
  Nest.prototype.showHint = function () {
    if (this.cutting || this.hintOn) return;
    const b = this.bestGreedy();
    if (!b) return this.hint('No encuentro una colocación sencilla: prueba a girar las piezas grandes.');
    this.usedHint = true; this.hintOn = true;
    this.btnHint.classList.add('on');
    this.gHint.innerHTML = '';
    for (const c of b.pl) el('path', { d: G.pathFromMP(this.pieceMP(c)), fill: 'rgba(232,96,60,0.15)', stroke: '#b9462a', 'stroke-width': 0.5, 'stroke-dasharray': '2 1', 'pointer-events': 'none' }, this.gHint);
    clearTimeout(this.ht);
    this.host.querySelector('#nest-hint').textContent = `Pista: así se consigue un ${Math.round(b.u * 100)} %. Suelta el botón para quitarla. (Con pista, máximo ★★)`;
  };
  Nest.prototype.hideHint = function () {
    if (!this.hintOn) return;
    this.hintOn = false; this.btnHint.classList.remove('on');
    this.gHint.innerHTML = '';
    this.host.querySelector('#nest-hint').textContent = '';
  };

  Nest.prototype.render = function (light) {
    const g = this.gPieces; g.innerHTML = '';
    this.gUsed.innerHTML = '';
    const S = this.sheet, live = !this.o.auto;
    if (this.state.used.length) {
      if (live) el('path', { d: G.pathFromMP(this.state.used), fill: 'none', stroke: 'rgba(242,165,22,0.3)', 'stroke-width': MIN_GAP * 2, 'stroke-linejoin': 'round' }, this.gUsed);
      el('path', { d: G.pathFromMP(this.state.used), fill: '#3d4a4a', stroke: this.mat.edge, 'stroke-width': 0.6 }, this.gUsed);
      el('path', { d: G.pathFromMP(this.state.used), fill: 'url(#hc3)' }, this.gUsed);
    }
    if (live) el('rect', { x: MIN_EDGE, y: MIN_EDGE, width: S.w - 2 * MIN_EDGE, height: S.h - 2 * MIN_EDGE, fill: 'none', stroke: 'rgba(80,50,20,0.55)', 'stroke-width': 0.4, 'stroke-dasharray': '2 1.5' }, this.gUsed);
    const an = this.analyze();
    this.lastAn = an;
    // retales libres (verdes): los dos rectángulos aprovechables más grandes
    if (live && !light && this.state.copies.length) {
      const Ls = this.leftovers(); this.lastLeft = Ls;
      Ls.forEach((L, i) => {
        el('rect', { x: L.x + 0.3, y: L.y + 0.3, width: L.w - 0.6, height: L.h - 0.6, fill: 'rgba(47,138,90,0.08)', stroke: '#2f7d55', 'stroke-width': 0.6, 'stroke-dasharray': '3 1.5', 'pointer-events': 'none' }, g);
        el('text', { x: L.x + L.w / 2, y: L.y + L.h / 2, 'font-size': Math.min(7, L.w / 11, L.h / 3), fill: '#1f6e4c', 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'pointer-events': 'none', 'font-weight': 700 }, g).textContent = `Retal ${i + 1}: ${L.w} × ${L.h} mm`;
      });
    }
    for (const c of this.state.copies) {
      const mp = an.mps[this.state.copies.indexOf(c)], sel = c.id === this.selId, isBad = an.bad.has(c.id), isWarn = !!an.warn[c.id];
      const d = G.pathFromMP(mp);
      if (live) el('path', { d, fill: 'none', stroke: isWarn || isBad ? 'rgba(230,57,70,0.55)' : 'rgba(224,176,64,0.7)', 'stroke-width': MIN_GAP, 'stroke-linejoin': 'round', 'pointer-events': 'none' }, g);
      if (!isBad) el('path', { d, fill: 'rgba(58,42,28,0.25)', 'fill-rule': 'evenodd', transform: 'translate(0.8 1.2)', 'pointer-events': 'none' }, g);
      el('path', { d, fill: isBad ? 'rgba(230,57,70,0.45)' : isWarn ? 'rgba(244,162,89,0.55)' : '#e9c99a', stroke: isBad ? '#e63946' : sel ? '#e8603c' : isWarn ? '#e76f51' : '#3a2a1c', 'stroke-width': sel ? 0.9 : 0.6, 'fill-rule': 'evenodd', 'data-copy': c.id, style: this.o.auto ? '' : 'cursor:move' }, g);
    }
    if (live) for (const k of an.pairs) {
      el('line', { x1: k.p[0], y1: k.p[1], x2: k.q[0], y2: k.q[1], stroke: '#e63946', 'stroke-width': 0.6, 'pointer-events': 'none' }, g);
      el('text', { x: (k.p[0] + k.q[0]) / 2, y: (k.p[1] + k.q[1]) / 2 - 1.5, 'font-size': 5, fill: '#b5172a', 'text-anchor': 'middle', 'font-weight': 900, 'pointer-events': 'none', stroke: '#fff', 'stroke-width': 0.6, 'paint-order': 'stroke' }, g).textContent = `${k.d.toFixed(1).replace('.', ',')} mm`;
    }
    this.trays.forEach((tr, ti) => {
      const left = this.types[ti].count - this.placed(ti);
      tr.cnt.textContent = left ? `Quedan ${left}` : '✔ Todo colocado'; tr.cnt.setAttribute('fill', left ? '#a0623a' : '#2f7d55');
      tr.g.style.opacity = left ? 1 : 0.3;
    });
    const nWarn = Object.keys(an.warn).length;
    if (!light) {
      const u = this.utilization();
      const goal = this.o.goal ? ` <span class="muted">(★ ${Math.round(this.o.goal[0] * 100)} % · ★ ${Math.round(this.o.goal[1] * 100)} %)</span>` : '';
      const sep = !this.state.copies.length ? '' : an.bad.size ? ' · <b style="color:#c63b3b">✖ piezas encima de otras o fuera</b>' : nWarn ? ` · <b style="color:#9a5f10">⚠ ${nWarn} pieza${nWarn > 1 ? 's' : ''} sin separación suficiente</b>` : ' · <b style="color:#2f7d55">✔ separación correcta</b>';
      this.host.querySelector('#nest-stats').innerHTML = `Colocadas <b>${this.state.copies.length}/${this.total}</b> · Aprovechamiento <b>${Math.round(u * 100)} %</b>${goal}${sep}`;
      const left = this.total - this.state.copies.length;
      this.btnCut.disabled = left > 0 || an.bad.size > 0;
      this.btnCut.title = left > 0 ? 'Coloca todas las piezas' : an.bad.size ? 'Hay piezas solapadas, fuera de la plancha o sobre la zona usada' : '';
    }
  };

  // Velocidades de la simulación (mm de recorrido por segundo de animación)
  const SIM = { cut: 40, line: 30, fillRate: 260, lineGap: 1.4, minFill: 1500, text: 1800, maxTotal: 26000 };
  let clipN = 0;

  Nest.prototype.cut = function () {
    if (this.cutting || this.dead) return;
    this.cutting = true; this.btnCut.disabled = true; this.selId = null; this.render(true);
    const ev = this.o.ev || evaluatePrep(this.level, { elements: this.types[0].elements, settings: this.o.settings });
    const per = this.copyDefects();
    const globalFatal = ev.defects.some((d) => d.sev === 'fatal');
    const s = this.o.settings;
    const ordIdx = (k) => s.order.indexOf(k);
    const jobs = [];
    const fx = this.gFx; fx.innerHTML = '';
    this.gPieces.innerHTML = '';
    const groups = {};
    const through = ev.energy.through && !ev.energy.fire;
    this.cutInfo = { groups, fatal: {}, through };
    for (const c of this.state.copies) {
      this.cutInfo.fatal[c.id] = globalFatal || per[c.id].length > 0;
      const gp = el('g', {}, fx); groups[c.id] = gp;
      const f = this.xf(c);
      for (const e of this.types[c.t].elements.filter((x) => !x.deleted && x.layer)) {
        if (e.kind === 'text') { jobs.push({ order: ordIdx(e.layer), copy: c.id, text: e, f, g: gp, t: SIM.text }); continue; }
        const o = e.layer === 'cutOut' ? ordIdx('cutOuter') : e.layer === 'cutIn' ? ordIdx('cutInner') : ordIdx(e.layer);
        if (e.layer === 'fill' && (e.closed || !e.lines)) {
          const k = ev.skewEngrave ? 2.5 : 0;
          const area = Math.abs(G.areaMP(e.mp));
          jobs.push({ order: o, copy: c.id, fillMP: G.mapMP(e.mp, (x, y) => { const q = f(x, y); return [q[0] + k, q[1] + k * 0.7]; }), g: gp, t: Math.max(SIM.minFill, (area / SIM.lineGap / SIM.fillRate) * 1000) });
          continue;
        }
        const isC = isCutLayer(e.layer);
        // qué cae por la rejilla al cerrar este trayecto
        const drops = isC && e.role !== 'outer' && ((e.kind === 'letters' && !e.bridges) || e.badCut === 'island' || e.converted || e.role === 'hole');
        const shift = (!isC && ev.skewEngrave) || (isC && e.role !== 'outer' && ev.skewInner);
        const rings = e.lines ? e.lines.map((l) => ({ r: e.closed ? l.concat([l[0]]) : l, fall: false }))
          : e.mp.flatMap((poly) => poly.map((r, ri) => ({ r, fall: drops && ((e.kind === 'letters' || e.converted) ? ri > 0 : ri === 0) })));
        for (const { r, fall } of rings) {
          let pl = r.map(([x, y]) => f(x, y));
          if (shift) pl = pl.map(([x, y]) => [x + 2.5, y + 1.8]);
          const len = G.lineLength(pl);
          jobs.push({ order: o, copy: c.id, line: pl, layer: e.layer, dup: !!e.dupOf, g: gp, len, t: (len / (isC ? SIM.cut : SIM.line)) * 1000 * (isC && s.cut ? s.cut.passes || 1 : 1),
            fall: fall && through ? pl : null, outer: isC && e.role === 'outer' && !e.dupOf });
        }
      }
    }
    jobs.sort((a, b) => a.order - b.order);
    // si el trabajo es muy largo, se acelera todo por igual
    let T = jobs.reduce((t, j) => t + j.t, 0) || 1;
    if (T > SIM.maxTotal) { const k = SIM.maxTotal / T; jobs.forEach((j) => { j.t *= k; }); T = SIM.maxTotal; }
    // la pieza sale cuando se termina el último trozo de su contorno
    const lastOuter = {};
    jobs.forEach((j, i) => { if (j.outer) lastOuter[j.copy] = i; });
    Object.entries(lastOuter).forEach(([cid, i]) => { jobs[i].release = cid; });

    const head = this.makeHead();
    if (this.led) { this.led.textContent = 'Trabajando…'; this.led.classList.add('busy'); }
    this.speed = 1;
    this.btnFast.style.display = ''; this.btnFast.textContent = '⏩ Más rápido';
    this.btnCut.style.display = 'none'; if (this.btnHint) this.btnHint.style.display = 'none';
    let simT = 0, last = performance.now();
    let idx = 0, acc = 0, current = null;
    const en = ev.energy, ee = ev.engrave || { faint: false, dark: false };
    const look = { cut: en.char ? '#1a0d05' : '#3a2210', cutW: en.char ? 0.9 : 0.35, through: en.through, eng: ee.faint ? 'rgba(106,63,27,0.25)' : ee.dark ? '#24140a' : '#6a3f1b', fill: ee.faint ? 'rgba(59,36,18,0.25)' : ee.dark ? '#1c0f06' : '#3b2412' };
    Sound.buzzStart();
    const fireAt = en.fire || (ee.fire && jobs.some((j) => !isCutLayer(j.layer))) ? 0.35 : 2;
    const finish = () => { Sound.buzzStop(); this.btnFast.style.display = 'none'; if (!this.o.auto) this.btnCut.style.display = ''; if (this.btnHint) this.btnHint.style.display = ''; this.finishCut(ev, per, groups, head); };
    const step = (now) => {
      if (this.dead) return;
      simT += (now - last) * this.speed; last = now;
      const prog = Math.min(1, simT / T);
      const target = prog * T;
      while (idx < jobs.length && acc + jobs[idx].t <= target) {
        const j = jobs[idx];
        if (!current || current.job !== j) this.drawJob(j, 1, look); else { this.updateJob(current, 1, head); this.unglow(current.node); }
        this.jobDone(j);
        acc += j.t; idx++; current = null;
      }
      if (idx < jobs.length) {
        const j = jobs[idx];
        if (!current || current.job !== j) { current = { job: j, node: this.drawJob(j, 0, look) }; this.glow(current.node); }
        this.updateJob(current, (target - acc) / j.t, head);
      }
      if (prog >= fireAt) { this.fire(); finish(); return; }
      if (prog < 1) this.raf = requestAnimationFrame(step);
      else finish();
    };
    this.raf = requestAnimationFrame(step);
  };

  // Al terminar un trayecto: caen los recortes interiores o se suelta la pieza
  Nest.prototype.jobDone = function (j) {
    const info = this.cutInfo;
    if (j.fall) {
      el('path', { d: G.pathFromLine(j.fall) + 'Z', fill: '#2f3b3b', stroke: 'none' }, j.g);
      const pth = el('path', { d: G.pathFromLine(j.fall) + 'Z', fill: this.mat.color, stroke: '#3a2210', 'stroke-width': 0.3 }, this.gFx);
      requestAnimationFrame(() => pth.classList.add('falling'));
      Sound.drop();
    }
    if (j.release && info.through) {
      const c = this.state.copies.find((x) => x.id === j.release);
      if (!c || info.fatal[c.id]) return;
      this.releaseCopy(c);
    }
  };

  Nest.prototype.releaseCopy = function (c) {
    const g = this.cutInfo.groups[c.id];
    if (g.released) return; g.released = true;
    const d = G.pathFromMP(this.pieceMP(c));
    const hole = el('path', { d, fill: '#2f3b3b', 'fill-rule': 'evenodd' });
    this.gFx.insertBefore(hole, g);
    const body = el('path', { d, fill: this.mat.color, 'fill-rule': 'evenodd', stroke: '#3a2210', 'stroke-width': 0.35 });
    g.insertBefore(body, g.firstChild);
    el('path', { d, fill: 'none', stroke: '#000', 'stroke-width': 0.6, opacity: 0.45, transform: 'translate(2.5 4)' }, g).parentNode.insertBefore(g.lastChild, body);
    g.classList.add('lift');
    Sound.snap();
  };

  Nest.prototype.drawJob = function (j, done, look) {
    if (j.text) {
      const t = el('text', { 'font-family': 'Georgia, Times New Roman, serif', 'font-style': 'italic', 'font-size': j.text.box.cell * 9, fill: look.fill, opacity: done ? 0.85 : 0 }, j.g);
      const p = j.f(j.text.box.x - j.text.box.cell * 2, j.text.box.y + j.text.box.cell * 8);
      t.setAttribute('x', p[0]); t.setAttribute('y', p[1]); t.textContent = j.text.text;
      return t;
    }
    if (j.fillMP) {
      // grabado de relleno: barrido línea a línea de arriba abajo
      const bb = G.bboxMP(j.fillMP);
      const id = 'fclip' + (++clipN);
      const cp = el('clipPath', { id }, this.svg.querySelector('defs'));
      const rect = el('rect', { x: bb.x - 1, y: bb.y - 1, width: bb.w + 2, height: done ? bb.h + 2 : 0 }, cp);
      const pth = el('path', { d: G.pathFromMP(j.fillMP), fill: look.fill, 'fill-rule': 'evenodd', opacity: 0.9, 'clip-path': `url(#${id})` }, j.g);
      pth._rect = rect; pth._bb = bb;
      return pth;
    }
    const isCut = isCutLayer(j.layer);
    const color = isCut ? (!look.through ? 'rgba(60,35,15,0.35)' : j.dup ? '#120803' : look.cut) : look.eng;
    const w = isCut ? (j.dup ? 1.1 : look.cutW) : 0.4;
    return el('path', { d: G.pathFromLine(j.line), fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-dasharray': `${j.len} ${j.len}`, 'stroke-dashoffset': done ? 0 : j.len }, j.g);
  };
  // Trazo «encendido» mientras el haz pasa por él
  Nest.prototype.glow = function (n) {
    if (!n || n.tagName !== 'path' || n._rect) return;
    n._stroke = n.getAttribute('stroke'); n.setAttribute('stroke', '#ff8a3c'); n.style.filter = 'drop-shadow(0 0 1.2px #ff5a4e)';
  };
  Nest.prototype.unglow = function (n) {
    if (!n || !n._stroke) return;
    n.setAttribute('stroke', n._stroke); n.style.filter = '';
  };
  Nest.prototype.updateJob = function (cur, part, head) {
    const j = cur.job, n = cur.node;
    part = Math.max(0, Math.min(1, part));
    if (j.line) {
      n.setAttribute('stroke-dashoffset', j.len * (1 - part));
      let d = part * j.len, i = 1;
      for (; i < j.line.length; i++) { const sl = Math.hypot(j.line[i][0] - j.line[i - 1][0], j.line[i][1] - j.line[i - 1][1]); if (d <= sl) break; d -= sl; }
      const a = j.line[Math.min(i - 1, j.line.length - 1)], b = j.line[Math.min(i, j.line.length - 1)];
      const sl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      head.setAttribute('cx', a[0] + (b[0] - a[0]) * Math.min(1, d / sl)); head.setAttribute('cy', a[1] + (b[1] - a[1]) * Math.min(1, d / sl));
    } else if (n._rect) {
      const bb = n._bb, rows = Math.max(1, bb.h / SIM.lineGap);
      const y = bb.y + bb.h * part;
      n._rect.setAttribute('height', bb.h * part + 1);
      const row = Math.floor(part * rows), frac = part * rows - row;
      head.setAttribute('cy', y);
      head.setAttribute('cx', row % 2 ? bb.x + bb.w * (1 - frac) : bb.x + bb.w * frac);
    } else {
      n.setAttribute('opacity', 0.9 * part);
      const bb = n.getBBox(); head.setAttribute('cx', bb.x + bb.width * part); head.setAttribute('cy', bb.y + bb.height * ((part * 7) % 1));
    }
  };

  Nest.prototype.fire = function () {
    Sound.fire();
    for (let i = 0; i < 14; i++) {
      const c = this.state.copies[i % this.state.copies.length]; const s = this.size(c);
      const x = c.x + Math.random() * s.w, y = c.y + Math.random() * s.h;
      el('path', { class: 'flame', d: `M${x} ${y} q-3 -5 0 -10 q3 5 0 10 z`, fill: i % 2 ? '#ff9f1c' : '#ff4d2d' }, this.gFx);
    }
  };

  // Cabezal como en la máquina real: el pórtico se mueve arriba y abajo (Y) y el carro por el pórtico (X).
  // Devuelve un objeto con setAttribute('cx'|'cy') para que el resto del código lo mueva como antes.
  Nest.prototype.makeHead = function () {
    const S = this.sheet, ink = '#3a2a1c';
    const g = el('g', { 'pointer-events': 'none' }, this.svg);
    // raíles del eje Y, a los lados de la plancha
    for (const rx of [-7.5, S.w + 4.5]) el('rect', { x: rx, y: -8, width: 3, height: S.h + 16, rx: 1.5, fill: '#f6f0e4', stroke: ink, 'stroke-width': 0.5 }, g);
    const gantry = el('g', {}, g);
    el('rect', { x: -6, y: 2.4, width: S.w + 12, height: 2.2, fill: '#000', opacity: 0.2 }, gantry);
    el('rect', { x: -6, y: -2.6, width: S.w + 12, height: 5.2, rx: 2.6, fill: '#f6f0e4', stroke: ink, 'stroke-width': 0.6 }, gantry);
    el('line', { x1: -4, y1: 0, x2: S.w + 4, y2: 0, stroke: '#c9bfae', 'stroke-width': 0.7 }, gantry);
    // patines que abrazan los raíles
    for (const px of [-9, S.w + 3]) el('rect', { x: px, y: -4.5, width: 6, height: 9, rx: 1.6, fill: '#e6d3b5', stroke: ink, 'stroke-width': 0.6 }, gantry);
    const car = el('g', {}, gantry);
    el('rect', { x: -6, y: -7, width: 12, height: 12, rx: 3, fill: '#e8603c', stroke: ink, 'stroke-width': 0.6 }, car);
    el('rect', { x: -4, y: -5.6, width: 5, height: 1.4, rx: 0.7, fill: '#fff', opacity: 0.8 }, car);
    el('circle', { r: 3.2, fill: ink }, car);
    el('circle', { r: 1.2, fill: '#ff5a4e' }, car);
    // el haz, por encima del cabezal
    const beam = el('circle', { r: 4.5, fill: 'url(#lg)', class: 'flame', style: 'mix-blend-mode: screen' }, car);
    const sparks = el('g', { stroke: '#ffd27a', 'stroke-width': 0.4, 'stroke-linecap': 'round' }, car);
    let x = 0, y = -4;
    const place = () => {
      gantry.setAttribute('transform', `translate(0 ${y})`);
      car.setAttribute('transform', `translate(${x} 0)`);
      sparks.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2, L = 3 + Math.random() * 4;
        el('line', { x1: Math.cos(a) * 1.2, y1: Math.sin(a) * 1.2, x2: Math.cos(a) * L, y2: Math.sin(a) * L }, sparks);
      }
    };
    place();
    return {
      setAttribute: (k, v) => { if (k === 'cx') x = +v; else if (k === 'cy') y = +v; place(); },
      remove: () => {
        // al terminar, se apaga el haz y el pórtico vuelve a su sitio (arriba a la izquierda)
        sparks.remove(); beam.remove();
        const x0 = x, y0 = y, t0 = performance.now();
        const back = (now) => {
          const k = Math.min(1, (now - t0) / 700), e = k * k * (3 - 2 * k);
          gantry.setAttribute('transform', `translate(0 ${y0 + (-4 - y0) * e})`); car.setAttribute('transform', `translate(${x0 + (-1 - x0) * e} 0)`);
          if (k < 1 && g.isConnected) requestAnimationFrame(back);
        };
        requestAnimationFrame(back);
      },
    };
  };

  Nest.prototype.finishCut = function (ev, per, groups, head) {
    head.remove();
    if (this.led) { this.led.textContent = 'Trabajo terminado'; this.led.classList.remove('busy'); }
    let good = 0;
    for (const c of this.state.copies) {
      const fatal = this.cutInfo.fatal[c.id];
      const g = groups[c.id];
      if (!fatal) { good++; this.releaseCopy(c); }
      else {
        const s = this.size(c);
        el('text', { x: c.x + s.w / 2, y: c.y + s.h / 2 + 3, 'font-size': 10, 'text-anchor': 'middle', fill: '#e63946', 'font-weight': 900 }, g).textContent = '✕';
      }
    }
    if (good === this.state.copies.length && !ev.defects.length) Sound.good(); else if (good) Sound.drop(); else Sound.bad();
    const nestDefects = [...new Set(Object.values(per).flat())];
    const util = this.utilization();
    this.doneT = setTimeout(() => { if (!this.dead) this.onDone({ ev, good, total: this.state.copies.length, nestDefects, util, usedHint: !!this.usedHint, leftover: this.lastLeft }); }, 1800);
  };

  window.Nest = Nest;
  window.autoElements = autoElements;
})();
