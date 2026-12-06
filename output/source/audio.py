import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
OFF = 0.0
import json
DUR = 128.8
_old = json.load(open(os.path.join(HERE, 'old_starts.json')))
_new = [x[0] for x in json.load(open(os.path.join(HERE, 'timing.json')))]
def g(t):  # old scene time -> new video time
    return float(np.interp(t, [0.0] + _old[1:] + [121.8, 127.0], [0.0] + _new[1:] + [123.6, DUR]))
N = int(DUR * SR)
rng = np.random.default_rng(7)


def load(path, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()


def rms(x):
    return float(np.sqrt(np.mean(x ** 2)) + 1e-9)


def env(points, n=N):
    ts = np.arange(n) / SR
    pt = np.array([g(p[0]) for p in points]); pv = np.array([p[1] for p in points])
    return np.interp(ts, pt, pv).astype(np.float32)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x).astype(np.float32)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x).astype(np.float32)


def place(buf, sig, t):
    i = int(g(t) * SR)
    j = min(len(buf), i + len(sig))
    if j > i:
        buf[i:j] += sig[:j - i]


# ---------------------------------------------------------------- narration (master timeline)
nar = load(os.path.join(HERE, 'narr.mp3'), 1)[:, 0]
nar = nar[int(OFF * SR):]
narr = np.zeros(N, np.float32)
narr[:min(N, len(nar))] = nar[:N]
speech_rms = rms(nar[np.abs(nar) > 0.02]) if np.any(np.abs(nar) > 0.02) else rms(nar)

# ---------------------------------------------------------------- music: supplied track, extended by a crossfaded loop
mus = load(os.path.join(HERE, 'music.mp3'), 2)
def mseg(m0, v0, v1):
    a = int(m0 * SR); return mus[a:a + int((v1 - v0) * SR)]
music = np.zeros((N, 2), np.float32)
xa, xb = g(103.75), g(103.75) + 1.5  # crossfade window (video time)
A = mseg(1.5, 0, xb); music[:len(A)] += A * np.concatenate([np.ones(int(xa * SR)), np.linspace(1, 0, len(A) - int(xa * SR))])[:, None] ** 0.5
B = mseg(83.25, xa, DUR)
fadein = np.ones(len(B)); k = int((xb - xa) * SR); fadein[:k] = np.linspace(0, 1, k)
music[int(xa * SR):int(xa * SR) + len(B)] += B * (fadein[:, None] ** 0.5)
music /= rms(music)

lv = [(0, .33), (6.6, .30), (9, .26), (12, .25), (16.7, .30), (20, .33), (28.3, .34), (34.5, .35), (39.4, .30), (40.1, .035),
      (42.6, .035), (43.6, .17), (47, .21), (54, .23), (56.3, .22), (61.4, .26), (66.8, .24), (75.5, .25), (85.4, .23),
      (92.5, .26), (100.6, .27), (101.6, .33), (103.8, .36), (108.5, .36), (109.4, .30), (117.6, .28), (122.2, .30),
      (125.6, .28), (DUR, 0.0)]
music *= (env(lv) * speech_rms)[:, None]

# ---------------------------------------------------------------- SFX (restrained, synthesized)
sfx = np.zeros(N, np.float32)
def noise(sec):
    return rng.standard_normal(int(sec * SR)).astype(np.float32)
def win(sig, a, r):
    e = np.ones(len(sig), np.float32); ai, ri = int(a * SR), int(r * SR)
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if ri: e[-ri:] = np.linspace(1, 0, ri)
    return sig * e

def hum(sec):
    tt = np.arange(int(sec * SR)) / SR
    return lp(noise(sec), 300) * 0.6 + 0.25 * np.sin(2 * np.pi * 96 * tt) + 0.12 * np.sin(2 * np.pi * 192 * tt)

S = speech_rms
# cabin hum (hook + storm cabin), cut abruptly when she is outside the aircraft
place(sfx, win(hum(0.62), 0.02, 0.06) * 0.10 * S / 0.3, 0)
place(sfx, win(hum(28.33 - 16.7), 0.8, 0.0) * 0.10 * S / 0.3, 16.7)
# rain
r = bp(noise(28.33 - 16.7), 1500, 7000); place(sfx, win(r, 1.2, 0.0) * 0.06 * S, 16.7)
# distant thunder
def thunder(sec, amp):
    x = lp(noise(sec), 140, 3); e = np.exp(-np.linspace(0, 4, len(x))) * (1 - np.exp(-np.linspace(0, 60, len(x))))
    return x * e * amp
place(sfx, thunder(3.0, 0.9 * S), 17.5)
place(sfx, thunder(2.5, 0.7 * S), 19.9)
# single lightning crack at the right wing
crack = bp(noise(0.35), 800, 9000) * np.exp(-np.linspace(0, 9, int(0.35 * SR))).astype(np.float32)
place(sfx, crack * 0.9 * S, 22.0); place(sfx, thunder(3.5, 1.2 * S), 22.05)
# structural rumble (no explosion)
place(sfx, win(lp(noise(3.6), 90, 3), 0.8, 0.6) * 1.0 * S, 24.6)
# wind during the falls
def wind(sec, amp):
    x = bp(noise(sec), 250, 2200)
    tt = np.arange(len(x)) / SR
    return x * (0.6 + 0.4 * np.sin(tt * 1.7) * np.sin(tt * 0.6 + 1)) * amp
place(sfx, win(wind(6.0, 0.18 * S), 0.15, 0.5), 0.55)
place(sfx, win(wind(39.8 - 28.33, 0.22 * S), 0.02, 0.4), 28.33)
# rainforest ambience: insects + birds (+ a few drops on waking)
amb0, amb1 = 42.7, 117.6
ins = bp(noise(amb1 - amb0), 4500, 7500)
tt = np.arange(len(ins)) / SR
ins *= (0.5 + 0.5 * np.sin(2 * np.pi * 11 * tt) ** 2)
place(sfx, win(ins, 0.8, 1.5) * 0.035 * S, amb0)
for i in range(40):
    bt = rng.uniform(amb0 + 0.5, amb1 - 1)
    d = rng.uniform(0.08, 0.18); f0 = rng.uniform(2200, 3800)
    tb = np.arange(int(d * SR)) / SR
    ch = np.sin(2 * np.pi * (f0 * tb + rng.uniform(-6000, 6000) * tb ** 2)) * np.sin(np.pi * tb / d) ** 2
    for rep in range(rng.integers(1, 4)):
        place(sfx, ch.astype(np.float32) * 0.05 * S, bt + rep * (d + 0.06))
for i in range(14):
    dp = bp(noise(0.05), 1500, 5000) * np.exp(-np.linspace(0, 8, int(0.05 * SR)))
    place(sfx, dp.astype(np.float32) * 0.25 * S, rng.uniform(42.8, 47))
# flowing water from the moment she follows the stream
st = bp(noise(117.6 - 82.4), 400, 3000)
st *= (0.7 + 0.3 * np.sin(np.arange(len(st)) / SR * 2.3))
place(sfx, win(st, 1.0, 1.5) * 0.05 * S, 82.4)
# search aircraft passing overhead
d = 100.6 - 93.4; tp = np.arange(int(d * SR)) / SR
eng = sum(np.sin(2 * np.pi * (f * (1 - 0.03 * tp / d)) * tp) / (i + 1) for i, f in enumerate([85, 170, 255, 340]))
eng = eng + lp(noise(d), 600) * 0.6
eng *= np.sin(np.pi * tp / d) ** 2
place(sfx, eng.astype(np.float32) * 0.10 * S, 93.4)

# ---------------------------------------------------------------- mix
mix = music + (narr + sfx)[:, None]
fo = int(0.8 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
peak = np.max(np.abs(mix))
mix *= 0.89 / peak
mix.astype(np.float32).tofile(os.path.join(HERE, 'mix.f32'))
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', os.path.join(HERE, 'mix.f32'),
                '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'pcm_s16le', os.path.join(HERE, 'mix.wav')], check=True)
print('ok speech_rms', speech_rms, 'peak', peak)
