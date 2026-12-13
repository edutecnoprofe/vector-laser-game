# Haz y Corta — diseño

## Encargo del profesor

Juego en español para 2º–3º ESO, en los ordenadores del aula y publicado en GitHub Pages. Tiene que enseñar tres cosas: a diseñar con nodos y operaciones booleanas (1B), a preparar el archivo para cortar (1A) y a encajar las piezas en la plancha (1C). Una partida dura entre 10 y 15 minutos. La parte de láser se ve como la mesa de la máquina desde arriba (3A). Se trabaja con Inkscape para diseñar y Falcon Design para preparar, sobre contrachapado de 3 mm, cartón y cartulina.

Decisiones tomadas por mí, porque el profesor pidió trabajar con autonomía:
- Evaluación: solo reglas fieles, sin medir el aprendizaje.
- Sonido: efectos suaves, con botón de silencio.
- Concepto: el que se describe abajo.


## Ronda 2: tres minijuegos separados

El profesor añadió esto durante el desarrollo:

> «distingo 3 minijuegos 1 para aprender diseño vectorial, otro corte láser y grabado (como secuenciar las capas de grabado y cortado, etc) y el último de conseguir la mejor disposición de objeto para aprovechar material. Los 10min que he dicho serían por minijuego»

Cambios hechos:
- **Minijuego 1, Diseño (8 retos):**
  - Solo se usa el editor.
  - Estrellas: coincidencia ≥ 80 %, coincidencia ≥ 92 % y no pasar del «par» de operaciones booleanas. Gastar menos operaciones obliga a pensar qué operación usar.
- **Minijuego 2, Grabar y cortar (5 archivos de cliente):**
  - Ajustes separados para la capa de corte y para las capas de grabado.
  - Una **lista ordenable de capas**: grabado de relleno, grabado de línea, corte interior y corte exterior.
  - Reglas nuevas:
    - Grabar después de cortar el contorno: el grabado sale torcido.
    - Grabar después de cortar los interiores: el grabado sale algo movido.
    - Grabado demasiado flojo o demasiado fuerte.
    - Grabado que atraviesa el material.
  - La máquina coloca las copias sola y corta.
  - Estrellas: todas las piezas buenas, sin defectos y a la primera.
- **Minijuego 3, Aprovechar la plancha (5 planchas):**
  - Varios tipos de pieza a la vez y planchas ya empezadas.
  - Los umbrales de estrellas están calibrados con un algoritmo de estantes: ★ por debajo de lo que consigue el algoritmo y ★★★ por encima.
- **Modo taller:** los 4 encargos completos de la primera versión.

## Diseño obvio descartado (calibración)

> Un tutorial paso a paso: «pulsa Unión», «ahora pon el contorno en rojo», con un cuestionario al final.

En ese diseño cada paso tiene una sola respuesta, así que no hay decisiones reales. Lo descarté.

## Concepto elegido: el taller con clientes

- **Quién eres:** técnico o técnica del taller láser del instituto.
- **Qué pasa:** llegan clientes con encargos (llaveros, posavasos, un cartel, peces para un móvil). Cada encargo pasa por tres mesas.
  - **Diseñar (Inkscape):** reproduces el boceto del cliente con rectángulos, elipses y polígonos, más Unión, Diferencia e Intersección. En el último encargo también se usa la herramienta de nodos para curvar segmentos. El orden de apilado importa: en la Diferencia, el objeto de arriba recorta al de abajo.
  - **Preparar (Falcon Design):** asignas cada objeto a Corte (rojo), Grabado de línea (azul) o Grabado de relleno (negro). El archivo del cliente trae trampas reales:
    - un contorno duplicado
    - texto sin convertir a trayecto
    - trayectos abiertos
    - letras con islas
    - una raya más fina de lo que aguanta la madera
    - un orden de corte equivocado

    También eliges potencia, velocidad y pasadas, y puedes hacer una prueba de corte.
  - **Encajar y cortar:** colocas las copias en una plancha que ya tiene zonas usadas y pulsas ¡CORTAR!.
- **La recompensa:** la animación del corte muestra lo que hace la máquina con tu archivo:
  - las piezas buenas se levantan
  - las islas se caen por la rejilla
  - los bordes duplicados salen negros
  - el texto sale con otra letra
  - el cartón arde si usas los ajustes de la madera
- **Decisiones reales:**
  - ¿Corto o grabo? Depende de lo que pide el cliente: el agujero del tejado se corta, la ventana se graba.
  - ¿Una pasada lenta o dos rápidas? Una pasada lenta carboniza el borde; dos rápidas tardan más.
  - ¿Gasto plancha en una prueba de corte o me arriesgo?
  - ¿Junto más las piezas para ahorrar material o dejo margen?
- **Colección:** el *Cuaderno del taller* se va llenando con cada regla que ves pasar en la máquina.
- **Rejugar:** cada encargo da 3 estrellas (diseño ≥ 90 %, corte perfecto, aprovechamiento de la plancha). La ruta para conseguirlas cambia según cómo resuelvas cada mesa.

## Otros conceptos considerados

1. **Solo nesting (tipo puzle):** muy jugable, pero deja fuera el diseño y la preparación que pidió el profesor.
2. **Detective de archivos:** encontrar fallos en SVG ajenos. Cubre 1A, pero no se diseña nada.

## Reglas del taller (lo que decide el resultado)

| Regla | Qué pasa en el juego | Fidelidad |
|---|---|---|
| Diferencia: el objeto de arriba recorta al de abajo | La operación usa el orden de apilado (Subir/Bajar) | Exacta (manual de Inkscape, «Boolean Operations») |
| Capas por color: rojo corta, azul marca, negro rellena | Lo que no está en ninguna capa no se procesa | Convención del aula |
| Solo un trayecto cerrado separa una pieza | Un trayecto abierto cortado hace una raja; rellenarlo no hace nada | Simplificada |
| Las líneas duplicadas se cortan dos veces | Borde carbonizado | Simplificada |
| El texto hay que convertirlo en trayecto | Sin convertir, sale con otra tipografía | Simplificada |
| Las islas se caen sin puentes | Los centros de P, A, B y O caen por la rejilla | Exacta en su efecto |
| Lo más fino que el material no se corta | La raya de 0,4 mm se quema | Simplificada (umbral del juego) |
| Primero los interiores, luego el contorno | Si no, los agujeros salen desplazados | Simplificada |
| Energía = potencia ÷ velocidad × pasadas | Poca: no atraviesa. Mucha en una sola pasada: quema o arde | **Valores inventados para el juego**; la relación sí es real |
| Separación entre piezas ≥ 2 mm y ≥ 3 mm con el borde | Si no, la pieza sale quemada o mordida | Valores orientativos del juego |

Los números de potencia y velocidad **no son los de una máquina concreta**. En clase conviene comparar con la tabla de materiales de vuestra Falcon.

## Qué no cubre esta versión

- Las curvas Bézier se editan con curvas cuadráticas (se arrastra el punto medio del segmento). Inkscape usa curvas cúbicas con dos tiradores.
- Después de una operación booleana, las curvas se convierten en polígonos de muchos nodos.
- No se exporta un SVG real: el juego entrena las decisiones, no sustituye a Inkscape ni a Falcon Design.
