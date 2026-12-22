"""Música y efectos del anuncio "Esferas", hechos aquí desde cero (sin muestras ni música de terceros).
Uso: EVENTOS=eventos.json node hojas.js /tmp/x.jpg 0 0 1 && python3 sonido.py eventos.json musica.wav
Los eventos (rebotes, botones, choques) salen de la animación, así cada golpe suena donde se ve."""
import json, sys
import numpy as np
SR, DUR = 48000, 56.0
N = int(SR * (DUR + 2)); BEAT = .5
rng = np.random.default_rng(7)
bus = {k: np.zeros((N, 2)) for k in ('mus', 'fx', 'dr', 'rev')}
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]  # do mayor pentatónica: siempre combina con los acordes

def put(b, t, x, g=1., pan=0., rev=0.):
    i = int(round(t * SR)); x = x[:max(0, N - i)]
    if i < 0 or not len(x): return
    a = (np.clip(pan * .7, -1, 1) + 1) * np.pi / 4; st = np.stack([x * np.cos(a), x * np.sin(a)], 1) * g * 1.2
    bus[b][i:i + len(x)] += st
    if rev: bus['rev'][i:i + len(x)] += st * rev
T = lambda d: np.arange(int(SR * d)) / SR
def fade(x, a=.002, r=.01):
    n, m = max(1, int(SR * a)), max(1, int(SR * r)); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def band(x, lo, hi, w=.35):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    H = 1 / (1 + (lo / f) ** (2 / w)) / (1 + (f / hi) ** (2 / w)); return np.fft.irfft(X * (H if x.ndim == 1 else H[:, None]), len(x), axis=0)
noise = lambda d: rng.standard_normal(int(SR * d))

def marimba(m, d=.9):
    f, t = midi(m), T(d); k = (f / 262) ** .55
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5.2 * k) + .28 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 17 * k) + .09 * np.sin(2 * np.pi * 9.5 * f * t) * np.exp(-t * 45)
    c = noise(.012) * np.exp(-T(.012) * 500) * .25; x[:len(c)] += c; return fade(x, .0008, .05)
def glock(m, d=1.6):
    f, t = midi(m), T(d); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t * 3.6) + .4 * np.sin(2 * np.pi * 2.756 * f * t) * np.exp(-t * 8) + .15 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 18), .001, .1)
def pluck(m, d=.5, br=1.):
    f, t = midi(m), T(d); x = sum((1 / k ** 1.25) * np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t + k) * np.exp(-t * (4 + 3.2 * k / br)) for k in range(1, 11) if f * k < 9000); return fade(x, .0015, .04) * .7
def bass(m, d=.42):
    f, t = midi(m), T(d); ph = 2 * np.pi * np.cumsum(f * (1 + .03 * np.exp(-t * 60))) / SR
    x = np.sin(ph) + .42 * np.sin(2 * ph) * np.exp(-t * 7) + .2 * np.sin(3 * ph) * np.exp(-t * 13) + .08 * np.sin(5 * ph) * np.exp(-t * 26); return fade(x * np.exp(-t * 3.4), .003, .06) * .62
def pad(ms, d, a=.5, r=.8, cut=1500):
    t = T(d); out = np.zeros((len(t), 2))
    for m in ms:
        for s in (0, 1):
            for dt in (-.06, .05):
                f = midi(m + dt + (.03 if s else -.03)); out[:, s] += sum(np.sin(2 * np.pi * f * k * t + rng.random() * 6) / k ** 1.7 for k in range(1, 9))
    out = band(out, 120, cut) / len(ms) / 3; n, q = int(SR * a), int(SR * r); e = np.ones(len(t)); e[:n] = np.linspace(0, 1, n) ** 1.5; e[-q:] *= np.linspace(1, 0, q) ** 1.5; return out * e[:, None]
def putst(b, t, x, g, rev=0.):
    i = int(t * SR); x = x[:N - i]; bus[b][i:i + len(x)] += x * g
    if rev: bus['rev'][i:i + len(x)] += x * g * rev
KICK = (lambda t: fade(np.sin(2 * np.pi * np.cumsum(46 + 95 * np.exp(-t * 38)) / SR) * np.exp(-t * 11) + band(noise(.32), 1500, 6000) * np.exp(-t * 300) * .3, .0006, .05))(T(.32))
def snap(): t = T(.16); return fade(band(noise(.16), 1300, 4200) * (np.exp(-t * 46) + .5 * np.exp(-((t - .012) / .003) ** 2)), .0005, .03) * 1.5
def clap(): t = T(.24); e = sum(np.exp(-np.clip(t - o, 0, 1) * 130) * (t >= o) for o in (0, .011, .021)) * .5 + np.exp(-np.clip(t - .03, 0, 1) * 22) * (t >= .03); return fade(band(noise(.24), 900, 5200) * e, .0005, .05)
def shaker(d=.07): t = T(d); return fade(band(noise(d), 6000, 15000) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2, .002, .01)
def plop(f0, f1, d=.09, k=30): t = T(d); return fade(np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (1 - np.exp(-t * k))) / SR) * np.exp(-t * 26), .0015, .015)
def swish(d, up=True, lo=500, hi=7000):
    t = np.linspace(0, 1, int(SR * d)); x = noise(d); out = np.zeros(len(t)); K = 14
    for i in range(K):  # barrido de bandas
        c = lo * (hi / lo) ** (i / (K - 1)); w = np.exp(-((t - (i / (K - 1) if up else 1 - i / (K - 1))) / .13) ** 2); out += band(x, c * .8, c * 1.25) * w
    return fade(out * np.sin(np.pi * t) ** .7, .01, .02)

# ---------- Efectos: uno por evento de la animación ----------
ev = json.load(open(sys.argv[1])); last = {}
for e in ev:
    t, ty, v, p, n = e['t'], e['ty'], e['v'], e['pan'], e['n']
    if ty == 'nota': put('mus', t, marimba(PENTA[min(n, 15)]), .5 * v, p, .35); put('mus', t, marimba(PENTA[min(n, 15)] + 12, .5), .14 * v, p, .3)
    elif ty == 'bote':
        r = max(12, n); m = 60 + 26 * np.clip((150 - r) / 138, 0, 1); m = min(PENTA, key=lambda q: abs(q - m))
        if t - last.get(m, -1) < .035: continue
        last[m] = t; g = (.14 + .3 * min(1, r / 120)) * v
        put('fx', t, marimba(m, .35), g * .8, p, .25); put('fx', t, plop(midi(m) * .55, midi(m) * .4, .07), g * .7, p)
    elif ty == 'freno':
        d = .45; tt = T(d); put('fx', t, fade(np.sin(2 * np.pi * np.cumsum(520 * np.exp(-tt * 4.2)) / SR) * np.exp(-tt * 5), .003, .1), .28, 0, .5)
    elif ty == 'aspira': put('fx', t - .1, swish(.62, True, 250, 6500), .5, .1, .3); [put('fx', t + .05 + i * .045, plop(420 + 70 * i, 700 + 110 * i, .06), .1, -.4 + i * .09, .3) for i in range(10)]
    elif ty == 'boton': put('fx', t, plop(210, 120, .16, 50), .6 * v, p, .1); put('fx', t, fade(band(noise(.02), 1500, 6000), .0005, .01), .16, p); put('mus', t + .06, marimba(72, .6), .3, p, .3); put('mus', t + .12, marimba(79, .8), .34, p, .35)
    elif ty == 'tapon': put('fx', t + .01, plop(260, 900, .08, 40), .32 * v, p, .2)
    elif ty == 'pop': put('fx', t, plop(420, 1150, .07, 45), .34 * v, p, .25)
    elif ty == 'no': put('mus', t, marimba(57 - n, .4), .42, p, .2); put('mus', t + .1, marimba(56 - n, .4), .34, p, .2)
    elif ty == 'tecla': put('fx', t, fade(band(noise(.018), 2200, 8000) * np.exp(-T(.018) * 260), .0005, .004), .16 * v + .05, p, .1); (n % 4 == 0) and put('mus', t, marimba([81, 84, 79, 86, 81, 88][n // 4 % 6], .3), .1, p, .4)
    elif ty == 'aire': put('fx', t - .05, swish(.42, True, 500, 5500), .3 * v, p, .2)
    elif ty == 'onda': put('fx', t - .05, swish(.75, True, 160, 3200), .62, 0, .35); tt = T(.9); put('fx', t, fade(np.sin(2 * np.pi * np.cumsum(38 + 62 * np.exp(-tt * 5)) / SR) * np.exp(-tt * 3.6), .01, .2), .5)
    elif ty == 'brillo': [put('fx', t + i * .055, glock(m, 1.1), .085 * v, p + (i - 2) * .12, .7) for i, m in enumerate((84, 88, 91, 96))]
    elif ty == 'caja': [put('fx', t + .04 + i * .07, glock(m, 1.5), .15, p - .2 + i * .1, .6) for i, m in enumerate((79, 84, 88, 91, 96))]; put('fx', t, clap(), .22, p, .4)
    elif ty == 'sube': tt = T(.34); f = 240 * 1.19 ** n; put('fx', t, fade(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * (tt / .34) ** 1.4)) / SR) * np.sin(np.pi * tt / .34) ** .8, .01, .05), .13 * v, p, .3)
    elif ty == 'acorde':
        for i, m in enumerate((48, 60, 64, 67, 74, 76, 84)): put('mus', t + i * .012, marimba(m, 2.2), .4, -.5 + i * .16, .6); put('mus', t + i * .012, pluck(m, 2.0, 3), .16, .5 - i * .16, .5)
        put('mus', t, bass(36, 2.2), .8); [put('fx', t + .1 + i * .06, glock(m, 2.4), .09, -.3 + i * .15, .8) for i, m in enumerate((84, 86, 91, 96, 98))]; put('fx', t, band(noise(1.8), 5000, 14000) * np.exp(-T(1.8) * 3), .07, 0, .4)

# ---------- Música: do mayor, 120 pulsos por minuto ----------
CH = {'C': (48, (60, 64, 67, 74)), 'Am': (45, (60, 64, 69, 72)), 'F': (41, (60, 65, 69, 72)), 'G': (43, (59, 62, 67, 74)), 'Em': (40, (59, 64, 67, 71)), 'Dm': (50, (57, 62, 65, 72))}
bar = lambda i: i * 2.0
def groove(b, c, lv=1., full=False, soft=False):
    root, ch = CH[c]; t0 = bar(b); sw = .018
    pat = [(0, 0), (1.5, 12), (2, 7), (3, 0), (3.5, 7)] if not full else [(0, 0), (.75, 0), (1.5, 12), (2, 7), (2.75, 12), (3, 0), (3.5, 10 if c == 'G' else 7)]
    for q, o in pat: put('mus', t0 + q * BEAT, bass(root + (o if root + o < 58 else 0), .36), .62 * lv, 0)
    for k, q in enumerate((.5, 1.5, 2.5, 3.5) if not full else (.5, 1, 1.5, 2.5, 3, 3.5)):  # acordes a contratiempo
        for j, m in enumerate(ch[:3]): put('mus', t0 + q * BEAT + (sw if q % 1 else 0), pluck(m + (12 if full and k % 2 else 0), .28, 1.5), .17 * lv, -.45 + .3 * j, .3)
    arp = [0, 2, 1, 3, 2, 1, 3, 2] if b % 2 == 0 else [3, 1, 2, 0, 1, 2, 3, 1]
    for k, a in enumerate(arp): put('mus', t0 + k * BEAT / 2 + (sw if k % 2 else 0), marimba(ch[a] + 12, .4), (.12 if k % 2 else .17) * lv, .5 * np.sin(k), .35)
    if not soft:
        for q in ((0, 2) if not full else (0, 1, 2, 3)): put('dr', t0 + q * BEAT, KICK, .72 * lv)
    for q in (1, 3): put('dr', t0 + q * BEAT, clap() if full else snap(), (.36 if full else .3) * lv, .1, .25)
    for k in range(8): put('dr', t0 + k * BEAT / 2 + (sw if k % 2 else 0), shaker(), (.10 if k % 2 else .055) * lv, -.3)
# 0–6.4: solo la esfera; luego entra todo cada vez más junto
put('mus', 2.5, bass(43, .3), .4); [put('mus', 3 + i * .5, bass(m, .3), .4 + .05 * i) for i, m in enumerate((36, 40, 41, 43, 45, 47, 48))]
for i in range(7): put('dr', 3 + i * .5, KICK, .4 + .05 * i)
for i in range(28): put('dr', 3 + i * .125, shaker(), .02 + .10 * (i / 28) ** 1.5, .3 * np.sin(i))
for i in range(8): put('dr', 5.4 + i * .125, snap(), .08 + .03 * i, .2, .2)
# 7–24
putst('mus', 7.6, pad((60, 64, 67, 72), 4.6, .8, .8), .16, .4)
for b, c in zip(range(4, 12), ('C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G')): groove(b, c, .82 if b < 6 else 1.)
for i, m in enumerate((67, 69, 71, 74)): put('mus', 11.0 + i * .25, marimba(m + 12, .5), .2, .3, .3)
putst('mus', 18, pad((60, 65, 69, 72), 2.2, .3, .5), .13, .4); putst('mus', 20, pad((60, 64, 67, 72), 2.2, .3, .5), .13, .4); putst('mus', 22, pad((59, 62, 67, 74), 2.2, .3, .6), .13, .4)
# 24–30: más ligero (el cliente abre su enlace)
for b, c in zip(range(12, 15), ('F', 'G', 'C')): groove(b, c, .72, soft=True); putst('mus', bar(b), pad(CH[c][1], 2.3, .3, .5, 2200), .17, .5)
for t, m in ((26, 84), (26.5, 88), (27, 91), (27.5, 88), (28, 96), (28.75, 91), (29, 88)): put('mus', t, glock(m), .09, .3, .7)
# 30–40: noche, a medio tiempo
for b, c in zip(range(15, 20), ('Am', 'F', 'C', 'Dm', 'G')):
    root, ch = CH[c]; t0 = bar(b); putst('mus', t0 + (.1 if b == 15 else 0), pad(ch, 2.4, .35, .6, 1100), .3, .5)
    for q, o in ((0, 0), (1.5, 0), (2.5, 7), (3.5, 12)): put('mus', t0 + q * BEAT, bass(root - (12 if root > 46 else 0) + o, .5), .6)
    put('dr', t0, KICK, .7); put('dr', t0 + 1.25, KICK, .45); put('dr', t0 + 1, snap(), .3, 0, .5)
    for k in range(8): put('dr', t0 + k * .25, shaker(.05), .05 if k % 2 else .028, .35); put('mus', t0 + k * .25, pluck(ch[(k * 3 + b) % 4] + 12, .5, .8), .10, .6 * np.cos(k * 1.3), .6)
for i in range(8): put('dr', 39 + i * .125, shaker(), .03 + .012 * i, 0)
# 40–50: todo junto
for b, c in zip(range(20, 25), ('F', 'G', 'C', 'Am', 'F')): groove(b, c, 1.0, full=b > 20); putst('mus', bar(b), pad(CH[c][1], 2.2, .1, .4, 2600), .13, .4)
MEL = [(42, 76), (42.75, 79), (43.5, 84), (44, 81), (44.5, 79), (45, 76), (45.5, 74), (46, 76), (48, 77), (48.25, 81), (48.5, 84), (49, 86), (49.25, 84), (49.5, 81), (49.75, 79)]
for t, m in MEL: put('mus', t, marimba(m, .6), .3, -.15, .4); put('mus', t, glock(m + 12, .7), .04, .2, .6)
# 50–56: cierre
putst('mus', 50, pad((59, 62, 67, 74), 1.0, .2, .2, 2500), .2, .4); put('mus', 50, bass(43, .7), .6); put('dr', 50, KICK, .7)
for i in range(6): put('dr', 50.25 + i * .1, snap(), .08 + .04 * i, 0, .3)
put('dr', 50.85, KICK, .95); put('dr', 50.85, clap(), .4, 0, .6); putst('mus', 50.85, pad((48, 60, 64, 67, 74), 5.0, .05, 3.2, 1800), .26, .6)
for t, m in ((51.5, 67), (51.75, 72), (52, 76)): put('mus', t, marimba(m, .8), .26, .1, .5)
[put('mus', 54 + i * .02, marimba(m, 2), .2, -.3 + .2 * i, .7) for i, m in enumerate((60, 67, 72, 76))]; put('mus', 54, bass(36, 1.6), .45)

# ---------- Mezcla ----------
t = T(1.5); ir = np.stack([band(noise(1.5), 250, 6500) * np.exp(-t * 4.6) for _ in range(2)], 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
L = N + len(ir); wet = np.fft.irfft(np.fft.rfft(bus['rev'], L, axis=0) * np.fft.rfft(ir, L, axis=0), L, axis=0)[:N]
duck = np.ones(N)
for e in ev:
    if e['ty'] in ('onda', 'acorde', 'freno'): i = int(e['t'] * SR); w = int(.5 * SR); duck[i:i + w] = np.minimum(duck[i:i + w], .62 + .38 * np.linspace(0, 1, w))
stop = np.ones(N); a, b_, c_ = (int(x * SR) for x in (6.42, 6.55, 7.0)); stop[a:b_] = np.linspace(1, .12, b_ - a); stop[b_:c_] = .12; stop[c_:c_ + 2400] = np.linspace(.12, 1, 2400)
mix = (bus['mus'] * (duck * stop)[:, None] + bus['dr'] * stop[:, None] * .82 + bus['fx'] + wet * .5 * (.35 + .65 * stop)[:, None])
X = np.fft.rfft(mix, axis=0); fr = np.fft.rfftfreq(len(mix), 1 / SR)  # más presencia para que se oiga en teléfonos y iPad
db = 4.5 / (1 + (900 / (fr + 1)) ** 2) + 4.0 / (1 + (4500 / (fr + 1)) ** 2) - 2.5 / (1 + (fr / 110) ** 4); mix = np.fft.irfft(X * 10 ** (db / 20)[:, None], len(mix), axis=0)
mix = band(mix, 38, 17500); mix = mix[:int(DUR * SR)]; mix /= np.percentile(np.abs(mix), 99.7); mix = np.tanh(mix * .72)
f = int(.9 * SR); mix[-f:] *= (np.linspace(1, 0, f) ** 1.3)[:, None]; mix *= .82 / np.abs(mix).max()
import wave
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('ok', mix.shape, 'rms', float(np.sqrt((mix ** 2).mean())))
