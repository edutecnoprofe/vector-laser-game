// Retratos de los clientes (estilo A: dibujo con borde oscuro). Portrait.svg(nombre, ánimo) → SVG en texto.
// ánimo: '' (normal), 'happy' o 'sad'. Para un cliente que no está en la tabla se usa un retrato genérico.
(function () {
  const INK = '#3a2a1c';
  const SKIN = { a: '#f6c9a0', b: '#e9b48a', c: '#c98d62', d: '#8d5a3b' };
  // pelo: short | long | bun | curly | pony | cap | none ; extra: glasses | whistle | apron | beret | bow | lab | scarf | tie | pencil
  const PEOPLE = {
    'Lucía': { skin: 'a', hair: 'long', hc: '#7a3b1e', shirt: '#e07a5f', extra: 'glasses' },
    'Bar Sol': { skin: 'b', hair: 'short', hc: '#2b1d14', shirt: '#f2cc8f', extra: 'apron', beard: true },
    'Pablo': { skin: 'b', hair: 'curly', hc: '#3b2414', shirt: '#81b29a', extra: 'none' },
    'Marta': { skin: 'c', hair: 'bun', hc: '#2b1d14', shirt: '#3d5a80', extra: 'pencil' },
    'Hugo': { skin: 'a', hair: 'cap', hc: '#c9852f', shirt: '#f4a259', extra: 'none' },
    'Rosa': { skin: 'b', hair: 'bun', hc: '#b8ada0', shirt: '#2a9d8f', extra: 'scarf' },
    'Paula': { skin: 'c', hair: 'pony', hc: '#5a2e14', shirt: '#b5838d', extra: 'glasses' },
    'Nora': { skin: 'd', hair: 'curly', hc: '#1c120c', shirt: '#577590', extra: 'lab' },
    'Iván': { skin: 'b', hair: 'short', hc: '#5a3a22', shirt: '#e8603c', extra: 'whistle' },
    // retos sin cliente: la jefa del taller (diseño) y el encargado de material (encaje)
    '@design': { skin: 'c', hair: 'pony', hc: '#2b1d14', shirt: '#6c7bd0', extra: 'pencil' },
    '@nest': { skin: 'a', hair: 'cap', hc: '#7a3b1e', shirt: '#43aa8b', extra: 'apron', beard: true },
  };

  function hairBack(p) {
    const c = p.hc;
    if (p.hair === 'long') return `<path d="M17 30 Q15 50 20 56 L44 56 Q49 50 47 30 Z" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
    if (p.hair === 'pony') return `<path d="M44 22 Q56 26 52 44 Q49 36 44 34 Z" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
    if (p.hair === 'bun') return `<circle cx="32" cy="12" r="6" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
    return '';
  }
  function hairFront(p) {
    const c = p.hc;
    if (p.hair === 'curly') return `<path d="M19 28 Q16 18 23 15 Q25 9 32 11 Q39 9 41 15 Q48 18 45 28 Q42 22 38 22 Q35 19 32 21 Q28 19 26 22 Q22 22 19 28 Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    if (p.hair === 'cap') return `<path d="M18 25 Q19 13 32 13 Q45 13 46 25 Z" fill="${p.shirt}" stroke="${INK}" stroke-width="2"/><path d="M40 24 Q48 23 51 26 Q47 28 40 27 Z" fill="${p.shirt}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="13" r="1.6" fill="${INK}"/>`;
    // short, long, bun, pony: flequillo
    return `<path d="M19 27 Q20 14 32 14 Q45 14 45 27 Q40 20 33 21 Q25 20 19 27 Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  }
  function face(mood) {
    const eyes = mood === 'happy'
      ? `<path d="M25 29 Q27 26.5 29 29" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M35 29 Q37 26.5 39 29" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
      : `<circle cx="27" cy="29" r="1.8" fill="${INK}"/><circle cx="37" cy="29" r="1.8" fill="${INK}"/>`;
    const brows = mood === 'sad' ? `<path d="M24 24 L29 25.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M40 24 L35 25.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` : '';
    const mouth = mood === 'happy' ? `<path d="M26.5 34 Q32 40.5 37.5 34 Z" fill="#fff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
      : mood === 'sad' ? `<path d="M27.5 37.5 Q32 32 36.5 37.5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
      : `<path d="M27.5 34.5 Q32 37.5 36.5 34.5" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    const cheeks = mood === 'sad' ? '' : `<circle cx="23.5" cy="33" r="2.3" fill="#ef8f7a" opacity=".55"/><circle cx="40.5" cy="33" r="2.3" fill="#ef8f7a" opacity=".55"/>`;
    return eyes + brows + mouth + cheeks;
  }
  function extra(p) {
    switch (p.extra) {
      case 'glasses': return `<g fill="#ffffff55" stroke="${INK}" stroke-width="1.5"><circle cx="27" cy="29" r="4"/><circle cx="37" cy="29" r="4"/><path d="M31 29 H33"/></g>`;
      case 'whistle': return `<path d="M36 45 L46 52" stroke="${INK}" stroke-width="1.5"/><rect x="44" y="50" width="7" height="4.5" rx="2" fill="#f2a516" stroke="${INK}" stroke-width="1.5"/>`;
      case 'apron': return `<path d="M22 49 L22 64 L42 64 L42 49 Q32 52 22 49 Z" fill="#fff8ec" stroke="${INK}" stroke-width="1.8"/><path d="M22 49 L27 44 M42 49 L37 44" stroke="${INK}" stroke-width="1.5"/>`;
      case 'scarf': return `<path d="M21 45 Q32 51 43 45 L44 49 Q32 55 20 49 Z" fill="#e63946" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M38 50 L40 59 L44 58 L42 49" fill="#e63946" stroke="${INK}" stroke-width="1.6"/>`;
      case 'lab': return `<path d="M12 64 Q13 50 24 46 L32 58 L40 46 Q51 50 52 64 Z" fill="#ffffff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="46" cy="56" r="1.4" fill="${INK}"/>`;
      case 'pencil': return `<g transform="rotate(-35 48 20) translate(-3 3)"><rect x="45" y="10" width="5" height="18" fill="#f2a516" stroke="${INK}" stroke-width="1.5"/><path d="M45 28 L47.5 33 L50 28 Z" fill="#ffd9a8" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
      default: return '';
    }
  }
  let uid = 0;
  function svg(name, mood) {
    const cid = `pc-${++uid}`;
    const p = PEOPLE[name] || { skin: 'b', hair: 'short', hc: '#5a3a22', shirt: '#8a7258', extra: 'none' };
    const skin = SKIN[p.skin];
    const beard = p.beard ? `<path d="M21 31 Q22 44 32 45 Q42 44 43 31 Q40 39 32 39 Q24 39 21 31 Z" fill="${p.hc}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` : '';
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name.startsWith('@') ? 'Taller' : name}">
      <defs><clipPath id="${cid}"><circle cx="32" cy="32" r="30"/></clipPath></defs>
      <circle cx="32" cy="32" r="31" fill="#ffe3bd" stroke="${INK}" stroke-width="2"/>
      <g clip-path="url(#${cid})">
        ${hairBack(p)}
        <path d="M10 66 Q11 47 32 46 Q53 47 54 66 Z" fill="${p.shirt}" stroke="${INK}" stroke-width="2"/>
        <path d="M27 46 L32 52 L37 46" fill="${skin}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M28 40 L28 47 L36 47 L36 40 Z" fill="${skin}"/>
        <circle cx="32" cy="29" r="13" fill="${skin}" stroke="${INK}" stroke-width="2"/>
        <circle cx="19" cy="30" r="2.6" fill="${skin}" stroke="${INK}" stroke-width="1.6"/><circle cx="45" cy="30" r="2.6" fill="${skin}" stroke="${INK}" stroke-width="1.6"/>
        ${beard}${hairFront(p)}${face(mood)}${extra(p)}
      </g>
      <circle cx="32" cy="32" r="31" fill="none" stroke="${INK}" stroke-width="2"/>
    </svg>`;
  }
  window.Portrait = { svg, has: (n) => !!PEOPLE[n] };
})();
