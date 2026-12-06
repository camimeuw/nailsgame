# Agrega las letras con tilde y los signos de apertura (á é í ó ú ñ ü, Á É Í Ó Ú Ñ Ü, ¿ ¡) a MidnightConstellations,
# armándolas con las mismas curvas de la fuente (letra base + su propia comilla o virgulilla).
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.boundsPen import BoundsPen

src, dst = sys.argv[1], sys.argv[2]
f = TTFont(src)
gs = f.getGlyphSet(); cm = f.getBestCmap()
glyf, hmtx = f['glyf'], f['hmtx']
order = list(f.getGlyphOrder())

def contours(name):
    rec = RecordingPen(); gs[name].draw(rec)
    out, cur = [], []
    for op, args in rec.value:
        cur.append((op, args))
        if op in ('closePath', 'endPath'):
            out.append(cur); cur = []
    return out
def bounds_of(cs):
    xs, ys = [], []
    for c in cs:
        for op, args in c:
            for p in args:
                if p is not None: xs.append(p[0]); ys.append(p[1])
    return min(xs), min(ys), max(xs), max(ys)
def replay(pen, cs):
    for c in cs:
        for op, args in c: getattr(pen, op)(*args)

def mark_acute(cx, ybot):
    cs = contours(cm[ord("'")]); x0, y0, x1, y1 = bounds_of(cs)
    sy, kx = 0.5, 0.5
    # x' = (x - xm) + cx + kx*(y' - ymid) ; y' = sy*(y - y0) + ybot
    ymid = ybot + sy * (y1 - y0) / 2
    t = (1, 0, kx * sy, sy, cx - (x0 + x1) / 2 - kx * sy * y0 - kx * sy * (y1 - y0) / 2, ybot - sy * y0)
    return cs, t
def mark_grave(cx, ybot):
    cs = contours(cm[ord('`')]); x0, y0, x1, y1 = bounds_of(cs)
    s = 0.85
    return cs, (s, 0, 0, s, cx - s * (x0 + x1) / 2, ybot - s * y0)
def mark_tilde(cx, ybot):
    cs = contours(cm[ord('~')]); x0, y0, x1, y1 = bounds_of(cs)
    sx, sy = 0.56, 0.7
    return cs, (sx, 0, 0, sy, cx - sx * (x0 + x1) / 2, ybot - sy * y0)
def mark_dots(cx, ybot):
    cs = contours(cm[ord('"')]); x0, y0, x1, y1 = bounds_of(cs)
    sx, sy = 0.62, 0.45
    return cs, (sx, 0, 0, sy, cx - sx * (x0 + x1) / 2, ybot - sy * y0)

def compose(newname, base, mark, upper, dotless=False):
    bc = contours(cm[ord(base)])
    if dotless:  # la i pierde el punto
        bc = [c for c in bc if bounds_of([c])[1] < 500]
    x0, y0, x1, y1 = bounds_of(bc)
    cx = (x0 + x1) / 2
    mc, t = mark(cx, 805 if upper else 598)
    pen = TTGlyphPen(gs)
    replay(pen, bc)
    replay(TransformPen(pen, t), mc)
    glyf[newname] = pen.glyph()
    hmtx[newname] = hmtx[cm[ord(base)]]
    order.append(newname)
    return newname

table = [
    ('á', 'a', mark_acute, 0, 0), ('é', 'e', mark_acute, 0, 0), ('í', 'i', mark_acute, 0, 1), ('ó', 'o', mark_acute, 0, 0), ('ú', 'u', mark_acute, 0, 0),
    ('ñ', 'n', mark_tilde, 0, 0), ('ü', 'u', mark_dots, 0, 0),
    ('Á', 'A', mark_acute, 1, 0), ('É', 'E', mark_acute, 1, 0), ('Í', 'I', mark_acute, 1, 0), ('Ó', 'O', mark_acute, 1, 0), ('Ú', 'U', mark_acute, 1, 0),
    ('Ñ', 'N', mark_tilde, 1, 0), ('Ü', 'U', mark_dots, 1, 0),
]
newmap = {}
for ch, base, mark, up, dl in table:
    name = {'á':'aacute','é':'eacute','í':'iacute','ó':'oacute','ú':'uacute','ñ':'ntilde','ü':'udieresis',
            'Á':'Aacute','É':'Eacute','Í':'Iacute','Ó':'Oacute','Ú':'Uacute','Ñ':'Ntilde','Ü':'Udieresis'}[ch]
    compose(name, base, mark, up, bool(dl))
    newmap[ord(ch)] = name
# ¡ y ¿: el ! y el ? dados vuelta
for ch, base, name in (('¡', '!', 'exclamdown'), ('¿', '?', 'questiondown')):
    cs = contours(cm[ord(base)]); x0, y0, x1, y1 = bounds_of(cs)
    adv = hmtx[cm[ord(base)]][0]
    pen = TTGlyphPen(gs)
    replay(TransformPen(pen, (-1, 0, 0, -1, x0 + x1, y0 + y1 - 40)), cs)  # gira 180 grados sobre su centro
    glyf[name] = pen.glyph(); hmtx[name] = hmtx[cm[ord(base)]]; order.append(name); newmap[ord(ch)] = name

f.setGlyphOrder(order)
for t in f['cmap'].tables:
    if t.isUnicode():
        t.cmap.update(newmap)
f['maxp'].numGlyphs = len(order)
if 'post' in f and getattr(f['post'], 'formatType', 3) == 2.0:
    f['post'].extraNames = []; f['post'].mapping = {}
f['post'].formatType = 3.0  # sin nombres de glifos: más liviano
for tag in ('hdmx', 'LTSH', 'VDMX', 'kern', 'GPOS', 'GSUB'):
    pass
f.save(dst)
print('listo', len(order), 'glifos')
