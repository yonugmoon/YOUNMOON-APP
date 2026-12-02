import numpy as np, wave, sys
SR = 44100; DUR = 64.4
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(3)
out = np.zeros((n, 2))

def env(a, b, att=0.5, rel=1.0):
    e = np.clip((t - a) / att, 0, 1) * np.clip((b - t) / rel, 0, 1)
    return e

def lp(x, k):  # simple one-pole lowpass
    y = np.empty_like(x); acc = 0.0
    a = k
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y

# chord progression (Hz), 4 chords loop every 16s: Cmaj9, Am7, Fmaj7, G6
note = lambda m: 440 * 2 ** ((m - 69) / 12)
prog = [[48, 55, 64, 71, 74], [45, 52, 60, 67, 71], [41, 48, 57, 64, 67], [43, 50, 59, 64, 69]]
pad = np.zeros(n)
for k in range(int(DUR // 4) + 1):
    a = k * 4.0; b = a + 4.6
    ch = prog[k % 4]
    e = env(a, b, 1.2, 1.4)
    for j, m in enumerate(ch):
        f = note(m)
        det = 1 + 0.003 * (j - 2)
        pad += e * (np.sin(2 * np.pi * f * det * t) + 0.4 * np.sin(2 * np.pi * f * 2.003 * t)) * (0.10 if j == 0 else 0.06)
pad *= (0.85 + 0.15 * np.sin(2 * np.pi * 0.25 * t))
# pluck arpeggio (8th notes at 96bpm-ish = 0.3125s) starting at 9s
plk = np.zeros(n)
step = 0.3125
k = 0; tt = 9.2
while tt < DUR - 3:
    ch = prog[int(tt // 4) % 4]
    m = ch[[2, 3, 4, 3, 2, 4, 1, 3][k % 8]] + 12
    f = note(m); i0 = int(tt * SR); L = int(1.2 * SR)
    seg = np.arange(min(L, n - i0)) / SR
    plk[i0:i0 + len(seg)] += np.sin(2 * np.pi * f * seg) * np.exp(-seg * 5) * 0.07 * (0.7 + 0.3 * (k % 2 == 0))
    tt += step; k += 1
# whoosh / paper sfx
noise = rng.standard_normal(n)
def burst(c, w, amp, k):
    e = np.exp(-((t - c) / w) ** 2) * amp
    return e
wh = np.zeros(n)
for c, w, a in [(9.4, .35, .35), (13.9, .3, .25), (23.2, .5, .35), (27.8, .35, .25), (37.8, .6, .45), (40.9, .3, .5), (47.9, .25, .3), (54.2, .4, .3), (59.0, .45, .3)]:
    wh += burst(c, w, a, 0)
whoosh = lp(noise * wh, 0.08)
paper = np.zeros(n)
for c, w in [(1.3, .7), (1.9, .6), (22.3, .5), (23.0, .45), (36.6, .4), (37.2, .4)]:
    paper += np.exp(-((t - c) / w) ** 2)
rustle = (lp(noise, 0.5) - lp(noise, 0.05)) * paper * 0.25 * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 9 * t)))
# rack drops (soft thuds) around 7.7-8.8s
thud = np.zeros(n)
for i in range(11):
    c = 2.4 + 5.3 + i * 0.09 + 0.45
    i0 = int(c * SR); seg = np.arange(int(0.25 * SR)) / SR
    thud[i0:i0 + len(seg)] += np.sin(2 * np.pi * 90 * seg) * np.exp(-seg * 25) * 0.18
# ocean ambience 23-28.6
sea = lp(noise, 0.02) * env(23.3, 28.6, 0.8, 0.8) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * t)) * 2.2
mono_fx = whoosh + rustle + thud + sea
mus = pad + plk
master = np.clip(np.minimum(t / 1.0, 1) * np.clip((DUR - t) / 2.0, 0, 1), 0, 1)
L = (mus * 0.9 + mono_fx) * master
R = (mus * 0.9 + np.roll(mono_fx, 220)) * master
st = np.stack([L, R], 1)
st /= np.max(np.abs(st)) / 0.85
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok')
