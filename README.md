# Haz y Corta · Taller de diseño para láser

Juego educativo de navegador, en español, para aprender **diseño vectorial para grabado y corte láser**. Está pensado para 2º–3º de ESO y para jugar en los ordenadores del aula, con ratón y teclado.

**Jugar:** https://edutecnoprofe.github.io/vector-laser-game/

## Los minijuegos (unos 10 minutos cada uno)

| Minijuego | Se parece a | Qué se aprende | Retos |
|---|---|---|---|
| 1 · Diseño vectorial | Inkscape | Rectángulos, elipses y polígonos; Unión, Diferencia e Intersección; orden de apilado; campos X/Y/An/Al; herramienta de nodos para curvar segmentos | 8 bocetos (marco, casita, luna, hoja, corazón, cartel, flor, pez) |
| 2 · Grabar y cortar | Falcon Design | Capas por color y código (CE rojo: corte exterior, CI magenta: corte interior, GL azul: marca, GR negro: rellena); orden de las capas (primero grabar, luego cortar interiores y al final el contorno); trayectos abiertos, líneas duplicadas, texto sin convertir, islas y puentes; potencia, velocidad y pasadas de corte y de grabado; pruebas | 5 archivos de clientes |
| 3 · Aprovechar la plancha | Encaje (nesting) | Colocar y girar piezas con separación entre piezas (≥ 2 mm, se ve con un halo) y margen con el borde (≥ 3 mm). Aprovechamiento = área de piezas ÷ plancha gastada (lo que no queda en los dos retales libres más grandes, en verde; cada uno cuenta si mide al menos 15 × 15 mm). Estrellas: ★★ ≈ 85 % y ★★★ ≈ 97 % de lo que consigue la 💡 Pista. Progresión: rectángulos → tiras → círculos → triángulos → formas complejas | 7 planchas |
| Modo taller | Todo junto | Un encargo completo: diseñar → preparar → encajar → cortar, con clientes nuevos (etiquetas de mochila, adornos de abeto, marcapáginas calados, cohetes) | 4 encargos |

La primera vez que se entra en cada minijuego aparece un **tutorial guiado** que señala cada control; el botón **❓ Tutorial** lo repite. Cada reto da hasta 3 ★, y cada estrella que falta dice qué hay que tocar para conseguirla (en *Grabar y cortar*: ★ todas las piezas se pueden entregar, ★★ además sin ningún aviso, ★★★ además se corta y se graba con ajustes que ya dieron ✔ en alguna prueba; el panel «Antes de enviar» lo va marcando en vivo y el resultado dice qué parte ya se tiene aunque falte la estrella anterior). El **Cuaderno del taller** se va llenando con las reglas que el alumno *ve pasar* en la máquina: piezas que se caen, bordes quemados, texto con otra letra, cartón que arde…

## Uso en clase

- Funciona en Chrome o Edge recientes. No necesita instalación. La cuenta de Google es opcional.
- El progreso (estrellas y cuaderno) se guarda en el navegador de cada ordenador. El botón *Borrar progreso* de la portada lo reinicia.
- Se pueden asignar los minijuegos por separado: todos están disponibles desde el principio. Dentro de cada minijuego, los retos se desbloquean en orden.
- Sonido suave con botón de silencio (🔊).
- Opcional: con la conexión de Google activada (ver abajo), el alumnado entra con su cuenta del instituto, sus estrellas le siguen de un ordenador a otro y la nota llega **en borrador** a la tarea de Classroom.

## Notas en Classroom

### Cómo funciona

1. Cada tarea de Classroom lleva un enlace al juego con un código aleatorio: `…/vector-laser-game/?t=3f9a1c07b2e4`. El código no dice a qué grupo pertenece.
2. El alumno entra con **Iniciar sesión con Google**. El juego solo recibe su nombre, su email y un token firmado por Google; no pide permisos de Classroom.
3. Cada vez que consigue estrellas, el juego manda el token, el código y sus estrellas a `apps-script/Code.gs`.
4. El script, que se ejecuta **con la cuenta del profesor**:
   - comprueba el token con Google (cliente OAuth, caducidad, email verificado y, si se configura, el dominio del centro);
   - busca el código en la pestaña *Tareas* de la hoja y obtiene el curso y la tarea;
   - guarda las estrellas en la pestaña *Progreso* (se queda con la mejor de cada reto);
   - calcula la nota (estrellas de los minijuegos de la tarea ÷ máximo × puntos) y la pone como **borrador** (`draftGrade`) en la entrega del alumno, que se busca por su email. Si el alumno no está matriculado en ese curso, no se pone nota.
5. El profesor revisa la nota en Classroom y la devuelve.

Las estrellas las calcula el navegador: un alumno con conocimientos podría enviar estrellas falsas. Por eso la nota va en borrador. En un ordenador compartido, cada cuenta tiene su propio progreso guardado; las estrellas jugadas sin iniciar sesión se ofrecen al primer alumno que entre.

### Puesta en marcha (una vez)

1. Crea una hoja de cálculo de Google con la cuenta del instituto. **Extensiones → Apps Script**.
2. Pega `apps-script/Code.gs`. En ⚙️ *Configuración del proyecto* marca **Mostrar el archivo de manifiesto «appsscript.json»** y pega `apps-script/appsscript.json`.
3. En ⚙️ *Configuración del proyecto → Proyecto de Google Cloud*, **Cambiar proyecto** a `884696239332`. Es el mismo proyecto que crea tareas desde otras herramientas: así el script puede poner nota en esas tareas (Classroom solo deja calificar al proyecto que creó la tarea).
4. Ejecuta la función `instalar` y acepta los permisos. En el registro aparece la `CLAVE_ADMIN`: guárdala fuera del repositorio.
5. Opcional: en *Propiedades del script*, añade `DOMINIO` con el dominio del centro (por ejemplo `miinstituto.es`) para rechazar cuentas personales.
6. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: **Yo**. Acceso: **Cualquier usuario**. Copia la URL que termina en `/exec`.
7. Pon esa URL en `js/config.js` (`APPS_SCRIPT_URL`) y publica el juego.

Cada vez que cambies `Code.gs`: *Implementar → Gestionar implementaciones → Editar → Nueva versión*, para conservar la misma URL.

### Acciones del profesor

Se envían por POST a la URL del script, con un cuerpo JSON que incluye `"clave": "<CLAVE_ADMIN>"`:

| `accion` | Para qué | Campos |
|---|---|---|
| `admin_cursos` | Lista tus cursos activos con su `courseId` | — |
| `admin_crear_tarea` | Crea la tarea en Classroom con el enlace ya puesto (como borrador si no pones `publicar`) | `courseId`, `grupo`, `titulo`, `descripcion`, `puntos` (10), `minijuegos` (`todos` o `design,prep,nest,full`), `publicar` |
| `admin_registrar` | Da un código para una tarea creada con otra herramienta del mismo proyecto de Google Cloud | `courseId`, `grupo`, `courseWorkId` (opcional), `puntos`, `minijuegos` |
| `admin_vincular` | Asocia el `courseWorkId` a un código, o cierra la tarea (`activa: false`) | `codigo`, `courseWorkId`, `activa` |
| `admin_tareas` | Lista los códigos y sus enlaces | — |
| `admin_reintentar` | Vuelve a intentar las notas que no se pudieron poner | — |

Ejemplo:

```bash
curl -sL "$URL_EXEC" -H "Content-Type: text/plain" \
  -d '{"accion":"admin_crear_tarea","clave":"…","courseId":"123456789","grupo":"2B","puntos":10,"minijuegos":"todos"}'
```

Desde la hoja también hay un menú **Haz y Corta → Reintentar notas pendientes**.

## Simplificaciones que conviene comentar en clase

- **Potencia y velocidad:** los números son del juego, no de una máquina concreta. La relación sí es real: la energía es la potencia dividida por la velocidad, multiplicada por las pasadas. Compárala con la tabla de materiales de vuestra Falcon y haced siempre una prueba de corte.
- **Curvas:** en el juego se curva un segmento arrastrando su punto medio (curva cuadrática). Inkscape usa curvas cúbicas, con dos tiradores por segmento.
- **Booleanas:** después de una operación booleana, las curvas se convierten en polígonos con muchos nodos.
- **Orden de las capas:** en el juego se elige como una lista. En el software real, consultad cómo ordena las capas vuestra versión de Falcon Design.
- **Sin archivos reales:** el juego no exporta archivos SVG. Sirve para practicar las decisiones; después se trabaja en Inkscape y Falcon Design.

## Técnica

HTML, CSS y JavaScript sin dependencias de servidor. Las operaciones booleanas usan [polygon-clipping](https://github.com/mfogel/polygon-clipping) (licencia MIT, en `lib/`). El juego se hizo con el sistema [Game-Anything](https://github.com/HKUDS/Game-Anything). Las notas de diseño están en [`docs/diseno.md`](docs/diseno.md).

## Aspecto visual

La guía de estilo está en `docs/estilo.md`. La paleta está en `docs/paleta.json`. Las capas no dependen solo del color: cada una lleva también un código (CE, CI, GL, GR), y el corte interior se dibuja discontinuo.
