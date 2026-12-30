# Lilita One'da eksik olan ş Ş ğ Ğ İ harflerini, fontun kendi parçalarından üretir (OFL 1.1, yeni ad: Disli Tabela).
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
import os, shutil
here = os.path.dirname(os.path.abspath(__file__)); base = here + '/../node_modules/@fontsource/lilita-one/'
f = TTFont(base + 'files/lilita-one-latin-400-normal.woff2'); gs = f.getGlyphSet(); cm = f.getBestCmap(); G = f['glyf']; H = f['hmtx']
def rec(n):
    p = DecomposingRecordingPen(gs); gs[n].draw(p); return p
def bounds(n):
    p = BoundsPen(gs); gs[n].draw(p); return p.bounds
def contours(n):
    out, cur = [], []
    for op in rec(n).value:
        cur.append(op)
        if op[0] in ('closePath', 'endPath'): out.append(cur); cur = []
    return out
def cb(c):
    pts = [q for op, a in c for q in a if q]; xs = [q[0] for q in pts]; ys = [q[1] for q in pts]; return min(xs), min(ys), max(xs), max(ys)
def put(pen, cs, dx=0, dy=0, sx=1, sy=1):
    t = TransformPen(pen, (sx, 0, 0, sy, dx, dy))
    for c in cs:
        for op, a in c: getattr(t, op)(*a)
def new(name, uni, w, parts):
    pen = TTGlyphPen(None)
    for p in parts: put(pen, *p)
    G[name] = pen.glyph(); H[name] = (w, G[name].xMin if hasattr(G[name], 'xMin') else 0)
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[uni] = name
ced = cm.get(0xB8); print('cedilla', ced, 'breve', cm.get(0x2D8), 'dieresis', cm.get(0xA8), f.getGlyphOrder()[:4])
cedC = contours(ced); cx0, cy0, cx1, cy1 = bounds(ced)
def withCed(b, name, uni):
    x0, y0, x1, y1 = bounds(b); w = H[b][0]; new(name, uni, w, [(contours(b),), (cedC, (x0 + x1) / 2 - (cx0 + cx1) / 2, 0)])
withCed('s' if 's' in gs else cm[ord('s')], 'scedilla', 0x15F); withCed(cm[ord('S')], 'Scedilla', 0x15E)
# kısa işareti: kalın yay
def breve(cx, y, w, h, th):
    p = [('moveTo', ((cx - w / 2, y + h),)), ('qCurveTo', ((cx - w / 2, y), (cx, y))), ('qCurveTo', ((cx + w / 2, y), (cx + w / 2, y + h))), ('lineTo', ((cx + w / 2 - th, y + h),)), ('qCurveTo', ((cx + w / 2 - th, y + th), (cx, y + th))), ('qCurveTo', ((cx - w / 2 + th, y + th), (cx - w / 2 + th, y + h))), ('closePath', ())]
    return [p]
di = contours(cm[0xA8]); dot = min(di, key=lambda c: cb(c)[0]); d0 = cb(dot); dw, dh = d0[2] - d0[0], d0[3] - d0[1]
for ch, name, uni in (('g', 'gbreve', 0x11F), ('G', 'Gbreve', 0x11E)):
    b = cm[ord(ch)]; x0, y0, x1, y1 = bounds(b); ref = bounds(cm[ord('ö' if ch == 'g' else 'Ö')]); top = ref[3]; hh = dh * 1.08; w = min(330, (x1 - x0) * 0.72); th = dw * 0.72
    new(name, uni, H[b][0], [(contours(b),), (breve((x0 + x1) / 2, top - hh, w, hh, th * 0.8),)])
b = cm[ord('I')]; x0, y0, x1, y1 = bounds(b); ref = bounds(cm[ord('Ö')]); k = 1.12
new('Idotaccent', 0x130, H[b][0], [(contours(b),), ([dot], (x0 + x1) / 2 - (d0[0] + d0[2]) / 2 * k, ref[3] - d0[3], k, 1)])
f.setGlyphOrder(f.getGlyphOrder()); f['maxp'].numGlyphs = len(f.getGlyphOrder())
for t in ('GDEF', 'GSUB', 'hdmx', 'DSIG'):
    if t in f: del f[t]
for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6, 16): n.string = 'DisliTabela-Regular' if n.nameID == 6 else 'Disli Tabela'
f.flavor = 'woff2'; f.save(here + '/disli-tabela.woff2'); shutil.copy(base + 'LICENSE', here + '/OFL.txt'); print('ok', os.path.getsize(here + '/disli-tabela.woff2'))
