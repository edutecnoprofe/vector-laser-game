# Haz y Corta · Taller de diseño para láser

Juego educativo de navegador, en español, para aprender **diseño vectorial para grabado y corte láser**. Está pensado para 2º–3º de ESO y para jugar en los ordenadores del aula, con ratón y teclado.

**Jugar:** https://edutecnoprofe.github.io/vector-laser-game/

## Los minijuegos (unos 10 minutos cada uno)

| Minijuego | Se parece a | Qué se aprende | Retos |
|---|---|---|---|
| 1 · Diseño vectorial | Inkscape | Rectángulos, elipses y polígonos; Unión, Diferencia e Intersección; orden de apilado; campos X/Y/An/Al; herramienta de nodos para curvar segmentos | 8 bocetos (marco, casita, luna, hoja, corazón, cartel, flor, pez) |
| 2 · Grabar y cortar | Falcon Design | Capas por color (rojo corta, azul marca, negro rellena); orden de las capas (primero grabar, luego cortar interiores y al final el contorno); trayectos abiertos, líneas duplicadas, texto sin convertir, islas y puentes; potencia, velocidad y pasadas de corte y de grabado; pruebas | 5 archivos de clientes |
| 3 · Aprovechar la plancha | Encaje (nesting) | Colocar y girar piezas con separación entre piezas (≥ 2 mm, se ve con un halo) y margen con el borde (≥ 3 mm). Aprovechamiento = área de piezas ÷ plancha gastada (lo que no queda en el retal libre más grande, en verde). Progresión: rectángulos → tiras → círculos → triángulos → formas complejas | 7 planchas |
| Modo taller | Todo junto | Un encargo completo: diseñar → preparar → encajar → cortar | 4 encargos |

La primera vez que se entra en cada minijuego aparece un **tutorial guiado** que señala cada control; el botón **❓ Tutorial** lo repite. Cada reto da hasta 3 ★, y cada estrella que falta dice qué hay que tocar para conseguirla (en *Grabar y cortar*, la tercera ★ se gana probando antes los mismos ajustes con los que se corta). El **Cuaderno del taller** se va llenando con las reglas que el alumno *ve pasar* en la máquina: piezas que se caen, bordes quemados, texto con otra letra, cartón que arde…

## Uso en clase

- Funciona en Chrome o Edge recientes. No necesita instalación ni cuenta.
- El progreso (estrellas y cuaderno) se guarda en el navegador de cada ordenador. El botón *Borrar progreso* de la portada lo reinicia.
- Se pueden asignar los minijuegos por separado: todos están disponibles desde el principio. Dentro de cada minijuego, los retos se desbloquean en orden.
- Sonido suave con botón de silencio (🔊).

## Simplificaciones que conviene comentar en clase

- **Potencia y velocidad:** los números son del juego, no de una máquina concreta. La relación sí es real: la energía es la potencia dividida por la velocidad, multiplicada por las pasadas. Compárala con la tabla de materiales de vuestra Falcon y haced siempre una prueba de corte.
- **Curvas:** en el juego se curva un segmento arrastrando su punto medio (curva cuadrática). Inkscape usa curvas cúbicas, con dos tiradores por segmento.
- **Booleanas:** después de una operación booleana, las curvas se convierten en polígonos con muchos nodos.
- **Orden de las capas:** en el juego se elige como una lista. En el software real, consultad cómo ordena las capas vuestra versión de Falcon Design.
- **Sin archivos reales:** el juego no exporta archivos SVG. Sirve para practicar las decisiones; después se trabaja en Inkscape y Falcon Design.

## Técnica

HTML, CSS y JavaScript sin dependencias de servidor. Las operaciones booleanas usan [polygon-clipping](https://github.com/mfogel/polygon-clipping) (licencia MIT, en `lib/`). El juego se hizo con el sistema [Game-Anything](https://github.com/HKUDS/Game-Anything). Las notas de diseño están en [`docs/diseno.md`](docs/diseno.md).
