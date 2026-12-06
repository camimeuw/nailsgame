import { drawBottle } from './art.js';

// La mano que sigue al mouse y sostiene el esmalte elegido (solo con mouse: en el celu el dedo ya hace de mano).
// No dibuja nada por su cuenta: es una imagen que se mueve con transform, y solo se actualiza cuando el mouse se mueve.
const BW = 46; // medidas del frasco (caja de 100 x 144, igual que los de la lista)
const BH = 66;

export function createHand({ root, bottle, canvas }) {
    const g = bottle.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    bottle.width = Math.round(BW * dpr);
    bottle.height = Math.round(BH * dpr);
    let color = '';
    let wanted = false; // la herramienta de ahora usa el color del frasco
    let over = false; // el mouse está sobre las uñas
    let x = 0;
    let y = 0;
    let raf = 0;

    function show() {
        const on = wanted && over;
        root.classList.toggle('on', on);
        canvas.style.cursor = on ? 'none' : '';
    }
    function place() {
        raf = 0;
        root.style.transform = `translate3d(${x}px, ${y}px, 0) scale(var(--hs))`;
    }
    return {
        /** Cambia el color del frasco y si la mano se usa con la herramienta de ahora. */
        sync(hex, uses) {
            wanted = uses;
            if (hex !== color) {
                color = hex;
                g.setTransform(dpr, 0, 0, dpr, 0, 0);
                g.clearRect(0, 0, BW, BH);
                drawBottle(g, BW, BH, hex);
            }
            show();
        },
        move(cx, cy) {
            x = cx;
            y = cy;
            if (!raf) raf = requestAnimationFrame(place);
        },
        enter(cx, cy) {
            over = true;
            x = cx;
            y = cy;
            place();
            show();
        },
        leave() {
            over = false;
            show();
        }
    };
}
