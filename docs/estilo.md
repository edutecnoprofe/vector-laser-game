# Guía de estilo · Haz y Corta

## Idea

**Estilo A · taller cálido ilustrado** (elegido entre tres muestras: `docs/estilos/muestra.html?e=a|b|c`).
El juego pasa en el taller de tecnología: papel crema, tarjetas con relieve y borde de dibujo,
clientes con retrato y, en el centro, **la máquina láser vista desde arriba** (carcasa verde agua,
cama de panal oscura, raíles laterales). Al cortar se ve el **pórtico moverse en Y y el cabezal en X**,
como en una láser de verdad, y al terminar vuelve a su sitio.

- **Fondo:** crema de taller. **Tarjetas:** blanco roto con borde `#e6d3b5` y sombra sólida `0 4–6px 0 #dcc6a3`.
- **Tinta:** marrón oscuro `#3a2a1c` para textos y contornos de las ilustraciones.
- **Acción:** naranja láser con canto oscuro (botón que «se hunde» al pulsarlo). Un solo botón naranja por pantalla.
- **Retratos:** `js/portraits.js` (cara, pelo, ropa del color del cliente y un detalle de su oficio); cambian de cara con el resultado.

## Paleta (`docs/paleta.json`)

| Papel | Color | Uso |
|---|---|---|
| Crema | `#efe3cf` | Fondo general |
| Tarjeta | `#fffaf2` / `#fbf1e1` | Paneles y cajas |
| Borde / relieve | `#e6d3b5` / `#dcc6a3` | Bordes y sombra sólida |
| Tinta | `#3a2a1c` / `#8a7258` | Texto principal y secundario, contorno de dibujos |
| **Láser** | `#e8603c` (canto `#b9462a`) | Acción principal, fase activa, cabezal |
| Mesa / máquina / cama | `#cfe7e0` / `#5fb8a6` / `#2f3b3b` | Alrededor de la plancha |
| Madera | `#d8b27a` | Planchas y piezas |
| Estrella | `#f2a516` | Estrellas |
| Bien / aviso / error | `#2f8a5a` / `#b8701a` / `#c63b3b` | Resultados |

**Colores de capa.** Son la convención de los programas de láser y no se usan para nada más:

| Capa | Color |
|---|---|
| Corte exterior | rojo `#e63946` |
| Corte interior | magenta `#c43be0` |
| Grabado de línea | azul `#2f80ed` |
| Grabado de relleno | negro |

## Tipografía

- **Títulos, rótulos y botones:** Segoe UI Variable Display en negrita (viene con Windows 11); si falta, Segoe UI.
- **Texto:** Segoe UI o la del sistema. No se descarga ninguna fuente, así que funciona sin internet.
- **Rótulos de panel:** mayúsculas pequeñas, en marrón tostado `#a0623a`.

## Componentes

- **Barra superior:** papel claro con borde inferior grueso.
  - Fase activa: pastilla naranja.
  - Fases hechas: verde.
- **Cajas:** tarjeta clara, borde de 2 px, esquinas de 14–18 px y sombra sólida debajo (relieve de cartón).
- **Máquina:** `.machine-body` rodea la vista de preparar y la plancha; abajo, un piloto dice «Láser lista», «Trabajando…» o «Trabajo terminado».
- **Botones:**
  - Principal: naranja lleno con canto oscuro, uno por zona.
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
