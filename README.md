# Diseñá tus uñas

Juego web para que la clienta diseñe sus 10 uñas y pida su set.

**Para probarlo: abrí `disena-tus-unas.html` con doble clic.** Es un solo archivo (con las fuentes adentro), funciona sin internet y se puede subir tal cual a cualquier hosting (Netlify, Vercel, GitHub Pages, Tiendanube…).

- **Todo 2D (Canvas 2D):** sin motor, sin WebGL, sin librerías. Las uñas se dibujan con curvas y degradés (no son imágenes), así que no se ven pixeladas a ningún tamaño.
- **Peso:** ~400 KB en total (código + 3 fuentes + la blonda + el fondo). Lo único que es una imagen es la blonda de la bandeja; el resto (frascos, uñas, perlas y dibujos) se dibuja por código.
- **No se tilda:** en reposo no corre nada de JavaScript (se dibuja solo cuando algo cambia). El fondo y el marco de la ventana son CSS estático, sin animaciones.
- **Brillo vivo:** el reflejo se mueve con el mouse / el dedo. Acabados: brillo, mate, glitter, cromo y perlado.
- **Estilo:** el fondo es la colina de Windows XP (`public/bliss.webp`) y el juego vive adentro de una ventana de Paint de XP: barra de título azul, menú, el lienzo rosa `#E8C9CE` con la blonda y las uñas, barras de desplazamiento de adorno (solo en compu), paneles celestes como los de una carpeta, botones biselados y abajo la barra de tareas con "inicio" y reloj. El marco es solo decoración: en pantallas bajas se esconde lo que no entra (primero la barra de tareas, después el menú y la barra de estado). El título "create your nails" va sobre el cielo, arriba de la ventana. No hay emojis ni dibujos de relleno.
- **Armado:** título al medio arriba, formas debajo, esmaltes, pincel y detalles a la izquierda (frascos en forma de estrella), el lienzo con la blonda y las 10 uñas en el óvalo del medio (las formas arriba, deshacer / borrar abajo), acabados y dibujos a la derecha. Si la pantalla es baja, las columnas de los costados se desplazan solas con su barra. El precio y **Comprar mi set** van aparte, en una barra al final: primero se diseña, después se compra. En el celu es una sola columna con pestañas.
- **Dibujos y detalles con el color del esmalte elegido:** el dibujo y el pincel usan el frasco que tengas elegido (si queda casi igual al de la uña, se corre solo para que se vea).

## Correrlo / modificarlo

```bash
npm install
npm run dev      # desarrollo (http://localhost:5173)
npm run build    # genera dist/index.html y disena-tus-unas.html (un solo archivo)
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

## Fondo, ventana y bandeja

El fondo es la foto de la colina (`public/bliss.webp`, 23 KB; se cambia en el `body` de `index.html`). **Ojo con la licencia:** es la foto "Bliss" de Windows XP, que tiene derechos de autor; sirve para probar, pero para vender conviene usar una foto propia o con licencia.
Los colores de la ventana (azul `--frame`, beige `--face`, lienzo `--paper`, paneles `--pane`, barra `--luna`) están al principio del `<style>`. Si querés el lienzo blanco como el Paint de verdad, cambiá `--paper` a `#fff` (la blonda se ve más lavada).
La bandeja es la foto de la blonda (`public/lace.webp`, ya recortada: el negro es transparente y trae una sombra suave).
Las uñas se agrandan hasta casi tocar el borde del óvalo y quedan centradas adentro: las medidas del óvalo están en `OVAL` (`src/game.js`) y la proporción de la imagen en `--R` (`index.html`).
Para cambiar la blonda, reemplazá `public/lace.webp` (recortada, con fondo transparente) y ajustá `OVAL` y `--R`.

## Fuentes

- **From Me 2 You** (Imagex): solo el título "create your nails". El .zip dice *Free for personal use ONLY*: para vender con ella hay que pedir la licencia comercial o cambiarla.
- **Essays 1743** (John Stracke, licencia LGPL): el precio, los textos de la ventana del pedido y el pie de la imagen, en regular e itálica. Tiene tildes y ñ. Los números son de época (el 1 parece una I), por eso en los textos se escribe "diez".
- Botones, menús y paneles usan la fuente del sistema (Tahoma / Verdana / la que tenga el aparato) y las barras de título Trebuchet MS, como en XP.

Detalle en `public/fonts/LEEME-fuentes.txt`. Todas están en WOFF2 (el mismo dibujo, más liviano).
