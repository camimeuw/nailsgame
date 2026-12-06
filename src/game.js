import { SHAPES, FINGER, nailPath, nailHalf } from './shapes.js';
import { makeCanvas, luma, mix, rgba } from './art.js';

// Canvas 2D puro: no hay WebGL que se pueda romper ni motor que cargar.
// Solo se vuelve a dibujar cuando algo cambia (pintar, mover el dedo/mouse, animaciones).

// El óvalo de la blonda (public/lace.webp), como fracción de la bandeja: centro y semiejes.
// Las uñas se agrandan hasta casi tocar el borde de ese óvalo y quedan centradas adentro.
export const OVAL = { cx: 0.494, cy: 0.4975, a: 0.372, b: 0.318 };

export const nailName = (i) => `${FINGER[i % 5].name} ${i < 5 ? 'izq.' : 'der.'}`;

const TEXU = 210; // px de textura por "unidad" (el ancho del pulgar)
const GAP = 0.17; // espacio entre uñas
const SPARKS = 110;

export function createGame({ canvas, stage, lace, designs, shapeKey }) {
    const ctx = canvas.getContext('2d');
    const hit = makeCanvas(2, 2).getContext('2d');
    hit.lineWidth = 18;
    let dpr = 1;
    let cw = 300;
    let ch = 300;
    let U = 60;
    let shape = shapeKey;
    let raf = 0;
    let last = performance.now();
    const t0 = last;
    const light = { x: -0.35, y: -0.25, tx: -0.35, ty: -0.25, intro: true };
    let particles = [];
    let hover = -1;
    let still = false; // para sacar la foto del set sin movimientos

    // ------------------------------------------------------------------ las 10 uñas
    const nails = designs.map((design, i) => ({
        i, design, f: FINGER[i % 5], hand: i < 5 ? 0 : 1,
        w: 0, h: 0, path: null, cache: makeCanvas(2, 2), cg: null, x: 0, y: 0, s: 1, hov: 0, dirty: true,
        sparks: Array.from({ length: SPARKS }, (_, k) => seeded(i * 101 + k))
    }));

    function seeded(n) {
        let s = (n * 9301 + 49297) % 233280;
        const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
        return { x: r(), y: r(), r: 1.1 + r() * 2.1, ph: r(), c: ['#ffffff', '#ffe3f1', '#dff6ff', '#fff4bd', '#eadcff'][Math.floor(r() * 5)] };
    }

    function build() {
        const Lr = SHAPES[shape].Lr;
        for (const n of nails) {
            n.w = Math.round(TEXU * n.f.w);
            n.h = Math.round(TEXU * Lr * n.f.l);
            n.path = nailPath(shape, n.w, n.h);
            n.cache.width = n.w;
            n.cache.height = n.h;
            n.cg = n.cache.getContext('2d');
            n.design.sizeInk(n.w, n.h);
            n.dirty = true;
        }
        layout();
    }

    function layout() {
        const Lr = SHAPES[shape].Lr;
        const gapY = 0.34; // aire entre las dos manos
        const ex = OVAL.a * cw;
        const ey = OVAL.b * ch;
        // Con una separación horizontal gx entre dedos: posiciones con U = 1 (centro de las 10 uñas en 0, 0) y
        // cuánto se pueden agrandar sin salirse del óvalo (se miden los bordes reales de cada uña).
        const fit = (gx) => {
            const rowW = FINGER.reduce((a, f) => a + f.w, 0) + gx * 4;
            let worst = 1e-6;
            const pos = nails.map((n) => {
                let x = -rowW / 2;
                for (let k = 0; k < n.i % 5; k++) x += FINGER[k].w + gx;
                const base = n.hand ? Lr + gapY / 2 : -gapY / 2;
                const p = { x, base, w: n.f.w, h: Lr * n.f.l };
                for (let k = 0; k <= 8; k++) {
                    const t = k / 8;
                    const hw = nailHalf(shape, t, p.w, p.h) * p.w;
                    const y = base - t * p.h;
                    for (const px of [x + p.w / 2 - hw, x + p.w / 2 + hw]) worst = Math.max(worst, (px / ex) ** 2 + (y / ey) ** 2);
                }
                return p;
            });
            return { U: 1.05 / Math.sqrt(worst), pos };
        };
        // el óvalo es apaisado: los dedos se separan todo lo que se pueda sin achicar las uñas
        let best = fit(GAP);
        const U0 = best.U;
        for (let gx = GAP + 0.05; gx <= 1.4; gx += 0.05) {
            const f = fit(gx);
            if (f.U < U0 * 0.985) break;
            best = f;
        }
        U = Math.max(10, best.U);
        const cx = OVAL.cx * cw;
        const cy = OVAL.cy * ch;
        nails.forEach((n, i) => {
            const p = best.pos[i];
            n.s = U / TEXU;
            n.x = cx + p.x * U;
            n.y = cy + (p.base - p.h) * U;
        });
    }

    // ------------------------------------------------------------------ componer la uña (sin brillos)
    function compose(n) {
        const g = n.cg;
        const { w, h, design } = n;
        g.clearRect(0, 0, w, h);
        g.save();
        g.clip(n.path);
        design.renderBase(g, w, h);
        if (design.finish === 'cromo') {
            const m = g.createLinearGradient(0, 0, w * 0.9, h * 0.5);
            [[0, '#59607f'], [0.2, '#ffffff'], [0.36, '#7d86a8'], [0.52, '#eef1ff'], [0.7, '#69718f'], [0.86, '#f8f9ff'], [1, '#8790b2']]
                .forEach(([o, c]) => m.addColorStop(o, c));
            g.globalCompositeOperation = 'overlay';
            g.fillStyle = m;
            g.fillRect(0, 0, w, h);
            g.globalCompositeOperation = 'source-over';
        }
        g.drawImage(design.ink, 0, 0, w, h);
        g.restore();
    }

    // ------------------------------------------------------------------ brillos (cambian con la luz)
    function lighting(g, n) {
        const { w, h, design } = n;
        const f = design.finish;
        const L = light;
        const base = design.base;
        const lum = luma(base);
        const gloss = { brillo: 1, mate: 0, glitter: 0.8, cromo: 1.15, perlado: 1 }[f];
        const shadowTone = mix(base, '#4a2236', 0.6);

        // volumen: la uña es curva, así que los costados quedan más oscuros y el centro más claro
        const cyl = g.createLinearGradient(0, 0, w, 0);
        cyl.addColorStop(0, rgba(shadowTone, f === 'mate' ? 0.3 : 0.4));
        cyl.addColorStop(0.17, rgba(shadowTone, 0));
        cyl.addColorStop(0.5 + 0.12 * L.x, `rgba(255,255,255,${0.1 * (gloss || 0.5) * (0.4 + 0.6 * Math.min(1, lum * 1.4))})`);
        cyl.addColorStop(0.83, rgba(shadowTone, 0));
        cyl.addColorStop(1, rgba(shadowTone, f === 'mate' ? 0.34 : 0.46));
        g.fillStyle = cyl;
        g.fillRect(0, 0, w, h);
        // borde del esmalte, con el tono del propio color
        g.save();
        g.lineWidth = w * 0.09;
        g.strokeStyle = rgba(shadowTone, 0.1 + 0.1 * (1 - lum));
        g.stroke(n.path);
        g.restore();
        // luz de domo del gel
        const dome = (f === 'mate' ? 0.12 : 0.34 * gloss) * (0.45 + 0.55 * Math.min(1, lum * 1.4));
        const rg = g.createRadialGradient(w * (0.4 + 0.08 * L.x), h * (0.58 + 0.05 * L.y), 0, w * (0.4 + 0.08 * L.x), h * (0.58 + 0.05 * L.y), w * 1.0);
        rg.addColorStop(0, `rgba(255,255,255,${dome})`);
        rg.addColorStop(0.55, `rgba(255,255,255,${dome * 0.2})`);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg;
        g.fillRect(0, 0, w, h);
        // reflejo cerca de la cutícula
        const cg = g.createLinearGradient(0, h, 0, h * 0.72);
        cg.addColorStop(0, `rgba(255,255,255,${0.24 * (f === 'mate' ? 0.4 : 1)})`);
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = cg;
        g.fillRect(0, h * 0.72, w, h * 0.28);
        // reflejo del ambiente (rosado) abajo a la derecha
        const env = g.createRadialGradient(w * 0.85, h * 0.9, 0, w * 0.85, h * 0.9, w * 0.9);
        env.addColorStop(0, `rgba(255,205,235,${f === 'mate' ? 0.08 : 0.2})`);
        env.addColorStop(1, 'rgba(255,205,235,0)');
        g.fillStyle = env;
        g.fillRect(0, 0, w, h);

        if (f === 'perlado') {
            const ir = g.createLinearGradient(w * (0.1 + 0.4 * L.x), 0, w * (0.9 + 0.4 * L.x), h);
            ir.addColorStop(0, 'rgba(255,170,220,.34)');
            ir.addColorStop(0.3, 'rgba(150,230,255,.34)');
            ir.addColorStop(0.62, 'rgba(210,180,255,.34)');
            ir.addColorStop(1, 'rgba(255,240,170,.32)');
            g.fillStyle = ir;
            g.fillRect(0, 0, w, h);
        }
        if (f === 'mate') return;

        // reflejo largo de ventana (el brillo principal)
        const sx = w * (0.27 + 0.07 * L.x);
        const len = h * 0.56;
        const sw = w * 0.1;
        g.save();
        g.translate(sx, h * 0.5);
        g.rotate(0.025 + 0.05 * L.x);
        const sg = g.createLinearGradient(0, -len / 2, 0, len / 2);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.18, `rgba(255,255,255,${0.92 * Math.min(1, gloss)})`);
        sg.addColorStop(0.7, `rgba(255,255,255,${0.55 * Math.min(1, gloss)})`);
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = sg;
        g.beginPath();
        if (g.roundRect) g.roundRect(-sw / 2, -len / 2, sw, len, sw / 2);
        else g.rect(-sw / 2, -len / 2, sw, len);
        g.fill();
        g.restore();
        // reflejo finito del otro lado
        g.save();
        g.translate(w * (0.74 + 0.05 * L.x), h * 0.52);
        g.rotate(0.02);
        const tg = g.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
        tg.addColorStop(0, 'rgba(255,255,255,0)');
        tg.addColorStop(0.5, `rgba(255,255,255,${0.4 * Math.min(1, gloss)})`);
        tg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = tg;
        g.fillRect(-w * 0.017, -len * 0.3, w * 0.034, len * 0.6);
        g.restore();
        // puntito de luz
        g.fillStyle = 'rgba(255,255,255,.95)';
        g.beginPath();
        g.ellipse(w * (0.34 + 0.07 * L.x), h * 0.2, w * 0.05, w * 0.022, -0.55, 0, Math.PI * 2);
        g.fill();

        if (f === 'cromo') {
            const bg = g.createLinearGradient(0, 0, w, 0);
            bg.addColorStop(0, 'rgba(255,255,255,0)');
            bg.addColorStop(0.5 + 0.3 * L.x, 'rgba(255,255,255,.5)');
            bg.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = bg;
            g.fillRect(0, 0, w, h);
        }
        if (f === 'glitter') {
            for (const sp of n.sparks) {
                const a = Math.pow(Math.max(0, Math.sin(sp.ph * 6.283 + L.x * 5 + L.y * 3)), 3);
                const alpha = 0.55 + 0.45 * a;
                g.globalAlpha = alpha;
                g.fillStyle = sp.c;
                const x = sp.x * w;
                const y = sp.y * h;
                g.beginPath();
                g.arc(x, y, sp.r * (0.7 + 0.5 * a), 0, Math.PI * 2);
                g.fill();
                if (a > 0.78 && sp.r > 1.5) {
                    g.strokeStyle = sp.c;
                    g.lineWidth = 0.9;
                    g.beginPath();
                    g.moveTo(x - 4.5, y); g.lineTo(x + 4.5, y);
                    g.moveTo(x, y - 4.5); g.lineTo(x, y + 4.5);
                    g.stroke();
                }
            }
            g.globalAlpha = 1;
        }
    }

    // ------------------------------------------------------------------ dibujar todo
    function paint(g, scale, { shadows = true } = {}) {
        g.setTransform(scale, 0, 0, scale, 0, 0);
        g.clearRect(0, 0, cw, ch);
        for (const n of nails) {
            const pw = n.w * n.s;
            const ph = n.h * n.s;
            const k = still ? 0 : n.hov;
            g.save();
            g.translate(n.x + pw / 2, n.y + ph);
            g.scale(1 + 0.035 * k, 1 + 0.035 * k);
            g.translate(-pw / 2, -ph - 3 * k);
            g.scale(n.s, n.s);
            if (shadows) {
                g.shadowColor = 'rgba(120,58,78,.36)';
                g.shadowBlur = (7 + 6 * k) * scale;
                g.shadowOffsetY = (3.5 + 3 * k) * scale;
            }
            g.drawImage(n.cache, 0, 0);
            g.shadowColor = 'transparent';
            g.save();
            g.clip(n.path);
            lighting(g, n);
            g.restore();
            g.restore();
        }
        for (const p of particles) {
            const a = 1 - p.t / p.life;
            g.save();
            g.translate(p.x, p.y);
            g.rotate(p.rot);
            g.globalAlpha = Math.max(0, a);
            g.fillStyle = p.c;
            const r = p.r * (0.5 + 0.5 * a);
            g.beginPath();
            g.moveTo(0, -r); g.quadraticCurveTo(r * 0.14, -r * 0.14, r, 0);
            g.quadraticCurveTo(r * 0.14, r * 0.14, 0, r); g.quadraticCurveTo(-r * 0.14, r * 0.14, -r, 0);
            g.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r);
            g.fill();
            g.restore();
        }
    }

    // ------------------------------------------------------------------ animación (solo cuando hace falta)
    function invalidate() {
        if (!raf) raf = requestAnimationFrame(frame);
    }
    const WIPE_SECS = 0.42;
    function frame(now) {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now;
        let more = false;
        if (light.intro) {
            const t = (now - t0) / 1000;
            if (t < 1.8) {
                light.tx = -0.2 + Math.sin(t * 3.2) * 0.8 * (1 - t / 1.8);
                more = true;
            } else light.intro = false;
        }
        const f = Math.min(1, dt * 9);
        if (Math.abs(light.tx - light.x) > 0.003 || Math.abs(light.ty - light.y) > 0.003) {
            light.x += (light.tx - light.x) * f;
            light.y += (light.ty - light.y) * f;
            more = true;
        }
        for (const n of nails) {
            if (n.design.wipe) {
                n.design.wipe.t += dt / WIPE_SECS;
                if (n.design.wipe.t >= 1) n.design.wipe = null;
                n.dirty = true;
                more = true;
            }
            if (n.dirty) {
                compose(n);
                n.dirty = false;
            }
            const target = n.i === hover ? 1 : 0;
            if (Math.abs(n.hov - target) > 0.01) {
                n.hov += (target - n.hov) * Math.min(1, dt * 14);
                more = true;
            } else n.hov = target;
        }
        if (particles.length) {
            particles = particles.filter((p) => (p.t += dt) < p.life);
            particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.rot += dt * 3; });
            if (particles.length) more = true;
        }
        paint(ctx, dpr);
        if (more) invalidate();
    }

    function resize() {
        const r = stage.getBoundingClientRect();
        cw = Math.max(40, Math.round(r.width));
        ch = Math.max(40, Math.round(r.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
        canvas.style.width = cw + 'px';
        canvas.style.height = ch + 'px';
        layout();
        invalidate();
    }

    // ------------------------------------------------------------------ tocar una uña
    function pick(clientX, clientY) {
        const r = canvas.getBoundingClientRect();
        const px = clientX - r.left;
        const py = clientY - r.top;
        for (let k = nails.length - 1; k >= 0; k--) {
            const n = nails[k];
            const lx = (px - n.x) / n.s;
            const ly = (py - n.y) / n.s;
            if (lx < -20 || ly < -20 || lx > n.w + 20 || ly > n.h + 20) continue;
            if (hit.isPointInPath(n.path, lx, ly) || hit.isPointInStroke(n.path, lx, ly)) {
                return { i: n.i, x: Math.min(n.w, Math.max(0, lx)), y: Math.min(n.h, Math.max(0, ly)), w: n.w, h: n.h, px, py };
            }
        }
        return null;
    }

    function burst(i, x, y) {
        const n = nails[i];
        const sx = n.x + (x ?? n.w / 2) * n.s;
        const sy = n.y + (y ?? n.h * 0.45) * n.s;
        const cols = ['#ffffff', '#ffd6ec', '#e3f6ff', '#fff3b0'];
        for (let k = 0; k < 9; k++) {
            const a = Math.random() * Math.PI * 2;
            const v = 30 + Math.random() * 55;
            particles.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, t: 0, life: 0.55 + Math.random() * 0.35, r: 4 + Math.random() * 5, rot: Math.random() * 3, c: cols[k % 4] });
        }
        invalidate();
    }

    function capture() {
        nails.forEach((n) => { if (n.dirty) { compose(n); n.dirty = false; } });
        const scale = Math.max(2, dpr);
        const c = makeCanvas(cw * scale, ch * scale);
        const g = c.getContext('2d');
        g.fillStyle = '#E8C9CE';
        g.fillRect(0, 0, c.width, c.height);
        if (lace && lace.complete && lace.naturalWidth) g.drawImage(lace, 0, 0, c.width, c.height);
        const keepHov = nails.map((n) => n.hov);
        const keepLight = { x: light.x, y: light.y };
        still = true;
        light.x = -0.3; light.y = -0.2;
        const tmp = makeCanvas(c.width, c.height);
        paint(tmp.getContext('2d'), scale);
        g.drawImage(tmp, 0, 0);
        still = false;
        nails.forEach((n, k) => { n.hov = keepHov[k]; });
        light.x = keepLight.x; light.y = keepLight.y;
        return c;
    }

    // ------------------------------------------------------------------ API
    build();
    new ResizeObserver(resize).observe(stage);
    resize();

    return {
        nails,
        invalidate,
        pick,
        burst,
        capture,
        resize,
        markDirty(i) { nails[i].dirty = true; invalidate(); },
        startWipe(i, from) {
            nails[i].design.wipe = { from, t: 0 };
            nails[i].dirty = true;
            invalidate();
        },
        setShape(key) {
            shape = key;
            build();
            invalidate();
        },
        setHover(i) {
            if (hover !== i) { hover = i; invalidate(); }
        },
        setLight(clientX, clientY) {
            const r = canvas.getBoundingClientRect();
            light.intro = false;
            light.tx = Math.max(-1, Math.min(1, ((clientX - r.left) / r.width - 0.5) * 2));
            light.ty = Math.max(-1, Math.min(1, ((clientY - r.top) / r.height - 0.5) * 2));
            invalidate();
        },
        stats: () => ({ nails: nails.length, canvas: [canvas.width, canvas.height] })
    };
}

