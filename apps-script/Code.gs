/**
 * Haz y Corta · Backend en Google Apps Script
 * ===========================================
 * Recibe las estrellas del juego, las guarda en la hoja vinculada y pone la
 * nota en BORRADOR (draftGrade) en la tarea de Classroom. El profesorado
 * revisa y devuelve la nota desde Classroom.
 *
 * Seguridad
 *  - El alumno se identifica con el token de Google (ID token) del botón
 *    «Iniciar sesión con Google». El script lo comprueba con Google
 *    (tokeninfo): emisor, cliente OAuth, caducidad, email verificado y,
 *    si se configura, el dominio del centro.
 *  - El enlace de la tarea lleva un código aleatorio (?t=...). Solo los
 *    códigos de la pestaña «Tareas» valen, y además el alumno tiene que
 *    estar matriculado en ese curso de Classroom.
 *  - Las acciones de profesor (crear tarea, registrar, listar...) piden la
 *    CLAVE_ADMIN, guardada en las Propiedades del script. Nunca en el repo.
 *  - Las estrellas las calcula el navegador: un alumno con conocimientos
 *    podría falsearlas. Por eso la nota va en borrador y se revisa.
 *
 * Puesta en marcha: ver README.md del juego, sección «Notas en Classroom».
 */

// ── Configuración ──────────────────────────────────────────────────────────
// IDs de cliente OAuth aceptados (no son secretos). Se pueden añadir más en
// la propiedad del script CLIENT_IDS, separados por comas.
const CLIENT_IDS_POR_DEFECTO = [
  '884696239332-71uou3nk3hec8r2sj75hdnh40oibsmle.apps.googleusercontent.com',
];
const JUEGO_URL = 'https://edutecnoprofe.github.io/vector-laser-game/';

// Retos del juego por minijuego (ids de js/levels.js y js/main.js).
const RETOS = {
  design: ['d-marco', 'd-casa', 'd-luna', 'd-hoja', 'd-corazon', 'd-cartel', 'd-flor', 'd-pez'],
  prep: ['p-llavero', 'p-medalla', 'p-posavasos', 'p-cartel', 'p-peces'],
  nest: ['n-rect', 'n-tiras', 'n-discos', 'n-banderines', 'n-casas', 'n-mezcla', 'n-gran'],
  // Modo taller: los ids son los de los huecos; ahora son etiquetas, abetos, marcapáginas y cohetes.
  full: ['llavero', 'posavasos', 'cartel', 'peces'],
};
const TODOS_LOS_RETOS = [].concat(RETOS.design, RETOS.prep, RETOS.nest, RETOS.full);

const HOJA_TAREAS = 'Tareas';
const HOJA_PROGRESO = 'Progreso';
const HOJA_REGISTRO = 'Registro';
const CAB_TAREAS = ['Código', 'Grupo', 'courseId', 'courseWorkId', 'Puntos', 'Minijuegos', 'Activa', 'Creada', 'Título'];
const CAB_PROGRESO = ['Actualizado', 'Nombre', 'Email', 'Grupo', 'Código', '★', '★ máx', 'Nota', 'Classroom', 'Estrellas (JSON)'];
const CAB_REGISTRO = ['Fecha', 'Email', 'Código', 'Acción', 'Resultado'];

// ── Entrada ────────────────────────────────────────────────────────────────
function doGet() {
  return _json({ ok: true, mensaje: 'Haz y Corta: backend activo.' });
}

function doPost(e) {
  let p;
  try {
    p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return _json({ ok: false, error: 'Petición no válida.' });
  }
  try {
    switch (p.accion) {
      case 'guardar': return _json(_guardar(p));
      case 'mis_estrellas': return _json(_misEstrellas(p));
      case 'admin_cursos': _admin(p); return _json(_adminCursos());
      case 'admin_crear_tarea': _admin(p); return _json(_adminCrearTarea(p));
      case 'admin_registrar': _admin(p); return _json(_adminRegistrar(p));
      case 'admin_vincular': _admin(p); return _json(_adminVincular(p));
      case 'admin_tareas': _admin(p); return _json(_adminTareas());
      case 'admin_reintentar': _admin(p); return _json(reintentarPendientes());
      default: return _json({ ok: false, error: 'Acción desconocida.' });
    }
  } catch (err) {
    return _json({ ok: false, error: String(err && err.message || err) });
  }
}

// ── Alumnado ───────────────────────────────────────────────────────────────
function _guardar(p) {
  const user = _verificarToken(p.token);
  const codigo = _limpiarCodigo(p.tarea);
  const recibidas = _limpiarEstrellas(p.estrellas);

  let tarea = null;
  if (codigo) {
    tarea = _buscarTarea(codigo);
    if (!tarea) {
      _registrar(user.email, codigo, 'guardar', 'código desconocido');
      return { ok: false, error: 'El enlace de la tarea no es válido. Entra desde la tarea de Classroom.' };
    }
    if (!tarea.activa) return { ok: false, error: 'Esta tarea ya está cerrada.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let fila, estrellas;
  try {
    const hoja = _hoja(HOJA_PROGRESO, CAB_PROGRESO);
    fila = _buscarFilaProgreso(hoja, user.email, codigo);
    const previas = fila ? _parse(hoja.getRange(fila, 10).getValue()) : {};
    estrellas = _fusionar(previas, recibidas);

    const calc = _calcularNota(estrellas, tarea);
    const valores = [new Date(), user.name, user.email, tarea ? tarea.grupo : '(sin tarea)', codigo,
      calc.estrellas, calc.max, tarea ? calc.nota : '', tarea ? 'pendiente' : '', JSON.stringify(estrellas)];
    if (fila) hoja.getRange(fila, 1, 1, valores.length).setValues([valores]);
    else { hoja.appendRow(valores); fila = hoja.getLastRow(); }
  } finally {
    lock.releaseLock();
  }

  if (!tarea) return { ok: true, classroom: 'sin tarea', estrellas: estrellas };

  const calc = _calcularNota(estrellas, tarea);
  const estado = _ponerNota(tarea, user.email, calc.nota);
  _hoja(HOJA_PROGRESO, CAB_PROGRESO).getRange(fila, 9).setValue(estado);
  return {
    ok: true, classroom: estado, nota: calc.nota, puntos: tarea.puntos,
    conseguidas: calc.estrellas, max: calc.max, estrellas: estrellas,
  };
}

function _misEstrellas(p) {
  const user = _verificarToken(p.token);
  const hoja = _hoja(HOJA_PROGRESO, CAB_PROGRESO);
  const datos = hoja.getDataRange().getValues().slice(1);
  let estrellas = {};
  const email = user.email.toLowerCase();
  datos.forEach((r) => {
    if (String(r[2]).toLowerCase() === email) estrellas = _fusionar(estrellas, _parse(r[9]));
  });
  return { ok: true, nombre: user.name, estrellas: estrellas };
}

// ── Classroom ──────────────────────────────────────────────────────────────
function _ponerNota(tarea, email, nota) {
  if (!tarea.courseWorkId) return 'tarea sin vincular';
  try {
    const res = Classroom.Courses.CourseWork.StudentSubmissions.list(
      tarea.courseId, tarea.courseWorkId, { userId: email });
    const sub = res.studentSubmissions && res.studentSubmissions[0];
    if (!sub) return 'no matriculado';
    const actual = typeof sub.draftGrade === 'number' ? sub.draftGrade
      : typeof sub.assignedGrade === 'number' ? sub.assignedGrade : -1;
    if (nota <= actual) return 'sin cambios (' + actual + ')';
    Classroom.Courses.CourseWork.StudentSubmissions.patch(
      { draftGrade: nota }, tarea.courseId, tarea.courseWorkId, sub.id, { updateMask: 'draftGrade' });
    return 'borrador ' + nota;
  } catch (err) {
    _registrar(email, tarea.codigo, 'classroom', String(err.message || err));
    return 'error: ' + String(err.message || err).slice(0, 120);
  }
}

/** Vuelve a intentar las notas que se quedaron en «pendiente» o «error». */
function reintentarPendientes() {
  const hoja = _hoja(HOJA_PROGRESO, CAB_PROGRESO);
  const datos = hoja.getDataRange().getValues();
  let hechas = 0;
  for (let i = 1; i < datos.length; i++) {
    const r = datos[i];
    const estado = String(r[8]);
    if (!r[4] || !(estado === 'pendiente' || estado.indexOf('error') === 0 || estado === 'tarea sin vincular')) continue;
    const tarea = _buscarTarea(r[4]);
    if (!tarea || !tarea.activa) continue;
    const calc = _calcularNota(_parse(r[9]), tarea);
    hoja.getRange(i + 1, 8, 1, 2).setValues([[calc.nota, _ponerNota(tarea, String(r[2]), calc.nota)]]);
    hechas++;
  }
  return { ok: true, revisadas: hechas };
}

// ── Profesorado ────────────────────────────────────────────────────────────
function _adminCursos() {
  const res = Classroom.Courses.list({ teacherId: 'me', courseStates: ['ACTIVE'], pageSize: 100 });
  return { ok: true, cursos: (res.courses || []).map((c) => ({ id: c.id, nombre: c.name, seccion: c.section || '' })) };
}

/** Crea la tarea en Classroom con el enlace ya puesto. Por defecto, como borrador. */
function _adminCrearTarea(p) {
  if (!p.courseId || !p.grupo) throw new Error('Faltan courseId y grupo.');
  const codigo = _nuevoCodigo();
  const puntos = Number(p.puntos) || 10;
  const mini = _limpiarMinijuegos(p.minijuegos);
  const enlace = JUEGO_URL + '?t=' + codigo;
  const cw = Classroom.Courses.CourseWork.create({
    title: p.titulo || 'Haz y Corta · Taller de diseño para láser',
    description: (p.descripcion ? p.descripcion + '\n\n' : '') +
      'Entra en el juego desde este enlace e inicia sesión con tu cuenta del instituto. ' +
      'Tu nota se calcula con las estrellas que consigas' +
      (mini === 'todos' ? '' : ' en: ' + mini) + '.',
    materials: [{ link: { url: enlace, title: 'Haz y Corta' } }],
    workType: 'ASSIGNMENT',
    state: p.publicar ? 'PUBLISHED' : 'DRAFT',
    maxPoints: puntos,
  }, String(p.courseId));
  _hoja(HOJA_TAREAS, CAB_TAREAS).appendRow(
    [codigo, p.grupo, String(p.courseId), cw.id, puntos, mini, true, new Date(), cw.title]);
  return { ok: true, codigo: codigo, enlace: enlace, courseWorkId: cw.id, estado: cw.state, classroom: cw.alternateLink };
}

/** Registra una tarea creada por otra herramienta del MISMO proyecto de Google Cloud. */
function _adminRegistrar(p) {
  if (!p.courseId || !p.grupo) throw new Error('Faltan courseId y grupo.');
  const codigo = _nuevoCodigo();
  _hoja(HOJA_TAREAS, CAB_TAREAS).appendRow([codigo, p.grupo, String(p.courseId), p.courseWorkId ? String(p.courseWorkId) : '',
    Number(p.puntos) || 10, _limpiarMinijuegos(p.minijuegos), true, new Date(), p.titulo || '']);
  return { ok: true, codigo: codigo, enlace: JUEGO_URL + '?t=' + codigo };
}

function _adminVincular(p) {
  const codigo = _limpiarCodigo(p.codigo);
  const hoja = _hoja(HOJA_TAREAS, CAB_TAREAS);
  const datos = hoja.getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) {
    if (datos[i][0] === codigo) {
      if (p.courseWorkId) hoja.getRange(i + 1, 4).setValue(String(p.courseWorkId));
      if (p.activa !== undefined) hoja.getRange(i + 1, 7).setValue(!!p.activa);
      return { ok: true };
    }
  }
  throw new Error('Código no encontrado.');
}

function _adminTareas() {
  const datos = _hoja(HOJA_TAREAS, CAB_TAREAS).getDataRange().getValues().slice(1);
  return { ok: true, tareas: datos.map((r) => ({
    codigo: r[0], grupo: r[1], courseId: String(r[2]), courseWorkId: String(r[3]), puntos: r[4],
    minijuegos: r[5], activa: r[6], enlace: JUEGO_URL + '?t=' + r[0], titulo: r[8] })) };
}

function _admin(p) {
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE_ADMIN');
  if (!clave) throw new Error('Falta CLAVE_ADMIN: ejecuta instalar() en el editor.');
  if (!p.clave || p.clave !== clave) {
    Utilities.sleep(1000);
    throw new Error('Clave de profesor incorrecta.');
  }
}

// ── Instalación (ejecutar UNA vez desde el editor) ─────────────────────────
function instalar() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('CLAVE_ADMIN')) {
    props.setProperty('CLAVE_ADMIN', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8));
  }
  _hoja(HOJA_TAREAS, CAB_TAREAS);
  _hoja(HOJA_PROGRESO, CAB_PROGRESO);
  _hoja(HOJA_REGISTRO, CAB_REGISTRO);
  // Pide los permisos de Classroom ahora, para que el primer alumno no falle.
  Classroom.Courses.list({ teacherId: 'me', pageSize: 1 });
  Logger.log('Listo. CLAVE_ADMIN = ' + props.getProperty('CLAVE_ADMIN'));
  Logger.log('Dominio del centro (opcional): crea la propiedad DOMINIO, p. ej. miinstituto.es');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Haz y Corta')
    .addItem('Reintentar notas pendientes', 'reintentarPendientes')
    .addToUi();
}

// ── Token de Google ────────────────────────────────────────────────────────
function _verificarToken(token) {
  if (!token || typeof token !== 'string' || token.length > 4096) throw new Error('Inicia sesión con Google.');
  const cache = CacheService.getScriptCache();
  const clave = 'tk' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  const guardado = cache.get(clave);
  if (guardado) return JSON.parse(guardado);

  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
    { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Tu sesión ha caducado: vuelve a entrar con Google.');
  const t = JSON.parse(r.getContentText());

  const props = PropertiesService.getScriptProperties();
  const extra = (props.getProperty('CLIENT_IDS') || '').split(',').map((s) => s.trim()).filter(String);
  const clientes = CLIENT_IDS_POR_DEFECTO.concat(extra);
  if (clientes.indexOf(t.aud) < 0) throw new Error('Token de otra aplicación.');
  if (t.iss !== 'accounts.google.com' && t.iss !== 'https://accounts.google.com') throw new Error('Token no válido.');
  if (String(t.email_verified) !== 'true') throw new Error('Cuenta sin email verificado.');
  if (Number(t.exp) * 1000 < Date.now()) throw new Error('Tu sesión ha caducado: vuelve a entrar con Google.');
  const dominio = props.getProperty('DOMINIO');
  if (dominio && t.hd !== dominio) throw new Error('Entra con tu cuenta del instituto (@' + dominio + ').');

  const user = { email: String(t.email).toLowerCase(), name: t.name || t.email, sub: t.sub };
  const quedan = Math.max(1, Math.min(600, Number(t.exp) - Math.floor(Date.now() / 1000)));
  cache.put(clave, JSON.stringify(user), quedan);
  return user;
}

// ── Utilidades ─────────────────────────────────────────────────────────────
function _calcularNota(estrellas, tarea) {
  const mini = tarea ? tarea.minijuegos : 'todos';
  const ids = mini === 'todos' ? TODOS_LOS_RETOS
    : [].concat.apply([], mini.split(',').map((m) => RETOS[m] || []));
  const max = ids.length * 3;
  const n = ids.reduce((a, id) => a + (estrellas[id] || 0), 0);
  const puntos = tarea ? tarea.puntos : 10;
  return { estrellas: n, max: max, nota: max ? Math.round(n / max * puntos * 10) / 10 : 0 };
}

function _limpiarEstrellas(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  TODOS_LOS_RETOS.forEach((id) => {
    const v = Math.floor(Number(obj[id]));
    if (v >= 0 && v <= 3) out[id] = v;
  });
  return out;
}

function _fusionar(a, b) {
  const out = {};
  TODOS_LOS_RETOS.forEach((id) => {
    const v = Math.max(a[id] === undefined ? -1 : a[id], b[id] === undefined ? -1 : b[id]);
    if (v >= 0) out[id] = v;
  });
  return out;
}

function _limpiarMinijuegos(m) {
  if (!m || m === 'todos') return 'todos';
  const lista = String(m).split(',').map((s) => s.trim()).filter((s) => RETOS[s]);
  return lista.length ? lista.join(',') : 'todos';
}

function _limpiarCodigo(c) {
  const s = String(c || '');
  return /^[A-Za-z0-9]{6,40}$/.test(s) ? s : '';
}

function _nuevoCodigo() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

function _buscarTarea(codigo) {
  if (!codigo) return null;
  const datos = _hoja(HOJA_TAREAS, CAB_TAREAS).getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) {
    const r = datos[i];
    if (r[0] === codigo) {
      return { codigo: r[0], grupo: r[1], courseId: String(r[2]), courseWorkId: String(r[3] || ''),
        puntos: Number(r[4]) || 10, minijuegos: _limpiarMinijuegos(r[5]), activa: r[6] !== false };
    }
  }
  return null;
}

function _buscarFilaProgreso(hoja, email, codigo) {
  const datos = hoja.getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) {
    if (String(datos[i][2]).toLowerCase() === email && String(datos[i][4]) === codigo) return i + 1;
  }
  return 0;
}

function _registrar(email, codigo, accion, resultado) {
  try { _hoja(HOJA_REGISTRO, CAB_REGISTRO).appendRow([new Date(), email, codigo, accion, resultado]); } catch (e) {}
}

function _hoja(nombre, cabecera) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) {
    h = ss.insertSheet(nombre);
    h.appendRow(cabecera);
    h.getRange(1, 1, 1, cabecera.length).setFontWeight('bold').setBackground('#f4a259');
    h.setFrozenRows(1);
  }
  return h;
}

function _parse(s) {
  try { return JSON.parse(s) || {}; } catch (e) { return {}; }
}

function _json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
