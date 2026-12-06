import { createGame, nailName } from './game.js';
import { SHAPES } from './shapes.js';
import {
    makeCanvas, POLISH, FINISHES, PATTERN_LIST, BEAD_LIST, stampBead, drawBottle, finishSwatch, patternSwatch, contrastWith, INK
} from './art.js';
import { createHand } from './hand.js';
import { Design } from './design.js';
import { openOrder } from './order.js';
import { SHOP } from './config.js';

// ------------------------------------------------------------------ estado
const TABS = [
    { id: 'esmaltes', label: 'Esmalte', tool: 'polish' },
    { id: 'acabados', label: 'Acabado', tool: 'finish' },
    { id: 'dibujos', label: 'Dibujo', tool: 'pattern' },
    { id: 'detalles', label: 'Detalle', tool: 'bead' },
    { id: 'pincel', label: 'Pincel', tool: 'brush' }
];
const MULTI = new Set(['polish', 'finish', 'pattern']); // sirven para "las 10 juntas"

const desktopQuery = window.matchMedia('(min-width: 700px) and (orientation: landscape)');
const isDesktop = () => desktopQuery.matches;

const state = {
    shape: 'almendra',
    tab: 'esmaltes',
    tool: 'polish',
    polish: '#f4709f',
    size: 0.5, // 0..1: grosor del pincel y tamaño de los detalles
    eraser: false,
    finish: 'brillo',
    patternKey: 'rayas',
    bead: 'perla',
    all: false,
    designs: Array.from({ length: 10 }, () => new Design())
};
const brushPx = () => 3 + 17 * state.size; // px de la textura
const beadScale = () => 0.7 + 1.2 * state.size;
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
            d.base = state.polish;
            game.markDirty(k);
        } else if (tool === 'finish') {
            d.finish = state.finish;
            game.markDirty(k);
        } else if (tool === 'pattern') {
            d.pattern = state.patternKey ? { key: state.patternKey, color: contrastWith(state.polish, d.base) } : null;
            game.markDirty(k);
        }
    }
}

let strokeLast = null;
function paintTo(hit) {
    const ctx = state.designs[hit.i].ink.getContext('2d');
    const lw = brushPx();
    ctx.save();
    ctx.globalCompositeOperation = state.eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = state.polish;
    ctx.lineWidth = lw;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (strokeLast && strokeLast.i === hit.i && Math.hypot(hit.x - strokeLast.x, hit.y - strokeLast.y) < 80) {
        ctx.beginPath();
        ctx.moveTo(strokeLast.x, strokeLast.y);
        ctx.lineTo(hit.x, hit.y);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.arc(hit.x, hit.y, lw / 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    strokeLast = { i: hit.i, x: hit.x, y: hit.y };
    game.markDirty(hit.i);
}

function placeBead(hit) {
    if (!hit) return;
    const entry = snapEntry();
    remember(entry, hit.i);
    stampBead(state.designs[hit.i].ink.getContext('2d'), state.bead, hit.x, hit.y, beadScale());
    game.markDirty(hit.i);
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
        if (wasTap && state.tool === 'bead') placeBead(game.pick(ev.clientX, ev.clientY) || first);
        if (ev.pointerType !== 'mouse') game.setHover(-1);
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', () => { if (!ptr) game.setHover(-1); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // la mano que sostiene el esmalte (solo con mouse)
    hand = createHand({ root: $('#hand'), bottle: $('#handBottle'), canvas });
    canvas.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') hand.enter(ev.clientX, ev.clientY); });
    canvas.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') hand.move(ev.clientX, ev.clientY); });
    canvas.addEventListener('pointerleave', () => hand.leave());
    syncHand();
}

// ------------------------------------------------------------------ interfaz
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const DPR_BOTTLE = Math.min(window.devicePixelRatio || 1, 2.5);
function iconCanvas(w, h, draw, dpr = DPR) {
    const c = makeCanvas(w * dpr, h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    draw(g, w, h);
    return c;
}
function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}
const nameOf = (list, key) => (list.find((e) => e[0] === key) || [])[1] || '';
const polishName = () => (POLISH.find((p) => p[1] === state.polish) || ['-'])[0];

function bottlesBox() {
    const box = el('section', 'box bottlebox');
    const title = { pattern: 'Color del dibujo', brush: 'Color del pincel' }[state.tool] || 'Elegí tu esmalte';
    box.append(el('h2', null, title));
    const grid = el('div', 'bottles');
    POLISH.forEach(([name, hex]) => {
        const on = state.polish === hex;
        const b = el('button', 'bottle' + (on ? ' on' : ''));
        b.type = 'button';
        b.title = name;
        b.setAttribute('aria-label', name);
        b.setAttribute('aria-pressed', on);
        b.append(iconCanvas(46, 66, (g, W, H) => drawBottle(g, W, H, hex), DPR_BOTTLE));
        b.addEventListener('click', () => {
            state.polish = hex;
            state.eraser = false;
            if (state.tool === 'finish' || state.tool === 'bead') state.tool = 'polish';
            refresh();
            showHint();
        });
        grid.append(b);
    });
    box.append(grid);
    return box;
}

function swatch({ label, draw, on, onClick }) {
    const b = el('button', 'sw' + (on ? ' on' : ''));
    b.type = 'button';
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', label);
    const c = el('span', 'c');
    c.append(iconCanvas(54, 54, draw));
    b.append(c, el('span', 'lb', label));
    b.addEventListener('click', onClick);
    return b;
}

// tocar de nuevo lo que ya estaba elegido vuelve al esmalte
function pick(tool, apply) {
    if (state.tool === tool && apply.same()) state.tool = 'polish';
    else { apply.set(); state.tool = tool; }
    refresh();
    showHint();
}

function finishesBox() {
    const box = el('section', 'box');
    box.append(el('h2', null, 'Acabados'));
    const grid = el('div', 'sws');
    FINISHES.forEach(([key, name]) => {
        grid.append(swatch({
            label: name,
            on: state.tool === 'finish' && state.finish === key,
            draw: (g, W, H) => finishSwatch(g, W, H, key, state.polish),
            onClick: () => pick('finish', { same: () => state.finish === key, set: () => { state.finish = key; } })
        }));
    });
    box.append(grid);
    return box;
}

function patternsBox() {
    const box = el('section', 'box');
    box.append(el('h2', null, 'Dibujos'));
    const grid = el('div', 'sws');
    grid.append(swatch({
        label: 'Ninguno',
        on: state.tool === 'pattern' && !state.patternKey,
        draw: (g, W, H) => {
            g.fillStyle = '#fbf6ff';
            g.fillRect(0, 0, W, H);
            g.strokeStyle = INK;
            g.lineWidth = 2;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(W * 0.26, H * 0.74);
            g.lineTo(W * 0.74, H * 0.26);
            g.stroke();
        },
        onClick: () => pick('pattern', { same: () => !state.patternKey, set: () => { state.patternKey = null; } })
    }));
    PATTERN_LIST.forEach(([key, name]) => {
        grid.append(swatch({
            label: name,
            on: state.tool === 'pattern' && state.patternKey === key,
            draw: (g, W, H) => patternSwatch(g, W, H, key, state.polish),
            onClick: () => pick('pattern', { same: () => state.patternKey === key, set: () => { state.patternKey = key; } })
        }));
    });
    box.append(grid);
    return box;
}

function sizeRow() {
    const row = el('label', 'size');
    row.append(el('span', null, 'Tamaño'));
    const r = document.createElement('input');
    r.type = 'range';
    r.min = '0';
    r.max = '100';
    r.value = String(Math.round(state.size * 100));
    r.addEventListener('input', () => { state.size = r.value / 100; });
    row.append(r);
    return row;
}

function detailsBox() {
    const box = el('section', 'box');
    box.append(el('h2', null, 'Detalles'));
    const grid = el('div', 'sws');
    BEAD_LIST.forEach(([key, name]) => {
        grid.append(swatch({
            label: name,
            on: state.tool === 'bead' && state.bead === key,
            draw: (g, W, H) => {
                const bg = g.createRadialGradient(W * 0.35, H * 0.3, 0, W / 2, H / 2, W * 0.75);
                bg.addColorStop(0, '#ffffff');
                bg.addColorStop(1, '#e9defa');
                g.fillStyle = bg;
                g.fillRect(0, 0, W, H);
                stampBead(g, key, W / 2, H / 2, key === 'destello' ? 1.2 : 1.45);
            },
            onClick: () => pick('bead', { same: () => state.bead === key, set: () => { state.bead = key; } })
        }));
    });
    box.append(grid);
    if (!isDesktop()) box.append(sizeRow());
    return box;
}

function brushBox() {
    const box = el('section', 'box brushbox');
    const row = el('div', 'pills');
    [['Pincel', false], ['Goma', true]].forEach(([label, erase]) => {
        const on = state.tool === 'brush' && state.eraser === erase;
        const b = el('button', 'pill' + (on ? ' on' : ''), label);
        b.type = 'button';
        b.setAttribute('aria-pressed', on);
        b.addEventListener('click', () => {
            if (on) state.tool = 'polish';
            else { state.tool = 'brush'; state.eraser = erase; }
            refresh();
            showHint();
        });
        row.append(b);
    });
    box.append(row, sizeRow());
    return box;
}

const boxFor = {
    esmaltes: bottlesBox,
    acabados: finishesBox,
    dibujos: patternsBox,
    detalles: detailsBox,
    pincel: brushBox
};

function buildTabs() {
    const nav = $('#tabs');
    nav.replaceChildren();
    TABS.forEach((t) => {
        const on = state.tab === t.id;
        const b = el('button', 'tab' + (on ? ' on' : ''), t.label);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', on);
        b.addEventListener('click', () => {
            state.tab = t.id;
            state.tool = t.tool;
            if (t.id === 'pincel') state.eraser = false;
            refresh();
            showHint();
        });
        nav.append(b);
    });
}

// ---------- formas
function buildShapes() {
    const nav = $('#shapes');
    nav.replaceChildren();
    Object.entries(SHAPES).forEach(([key, s]) => {
        const on = state.shape === key;
        const b = el('button', 'pill' + (on ? ' on' : ''), s.label);
        b.type = 'button';
        b.setAttribute('aria-pressed', on);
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
    const left = $('#left'), right = $('#right'), panel = $('#panel');
    const keep = [left.scrollTop, right.scrollTop, panel.scrollTop];
    if (isDesktop()) {
        left.replaceChildren(bottlesBox(), brushBox(), detailsBox());
        right.replaceChildren(finishesBox(), patternsBox());
        $('#tabs').replaceChildren();
        panel.replaceChildren();
    } else {
        left.replaceChildren();
        right.replaceChildren();
        buildTabs();
        panel.replaceChildren(boxFor[state.tab]());
    }
    left.scrollTop = keep[0];
    right.scrollTop = keep[1];
    panel.scrollTop = keep[2];
    const b = $('#btnAll');
    b.classList.toggle('on', state.all);
    b.setAttribute('aria-pressed', state.all);
    syncHand();
}

// la mano sostiene el frasco con el color elegido (para el esmalte, los dibujos y el pincel; no para acabados, perlas ni goma)
let hand = null;
function syncHand() {
    if (!hand) return;
    const uses = state.tool === 'polish' || state.tool === 'pattern' || (state.tool === 'brush' && !state.eraser);
    hand.sync(state.polish, uses);
}

// ---------- mensaje flotante
function hintText() {
    const color = polishName().toLowerCase();
    let t;
    switch (state.tool) {
        case 'finish': t = `Tocá una uña para dejarla en ${nameOf(FINISHES, state.finish).toLowerCase()}`; break;
        case 'pattern':
            t = state.patternKey ? `Tocá una uña: ${nameOf(PATTERN_LIST, state.patternKey).toLowerCase()} en ${color}` : 'Tocá una uña para sacarle el dibujo';
            break;
        case 'bead': t = `Tocá la uña para pegar: ${nameOf(BEAD_LIST, state.bead).toLowerCase()}`; break;
        case 'brush': t = state.eraser ? 'Pasá el dedo para borrar' : `Dibujá en ${color} sobre la uña`; break;
        default: t = 'Tocá o arrastrá sobre las uñas';
    }
    return t + (state.all && MULTI.has(state.tool) ? ', a las diez' : '');
}
let hintTimer;
function showHint(text) {
    const h = $('#hint');
    h.textContent = text || hintText();
    h.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(hideHint, 3200);
}
function hideHint() {
    $('#hint').classList.remove('show');
}

// ---------- botones de abajo de la bandeja
let clearArmed = 0;
function clearAll() {
    const btn = $('#btnClear');
    if (!clearArmed) {
        clearArmed = setTimeout(() => { clearArmed = 0; btn.classList.remove('armed'); }, 2600);
        btn.classList.add('armed');
        return;
    }
    clearTimeout(clearArmed);
    clearArmed = 0;
    btn.classList.remove('armed');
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
        showHint(state.all ? 'Esmalte, acabado y dibujo van a las diez uñas' : 'Ahora pintás una uña por vez');
    });
    $('#btnBuy').addEventListener('click', () => openOrder({ game, state }));
    desktopQuery.addEventListener('change', refresh);
    // el reloj de la barra de tareas
    const clock = $('#clock');
    const tick = () => { clock.textContent = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); };
    tick();
    setInterval(tick, 30000);
    const price = $('#price');
    if (SHOP.price != null) {
        price.hidden = false;
        price.innerHTML = `set de diez uñas <b>${SHOP.currency}${SHOP.price}</b>`;
        $('#btnBuy').textContent = 'Comprar mi set';
    } else {
        $('#btnBuy').textContent = 'Pedir mi set';
    }
}

// ------------------------------------------------------------------ arranque
async function start() {
    try {
        wire();
        game = createGame({ canvas: $('#gl'), stage: $('#stage'), designs: state.designs, shapeKey: state.shape });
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
