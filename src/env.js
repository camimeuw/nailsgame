import {
    Texture, EnvLighting, PIXELFORMAT_RGBA8, TEXTURETYPE_RGBE, TEXTUREPROJECTION_EQUIRECT,
    FILTER_LINEAR, ADDRESS_REPEAT, ADDRESS_CLAMP_TO_EDGE
} from 'playcanvas';

/**
 * Estudio de fotos de uñas creado por código: cielo lavanda + luces blandas (cuadradas),
 * un aro de luz y una tira menta. Es HDR (RGBE) para que los reflejos brillen de verdad.
 * Así no hace falta bajar ninguna imagen.
 */
const D = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

// cajas de luz: [azimut, elevación, medio-ancho, medio-alto, intensidad, [r,g,b]]
const BOXES = [
    [-55, 38, 20, 15, 14, [1, 0.97, 0.95]],
    [62, 14, 9, 30, 8, [1, 0.72, 0.88]],
    [155, 5, 40, 6, 5, [0.55, 1, 0.88]],
    [-140, 30, 14, 10, 6, [0.8, 0.8, 1]]
];
const RING = { az: 0, el: 24, r0: 10, r1: 17, k: 11 };

function envColor(az, el) {
    // cielo
    const up = Math.sin(el * D);
    const top = [0.34, 0.3, 0.52];
    const mid = [0.52, 0.42, 0.58];
    const low = [0.16, 0.12, 0.18];
    let c = up > 0
        ? [lerp(mid[0], top[0], up), lerp(mid[1], top[1], up), lerp(mid[2], top[2], up)]
        : [lerp(mid[0], low[0], -up * 1.5), lerp(mid[1], low[1], -up * 1.5), lerp(mid[2], low[2], -up * 1.5)];
    c = c.map((v) => v * 0.8);
    for (const [baz, bel, hw, hh, k, col] of BOXES) {
        let daz = az - baz;
        daz = ((daz + 540) % 360) - 180;
        const m = (1 - sm(hw - 3, hw, Math.abs(daz))) * (1 - sm(hh - 3, hh, Math.abs(el - bel)));
        if (m > 0) c = c.map((v, i) => v + col[i] * k * m);
    }
    // aro de luz
    let daz = az - RING.az;
    daz = ((daz + 540) % 360) - 180;
    const dist = Math.hypot(daz * Math.cos(el * D), el - RING.el);
    const ring = sm(RING.r0 - 2, RING.r0, dist) * (1 - sm(RING.r1 - 2, RING.r1, dist));
    return c.map((v) => v + ring * RING.k);
}

function toRGBE(r, g, b, out, o) {
    const m = Math.max(r, g, b);
    if (m < 1e-6) {
        out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0;
        return;
    }
    const e = Math.ceil(Math.log2(m));
    const f = 255 / Math.pow(2, e);
    out[o] = Math.min(255, Math.round(r * f));
    out[o + 1] = Math.min(255, Math.round(g * f));
    out[o + 2] = Math.min(255, Math.round(b * f));
    out[o + 3] = e + 128;
}

export function createEnvAtlas(device) {
    const w = 256;
    const h = 128;
    const data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
        const el = 90 - ((y + 0.5) / h) * 180; // fila 0 = arriba
        for (let x = 0; x < w; x++) {
            const az = ((x + 0.5) / w - 0.5) * 360;
            const [r, g, b] = envColor(az, el);
            toRGBE(r, g, b, data, (y * w + x) * 4);
        }
    }
    const tex = new Texture(device, {
        name: 'estudio',
        width: w,
        height: h,
        format: PIXELFORMAT_RGBA8,
        type: TEXTURETYPE_RGBE,
        projection: TEXTUREPROJECTION_EQUIRECT,
        mipmaps: false,
        minFilter: FILTER_LINEAR,
        magFilter: FILTER_LINEAR,
        addressU: ADDRESS_REPEAT,
        addressV: ADDRESS_CLAMP_TO_EDGE
    });
    tex.lock().set(data);
    tex.unlock();
    const source = EnvLighting.generateLightingSource(tex);
    const atlas = EnvLighting.generateAtlas(source, { size: 256 });
    source.destroy();
    tex.destroy();
    return atlas;
}
