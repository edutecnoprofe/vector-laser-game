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
      : `<b>Plancha de ${this.mat.name.toLowerCase()} · ${S.w} × ${S.h} mm</b><span class="hint-line">Arrastra piezas desde la bandeja. <kbd>R</kbd> gira 90° · <kbd>Supr</kbd> devuelve a la bandeja · flechas: mover 1 mm</span>`;
    this.host.appendChild(tb);
    const wrap = document.createElement('div'); wrap.className = 'canvas-wrap';
    const trayW = this.o.auto ? 0 : 84;
    this.svg = el('svg', { class: 'canvas', viewBox: `-8 -8 ${S.w + 16 + trayW} ${S.h + 16}` });
    const defs = el('defs', {}, this.svg);
    const pat = el('pattern', { id: 'hc3', width: 6, height: 5.2, patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: 'M1.5 0 L4.5 0 L6 2.6 L4.5 5.2 L1.5 5.2 L0 2.6 Z', fill: 'none', stroke: '#4a5266', 'stroke-width': 0.3 }, pat);
    const grid = el('pattern', { id: 'g10', width: 10, height: 10, patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: 'M10 0 L0 0 0 10', fill: 'none', stroke: 'rgba(90,60,20,0.18)', 'stroke-width': 0.2 }, grid);
    const glow = el('radialGradient', { id: 'lg' }, defs);
    el('stop', { offset: 0, 'stop-color': '#fff' }, glow); el('stop', { offset: 0.3, 'stop-color': '#ff5a4e' }, glow); el('stop', { offset: 1, 'stop-color': '#ff5a4e', 'stop-opacity': 0 }, glow);
    el('rect', { x: -8, y: -8, width: S.w + 16 + trayW, height: S.h + 16, fill: '#262b38' }, this.svg);
    el('rect', { x: -8, y: -8, width: S.w + 16, height: S.h + 16, fill: 'url(#hc3)' }, this.svg);
    el('rect', { x: 0, y: 0, width: S.w, height: S.h, fill: this.mat.color }, this.svg);
    for (let i = 0; i < Math.ceil(S.h / 20); i++) el('path', { d: `M0 ${10 + i * 20} Q${S.w / 2} ${4 + i * 20 + (i % 3) * 4} ${S.w} ${14 + i * 20}`, stroke: this.mat.grain, 'stroke-width': 0.8, fill: 'none', opacity: 0.6 }, this.svg);
    el('rect', { x: 0, y: 0, width: S.w, height: S.h, fill: 'url(#g10)' }, this.svg);
    for (let x = 0; x <= S.w; x += 50) el('text', { x, y: -2, 'font-size': 3.5, fill: '#8a93a6', 'text-anchor': 'middle' }, this.svg).textContent = x;
    this.gUsed = el('g', {}, this.svg);
    this.gPieces = el('g', {}, this.svg);
    this.gFx = el('g', {}, this.svg);
    this.trays = [];
    if (!this.o.auto) {
      const tx = S.w + 12;
      el('rect', { x: tx, y: 0, width: 76, height: S.h, rx: 4, fill: '#20242f', stroke: '#3a4152', 'stroke-width': 0.5 }, this.svg);
      el('text', { x: tx + 38, y: 8, 'font-size': 5, fill: '#cfd5e3', 'text-anchor': 'middle' }, this.svg).textContent = 'Bandeja';
      const slotH = (S.h - 12) / this.types.length;
      this.types.forEach((t, ti) => {
        const top = 12 + ti * slotH;
        const sc = Math.min(60 / t.bw, (slotH - 16) / t.bh, 1.2);
        const g = el('g', { transform: `translate(${tx + 38 - (t.bw * sc) / 2} ${top}) scale(${sc})`, style: 'cursor:grab' }, this.svg);
        el('path', { d: G.pathFromMP(t.base), fill: this.mat.color, stroke: '#7a4a1e', 'stroke-width': 0.6 / sc, 'fill-rule': 'evenodd', 'data-tray': ti }, g);
        const cnt = el('text', { x: tx + 38, y: top + t.bh * sc + 7, 'font-size': 4.6, fill: '#ffd166', 'text-anchor': 'middle' }, this.svg);
        this.trays.push({ g, cnt });
      });
    }
    wrap.appendChild(this.svg); this.host.appendChild(wrap);

    const sb = document.createElement('div'); sb.className = 'statusbar';
    sb.innerHTML = '<span id="nest-stats"></span><span class="hint-line" id="nest-hint"></span><span class="spacer"></span>';
    if (this.o.backLabel) { const back = document.createElement('button'); back.textContent = this.o.backLabel; back.onclick = () => { this.destroy(); this.onDone({ back: true }); }; sb.appendChild(back); }
    this.btnCut = document.createElement('button'); this.btnCut.className = 'primary'; this.btnCut.textContent = '▶ ¡CORTAR!';
    this.btnCut.onclick = () => this.cut();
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

  Nest.prototype.blocking = function () {
    const S = this.sheet, bad = new Set();
    const mps = this.state.copies.map((c) => this.pieceMP(c));
    this.state.copies.forEach((c, i) => {
      const s = this.size(c);
      if (c.x < 0 || c.y < 0 || c.x + s.w > S.w || c.y + s.h > S.h) bad.add(c.id);
      if (this.state.used.length && G.overlapArea(mps[i], this.state.used) > 0.05) bad.add(c.id);
      for (let j = 0; j < i; j++) if (G.overlapArea(mps[i], mps[j]) > 0.05) { bad.add(c.id); bad.add(this.state.copies[j].id); }
    });
    return bad;
  };

  Nest.prototype.utilization = function () {
    if (!this.state.copies.length) return 0;
    const mps = this.state.copies.map((c) => this.pieceMP(c));
    const b = G.bboxPts(mps.flatMap((m) => m.flatMap((p) => p[0])));
    const area = mps.reduce((s, m) => s + G.areaMP(m), 0);
    const boxMP = [[[[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]]]];
    const usedIn = this.state.used.length ? G.areaMP(G.intersection(boxMP, this.state.used)) : 0;
    return area / Math.max(1, b.w * b.h - usedIn);
  };

  Nest.prototype.render = function (light) {
    const g = this.gPieces; g.innerHTML = '';
    this.gUsed.innerHTML = '';
    if (this.state.used.length) {
      el('path', { d: G.pathFromMP(this.state.used), fill: '#2a2f3d', stroke: this.mat.edge, 'stroke-width': 0.6 }, this.gUsed);
      el('path', { d: G.pathFromMP(this.state.used), fill: 'url(#hc3)' }, this.gUsed);
    }
    const bad = this.blocking();
    for (const c of this.state.copies) {
      const mp = this.pieceMP(c), sel = c.id === this.selId, isBad = bad.has(c.id);
      el('path', { d: G.pathFromMP(mp), fill: isBad ? 'rgba(230,57,70,0.45)' : 'rgba(255,255,255,0.25)', stroke: isBad ? '#e63946' : sel ? '#f4a259' : '#e63946', 'stroke-width': sel ? 0.8 : 0.45, 'fill-rule': 'evenodd', 'data-copy': c.id, style: this.o.auto ? '' : 'cursor:move' }, g);
    }
    this.trays.forEach((tr, ti) => {
      const left = this.types[ti].count - this.placed(ti);
      tr.cnt.textContent = left ? `Quedan ${left}` : '✔';
      tr.g.style.opacity = left ? 1 : 0.3;
    });
    if (!light) {
      const u = this.utilization();
      this.host.querySelector('#nest-stats').innerHTML = `Colocadas <b>${this.state.copies.length}/${this.total}</b> · Aprovechamiento de la zona ocupada <b>${Math.round(u * 100)} %</b>`;
      const left = this.total - this.state.copies.length;
      this.btnCut.disabled = left > 0 || bad.size > 0;
      this.btnCut.title = left > 0 ? 'Coloca todas las piezas' : bad.size ? 'Hay piezas solapadas, fuera de la plancha o sobre la zona usada' : '';
    }
  };

  Nest.prototype.copyDefects = function () {
    const S = this.sheet, out = {};
    const mps = this.state.copies.map((c) => this.pieceMP(c));
    this.state.copies.forEach((c, i) => {
      const s = this.size(c), d = [];
      const edge = Math.min(c.x, c.y, S.w - c.x - s.w, S.h - c.y - s.h);
      if (edge < MIN_EDGE) d.push('Pegada al borde de la plancha: el borde suele estar dañado y la pieza ha salido mordida.');
      if (this.state.used.length && G.outerDist(mps[i], this.state.used) < MIN_GAP) d.push('Demasiado cerca de la zona ya cortada: el borde se ha quemado y roto.');
      for (let j = 0; j < mps.length; j++) if (j !== i && G.outerDist(mps[i], mps[j]) < MIN_GAP) { d.push('Demasiado pegada a otra pieza: el calor ha quemado y unido los bordes.'); break; }
      out[c.id] = d;
    });
    return out;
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
          jobs.push({ order: o, copy: c.id, line: pl, layer: e.layer, dup: !!e.dupOf, g: gp, len, t: (len / (isC ? SIM.cut : SIM.line)) * 1000 * (isC ? s.cut.passes || 1 : 1),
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

    const head = el('circle', { r: 5, fill: 'url(#lg)', cx: -20, cy: -20 }, this.svg);
    this.speed = 1;
    this.btnFast.style.display = ''; this.btnFast.textContent = '⏩ Más rápido'; 
    let simT = 0, last = performance.now();
    let idx = 0, acc = 0, current = null;
    const en = ev.energy, ee = ev.engrave || { faint: false, dark: false };
    const look = { cut: en.char ? '#1a0d05' : '#3a2210', cutW: en.char ? 0.9 : 0.35, through: en.through, eng: ee.faint ? 'rgba(106,63,27,0.25)' : ee.dark ? '#24140a' : '#6a3f1b', fill: ee.faint ? 'rgba(59,36,18,0.25)' : ee.dark ? '#1c0f06' : '#3b2412' };
    Sound.buzzStart();
    const fireAt = en.fire || (ee.fire && jobs.some((j) => !isCutLayer(j.layer))) ? 0.35 : 2;
    const finish = () => { Sound.buzzStop(); this.btnFast.style.display = 'none'; this.finishCut(ev, per, groups, head); };
    const step = (now) => {
      if (this.dead) return;
      simT += (now - last) * this.speed; last = now;
      const prog = Math.min(1, simT / T);
      const target = prog * T;
      while (idx < jobs.length && acc + jobs[idx].t <= target) {
        const j = jobs[idx];
        if (!current || current.job !== j) this.drawJob(j, 1, look); else this.updateJob(current, 1, head);
        this.jobDone(j);
        acc += j.t; idx++; current = null;
      }
      if (idx < jobs.length) {
        const j = jobs[idx];
        if (!current || current.job !== j) current = { job: j, node: this.drawJob(j, 0, look) };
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
      el('path', { d: G.pathFromLine(j.fall) + 'Z', fill: '#1b1e27', stroke: 'none' }, j.g);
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
    const hole = el('path', { d, fill: '#1b1e27', 'fill-rule': 'evenodd' });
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

  Nest.prototype.finishCut = function (ev, per, groups, head) {
    head.remove();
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
    this.doneT = setTimeout(() => { if (!this.dead) this.onDone({ ev, good, total: this.state.copies.length, nestDefects, util }); }, 1800);
  };

  window.Nest = Nest;
  window.autoElements = autoElements;
})();
