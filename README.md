# Diseñá tus uñas

Juego web para que la clienta diseñe sus 10 uñas y pida su set.

**Para probarlo: abrí `disena-tus-unas.html` con doble clic.** Es un solo archivo (con las fuentes adentro), funciona sin internet y se puede subir tal cual a cualquier hosting (Netlify, Vercel, GitHub Pages, Tiendanube…).

- **Todo 2D (Canvas 2D):** sin motor, sin WebGL, sin librerías. Las uñas se dibujan con curvas y degradés (no son imágenes), así que no se ven pixeladas a ningún tamaño.
- **Peso:** ~225 KB en total (código + las dos fuentes). Sin imágenes: fondo, bandeja, frascos, perlas y dibujos se generan por código.
- **No se tilda:** en reposo no corre nada de JavaScript (se dibuja solo cuando algo cambia). El titilar de los destellos del fondo lo hace el navegador con CSS (solo opacidad) y se apaga si el dispositivo pide "reducir movimiento".
- **Brillo vivo:** el reflejo se mueve con el mouse / el dedo. Acabados: brillo, mate, glitter, cromo y perlado.
- **Armado como la referencia:** título al medio arriba, formas debajo, esmaltes a la izquierda (frascos en forma de estrella), bandeja con las 10 uñas al medio, acabados / dibujos / detalles a la derecha, precio y comprar arriba a la derecha, pincel y tamaño abajo a la izquierda. En el celu es una sola columna con pestañas.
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

## Fondo

Está en `src/background.js`: satén lila dibujado por código + dos capas de destellos blancos que se alternan (como el GIF de referencia). Para cambiar el color, tocá `PALETTE`.

## Fuentes

- **Graphers Blog** (ver `public/fonts/LEEME-graphers-blog.txt`): solo para el título "create your nails" y los títulos cortos en inglés. Está toda en mayúsculas. El .zip no traía licencia, así que confirmá que permita uso comercial.
- **Goodbye Crewel World NF** (Nick's Fonts, ver `public/fonts/LEEME-goodbye-crewel-world.txt`): todo el texto secundario (botones, rótulos, pedido). Tiene ñ y tildes; la licencia permite uso comercial pero no modificar ni vender el archivo de la fuente.

Las dos están en WOFF2 (las mismas letras, sin tocar, solo más livianas).
