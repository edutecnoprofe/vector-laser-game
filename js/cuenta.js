/* Cuenta de Google del alumno y envío de estrellas al Apps Script (nota en borrador en Classroom).
   Sin configuración (js/config.js) no hace nada y el juego funciona como siempre. */
window.Cuenta = (() => {
  const cfg = window.HYC_CONFIG || {};
  const activo = !!(cfg.GOOGLE_CLIENT_ID && cfg.APPS_SCRIPT_URL);
  const K_TAREA = 'hyc-tarea', K_SESION = 'hyc-sesion';

  // El enlace de la tarea de Classroom lleva ?t=<código>. Se recuerda en este navegador.
  const t = new URLSearchParams(location.search).get('t');
  if (t && /^[A-Za-z0-9]{6,40}$/.test(t)) localStorage.setItem(K_TAREA, t);
  const tarea = () => localStorage.getItem(K_TAREA) || '';

  let hooks = null, user = null, estado = null, timer = null, enviando = false, pendiente = false, gisListo = false;

  try {
    const s = JSON.parse(sessionStorage.getItem(K_SESION));
    if (s && s.exp * 1000 > Date.now() + 60000) user = s;
  } catch (e) { /* sin sesión */ }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const caducado = () => !user || user.exp * 1000 < Date.now() + 30000;

  function decodificar(jwt) {
    try {
      const b = atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decodeURIComponent(b.split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
    } catch (e) { return null; }
  }

  function post(body) {
    return fetch(cfg.APPS_SCRIPT_URL, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json());
  }

  function cargarGIS() {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => {
      google.accounts.id.initialize({
        client_id: cfg.GOOGLE_CLIENT_ID,
        callback: alEntrar,
        auto_select: false, // ordenadores compartidos: que cada alumno elija su cuenta
        cancel_on_tap_outside: false,
      });
      gisListo = true;
      pintar();
    };
    s.onerror = () => { estado = { tipo: 'error', txt: 'No se puede conectar con Google. Puedes jugar igual: tus estrellas se guardan en este ordenador.' }; pintar(); };
    document.head.appendChild(s);
  }

  function alEntrar(resp) {
    const p = decodificar(resp.credential);
    if (!p || !p.email) return;
    const cambio = !user || user.email !== p.email;
    user = { email: p.email.toLowerCase(), name: p.name || p.email, exp: p.exp, token: resp.credential };
    sessionStorage.setItem(K_SESION, JSON.stringify(user));
    if (cambio && hooks) hooks.onLogin(user.email);
    estado = null;
    pintar();
    traer();
  }

  function traer() {
    if (caducado()) return;
    estado = { tipo: 'info', txt: 'Recuperando tus estrellas…' }; pintar();
    post({ accion: 'mis_estrellas', token: user.token })
      .then((r) => {
        if (!r.ok) throw new Error(r.error);
        hooks.mergeStars(r.estrellas || {});
        estado = null;
        enviar(); // sube también lo que hubiera solo en este ordenador
      })
      .catch((e) => { if (!sesionRechazada(e)) estado = { tipo: 'error', txt: (e && e.message) || 'Sin conexión.' }; pintar(); });
  }

  // El script no acepta el token (caducado o no válido): se cierra la sesión y se pide entrar otra vez.
  function sesionRechazada(e) {
    const msg = (e && e.message) || '';
    if (!/sesión/i.test(msg)) return false;
    sessionStorage.removeItem(K_SESION);
    user = null;
    estado = { tipo: 'aviso', txt: msg + ' Tus estrellas no se pierden: se enviarán al volver a entrar.' };
    return true;
  }

  function avisar() {
    if (!activo) return;
    pendiente = true;
    clearTimeout(timer);
    timer = setTimeout(enviar, 1200);
  }

  function enviar() {
    if (!activo || enviando) return;
    if (!user) { pintar(); return; }
    if (caducado()) {
      estado = { tipo: 'aviso', txt: 'Tu sesión ha caducado. Vuelve a entrar con Google para enviar tu nota.' };
      pintar();
      if (gisListo) google.accounts.id.prompt();
      return;
    }
    enviando = true; pendiente = false;
    post({ accion: 'guardar', token: user.token, tarea: tarea(), estrellas: hooks.getStars() })
      .then((r) => {
        if (!r.ok) throw new Error(r.error);
        if (r.estrellas) hooks.mergeStars(r.estrellas);
        estado = mensaje(r);
        if (pendiente) { clearTimeout(timer); timer = setTimeout(enviar, 500); } // llegaron más estrellas mientras se enviaba
      })
      .catch((e) => {
        pendiente = true;
        if (sesionRechazada(e)) return;
        estado = { tipo: 'error', txt: ((e && e.message) || 'Sin conexión') + ' · Se volverá a intentar.' };
        clearTimeout(timer); timer = setTimeout(enviar, 30000);
      })
      .finally(() => { enviando = false; pintar(); });
  }

  function mensaje(r) {
    const c = String(r.classroom || '');
    const nota = typeof r.nota === 'number' ? `${String(r.nota).replace('.', ',')} / ${r.puntos}` : '';
    if (c === 'sin tarea') return { tipo: 'ok', txt: 'Estrellas guardadas en tu cuenta. Para que cuenten como nota, entra desde el enlace de la tarea de Classroom.' };
    if (c === 'no matriculado') return { tipo: 'aviso', txt: 'Estrellas guardadas, pero no estás en la clase de esta tarea. ¿Has entrado con tu cuenta del instituto y desde el enlace de tu clase?' };
    if (c.indexOf('borrador') === 0 || c.indexOf('sin cambios') === 0) return { tipo: 'ok', txt: `Nota enviada a tu profe: ${nota} (★ ${r.conseguidas} de ${r.max})` };
    return { tipo: 'aviso', txt: `Estrellas guardadas (nota ${nota}). Tu profe la pasará a Classroom.` };
  }

  function salir() {
    if (gisListo) google.accounts.id.disableAutoSelect();
    sessionStorage.removeItem(K_SESION);
    user = null; estado = null;
    if (hooks) hooks.onLogout();
    pintar();
  }

  function boton(el) {
    if (!gisListo || !el) return;
    google.accounts.id.renderButton(el, { type: 'standard', theme: 'filled_black', size: 'medium', text: 'signin_with', locale: 'es' });
  }

  function pintar() {
    if (!activo) return;
    const box = document.getElementById('cuenta');
    const pill = document.getElementById('cuenta-pill');
    const conTarea = !!tarea();
    const est = estado ? `<div class="cuenta-estado ${estado.tipo}">${esc(estado.txt)}</div>` : '';
    if (box) {
      if (user && !caducado()) {
        box.innerHTML = `<div class="cuenta-row"><span>👤 <b>${esc(user.name)}</b> <span class="muted">${esc(user.email)}</span></span>
          <button class="ghost" id="cuenta-salir">No soy yo · Salir</button></div>${est}`;
        document.getElementById('cuenta-salir').onclick = salir;
      } else {
        box.innerHTML = `<div class="cuenta-txt">${conTarea ? '<b>Entra con tu cuenta del instituto</b> para que tu nota llegue a Classroom.' : 'Entra con tu cuenta del instituto para guardar tus estrellas en cualquier ordenador.'}</div>
          <div class="cuenta-btn" id="cuenta-btn"></div>${est}`;
        boton(document.getElementById('cuenta-btn'));
      }
    }
    if (pill) {
      if (user && !caducado()) {
        const icono = !estado ? '☁️' : estado.tipo === 'ok' ? '✅' : estado.tipo === 'info' ? '⏳' : '⚠️';
        pill.innerHTML = `<span class="pill" title="${esc(estado ? estado.txt : 'Conectado como ' + user.email)}">${icono} ${esc(user.name.split(' ')[0])}</span>`;
      } else {
        pill.innerHTML = `<div id="cuenta-btn-mini"></div>`;
        boton(document.getElementById('cuenta-btn-mini'));
      }
    }
  }

  function init(h) {
    hooks = h;
    if (!activo) return;
    document.body.classList.add('con-cuenta');
    if (user) hooks.onLogin(user.email);
    pintar();
    cargarGIS();
    if (user) traer();
  }

  return { init, avisar, pintar, get activo() { return activo; }, get usuario() { return user; } };
})();
