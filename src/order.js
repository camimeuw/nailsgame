import { SHOP } from './config.js';
import { SHAPES } from './shapes.js';
import { nailName } from './game.js';
import { POLISH, FINISHES, PATTERN_LIST, makeCanvas, BARE } from './art.js';

const $ = (sel) => document.querySelector(sel);
const nameOf = (list, key) => (list.find((e) => e[0] === key || e[1] === key) || [])[1];
const colorName = (hex) => (POLISH.find((p) => p[1] === hex) || ['Color personalizado'])[0];

function describe(d) {
    const bits = [d.base === BARE ? 'sin esmalte' : colorName(d.base)];
    if (d.pattern) bits.push('dibujo ' + nameOf(PATTERN_LIST, d.pattern.key).toLowerCase());
    if (d.finish !== 'brillo') bits.push(nameOf(FINISHES, d.finish).toLowerCase());
    return bits.join(' · ');
}

export function orderText(state, extra = {}) {
    const lines = [`¡Hola! Quiero pedir mi set de uñas de "${SHOP.name}"`, ''];
    lines.push(`Forma: ${SHAPES[state.shape].label}`);
    state.designs.forEach((d, i) => lines.push(`• ${nailName(i)}: ${describe(d)}`));
    if (SHOP.price != null) lines.push('', `Total: ${SHOP.currency}${SHOP.price}`);
    if (extra.name) lines.push('', `Nombre: ${extra.name}`);
    if (extra.notes) lines.push(`Notas / talles: ${extra.notes}`);
    lines.push('', 'Te paso la imagen de mi diseño.');
    return lines.join('\n');
}

// La tarjeta con el diseño: la bandeja con las 10 uñas sobre el fondo lila, con las fuentes del juego
async function renderCard(game, state) {
    await Promise.all([
        document.fonts.load('48px "Qwertz Tasten"', 'my nails').catch(() => {}),
        document.fonts.load('28px "Graphers Blog"', 'ALMENDRA').catch(() => {})
    ]);
    const shot = game.capture();
    const W = 1200;
    const pad = 56;
    const head = 190;
    const imgW = W - pad * 2;
    const imgH = Math.round((imgW * shot.height) / shot.width);
    const H = head + imgH + 128;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W, H);
    [[0, '#8a72a0'], [0.28, '#c9b7e0'], [0.52, '#a58bc2'], [0.78, '#d8c9ee'], [1, '#9078ad']].forEach(([o, col]) => bg.addColorStop(o, col));
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // destellos
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#fff';
    g.shadowColor = 'rgba(255,255,255,.9)';
    g.shadowBlur = 10;
    for (let i = 0; i < 46; i++) {
        const x = rnd() * W, y = rnd() * H, R = 5 + rnd() * (i % 7 === 0 ? 20 : 9);
        g.beginPath();
        g.moveTo(x, y - R);
        g.quadraticCurveTo(x + R * 0.09, y - R * 0.09, x + R, y);
        g.quadraticCurveTo(x + R * 0.09, y + R * 0.09, x, y + R);
        g.quadraticCurveTo(x - R * 0.09, y + R * 0.09, x - R, y);
        g.quadraticCurveTo(x - R * 0.09, y - R * 0.09, x, y - R);
        g.fill();
    }
    g.shadowBlur = 0;
    g.shadowColor = 'transparent';
    g.fillStyle = '#2b2236';
    g.textAlign = 'center';
    g.font = '104px "Qwertz Tasten", "Trebuchet MS", sans-serif';
    g.fillText('my nails', W / 2, 126);
    // bandeja
    const r = 54;
    const frame = g.createLinearGradient(pad - 10, head, W - pad + 10, head + imgH);
    [[0, '#ffffff'], [0.2, '#b3b9cd'], [0.4, '#f6f7fb'], [0.6, '#8b92ab'], [0.8, '#ffffff'], [1, '#a2a8c0']].forEach(([o, col]) => frame.addColorStop(o, col));
    g.fillStyle = frame;
    g.beginPath();
    rrect(g, pad - 10, head - 10, imgW + 20, imgH + 20, r + 10);
    g.fill();
    g.strokeStyle = '#2b2236';
    g.lineWidth = 3;
    g.stroke();
    g.save();
    g.beginPath();
    rrect(g, pad, head, imgW, imgH, r);
    g.clip();
    g.drawImage(shot, pad, head, imgW, imgH);
    g.restore();
    g.font = '50px "Graphers Blog", "Arial Narrow", sans-serif';
    const caption = `${SHAPES[state.shape].label.toUpperCase()}  ·  SET DE 10 UÑAS`;
    g.lineJoin = 'round';
    g.lineWidth = 14;
    g.strokeStyle = 'rgba(255,255,255,.95)';
    g.strokeText(caption, W / 2, H - 50);
    g.fillStyle = '#2b2236';
    g.fillText(caption, W / 2, H - 50);
    return c;
}

const rrect = (g, x, y, w, h, r) => (g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h));
const toBlob = (canvas) => new Promise((res) => canvas.toBlob(res, 'image/png'));

export async function openOrder({ game, state }) {
    const modal = $('#modal');
    const card = $('#modalCard');
    card.innerHTML = '<h2>tu set...</h2>';
    modal.hidden = false;

    const canvas = await renderCard(game, state);
    const blob = await toBlob(canvas);
    const url = URL.createObjectURL(blob);
    const file = new File([blob], 'mis-unas.png', { type: 'image/png' });

    const price = SHOP.price != null ? `<p class="total">Total: <b>${SHOP.currency}${SHOP.price}</b></p>` : '';
    card.innerHTML = `
        <h2>tu set</h2>
        <img alt="Tus 10 uñas diseñadas" src="${url}">
        ${price}
        <p>${SHOP.note}</p>
        <label>Tu nombre<input id="oName" autocomplete="name" placeholder="Cómo te llamás"></label>
        <label>Notas o talles (opcional)<textarea id="oNotes" rows="2" placeholder="Ej: uñas cortas, talle del pulgar…"></textarea></label>
        <div class="btns">
            <button class="btn" id="oSend" type="button">Enviar mi pedido</button>
            <a class="btn alt" id="oSave" download="mis-unas.png" href="${url}">Guardar imagen</a>
            <button class="btn soft" id="oClose" type="button">Seguir diseñando</button>
        </div>
        <p id="oMsg" role="status"></p>`;

    const close = () => { modal.hidden = true; URL.revokeObjectURL(url); };
    const say = (t) => { $('#oMsg').textContent = t; };
    $('#oClose').addEventListener('click', close);
    modal.onclick = (e) => { if (e.target === modal) close(); };

    // Si la página corre dentro de un visor que no deja descargar con un link (como el de Claude),
    // se guarda con su propio guardado; en un navegador normal el <a download> de siempre.
    let viewerSave = null;
    if (window.claude && typeof window.claude.use === 'function') {
        Promise.resolve(window.claude.use('downloads')).then((d) => { viewerSave = d; }, () => {});
    }
    const saveImage = async () => {
        if (viewerSave) {
            try {
                await viewerSave.save({ filename: 'mis-unas.png', data: blob });
                return true;
            } catch {
                return false;
            }
        }
        $('#oSave').click();
        return true;
    };
    $('#oSave').addEventListener('click', (e) => {
        if (!viewerSave) return; // navegador normal: baja el link
        e.preventDefault();
        saveImage().then((ok) => say(ok ? 'Listo, se guardó la imagen.' : 'No se guardó la imagen.'));
    });

    $('#oSend').addEventListener('click', async () => {
        const text = orderText(state, { name: $('#oName').value.trim(), notes: $('#oNotes').value.trim() });
        // 1) celu: menú de compartir con imagen + texto (ahí elegís WhatsApp, Instagram, etc.)
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({ files: [file], text, title: SHOP.name });
                say('¡Listo! Gracias.');
                return;
            } catch (e) {
                if (e && e.name === 'AbortError') return;
            }
        }
        // 2) WhatsApp de la tienda (si está configurado) + bajar la imagen para adjuntarla
        if (SHOP.whatsapp) {
            saveImage();
            window.open(`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
            say('Se abrió WhatsApp. Adjuntá la imagen que se descargó.');
            return;
        }
        // 3) sin nada de eso: bajamos la imagen y copiamos el pedido
        let copied = Promise.resolve(false);
        try {
            copied = navigator.clipboard.writeText(text).then(() => true, () => false);
        } catch { /* sin portapapeles */ }
        const saved = await saveImage();
        const ok = await copied;
        if (saved && ok) say('Se descargó la imagen y se copió tu pedido. ¡Pegalo donde se lo vas a mandar!');
        else if (saved) say('Se descargó la imagen de tu diseño.');
        else if (ok) say('Se copió tu pedido. La imagen no se guardó: tocá "Guardar imagen".');
        else say('No se pudo guardar. Probá con "Guardar imagen".');
    });
}
