import { mix } from './art.js';

// La mano que acompaña al mouse (solo con mouse: en el celu el dedo ya hace de mano).
// La mano es una foto; el pincel de color se dibuja por código atrás de ella, saliendo de la tapa que sostiene,
// y la punta del pincel es la punta del cursor. En reposo no corre nada: solo se mueve con transform cuando se mueve el mouse.
const PADL = 90; // lugar para el pincel a la izquierda de la foto (en px de la foto, que mide 344 x 311)
const W = PADL + 344;
const H = 311;
const SCALE = 0.5; // px de pantalla por px de la foto
// de dónde sale el pincel: el extremo de la tapa, escondido atrás del pulgar, y para dónde apunta
const X0 = 40;
const Y0 = 88;
const ANG = Math.atan2(0.61, -0.79);

export function createHand({ root, brush }) {
    const g = brush.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    brush.width = Math.round(W * SCALE * dpr);
    brush.height = Math.round(H * SCALE * dpr);
    const html = document.documentElement;
    let color = '';
    let shown = false;
    let x = 0;
    let y = 0;
    let raf = 0;

    function draw(hex) {
        const dark = mix(hex, '#2a1640', 0.5);
        g.setTransform(dpr * SCALE, 0, 0, dpr * SCALE, 0, 0);
        g.clearRect(0, 0, W, H);
        g.translate(PADL + X0, Y0);
        g.rotate(ANG);
        g.lineJoin = g.lineCap = 'round';
        // virola de metal
        const m = g.createLinearGradient(0, -5, 0, 5);
        m.addColorStop(0, '#f6f6fa');
        m.addColorStop(0.45, '#aeb0be');
        m.addColorStop(1, '#6b6d80');
        g.fillStyle = m;
        g.strokeStyle = 'rgba(60,62,84,.7)';
        g.lineWidth = 0.9;
        g.beginPath();
        if (g.roundRect) g.roundRect(6, -5, 34, 10, 2.4);
        else g.rect(6, -5, 34, 10);
        g.fill();
        g.stroke();
        g.strokeStyle = 'rgba(60,62,84,.45)';
        g.beginPath();
        g.moveTo(26, -4.4); g.lineTo(26, 4.4);
        g.moveTo(32, -4.4); g.lineTo(32, 4.4);
        g.stroke();
        // las cerdas con el esmalte
        g.save(); // las cerdas, un poco más largas y gordas
        g.translate(38, 0);
        g.scale(1.1, 1.22);
        g.translate(-38, 0);
        const body = new Path2D();
        body.moveTo(38, -5);
        body.bezierCurveTo(54, -9, 72, -9.6, 92, -8.6);
        body.bezierCurveTo(108, -7.8, 122, -6.6, 130, -4.2);
        body.quadraticCurveTo(139, 0, 130, 4.2);
        body.bezierCurveTo(122, 6.6, 108, 7.8, 92, 8.6);
        body.bezierCurveTo(72, 9.6, 54, 9, 38, 5);
        body.closePath();
        const c = g.createLinearGradient(0, -9.6, 0, 9.6);
        c.addColorStop(0, dark);
        c.addColorStop(0.3, hex);
        c.addColorStop(0.55, mix(hex, '#ffffff', 0.18));
        c.addColorStop(1, mix(hex, '#2a1640', 0.3));
        g.fillStyle = c;
        g.fill(body);
        g.strokeStyle = dark;
        g.lineWidth = 1;
        g.stroke(body);
        // brillo de esmalte mojado
        g.strokeStyle = 'rgba(255,255,255,.62)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(50, -4.6);
        g.bezierCurveTo(72, -7, 100, -6, 122, -2.4);
        g.stroke();
        g.restore();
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
