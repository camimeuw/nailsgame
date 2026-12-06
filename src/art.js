// Todo el arte se dibuja con curvas y degradés en Canvas 2D: dibujos de fondo, perlas, strass,
// botellas de esmalte. Nada de imágenes ni de pixeles, y nada de caritas ni dibujitos: solo cosas reales.

export const INK = '#2b2236';
export const BARE = '#fbf8f6'; // uña sin esmalte: base blanca

// Esmaltes: nombre, color. Tonos que combinan entre sí (pasteles + unos pocos profundos).
export const POLISH = [
    ['Leche', '#fbf2ee'], ['Rosa bebé', '#f9c4d5'], ['Rosa chicle', '#f4709f'], ['Frambuesa', '#cf2f6d'], ['Durazno', '#fbb497'],
    ['Manteca', '#f7e093'], ['Menta', '#97e1c6'], ['Pino', '#277a61'], ['Celeste', '#a6d7f4'], ['Peri', '#8c98ef'],
    ['Lavanda', '#c8b0f1'], ['Uva', '#74479f'], ['Vino', '#7a2441'], ['Moka', '#7a5547'], ['Negro', '#231e29']
];
export const FINISHES = [
    ['brillo', 'Brillo'], ['mate', 'Mate'], ['glitter', 'Glitter'], ['cromo', 'Cromo'], ['perlado', 'Perlado']
];

export const makeCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
};

// ------------------------------------------------------------------ color
const toRgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
};
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const rgba = (hex, a) => {
    const [r, g, b] = toRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
};
/** Mezcla dos colores #rrggbb (t = 0 es a, t = 1 es b). Devuelve #rrggbb. */
export const mix = (a, b, t) => {
    const A = toRgb(a), B = toRgb(b);
    return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
};
export const luma = (hex) => {
    const [r, g, b] = toRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const dist = (a, b) => {
    const A = toRgb(a), B = toRgb(b);
    return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
};
/** Si el dibujo quedaría casi del mismo color que la uña, lo corre hacia oscuro o claro para que se vea. */
export function contrastWith(color, base, min = 95) {
    if (dist(color, base) > min) return color;
    return luma(base) > 0.55 ? mix(color, '#2a1640', 0.62) : mix(color, '#ffffff', 0.7);
}

// ------------------------------------------------------------------ el esmalte sobre la uña
/** Rellena la uña con un degradé de esmalte (más profundo en la cutícula, más claro en la punta). */
export function polishFill(ctx, hex, W, H) {
    if (hex === BARE) {
        const g = ctx.createLinearGradient(0, H, 0, 0);
        [[0, '#efe3e1'], [0.18, '#f8f0ee'], [0.6, '#fdfaf8'], [1, '#ffffff']].forEach(([o, c]) => g.addColorStop(o, c));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        return;
    }
    const deep = mix(hex, '#35184d', 0.2);
    const light = mix(hex, '#ffffff', 0.24);
    const g = ctx.createLinearGradient(0, H, 0, 0);
    g.addColorStop(0, deep);
    g.addColorStop(0.32, hex);
    g.addColorStop(0.78, hex);
    g.addColorStop(1, light);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const r = ctx.createRadialGradient(W * 0.6, H * 0.34, 0, W * 0.6, H * 0.34, W * 1.05);
    r.addColorStop(0, rgba(light, 0.45));
    r.addColorStop(1, rgba(light, 0));
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------ dibujos de fondo
function spiral(ctx, cx, cy, r0, dir, turns, a0 = 0) {
    ctx.beginPath();
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const th = a0 + dir * t * turns * Math.PI * 2;
        const r = r0 * (1 - 0.86 * t);
        const x = cx + Math.cos(th) * r;
        const y = cy + Math.sin(th) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
}

// (ctx, ancho, alto, color). Las medidas están en px de la textura (210 px de ancho el pulgar).
export const PATTERNS = {
    rayas(ctx, W, H, c) {
        ctx.fillStyle = c;
        for (let y = 12; y < H; y += 30) ctx.fillRect(0, y, W, 14);
    },
    lunares(ctx, W, H, c) {
        ctx.fillStyle = c;
        let row = 0;
        for (let y = 14; y < H + 20; y += 27, row++) {
            for (let x = row % 2 ? 0 : 15; x < W + 20; x += 30) {
                ctx.beginPath();
                ctx.arc(x, y, 6.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    },
    remolinos(ctx, W, H, c) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 3.6;
        ctx.lineCap = ctx.lineJoin = 'round';
        const stemX = (y) => W / 2 + Math.sin(((H - y) / H) * Math.PI * 2.4) * 14;
        ctx.beginPath();
        for (let i = 0; i <= 50; i++) {
            const y = H * (1 - i / 50);
            if (i === 0) ctx.moveTo(stemX(y), y);
            else ctx.lineTo(stemX(y), y);
        }
        ctx.stroke();
        const n = Math.max(4, Math.round(H / 62));
        for (let i = 0; i < n; i++) {
            const dir = i % 2 ? -1 : 1;
            const y = H * (0.92 - (i / n) * 0.9);
            const r0 = 24 - i * 0.8;
            spiral(ctx, stemX(y) + dir * r0, y - 4, r0, dir, 1.6, dir > 0 ? Math.PI : 0);
        }
    },
    cuadros(ctx, W, H, c) {
        const n = 26;
        ctx.fillStyle = c;
        for (let j = 0; j * n < H; j++) for (let i = 0; i * n < W; i++) if ((i + j) % 2 === 0) ctx.fillRect(i * n, j * n, n, n);
    },
    reja(ctx, W, H, c) {
        // reja de hierro: barrotes con punta de lanza, travesaños y rulitos
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        ctx.lineWidth = 3;
        ctx.lineCap = ctx.lineJoin = 'round';
        const bars = [0.14, 0.38, 0.62, 0.86].map((f) => f * W);
        const top = H * 0.2;
        [H * 0.24, H * 0.46, H * 0.92].forEach((y) => {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
        });
        bars.forEach((x) => {
            ctx.beginPath();
            ctx.moveTo(x, top);
            ctx.lineTo(x, H);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, top - 14);
            ctx.lineTo(x - 5, top + 2);
            ctx.lineTo(x + 5, top + 2);
            ctx.closePath();
            ctx.fill();
        });
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 3; i++) {
            const x = (bars[i] + bars[i + 1]) / 2;
            const r = (bars[i + 1] - bars[i]) / 2 - 3;
            spiral(ctx, x - r * 0.42, H * 0.6, r * 0.7, 1, 1.5, Math.PI);
            spiral(ctx, x + r * 0.42, H * 0.6, r * 0.7, -1, 1.5, 0);
            spiral(ctx, x - r * 0.42, H * 0.78, r * 0.55, -1, 1.5, Math.PI);
            spiral(ctx, x + r * 0.42, H * 0.78, r * 0.55, 1, 1.5, 0);
        }
    },
    cruz(ctx, W, H, c) {
        // punto cruz
        const n = 11;
        ctx.strokeStyle = c;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let y = n; y < H; y += n * 1.9) {
            for (let x = n; x < W; x += n * 1.9) {
                ctx.moveTo(x - n * 0.45, y - n * 0.45); ctx.lineTo(x + n * 0.45, y + n * 0.45);
                ctx.moveTo(x + n * 0.45, y - n * 0.45); ctx.lineTo(x - n * 0.45, y + n * 0.45);
            }
        }
        ctx.stroke();
    },
    puntas(ctx, W, H, c) {
        // francesa
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, H * 0.26);
        ctx.quadraticCurveTo(W / 2, H * 0.4, 0, H * 0.26);
        ctx.closePath();
        ctx.fill();
    },
    puntasV(ctx, W, H, c) {
        // francesa en V
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, H * 0.2);
        ctx.lineTo(W * 0.56, H * 0.37);
        ctx.quadraticCurveTo(W / 2, H * 0.4, W * 0.44, H * 0.37);
        ctx.lineTo(0, H * 0.2);
        ctx.closePath();
        ctx.fill();
    },
    puntasDoble(ctx, W, H, c) {
        // francesa doble: una punta más finita y una línea paralela
        ctx.fillStyle = ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, H * 0.17);
        ctx.quadraticCurveTo(W / 2, H * 0.31, 0, H * 0.17);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, H * 0.255);
        ctx.quadraticCurveTo(W / 2, H * 0.385, W + 4, H * 0.255);
        ctx.stroke();
    },
    lineaFina(ctx, W, H, c) {
        // francesa fina: solo la línea del borde
        ctx.strokeStyle = c;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, H * 0.1);
        ctx.quadraticCurveTo(W / 2, H * 0.25, W + 4, H * 0.1);
        ctx.stroke();
    },
    luna(ctx, W, H, c) {
        // media luna en la base de la uña (la francesa al revés)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-W * 0.04, H + 4);
        ctx.quadraticCurveTo(W / 2, H * 0.52, W * 1.04, H + 4);
        ctx.closePath();
        ctx.fill();
    },
    degradado(ctx, W, H, c) {
        const g = ctx.createLinearGradient(0, H, 0, 0);
        g.addColorStop(0, rgba(c, 0));
        g.addColorStop(0.3, rgba(c, 0));
        g.addColorStop(1, rgba(c, 1));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
    }
};
export const PATTERN_LIST = [
    ['puntas', 'Francesa'], ['puntasV', 'Francesa V'], ['puntasDoble', 'Francesa doble'], ['lineaFina', 'Francesa fina'], ['luna', 'Media luna'],
    ['rayas', 'Rayas'], ['lunares', 'Lunares'], ['remolinos', 'Rulos'], ['cuadros', 'Cuadros'],
    ['reja', 'Reja'], ['cruz', 'Punto cruz'], ['degradado', 'Degradé']
];
// En las francesas lo normal es una punta clara sobre una base clara (blanco sobre rosa): solo se corrige el color si casi no se vería.
const SOFT = new Set(['puntas', 'puntasV', 'puntasDoble', 'lineaFina', 'luna']);
/** Color con el que se dibuja un dibujo de fondo sobre la base de la uña. */
export const patternColor = (key, color, base) => contrastWith(color, base, SOFT.has(key) ? 40 : 95);

// ------------------------------------------------------------------ detalles: perlas, strass, tachas, destello
export const BEAD_LIST = [
    ['perla', 'Perla'], ['gema', 'Strass'], ['gemaRosa', 'Strass rosa'],
    ['tachaPlata', 'Tacha plata'], ['tachaDorada', 'Tacha dorada'], ['destello', 'Chispa']
];

function sphere(ctx, r, stops, hi = [-0.34, -0.4]) {
    const g = ctx.createRadialGradient(r * hi[0], r * hi[1], r * 0.04, 0, 0, r * 1.02);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
}
function glintDot(ctx, x, y, rx, ry, a = 0.95) {
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.6, 0, Math.PI * 2);
    ctx.fill();
}
function facets(ctx, r, tints) {
    // rayitas de las facetas de un strass
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.lineWidth = Math.max(0.6, r * 0.06);
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + Math.PI / 8;
        ctx.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        const x = Math.cos(a) * r * 0.42, y = Math.sin(a) * r * 0.42;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(70,60,110,.28)';
    ctx.stroke();
    tints.forEach(([x, y, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x * r, y * r);
        ctx.lineTo((x + 0.3) * r, (y + 0.05) * r);
        ctx.lineTo((x + 0.08) * r, (y + 0.32) * r);
        ctx.closePath();
        ctx.fill();
    });
    ctx.restore();
}

function sparkle4(ctx, R, pinch = 0.11) {
    ctx.beginPath();
    ctx.moveTo(0, -R);
    ctx.quadraticCurveTo(R * pinch, -R * pinch, R, 0);
    ctx.quadraticCurveTo(R * pinch, R * pinch, 0, R);
    ctx.quadraticCurveTo(-R * pinch, R * pinch, -R, 0);
    ctx.quadraticCurveTo(-R * pinch, -R * pinch, 0, -R);
    ctx.closePath();
}

/** Perlas, strass y tachas con sombrita, brillo y reflejos. */
export function stampBead(ctx, type, cx, cy, scale = 1) {
    const r = (type === 'destello' ? 17 : 11) * scale;
    ctx.save();
    ctx.translate(cx, cy);
    if (type === 'destello') {
        ctx.shadowColor = 'rgba(110,70,170,.55)';
        ctx.shadowBlur = r * 0.5;
        ctx.fillStyle = '#ffffff';
        sparkle4(ctx, r);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,230,250,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
    }
    // sombra sobre la uña
    ctx.fillStyle = 'rgba(40,20,60,.28)';
    ctx.beginPath();
    ctx.ellipse(r * 0.18, r * 0.34, r * 1.02, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (type === 'perla') {
        sphere(ctx, r, [[0, '#ffffff'], [0.3, '#fff6f3'], [0.7, '#eddadb'], [1, '#c9aeb6']]);
        const ir = ctx.createLinearGradient(-r, r, r, -r * 0.2);
        ir.addColorStop(0, 'rgba(255,170,215,.4)');
        ir.addColorStop(0.5, 'rgba(160,230,255,.22)');
        ir.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = ir;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        glintDot(ctx, -r * 0.36, -r * 0.4, r * 0.24, r * 0.14);
    } else if (type === 'gema' || type === 'gemaRosa') {
        const pink = type === 'gemaRosa';
        sphere(ctx, r * 1.04, pink
            ? [[0, '#fff4fa'], [0.4, '#ffc2dd'], [0.8, '#ec6fa6'], [1, '#c23c7d']]
            : [[0, '#ffffff'], [0.4, '#e7f3ff'], [0.8, '#bcd7f4'], [1, '#8fb0dc']], [-0.2, -0.25]);
        facets(ctx, r * 1.04, pink
            ? [[-0.6, -0.5, 'rgba(255,255,255,.7)'], [0.15, 0.2, 'rgba(255,214,235,.55)']]
            : [[-0.6, -0.5, 'rgba(255,200,230,.6)'], [0.15, 0.2, 'rgba(170,225,255,.6)']]);
        ctx.strokeStyle = pink ? 'rgba(150,40,100,.5)' : 'rgba(80,100,150,.45)';
        ctx.lineWidth = Math.max(0.7, r * 0.07);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.04, 0, Math.PI * 2);
        ctx.stroke();
        glintDot(ctx, -r * 0.4, -r * 0.45, r * 0.16, r * 0.1);
    } else {
        const gold = type === 'tachaDorada';
        sphere(ctx, r, gold
            ? [[0, '#fffbe0'], [0.28, '#f6d56e'], [0.7, '#c9962e'], [1, '#7d5714']]
            : [[0, '#ffffff'], [0.28, '#cdd2de'], [0.7, '#7d8497'], [1, '#444a5c']]);
        ctx.strokeStyle = gold ? 'rgba(90,60,10,.55)' : 'rgba(40,44,60,.55)';
        ctx.lineWidth = Math.max(0.7, r * 0.07);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        glintDot(ctx, -r * 0.38, -r * 0.42, r * 0.2, r * 0.11);
    }
    ctx.restore();
}

// ------------------------------------------------------------------ botella de esmalte (frasco con forma de estrella)
function starPath(g, cx, cy, R, rIn, k = 0.82) {
    g.beginPath();
    const N = 150;
    for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const m = (1 + Math.cos(5 * (a + Math.PI / 2))) / 2;
        const rad = rIn + (R - rIn) * Math.pow(m, k);
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
    }
    g.closePath();
}

/** Frasco de vidrio en forma de estrella con tapa cromada. Se dibuja en una caja de 100 × 144. */
export function drawBottle(g, W, H, color) {
    g.save();
    g.scale(W / 100, H / 144);
    g.lineJoin = g.lineCap = 'round';
    // sombra de apoyo
    g.fillStyle = 'rgba(50,30,80,.2)';
    g.beginPath();
    g.ellipse(50, 140, 36, 3.6, 0, 0, Math.PI * 2);
    g.fill();
    // cuello (vidrio con esmalte adentro)
    const neck = g.createLinearGradient(40, 0, 60, 0);
    neck.addColorStop(0, mix(color, '#2a1640', 0.25));
    neck.addColorStop(0.4, color);
    neck.addColorStop(1, mix(color, '#2a1640', 0.3));
    g.fillStyle = neck;
    g.fillRect(40, 50, 20, 22);
    g.strokeStyle = 'rgba(90,85,115,.55)';
    g.lineWidth = 1.4;
    g.strokeRect(40, 50, 20, 22);
    // cuerpo: vidrio grueso
    starPath(g, 50, 103, 46, 27);
    g.fillStyle = 'rgba(255,255,255,.62)';
    g.fill();
    g.strokeStyle = 'rgba(110,104,140,.75)';
    g.lineWidth = 2;
    g.stroke();
    // el esmalte adentro
    starPath(g, 50, 104, 40, 22.5);
    const lq = g.createLinearGradient(14, 70, 88, 140);
    lq.addColorStop(0, mix(color, '#ffffff', 0.42));
    lq.addColorStop(0.45, color);
    lq.addColorStop(1, mix(color, '#2a1640', 0.28));
    g.fillStyle = lq;
    g.fill();
    // destellitos dentro del esmalte
    g.fillStyle = 'rgba(255,255,255,.55)';
    [[44, 100, 1.8], [60, 112, 1.4], [36, 118, 1.2], [66, 94, 1.3], [52, 124, 1.5]].forEach(([x, y, r]) => {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
    });
    // reflejos del vidrio
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.92)';
    g.lineWidth = 4.2;
    g.beginPath();
    g.moveTo(21, 94);
    g.quadraticCurveTo(26, 80, 40, 74);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(61, 77);
    g.quadraticCurveTo(70, 80, 76, 88);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(66, 132);
    g.quadraticCurveTo(74, 130, 80, 123);
    g.stroke();
    glintDot(g, 31, 90, 2.6, 1.6);
    // tapa cromada
    const cap = g.createLinearGradient(32, 0, 68, 0);
    [[0, '#7d808e'], [0.1, '#dde1ec'], [0.22, '#ffffff'], [0.34, '#a9aebd'], [0.5, '#f3f5fa'], [0.62, '#858999'], [0.78, '#e6e9f1'], [0.9, '#b4b8c6'], [1, '#6b6e7b']]
        .forEach(([o, c]) => cap.addColorStop(o, c));
    g.fillStyle = cap;
    g.beginPath();
    if (g.roundRect) g.roundRect(32, 2, 36, 50, [6, 6, 3, 3]);
    else g.rect(32, 2, 36, 50);
    g.fill();
    g.strokeStyle = 'rgba(60,62,80,.55)';
    g.lineWidth = 1.2;
    g.stroke();
    // reflejos oscuros en la tapa (como en el cromo de verdad)
    g.fillStyle = 'rgba(40,48,80,.38)';
    g.beginPath();
    g.ellipse(46, 18, 2.6, 8, 0, 0, Math.PI * 2);
    g.ellipse(55, 33, 2.2, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.fillRect(37.5, 8, 2.2, 34);
    g.fillStyle = 'rgba(70,74,100,.4)';
    g.fillRect(32, 45, 36, 2);
    g.restore();
}

// ------------------------------------------------------------------ vistas previas redondas de los acabados
export function finishSwatch(g, W, H, key, color) {
    const cx = W / 2, cy = H / 2, r = Math.min(W, H) / 2;
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();
    if (key === 'cromo') {
        const m = g.createLinearGradient(0, 0, W, H);
        [[0, '#50587a'], [0.2, '#ffffff'], [0.38, '#8089ac'], [0.54, '#f1f3ff'], [0.72, '#646c8c'], [0.88, '#fbfcff'], [1, '#8a93b4']].forEach(([o, c]) => m.addColorStop(o, c));
        g.fillStyle = m;
        g.fillRect(0, 0, W, H);
    } else if (key === 'perlado') {
        polishFill(g, mix(color, '#ffffff', 0.45), W, H);
        const ir = g.createLinearGradient(0, 0, W, H);
        [[0, 'rgba(255,160,215,.6)'], [0.35, 'rgba(150,230,255,.55)'], [0.65, 'rgba(210,180,255,.55)'], [1, 'rgba(255,240,170,.55)']].forEach(([o, c]) => ir.addColorStop(o, c));
        g.fillStyle = ir;
        g.fillRect(0, 0, W, H);
    } else {
        polishFill(g, color, W, H);
    }
    if (key !== 'mate') {
        g.fillStyle = 'rgba(255,255,255,.88)';
        g.beginPath();
        g.ellipse(W * 0.3, H * 0.34, W * 0.06, H * 0.2, 0.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.beginPath();
        g.ellipse(W * 0.74, H * 0.62, W * 0.025, H * 0.12, 0.5, 0, Math.PI * 2);
        g.fill();
    } else {
        const f = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        f.addColorStop(0, 'rgba(255,255,255,.12)');
        f.addColorStop(1, 'rgba(60,40,80,.12)');
        g.fillStyle = f;
        g.fillRect(0, 0, W, H);
    }
    if (key === 'glitter') {
        const pts = [[.5, .18], [.72, .3], [.3, .55], [.58, .5], [.8, .66], [.42, .78], [.22, .3], [.64, .82], [.14, .66], [.86, .44], [.5, .66]];
        pts.forEach(([x, y], i) => {
            g.fillStyle = i % 3 ? '#ffffff' : '#fff3b0';
            if (i % 4 === 0) {
                g.save();
                g.translate(W * x, H * y);
                sparkle4(g, W * 0.1, 0.14);
                g.fill();
                g.restore();
            } else {
                g.beginPath();
                g.arc(W * x, H * y, W * 0.022, 0, Math.PI * 2);
                g.fill();
            }
        });
    }
    g.restore();
}

/** Vista previa redonda de un dibujo de fondo, con el color que se va a usar. */
export function patternSwatch(g, W, H, key, color) {
    const S = 150;
    g.save();
    g.beginPath();
    g.arc(W / 2, H / 2, Math.min(W, H) / 2, 0, Math.PI * 2);
    g.clip();
    g.scale(W / S, H / S);
    const bg = SOFT.has(key) ? '#f3cfcb' : '#fbeee8'; // las francesas se ven sobre una base rosa suave
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);
    PATTERNS[key](g, S, key === 'luna' ? S : S * 1.25, patternColor(key, color, bg)); // la luna va en la base: se muestra con la uña más corta
    g.restore();
}
