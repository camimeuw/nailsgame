# Diseñá tus uñas

Juego web para que la clienta diseñe sus 10 uñas y pida su set.

**Para probarlo: abrí `disena-tus-unas.html` con doble clic.** Es un solo archivo (con las fuentes adentro), funciona sin internet y se puede subir tal cual a cualquier hosting (Netlify, Vercel, GitHub Pages, Tiendanube…).

- **Todo 2D (Canvas 2D):** sin motor, sin WebGL, sin librerías. Las uñas se dibujan con curvas y degradés (no son imágenes), así que no se ven pixeladas a ningún tamaño.
- **Peso:** ~320 KB en total (código + 2 fuentes + la blonda). Lo único que es una imagen es la blonda de la bandeja; el resto (frascos, uñas, perlas y dibujos) se dibuja por código.
- **No se tilda:** en reposo no corre nada de JavaScript (se dibuja solo cuando algo cambia). El titilar de los destellos del fondo lo hace el navegador con CSS (solo opacidad) y se apaga si el dispositivo pide "reducir movimiento".
- **Brillo vivo:** el reflejo se mueve con el mouse / el dedo. Acabados: brillo, mate, glitter, cromo y perlado.
- **Armado como la referencia:** título al medio arriba, formas debajo, esmaltes a la izquierda (frascos en forma de estrella), la blonda con las 10 uñas en el óvalo del medio, acabados / dibujos / detalles a la derecha, precio y comprar arriba a la derecha, pincel y tamaño abajo a la izquierda. En el celu es una sola columna con pestañas.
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

## Fondo y bandeja

El fondo es liso, color `#E8C9CE` (variable `--bg` en `index.html`). La bandeja es la foto de la blonda (`public/lace.webp`, ya recortada: el negro es transparente y trae una sombra suave).
Las uñas se agrandan hasta casi tocar el borde del óvalo y quedan centradas adentro: las medidas del óvalo están en `OVAL` (`src/game.js`) y la proporción de la imagen en `--R` (`index.html`).
Para cambiar la blonda, reemplazá `public/lace.webp` (recortada, con fondo transparente) y ajustá `OVAL` y `--R`.

## Fuentes

- **From Me 2 You** (Imagex): solo el título "create your nails". El .zip dice *Free for personal use ONLY*: para vender con ella hay que pedir la licencia comercial o cambiarla.
- **Midnight Constellations** (SharaWeber): todo el texto secundario. El .zip no traía licencia, así que confirmá que permita uso comercial. No trae tildes ni ñ: se armaron con las curvas de la propia fuente (`scripts/agregar-tildes.py`). Es una versión modificada del archivo: si la licencia no deja modificarla, hay que pedir permiso.

Detalle en `public/fonts/LEEME-fuentes.txt`. Las dos están en WOFF2 (el mismo dibujo, más liviano).
