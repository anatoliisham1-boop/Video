"""Synthesize the System's original sound effects (no samples, no third-party audio).
Run from the app folder: python3 scripts/make_sounds.py  -> assets/sfx/*.wav"""
import os
import wave

import numpy as np

SR = 44100
OUT = 'assets/sfx'
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(SR * sec)) / SR


def env(n, attack=0.004, decay=6.0):
    x = np.arange(n) / SR
    a = np.clip(x / attack, 0, 1)
    return a * np.exp(-x * decay)


def bell(freq, sec, decay=5.0, bright=0.35):
    """Glassy bell: fundamental + inharmonic partials."""
    x = t(sec)
    s = np.sin(2 * np.pi * freq * x)
    s += bright * np.sin(2 * np.pi * freq * 2.76 * x) * np.exp(-x * decay * 1.8)
    s += bright * 0.5 * np.sin(2 * np.pi * freq * 5.40 * x) * np.exp(-x * decay * 3)
    return s * env(len(x), decay=decay)


def blip(freq, sec=0.09, decay=28):
    x = t(sec)
    return (np.sin(2 * np.pi * freq * x) + 0.25 * np.sin(2 * np.pi * freq * 2 * x)) * env(len(x), 0.002, decay)


def place(buf, sig, at):
    i = int(at * SR)
    end = min(len(buf), i + len(sig))
    buf[i:end] += sig[: end - i]


def reverb(x, mix=0.28):
    """Small feedback-comb reverb for a holographic tail."""
    out = x.copy()
    for d, g in [(0.029, 0.5), (0.037, 0.45), (0.043, 0.4), (0.053, 0.35)]:
        k = int(d * SR)
        y = np.zeros(len(x) + k * 12)
        y[: len(x)] += x
        for i in range(k, len(y)):
            y[i] += g * y[i - k]
        out = out + mix * y[: len(x)] / 4
    return out


def save(name, x, gain_db=-1.0, tail=0.25):
    x = np.concatenate([x, np.zeros(int(SR * tail))])
    x = reverb(x)
    fade = int(0.02 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)
    peak = np.max(np.abs(x)) or 1
    x = x / peak * (10 ** (gain_db / 20))
    pcm = (x * 32767).astype('<i2')
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'{name}.wav  {len(x) / SR:.2f}s')


os.makedirs(OUT, exist_ok=True)

# tap: tiny glass click
x = np.zeros(int(SR * 0.06)); place(x, blip(2400, 0.05, 70) * 0.6, 0); save('tap', x, -6, 0.05)

# window: the System opens a window — two rising glass tones
x = np.zeros(int(SR * 0.9)); place(x, bell(1318.5, 0.8, 5), 0); place(x, bell(1975.5, 0.7, 5) * 0.8, 0.09); save('window', x)

# quest: quick ascending triad
x = np.zeros(int(SR * 0.45))
for i, f in enumerate([1046.5, 1318.5, 1568.0]): place(x, blip(f, 0.14, 18), i * 0.06)
place(x, bell(2093, 0.35, 9) * 0.35, 0.18); save('quest', x)

# levelup: arpeggio with shimmer
x = np.zeros(int(SR * 1.5))
for i, f in enumerate([523.25, 659.25, 783.99, 1046.5, 1318.5]): place(x, bell(f, 1.0, 3.5, 0.3) * (0.7 + i * 0.08), i * 0.075)
sh = t(1.1); place(x, np.sin(2 * np.pi * 2637 * sh) * np.sin(2 * np.pi * 7 * sh) * env(len(sh), 0.3, 2.5) * 0.15, 0.35)
save('levelup', x)

# awaken: rank up — low swell, rising whoosh, big chord
x = np.zeros(int(SR * 2.6))
lo = t(2.2); sweep = np.sin(2 * np.pi * np.cumsum(np.linspace(55, 110, len(lo))) / SR)
place(x, sweep * np.clip(lo / 0.8, 0, 1) * np.exp(-np.clip(lo - 1.2, 0, None) * 3) * 0.6, 0)
nz = rng.standard_normal(int(SR * 1.2)); nz = np.convolve(nz, np.ones(30) / 30, 'same')
place(x, nz * np.linspace(0, 1, len(nz)) ** 2 * 0.5, 0)
for f in [261.63, 392.0, 659.25, 1046.5]: place(x, bell(f, 1.4, 2.2, 0.25) * 0.6, 1.2)
save('awaken', x)

# alarm: penalty — two detuned pulses with tremolo
x = np.zeros(int(SR * 1.0))
for k in range(2):
    p = t(0.32); s = np.sign(np.sin(2 * np.pi * 220 * p)) * 0.5 + np.sin(2 * np.pi * 233 * p) * 0.5
    s = np.convolve(s, np.ones(8) / 8, 'same') * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * p)) * env(len(p), 0.01, 4)
    place(x, s, k * 0.4)
save('alarm', x, -2)

# item: sparkle glissando and a final bell
x = np.zeros(int(SR * 1.4))
for i in range(14): place(x, blip(1800 + i * 160 + rng.uniform(-60, 60), 0.07, 40) * (0.35 + i * 0.03), i * 0.035)
place(x, bell(2637, 0.9, 4, 0.4) * 0.8, 0.5); place(x, bell(3520, 0.8, 4, 0.3) * 0.4, 0.56)
save('item', x)

# shadow: dark minor swell rising out of silence
x = np.zeros(int(SR * 1.8))
for f in [146.83, 174.61, 220.0, 293.66]:
    sw = t(1.6); s = np.sin(2 * np.pi * f * sw) + 0.3 * np.sin(2 * np.pi * f * 1.5 * sw)
    place(x, s * np.clip(sw / 1.0, 0, 1) ** 2 * np.exp(-np.clip(sw - 1.0, 0, None) * 5) * 0.4, 0)
place(x, bell(880, 0.6, 6) * 0.3, 1.0)
save('shadow', x)
