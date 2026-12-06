import { mix } from './art.js';

// La mano que acompaña al mouse (solo con mouse: en el celu el dedo ya hace de mano).
// La mano es una foto; el pincel de color se dibuja por código encima, saliendo del extremo de la tapa que sostiene,
// y la punta del pincel es la punta del cursor. En reposo no corre nada: solo se mueve con transform cuando se mueve el mouse.
// Medidas en px de la foto (que mide 344 x 311; en pantalla se muestra a la mitad).
const PADL = 6; // lugar a la izquierda de la foto para que entre la punta del pincel
const IMG_W = 344;
const H = 311;
const W = PADL + IMG_W;
const SCALE = 0.5; // px de pantalla por px de la foto
const X0 = 51; // centro del extremo de la tapa, de donde sale el pincel
const Y0 = 83;
const ANG = Math.atan2(0.839, -0.545); // para dónde apunta: la misma línea que los bordes largos de la tapa (unos 57° hacia abajo)
const TIP = 58.5; // largo del pincel hasta la punta
// la punta, que es donde se pinta
const HX = (PADL + X0 + Math.cos(ANG) * TIP) * SCALE;
const HY = (Y0 + Math.sin(ANG) * TIP) * SCALE;

export function createHand({ root, brush }) {
    const g = brush.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    brush.width = Math.round(W * SCALE * dpr);
    brush.height = Math.round(H * SCALE * dpr);
    brush.style.width = `${W * SCALE}px`;
    brush.style.height = `${H * SCALE}px`;
    root.style.width = `${W * SCALE}px`;
    root.style.height = `${H * SCALE}px`;
    root.style.margin = `${-HY}px 0 0 ${-HX}px`;
    root.style.transformOrigin = `${HX}px ${HY}px`;
    root.querySelector('img').style.left = `${PADL * SCALE}px`;
    const html = document.documentElement;
    let color = '';
    let shown = false;
    let x = 0;
    let y = 0;
    let raf = 0;

    function draw(hex) {
        const dark = mix(hex, '#2a1640', 0.55);
        g.setTransform(dpr * SCALE, 0, 0, dpr * SCALE, 0, 0);
        g.clearRect(0, 0, W, H);
        g.translate(PADL + X0, Y0);
        g.rotate(ANG);
        g.lineJoin = g.lineCap = 'round';
        // virola de metal: un aro donde se une a la tapa y el cuello
        const m = g.createLinearGradient(0, -6, 0, 6);
        m.addColorStop(0, '#fbfbfe');
        m.addColorStop(0.4, '#b7b9c7');
        m.addColorStop(1, '#6d6f83');
        g.fillStyle = m;
        g.strokeStyle = 'rgba(52,54,76,.75)';
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(-2, -5.6); g.lineTo(5, -5.6); g.lineTo(5, 5.6); g.lineTo(-2, 5.6);
        g.closePath();
        g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(5, -4.4); g.lineTo(25, -3.7); g.lineTo(25, 3.7); g.lineTo(5, 4.4);
        g.closePath();
        g.fill(); g.stroke();
        // las cerdas con el esmalte
        const tuft = new Path2D();
        tuft.moveTo(23, -3.5);
        tuft.bezierCurveTo(27, -7.4, 38, -8, 46, -5.4);
        tuft.bezierCurveTo(52, -3.6, 56, -1.6, 58.5, 0);
        tuft.bezierCurveTo(56, 1.6, 52, 3.6, 46, 5.4);
        tuft.bezierCurveTo(38, 8, 27, 7.4, 23, 3.5);
        tuft.closePath();
        const c = g.createLinearGradient(0, -8, 0, 8);
        c.addColorStop(0, dark);
        c.addColorStop(0.28, hex);
        c.addColorStop(0.55, mix(hex, '#ffffff', 0.2));
        c.addColorStop(1, mix(hex, '#2a1640', 0.32));
        g.fillStyle = c;
        g.fill(tuft);
        // pelitos
        g.save();
        g.clip(tuft);
        g.strokeStyle = mix(hex, '#2a1640', 0.4);
        g.globalAlpha = 0.32;
        g.lineWidth = 0.7;
        g.beginPath();
        for (const k of [-4.4, -2.2, 0, 2.2, 4.4]) {
            g.moveTo(23, k * 0.8);
            g.quadraticCurveTo(38, k * 1.35, 59, 0);
        }
        g.stroke();
        g.restore();
        g.strokeStyle = dark;
        g.lineWidth = 1;
        g.stroke(tuft);
        // brillo de esmalte mojado
        g.strokeStyle = 'rgba(255,255,255,.7)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(29, -4.6);
        g.quadraticCurveTo(38, -6, 46, -4);
        g.stroke();
    }

    function place() {
        raf = 0;
        root.style.transform = `translate3d(${x}px, ${y}px, 0) scale(var(--hs))`;
    }
    function hide() {
        shown = false;
        root.classList.remove('on');
    }
    function onPointer(ev) {
        if (ev.pointerType && ev.pointerType !== 'mouse') {
            // un dedo o un lápiz: no hay cursor que acompañar
            if (shown || html.classList.contains('hand')) {
                hide();
                html.classList.remove('hand');
            }
            return;
        }
        x = ev.clientX;
        y = ev.clientY;
        if (!shown) {
            shown = true;
            place();
            root.classList.add('on');
            html.classList.add('hand'); // saca el cursor de siempre
        } else if (!raf) raf = requestAnimationFrame(place);
    }
    document.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerdown', onPointer, { passive: true });
    html.addEventListener('mouseleave', hide);

    return {
        /** Cambia el color del pincel. */
        sync(hex) {
            if (hex === color) return;
            color = hex;
            draw(hex);
        }
    };
}
