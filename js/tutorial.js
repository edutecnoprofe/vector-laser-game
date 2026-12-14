/* Tutorial guiado: oscurece la pantalla, resalta un control y explica para qué sirve, paso a paso. */
(function () {
  let active = null;

  function rectOf(step) {
    let r = null;
    if (step.rect) r = step.rect();
    else {
      const els = (step.els ? step.els() : [step.el && step.el()]).filter(Boolean);
      if (!els.length) return null;
      els[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const rs = els.map((e) => e.getBoundingClientRect()).filter((x) => x.width || x.height);
      if (!rs.length) return null;
      const x = Math.min(...rs.map((q) => q.left)), y = Math.min(...rs.map((q) => q.top));
      r = { left: x, top: y, width: Math.max(...rs.map((q) => q.right)) - x, height: Math.max(...rs.map((q) => q.bottom)) - y };
    }
    return r;
  }

  function run(steps, onEnd) {
    stop();
    steps = steps.filter((s) => !s.when || s.when());
    if (!steps.length) return;
    const root = document.createElement('div'); root.className = 'tut';
    const hole = document.createElement('div'); hole.className = 'tut-hole';
    const bub = document.createElement('div'); bub.className = 'tut-bubble';
    root.append(hole, bub);
    document.body.appendChild(root);
    let i = 0;
    const end = () => { stop(); if (onEnd) onEnd(); };
    const show = () => {
      const st = steps[i];
      const r = rectOf(st);
      const pad = 6;
      if (r) Object.assign(hole.style, { display: 'block', left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      else Object.assign(hole.style, { display: 'block', left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px', width: '0px', height: '0px' });
      bub.innerHTML = `<div class="tut-count">${i + 1} / ${steps.length}</div><div class="tut-face">${window.Portrait ? Portrait.svg('@design', 'happy') : ''}</div><h4>${st.title}</h4><p>${st.text}</p>`;
      const bar = document.createElement('div'); bar.className = 'buttons';
      const skip = document.createElement('button'); skip.textContent = 'Saltar tutorial'; skip.onclick = end;
      const prev = document.createElement('button'); prev.textContent = '← Anterior'; prev.disabled = i === 0; prev.onclick = () => { i--; show(); };
      const next = document.createElement('button'); next.className = 'primary'; next.textContent = i === steps.length - 1 ? '¡Entendido!' : 'Siguiente →';
      next.onclick = () => { if (i === steps.length - 1) end(); else { i++; show(); } };
      bar.append(skip, prev, next); bub.appendChild(bar);
      // colocar el bocadillo junto al hueco sin salirse de la pantalla
      const bw = Math.min(360, innerWidth - 20); bub.style.width = bw + 'px';
      const bh = bub.offsetHeight, m = 14;
      const R = r || { left: innerWidth / 2, top: innerHeight / 2 - bh / 2, width: 0, height: 0 };
      let x, y;
      if (R.top + R.height + pad + m + bh < innerHeight) { y = R.top + R.height + pad + m; x = R.left; }
      else if (R.top - pad - m - bh > 0) { y = R.top - pad - m - bh; x = R.left; }
      else if (R.left - pad - m - bw > 0) { x = R.left - pad - m - bw; y = R.top; }
      else { x = R.left + R.width + pad + m; y = R.top; }
      if (!r) x = innerWidth / 2 - bw / 2;
      bub.style.left = Math.max(10, Math.min(innerWidth - bw - 10, x)) + 'px';
      bub.style.top = Math.max(10, Math.min(innerHeight - bh - 10, y)) + 'px';
      next.focus();
    };
    const key = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); end(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); if (i < steps.length - 1) { i++; show(); } else end(); }
      else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); i--; show(); }
    };
    window.addEventListener('keydown', key, true);
    const rs = () => show();
    window.addEventListener('resize', rs);
    active = { root, key, rs };
    show();
  }

  function stop() {
    if (!active) return;
    window.removeEventListener('keydown', active.key, true);
    window.removeEventListener('resize', active.rs);
    active.root.remove(); active = null;
  }

  window.Tutorial = { run, stop, get active() { return !!active; } };
})();
