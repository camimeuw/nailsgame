import { BITMAPS, drawBitmap, bitmapSize } from './pixel.js';

// Tamaño de la textura de la uña (cuticula abajo, punta arriba)
export const TEX_W = 256;
export const TEX_H = 448;

export const makeCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
};

// ---------- paletas (sacadas de las referencias) ----------
export const POLISH = [
    ['Crema', '#fff4ea'], ['Menta', '#8fe3cf'], ['Rosa chicle', '#f7a8cb'], ['Lavanda', '#a9a4ec'],
    ['Celeste', '#bfeefc'], ['Blanco', '#ffffff'], ['Negro', '#1d1722'], ['Cereza', '#d6283b'],
    ['Verde', '#2f9b7f'], ['Fucsia', '#ee5fa7'], ['Cielo', '#5aa4f0'], ['Lila', '#d3b2f2'],
    ['Dorado', '#e9c46a'], ['Nude', '#f3d7c9']
];
export const INKS = [
    ['Negro', '#1d1722'], ['Blanco', '#fffaf4'], ['Rosa', '#f5a3c7'], ['Menta', '#7fd6c2'],
    ['Lavanda', '#8f8fd6'], ['Cereza', '#d2323f'], ['Celeste', '#b5ecfb'], ['Verde', '#2f8a73'],
    ['Dorado', '#f2c14e'], ['Violeta', '#6b3fa0']
];

// ---------- dibujos de fondo ----------
const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

function spiral(ctx, cx, cy, r0, dir, turns) {
    const theta0 = dir > 0 ? Math.PI : 0;
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const th = theta0 + dir * t * turns * Math.PI * 2;
        const r = r0 * (1 - 0.86 * t);
        const x = cx + Math.cos(th) * r;
        const y = cy + Math.sin(th) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
}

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

const RING = ['#######', '#.....#', '#.###.#', '#.#.#.#', '#.#...#', '#.#####', '#......'];

export const PATTERNS = {
    rayas(ctx, W, H, c) {
        const s = W / 512;
        ctx.fillStyle = c;
        for (let y = 24 * s; y < H; y += 72 * s) ctx.fillRect(0, y, W, 34 * s);
    },
    lunares(ctx, W, H, c) {
        const s = W / 512;
        ctx.fillStyle = c;
        let row = 0;
        for (let y = 30 * s; y < H + 40 * s; y += 62 * s, row++) {
            for (let x = (row % 2 ? 0 : 36 * s); x < W + 40 * s; x += 72 * s) {
                ctx.beginPath();
                ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    },
    remolinos(ctx, W, H, c) {
        const s = W / 512;
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        ctx.lineWidth = 9 * s;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // tallo central ondulado
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
            const y = H * (1 - i / 40);
            const x = W / 2 + Math.sin((i / 40) * Math.PI * 2.4) * 34 * s;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        const stemX = (y) => W / 2 + Math.sin(((H - y) / H) * Math.PI * 2.4) * 34 * s;
        const ys = [0.86, 0.7, 0.54, 0.38, 0.22, 0.08];
        ys.forEach((fy, i) => {
            const dir = i % 2 ? -1 : 1;
            const y = H * fy;
            const r0 = (60 - i * 3) * s;
            const x0 = stemX(y);
            spiral(ctx, x0 + dir * r0, y - 8 * s, r0, dir, 1.6);
        });
    },
    besos(ctx, W, H, c) {
        const s = W / 512;
        ctx.fillStyle = rgba(c, 0.85);
        let row = 0;
        for (let y = 60 * s; y < H; y += 120 * s, row++) {
            for (let x = (row % 2 ? 50 * s : 130 * s); x < W; x += 170 * s) {
                lips(ctx, x, y, 44 * s, ((row * 37 + x) % 7 - 3) * 0.12);
            }
        }
    },
    cuadros(ctx, W, H, c) {
        const s = W / 512;
        const n = 64 * s;
        ctx.fillStyle = c;
        for (let j = 0; j * n < H; j++) {
            for (let i = 0; i * n < W; i++) if ((i + j) % 2 === 0) ctx.fillRect(i * n, j * n, n, n);
        }
    },
    cruz(ctx, W, H, c) {
        const s = W / 512;
        const n = 26 * s;
        ctx.strokeStyle = c;
        ctx.lineWidth = 5 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let y = n; y < H; y += n * 1.9) {
            for (let x = n; x < W; x += n * 1.9) {
                ctx.moveTo(x - n * 0.45, y - n * 0.45);
                ctx.lineTo(x + n * 0.45, y + n * 0.45);
                ctx.moveTo(x + n * 0.45, y - n * 0.45);
                ctx.lineTo(x - n * 0.45, y + n * 0.45);
            }
        }
        ctx.stroke();
    },
    reja(ctx, W, H, c) {
        const cell = 11 * (W / 512);
        const px = (i, j) => ctx.fillRect(i * cell + 0.5, j * cell + 0.5, cell - 1, cell - 1);
        ctx.fillStyle = c;
        const cols = Math.ceil(W / cell);
        const rows = Math.ceil(H / cell);
        const bars = [4, 15, 26, 37];
        const rails = [8, 22, 60, 62];
        rails.forEach((r) => {
            for (let i = 0; i < cols; i++) px(i, r);
        });
        bars.forEach((b) => {
            for (let j = 8; j < rows; j++) px(b, j);
        });
        // arquitos de espirales entre barrotes
        [9.5, 20.5, 31.5].forEach((cx) => {
            RING.forEach((row, j) => {
                for (let i = 0; i < row.length; i++) if (row[i] === '#') px(Math.round(cx - 3) + i, 11 + j);
            });
            RING.forEach((row, j) => {
                for (let i = 0; i < row.length; i++) if (row[i] === '#') px(Math.round(cx - 3) + i, 25 + j);
            });
        });
        // puntas de lanza arriba
        bars.forEach((b) => {
            px(b, 6);
            px(b, 7);
            px(b - 1, 7);
            px(b + 1, 7);
        });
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
    ['cuadros', 'Cuadros'], ['cruz', 'Punto cruz'], ['reja', 'Reja'], ['puntas', 'Francesa'],
    ['diagonal', 'Diagonal'], ['degradado', 'Degradé']
];

// ---------- pegatinas ----------
export const STICKER_LIST = [
    ['lazo', 'Lazo'], ['corazon', 'Corazón'], ['mariposa', 'Mariposa'], ['destello', 'Destello'],
    ['diente', 'Diente'], ['cruz', 'Cruz'], ['conejo', 'Conejito']
];
export const BEAD_LIST = [
    ['perla', 'Perla', '#fff4f0'], ['rosa', 'Bolita rosa', '#f58db8'],
    ['menta', 'Bolita menta', '#7fd6c2'], ['gema', 'Gema', '#e9f6ff']
];

const BEAD_R = { perla: 0.052, rosa: 0.056, menta: 0.056, gema: 0.05 };

/** Perlas y gemas: se pintan en la textura (con su brillito), así no suman draw calls. */
export function stampBead(ctx, type, cx, cy, scale = 1) {
    const hex = BEAD_LIST.find((b) => b[0] === type)[2];
    const r = BEAD_R[type] * TEX_W * scale;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(29,23,34,.28)'; // sombrita
    ctx.beginPath();
    ctx.ellipse(r * 0.18, r * 0.3, r * 1.05, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    if (type === 'gema') {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 2;
            ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
        }
        ctx.closePath();
        const g = ctx.createLinearGradient(-r, -r, r, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, '#cfe9ff');
        g.addColorStop(0.7, '#ffd9f0');
        g.addColorStop(1, '#9fc6ee');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = '#1d1722';
        ctx.lineWidth = Math.max(1, r * 0.16);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(29,23,34,.45)';
        ctx.lineWidth = Math.max(0.8, r * 0.08);
        ctx.beginPath();
        ctx.moveTo(-r, -r * 0.55); ctx.lineTo(r * 0.5, r * 0.6); ctx.moveTo(r, -r * 0.55); ctx.lineTo(-r * 0.5, r * 0.6);
        ctx.moveTo(0, -r * 1.1); ctx.lineTo(0, r * 1.1);
        ctx.stroke();
    } else {
        const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.3, hex);
        g.addColorStop(1, type === 'perla' ? '#e4cfd0' : shade(hex));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1d1722';
        ctx.lineWidth = Math.max(1, r * 0.16);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.36, -r * 0.4, r * 0.2, r * 0.13, -0.7, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const k = 0.72;
    return `rgb(${Math.round((n >> 16) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round((n & 255) * k)})`;
}

export function stampSticker(ctx, key, cx, cy, scale, color) {
    const rows = BITMAPS[key];
    const [w, h] = bitmapSize(rows);
    const cell = 8.5 * scale * (TEX_W / 512);
    drawBitmap(ctx, rows, cx - (w * cell) / 2, cy - (h * cell) / 2, cell, color, { mode: 'stitch' });
}

// ---------- acabados ----------
export const FINISHES = [
    ['brillo', 'Brillo'], ['mate', 'Mate'], ['glitter', 'Glitter'], ['cromo', 'Cromo'], ['perlado', 'Perlado']
];

// ---------- el diseño de una uña ----------
export class Design {
    constructor() {
        this.base = '#fff4ea';
        this.pattern = null; // {key, color}
        this.finish = 'brillo';
        this.ink = makeCanvas(TEX_W, TEX_H);
        this.wipe = null; // {from, t}: la pincelada del esmalte
    }

    snapshot() {
        const ink = makeCanvas(TEX_W, TEX_H);
        ink.getContext('2d').drawImage(this.ink, 0, 0);
        return { base: this.base, pattern: this.pattern && { ...this.pattern }, finish: this.finish, ink };
    }

    restore(snap) {
        this.base = snap.base;
        this.pattern = snap.pattern && { ...snap.pattern };
        this.finish = snap.finish;
        this.wipe = null;
        const ctx = this.ink.getContext('2d');
        ctx.clearRect(0, 0, TEX_W, TEX_H);
        ctx.drawImage(snap.ink, 0, 0);
    }

    clear() {
        this.base = '#fff4ea';
        this.pattern = null;
        this.finish = 'brillo';
        this.wipe = null;
        this.ink.getContext('2d').clearRect(0, 0, TEX_W, TEX_H);
    }

    renderBase(ctx, W = TEX_W, H = TEX_H) {
        const w = this.wipe;
        if (w && w.t < 1) {
            // el esmalte nuevo sube desde la cutícula, con el borde curvo del pincel
            ctx.fillStyle = w.from;
            ctx.fillRect(0, 0, W, H);
            const e = 1 - Math.pow(1 - w.t, 2.2);
            const y = H * (1.12 - e * 1.3);
            ctx.fillStyle = this.base;
            ctx.beginPath();
            ctx.moveTo(0, H);
            ctx.lineTo(0, y + H * 0.05);
            ctx.quadraticCurveTo(W / 2, y - H * 0.07, W, y + H * 0.05);
            ctx.lineTo(W, H);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.fillStyle = this.base;
            ctx.fillRect(0, 0, W, H);
        }
        if (this.pattern) PATTERNS[this.pattern.key](ctx, W, H, this.pattern.color);
    }

    renderFull(ctx, W = TEX_W, H = TEX_H) {
        this.renderBase(ctx, W, H);
        ctx.drawImage(this.ink, 0, 0, W, H);
    }
}
