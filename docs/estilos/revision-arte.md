# Revisión de arte y UX · Haz y Corta (estilo A)

Revisión independiente del commit `4f7e111` («Estilo A taller cálido ilustrado»). He jugado a 1280×800 en el navegador integrado: portada, tablero, diseño (reto suelto y modo taller), preparar, encaje con bandeja y retales, corte con el cabezal en marcha, diálogo de resultado, tutorial y pausa. He comparado con `docs/estilos/muestra-a.jpg` y `docs/estilo.md`, y he medido los contrastes con un script en la consola (fórmula WCAG 2.1).

**Impresión general.** El cambio de tema funciona: papel crema, tarjetas con canto, máquina verde agua con cama de panal y retratos con encanto. La pantalla de preparar es la que más se parece a la muestra. Quedan cuatro problemas de fondo:

- El naranja de acción y el marrón secundario no llegan a AA.
- El editor de diseño sigue siendo el lienzo frío del tema anterior.
- Varios colores del tema oscuro siguen escritos a mano en el JS.
- La animación del corte todavía no se lee como una máquina: el pórtico flota y no se ve el haz.

Las líneas citadas son las de `4f7e111`.

---

## Prioridad alta

### 1. El naranja de acción no cumple AA con texto blanco · todas las pantallas
- **Qué falla.** Blanco sobre `--laser #e8603c` da **3,40:1**. Pasa en «Entrar», «Terminar diseño ✔», «▶ Enviar a la láser», «▶ ¡CORTAR!», «Siguiente →» y en la pastilla de fase activa (14–16 px; AA pide 4,5:1). El rótulo `.brand` «HAZ Y CORTA» de la barra da **3,22:1** sobre `#fff8ec`.
- **Arreglo.** Separa el relleno de botón del acento. En `style.css:4` añade `--laser-btn: #c44a2a; --laser-btn-hi: #d4532f; --laser-btn-deep: #8f3520;` (blanco sobre `#c44a2a` = **4,82:1**). Úsalos en las líneas 269–271 (`button.primary, button.big`: `background: var(--laser-btn); border-color: var(--laser-btn-deep); box-shadow: 0 3px 0 var(--laser-btn-deep)`) y en la 278 (`.phases span.on`). En la 275, `.brand { color: var(--laser-deep); }` (`#b9462a`, ≈5:1). `#e8603c` se queda para el cabezal, el título grande (texto grande, 3:1 basta) y los bordes.

### 2. El marrón secundario (`--muted`) se queda corto · todas las pantallas
- **Qué falla.** `#8a7258` da **4,37:1** sobre tarjeta `#fffaf2`, **4,12** sobre `.objrow`/`.ochip` `#fbf3e6` y **3,58** sobre el crema de fondo. Se usa en el rol del cliente, «Tu tarea», toda la lista de atajos, los metadatos «cerrado · 64 nodos», las etiquetas X/Y/An/Al y la línea de ayuda del encaje. Es el texto que más lee el alumnado.
- **Arreglo.** En `style.css:3`, `--muted: #6f5843;` (5,25:1 sobre crema y ≈6:1 sobre tarjeta). El tono sigue siendo cálido. Revisa también `.notebook li.locked #b39d80` (línea 76, **2,56:1**) y cámbialo a `#8a7258`.

### 3. Restos del tema oscuro en colores escritos a mano en el JS
- **Qué falla.** Son colores pensados para fondo negro y ahora caen sobre crema o madera:
  - `main.js:175`: «halos amarillos» `#e0b040` (**1,93:1**).
  - `main.js:176` y `main.js:239`: «retales verdes» `#43aa8b` (**2,75:1**) y `#2f9e6e` (3,24:1).
  - `nest.js:103`: «Quedan N» de la bandeja en `#ffd166` sobre `#fff8ec`, casi invisible (≈1,4:1).
  - `nest.js:333`: la pista dibuja las piezas en azul cian `rgba(120,200,255,.18)` / `#7cc4ff`, un color frío y ajeno a la paleta.
  - `nest.js:343`: halo de la zona usada `rgba(255,209,102,.35)`.
  - `prep.js:263`: selección en `#ff6a2b`.
  - `prep.js:317`: aviso en `#f4a259` (≈2:1).
  - `prep.js:249`: trayecto sin capa en gris azulado `#5b5f6b`.
  - `main.js:29` y `main.js:26`: el color del modo diseño es `#ff6a2b` (neón del tema oscuro).
- **Arreglo.** Pasa todo a la paleta:
  - Texto de halos → `#9a5f10` (aviso oscuro, 5:1).
  - Texto de retales → `#2f7d55` (4,8:1).
  - «Quedan N» → `#a0623a`.
  - Pista → `fill: rgba(232,96,60,.15); stroke: #b9462a`.
  - Selección → `#e8603c`.
  - Aviso → `#b8701a` (o `var(--warn)` desde CSS).
  - Sin capa → `#8a7258`.
  - Modo diseño → `#e8603c`.

### 4. El lienzo de diseño sigue siendo el del tema frío · Diseñar
- **Qué falla.** Es la única pantalla que no parece del taller: papel blanco azulado `#fbfbfd`, cuadrícula `#d9dde6`, números de regla `#8a93a6` (2,99:1) y formas en gris pizarra `rgba(60,70,90,.28)` con contorno `#2a2f3d`. La selección y los nodos van en **azul `#2b4cc4`/`#cfe0ff`**, y el azul está reservado a la capa «grabado de línea» según `estilo.md`, así que el alumnado aprende un código de color y ve otro. La miniatura del tablero (`main.js:65`) usa `#cfd6e6`.
- **Arreglo.** En `design.js`:
  - 72–73: cuadrícula `#ecdcc0`, papel `#fffaf2`.
  - 75–76: reglas en `#6f5843`.
  - 356: forma `fill: on ? 'rgba(232,96,60,.22)' : 'rgba(58,42,28,.16)'`, `stroke: on ? '#b9462a' : '#3a2a1c'`.
  - 361 y 363: marco y tiradores de selección en `#b9462a`.
  - 376: nodos con relleno `#fde2d6` y contorno `#b9462a`.
  - 374: líneas de control en `#a08a70`.

  El boceto objetivo (`design.js:77`, naranja discontinuo) ya va bien. En `main.js:65`, miniatura en `#e6d3b5`.

### 5. La barra inferior del encaje se rompe al cortar · Encaje/corte
- **Qué falla.** Al pulsar «¡CORTAR!» aparece «⏩ Más rápido» y no cabe en la fila. Los botones parten su texto en dos líneas («💡» arriba y «Pista» abajo, «¡CORTAR!» desactivado con dos líneas, «Más / rápido») y la frase «✓ separación correcta» salta de línea. La barra crece unos 25 px y la máquina se encoge en mitad de la animación.
- **Arreglo.** En el CSS: `.statusbar { flex-wrap: nowrap; min-height: 52px; } .statusbar button { white-space: nowrap; flex: none; } #nest-stats { white-space: nowrap; } .statusbar .hint-line { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`. En `nest.js` (`cut()`, junto a la línea 443), oculta «Pista» y «¡CORTAR!» mientras corta (`display: none`) y vuelve a mostrarlos en `finish`. Así solo queda «Más rápido» y el piloto «Trabajando…».

### 6. La animación del corte aún no parece una láser · Corte (`nest.js:559–597`)
- **Qué falla.** Visto a velocidad 1 y 3:
  - **El pórtico flota.** El raíl va de `x = -7` a `S.w + 7` y termina en mitad de la cama oscura, lejos de los raíles blancos laterales de `.machine-body::before/::after`. No hay nada que lo sujete, y en la muestra A el pórtico llega de raíl a raíl.
  - **El haz no se ve.** El brillo `url(#lg)` (r = 6) se dibuja *antes* del rectángulo naranja de 11 × 10, que lo tapa casi entero. Las chispas, de 1,5–4 mm, apenas sobresalen.
  - **La línea que se corta no brilla.** El trazo avanza en su color final (marrón oscuro), así que no se distingue el punto donde está cortando de lo ya cortado.
  - **El cabezal es un cuadrado naranja** con dos puntos: no tiene boquilla y no se reconoce como herramienta.
- **Arreglo.** En `makeHead`:
  - Dibuja dentro del SVG dos raíles verticales finos en `x = -6` y `x = S.w + 6`, de `y = -8` a `S.h + 8` (`fill: '#f6f0e4'`, contorno tinta 0,5). El pórtico termina en dos patines `rect` de 6 × 9 (`x: -9` y `x: S.w + 3`, `fill: '#e6d3b5'`, contorno tinta) apoyados en ellos.
  - Cabezal de 12 × 12, `rx: 3`, con boquilla: `circle r=3.2 fill '#3a2a1c'` y dentro `circle r=1.2 fill '#ff5a4e'`.
  - Mueve el brillo **después** del cabezal, `r: 4`, con `style: 'mix-blend-mode: screen'`, y anímalo con `.flame`.
  - Estela: en `updateJob` (línea 525), pon al trayecto en curso `stroke: '#ff8a3c'` y `filter: drop-shadow(0 0 1.2px #ff5a4e)`, y cámbialo a `look.cut`/`look.eng` al terminar. Así se ve la línea «encendida» detrás del cabezal, como en la láser del aula.

### 7. Cuatro botones naranja en el tablero · Tablero
- **Qué falla.** La guía dice «un solo botón naranja por pantalla» y el tablero tiene cuatro «Entrar» naranja de ancho completo. Ninguno destaca, y las tarjetas parecen formularios más que puertas a un juego.
- **Arreglo.** En `main.js:80`, toda la tarjeta (`.order`) es clicable (`role="button"`, `tabindex="0"`) y su botón usa la clase secundaria (contorno). Solo lleva `primary` la tarjeta del primer modo con estrellas pendientes («Sigue aquí»). CSS: `.order { cursor: pointer; transition: transform .12s; } .order:hover { transform: translateY(-2px); box-shadow: 0 8px 0 var(--relief), 0 12px 24px #a07a4a30; }`.

### 8. El panel del cliente desborda y enseña la barra de scroll gris de Windows · Encaje y Diseño del modo taller
- **Qué falla.** En el encaje, `.client` mide 777 px de contenido para 744 de alto: el texto «¿Cómo se calcula?» queda cortado («porque los…») y aparece la barra de desplazamiento gris clara del sistema, que es fría. En el diseño del modo taller, la caja «Atajos (como en Inkscape)», con 15 filas, ocupa media columna y también obliga a desplazar.
- **Arreglo.**
  - En `design.js:91`, convierte la caja en `<details class="side-box keys"><summary><b>Atajos de teclado</b></summary>…</details>`, cerrada por defecto. El tutorial ya los explica en el paso «Atajos» (`main.js:220`), y ese paso tendrá que abrirla (`.open = true`).
  - Haz lo mismo con «¿Cómo se calcula?» (`main.js:178`).
  - CSS: `.client, .prep-panel { scrollbar-width: thin; scrollbar-color: #dcc6a3 transparent; }`.

---

## Prioridad media

### 9. La barra de herramientas del diseño ocupa dos líneas · Diseñar
- **Qué falla.** A 1280 px, los campos X / Y / An / Al / mm bajan a una segunda fila (en el modo taller, también «Centrar», «Borrar» y «↶»). Le roban unos 30 px al lienzo y la barra parece desordenada, con una fila de controles sueltos debajo de los botones.
- **Arreglo.** Agrupa los campos en `<span class="coords">` con `margin-left: auto` y en el CSS pon `.toolbar input[type=number] { width: 46px; }` y `.toolbar { row-gap: 4px; }`. Si aun así no caben, mueve `.coords` a la barra inferior (`.statusbar`), junto a «Operaciones». Las etiquetas «Subir/Bajar» pueden ser solo iconos (`⤒ ⤓`) con `title`.

### 10. Los botones de capa dibujan «paréntesis» y no usan su chip · Preparar
- **Qué falla.** `.layerbtns button` tiene `border-left-width: 4px` (`style.css:130`) con `border-radius: 12px` (línea 267), y el borde coloreado se curva como un «(» delante de «CE Corte exterior». Además, el código va en negrita sin color, cuando la lista de trayectos y el orden de capas usan el chip `.sw` con contorno de color. En la muestra A, el botón lleva el mismo chip.
- **Arreglo.** En `prep.js:114–115`, cambia `<b>CE</b>` por `<span class="sw cutOut"></span>` (y CI/GL/GR igual). CSS: `.layerbtns button { border-left-width: 2px; display: flex; align-items: center; gap: 6px; border-radius: 10px; }`, y borra las reglas `border-left-color` de las líneas 131–135.

### 11. El retrato no aparece en el diálogo de resultado · Resultado
- **Qué falla.** La cara cambia de ánimo (`main.js:287`), pero solo en el avatar de 48 px del panel izquierdo, que queda oscurecido detrás del velo del diálogo. El alumnado no ve la reacción del cliente, que es lo más «juego» del estilo A.
- **Arreglo.** En los cuatro `modal(...)` de resultado (`main.js:297, 322, 336, 357`), antepón `<div class="modal-face">${Portrait.svg(current.who, m)}</div>` y añade al CSS `.modal-face { width: 76px; height: 76px; float: left; margin: -4px 14px 4px -4px; }`. Encaja en la cabecera, junto al título.

### 12. El tutorial usa grises neutros y no tiene personaje · Tutorial
- **Qué falla.** El globo usa tonos neutros: texto `#222`, «Saltar tutorial» `#777` (4,48:1), contador «1 / 9» `#888` (**3,54:1**, `style.css:191, 197, 198`) y kbd `#222`. Además, quien habla es anónimo.
- **Arreglo.** `.tut-bubble { color: var(--ink); background: var(--panel); }`, `.tut-bubble .buttons button:first-child { color: var(--muted); }`, `.tut-count { color: var(--muted); }`, `.tut-bubble kbd { color: var(--ink); }`. En `tutorial.js:26`, pon un retrato de 40 px de la jefa del taller (`Portrait.svg('@design', 'happy')`) flotando a la izquierda del título.

### 13. La bandeja de piezas está dentro de la cama de la láser · Encaje
- **Qué falla.** La bandeja es un rectángulo crema dibujado *dentro* de la cama oscura (`nest.js:95`), a la derecha de la plancha. Visualmente, las piezas esperan dentro de la máquina, justo donde el pórtico no llega. Cuando se vacía, se queda a tamaño completo con un «✔» amarillo casi invisible.
- **Arreglo.** Lo ideal es sacarla de la máquina, como una tarjeta HTML en el panel o sobre la mesa verde agua. Si se queda en el SVG:
  - Dale aspecto de tarjeta del sistema: `fill: '#fffaf2'`, `stroke: '#e6d3b5'`, `stroke-width: 0.8`, y debajo un `rect` desplazado `y + 1.5` en `#dcc6a3` como canto.
  - Título en `#a0623a` (ya está).
  - Contador en `#a0623a`.
  - Con la bandeja vacía, el texto «¡Todo colocado!» en `#2f7d55`.

### 14. El botón principal desactivado queda salmón y no se lee · Diseño / Encaje
- **Qué falla.** `button:disabled { opacity: .45 }` sobre naranja da un salmón pastel con texto blanco (≈1,8:1) en «Terminar diseño ✔», «Enviar a preparar →» y «¡CORTAR!» desactivado. Parece roto más que «todavía no».
- **Arreglo.** `button.primary:disabled, button.big:disabled { opacity: 1; background: #ead8bf; border-color: #dcc6a3; box-shadow: 0 3px 0 #dcc6a3; color: #6f5843; }`.

### 15. Colores de modo que chocan con la paleta y las capas · Tablero
- **Qué falla.** La franja superior y el icono de cada tarjeta usan `main.js:29–32`: diseño `#ff6a2b` (neón antiguo), preparar `#e63946` (**el rojo reservado a la capa de corte exterior**), encaje `#d8b27a` (casi invisible sobre crema) y taller `#4cc38a` (verde del tema oscuro). Los iconos miden 46 px en tarjetas de 360 px y se pierden.
- **Arreglo.**
  - Colores: diseño `#e8603c`, preparar `#a0623a`, encaje `#b98a4a`, taller `#5fb8a6` (máquina).
  - CSS: `.order svg.mode-svg { width: 64px; height: 64px; } .mode-icon { background: #fbf1e1; border: 2px solid var(--line); border-radius: 16px; padding: 6px; align-self: flex-start; }`.
  - Para ocupar la mitad inferior vacía del tablero: `.orders { grid-auto-rows: minmax(230px, auto); }`.

### 16. Cuaderno del taller: renglones descuadrados y 14 filas de «???» · Tablero
- **Qué falla.** El papel pautado (`style.css:71`, renglón cada 28 px) no coincide con el interlineado de los `li` (`line-height: 1,35` + `margin: 6px`): el texto cae entre renglones. Con el progreso vacío, la libreta muestra 14 líneas idénticas en cursiva gris «??? (aún no lo has visto pasar)», un muro de texto apagado.
- **Arreglo.** `.notebook li { margin: 0; line-height: 28px; } .notebook ul { margin-top: 0; } .notebook { background-position: 0 6px; }` (ajusta el desfase a ojo). En `main.js`, las bloqueadas se escriben «🔒 Regla 3» en una línea corta, y cuando hay más de 5 bloqueadas se agrupan como «… y 9 reglas más por descubrir».

---

## Prioridad baja

### 17. La veta de la madera se sale de la plancha · Encaje (`nest.js:85`)
- **Qué falla.** Con `S.h = 130`, la última curva va de `y = 130` a `y = 134`: se dibuja fuera del borde inferior y se ve como una raya clara sobre la cama oscura, abajo a la derecha. La veta tampoco se recorta en la esquina ya usada.
- **Arreglo.** Envuelve las vetas en un `<g clip-path="url(#sheetclip)">` con `clipPath` = `rect 0 0 S.w S.h`, o limita el bucle a `i < Math.floor((S.h - 14) / 20) + 1`.

### 18. Piezas colocadas casi del color de la plancha · Encaje (`nest.js:362`)
- **Qué falla.** Las piezas llevan `fill: rgba(255,255,255,.35)` y contorno `#7a4a1e` de 0,45: sobre madera quedan blanquecinas, y donde se pisan con un retal verde (`rgba(67,170,139,.14)`) sale un color barro. Cuesta distinguir pieza, halo y retal.
- **Arreglo.** Pieza: `fill: '#e9c99a'`, `stroke: '#3a2a1c'`, `stroke-width: 0.6`, y una sombra `translate(0.8 1.2)` en `rgba(58,42,28,.25)`. Retal (línea 354): `fill: 'rgba(47,138,90,.08)'`, con trazo discontinuo `#2f7d55`.

### 19. Retratos: detalles menores · `js/portraits.js`
- **Qué falla.** Los retratos son el punto fuerte del estilo: están bien dibujados y se distinguen. Solo cuatro detalles:
  - El pelo gris de Rosa es gris azulado (`#9aa0a6`, línea 13), el único tono frío de la serie.
  - Con 48 px, la cara «triste» solo se distingue por las cejas, de 1,6 px.
  - La visera de la gorra (Hugo, `@nest`) y el lápiz de Marta y `@design` tocan el borde del recorte circular.
  - Todos los SVG usan el mismo `id` de `clipPath` (`pc-n`, `pc-happy`, `pc-sad`), y si hay dos en pantalla los ids se repiten.
- **Arreglo.**
  - Rosa: `hc: '#b8ada0'`.
  - Cara triste: cejas de 2 px más inclinadas (`M24 24 L29 25.5` / `M40 24 L35 25.5`) y boca más curvada (`Q32 32`).
  - Visera: termina en `x = 51`.
  - Ids: añade un contador al id (`pc-${mood}-${++n}`).

### 20. La pausa y la portada están poco cuidadas · Pausa / Portada
- **Qué falla.**
  - La pausa usa el modal de 640 px para una sola frase, con mucho vacío y sin acciones útiles.
  - En la portada, «Borrar progreso» tiene casi el mismo peso que «Empezar turno», justo a su lado. Es una acción destructiva demasiado a mano para chavales de 12 años.
- **Arreglo.**
  - Pausa: `modal(..., { cls: 'small' })` con `.modal.small { width: min(420px, 92vw); text-align: center; }`, y añade «❓ Tutorial» y «🔊 Sonido» como botones secundarios.
  - Portada: saca «Borrar progreso» de `.title-buttons` y ponlo como enlace pequeño bajo `.credits` (`button.ghost.link { border: none; text-decoration: underline; font-size: .8rem; color: var(--muted); }`). Mantén la confirmación.

---

## ¿Se lee como un juego?

- **Preparar y encaje** sí, gracias a la máquina, los retratos y el piloto «Láser lista».
- **El tablero** todavía parece una página de cursos (puntos 7, 15 y 16).
- **El diseño** parece una herramienta de oficina (puntos 4 y 9).

La letra tiene un tamaño correcto para 12–15 años (13–16 px), pero los paneles laterales tienen mucha densidad de texto en 13 px: con los puntos 2 y 8 mejora la lectura sin tocar la maquetación.

Nota: el reto de encaje que jugué para ver el corte guardó sus estrellas en la `localStorage` del navegador integrado (`localhost:8767`, sin sesión iniciada). No afecta a los equipos del alumnado.

## Resumen

1. El estilo A está bien aplicado en preparar y encaje, pero el naranja de acción (3,4:1) y el marrón secundario (4,37:1) no llegan a AA: cambiar dos variables CSS arregla casi todo el contraste.
2. Quedan restos del tema oscuro escritos en el JS (amarillos, cian, `#ff6a2b`, el lienzo azulado de diseño con selección azul que choca con la capa de grabado) y la barra del encaje se rompe al cortar.
3. La animación del corte necesita que el pórtico se apoye en raíles, que el haz se vea por encima del cabezal y que la línea brille mientras se corta; después, rehacer el tablero con un único botón naranja para que se lea como un juego.
