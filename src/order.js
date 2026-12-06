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

// La tarjeta con el diseño: las 10 uñas sobre el color del lienzo, con las fuentes del juego
async function renderCard(game, state) {
    await Promise.all([
        document.fonts.load('italic 700 48px "Libre Franklin"', 'my nails').catch(() => {}),
        document.fonts.load('28px "Essays 1743"', 'Almendra uñas').catch(() => {})
    ]);
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#3a6ea5';
    const shot = game.capture(paper);
    const W = 1200;
    const pad = 56;
    const head = 190;
    const imgW = W - pad * 2;
    const imgH = Math.round((imgW * shot.height) / shot.width);
    const H = head + imgH + 128;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.font = 'italic 700 112px "Libre Franklin", "Franklin Gothic Medium", "Trebuchet MS", sans-serif';
    g.fillStyle = 'rgba(0,20,70,.55)';
    g.fillText('my nails', W / 2 + 4, 138 + 5);
    g.fillStyle = '#ffffff';
    g.fillText('my nails', W / 2, 138);
    g.drawImage(shot, pad, head, imgW, imgH);
    g.font = '64px "Essays 1743", Georgia, serif';
    const caption = `${SHAPES[state.shape].label}, set de diez uñas`;
    g.fillStyle = 'rgba(0,20,70,.55)';
    g.fillText(caption, W / 2 + 3, H - 50 + 3);
    g.fillStyle = '#ffffff';
    g.fillText(caption, W / 2, H - 50);
    return c;
}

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
        <label>Notas o talles (opcional)<textarea id="oNotes" rows="2" placeholder="Ej: uñas cortas, talle del pulgar..."></textarea></label>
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
