/* Geometría: nodos con curvas cuadráticas, aplanado, booleanas, áreas y distancias. Unidades: mm. */
(function () {
  const PC = window.polygonClipping;
  let nextId = 1;
  const G = {};

  G.uid = () => 'o' + (nextId++);

  // Un "ring" es una lista de nodos {x,y,c} donde c es el punto de control (Bézier cuadrática)
  // del segmento que va desde este nodo al siguiente, o null si el segmento es recto.
  G.node = (x, y, c) => ({ x, y, c: c || null });

  G.rect = (x, y, w, h) => [[[G.node(x, y), G.node(x + w, y), G.node(x + w, y + h), G.node(x, y + h)]]];

  G.ellipse = (cx, cy, rx, ry) => {
    const ring = [];
    const n = 8, k = 1 / Math.cos(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, m = ((i + 0.5) / n) * Math.PI * 2;
      ring.push(G.node(cx + rx * Math.cos(a), cy + ry * Math.sin(a), { x: cx + rx * k * Math.cos(m), y: cy + ry * k * Math.sin(m) }));
    }
    return [[ring]];
  };

  G.polygon = (cx, cy, r, sides, rot = -Math.PI / 2) => {
    const ring = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      ring.push(G.node(cx + r * Math.cos(a), cy + r * Math.sin(a)));
    }
    return [[ring]];
  };

  G.star = (cx, cy, r, points, ratio = 0.45) => {
    const ring = [];
    for (let i = 0; i < points * 2; i++) {
      const a = -Math.PI / 2 + (i / (points * 2)) * Math.PI * 2;
      const rr = i % 2 ? r * ratio : r;
      ring.push(G.node(cx + rr * Math.cos(a), cy + rr * Math.sin(a)));
    }
    return [[ring]];
  };

  // polys: [ polygon: [ ring: [node] ] ]
  G.flattenRing = (ring, closed = true, steps = 8) => {
    const out = [];
    const n = ring.length;
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      out.push([a.x, a.y]);
      if (a.c) {
        for (let s = 1; s < steps; s++) {
          const t = s / steps, u = 1 - t;
          out.push([u * u * a.x + 2 * u * t * a.c.x + t * t * b.x, u * u * a.y + 2 * u * t * a.c.y + t * t * b.y]);
        }
      }
    }
    if (!closed) out.push([ring[n - 1].x, ring[n - 1].y]);
    return out;
  };

  // A coordenadas de polygon-clipping (MultiPolygon, anillos cerrados)
  G.toMP = (polys) => polys.map((poly) => poly.map((ring) => {
    const f = G.flattenRing(ring);
    f.push([f[0][0], f[0][1]]);
    return f;
  }));

  G.fromMP = (mp) => mp.map((poly) => poly.map((ring) => {
    const pts = ring.slice(0, -1);
    return G.simplify(pts).map(([x, y]) => G.node(x, y));
  }));

  // quita puntos casi colineales o repetidos para que los nodos sean manejables
  G.simplify = (pts, tol = 0.02) => {
    if (pts.length < 4) return pts;
    let out = pts.slice();
    let changed = true;
    while (changed && out.length > 3) {
      changed = false;
      for (let i = 0; i < out.length && out.length > 3; i++) {
        const a = out[(i - 1 + out.length) % out.length], b = out[i], c = out[(i + 1) % out.length];
        const cross = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
        const d = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05 || (d > 0 && cross / d < tol)) {
          out.splice(i, 1); changed = true; i--;
        }
      }
    }
    return out;
  };

  G.ringArea = (r) => {
    let s = 0;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };

  G.areaMP = (mp) => mp.reduce((sum, poly) => sum + poly.reduce((s, ring, i) => s + (i === 0 ? 1 : -1) * Math.abs(G.ringArea(ring)), 0), 0);

  const safe = (fn, fallback) => { try { return fn(); } catch (e) { console.warn(e); return fallback; } };
  G.union = (...mps) => mps.length ? safe(() => PC.union(...mps), mps[0]) : [];
  G.difference = (a, ...b) => safe(() => PC.difference(a, ...b), a);
  G.intersection = (...mps) => safe(() => PC.intersection(...mps), []);
  G.xor = (...mps) => safe(() => PC.xor(...mps), mps[0]);

  // IoU rasterizado (robusto ante formas casi idénticas, donde las booleanas pueden fallar)
  let rc = null;
  G.iou = (a, b, px = 3) => {
    const bb = G.bboxMP(a.concat(b));
    const W = Math.ceil(bb.w * px) + 4, H = Math.ceil(bb.h * px) + 4;
    if (!rc) rc = document.createElement('canvas');
    rc.width = W; rc.height = H;
    const ctx = rc.getContext('2d', { willReadFrequently: true });
    const draw = (mp, color) => {
      ctx.beginPath();
      for (const poly of mp) for (const ring of poly) ring.forEach(([x, y], i) => { const X = (x - bb.x) * px + 2, Y = (y - bb.y) * px + 2; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
      ctx.fillStyle = color; ctx.fill('evenodd');
    };
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    draw(a, 'rgb(255,0,0)'); draw(b, 'rgb(0,255,0)');
    const d = ctx.getImageData(0, 0, W, H).data;
    let inter = 0, uni = 0;
    for (let i = 0; i < d.length; i += 4) { const r = d[i] > 127, g = d[i + 1] > 127; if (r || g) uni++; if (r && g) inter++; }
    return uni ? inter / uni : 0;
  };
  // Área de solape; si la operación falla (formas coincidentes), se considera solapado
  G.overlapArea = (a, b) => { try { return G.areaMP(PC.intersection(a, b)); } catch (e) { return Infinity; } };

  G.bboxPts = (pts) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  G.bboxMP = (mp) => G.bboxPts(mp.flat(2).length ? mp.flatMap((p) => p.flat()) : [[0, 0]]);
  G.bboxPolys = (polys) => {
    const pts = [];
    for (const poly of polys) for (const ring of poly) for (const n of ring) { pts.push([n.x, n.y]); if (n.c) pts.push([n.c.x, n.c.y]); }
    return G.bboxPts(pts);
  };

  G.mapPolys = (polys, f) => polys.map((poly) => poly.map((ring) => ring.map((n) => {
    const p = f(n.x, n.y);
    const c = n.c ? f(n.c.x, n.c.y) : null;
    return G.node(p[0], p[1], c ? { x: c[0], y: c[1] } : null);
  })));
  G.mapMP = (mp, f) => mp.map((poly) => poly.map((ring) => ring.map(([x, y]) => f(x, y))));
  G.mapLines = (lines, f) => lines.map((l) => l.map(([x, y]) => f(x, y)));

  G.rotateFn = (cx, cy, deg) => {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  };

  G.countNodes = (polys) => polys.reduce((s, p) => s + p.reduce((t, r) => t + r.length, 0), 0);

  // Ruta SVG de nodos (con curvas)
  G.pathFromPolys = (polys) => polys.map((poly) => poly.map((ring) => G.pathFromRing(ring, true)).join(' ')).join(' ');
  G.pathFromRing = (ring, closed) => {
    let d = `M${ring[0].x.toFixed(2)},${ring[0].y.toFixed(2)}`;
    const n = ring.length, segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      d += a.c ? ` Q${a.c.x.toFixed(2)},${a.c.y.toFixed(2)} ${b.x.toFixed(2)},${b.y.toFixed(2)}` : ` L${b.x.toFixed(2)},${b.y.toFixed(2)}`;
    }
    return closed ? d + ' Z' : d;
  };
  G.pathFromMP = (mp) => mp.map((poly) => poly.map((ring) => 'M' + ring.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' L') + ' Z').join(' ')).join(' ');
  G.pathFromLine = (line) => 'M' + line.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' L');

  // Distancia mínima entre segmentos de dos conjuntos de anillos (solo contornos exteriores)
  const segDist = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = dx * dx + dy * dy;
    let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  };
  G.ringDist = (r1, r2) => {
    let m = Infinity;
    for (const p of r1) for (let i = 0; i < r2.length - 1; i++) m = Math.min(m, segDist(p, r2[i], r2[i + 1]));
    for (const p of r2) for (let i = 0; i < r1.length - 1; i++) m = Math.min(m, segDist(p, r1[i], r1[i + 1]));
    return m;
  };
  // Par de puntos más cercanos entre los contornos exteriores de dos formas
  G.closestOuter = (mpA, mpB) => {
    let best = { d: Infinity, p: null, q: null };
    const near = (p, a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
      let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
      return [a[0] + t * dx, a[1] + t * dy];
    };
    const test = (r1, r2, swap) => {
      for (const p of r1) for (let i = 0; i < r2.length - 1; i++) {
        const q = near(p, r2[i], r2[i + 1]), d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d < best.d) best = swap ? { d, p: q, q: p } : { d, p, q };
      }
    };
    for (const pa of mpA) for (const pb of mpB) { test(pa[0], pb[0], false); test(pb[0], pa[0], true); }
    return best;
  };
  G.outerDist = (mpA, mpB) => {
    let m = Infinity;
    for (const pa of mpA) for (const pb of mpB) m = Math.min(m, G.ringDist(pa[0], pb[0]));
    return m;
  };

  G.lineLength = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
  G.mpPerimeter = (mp) => mp.reduce((s, poly) => s + poly.reduce((t, r) => t + G.lineLength(r), 0), 0);

  // Anchura mínima aproximada de un polígono: 2 * área / perímetro (para tiras finas)
  G.thinness = (mp) => { const p = G.mpPerimeter(mp); return p ? (2 * G.areaMP(mp)) / p : 0; };

  window.G = G;
})();
