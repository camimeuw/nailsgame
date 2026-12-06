# Diseñá tus uñas

Juego web para que la clienta diseñe sus 10 uñas y pida su set.

**Para probarlo: abrí `disena-tus-unas.html` con doble clic.** Es un solo archivo (con las fuentes adentro), funciona sin internet y se puede subir tal cual a cualquier hosting (Netlify, Vercel, GitHub Pages, Tiendanube…).

**GitHub Pages:** el `index.html` de la raíz es el mismo archivo ya armado (igual que `disena-tus-unas.html`), así que alcanza con publicar la raíz de la rama en Settings → Pages. Si cambiás algo, corré `npm run build` y subí también ese `index.html`: lo que se edita es `template.html` y `src/`, nunca el `index.html`.

- **Todo 2D (Canvas 2D):** sin motor, sin WebGL, sin librerías. Las uñas se dibujan con curvas y degradés (no son imágenes), así que no se ven pixeladas a ningún tamaño.
- **Peso:** ~185 KB en total (código + 3 fuentes + 2 imágenes: el fondo y la mano). El resto (frascos, uñas, perlas y dibujos) se dibuja por código.
- **No se tilda:** en reposo no corre nada de JavaScript (se dibuja solo cuando algo cambia). El fondo y el marco de la ventana son CSS estático, sin animaciones.
- **Brillo vivo:** el reflejo se mueve con el mouse / el dedo. Acabados: brillo, mate, glitter, cromo y perlado.
- **Estilo:** el fondo es la colina de Windows XP (`public/bliss.webp`) y el juego vive adentro de una ventana de Paint de XP: barra de título azul, menú, el lienzo azul liso con las uñas, barras de desplazamiento de adorno (solo en compu), paneles celestes como los de una carpeta, botones biselados y abajo la barra de tareas con "inicio" y reloj. El marco es solo decoración: en pantallas bajas se esconde lo que no entra (primero la barra de tareas, después el menú y la barra de estado). El título "create your nails" va sobre el cielo, arriba de la ventana. No hay emojis ni dibujos de relleno.
- **Armado:** título al medio arriba, formas debajo, esmaltes, pincel y detalles a la izquierda (frascos en forma de estrella), el lienzo con las 10 uñas lo más grandes que entren (las formas arriba, deshacer / borrar abajo), acabados y dibujos a la derecha. Si la pantalla es baja, las columnas de los costados se desplazan solas con su barra. El precio y **Comprar mi set** van aparte, en una barra al final: primero se diseña, después se compra. En el celu es una sola columna con pestañas.
- **La mano con el pincel:** con mouse, el cursor es siempre una mano (`public/hand.webp`, recorte de una foto) que sostiene la tapa de un pincel; el pincel (virola de metal + cerdas) se dibuja por código (`src/hand.js`) saliendo del extremo de la tapa, con el color de esmalte elegido, y su punta es la que marca dónde se pinta. Va con el mouse en toda la página y con todas las herramientas. En celu (touch) no se muestra. Para cambiar la mano, reemplazá `public/hand.webp` (fondo transparente, 344 px de ancho) y acomodá en `src/hand.js` dónde sale el pincel (`X0`, `Y0`, `ANG`).
- **Sin animaciones al pintar:** el color, el acabado y los dibujos cambian al instante. Solo se mueve el brillo con el mouse / el dedo y la uña se levanta un poquito al pasarle el mouse.
- **Dibujos y detalles con el color del esmalte elegido:** el dibujo y el pincel usan el frasco que tengas elegido (si queda casi igual al de la uña, se corre solo para que se vea).
- **Francesas:** en Dibujos van primero: Francesa, Francesa V, Francesa doble, Francesa fina y Media luna. Para la clásica: esmalte rosa bebé en las uñas y después Francesa con el esmalte Leche (blanco). En las francesas un color clarito sobre una base clara se respeta (blanco sobre rosa); solo se corre si casi no se vería.

## Correrlo / modificarlo

```bash
npm install
npm run dev      # desarrollo (se abre template.html en http://localhost:5173)
npm run build    # arma index.html y disena-tus-unas.html (un solo archivo) desde template.html
```

## Lo que vas a querer cambiar: `src/config.js`

| Campo | Qué es |
|---|---|
| `price` / `currency` | Precio del set (`price: null` oculta el precio) |
| `whatsapp` | Número de la tienda con código de país, sin signos (`'5491155551234'`) |
| `note` | Texto que sale en la ventana de pedido |

Después de cambiarlo, corré `npm run build` para regenerar `disena-tus-unas.html`.

Al apretar **Comprar mi set** se arma una imagen con las 10 uñas + el detalle de cada una. En el celu se abre el menú de compartir (WhatsApp, Instagram…); en la compu abre WhatsApp con el pedido escrito y descarga la imagen. Si no hay número de WhatsApp configurado, descarga la imagen y copia el pedido.

## Formas de uña

Las formas (almendra, estilete, coffin, cuadrada, redonda) están en `src/shapes.js` como curvas. Para agregar una, sumá una entrada a `SHAPES` con su largo y cómo se afina hacia la punta.

## Fondo, ventana y lienzo

El fondo es la foto de la colina (`public/bliss.webp`, 23 KB; se cambia en el `body` de `template.html`). **Ojo con la licencia:** es la foto "Bliss" de Windows XP, que tiene derechos de autor; sirve para probar, pero para vender conviene usar una foto propia o con licencia.
Los colores de la ventana (en `template.html`: azul `--frame`, beige `--face`, lienzo `--paper`, paneles `--pane`, barra `--luna`) están al principio del `<style>`. El lienzo es `--paper` (`#3a6ea5`, el azul del escritorio de Windows 2000): la imagen del pedido usa el mismo color. Para el teal clásico de Windows 95 probá `#008080`.
Las uñas se acomodan solas para ocupar todo el lienzo (`place()` en `src/game.js`): primero se agrandan hasta que entren a lo alto y a lo ancho, y si sobra ancho se separan los dedos (hasta `GAP_MAX`). En el celu el lienzo es alto (`#view` en `template.html`, ~38 % del alto de la pantalla) para que las uñas queden grandes.

## Fuentes

- **Libre Franklin Bold Italic** (licencia OFL, se puede usar para vender): solo el título "create your nails" y "my nails" de la imagen del pedido. Se parece a la Franklin Gothic de Windows XP.
- **Essays 1743** (John Stracke, licencia LGPL): el precio, los textos de la ventana del pedido y el pie de la imagen, en regular e itálica. Tiene tildes y ñ. Los números son de época (el 1 parece una I), por eso en los textos se escribe "diez".
- Botones, menús y paneles usan la fuente del sistema (Tahoma / Verdana / la que tenga el aparato) y las barras de título Trebuchet MS, como en XP.

Detalle en `public/fonts/LEEME-fuentes.txt`. Todas están en WOFF2 (el mismo dibujo, más liviano).
