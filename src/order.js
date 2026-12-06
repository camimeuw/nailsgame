import { SHOP } from './config.js';
import { SHAPES } from './nailMesh.js';
import { FINGERS } from './scene.js';
import { POLISH, FINISHES, PATTERN_LIST, makeCanvas } from './design.js';

const $ = (sel) => document.querySelector(sel);
const nameOf = (list, key) => (list.find((e) => e[0] === key || e[1] === key) || [])[1];
const colorName = (hex) => (POLISH.find((p) => p[1] === hex) || ['Color personalizado'])[0];

function describe(d) {
    const bits = [colorName(d.base)];
    if (d.pattern) bits.push('dibujo ' + nameOf(PATTERN_LIST, d.pattern.key).toLowerCase());
    if (d.finish !== 'brillo') bits.push(nameOf(FINISHES, d.finish).toLowerCase());
    return bits.join(' · ');
}

export function orderText(state, extra = {}) {
    const lines = [`¡Hola! Quiero pedir mi set de uñas de "${SHOP.name}" 💅`, ''];
    lines.push(`Forma: ${SHAPES[state.shape].label}`);
    state.designs.forEach((d, i) => lines.push(`• ${FINGERS[i]}: ${describe(d)}`));
    if (SHOP.price != null) lines.push('', `Total: ${SHOP.currency}${SHOP.price}`);
    if (extra.name) lines.push('', `Nombre: ${extra.name}`);
    if (extra.notes) lines.push(`Notas / talles: ${extra.notes}`);
    lines.push('', 'Te paso la imagen de mi diseño 👇');
    return lines.join('\n');
}

// La tarjeta con el diseño: fondo pastel, título con la fuente y las 10 uñas de la bandeja
async function renderCard(scene, state) {
    await document.fonts.load('48px "In My Closet"').catch(() => {});
    const shot = await scene.capture();
    const W = 1200;
    const pad = 44;
    const head = 150;
    const imgW = W - pad * 2;
    const imgH = Math.round((imgW * shot.height) / shot.width);
    const H = head + imgH + 120;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = '#8f90d4';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff6ee';
    g.strokeStyle = '#1d1722';
    g.lineWidth = 6;
    g.beginPath();
    rrect(g, 18, 18, W - 36, H - 36, 36);
    g.fill();
    g.stroke();
    g.fillStyle = '#e9d6ff';
    g.strokeStyle = '#1d1722';
    g.lineWidth = 8;
    g.lineJoin = 'round';
    g.textAlign = 'center';
    g.font = '84px "In My Closet", "Trebuchet MS", sans-serif';
    g.strokeText('my nails', W / 2, 116);
    g.fillText('my nails', W / 2, 116);
    // bandeja
    g.fillStyle = '#e1d6f8';
    g.beginPath();
    rrect(g, pad, head, imgW, imgH, 28);
    g.fill();
    g.stroke();
    g.drawImage(shot, pad, head, imgW, imgH);
    g.fillStyle = '#1d1722';
    g.font = '800 30px "Trebuchet MS", system-ui, sans-serif';
    g.fillText(`${SHAPES[state.shape].label}  ·  set de 10 uñas`, W / 2, H - 56);
    return c;
}

const rrect = (g, x, y, w, h, r) => (g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h));
const toBlob = (canvas) => new Promise((res) => canvas.toBlob(res, 'image/png'));

export async function openOrder({ scene, state }) {
    const modal = $('#modal');
    const card = $('#modalCard');
    card.innerHTML = '<h2>tu set...</h2>';
    modal.hidden = false;

    const canvas = await renderCard(scene, state);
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
            <button class="btn pink" id="oClose" type="button">Seguir diseñando</button>
        </div>
        <p id="oMsg" role="status"></p>`;

    const close = () => { modal.hidden = true; URL.revokeObjectURL(url); };
    const say = (t) => { $('#oMsg').textContent = t; };
    $('#oClose').addEventListener('click', close);
    modal.onclick = (e) => { if (e.target === modal) close(); };

    $('#oSend').addEventListener('click', async () => {
        const text = orderText(state, { name: $('#oName').value.trim(), notes: $('#oNotes').value.trim() });
        // 1) celu: menú de compartir con imagen + texto (ahí elegís WhatsApp, Instagram, etc.)
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({ files: [file], text, title: SHOP.name });
                say('¡Listo! Gracias 💜');
                return;
            } catch (e) {
                if (e && e.name === 'AbortError') return;
            }
        }
        // 2) WhatsApp de la tienda (si está configurado) + bajar la imagen para adjuntarla
        if (SHOP.whatsapp) {
            $('#oSave').click();
            window.open(`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
            say('Se abrió WhatsApp. Adjuntá la imagen que se descargó.');
            return;
        }
        // 3) sin nada de eso: bajamos la imagen y copiamos el pedido
        $('#oSave').click();
        try {
            await navigator.clipboard.writeText(text);
            say('Se descargó la imagen y se copió tu pedido. ¡Pegalo donde se lo vas a mandar!');
        } catch {
            say('Se descargó la imagen de tu diseño.');
        }
    });
}
