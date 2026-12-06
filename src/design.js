import { BARE, PATTERNS, makeCanvas, polishFill } from './art.js';

/** El diseño de una uña: color, dibujo de fondo, acabado y una capa de tinta (pincel + pegatinas). */
export class Design {
    constructor() {
        this.base = BARE;
        this.pattern = null; // {key, color}
        this.finish = 'brillo';
        this.ink = null; // canvas, lo crea el juego según el tamaño de la uña
        this.wipe = null; // {from, t}: la pincelada del esmalte
    }

    /** Cambia el tamaño de la capa de tinta (al cambiar de forma) sin perder lo dibujado. */
    sizeInk(w, h) {
        const next = makeCanvas(w, h);
        if (this.ink) next.getContext('2d').drawImage(this.ink, 0, 0, next.width, next.height);
        this.ink = next;
    }

    snapshot() {
        const ink = makeCanvas(this.ink.width, this.ink.height);
        ink.getContext('2d').drawImage(this.ink, 0, 0);
        return { base: this.base, pattern: this.pattern && { ...this.pattern }, finish: this.finish, ink };
    }

    restore(snap) {
        this.base = snap.base;
        this.pattern = snap.pattern && { ...snap.pattern };
        this.finish = snap.finish;
        this.wipe = null;
        const g = this.ink.getContext('2d');
        g.clearRect(0, 0, this.ink.width, this.ink.height);
        g.drawImage(snap.ink, 0, 0, this.ink.width, this.ink.height);
    }

    clear() {
        this.base = BARE;
        this.pattern = null;
        this.finish = 'brillo';
        this.wipe = null;
        this.ink.getContext('2d').clearRect(0, 0, this.ink.width, this.ink.height);
    }

    /** Color + dibujo de fondo (con la pincelada si el esmalte se está pasando). */
    renderBase(ctx, W, H) {
        const w = this.wipe;
        if (w && w.t < 1) {
            polishFill(ctx, w.from, W, H);
            const e = 1 - Math.pow(1 - w.t, 2.2);
            const y = H * (1.12 - e * 1.3);
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(0, H);
            ctx.lineTo(0, y + H * 0.05);
            ctx.quadraticCurveTo(W / 2, y - H * 0.07, W, y + H * 0.05);
            ctx.lineTo(W, H);
            ctx.closePath();
            ctx.clip();
            polishFill(ctx, this.base, W, H);
            ctx.restore();
        } else {
            polishFill(ctx, this.base, W, H);
        }
        if (this.pattern) PATTERNS[this.pattern.key](ctx, W, H, this.pattern.color);
    }
}
