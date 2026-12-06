import sys, json, math, os, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from engine import *
from props import *
from scenes import *
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OFF = 0.0  # narration used untrimmed: video time == narration time
OLD_DUR = 127.0
DUR = 128.8
_old = json.load(open(os.path.join(HERE, 'old_starts.json')))
_new = [a for a, b, s in json.load(open(os.path.join(HERE, 'timing.json')))]
WARP_NEW = [0.0] + _new[1:] + [123.6, DUR]
WARP_OLD = [0.0] + _old[1:] + [121.8, OLD_DUR]


def to_old(t):
    return float(np.interp(t, WARP_NEW, WARP_OLD))


# ------------------------------------------------------------------ captions
timing = json.load(open(os.path.join(HERE, 'timing.json')))
CAPS = [(a - OFF, b - OFF, s) for a, b, s in timing]


def cap_window(i):
    a, b, s = CAPS[i]
    nxt = CAPS[i + 1][0] if i + 1 < len(CAPS) else 124.1
    end = min(nxt - 0.08, b + 0.9)
    return a - 0.06, end


def wrap(text, font, maxw):
    words = text.split(' ')
    lines, cur = [], ''
    for w_ in words:
        trial = (cur + ' ' + w_).strip()
        if font.measureText(trial) <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur); cur = w_
    if cur:
        lines.append(cur)
    return lines


def draw_text_halo(c, s, x, y, font, col, alpha, halo=14):
    ph = skia.Paint(AntiAlias=True, Color=C('cream'), Style=skia.Paint.kStroke_Style, StrokeWidth=halo,
                    StrokeJoin=skia.Paint.kRound_Join)
    ph.setAlphaf(0.9 * alpha)
    c.drawString(s, x, y, font, ph)
    pf = skia.Paint(AntiAlias=True, Color=col)
    pf.setAlphaf(alpha)
    c.drawString(s, x, y, font, pf)


def draw_caption(c, t):
    for i, (a, b, s) in enumerate(CAPS):
        w0, w1 = cap_window(i)
        if not (w0 <= t <= w1):
            continue
        if i == len(CAPS) - 1:
            draw_final_title(c, t, a, b)
            continue
        out = 1 - seg(t, w1 - 0.18, w1)
        size = 74
        while True:
            font = skia.Font(TF_BOLD, size)
            lines = wrap(s, font, 960)
            if len(lines) <= 4 or size <= 52:
                break
            size -= 4
        lh = size * 1.18
        total_chars = len(s)
        speak = max(0.4, (b - a) * 0.9)
        y = 70 + size + (4 - len(lines)) * lh * 0.25
        idx = 0
        for li, line in enumerate(lines):
            words = line.split(' ')
            lw = font.measureText(line)
            x = W / 2 - lw / 2
            for wi, w_ in enumerate(words):
                appear = a + speak * (idx / total_chars) - 0.05
                al = seg(t, appear, appear + 0.16) * out
                if al > 0:
                    dy = (1 - ease(seg(t, appear, appear + 0.2))) * 10
                    draw_text_halo(c, w_, x, y + li * lh + dy, font, C('navy'), al)
                x += font.measureText(w_ + ' ')
                idx += len(w_) + 1


def draw_final_title(c, t, a, b):
    out = 1 - seg(t, 123.75, 124.1)
    f1 = skia.Font(TF_REG, 84)
    f2 = skia.Font(TF_BOLD, 100)
    l1, l2 = 'İnanması güç ama', 'bu gerçekten yaşandı.'
    split = a + (b - a) * 0.42
    al1 = seg(t, a - 0.05, a + 0.3) * out
    al2 = seg(t, split, split + 0.35) * out
    draw_text_halo(c, l1, W / 2 - f1.measureText(l1) / 2, 190, f1, C('purple', 200), al1)
    if al2 > 0:
        dy = (1 - ease(seg(t, split, split + 0.35))) * 12
        draw_text_halo(c, l2, W / 2 - f2.measureText(l2) / 2, 320 + dy, f2, C('navy'), al2, halo=18)


def draw_watermark(c, alpha=1.0):
    f = skia.Font(TF_BOLD, 40)
    s = '@bugercektenyasandi'
    draw_text_halo(c, s, W - 40 - f.measureText(s), H - 60, f, C('navy', 210), alpha, halo=10)


# ------------------------------------------------------------------ archival photos
ARCH = os.path.join(HERE, 'arch')
_imgs = {}


def load_img(name):
    if name not in _imgs:
        _imgs[name] = skia.Image.open(os.path.join(ARCH, name))
    return _imgs[name]


def photo_card(p, t, t0, name, label, credit, maxw=860, maxh=1050, cy=1060):
    u = t - t0
    bg(p, 'cream')
    img = load_img(name)
    iw, ih = img.width(), img.height()
    sc = min(maxw / iw, maxh / ih)
    dw, dh = iw * sc, ih * sc
    zoom = 1 + 0.035 * seg(u, 0, 2.6)
    p.push(CX, cy, rot=-0.012)
    # white print border + shadow
    sh = skia.Paint(Color=C('navy', 60), AntiAlias=True, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 14))
    p.c.drawRect(skia.Rect.MakeXYWH(-dw / 2 - 22 + 10, -dh / 2 - 22 + 14, dw + 44, dh + 44), sh)
    p.c.drawRect(skia.Rect.MakeXYWH(-dw / 2 - 22, -dh / 2 - 22, dw + 44, dh + 44), skia.Paint(Color=C('white')))
    p.c.save()
    p.c.clipRect(skia.Rect.MakeXYWH(-dw / 2, -dh / 2, dw, dh))
    p.c.scale(zoom, zoom)
    p.c.drawImageRect(img, skia.Rect.MakeXYWH(-dw / 2, -dh / 2, dw, dh), skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear))
    p.c.restore()
    for (tx, ty, a) in [(-dw / 2, -dh / 2 - 10, -0.6), (dw / 2, -dh / 2 - 10, 0.6)]:
        p.push(tx, ty, rot=a)
        p.c.drawRect(skia.Rect.MakeXYWH(-65, -22, 130, 44), skia.Paint(Color=C('tan', 150)))
        p.pop()
    p.pop()
    f = skia.Font(TF_BOLD, 50)
    lines = wrap(label, f, 960)
    y = cy + dh / 2 + 110
    for i, ln in enumerate(lines):
        draw_text_halo(p.c, ln, W / 2 - f.measureText(ln) / 2, y + i * 62, f, C('navy'), seg(u, 0.1, 0.5))
    f2 = skia.Font(TF_REG, 30)
    draw_text_halo(p.c, credit, W / 2 - f2.measureText(credit) / 2, y + len(lines) * 62 + 6, f2, C('purple', 200), seg(u, 0.1, 0.5), halo=6)


def sc_portrait_push(p, t, t0):
    u = t - t0
    bg(p, 'cream')
    s = lerp(1.05, 1.35, ease(seg(u, 0, 1.4)))
    portrait(p, t, CX, 1150, s, glasses=True)


PHOTOS = [
    ('juliane2019.jpg', 'Juliane Koepcke (2019) — gerçek fotoğraf', 'Foto: Cancillería del Perú · CC BY-SA 2.0 · Wikimedia Commons'),
    ('electra1968.png', "LANSA'ya ait bir Lockheed L-188A Electra (1968) — gerçek arşiv fotoğrafı", 'Foto: Clint Groves · GFDL 1.2 · Wikimedia Commons'),
]
if os.path.exists(os.path.join(ARCH, 'photos.json')):
    PHOTOS = json.load(open(os.path.join(ARCH, 'photos.json')))

# ------------------------------------------------------------------ timeline
def mk_cabin_hook(p, t):
    cabin(p, t, storm=1.0, look=(0.8, -0.3), flash=0.25 if 0.18 < t < 0.3 else 0)


def mk_cabin_storm(p, t):
    cabin(p, t, storm=1.0, shake_amp=7, grip=True, look=(0.3, -0.6), mood='worried')


def mk_cabin_bolt(p, t):
    u = t - 20.2
    z = lerp(1.0, 1.4, ease(seg(u, 0, 1.6)))
    bolt_t = 22.0
    flash = max(0.0, 1 - (t - bolt_t) / 0.45) if t >= bolt_t else 0.0
    bolt = 1.0 if bolt_t <= t <= bolt_t + 0.22 else 0.0
    cabin(p, t, storm=1.0, shake_amp=3 + 6 * (t > bolt_t), zoom=z, zc=(740, 1000), wing=True, flash=flash, bolt=bolt,
          grip=True, look=(1.0, -0.2), mood='open' if t > bolt_t else 'worried')


TL = [
    (0.0, 0.6, mk_cabin_hook),
    (0.55, 6.75, sc_fall_hook),
    (6.6, 9.2, lambda p, t: sc_eye(p, t, 6.6, 6.85)),
    (8.7, 12.2, lambda p, t: sc_portrait(p, t, 8.7)),
    (11.95, 13.95, lambda p, t: sc_calendar(p, t, 11.95)),
    (13.75, 17.0, lambda p, t: airport(p, t, 13.75)),
    (16.7, 18.9, lambda p, t: sc_storm_ext(p, t, 16.7)),
    (18.6, 20.45, mk_cabin_storm),
    (20.2, 24.05, mk_cabin_bolt),
    (23.8, 28.33, lambda p, t: sc_breakup(p, t, 23.8)),
    (28.33, 31.85, lambda p, t: sc_open_sky(p, t, 28.33)),
    (31.6, 34.75, lambda p, t: sc_seatrow_reveal(p, t, 31.6)),
    (34.5, 40.6, lambda p, t: sc_drop(p, t, 34.5)),
    (40.5, 42.75, sc_blank),
    (42.6, 44.2, lambda p, t: sc_eye(p, t, 42.6, 42.9)),
    (43.9, 46.7, lambda p, t: sc_wake(p, t, 43.9)),
    (46.4, 56.45, lambda p, t: sc_injury(p, t, 46.4, stand_t=54.15)),
    (56.2, 61.65, lambda p, t: sc_92(p, t, 56.2)),
    (61.4, 67.05, lambda p, t: sc_pullup(p, t, 61.4)),
    (66.8, 70.95, lambda p, t: sc_family(p, t, 66.8)),
    (70.7, 75.75, lambda p, t: sc_father(p, t, 70.7)),
    (75.5, 82.65, lambda p, t: sc_diagram(p, t, 75.5)),
    (82.4, 85.65, lambda p, t: sc_follow(p, t, 82.4)),
    (85.4, 93.15, lambda p, t: sc_days(p, t, 85.4)),
    (92.9, 96.65, lambda p, t: sc_hear(p, t, 92.9)),
    (96.4, 100.95, lambda p, t: sc_aerial(p, t, 96.4)),
    (100.7, 103.75, lambda p, t: sc_boat(p, t, 100.7)),
    (103.5, 109.15, lambda p, t: sc_rescue(p, t, 103.5)),
    (108.9, 113.85, lambda p, t: sc_recap1(p, t, 108.9)),
    (113.8, 117.85, lambda p, t: sc_recap2(p, t, 113.8)),
    (117.6, 122.55, lambda p, t: sc_end(p, t, 117.6)),
    (122.3, 123.75, lambda p, t: sc_portrait_push(p, t, 122.3)),
    (123.45, 125.55, lambda p, t: photo_card(p, t, 123.45, *PHOTOS[0])),
    (125.25, OLD_DUR + 0.1, lambda p, t: photo_card(p, t, 125.25, *PHOTOS[1])),
]


def tex_strength(t):
    return 1 - seg(t, 123.0, 123.6)


TEX = None


def render_frame(t):
    global TEX
    if TEX is None:
        TEX = make_textures(3)
    surf = skia.Surface(W, H)
    c = surf.getCanvas()
    c.clear(C('cream'))
    tn = t
    t = to_old(tn)
    p = Pen(c, t)
    active = [(a, b, f) for a, b, f in TL if a <= t < b]
    for i, (a, b, f) in enumerate(active):
        if i == 0:
            c.save(); f(p, t); c.restore()
        else:
            pa = active[i - 1]
            alpha = seg(t, a, pa[1]) if pa[1] > a else 1.0
            p.layer(alpha)
            f(p, t)
            c.restore()
    # top cream band for captions
    band = 1.0
    p.gradient_rect(0, 0, W, 600, [C('cream', 235), C('cream', 200), C('cream', 0)], [0, 0.55, 1], alpha=band)
    draw_caption(c, tn)
    draw_watermark(c)
    # final fade out
    fo = seg(tn, DUR - 0.6, DUR)
    if fo > 0:
        p.wash('cream', fo)
    arr = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(np.float32)
    ts = tex_strength(t)
    if ts > 0:
        tex = TEX[int(t * 8) % 3]
        if ts < 1:
            tex = 1 - (1 - tex) * ts
        arr *= tex[..., None]
        # warm paper tint
        arr = arr * np.array([1.0, 0.99, 0.965], np.float32) * (1 - 0.06 * ts) + np.array([244, 236, 216], np.float32) * 0.06 * ts
    return np.clip(arr, 0, 255).astype(np.uint8)


def render_chunk(args):
    idx, f0, f1, outdir = args
    out = os.path.join(outdir, f'chunk_{idx:03d}.mp4')
    cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fi in range(f0, f1):
        pr.stdin.write(render_frame(fi / FPS).tobytes())
    pr.stdin.close(); pr.wait()
    return out


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills':
        ts = [float(x) for x in sys.argv[2].split(',')]
        os.makedirs(os.path.join(HERE, 'stills'), exist_ok=True)
        for tt in ts:
            Image.fromarray(render_frame(tt)).save(os.path.join(HERE, 'stills', f's_{tt:07.2f}.png'))
    elif mode == 'sheet':
        ts = [float(x) for x in sys.argv[2].split(',')]
        ims = [Image.fromarray(render_frame(tt)).resize((270, 480)) for tt in ts]
        cols = 6
        rows = (len(ims) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * 270, rows * 480), 'white')
        for i, im in enumerate(ims):
            sheet.paste(im, ((i % cols) * 270, (i // cols) * 480))
        sheet.save(os.path.join(HERE, sys.argv[3]))
    elif mode == 'video':
        from multiprocessing import Pool
        outdir = os.path.join(HERE, 'chunks'); os.makedirs(outdir, exist_ok=True)
        N = int(round(DUR * FPS))
        nch = int(sys.argv[2]) if len(sys.argv) > 2 else 16
        bounds = [(i, N * i // nch, N * (i + 1) // nch, outdir) for i in range(nch)]
        with Pool(4) as pool:
            outs = pool.map(render_chunk, bounds, chunksize=1)
        with open(os.path.join(outdir, 'list.txt'), 'w') as f:
            for o in outs:
                f.write(f"file '{o}'\n")
        print('done', N)
