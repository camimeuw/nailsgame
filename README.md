# Diseñá tus uñas

Juego web para que la clienta diseñe sus 10 uñas y pida su set.

**Para probarlo: abrí `disena-tus-unas.html` con doble clic.** Es un solo archivo (con las fuentes adentro), funciona sin internet y se puede subir tal cual a cualquier hosting (Netlify, Vercel, GitHub Pages, Tiendanube…).

- **Todo 2D (Canvas 2D):** sin motor, sin WebGL, sin librerías. Las uñas se dibujan con curvas (no son imágenes) y el brillo se calcula arriba del color, así que no se ven pixeladas a ningún tamaño.
- **Peso:** ~256 KB en total (código + las dos fuentes). Sin imágenes: fondo de fieltro, papel, reja, botellas y pegatinas se generan por código.
- **No se tilda:** se dibuja solo cuando algo cambia (en reposo no gasta nada). Cada uña guarda su dibujo en un canvas chico y solo se repinta lo que se tocó.
- **Brillo vivo:** el reflejo se mueve con el mouse / el dedo. Acabados: brillo, mate, glitter, cromo y perlado.
- Herramientas: esmalte (con pincelada), acabados, dibujos de fondo, pegatinas y perlas, pincel libre y borrador. "Las 10 juntas", deshacer y borrar todo.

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

## Fuentes

- **In My Closet** (Little Starseed, freeware, ver `public/fonts/LEEME-in-my-closet.txt`): solo para "create your nails" y los títulos cortos. No tiene ñ ni tildes.
- **Goodbye Crewel World NF** (Nick's Fonts, ver `public/fonts/LEEME-goodbye-crewel-world.txt`): todos los textos secundarios. Sí tiene ñ y tildes.
