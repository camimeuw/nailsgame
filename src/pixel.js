// Dibujos en punto de cruz / pixel. Cada dibujo es una lista de filas.
// Los "half" se espejan para que siempre queden simétricos.
const mirror = (half) => half.map((r) => r + r.slice(0, -1).split('').reverse().join(''));

export const BITMAPS = {
    lazo: mirror(['.##...', '####.#', '######', '####.#', '.##...']),
    corazon: mirror(['.###..', '#####.', '######', '######', '.#####', '..####', '...###', '....##', '.....#']),
    mariposa: [
        '.#...#.#...#.',
        '###...#...###',
        '####..#..####',
        '####..#..####',
        '.###..#..###.',
        '###...#...###',
        '##....#....##',
        '.#....#....#.'
    ],
    destello: mirror(['.....#', '.....#', '....##', '..####', '######', '..####', '....##', '.....#', '.....#']),
    diente: mirror(['..####', '.#####', '######', '######', '######', '.#####', '.####.', '.###..', '.##...']),
    cruz: mirror(['....##', '....##', '....##', '..####', '..####', '....##', '....##', '....##', '....##']),
    conejo: mirror(['.##...', '.##...', '.##...', '.####.', '######', '######', '##.###', '######', '######', '.#####', '..####'])
};

// Íconos de la interfaz (con colores propios)
export const ICONS = {
    botella: [
        '..kkkkk..',
        '..kkkkk..',
        '..kkkkk..',
        '..kkkkk..',
        '...bbb...',
        '.bbbbbbb.',
        'bbwbbbbbb',
        'bbwbbbbbb',
        'bbwbbbbbb',
        'bbbbbbbbb',
        'bbbbbbbbb',
        '.bbbbbbb.'
    ],
    pincel: [
        '.......kk',
        '......kkk',
        '.....kkk.',
        '....kkk..',
        '...nnn...',
        '..bbn....',
        '.bbb.....',
        'bbb......',
        'bb.......'
    ]
};

const PAL = { k: '#1d1722', w: 'rgba(255,255,255,.85)', n: '#c9c2d6' };

/**
 * Dibuja un bitmap.
 * fill: color de '#' (y de 'b' para los íconos). mode: 'stitch' (cruces) o 'square' (pixeles).
 */
export function drawBitmap(ctx, rows, x, y, cell, fill, { mode = 'stitch', outline = null } = {}) {
    const colorOf = (ch) => (ch === '#' || ch === 'b' ? fill : PAL[ch]);
    const cells = [];
    rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
            const ch = row[i];
            if (ch !== '.') cells.push([i, j, ch]);
        }
    });
    ctx.save();
    if (outline) {
        ctx.fillStyle = outline;
        for (const [i, j] of cells) {
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                ctx.fillRect(x + (i + dx) * cell, y + (j + dy) * cell, cell, cell);
            }
        }
    }
    if (mode === 'square') {
        for (const [i, j, ch] of cells) {
            ctx.fillStyle = colorOf(ch);
            ctx.fillRect(x + i * cell, y + j * cell, cell, cell);
        }
    } else {
        // punto de cruz: una "x" por celda; se agrupan por color para dibujar rápido
        const groups = new Map();
        for (const c of cells) {
            const col = colorOf(c[2]);
            if (!groups.has(col)) groups.set(col, []);
            groups.get(col).push(c);
        }
        const p = cell * 0.12;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1, cell * 0.3);
        for (const [col, list] of groups) {
            ctx.strokeStyle = col;
            ctx.beginPath();
            for (const [i, j] of list) {
                const px = x + i * cell;
                const py = y + j * cell;
                ctx.moveTo(px + p, py + p);
                ctx.lineTo(px + cell - p, py + cell - p);
                ctx.moveTo(px + cell - p, py + p);
                ctx.lineTo(px + p, py + cell - p);
            }
            ctx.stroke();
        }
    }
    ctx.restore();
}

export const bitmapSize = (rows) => [rows[0].length, rows.length];
