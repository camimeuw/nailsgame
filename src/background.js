import { makeCanvas } from './art.js';

// Fondo: satén lila con destellos blancos que titilan (como el GIF de referencia).
// Se dibuja UNA sola vez; el titilar lo hace el navegador con CSS (solo opacidad), sin JavaScript por cuadro.

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
const rng = (seed) => {
    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const PALETTE = [[0, [128, 104, 156]], [0.38, [172, 150, 200]], [0.7, [208, 192, 228]], [1, [238, 229, 248]]];
const ramp = (t) => {
    for (let i = 1; i < PALETTE.length; i++) {
        if (t <= PALETTE[i][0]) {
            const [t0, c0] = PALETTE[i - 1], [t1, c1] = PALETTE[i];
            const k = (t - t0) / (t1 - t0);
            return [lerp(c0[0], c1[0], k), lerp(c0[1], c1[1], k), lerp(c0[2], c1[2], k)];
        }
    }
    return PALETTE[PALETTE.length - 1][1];
};

/** Tela satinada: ondas suaves y diagonales. Se dibuja chiquita y el navegador la estira (queda suave). */
function satin(w, h) {
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const d = img.data;
    const ang = 0.55;
    const sa = Math.sin(ang), ca = Math.cos(ang);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const u = x / h, v = y / h;
            const warp = 1.25 * Math.sin(u * 2.7 + v * 1.7) + 0.7 * Math.sin(u * 5.2 - v * 3.3 + 1.7) + 0.32 * Math.sin(u * 9.9 + v * 6.1 + 0.5);
            const q = u * sa + v * ca;
            const m1 = 0.5 + 0.5 * Math.sin(q * 7.2 + warp);
            const m2 = 0.5 + 0.5 * Math.sin(q * 17 + warp * 1.7 + 2);
            const t = Math.min(1, Math.max(0, 0.8 * smooth(0.08, 0.92, m1) + 0.2 * m2));
            const [r, gg, b] = ramp(t);
            const i = (y * w + x) * 4;
            d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
        }
    }
    g.putImageData(img, 0, 0);
    return c;
}

function star4(g, x, y, R, pinch) {
    g.beginPath();
    g.moveTo(x, y - R);
    g.quadraticCurveTo(x + R * pinch, y - R * pinch, x + R, y);
    g.quadraticCurveTo(x + R * pinch, y + R * pinch, x, y + R);
    g.quadraticCurveTo(x - R * pinch, y + R * pinch, x - R, y);
    g.quadraticCurveTo(x - R * pinch, y - R * pinch, x, y - R);
    g.closePath();
    g.fill();
}

/** Una tira de destellos que se repite (se puede ver en cualquier tamaño de pantalla). */
function sparkleTile(size, scale, seed, count) {
    const c = makeCanvas(size * scale, size * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    const r = rng(seed);
    for (let i = 0; i < count; i++) {
        const kind = r();
        const x = 24 + r() * (size - 48);
        const y = 24 + r() * (size - 48);
        g.fillStyle = '#ffffff';
        if (kind < 0.16) {
            g.shadowColor = 'rgba(255,255,255,.9)';
            g.shadowBlur = 9 * scale;
            star4(g, x, y, 13 + r() * 9, 0.075);
        } else if (kind < 0.5) {
            g.shadowColor = 'rgba(255,255,255,.8)';
            g.shadowBlur = 5 * scale;
            star4(g, x, y, 5.5 + r() * 5, 0.09);
        } else {
            g.shadowColor = 'transparent';
            g.shadowBlur = 0;
            g.globalAlpha = 0.65 + r() * 0.35;
            g.beginPath();
            g.arc(x, y, 0.8 + r() * 1.2, 0, Math.PI * 2);
            g.fill();
            g.globalAlpha = 1;
        }
    }
    return c.toDataURL('image/png');
}

export function paintBackground(root) {
    const vw = Math.max(320, window.innerWidth);
    const vh = Math.max(320, window.innerHeight);
    const lh = 150;
    const lw = Math.round((lh * Math.max(vw, vh)) / Math.min(vw, vh));
    const portrait = vh > vw;
    const base = satin(portrait ? lh : lw, portrait ? lw : lh).toDataURL('image/jpeg', 0.9);
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    const TILE = 520;
    const a = sparkleTile(TILE, scale, 7, 34);
    const b = sparkleTile(TILE, scale, 91, 34);
    root.style.backgroundImage = `url(${base})`;
    root.innerHTML = '<div class="spA"></div><div class="spB"></div>';
    root.firstChild.style.backgroundImage = `url(${a})`;
    root.lastChild.style.backgroundImage = `url(${b})`;
}
