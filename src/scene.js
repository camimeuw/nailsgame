import {
    AppBase, AppOptions, WebglGraphicsDevice, RenderComponentSystem, CameraComponentSystem,
    LightComponentSystem, ParticleSystemComponentSystem, Entity, Mesh, MeshInstance, StandardMaterial, Texture, Color, Vec3, Quat,
    Curve, CurveSet,
    FILLMODE_NONE, RESOLUTION_AUTO, LAYERID_WORLD, LAYERID_IMMEDIATE, TONEMAP_NEUTRAL, PIXELFORMAT_RGBA8, PIXELFORMAT_SRGBA8,
    FILTER_LINEAR, FILTER_LINEAR_MIPMAP_LINEAR, ADDRESS_CLAMP_TO_EDGE, BLEND_ADDITIVE
} from 'playcanvas';
import { createEnvAtlas } from './env.js';
import { SHAPES, buildNail, pickNail, pointOnNail, outlinePath } from './nailMesh.js';
import { TEX_W, TEX_H, makeCanvas } from './design.js';

/**
 * Las 10 uñas en una sola escena: 10 meshes = 10 draw calls (+1 de chispas cuando hay).
 * Los dibujos, perlas, gemas y contornos se pintan en la textura de cada uña, así que
 * no suman objetos. Solo se renderiza cuando algo cambia (autoRender apagado).
 */

// de izquierda a derecha: mano izquierda (meñique → pulgar) y mano derecha (pulgar → meñique)
export const FINGERS = [
    'Meñique izq.', 'Anular izq.', 'Mayor izq.', 'Índice izq.', 'Pulgar izq.',
    'Pulgar der.', 'Índice der.', 'Mayor der.', 'Anular der.', 'Meñique der.'
];
const SIZE = [0.78, 0.9, 0.98, 0.94, 1.06, 1.06, 0.94, 0.98, 0.9, 0.78];
const GAP = 0.2;
const ROW_Y = 1.12;
const FOV = 22;
const TILT = 7; // grados máximos de inclinación al mover el dedo / mouse

const ROW_W = SIZE.slice(0, 5).reduce((a, b) => a + b, 0) + GAP * 4;
const BOUNDS_W = ROW_W + 0.55;
const BOUNDS_H = ROW_Y * 2 + 1.9 + 0.75; // arriba queda lugar para la reja
const CAM_Y = 0.3;

export function createScene({ canvas, stage, designs, shapeKey, onFail }) {
    // Solo los sistemas que se usan (cámara, luz, render y partículas): el motor completo pesa el doble
    const app = new AppBase(canvas);
    const options = new AppOptions();
    options.graphicsDevice = new WebglGraphicsDevice(canvas, {
        antialias: true, alpha: true, powerPreference: 'high-performance'
    });
    options.componentSystems = [RenderComponentSystem, CameraComponentSystem, LightComponentSystem, ParticleSystemComponentSystem];
    options.resourceHandlers = [];
    options.devtools = true;
    app.init(options);
    app.setCanvasFillMode(FILLMODE_NONE);
    app.setCanvasResolution(RESOLUTION_AUTO);
    app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    app.autoRender = false;
    app.scene.envAtlas = createEnvAtlas(app.graphicsDevice);
    app.scene.skyboxIntensity = 1;
    app.scene.exposure = 1;
    const device = app.graphicsDevice;
    device.on?.('devicelost', () => onFail && onFail());

    const invalidate = () => { app.renderNextFrame = true; };

    // ------------------------------------------------------------- cámara y luz
    const camera = new Entity('camara');
    camera.addComponent('camera', {
        clearColor: new Color(0, 0, 0, 0), fov: FOV, nearClip: 1, farClip: 60, toneMapping: TONEMAP_NEUTRAL,
        layers: [LAYERID_WORLD, LAYERID_IMMEDIATE] // sin capa de cielo: el fondo es la bandeja
    });
    app.root.addChild(camera);
    const sun = new Entity('luz');
    sun.addComponent('light', { type: 'directional', color: new Color(1, 0.96, 0.94), intensity: 0.9 });
    sun.setEulerAngles(53, 22, 0);
    app.root.addChild(sun);

    // ------------------------------------------------------------- texturas
    const compose = makeCanvas(TEX_W, TEX_H);
    const cg = compose.getContext('2d');
    const texOpts = {
        mipmaps: true, minFilter: FILTER_LINEAR_MIPMAP_LINEAR, magFilter: FILTER_LINEAR,
        addressU: ADDRESS_CLAMP_TO_EDGE, addressV: ADDRESS_CLAMP_TO_EDGE, anisotropy: 4
    };
    const { normal: glitterNormalCanvas, dots: glitterDots } = makeGlitter();
    const glitterNormal = new Texture(device, { name: 'glitter', width: TEX_W, height: TEX_H, format: PIXELFORMAT_RGBA8, ...texOpts });
    glitterNormal.setSource(glitterNormalCanvas);

    const innerMeshOutline = {};
    const outlineFor = (key) => (innerMeshOutline[key] ||= outlinePath(SHAPES[key], TEX_W, TEX_H));

    // ------------------------------------------------------------- las 10 uñas
    const group = new Entity('mesa');
    app.root.addChild(group);
    const nails = designs.map((design, i) => {
        const tex = new Texture(device, { name: 'una' + i, width: TEX_W, height: TEX_H, format: PIXELFORMAT_SRGBA8, ...texOpts });
        tex.setSource(compose);
        const material = new StandardMaterial();
        material.diffuse = new Color(1, 1, 1);
        material.diffuseMap = tex;
        material.useMetalness = true;
        material.update();
        const entity = new Entity('una' + i);
        const nail = { i, design, tex, material, entity, data: null, mi: null, hover: 0, size: SIZE[i], dirty: true };
        group.addChild(entity);
        return nail;
    });

    function layout() {
        const shape = SHAPES[state.shape];
        nails.forEach((n) => {
            const hand = n.i < 5 ? 0 : 1;
            const k = n.i % 5;
            let x = -ROW_W / 2;
            for (let j = 0; j < k; j++) x += SIZE[hand * 5 + j] + GAP;
            n.cx = x + n.size / 2;
            n.cy = hand === 0 ? ROW_Y : -ROW_Y;
            n.entity.setLocalPosition(n.cx, n.cy - (shape.L * n.size) / 2, 0);
            n.entity.setLocalScale(n.size, n.size, n.size);
        });
    }

    const state = { shape: shapeKey };
    function buildAll() {
        const shape = SHAPES[state.shape];
        nails.forEach((n) => {
            const old = n.data;
            n.data = buildNail(device, shape);
            if (!n.mi) {
                n.mi = new MeshInstance(n.data.mesh, n.material);
                n.entity.addComponent('render', { meshInstances: [n.mi], castShadows: false, receiveShadows: false });
            } else {
                n.mi.mesh = n.data.mesh;
            }
            old?.mesh.destroy();
            n.dirty = true;
        });
        layout();
        invalidate();
    }

    // ------------------------------------------------------------- acabados
    function applyFinish(i) {
        const n = nails[i];
        const m = n.material;
        const f = n.design.finish;
        m.metalness = 0;
        m.gloss = 0.88;
        m.clearCoat = 1;
        m.clearCoatGloss = 0.98;
        m.normalMap = null;
        m.useIridescence = false;
        if (f === 'mate') {
            m.gloss = 0.22;
            m.clearCoat = 0;
        } else if (f === 'glitter') {
            m.normalMap = glitterNormal;
            m.bumpiness = 1.4;
            m.gloss = 0.86;
            m.clearCoat = 0;
        } else if (f === 'cromo') {
            m.metalness = 0.92;
            m.gloss = 0.93;
            m.clearCoat = 0;
        } else if (f === 'perlado') {
            m.useIridescence = true;
            m.iridescence = 1;
            m.iridescenceRefractionIndex = 1.35;
            m.iridescenceThicknessMin = 150;
            m.iridescenceThicknessMax = 520;
        }
        m.update();
        n.dirty = true;
        invalidate();
    }

    // ------------------------------------------------------------- chispas
    const spark = (() => {
        const c = makeCanvas(64, 64);
        const g = c.getContext('2d');
        const rg = g.createRadialGradient(32, 32, 0, 32, 32, 30);
        rg.addColorStop(0, 'rgba(255,255,255,1)');
        rg.addColorStop(0.25, 'rgba(255,230,245,.55)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg;
        g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(32, 2); g.lineTo(37, 27); g.lineTo(62, 32); g.lineTo(37, 37); g.lineTo(32, 62);
        g.lineTo(27, 37); g.lineTo(2, 32); g.lineTo(27, 27);
        g.closePath();
        g.fill();
        const tex = new Texture(device, { width: 64, height: 64, format: PIXELFORMAT_RGBA8, mipmaps: false });
        tex.setSource(c);
        const e = new Entity('chispas');
        e.addComponent('particlesystem', {
            numParticles: 14, lifetime: 0.9, rate: 0.012, rate2: 0.012, loop: false, autoPlay: false,
            emitterShape: 1, emitterRadius: 0.05, colorMap: tex, blendType: BLEND_ADDITIVE, depthWrite: false, lighting: false,
            scaleGraph: new Curve([0, 0.2, 1, 0.02]),
            alphaGraph: new Curve([0, 1, 0.7, 0.7, 1, 0]),
            colorGraph: new CurveSet([[0, 1, 1, 1], [0, 0.82, 1, 0.9], [0, 0.93, 1, 1]]),
            velocityGraph: new CurveSet([[0, -1], [0, -0.3], [0, 0.4]]),
            velocityGraph2: new CurveSet([[0, 1], [0, 1.3], [0, 1]]),
            rotationSpeedGraph: new Curve([0, 90]),
            rotationSpeedGraph2: new Curve([0, -90])
        });
        app.root.addChild(e);
        return e;
    })();
    let sparkUntil = 0;
    const _w = new Vec3();
    function burst(i, s = 0, t = 0.55) {
        const n = nails[i];
        pointOnNail(SHAPES[state.shape], s, t, 0.06, _w);
        n.entity.getWorldTransform().transformPoint(_w, _w);
        _w.z += 0.15;
        spark.setPosition(_w);
        spark.particlesystem.reset();
        spark.particlesystem.play();
        sparkUntil = performance.now() + 1400;
        invalidate();
    }

    // ------------------------------------------------------------- componer texturas
    function composeNail(n) {
        const d = n.design;
        cg.clearRect(0, 0, TEX_W, TEX_H);
        d.renderBase(cg);
        cg.drawImage(d.ink, 0, 0);
        if (d.finish === 'glitter') cg.drawImage(glitterDots, 0, 0);
        // contorno de dibujito (parte de la textura, no cuesta nada)
        cg.lineWidth = 7;
        cg.strokeStyle = '#1d1722';
        cg.lineJoin = 'round';
        cg.stroke(outlineFor(state.shape));
        n.tex.upload();
    }

    // ------------------------------------------------------------- movimiento
    const view = { tx: 0, ty: 0, x: 0, y: 0, t: 0, t0: performance.now(), calm: true, still: false };
    const q1 = new Quat();
    const q2 = new Quat();
    const WIPE_SECS = 0.42;
    function onUpdate(dt) {
        view.t = (performance.now() - view.t0) / 1000; // reloj real: no depende de los fps
        let moving = false;
        for (const n of nails) {
            if (n.design.wipe) {
                n.design.wipe.t += dt / WIPE_SECS;
                if (n.design.wipe.t >= 1) n.design.wipe = null;
                n.dirty = true;
            }
            if (n.dirty) {
                composeNail(n);
                n.dirty = false;
                moving = true;
            }
            const target = n.hover && !view.still ? 1.045 : 1;
            const cur = n.entity.getLocalScale().x / n.size;
            if (Math.abs(cur - target) > 0.002) {
                const k = cur + (target - cur) * Math.min(1, dt * 16);
                n.entity.setLocalScale(n.size * k, n.size * k, n.size * k);
                moving = true;
            }
        }
        // inclinación suave hacia donde está el dedo; al principio la mesa se mece sola
        let tx = view.tx;
        let ty = view.ty;
        if (view.calm && view.t < 7) {
            const k = Math.min(1, view.t / 1.2) * Math.max(0, 1 - Math.max(0, view.t - 5) / 2);
            tx = Math.sin(view.t * 1.4) * 0.8 * k;
            ty = Math.sin(view.t * 0.9 + 1) * 0.5 * k;
            moving = true;
        }
        if (view.still) { tx = 0; ty = 0; }
        const f = Math.min(1, dt * 9);
        if (Math.abs(view.x - tx) > 0.0005 || Math.abs(view.y - ty) > 0.0005) {
            view.x += (tx - view.x) * f;
            view.y += (ty - view.y) * f;
            moving = true;
        }
        if (view.still) { view.x = 0; view.y = 0; }
        q1.setFromEulerAngles(-view.y * TILT, 0, 0);
        q2.setFromEulerAngles(0, view.x * TILT, 0);
        group.setLocalRotation(q2.mul(q1));
        if (performance.now() < sparkUntil) moving = true;
        if (moving) invalidate();
    }
    app.on('update', onUpdate);

    function resize() {
        const w = Math.max(1, stage.clientWidth);
        const h = Math.max(1, stage.clientHeight);
        app.resizeCanvas(w, h);
        const aspect = w / h;
        const tanHalf = Math.tan((FOV / 2) * Math.PI / 180);
        const d = Math.max(BOUNDS_H / (2 * tanHalf), BOUNDS_W / aspect / (2 * tanHalf));
        camera.setPosition(0, CAM_Y, d);
        invalidate();
    }
    window.addEventListener('resize', resize);
    new ResizeObserver(resize).observe(stage);

    // ------------------------------------------------------------- tocar una uña
    const _o = new Vec3(), _e = new Vec3(), _dir = new Vec3(), _lo = new Vec3(), _le = new Vec3(), _ld = new Vec3();
    function pick(clientX, clientY) {
        const r = canvas.getBoundingClientRect();
        const x = clientX - r.left;
        const y = clientY - r.top;
        const cam = camera.camera;
        cam.screenToWorld(x, y, cam.nearClip, _o, r.width, r.height);
        cam.screenToWorld(x, y, cam.farClip, _e, r.width, r.height);
        _dir.sub2(_e, _o).normalize();
        let best = null;
        for (const n of nails) {
            // descarte rápido: ¿pasa el rayo cerca de esta uña?
            const c = n.entity.getPosition();
            const wc = _lo.copy(n.entity.up).mulScalar((SHAPES[state.shape].L * n.size) / 2).add(c);
            _ld.sub2(wc, _o);
            const along = _ld.dot(_dir);
            const dist = _ld.sub(_le.copy(_dir).mulScalar(along)).length();
            if (dist > 1.25 * n.size) continue;
            const inv = n.entity.getWorldTransform().clone().invert();
            inv.transformPoint(_o, _lo);
            inv.transformPoint(_e, _le);
            _ld.sub2(_le, _lo).normalize();
            const hit = pickNail(n.data, _lo, _ld);
            if (hit && (!best || hit.dist * n.size < best.dist)) best = { ...hit, dist: hit.dist * n.size, i: n.i };
        }
        return best;
    }

    // ------------------------------------------------------------- foto del set
    function capture() {
        return new Promise((resolve) => {
            const prev = view.still;
            view.still = true;
            nails.forEach((n) => n.entity.setLocalScale(n.size, n.size, n.size));
            group.setLocalRotation(Quat.IDENTITY);
            app.once('frameend', () => {
                const c = makeCanvas(canvas.width, canvas.height);
                c.getContext('2d').drawImage(canvas, 0, 0);
                view.still = prev;
                invalidate();
                resolve(c);
            });
            invalidate();
        });
    }

    // ------------------------------------------------------------- API
    buildAll();
    nails.forEach((_, i) => applyFinish(i));
    resize();
    app.start();

    return {
        app,
        invalidate,
        resize,
        pick,
        burst,
        capture,
        applyFinish,
        markDirty: (i) => { nails[i].dirty = true; invalidate(); },
        startWipe(i, from) {
            nails[i].design.wipe = { from, t: 0 };
            nails[i].dirty = true;
            invalidate();
        },
        setShape(key) {
            state.shape = key;
            buildAll();
        },
        setHover(i) {
            nails.forEach((n) => { n.hover = n.i === i ? 1 : 0; });
            invalidate();
        },
        tilt(nx, ny) {
            view.calm = false;
            view.tx = nx;
            view.ty = ny;
            invalidate();
        },
        stats: () => ({
            drawCalls: app.stats?.frame?.drawCalls ?? app.stats?.drawCalls?.total,
            nails: nails.length
        }),
        get nails() { return nails; }
    };
}

// normal map de mini-espejitos al azar + brillitos de color para la pintura
function makeGlitter() {
    const c = makeCanvas(TEX_W, TEX_H);
    const g = c.getContext('2d');
    g.fillStyle = 'rgb(128,128,255)';
    g.fillRect(0, 0, TEX_W, TEX_H);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
        const x = rnd() * TEX_W;
        const y = rnd() * TEX_H;
        const r = 0.8 + rnd() * 1.5;
        const a = rnd() * Math.PI * 2;
        const m = 0.45 + rnd() * 0.5;
        const nx = Math.cos(a) * m;
        const ny = Math.sin(a) * m;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        g.fillStyle = `rgb(${Math.round((nx * 0.5 + 0.5) * 255)},${Math.round((ny * 0.5 + 0.5) * 255)},${Math.round((nz * 0.5 + 0.5) * 255)})`;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
    }
    const dots = makeCanvas(TEX_W, TEX_H);
    const d = dots.getContext('2d');
    const cols = ['#ffffff', '#ffd6ec', '#d9f7ff', '#fff3b0', '#e4d0ff'];
    for (let i = 0; i < 520; i++) {
        d.fillStyle = cols[Math.floor(rnd() * cols.length)];
        d.globalAlpha = 0.45 + rnd() * 0.5;
        d.beginPath();
        d.arc(rnd() * TEX_W, rnd() * TEX_H, 0.6 + rnd() * 1.1, 0, Math.PI * 2);
        d.fill();
    }
    return { normal: c, dots };
}
