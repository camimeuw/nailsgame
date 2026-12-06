import { BITMAPS, drawBitmap } from './pixel.js';
import { makeCanvas } from './design.js';

// ---- reja de hierro en pixeles (como la de las referencias), se dibuja una vez ----
function spiral(g, cx, cy, r0, dir, turns, a0) {
    g.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const th = a0 + dir * t * turns * Math.PI * 2;
        const r = r0 * (1 - 0.82 * t);
        const x = cx + Math.cos(th) * r;
        const y = cy + Math.sin(th) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
    }
    g.stroke();
}

export function drawGate(canvas) {
    const W = canvas.width;
    const H = canvas.height;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#000';
    g.lineWidth = 1.3;
    g.lineCap = 'round';
    const mid = W / 2;
    const half = () => {
        // rulo grande y rulo chico saliendo del centro
        g.beginPath();
        g.moveTo(mid, 12);
        g.bezierCurveTo(mid - 8, 3, mid - 20, 3, mid - 22, 10);
        g.stroke();
        spiral(g, mid - 21, 14, 5.5, -1, 1.6, -Math.PI / 2 + 0.3);
        g.beginPath();
        g.moveTo(mid, 19);
        g.bezierCurveTo(mid - 10, 12, mid - 30, 18, mid - 38, 13);
        g.stroke();
        spiral(g, mid - 38, 17.5, 4.5, 1, 1.5, -Math.PI / 2);
        g.beginPath();
        g.moveTo(mid - 40, 21);
        g.bezierCurveTo(mid - 52, 25, mid - 58, 18, mid - 62, 20);
        g.stroke();
        spiral(g, mid - 62, 24, 3.4, -1, 1.4, -Math.PI / 2);
    };
    half();
    g.save();
    g.translate(W, 0);
    g.scale(-1, 1);
    half();
    g.restore();
    // tallo, puntita y barra
    g.beginPath();
    g.moveTo(mid, 3); g.lineTo(mid, 28);
    g.moveTo(mid - 2, 6); g.lineTo(mid, 3); g.lineTo(mid + 2, 6);
    g.moveTo(6, 28); g.lineTo(W - 6, 28);
    g.stroke();
    // a pixeles de verdad (sin bordes suaves) y en rosa
    const img = g.getImageData(0, 0, W, H);
    for (let i = 0; i < img.data.length; i += 4) {
        const on = img.data[i + 3] > 90;
        img.data[i] = 247; img.data[i + 1] = 150; img.data[i + 2] = 196;
        img.data[i + 3] = on ? 255 : 0;
    }
    g.putImageData(img, 0, 0);
}

// ---- fondos de punto de cruz (se generan, no se descargan) ----
function cross(g, x, y, s, color) {
    g.strokeStyle = color;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + s, y + s);
    g.moveTo(x + s, y); g.lineTo(x, y + s);
    g.stroke();
}

export function paintBackgrounds() {
    // fondo de la página: tela con cruces y sellos de punto de cruz
    const S = 240;
    const c = makeCanvas(S, S);
    const g = c.getContext('2d');
    g.lineWidth = 2;
    g.lineCap = 'round';
    for (let y = 4; y < S; y += 12) for (let x = 4; x < S; x += 12) cross(g, x, y, 6, 'rgba(255,255,255,.13)');
    const stamp = (key, x, y, cell, col) => drawBitmap(g, BITMAPS[key], x, y, cell, col, { mode: 'stitch' });
    stamp('lazo', 18, 20, 4, 'rgba(255,214,236,.55)');
    stamp('destello', 150, 30, 4, 'rgba(255,255,255,.5)');
    stamp('mariposa', 100, 120, 4, 'rgba(191,238,252,.5)');
    stamp('corazon', 20, 150, 4, 'rgba(247,168,203,.55)');
    stamp('destello', 190, 170, 3, 'rgba(255,255,255,.45)');
    stamp('lazo', 150, 200, 3, 'rgba(143,227,207,.55)');
    document.documentElement.style.setProperty('--tile', `url(${c.toDataURL()})`);

    // bandeja: cruces suaves
    const t = makeCanvas(24, 24);
    const h = t.getContext('2d');
    h.lineWidth = 2;
    h.lineCap = 'round';
    cross(h, 6, 6, 12, 'rgba(143,144,212,.17)');
    document.documentElement.style.setProperty('--tray-stitch', `url(${t.toDataURL()})`);
}
