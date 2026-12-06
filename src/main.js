import { createGame, nailName } from './game.js';
import { SHAPES, nailPath } from './shapes.js';
import {
    makeCanvas, POLISH, INKS, FINISHES, PATTERNS, PATTERN_LIST, STICKERS, STICKER_LIST, BEAD_LIST,
    stampSticker, stampBead, drawBottle, noiseTile, INK
} from './art.js';
import { Design } from './design.js';
import { openOrder } from './order.js';
import { SHOP } from './config.js';

// ------------------------------------------------------------------ estado
const BRUSH = { chico: 3.5, medio: 7, grande: 14 }; // px de la textura
const STICKER_SCALE = { chico: 0.8, medio: 1.15, grande: 1.7 };
const TOOL_OF = { color: 'polish', brillo: 'finish', dibujos: 'pattern', pegatinas: 'sticker', pincel: 'brush' };
const MULTI = new Set(['polish', 'finish', 'pattern']); // sirven para "las 10 juntas"

const desktopQuery = window.matchMedia('(min-width: 700px) and (orientation: landscape)');
const isDesktop = () => desktopQuery.matches;

const state = {
    shape: 'almendra',
    tab: isDesktop() ? 'brillo' : 'color',
    tool: 'polish',
    polish: '#f6a7c8',
    ink: '#1c1a1f',
    size: 'medio',
    eraser: false,
    finish: 'brillo',
    patternKey: 'rayas',
    sticker: { kind: 'vec', key: 'lazo' },
    all: false,
    designs: Array.from({ length: 10 }, () => new Design())
};
const undoStack = [];
const $ = (sel) => document.querySelector(sel);
let game;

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
        game.markDirty(i);
    });
    syncUndo();
}
function syncUndo() {
    $('#btnUndo').disabled = !undoStack.length;
}

// ------------------------------------------------------------------ acciones sobre las uñas
const targets = (i, tool) => (state.all && MULTI.has(tool) ? state.designs.map((_, k) => k) : [i]);

function applyTool(hit, tool, entry) {
    for (const k of targets(hit.i, tool)) {
        const d = state.designs[k];
        remember(entry, k);
        if (tool === 'polish') {
            if (d.base !== state.polish) {
                const from = d.base;
                d.base = state.polish;
                game.startWipe(k, from);
            }
        } else if (tool === 'finish') {
            d.finish = state.finish;
            game.markDirty(k);
        } else if (tool === 'pattern') {
            d.pattern = state.patternKey ? { key: state.patternKey, color: state.ink } : null;
            game.markDirty(k);
        }
    }
    game.burst(hit.i, hit.x, hit.y);
}

let strokeLast = null;
function paintTo(hit) {
    const ctx = state.designs[hit.i].ink.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = state.eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = state.ink;
    ctx.lineWidth = BRUSH[state.size];
    ctx.lineCap = ctx.lineJoin = 'round';
    if (strokeLast && strokeLast.i === hit.i && Math.hypot(hit.x - strokeLast.x, hit.y - strokeLast.y) < 80) {
        ctx.beginPath();
        ctx.moveTo(strokeLast.x, strokeLast.y);
        ctx.lineTo(hit.x, hit.y);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.arc(hit.x, hit.y, BRUSH[state.size] / 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    strokeLast = { i: hit.i, x: hit.x, y: hit.y };
    game.markDirty(hit.i);
}

function placeSticker(hit) {
    const sel = state.sticker;
    if (!sel || !hit) return;
    const entry = snapEntry();
    remember(entry, hit.i);
    const ctx = state.designs[hit.i].ink.getContext('2d');
    if (sel.kind === 'vec') stampSticker(ctx, sel.key, hit.x, hit.y, STICKER_SCALE[state.size], state.ink);
    else stampBead(ctx, sel.key, hit.x, hit.y, STICKER_SCALE[state.size]);
    game.markDirty(hit.i);
    game.burst(hit.i, hit.x, hit.y);
    commit(entry);
}

// ------------------------------------------------------------------ puntero
function wirePointer() {
    const canvas = $('#gl');
    let ptr = null;

    canvas.addEventListener('pointerdown', (ev) => {
        if (ptr) return;
        canvas.setPointerCapture(ev.pointerId);
        hideHint();
        const hit = game.pick(ev.clientX, ev.clientY);
        ptr = { id: ev.pointerId, moved: 0, hit, done: new Set(), lx: ev.clientX, ly: ev.clientY };
        game.setLight(ev.clientX, ev.clientY);
        const tool = state.tool;
        gesture = snapEntry();
        strokeLast = null;
        if (hit) {
            if (MULTI.has(tool)) {
                ptr.done.add(hit.i);
                applyTool(hit, tool, gesture);
            } else if (tool === 'brush') {
                remember(gesture, hit.i);
                paintTo(hit);
            }
        }
    });

    canvas.addEventListener('pointermove', (ev) => {
        if (!ptr) {
            if (ev.pointerType === 'mouse') {
                const hit = game.pick(ev.clientX, ev.clientY);
                game.setHover(hit ? hit.i : -1);
                game.setLight(ev.clientX, ev.clientY);
            }
            return;
        }
        if (ev.pointerId !== ptr.id) return;
        ptr.moved += Math.abs(ev.clientX - ptr.lx) + Math.abs(ev.clientY - ptr.ly);
        ptr.lx = ev.clientX;
        ptr.ly = ev.clientY;
        game.setLight(ev.clientX, ev.clientY);
        const tool = state.tool;
        if (tool !== 'brush' && !MULTI.has(tool)) return;
        const hit = game.pick(ev.clientX, ev.clientY);
        if (!hit) { strokeLast = null; return; }
        if (tool === 'brush') {
            remember(gesture, hit.i);
            paintTo(hit);
        } else if (!ptr.done.has(hit.i)) {
            ptr.done.add(hit.i);
            applyTool(hit, tool, gesture);
        }
    });

    const end = (ev) => {
        if (!ptr || ev.pointerId !== ptr.id) return;
        const wasTap = ptr.moved < 12;
        const first = ptr.hit;
        ptr = null;
        strokeLast = null;
        commit(gesture);
        gesture = null;
        if (wasTap && state.tool === 'sticker') placeSticker(game.pick(ev.clientX, ev.clientY) || first);
        if (ev.pointerType !== 'mouse') game.setHover(-1);
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', () => { if (!ptr) game.setHover(-1); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ------------------------------------------------------------------ interfaz
const DPR = Math.min(window.devicePixelRatio || 1, 2);
function iconCanvas(w, h, draw) {
    const c = makeCanvas(w * DPR, h * DPR);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    const g = c.getContext('2d');
    g.scale(DPR, DPR);
    draw(g, w, h);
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

const TABS = [
    { id: 'color', label: 'Esmalte' },
    { id: 'brillo', label: 'Brillo' },
    { id: 'dibujos', label: 'Dibujos' },
    { id: 'pegatinas', label: 'Pegatinas' },
    { id: 'pincel', label: 'Pincel' }
];

function tabIcon(id, g, W, H) {
    const cx = W / 2, cy = H / 2;
    g.lineJoin = g.lineCap = 'round';
    if (id === 'color') drawBottle(g, W, H, '#f6a7c8');
    else if (id === 'brillo') { g.translate(cx, cy); STICKERS.destello(g, W * 0.4, '#f3d36b'); }
    else if (id === 'dibujos') {
        g.save();
        g.beginPath(); g.arc(cx, cy, W * 0.4, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#fffdf8'; g.fillRect(0, 0, W, H);
        PATTERNS.rayas(g, W, H, '#9b9be3');
        g.restore();
        g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, W * 0.4, 0, Math.PI * 2); g.stroke();
    } else if (id === 'pegatinas') { g.translate(cx, cy); STICKERS.corazon(g, W * 0.34, '#f6a7c8'); }
    else if (id === 'pincel') {
        g.strokeStyle = INK; g.lineWidth = 1.6;
        g.fillStyle = '#8fdcc8';
        g.beginPath(); g.moveTo(W * 0.78, H * 0.12); g.lineTo(W * 0.9, H * 0.24); g.lineTo(W * 0.48, H * 0.66); g.lineTo(W * 0.36, H * 0.54); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#f6a7c8';
        g.beginPath(); g.moveTo(W * 0.36, H * 0.54); g.quadraticCurveTo(W * 0.1, H * 0.62, W * 0.12, H * 0.9); g.quadraticCurveTo(W * 0.42, H * 0.92, W * 0.48, H * 0.66); g.closePath(); g.fill(); g.stroke();
    }
}

const HINTS = {
    polish: 'Tocá o arrastrá sobre las uñas',
    finish: 'Tocá una uña para cambiarle el brillo',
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
        b.setAttribute('aria-label', t.label);
        b.append(iconCanvas(24, 24, (g, W, H) => tabIcon(t.id, g, W, H)));
        const s = document.createElement('span');
        s.textContent = t.label;
        b.append(s);
        b.addEventListener('click', () => setTab(t.id));
        nav.append(b);
    });
    nav.style.gridTemplateColumns = `repeat(${list.length}, minmax(0, 1fr))`;
}

function sizeChips(row) {
    ['chico', 'medio', 'grande'].forEach((k, i) => {
        row.append(chip({
            label: ['S', 'M', 'L'][i], w: 30, h: 30, selected: state.size === k, extra: 'size',
            draw: (g, W, H) => {
                g.fillStyle = INK;
                g.beginPath();
                g.arc(W / 2, H / 2, 3 + i * 3.2, 0, Math.PI * 2);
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
        b.setAttribute('aria-label', 'Color ' + name);
        b.addEventListener('click', () => {
            state.ink = hex;
            state.eraser = false;
            onPick && onPick(hex);
            refresh();
        });
        row.append(b);
    });
}

const swatches = {};
function patternSwatch(key, w, h) {
    const k = key + w;
    if (!swatches[k]) {
        const c = makeCanvas(w * 2, h * 2);
        const g = c.getContext('2d');
        g.scale(2, 2);
        g.fillStyle = '#f9e3da';
        g.fillRect(0, 0, w, h);
        g.save();
        g.translate(0, h * 0.5);
        PATTERNS[key](g, w, h * 2.1, '#8f8fd6');
        g.restore();
        swatches[k] = c;
    }
    return swatches[k];
}

function finishIcon(g, W, H, key) {
    const r = W * 0.4;
    const cx = W / 2, cy = H / 2;
    let fill;
    if (key === 'cromo') {
        fill = g.createLinearGradient(0, 0, W, H);
        ['#fff', '#9aa4c8', '#f1f3ff', '#6c7599'].forEach((c, i) => fill.addColorStop(i / 3, c));
    } else if (key === 'perlado') {
        fill = g.createLinearGradient(0, 0, W, H);
        ['#ffd6ec', '#d6f5ff', '#e7d6ff', '#fff3c4'].forEach((c, i) => fill.addColorStop(i / 3, c));
    } else fill = key === 'mate' ? '#e7a3c3' : '#f58db8';
    g.fillStyle = fill;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
    if (key !== 'mate') {
        g.fillStyle = 'rgba(255,255,255,.92)';
        g.beginPath(); g.ellipse(cx - r * 0.38, cy - r * 0.35, r * 0.17, r * 0.36, -0.5, 0, Math.PI * 2); g.fill();
    }
    if (key === 'glitter') {
        g.fillStyle = '#fff';
        [[-.1, -.45], [.3, -.3], [.1, .15], [-.2, .4], [.45, .2], [-.5, .05]].forEach(([x, y]) => g.fillRect(cx + x * r - 1.2, cy + y * r - 1.2, 2.6, 2.6));
    }
}

function bottles(row) {
    row.classList.add('shelf');
    POLISH.forEach(([name, hex]) => {
        const on = state.tool === 'polish' && state.polish === hex;
        row.append(chip({
            label: name, w: 40, h: 56, extra: 'bottle', selected: on,
            draw: (g, W, H) => drawBottle(g, W, H, hex),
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

const polishName = () => (POLISH.find((p) => p[1] === state.polish) || ['—'])[0];

function buildLeft() {
    const box = $('#left');
    box.innerHTML = '';
    if (!isDesktop()) return;
    const t = document.createElement('h2');
    t.className = 'title';
    t.textContent = 'Elegí tu esmalte';
    const row = document.createElement('div');
    row.className = 'row';
    bottles(row);
    const cur = document.createElement('p');
    cur.className = 'cur';
    cur.textContent = 'Ahora: ' + polishName();
    box.append(t, row, cur);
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
        const cur = document.createElement('p');
        cur.className = 'cur';
        cur.textContent = 'Ahora: ' + polishName();
        P.append(cur);
    } else if (tab === 'brillo') {
        FINISHES.forEach(([key, name]) => {
            A.append(chip({
                label: name, w: 46, h: 46, selected: active('finish') && state.finish === key,
                draw: (g, W, H) => finishIcon(g, W, H, key),
                onClick: () => { state.finish = key; state.tool = 'finish'; refresh(); showHint(); }
            }));
        });
    } else if (tab === 'dibujos') {
        P.append(B);
        A.append(chip({
            label: 'Nada', w: 44, h: 44, selected: active('pattern') && !state.patternKey,
            draw: (g, W, H) => {
                g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath();
                g.moveTo(12, 12); g.lineTo(W - 12, H - 12); g.moveTo(W - 12, 12); g.lineTo(12, H - 12); g.stroke();
            },
            onClick: () => { state.patternKey = null; state.tool = 'pattern'; refresh(); showHint('Tocá una uña para sacarle el dibujo'); }
        }));
        PATTERN_LIST.forEach(([key, name]) => {
            A.append(chip({
                label: name, w: 44, h: 44, selected: active('pattern') && state.patternKey === key, extra: 'swatch',
                draw: (g, W, H) => g.drawImage(patternSwatch(key, W, H), 0, 0, W, H),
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
                draw: (g, W, H) => { g.translate(W / 2, H / 2); g.lineJoin = g.lineCap = 'round'; STICKERS[key](g, W * 0.28, key === 'cruz' ? INK : state.ink === INK ? '#f6a7c8' : state.ink); },
                onClick: () => { state.sticker = { kind: 'vec', key }; state.tool = 'sticker'; refresh(); showHint('Tocá la uña para pegar: ' + name.toLowerCase()); }
            }));
        });
        BEAD_LIST.forEach(([key, name]) => {
            A.append(chip({
                label: name, w: 44, h: 44, selected: active('sticker') && state.sticker.key === key,
                draw: (g, W, H) => stampBead(g, key, W / 2, H / 2, 1.6),
                onClick: () => { state.sticker = { kind: 'bead', key }; state.tool = 'sticker'; refresh(); showHint('Tocá la uña para pegar: ' + name.toLowerCase()); }
            }));
        });
        paletteRow(B);
    } else if (tab === 'pincel') {
        P.append(B);
        sizeChips(A);
        A.append(chip({
            label: 'Borrador', w: 30, h: 30, selected: active('brush') && state.eraser, extra: 'size',
            draw: (g, W, H) => {
                g.strokeStyle = INK; g.lineWidth = 1.6; g.fillStyle = '#f6a7c8';
                g.beginPath(); g.moveTo(5, H - 9); g.lineTo(W - 14, 5); g.lineTo(W - 4, 11); g.lineTo(W - 17, H - 4); g.lineTo(11, H - 4); g.closePath(); g.fill(); g.stroke();
            },
            onClick: () => { state.eraser = !state.eraser; state.tool = 'brush'; refresh(); }
        }));
        paletteRow(B);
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
        b.setAttribute('aria-pressed', state.shape === key);
        const w = 14;
        const h = Math.round(w * s.Lr);
        b.append(iconCanvas(w + 4, h + 4, (g) => {
            g.translate(2, 2);
            g.strokeStyle = INK;
            g.lineWidth = 1.3;
            g.lineJoin = 'round';
            g.stroke(nailPath(key, w, h));
        }));
        const l = document.createElement('span');
        l.textContent = s.label;
        b.append(l);
        b.addEventListener('click', () => {
            if (state.shape === key) return;
            state.shape = key;
            game.setShape(key);
            buildShapes();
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

// ---------- botones de abajo de la hoja
let clearArmed = 0;
function clearAll() {
    const btn = $('#btnClear');
    const label = btn.querySelector('span');
    if (!clearArmed) {
        clearArmed = setTimeout(() => { clearArmed = 0; btn.classList.remove('armed'); label.textContent = 'borrar todo'; }, 2600);
        btn.classList.add('armed');
        label.textContent = '¿segura?';
        return;
    }
    clearTimeout(clearArmed);
    clearArmed = 0;
    btn.classList.remove('armed');
    label.textContent = 'borrar todo';
    const entry = snapEntry();
    state.designs.forEach((d, i) => {
        remember(entry, i);
        d.clear();
        game.markDirty(i);
    });
    commit(entry);
}

function wire() {
    $('#btnUndo').addEventListener('click', undo);
    $('#btnClear').addEventListener('click', clearAll);
    $('#btnAll').addEventListener('click', () => {
        state.all = !state.all;
        refresh();
        showHint(state.all ? 'Esmalte, brillo y dibujo van a las 10 uñas' : 'Ahora pintás una uña por vez');
    });
    $('#btnBuy').addEventListener('click', () => openOrder({ game, state }));
    desktopQuery.addEventListener('change', () => {
        if (!isDesktop() && !TOOL_OF[state.tab]) state.tab = 'color';
        refresh();
    });
    const price = $('#price');
    if (SHOP.price != null) {
        price.hidden = false;
        price.innerHTML = `set de 10 uñas · <b>${SHOP.currency}${SHOP.price}</b>`;
    } else {
        $('#btnBuy').textContent = 'Pedir mi set';
    }
}

// fieltro y papel: se generan una vez (no hay imágenes que bajar)
function textures() {
    const root = document.documentElement.style;
    root.setProperty('--felt-tex', `url(${noiseTile(180, '255,240,215', 0.16, 5).toDataURL()})`);
    root.setProperty('--paper-tex', `url(${noiseTile(140, '90,70,50', 0.05, 11).toDataURL()})`);
}

// ------------------------------------------------------------------ arranque
async function start() {
    try {
        textures();
        wire();
        game = createGame({ canvas: $('#gl'), stage: $('#view'), designs: state.designs, shapeKey: state.shape });
        buildShapes();
        refresh();
        syncUndo();
        wirePointer();
        showHint();
        window.__nails = { game, state, nailName };
    } catch (err) {
        console.error(err);
        $('#fail').hidden = false;
    }
}
start();
