# Coloured-pencil 2D drawing engine on top of Skia.
import math, random
import numpy as np
import skia

W, H = 1080, 1920
FPS = 30
FONT_DIR = '/tmp/claude-0/s/862874986549/scratchpad/fonts/'
TF_REG = skia.Typeface.MakeFromFile(FONT_DIR + 'Kalam-Regular.ttf')
TF_BOLD = skia.Typeface.MakeFromFile(FONT_DIR + 'Kalam-Bold.ttf')

def hexc(h, a=255):
    h = h.lstrip('#')
    return skia.Color(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

def rgb(h):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))

# --- palette -------------------------------------------------------------
P = dict(
    cream='#F4ECD8', cream2='#EADFC4', paper='#F6EFDD',
    navy='#1F2447', purple='#3A2F5B', ink='#232546',
    green='#2F5D3A', green2='#3E7A4A', emerald='#4E8F6A', moss='#6E9B57', lime='#9DBB6A',
    deep='#1E3B2A', storm='#5E6573', storm2='#454B59', storm3='#7D8492', stormlight='#A4AAB4',
    brown='#8A6A4A', brown2='#6B4E36', bark='#5A4330', tan='#C9A97A',
    river='#5B8DB0', river2='#7FAED0', riverdeep='#3F6E91', sky='#A9C9DF', sky2='#C9DEEA',
    white='#FBF8EF', flash='#FFFDF2', red='#B4473B', skin='#EFC9A8', skin2='#D9A882',
    hair='#D9C08A', hair2='#B89A62', dress='#E8DDB0', dress2='#C9BB86',
    mom_hair='#5A4636', seat='#7A6F9B', seat2='#5B5280', gold='#E3B85A', sepia='#C9A877',
    shirt1='#7C9A7A', shirt2='#B07A55', shirt3='#6C7FA0', dark='#2A2D3A',
)

def C(name, a=255):
    return hexc(P[name] if name in P else name, a)

# --- deterministic noise -------------------------------------------------
def hnoise(*args):
    h = 0
    for a in args:
        h = (h * 1000003) ^ (int(a * 1000) & 0xffffffff)
    h = (h ^ (h >> 13)) * 0x5bd1e995 & 0xffffffff
    h ^= h >> 15
    return (h % 10007) / 10007.0 * 2 - 1


class Pen:
    """Wraps a skia canvas; adds wobble ('boil') to every hand-drawn line."""

    def __init__(self, canvas, t):
        self.c = canvas
        self.t = t
        self.boil = int(t * 8)  # line boil at 8 fps
        self.scale = 1.0

    # ---- path helpers
    def _jit(self, x, y, amt, k):
        b = self.boil
        return (x + hnoise(x * 0.013, y * 0.017, b, k) * amt,
                y + hnoise(y * 0.011, x * 0.019, b, k + 7) * amt)

    def smooth_path(self, pts, closed=True, jitter=0.0, k=0):
        if jitter:
            pts = [self._jit(x, y, jitter, k) for x, y in pts]
        path = skia.Path()
        n = len(pts)
        if n < 2:
            return path
        if closed:
            mids = [((pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2) for i in range(n)]
            path.moveTo(*mids[-1])
            for i in range(n):
                path.quadTo(pts[i][0], pts[i][1], mids[i][0], mids[i][1])
            path.close()
        else:
            path.moveTo(*pts[0])
            for i in range(1, n - 1):
                mx, my = (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2
                path.quadTo(pts[i][0], pts[i][1], mx, my)
            path.lineTo(*pts[-1])
        return path

    def poly_path(self, pts, closed=True, jitter=0.0, k=0):
        if jitter:
            pts = [self._jit(x, y, jitter, k) for x, y in pts]
        path = skia.Path()
        path.moveTo(*pts[0])
        for p in pts[1:]:
            path.lineTo(*p)
        if closed:
            path.close()
        return path

    # ---- primitives
    def fill(self, path, color, alpha=1.0):
        p = skia.Paint(AntiAlias=True, Color=color)
        if alpha < 1:
            p.setAlphaf(p.getAlphaf() * alpha)
        self.c.drawPath(path, p)

    def stroke(self, path, color, w=4.0, alpha=1.0):
        p = skia.Paint(AntiAlias=True, Color=color, Style=skia.Paint.kStroke_Style, StrokeWidth=w,
                       StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join)
        if alpha < 1:
            p.setAlphaf(p.getAlphaf() * alpha)
        self.c.drawPath(path, p)

    def shape(self, pts, fill=None, line='navy', w=4.0, smooth=True, closed=True, alpha=1.0,
              jit=2.0, k=0, off=(2.5, -2.0), line_alpha=0.9):
        """Crayon fill slightly mis-registered + sketchy double outline."""
        mk = self.smooth_path if smooth else self.poly_path
        if fill is not None:
            fp = [(x + off[0], y + off[1]) for x, y in pts]
            self.fill(mk(fp, closed, jit * 0.6, k + 3), C(fill) if isinstance(fill, str) else fill, alpha)
        if line is not None and w > 0:
            col = C(line) if isinstance(line, str) else line
            self.stroke(mk(pts, closed, jit, k), col, w, alpha * line_alpha)
            self.stroke(mk(pts, closed, jit * 1.4, k + 11), col, w * 0.45, alpha * line_alpha * 0.55)

    def line(self, pts, color='navy', w=4.0, alpha=1.0, jit=1.5, k=0, smooth=True):
        mk = self.smooth_path if smooth else self.poly_path
        col = C(color) if isinstance(color, str) else color
        self.stroke(mk(pts, False, jit, k), col, w, alpha)

    def circle(self, cx, cy, r, fill=None, line='navy', w=4.0, alpha=1.0, k=0, n=14, wob=0.04, jit=1.5):
        pts = []
        for i in range(n):
            a = i / n * math.tau
            rr = r * (1 + wob * hnoise(i, k, 3))
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        self.shape(pts, fill, line, w, True, True, alpha, jit, k)

    def ellipse(self, cx, cy, rx, ry, fill=None, line='navy', w=4.0, alpha=1.0, k=0, n=16, rot=0.0, jit=1.5):
        pts = []
        cr, sr = math.cos(rot), math.sin(rot)
        for i in range(n):
            a = i / n * math.tau
            x, y = math.cos(a) * rx, math.sin(a) * ry
            pts.append((cx + x * cr - y * sr, cy + x * sr + y * cr))
        self.shape(pts, fill, line, w, True, True, alpha, jit, k)

    def blob(self, cx, cy, r, fill, line='navy', w=4.0, alpha=1.0, k=0, n=9, amp=0.22, sy=1.0, jit=2.0, wobble_t=0.0):
        pts = []
        for i in range(n):
            a = i / n * math.tau
            rr = r * (1 + amp * hnoise(i * 1.7, k * 3.1, 5) + 0.03 * math.sin(wobble_t + i))
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * sy))
        self.shape(pts, fill, line, w, True, True, alpha, jit, k)

    def rect(self, x, y, w_, h_, fill=None, line='navy', w=4.0, alpha=1.0, k=0, jit=1.5, r=0):
        if r:
            pts = rounded_rect_pts(x, y, w_, h_, r)
            self.shape(pts, fill, line, w, False, True, alpha, jit, k)
        else:
            self.shape([(x, y), (x + w_, y), (x + w_, y + h_), (x, y + h_)], fill, line, w, False, True, alpha, jit, k)

    def text(self, s, x, y, size, color='navy', bold=False, align='center', alpha=1.0, skew=0.0):
        font = skia.Font(TF_BOLD if bold else TF_REG, size)
        p = skia.Paint(AntiAlias=True, Color=C(color) if isinstance(color, str) else color)
        p.setAlphaf(alpha * p.getAlphaf())
        wdt = font.measureText(s)
        if align == 'center':
            x -= wdt / 2
        elif align == 'right':
            x -= wdt
        self.c.drawString(s, x, y, font, p)
        return wdt

    # ---- transforms
    def push(self, tx=0, ty=0, s=1.0, rot=0.0, sx=None, sy=None):
        self.c.save()
        self.c.translate(tx, ty)
        if rot:
            self.c.rotate(rot)
        if sx is not None:
            self.c.scale(sx, sy)
        elif s != 1.0:
            self.c.scale(s, s)

    def pop(self):
        self.c.restore()

    def layer(self, alpha):
        p = skia.Paint(); p.setAlphaf(max(0.0, min(1.0, alpha)))
        self.c.saveLayer(None, p)

    def gradient_rect(self, x, y, w_, h_, cols, stops=None, vertical=True, alpha=1.0):
        pts = [skia.Point(x, y), skia.Point(x, y + h_) if vertical else skia.Point(x + w_, y)]
        sh = skia.GradientShader.MakeLinear(pts, [C(c) if isinstance(c, str) else c for c in cols], stops)
        p = skia.Paint(Shader=sh, AntiAlias=True)
        p.setAlphaf(alpha)
        self.c.drawRect(skia.Rect.MakeXYWH(x, y, w_, h_), p)

    def radial(self, cx, cy, r, cols, stops=None, alpha=1.0):
        sh = skia.GradientShader.MakeRadial(skia.Point(cx, cy), r, [C(c) if isinstance(c, str) else c for c in cols], stops)
        p = skia.Paint(Shader=sh, AntiAlias=True); p.setAlphaf(alpha)
        self.c.drawCircle(cx, cy, r, p)

    def wash(self, color, alpha):
        p = skia.Paint(Color=C(color) if isinstance(color, str) else color); p.setAlphaf(alpha)
        self.c.drawRect(skia.Rect.MakeWH(W * 6, H * 6).makeOffset(-W * 3, -H * 3), p)


def rounded_rect_pts(x, y, w, h, r, n=4):
    pts = []
    corners = [(x + w - r, y + r, -math.pi / 2), (x + w - r, y + h - r, 0), (x + r, y + h - r, math.pi / 2), (x + r, y + r, math.pi)]
    for cx, cy, a0 in corners:
        for i in range(n + 1):
            a = a0 + i / n * math.pi / 2
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return pts


def ease(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)

def easeout(u):
    u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3

def easein(u):
    u = max(0.0, min(1.0, u)); return u ** 3

def lerp(a, b, u):
    return a + (b - a) * u

def clamp(u, a=0.0, b=1.0):
    return max(a, min(b, u))

def seg(t, a, b):
    """0..1 progress of t across [a,b]"""
    return clamp((t - a) / (b - a)) if b > a else (1.0 if t >= b else 0.0)


# --- textures ------------------------------------------------------------
def make_textures(n=3, seed=1):
    rng = np.random.default_rng(seed)
    texs = []
    yy, xx = np.mgrid[0:H, 0:W]
    for i in range(n):
        # paper grain: blurred noise at a few scales
        g = np.zeros((H, W), np.float32)
        for sc, amp in [(2, 0.05), (6, 0.04), (40, 0.035)]:
            from PIL import Image as _I
            small = rng.standard_normal((H // sc + 2, W // sc + 2)).astype(np.float32)
            up = np.asarray(_I.fromarray(small, 'F').resize(((W // sc + 2) * sc, (H // sc + 2) * sc), _I.BICUBIC))[:H, :W]
            g += up * amp
        # pencil hatch: diagonal streaks
        ang = 0.9 + 0.05 * i
        u = (xx * math.cos(ang) + yy * math.sin(ang))
        streak_id = np.floor(u / 3.0).astype(np.int64)
        r = (np.sin(streak_id * 12.9898 + i * 78.233) * 43758.5453) % 1.0
        v = (xx * -math.sin(ang) + yy * math.cos(ang))
        seg_ = np.floor(v / 60.0 + r * 7).astype(np.int64)
        r2 = (np.sin(seg_ * 4.1 + streak_id * 1.7 + i) * 9631.7) % 1.0
        hatch = (r * r2 > 0.55).astype(np.float32) * 0.07
        t = 1.0 - np.clip(g, -0.15, 0.15) * 0.6 - hatch
        texs.append(np.clip(t, 0.78, 1.06).astype(np.float32))
    return texs
