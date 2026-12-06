// Todo el arte es vectorial (curvas), dibujado con Canvas 2D: dibujos de fondo, pegatinas,
// perlas, botellas de esmalte y adornos. Nada de imágenes ni de pixeles.

export const INK = '#1c1a1f';
export const BARE = '#f9e3da'; // uña sin esmalte

export const POLISH = [
    ['Crema', '#fff3e8'], ['Menta', '#8fdcc8'], ['Rosa chicle', '#f6a7c8'], ['Lavanda', '#a9a5ee'],
    ['Celeste', '#bdecfb'], ['Blanco', '#ffffff'], ['Negro', '#1c1a1f'], ['Cereza', '#d6283b'],
    ['Verde', '#2f9b7f'], ['Fucsia', '#ee5fa7'], ['Cielo', '#5aa4f0'], ['Lila', '#d3b2f2'],
    ['Dorado', '#e9c46a'], ['Nude', '#f0cdbd']
];
export const INKS = [
    ['Negro', '#1c1a1f'], ['Blanco', '#fffdf8'], ['Rosa', '#f5a3c7'], ['Menta', '#7fd6c2'],
    ['Lavanda', '#8f8fd6'], ['Cereza', '#d2323f'], ['Celeste', '#a9e6f8'], ['Verde', '#2f8a73'],
    ['Dorado', '#e9b93e'], ['Violeta', '#6b3fa0']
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

const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
export const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
export const luma = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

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

// ------------------------------------------------------------------ dibujos de fondo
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
    besos(ctx, W, H, c) {
        ctx.fillStyle = rgba(c, 0.9);
        let row = 0;
        for (let y = 26; y < H; y += 50, row++) {
            for (let x = row % 2 ? 22 : 56; x < W; x += 70) {
                lips(ctx, x, y, 18, (((row * 37 + x) % 7) - 3) * 0.12);
            }
        }
    },
    cuadros(ctx, W, H, c) {
        const n = 26;
        ctx.fillStyle = c;
        for (let j = 0; j * n < H; j++) for (let i = 0; i * n < W; i++) if ((i + j) % 2 === 0) ctx.fillRect(i * n, j * n, n, n);
    },
    cruz(ctx, W, H, c) {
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
    medias(ctx, W, H, c) {
        // rayas finas tipo medias
        ctx.fillStyle = c;
        for (let y = 0; y < H; y += 16) ctx.fillRect(0, y, W, 6);
    },
    puntas(ctx, W, H, c) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, H * 0.26);
        ctx.quadraticCurveTo(W / 2, H * 0.4, 0, H * 0.26);
        ctx.closePath();
        ctx.fill();
    },
    diagonal(ctx, W, H, c) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, H * 0.3);
        ctx.lineTo(0, H * 0.62);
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
    ['rayas', 'Rayas'], ['lunares', 'Lunares'], ['remolinos', 'Remolinos'], ['besos', 'Besos'],
    ['cuadros', 'Cuadros'], ['medias', 'Medias'], ['reja', 'Reja'], ['puntas', 'Francesa'],
    ['diagonal', 'Diagonal'], ['degradado', 'Degradé'], ['cruz', 'Punto cruz']
];

function lips(ctx, x, y, sz, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sz, sz);
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.bezierCurveTo(-0.9, -0.55, -0.3, -0.65, 0, -0.3);
    ctx.bezierCurveTo(0.3, -0.65, 0.9, -0.55, 1, 0);
    ctx.bezierCurveTo(0.7, 0.65, -0.7, 0.65, -1, 0);
    ctx.fill();
    ctx.restore();
}

// ------------------------------------------------------------------ pegatinas (dibujitos con borde)
const done = (g, fill, lw = 1.7) => {
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = lw;
    g.strokeStyle = INK;
    g.lineJoin = g.lineCap = 'round';
    g.stroke();
};
const dot = (g, x, y, r, fill) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    done(g, fill, 1.2);
};
const glint = (g, x, y, r) => {
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath();
    g.ellipse(x, y, r, r * 0.6, -0.6, 0, Math.PI * 2);
    g.fill();
};

export const STICKERS = {
    lazo(g, s, c) {
        for (const d of [-1, 1]) {
            g.beginPath();
            g.moveTo(0, 0);
            g.bezierCurveTo(d * 0.45 * s, -0.95 * s, d * 1.35 * s, -0.85 * s, d * 1.3 * s, 0);
            g.bezierCurveTo(d * 1.35 * s, 0.85 * s, d * 0.45 * s, 0.95 * s, 0, 0);
            done(g, c);
            g.beginPath();
            g.moveTo(d * 0.35 * s, 0);
            g.quadraticCurveTo(d * 0.8 * s, -0.25 * s, d * 1.0 * s, -0.1 * s);
            g.strokeStyle = 'rgba(28,26,31,.35)';
            g.lineWidth = 1;
            g.stroke();
        }
        g.beginPath();
        g.moveTo(-0.15 * s, 0.1 * s); g.lineTo(-0.5 * s, 1.15 * s); g.lineTo(-0.05 * s, 0.9 * s); g.closePath();
        done(g, c);
        g.beginPath();
        g.moveTo(0.15 * s, 0.1 * s); g.lineTo(0.5 * s, 1.15 * s); g.lineTo(0.05 * s, 0.9 * s); g.closePath();
        done(g, c);
        g.beginPath();
        g.ellipse(0, 0, 0.26 * s, 0.3 * s, 0, 0, Math.PI * 2);
        done(g, c);
        glint(g, -0.06 * s, -0.1 * s, 0.1 * s);
    },
    corazon(g, s, c) {
        g.beginPath();
        g.moveTo(0, 0.95 * s);
        g.bezierCurveTo(-1.45 * s, -0.1 * s, -1.0 * s, -1.05 * s, 0, -0.38 * s);
        g.bezierCurveTo(1.0 * s, -1.05 * s, 1.45 * s, -0.1 * s, 0, 0.95 * s);
        done(g, c);
        glint(g, -0.5 * s, -0.4 * s, 0.2 * s);
    },
    mariposa(g, s, c) {
        for (const d of [-1, 1]) {
            g.beginPath();
            g.moveTo(0, -0.1 * s);
            g.bezierCurveTo(d * 0.5 * s, -1.3 * s, d * 1.6 * s, -1.0 * s, d * 1.25 * s, -0.1 * s);
            g.bezierCurveTo(d * 1.1 * s, 0.25 * s, d * 0.4 * s, 0.1 * s, 0, -0.1 * s);
            done(g, c);
            g.beginPath();
            g.moveTo(0, 0.05 * s);
            g.bezierCurveTo(d * 0.5 * s, 0.1 * s, d * 1.1 * s, 0.3 * s, d * 0.95 * s, 0.85 * s);
            g.bezierCurveTo(d * 0.6 * s, 1.1 * s, d * 0.1 * s, 0.6 * s, 0, 0.05 * s);
            done(g, c);
            dot(g, d * 0.85 * s, -0.5 * s, 0.17 * s, 'rgba(255,255,255,.8)');
            g.beginPath();
            g.moveTo(d * 0.08 * s, -0.55 * s);
            g.quadraticCurveTo(d * 0.35 * s, -1.2 * s, d * 0.6 * s, -1.25 * s);
            g.lineWidth = 1.3;
            g.strokeStyle = INK;
            g.stroke();
        }
        g.beginPath();
        g.roundRect ? g.roundRect(-0.11 * s, -0.6 * s, 0.22 * s, 1.35 * s, 0.11 * s) : g.rect(-0.11 * s, -0.6 * s, 0.22 * s, 1.35 * s);
        done(g, INK, 1);
    },
    diente(g, s, c) {
        g.beginPath();
        g.moveTo(-0.85 * s, -0.55 * s);
        g.bezierCurveTo(-0.85 * s, -1.05 * s, -0.35 * s, -1.0 * s, 0, -0.75 * s);
        g.bezierCurveTo(0.35 * s, -1.0 * s, 0.85 * s, -1.05 * s, 0.85 * s, -0.55 * s);
        g.bezierCurveTo(0.85 * s, -0.1 * s, 0.55 * s, 0.2 * s, 0.5 * s, 0.6 * s);
        g.bezierCurveTo(0.45 * s, 1.15 * s, 0.2 * s, 1.15 * s, 0.15 * s, 0.6 * s);
        g.bezierCurveTo(0.1 * s, 0.3 * s, -0.1 * s, 0.3 * s, -0.15 * s, 0.6 * s);
        g.bezierCurveTo(-0.2 * s, 1.15 * s, -0.45 * s, 1.15 * s, -0.5 * s, 0.6 * s);
        g.bezierCurveTo(-0.55 * s, 0.2 * s, -0.85 * s, -0.1 * s, -0.85 * s, -0.55 * s);
        done(g, c === INK ? '#fffdf8' : c);
        glint(g, -0.45 * s, -0.5 * s, 0.2 * s);
        dot(g, -0.28 * s, -0.12 * s, 0.13 * s, '#bfe9ff');
        dot(g, 0.26 * s, -0.12 * s, 0.13 * s, '#ffd1e6');
    },
    cruz(g, s, c) {
        const a = 0.32 * s;
        g.beginPath();
        g.moveTo(-a, -1.2 * s); g.lineTo(a, -1.2 * s); g.lineTo(a, -a * 1.4); g.lineTo(0.85 * s, -a * 1.4);
        g.lineTo(0.85 * s, a * 0.6); g.lineTo(a, a * 0.6); g.lineTo(a, 1.25 * s); g.lineTo(-a, 1.25 * s);
        g.lineTo(-a, a * 0.6); g.lineTo(-0.85 * s, a * 0.6); g.lineTo(-0.85 * s, -a * 1.4); g.lineTo(-a, -a * 1.4);
        g.closePath();
        done(g, c);
        const stud = luma(c) < 0.5 ? '#e7ecf6' : '#6a7390';
        [[0, -0.9], [0, 0.9], [-0.55, -0.4], [0.55, -0.4], [0, -0.4]].forEach(([x, y]) => dot(g, x * s, y * s, 0.11 * s, stud));
    },
    destello(g, s, c) {
        g.beginPath();
        g.moveTo(0, -1.25 * s);
        g.quadraticCurveTo(0.12 * s, -0.12 * s, 1.25 * s, 0);
        g.quadraticCurveTo(0.12 * s, 0.12 * s, 0, 1.25 * s);
        g.quadraticCurveTo(-0.12 * s, 0.12 * s, -1.25 * s, 0);
        g.quadraticCurveTo(-0.12 * s, -0.12 * s, 0, -1.25 * s);
        done(g, c);
    },
    alfiler(g, s, c) {
        const path = () => {
            g.beginPath();
            g.moveTo(-0.9 * s, -0.35 * s);
            g.lineTo(0.8 * s, -0.35 * s);
            g.bezierCurveTo(1.35 * s, -0.35 * s, 1.35 * s, 0.35 * s, 0.8 * s, 0.35 * s);
            g.lineTo(-0.7 * s, 0.35 * s);
            g.bezierCurveTo(-1.15 * s, 0.35 * s, -1.15 * s, -0.05 * s, -0.8 * s, -0.05 * s);
            g.lineTo(0.55 * s, -0.05 * s);
        };
        g.lineCap = g.lineJoin = 'round';
        path(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
        path(); g.strokeStyle = c; g.lineWidth = 3; g.stroke();
        glint(g, -0.2 * s, -0.35 * s, 0.14 * s);
    },
    labios(g, s, c) {
        g.beginPath();
        g.moveTo(-1.25 * s, 0);
        g.bezierCurveTo(-1.1 * s, -0.7 * s, -0.4 * s, -0.85 * s, 0, -0.4 * s);
        g.bezierCurveTo(0.4 * s, -0.85 * s, 1.1 * s, -0.7 * s, 1.25 * s, 0);
        g.bezierCurveTo(0.9 * s, 0.85 * s, -0.9 * s, 0.85 * s, -1.25 * s, 0);
        done(g, c);
        g.beginPath();
        g.moveTo(-1.2 * s, 0.02 * s);
        g.quadraticCurveTo(0, 0.28 * s, 1.2 * s, 0.02 * s);
        g.lineWidth = 1.3;
        g.strokeStyle = INK;
        g.stroke();
        glint(g, -0.4 * s, -0.4 * s, 0.17 * s);
    }
};
export const STICKER_LIST = [
    ['lazo', 'Lazo'], ['corazon', 'Corazón'], ['mariposa', 'Mariposa'], ['destello', 'Destello'],
    ['diente', 'Diente'], ['cruz', 'Cruz'], ['alfiler', 'Alfiler'], ['labios', 'Labios']
];
export const BEAD_LIST = [
    ['perla', 'Perla', '#fff4f0'], ['rosa', 'Bolita rosa', '#f58db8'],
    ['menta', 'Bolita menta', '#7fd6c2'], ['gema', 'Gema', '#e9f6ff']
];

export function stampSticker(ctx, key, cx, cy, scale, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = ctx.lineCap = 'round';
    STICKERS[key](ctx, 23 * scale, color);
    ctx.restore();
}

/** Perlas y gemas con sombrita y brillo. */
export function stampBead(ctx, type, cx, cy, scale = 1) {
    const hex = BEAD_LIST.find((b) => b[0] === type)[2];
    const r = 10.5 * scale;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(28,26,31,.26)';
    ctx.beginPath();
    ctx.ellipse(r * 0.2, r * 0.32, r * 1.05, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    if (type === 'gema') {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 2;
            ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
        }
        ctx.closePath();
        const g = ctx.createLinearGradient(-r, -r, r, r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#cfe9ff'); g.addColorStop(0.7, '#ffd9f0'); g.addColorStop(1, '#9fc6ee');
        done(ctx, g, 1.3);
        ctx.strokeStyle = 'rgba(28,26,31,.4)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-r, -r * 0.55); ctx.lineTo(r * 0.5, r * 0.6);
        ctx.moveTo(r, -r * 0.55); ctx.lineTo(-r * 0.5, r * 0.6);
        ctx.moveTo(0, -r * 1.1); ctx.lineTo(0, r * 1.1);
        ctx.stroke();
    } else {
        const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.3, hex);
        g.addColorStop(1, type === 'perla' ? '#e2cccd' : shade(hex, 0.72));
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        done(ctx, g, 1.3);
        glint(ctx, -r * 0.36, -r * 0.4, r * 0.22);
    }
    ctx.restore();
}

// ------------------------------------------------------------------ botella de esmalte
export function drawBottle(g, W, H, color, selected = false) {
    const cx = W / 2;
    const bw = W * 0.62;
    const bh = H * 0.5;
    const by = H - bh - 2;
    const capW = W * 0.26;
    const capH = H * 0.34;
    g.lineJoin = g.lineCap = 'round';
    // cuello + tapa
    g.fillStyle = '#d9dde6';
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.rect(cx - capW * 0.5, by - H * 0.1, capW, H * 0.12);
    g.fill();
    g.stroke();
    g.fillStyle = INK;
    g.beginPath();
    const capX = cx - capW / 2;
    const capY = by - H * 0.1 - capH;
    g.roundRect ? g.roundRect(capX - 1, capY, capW + 2, capH, 3) : g.rect(capX - 1, capY, capW + 2, capH);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.28)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(capX + capW * 0.3, capY + 3);
    g.lineTo(capX + capW * 0.3, capY + capH - 3);
    g.stroke();
    // frasco
    g.beginPath();
    const x = cx - bw / 2;
    if (g.roundRect) g.roundRect(x, by, bw, bh, [W * 0.1, W * 0.1, W * 0.14, W * 0.14]);
    else g.rect(x, by, bw, bh);
    const lg = g.createLinearGradient(x, 0, x + bw, 0);
    lg.addColorStop(0, shade(color, 0.86));
    lg.addColorStop(0.35, color);
    lg.addColorStop(1, shade(color, 0.8));
    g.fillStyle = lg;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.7;
    g.stroke();
    // brillo del vidrio
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.beginPath();
    g.roundRect ? g.roundRect(x + bw * 0.14, by + bh * 0.14, bw * 0.13, bh * 0.58, bw * 0.065) : g.rect(x + bw * 0.14, by + bh * 0.14, bw * 0.13, bh * 0.58);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath();
    g.arc(x + bw * 0.2, by + bh * 0.82, bw * 0.05, 0, Math.PI * 2);
    g.fill();
}

// ------------------------------------------------------------------ adornos de la hoja
/** Remate de reja de hierro, con rulos, a mano alzada (curvas suaves). */
export function drawIronTop(g, cx, y, w, color) {
    g.save();
    g.translate(cx, y);
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = 1.9;
    g.lineCap = g.lineJoin = 'round';
    const k = w / 260;
    g.scale(k, k);
    const half = () => {
        g.beginPath();
        g.moveTo(0, 22);
        g.bezierCurveTo(-18, 4, -48, 4, -54, 24);
        g.stroke();
        spiral(g, -52, 32, 10, -1, 1.7, -Math.PI / 2 + 0.2);
        g.beginPath();
        g.moveTo(0, 34);
        g.bezierCurveTo(-24, 24, -66, 36, -82, 28);
        g.stroke();
        spiral(g, -84, 36, 7.5, 1, 1.6, -Math.PI / 2);
        g.beginPath();
        g.moveTo(-86, 42);
        g.bezierCurveTo(-108, 50, -118, 38, -128, 42);
        g.stroke();
        spiral(g, -128, 49, 6, -1, 1.5, -Math.PI / 2);
        g.beginPath();
        g.arc(-30, 20, 2.2, 0, Math.PI * 2);
        g.fill();
    };
    half();
    g.scale(-1, 1);
    half();
    g.scale(-1, 1);
    g.beginPath();
    g.moveTo(0, 2); g.lineTo(0, 50);
    g.moveTo(-5, 12); g.lineTo(0, 0); g.lineTo(5, 12);
    g.moveTo(-132, 56); g.lineTo(132, 56);
    g.stroke();
    g.beginPath();
    g.arc(0, 28, 3.2, 0, Math.PI * 2);
    g.fill();
    g.restore();
}

/** Ruidito de papel / fieltro, se genera una sola vez. */
export function noiseTile(size, rgb, alpha, seed = 3) {
    const c = makeCanvas(size, size);
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < img.data.length; i += 4) {
        const v = rnd();
        const k = v > 0.5 ? 255 : 0;
        img.data[i] = k; img.data[i + 1] = k; img.data[i + 2] = k;
        img.data[i + 3] = Math.abs(v - 0.5) * 2 * alpha * 255;
    }
    g.putImageData(img, 0, 0);
    g.strokeStyle = `rgba(${rgb},${alpha * 0.9})`;
    g.lineWidth = 0.7;
    for (let i = 0; i < size * 0.9; i++) { // pelusitas del fieltro
        const x = rnd() * size, y = rnd() * size, a = rnd() * Math.PI * 2, l = 2 + rnd() * 5;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    return c;
}
