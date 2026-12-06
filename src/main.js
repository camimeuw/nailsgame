import { createScene, FINGERS } from './scene.js';
import { SHAPES, outlinePath } from './nailMesh.js';
import { BITMAPS, ICONS, drawBitmap, bitmapSize } from './pixel.js';
import {
    TEX_W, TEX_H, makeCanvas, POLISH, INKS, PATTERNS, PATTERN_LIST, STICKER_LIST, BEAD_LIST,
    FINISHES, Design, stampSticker, stampBead
} from './design.js';
import { drawGate, paintBackgrounds } from './decor.js';
import { openOrder } from './order.js';
import { SHOP } from './config.js';

// ------------------------------------------------------------------ estado
const BRUSH = { chico: 5, medio: 10, grande: 20 }; // en px de la textura (256 de ancho)
const STICKER_SCALE = { chico: 1.4, medio: 2.2, grande: 3.2 };
const TOOL_OF = { color: 'polish', brillo: 'finish', dibujos: 'pattern', pegatinas: 'sticker', pincel: 'brush' };
const MULTI = new Set(['polish', 'finish', 'pattern']); // herramientas que sirven para "las 10"

const desktopQuery = window.matchMedia('(min-width: 700px) and (orientation: landscape)');
const isDesktop = () => desktopQuery.matches;

const state = {
    shape: 'almendra',
    tab: isDesktop() ? 'brillo' : 'color',
    tool: 'polish',
    polish: '#f7a8cb',
    ink: '#1d1722',
    size: 'medio',
    eraser: false,
    finish: 'brillo',
    patternKey: 'rayas',
    sticker: { kind: 'pix', key: 'lazo' },
    all: false,
    designs: Array.from({ length: 10 }, () => new Design())
};
const undoStack = [];

const $ = (sel) => document.querySelector(sel);
let scene;

// ------------------------------------------------------------------ deshacer
const snapEntry = () => ({ list: [], seen: new Set() });
let gesture = null;
function remember(entry, i) {
    if (entry.seen.has(i)) return;
    entry.seen.add(i);
    entry.list.push({ i, snap: state.designs[i].snapshot() });
}
function commit(entry) {
    if (!entry || !entry.list.length) return;
    undoStack.push(entry);
    if (undoStack.length > 8) undoStack.shift();
    syncUndo();
}
function undo() {
    const entry = undoStack.pop();
    if (!entry) return;
    entry.list.forEach(({ i, snap }) => {
        state.designs[i].restore(snap);
        scene.applyFinish(i);
        scene.markDirty(i);
    });
    syncUndo();
}
function syncUndo() {
    $('#btnUndo').style.opacity = undoStack.length ? 1 : 0.45;
}

// ------------------------------------------------------------------ acciones sobre las uñas
const targets = (i, tool) => (state.all && MULTI.has(tool) ? state.designs.map((_, k) => k) : [i]);

function applyTool(i, tool, entry) {
    const list = targets(i, tool);
    for (const k of list) {
        const d = state.designs[k];
        remember(entry, k);
        if (tool === 'polish') {
            if (d.base !== state.polish) {
                d.wipe = null;
                const from = d.base;
                d.base = state.polish;
                scene.startWipe(k, from);
            }
        } else if (tool === 'finish') {
            d.finish = state.finish;
            scene.applyFinish(k);
        } else if (tool === 'pattern') {
            d.pattern = state.patternKey ? { key: state.patternKey, color: state.ink } : null;
            scene.markDirty(k);
        }
    }
    scene.burst(i, 0, 0.5);
}

let strokeLast = null;
function paintTo(hit) {
    const d = state.designs[hit.i];
    const ctx = d.ink.getContext('2d');
    const x = hit.u * TEX_W;
    const y = hit.v * TEX_H;
    ctx.save();
    ctx.globalCompositeOperation = state.eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = state.ink;
    ctx.lineWidth = BRUSH[state.size];
    ctx.lineCap = ctx.lineJoin = 'round';
    if (strokeLast && strokeLast.i === hit.i && Math.hypot(x - strokeLast.x, y - strokeLast.y) < 90) {
        ctx.beginPath();
        ctx.moveTo(strokeLast.x, strokeLast.y);
        ctx.lineTo(x, y);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.arc(x, y, BRUSH[state.size] / 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    strokeLast = { i: hit.i, x, y };
    scene.markDirty(hit.i);
}

function placeSticker(hit) {
    const sel = state.sticker;
    if (!sel || !hit) return;
    const entry = snapEntry();
    remember(entry, hit.i);
    const ctx = state.designs[hit.i].ink.getContext('2d');
    const x = hit.u * TEX_W;
    const y = hit.v * TEX_H;
    if (sel.kind === 'pix') stampSticker(ctx, sel.key, x, y, STICKER_SCALE[state.size], state.ink);
    else stampBead(ctx, sel.key, x, y, STICKER_SCALE[state.size] * 0.8);
    scene.markDirty(hit.i);
    scene.burst(hit.i, hit.s, hit.t);
    commit(entry);
}

// ------------------------------------------------------------------ puntero
function wirePointer() {
    const canvas = $('#gl');
    const stage = $('#view');
    let ptr = null;

    const tiltFrom = (ev) => {
        const r = stage.getBoundingClientRect();
        const nx = ((ev.clientX - r.left) / r.width) * 2 - 1;
        const ny = ((ev.clientY - r.top) / r.height) * 2 - 1;
        scene.tilt(Math.max(-1, Math.min(1, nx)), Math.max(-1, Math.min(1, ny)));
    };

    canvas.addEventListener('pointerdown', (ev) => {
        if (ptr) return;
        canvas.setPointerCapture(ev.pointerId);
        hideHint();
        const hit = scene.pick(ev.clientX, ev.clientY);
        ptr = { id: ev.pointerId, moved: 0, hit, done: new Set() };
        tiltFrom(ev);
        const tool = state.tool;
        gesture = snapEntry();
        strokeLast = null;
        if (hit) {
            if (MULTI.has(tool)) {
                ptr.done.add(hit.i);
                applyTool(hit.i, tool, gesture);
            } else if (tool === 'brush') {
                remember(gesture, hit.i);
                paintTo(hit);
            }
        }
    });

    canvas.addEventListener('pointermove', (ev) => {
        if (!ptr) {
            if (ev.pointerType === 'mouse') {
                const hit = scene.pick(ev.clientX, ev.clientY);
                scene.setHover(hit ? hit.i : -1);
                tiltFrom(ev);
            }
            return;
        }
        if (ev.pointerId !== ptr.id) return;
        ptr.moved += Math.abs(ev.movementX || 0) + Math.abs(ev.movementY || 0);
        tiltFrom(ev);
        const tool = state.tool;
        if (tool !== 'polish' && tool !== 'finish' && tool !== 'pattern' && tool !== 'brush') return;
        const hit = scene.pick(ev.clientX, ev.clientY);
        if (!hit) { strokeLast = null; return; }
        if (tool === 'brush') {
            remember(gesture, hit.i);
            paintTo(hit);
        } else if (MULTI.has(tool) && !ptr.done.has(hit.i)) {
            ptr.done.add(hit.i);
            applyTool(hit.i, tool, gesture);
        }
    });

    const end = (ev) => {
        if (!ptr || ev.pointerId !== ptr.id) return;
        const wasTap = ptr.moved < 12;
        const p = ptr;
        ptr = null;
        strokeLast = null;
        commit(gesture);
        gesture = null;
        if (wasTap && state.tool === 'sticker') placeSticker(scene.pick(ev.clientX, ev.clientY) || p.hit);
        if (ev.pointerType !== 'mouse') scene.tilt(0, 0);
        else scene.setHover(scene.pick(ev.clientX, ev.clientY)?.i ?? -1);
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', () => { if (!ptr) { scene.setHover(-1); scene.tilt(0, 0); } });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ------------------------------------------------------------------ interfaz
function iconCanvas(w, h, draw) {
    const c = makeCanvas(w * 2, h * 2);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    draw(c.getContext('2d'), w * 2, h * 2);
    return c;
}

function chip({ draw, w = 44, h = 44, label, selected, onClick, extra = '' }) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (selected ? ' on' : '') + (extra ? ' ' + extra : '');
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-pressed', selected ? 'true' : 'false');
    if (draw) b.append(iconCanvas(w, h, draw));
    const s = document.createElement('span');
    s.textContent = label;
    b.append(s);
    b.addEventListener('click', onClick);
    return b;
}

function drawFit(g, rows, W, H, color, mode = 'stitch') {
    const [bw, bh] = bitmapSize(rows);
    const cell = Math.floor(Math.min((W - 8) / bw, (H - 8) / bh));
    drawBitmap(g, rows, (W - bw * cell) / 2, (H - bh * cell) / 2, cell, color, { mode });
}

const TABS = [
    { id: 'color', label: 'Esmalte', icon: ICONS.botella, color: '#f7a8cb' },
    { id: 'brillo', label: 'Acabado', icon: BITMAPS.destello, color: '#e0b43a' },
    { id: 'dibujos', label: 'Dibujos', icon: BITMAPS.mariposa, color: '#8f8fd6' },
    { id: 'pegatinas', label: 'Pegatinas', icon: BITMAPS.corazon, color: '#f5a3c7' },
    { id: 'pincel', label: 'Pincel', icon: ICONS.pincel, color: '#7fd6c2' }
];

const HINTS = {
    polish: 'Tocá o arrastrá sobre las uñas',
    finish: 'Tocá una uña para cambiar el acabado',
    pattern: 'Tocá una uña para ponerle el dibujo',
    sticker: 'Tocá una uña para pegar',
    brush: 'Dibujá directo sobre la uña'
};

function setTab(id) {
    state.tab = id;
    state.tool = TOOL_OF[id];
    refresh();
    showHint();
}

function buildTabs() {
    const nav = $('#tabs');
    nav.innerHTML = '';
    const list = isDesktop() ? TABS.filter((t) => t.id !== 'color') : TABS;
    list.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        const on = state.tool === TOOL_OF[t.id];
        b.className = 'tab' + (on ? ' on' : '');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', on);
        b.append(iconCanvas(22, 22, (g, W, H) => drawFit(g, t.icon, W, H, t.color)));
        const s = document.createElement('span');
        s.textContent = t.label;
        b.append(s);
        b.addEventListener('click', () => setTab(t.id));
        nav.append(b);
    });
    nav.style.gridTemplateColumns = `repeat(${list.length}, 1fr)`;
}

function sizeChips(row) {
    ['chico', 'medio', 'grande'].forEach((k, i) => {
        row.append(chip({
            label: ['S', 'M', 'L'][i], w: 30, h: 30, selected: state.size === k, extra: 'size',
            draw: (g, W, H) => {
                g.fillStyle = '#1d1722';
                g.beginPath();
                g.arc(W / 2, H / 2, 6 + i * 6, 0, Math.PI * 2);
                g.fill();
            },
            onClick: () => { state.size = k; refresh(); }
        }));
    });
}

function paletteRow(row, onPick) {
    INKS.forEach(([name, hex]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dot' + (state.ink === hex ? ' on' : '');
        b.style.background = hex;
        b.setAttribute('aria-label', 'Tinta ' + name);
        b.addEventListener('click', () => {
            state.ink = hex;
            state.eraser = false;
            onPick && onPick(hex);
            refresh();
        });
        row.append(b);
    });
}

const patternIcons = {};
function patternIcon(key) {
    if (!patternIcons[key]) {
        const big = makeCanvas(TEX_W, TEX_H);
        const g = big.getContext('2d');
        g.fillStyle = '#fff4ea';
        g.fillRect(0, 0, TEX_W, TEX_H);
        PATTERNS[key](g, TEX_W, TEX_H, '#8f8fd6');
        patternIcons[key] = big;
    }
    return patternIcons[key];
}

function finishIcon(g, W, H, key) {
    const r = W * 0.38;
    const cx = W / 2, cy = H / 2;
    let fill;
    if (key === 'cromo') {
        fill = g.createLinearGradient(0, 0, W, H);
        fill.addColorStop(0, '#fff'); fill.addColorStop(0.35, '#9aa4c8'); fill.addColorStop(0.6, '#f1f3ff'); fill.addColorStop(1, '#6c7599');
    } else if (key === 'perlado') {
        fill = g.createLinearGradient(0, 0, W, H);
        fill.addColorStop(0, '#ffd6ec'); fill.addColorStop(0.35, '#d6f5ff'); fill.addColorStop(0.7, '#e7d6ff'); fill.addColorStop(1, '#fff3c4');
    } else fill = key === 'mate' ? '#e7a3c3' : '#f58db8';
    g.fillStyle = fill;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1d1722'; g.lineWidth = 3; g.stroke();
    if (key === 'brillo' || key === 'perlado') {
        g.fillStyle = 'rgba(255,255,255,.9)';
        g.beginPath(); g.ellipse(cx - r * 0.35, cy - r * 0.38, r * 0.2, r * 0.32, -0.6, 0, Math.PI * 2); g.fill();
    }
    if (key === 'glitter') {
        g.fillStyle = '#fff';
        [[-.4, -.3], [.3, -.4], [.1, .1], [-.2, .4], [.45, .25], [-.5, .05]].forEach(([x, y]) => g.fillRect(cx + x * r - 2, cy + y * r - 2, 5, 5));
    }
}

function bottles(row) {
    POLISH.forEach(([name, hex]) => {
        row.append(chip({
            label: name, w: 40, h: 52, extra: 'bottle', selected: state.tool === 'polish' && state.polish === hex,
            draw: (g, W, H) => drawBitmap(g, ICONS.botella, (W - 9 * 8) / 2, (H - 12 * 8) / 2, 8, hex, { mode: 'square', outline: '#1d1722' }),
            onClick: () => {
                state.polish = hex;
                state.tool = 'polish';
                if (!isDesktop()) state.tab = 'color';
                refresh();
                showHint();
            }
        }));
    });
}

function buildLeft() {
    const box = $('#left');
    box.innerHTML = '';
    if (!isDesktop()) return;
    const t = document.createElement('h2');
    t.className = 'title';
    t.textContent = 'elegí tu esmalte';
    const row = document.createElement('div');
    row.className = 'row';
    bottles(row);
    box.append(t, row);
}

function buildPanel() {
    const P = $('#panel');
    P.innerHTML = '';
    const A = document.createElement('div');
    A.className = 'row';
    const B = document.createElement('div');
    B.className = 'row';
    P.append(A);
    const tab = state.tab;
    const active = (tool) => state.tool === tool;

    if (tab === 'color') {
        bottles(A);
    } else if (tab === 'brillo') {
        FINISHES.forEach(([key, name]) => {
            A.append(chip({
                label: name, w: 48, h: 48, selected: active('finish') && state.finish === key,
                draw: (g, W, H) => finishIcon(g, W, H, key),
                onClick: () => { state.finish = key; state.tool = 'finish'; refresh(); showHint(); }
            }));
        });
    } else if (tab === 'dibujos') {
        P.append(B);
        A.append(chip({
            label: 'Nada', w: 44, h: 44, selected: active('pattern') && !state.patternKey,
            draw: (g, W, H) => {
                g.strokeStyle = '#1d1722'; g.lineWidth = 4; g.beginPath();
                g.moveTo(24, 24); g.lineTo(W - 24, H - 24); g.moveTo(W - 24, 24); g.lineTo(24, H - 24); g.stroke();
            },
            onClick: () => { state.patternKey = null; state.tool = 'pattern'; refresh(); showHint('Tocá una uña para sacarle el dibujo'); }
        }));
        PATTERN_LIST.forEach(([key, name]) => {
            A.append(chip({
                label: name, w: 44, h: 44, selected: active('pattern') && state.patternKey === key,
                draw: (g, W, H) => g.drawImage(patternIcon(key), 0, 70, TEX_W, TEX_W, 0, 0, W, H),
                onClick: () => { state.patternKey = key; state.tool = 'pattern'; refresh(); showHint(); }
            }));
        });
        paletteRow(B);
    } else if (tab === 'pegatinas') {
        P.append(B);
        sizeChips(A);
        STICKER_LIST.forEach(([key, name]) => {
            A.append(chip({
                label: name, w: 44, h: 44, selected: active('sticker') && state.sticker.key === key,
                draw: (g, W, H) => drawFit(g, BITMAPS[key], W, H, state.ink),
                onClick: () => { state.sticker = { kind: 'pix', key }; state.tool = 'sticker'; refresh(); showHint('Tocá la uña para pegar: ' + name); }
            }));
        });
        BEAD_LIST.forEach(([key, name, hex]) => {
            A.append(chip({
                label: name, w: 44, h: 44, selected: active('sticker') && state.sticker.key === key,
                draw: (g, W, H) => {
                    const gr = g.createRadialGradient(W * 0.38, H * 0.36, 2, W / 2, H / 2, W * 0.36);
                    gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, hex); gr.addColorStop(1, key === 'gema' ? '#a9c8e8' : '#00000040');
                    g.fillStyle = gr; g.beginPath(); g.arc(W / 2, H / 2, W * 0.34, 0, Math.PI * 2); g.fill();
                    g.strokeStyle = '#1d1722'; g.lineWidth = 2.5; g.stroke();
                },
                onClick: () => { state.sticker = { kind: 'bead', key }; state.tool = 'sticker'; refresh(); showHint('Tocá la uña para pegar: ' + name); }
            }));
        });
        paletteRow(B);
    } else if (tab === 'pincel') {
        P.append(B);
        sizeChips(A);
        A.append(chip({
            label: 'Borrador', w: 30, h: 30, selected: active('brush') && state.eraser, extra: 'size',
            draw: (g, W, H) => {
                g.strokeStyle = '#1d1722'; g.lineWidth = 3; g.strokeRect(10, 20, W - 24, H - 40);
                g.beginPath(); g.moveTo(W / 2, 20); g.lineTo(W / 2, H - 20); g.stroke();
            },
            onClick: () => { state.eraser = !state.eraser; state.tool = 'brush'; refresh(); }
        }));
        paletteRow(B);
        // elegir color o tamaño con el pincel lo activa
        B.addEventListener('click', () => { if (state.tool !== 'brush') { state.tool = 'brush'; refresh(); } }, true);
    }
}

// ---------- formas
function buildShapes() {
    const nav = $('#shapes');
    nav.innerHTML = '';
    Object.entries(SHAPES).forEach(([key, s]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'shape' + (state.shape === key ? ' on' : '');
        const c = makeCanvas(24, 40);
        c.style.width = '12px';
        c.style.height = '20px';
        const g = c.getContext('2d');
        g.fillStyle = '#1d1722';
        g.fill(outlinePath(s, 24, 40));
        b.append(c, document.createTextNode(s.label));
        b.addEventListener('click', () => {
            if (state.shape === key) return;
            state.shape = key;
            scene.setShape(key);
            buildShapes();
            scene.burst(2, 0, 0.8);
        });
        nav.append(b);
    });
}

function refresh() {
    buildTabs();
    buildLeft();
    buildPanel();
    const b = $('#btnAll');
    b.classList.toggle('on', state.all);
    b.setAttribute('aria-pressed', state.all);
}

// ---------- mensaje flotante
let hintTimer;
function showHint(text) {
    const h = $('#hint');
    h.textContent = text || HINTS[state.tool] + (state.all && MULTI.has(state.tool) ? ' · a las 10' : '');
    h.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(hideHint, 3200);
}
function hideHint() {
    $('#hint').classList.remove('show');
}

// ---------- botones de la bandeja
let clearArmed = 0;
function clearAll() {
    const btn = $('#btnClear');
    const label = btn.querySelector('span');
    if (!clearArmed) {
        clearArmed = setTimeout(() => { clearArmed = 0; btn.classList.remove('armed'); label.textContent = 'Borrar'; }, 2600);
        btn.classList.add('armed');
        label.textContent = '¿Seguro?';
        return;
    }
    clearTimeout(clearArmed);
    clearArmed = 0;
    btn.classList.remove('armed');
    label.textContent = 'Borrar';
    const entry = snapEntry();
    state.designs.forEach((d, i) => {
        remember(entry, i);
        d.clear();
        scene.applyFinish(i);
        scene.markDirty(i);
    });
    commit(entry);
}

function wire() {
    $('#btnUndo').addEventListener('click', undo);
    $('#btnClear').addEventListener('click', clearAll);
    $('#btnAll').addEventListener('click', () => {
        state.all = !state.all;
        refresh();
        showHint(state.all ? 'Ahora esmalte, acabado y dibujo van a las 10 uñas' : 'Ahora pintás una uña por vez');
    });
    $('#btnBuy').addEventListener('click', () => openOrder({ scene, state }));
    desktopQuery.addEventListener('change', () => {
        state.tab = isDesktop() ? (state.tab === 'color' ? 'brillo' : state.tab) : state.tab;
        refresh();
    });
    const price = $('#price');
    if (SHOP.price != null) {
        price.hidden = false;
        price.innerHTML = `set de 10 <b>${SHOP.currency}${SHOP.price}</b>`;
    } else {
        $('#btnBuy').textContent = 'Pedir mi set';
    }
}

// ------------------------------------------------------------------ arranque
try {
    paintBackgrounds();
    drawGate($('#gate'));
    wire();
    scene = createScene({
        canvas: $('#gl'),
        stage: $('#view'),
        designs: state.designs,
        shapeKey: state.shape,
        onFail: () => $('#fail').removeAttribute('hidden')
    });
    buildShapes();
    refresh();
    syncUndo();
    wirePointer();
    showHint();
    // para pruebas y para mirar el estado desde la consola
    window.__nails = { scene, state, FINGERS };
} catch (err) {
    console.error(err);
    $('#fail').hidden = false;
}
