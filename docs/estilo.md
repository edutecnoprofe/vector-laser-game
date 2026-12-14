# Guía de estilo · Haz y Corta

## Idea

**El panel de mando de una láser de aula.** El alumno trabaja delante de la máquina:

- **Carcasa:** grafito oscuro.
- **Pieza:** madera clara, que es lo único cálido de la pantalla.
- **Haz:** naranja láser, que marca dónde se actúa.

Todo lo demás es neutro, para que destaquen la plancha y los colores de las capas.

## Paleta (`docs/paleta.json`)

| Papel | Color | Uso |
|---|---|---|
| Grafito | `#13161d` | Fondo general y mesa de la máquina |
| Panel | `#1d222c` / `#262c38` | Paneles laterales y cajas |
| Línea | `#38404f` | Bordes y separadores |
| Texto | `#eef1f6` / `#a6afc0` | Texto principal y secundario |
| **Láser** | `#ff6a2b` | Acción principal, fase activa, haz. Un solo botón naranja por pantalla |
| Madera | `#d8b27a` | Planchas y piezas |
| Papel | `#f6efe1` | Lo que dice una persona: cliente, cuaderno, tutorial |
| Estrella | `#ffcc4d` | Estrellas |
| Bien / aviso / error | `#4cc38a` / `#ffc24d` / `#ff6b6b` | Resultados |

**Colores de capa.** Son la convención de los programas de láser y no se usan para nada más:

| Capa | Color |
|---|---|
| Corte exterior | rojo `#e63946` |
| Corte interior | magenta `#c43be0` |
| Grabado de línea | azul `#2f80ed` |
| Grabado de relleno | negro |

## Tipografía

- **Títulos, rótulos y botones:** Bahnschrift, la letra técnica que viene con Windows 10 y 11, como la de los rótulos de una máquina. Si falta, se usa Segoe UI.
- **Texto:** Segoe UI o la del sistema. No se descarga ninguna fuente, así que funciona sin internet.
- **Rótulos de panel:** en mayúsculas pequeñas y con espaciado, como las etiquetas de un panel de mando.

## Componentes

- **Barra superior:** grafito con una línea naranja fina debajo (el haz).
  - Fase activa: pastilla naranja.
  - Fases hechas: verde.
- **Cajas:** fondo de panel, borde de 1 px y esquinas de 10 px, con el rótulo arriba.
- **Botones:**
  - Principal: naranja lleno, uno por zona.
  - Secundario: contorno.
  - Botón de capa: lleva su color y su código.
- **Diálogos de resultado:**
  - Estrellas grandes arriba.
  - Una fila por estrella con ✔ o 👉 y qué tocar.
  - Lista de lo que pasó en la máquina.
- **Iconos de minijuego:** dibujos de línea propios (nodo Bézier, capas, piezas encajadas, máquina), no emojis.

## Accesibilidad

- **Capas sin depender solo del color:**
  - Cada capa lleva también un código de dos letras (CE, CI, GL, GR) en la lista, en los botones y en el orden de la máquina.
  - En la vista de la máquina el corte interior se dibuja con trazo discontinuo largo y el exterior con trazo continuo.
- **Contraste:** el texto sobre los paneles cumple AA.
- **Foco de teclado:** contorno amarillo bien visible.
- **Movimiento reducido:** con `prefers-reduced-motion` las animaciones duran casi nada.
