# Diseñá tus uñas

Juego web para que la clienta diseñe sus 10 uñas y pida su set.

- **Motor:** PlayCanvas (solo los sistemas que se usan: cámara, luz, render y partículas).
- **Peso:** ~310 KB de JS comprimido + la fuente (53 KB). Sin imágenes: fondos, reja, botellas y pegatinas se generan por código.
- **Draw calls:** 10 uñas = 10 draw calls (+1 de chispas). Dibujos, pegatinas, perlas, gemas y contornos se pintan dentro de la textura de cada uña.
- **Se renderiza solo cuando algo cambia** (en reposo no usa la GPU).

## Correrlo

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera /dist (se sube tal cual a Netlify, Vercel, GitHub Pages…)
```

## Lo que vas a querer cambiar: `src/config.js`

| Campo | Qué es |
|---|---|
| `price` / `currency` | Precio del set (`price: null` oculta el precio) |
| `whatsapp` | Número de la tienda con código de país, sin signos (`'5491155551234'`) |
| `note` | Texto que sale en la ventana de pedido |

Al apretar **Comprar mi set** se arma una imagen con las 10 uñas + el detalle de cada una. En el celu se abre el menú de compartir (WhatsApp, Instagram…); en la compu abre WhatsApp con el pedido escrito y descarga la imagen.

## Fuente

"In My Closet" de Little Starseed (freeware, ver `public/fonts/LEEME-in-my-closet.txt`). No tiene ñ ni tildes, por eso se usa solo para "create your nails" y los títulos cortos.
