import { Mesh, Vec3, calculateNormals } from 'playcanvas';

export const HW = 0.5; // medio ancho de referencia
export const LMAX = 1.75; // largo máximo (para la textura)
const COLS = 24;
const ROWS = 40;
const THICK = 0.05;

// kind: cap = punta redondeada (curva), coffin = punta ancha y plana, flat = cuadrada
export const SHAPES = {
    almendra: { label: 'Almendra', L: 1.75, kind: 'cap', c: 0.22, p: 1.5, q: 0.72, round: 0 },
    oval: { label: 'Oval', L: 1.5, kind: 'cap', c: 0.48, p: 2, q: 0.5, round: 0 },
    coffin: { label: 'Coffin', L: 1.7, kind: 'coffin', c: 0.42, endW: 0.58, round: 0.09 },
    cuadrada: { label: 'Cuadrada', L: 1.3, kind: 'flat', c: 1, round: 0.1 },
    redonda: { label: 'Redonda', L: 1.2, kind: 'cap', c: 0.68, p: 2, q: 0.5, round: 0 }
};

const smooth = (x) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
};

// ancho (mitad) de la uña a la altura t (0 = cutícula, 1 = punta), en unidades del mundo
function halfWidth(shape, t) {
    let w = 0.8 + 0.2 * smooth(t / 0.2);
    if (t > shape.c) {
        const u = (t - shape.c) / (1 - shape.c);
        if (shape.kind === 'cap') w *= Math.pow(Math.max(0, 1 - Math.pow(u, shape.p)), shape.q);
        else if (shape.kind === 'coffin') w *= 1 - (1 - shape.endW) * u;
    }
    let x = Math.max(w, 0.045) * HW;
    if (shape.round) {
        const d = (1 - t) * shape.L;
        const rho = shape.round;
        if (d < rho) x = x - rho + Math.sqrt(Math.max(0, rho * rho - (rho - d) * (rho - d)));
    }
    // esquinas de abajo (cutícula) redondeadas
    const rb = 0.12;
    const db = t * shape.L;
    if (db < rb) x = x - rb + Math.sqrt(Math.max(0, rb * rb - (rb - db) * (rb - db)));
    return Math.max(x, 0.02);
}
export const halfWidthAt = halfWidth;

// punto de la superficie (s en [-1,1] a lo ancho, t en [0,1] a lo largo)
function surface(shape, s, t, out = new Vec3()) {
    const x = s * halfWidth(shape, t);
    const y = t * shape.L;
    const arch = 0.2 * (1 - (x / HW) * (x / HW));
    const z = arch - 0.22 * t * t;
    return out.set(x, y, z);
}

const _a = new Vec3();
const _b = new Vec3();
const _c = new Vec3();
const _d = new Vec3();

export function surfaceNormal(shape, s, t, out = new Vec3()) {
    const e = 0.01;
    const s0 = Math.max(-1, s - e), s1 = Math.min(1, s + e);
    const t0 = Math.max(0, t - e), t1 = Math.min(1, t + e);
    surface(shape, s1, t, _a).sub(surface(shape, s0, t, _b));
    surface(shape, s, t1, _c).sub(surface(shape, s, t0, _d));
    return out.cross(_a, _c).normalize();
}

export function pointOnNail(shape, s, t, lift = 0, out = new Vec3()) {
    surface(shape, s, t, out);
    if (lift) out.add(surfaceNormal(shape, s, t, _a).mulScalar(lift));
    return out;
}

/**
 * Crea los dos meshes de la uña: la cáscara de arriba (con el diseño, borde incluído) y la
 * parte de abajo (el "interior" de la press-on). Devuelve también los datos para el rayo.
 */
export function buildNail(device, shape) {
    const nx = COLS + 1;
    const ny = ROWS + 1;
    const topPos = new Float32Array(nx * ny * 3);
    const uv = new Float32Array(nx * ny * 2);
    const tmp = new Vec3();
    for (let j = 0; j < ny; j++) {
        const t = j / ROWS;
        for (let i = 0; i < nx; i++) {
            const s = (i / COLS) * 2 - 1;
            surface(shape, s, t, tmp);
            const k = j * nx + i;
            topPos[k * 3] = tmp.x;
            topPos[k * 3 + 1] = tmp.y;
            topPos[k * 3 + 2] = tmp.z;
            uv[k * 2] = (tmp.x + HW) / (2 * HW);
            uv[k * 2 + 1] = 1 - tmp.y / LMAX;
        }
    }
    const topIdx = [];
    for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
            const a = j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx;
            topIdx.push(a, b, c, a, c, d);
        }
    }
    const topNormals = calculateNormals(Array.from(topPos), topIdx);

    // cara interior: la superficie bajada a lo largo de la normal
    const innerPos = new Float32Array(topPos.length);
    for (let k = 0; k < nx * ny; k++) {
        innerPos[k * 3] = topPos[k * 3] - topNormals[k * 3] * THICK;
        innerPos[k * 3 + 1] = topPos[k * 3 + 1] - topNormals[k * 3 + 1] * THICK;
        innerPos[k * 3 + 2] = topPos[k * 3 + 2] - topNormals[k * 3 + 2] * THICK;
    }

    // borde (pared): recorrido por el contorno
    const loop = [];
    for (let j = 0; j < ROWS; j++) loop.push(j * nx);
    for (let i = 0; i < COLS; i++) loop.push(ROWS * nx + i);
    for (let j = ROWS; j > 0; j--) loop.push(j * nx + COLS);
    for (let i = COLS; i > 0; i--) loop.push(i);

    const total = nx * ny;
    const pos = new Float32Array((total + loop.length) * 3);
    pos.set(topPos);
    const uvs = new Float32Array((total + loop.length) * 2);
    uvs.set(uv);
    const idx = topIdx.slice();
    loop.forEach((vi, n) => {
        const w = total + n;
        pos[w * 3] = innerPos[vi * 3];
        pos[w * 3 + 1] = innerPos[vi * 3 + 1];
        pos[w * 3 + 2] = innerPos[vi * 3 + 2];
        uvs[w * 2] = uv[vi * 2];
        uvs[w * 2 + 1] = uv[vi * 2 + 1];
    });
    for (let n = 0; n < loop.length; n++) {
        const n2 = (n + 1) % loop.length;
        const T1 = loop[n], T2 = loop[n2], B1 = total + n, B2 = total + n2;
        idx.push(T1, T2, B1, T2, B2, B1);
    }
    const normals = calculateNormals(Array.from(pos), idx);

    const mesh = new Mesh(device);
    mesh.setPositions(pos);
    mesh.setNormals(normals);
    mesh.setUvs(0, uvs);
    mesh.setIndices(idx);
    mesh.update();

    return { mesh, topPos, uv, topIdx, shape };
}

// ---------- rayo contra la cara de arriba (Möller–Trumbore) ----------
const e1 = new Vec3();
const e2 = new Vec3();
const pv = new Vec3();
const tv = new Vec3();
const qv = new Vec3();

/** origin y dir en coordenadas locales de la uña. Devuelve {u, v, s, t, dist} o null. */
export function pickNail(data, origin, dir) {
    const { topPos, uv, topIdx } = data;
    let best = null;
    let bestDist = Infinity;
    for (let k = 0; k < topIdx.length; k += 3) {
        const ia = topIdx[k], ib = topIdx[k + 1], ic = topIdx[k + 2];
        const ax = topPos[ia * 3], ay = topPos[ia * 3 + 1], az = topPos[ia * 3 + 2];
        e1.set(topPos[ib * 3] - ax, topPos[ib * 3 + 1] - ay, topPos[ib * 3 + 2] - az);
        e2.set(topPos[ic * 3] - ax, topPos[ic * 3 + 1] - ay, topPos[ic * 3 + 2] - az);
        pv.cross(dir, e2);
        const det = e1.dot(pv);
        if (Math.abs(det) < 1e-9) continue;
        const inv = 1 / det;
        tv.set(origin.x - ax, origin.y - ay, origin.z - az);
        const bu = tv.dot(pv) * inv;
        if (bu < 0 || bu > 1) continue;
        qv.cross(tv, e1);
        const bv = dir.dot(qv) * inv;
        if (bv < 0 || bu + bv > 1) continue;
        const dist = e2.dot(qv) * inv;
        if (dist > 0 && dist < bestDist) {
            bestDist = dist;
            const bw = 1 - bu - bv;
            best = {
                u: uv[ia * 2] * bw + uv[ib * 2] * bu + uv[ic * 2] * bv,
                v: uv[ia * 2 + 1] * bw + uv[ib * 2 + 1] * bu + uv[ic * 2 + 1] * bv,
                dist
            };
        }
    }
    if (!best) return null;
    // de uv a (s, t)
    const y = (1 - best.v) * LMAX;
    const x = best.u * 2 * HW - HW;
    const shape = data.shape;
    const t = Math.min(1, Math.max(0, y / shape.L));
    const hw = halfWidth(shape, t);
    best.t = t;
    best.s = Math.max(-1, Math.min(1, x / hw));
    return best;
}

/** contorno de la uña en coordenadas de la textura (para recortar miniaturas) */
export function outlinePath(shape, W, H) {
    const p = new Path2D();
    const pts = [];
    const n = 40;
    const toTex = (x, y) => [((x + HW) / (2 * HW)) * W, (1 - y / LMAX) * H];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        pts.push(toTex(-halfWidth(shape, t), t * shape.L));
    }
    for (let i = n; i >= 0; i--) {
        const t = i / n;
        pts.push(toTex(halfWidth(shape, t), t * shape.L));
    }
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
}
