// Formas de uña dibujadas a mano (curvas), pensadas como el dibujo de referencia:
// lados parejos y punta redonda. Todo es 2D: un Path2D por uña.

// Lr = largo del pulgar en veces su ancho
export const SHAPES = {
    almendra: { label: 'Almendra', Lr: 2.3, kind: 'cap', c: 0.4, p: 1.85, q: 0.62, tip: 0.02 },
    estilete: { label: 'Estilete', Lr: 2.65, kind: 'cap', c: 0.16, p: 1.3, q: 0.96, tip: 0.012 },
    coffin: { label: 'Coffin', Lr: 2.2, kind: 'coffin', c: 0.5, endW: 0.56, round: 0.07 },
    cuadrada: { label: 'Cuadrada', Lr: 1.7, kind: 'flat', round: 0.06 },
    redonda: { label: 'Redonda', Lr: 1.75, kind: 'cap', c: 0.5, p: 2, q: 0.5, tip: 0.04 }
};
export const LR_MAX = 2.65;

// los 5 dedos de cada mano, de izquierda a derecha (igual que el dibujo): ancho y largo relativos
export const FINGER = [
    { name: 'Pulgar', w: 1, l: 1 },
    { name: 'Índice', w: 0.78, l: 0.94 },
    { name: 'Mayor', w: 0.8, l: 0.97 },
    { name: 'Anular', w: 0.68, l: 0.88 },
    { name: 'Meñique', w: 0.58, l: 0.8 }
];

const smooth = (x) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
};

// mitad del ancho (como fracción del ancho total) a la altura t (0 = cutícula, 1 = punta)
function half(shape, t, w, h) {
    let k = 1;
    if (t > shape.c) {
        const u = (t - shape.c) / (1 - shape.c);
        if (shape.kind === 'cap') k = Math.pow(Math.max(0, 1 - Math.pow(u, shape.p)), shape.q);
        else if (shape.kind === 'coffin') k = 1 - (1 - shape.endW) * u;
    }
    let x = 0.5 * (0.88 + 0.12 * smooth(t / 0.16)) * Math.max(k, shape.tip || 0);
    if (shape.round) {
        const d = (1 - t) * h;
        const r = shape.round * w;
        if (d < r) x = x - (r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d)))) / w;
    }
    // esquinas de abajo redondeadas
    const rb = 0.21 * w;
    const db = t * h;
    if (db < rb) x = x - (rb - Math.sqrt(Math.max(0, rb * rb - (rb - db) * (rb - db)))) / w;
    return Math.max(x, 0.004);
}

/** Mitad del ancho (fracción del ancho) a la altura t (0 = cutícula, 1 = punta), para medir dónde toca la uña. */
export const nailHalf = (shapeKey, t, w, h) => half(SHAPES[shapeKey], t, w, h);

const cache = new Map();
/** Contorno de la uña en una caja w × h (cutícula abajo, punta arriba). */
export function nailPath(shapeKey, w, h) {
    const key = `${shapeKey}|${Math.round(w)}|${Math.round(h)}`;
    if (cache.has(key)) return cache.get(key);
    const shape = SHAPES[shapeKey];
    const p = new Path2D();
    const N = 90;
    // la base de la uña nunca es recta: baja en una curva suave, más en el medio que en las esquinas
    const sag = 0.11 * w;
    const H = h - sag;
    const fall = (0.42 * w) / H;
    const bend = (t, x) => sag * Math.max(0, 1 - (x * x) / 0.25) * Math.pow(Math.max(0, 1 - t / fall), 2);
    const pts = [];
    for (let i = 0; i <= N; i++) {
        const t = (1 - Math.cos((i / N) * Math.PI)) / 2; // más puntos en las puntas
        pts.push([t, half(shape, t, w, H)]);
    }
    const x0 = pts[0][1];
    p.moveTo(w / 2 - x0 * w, H + bend(0, x0));
    pts.forEach(([t, x]) => p.lineTo(w / 2 - x * w, H - t * H + bend(t, x)));
    for (let i = pts.length - 1; i >= 0; i--) p.lineTo(w / 2 + pts[i][1] * w, H - pts[i][0] * H + bend(pts[i][0], pts[i][1]));
    const K = 14;
    for (let k = 1; k < K; k++) {
        const u = x0 * (1 - (2 * k) / K);
        p.lineTo(w / 2 + u * w, H + sag * (1 - (u * u) / 0.25));
    }
    p.closePath();
    cache.set(key, p);
    return p;
}
