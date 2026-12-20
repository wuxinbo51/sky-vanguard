"""Render the 32 kHz dry master takes used in the second combat demo.

Run python tools/sky167/render.py from the repository root (NumPy + SciPy).
The game applies gain and score ducking in real time. No downloaded samples.
"""
import base64
import json
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

S = 32000
t = np.arange(S) / S
pi = np.pi
# Preserve the exact order of the random draws in the comparison recording.
TAKES = "shot shot hit shot shot kill shot shot shield shot break shot shot kill pickup dash shot shot intercept armor heal shot shot hit shot shot hit shot kill pickup base repair".split()


def noise(d, lo, hi):
    v = rng.normal(size=int(S*d))
    y = sosfilt(butter(2, (lo, hi), fs=S, btype='band', output='sos'), v)
    return y/np.std(y)


def add(at, y, v=1, p=0):
    i = round(S*at)
    out[i:i+len(y)] += (y*v)[:, None]*np.sqrt([1-p, 1+p])


def env(d, a=.001, dec=.05):
    tt = t[:int(d*S)]
    return np.minimum(1, tt/a)*np.exp(-tt/dec)*np.minimum(1, (d-tt)/.006)


def tone(at, f, d, v, end=None, *, dec=None, a=.001, p=0):
    tt = t[:int(S*d)]
    freq = np.full(len(tt), f) if end is None else f*(end/f)**(tt/d)
    phase = np.cumsum(freq)*2*pi/S
    add(at, np.sin(phase)*env(d, a, dec or d/4.6), v, p)


def rush(s, d, f1, f2, v, dec, a=0.0007, p=0):
    add(s, noise(d, f1, f2) * env(d, a, dec), v, p)

def thump(s, f, gain, span, drop=2.8):
    tt = t[:int(S * span)]
    phase = np.cumsum(f * (1 + (drop - 1) * np.exp(-tt * 63))) * 2 * pi / S
    add(s, np.tanh(1.22 * (np.sin(phase) + 0.33 * np.sin(2 * phase) + 0.15 * np.sin(3 * phase))) * env(span, 0.0015, span / 4.4), gain)

def glint(s, n, v, dec=0.062, p=0):
    for r, b in [(1, 1), (2.003, 0.21), (3.015, 0.092)]:
        tone(s, r * n, 0.44, b * v, dec=dec / r ** 0.45, a=0.004, p=p)

def design(s, k):
    if k == 'shot':
        r = rng.uniform(0.953, 1.047)
        q = rng.uniform(0.92, 1.04)
        thump(s, 146 * r, 0.142 * q, 0.094, 2.25)
        rush(s, 0.051, 1100, 6900, 0.041 * q, 0.009)
        rush(s + 0.002, 0.105, 420, 2240, 0.041 * q, 0.022)
        tone(s, 1690 * r, 0.06, 0.061, 395 * r, dec=0.014)
        tone(s + 0.021, 514 * r, 0.088, 0.027, 268 * r, dec=0.02)
        rush(s + 0.044, 0.042, 2250, 4800, 0.012, 0.007, p=-0.21)
    if k == 'hit':
        rush(s, 0.062, 740, 4500, 0.054, 0.014)
        thump(s, 270, 0.116, 0.065, 2.1)
        for r in [1140, 1744, 2670]:
            tone(s, r, 0.109, 0.047, r * 0.91, dec=0.024)
    if k in ('shield', 'break', 'intercept'):
        rush(s, 0.081, 2600, 9100, 0.036, 0.014)
        for r in (1320, 1980):
            tone(s, r, 0.105, 0.066, r * 0.81 if k == 'shield' else r * 1.11, dec=0.03)
        if k == 'break':
            rush(s, 0.21, 1110, 6150, 0.054, 0.043)
            thump(s, 219, 0.115, 0.13)
            for j in range(13):
                freq = rng.uniform(1370, 4520)
                tone(s + rng.uniform(0.01, 0.12), freq, 0.1, 0.018, freq * 0.72, dec=0.027, p=rng.uniform(-0.6, 0.6))
    if k == 'kill':
        thump(s, 82, 0.24, 0.27, 3.2)
        rush(s, 0.13, 290, 3910, 0.073, 0.027)
        rush(s + 0.013, 0.45, 95, 765, 0.098, 0.085)
        rush(s + 0.08, 0.53, 60, 340, 0.04, 0.147)
        tone(s, 1218, 0.102, 0.071, 1540, dec=0.035)
        for j in range(8):
            pos = rng.uniform(-0.59, 0.59)
            delay = rng.uniform(0.036, 0.22)
            rush(s + delay, 0.06, 1100, 5700, rng.uniform(0.009, 0.024), 0.012, p=pos)
    if k == 'dash':
        for j, gain in enumerate([0.042, 0.054, 0.039]):
            d = 0.32
            jt = s + j * 0.042
            tt = t[:int(d * S)]
            add(jt, noise(d, 110 + 170 * j, 970 + 1500 * j) * np.sin(pi * (tt / d) ** 0.72) ** 3, gain, [-0.6, 0, 0.6][j])
        tone(s + 0.045, 180, 0.33, 0.095, 870, a=0.088, dec=0.129)
        tone(s + 0.103, 695, 0.32, 0.037, 246, a=0.05, dec=0.12)
    if k == 'pickup':
        glint(s, 1174.66, 0.048, 0.05)
        glint(s + 0.062, 1760, 0.039, 0.061, 0.12)
    if k in ['armor', 'base']:
        if k == 'armor':
            rush(s, 0.12, 260, 3900, 0.055, 0.022)
            thump(s, 131, 0.163, 0.18)
            for i in range(2):
                tone(s + 0.047 + i * 0.138, 934, 0.104, 0.102, 748, dec=0.052, a=0.006)
                tone(s + 0.047 + i * 0.138, 1868, 0.104, 0.028, 1496, dec=0.043, a=0.004)
        else:
            thump(s, 117, 0.14, 0.21)
            for dt, f in [(0.027, 330), (0.276, 247)]:
                for r, v in [(1, 0.086), (2, 0.039), (3, 0.017)]:
                    tone(s + dt, f * r, 0.3, v, r * f * 0.974, dec=0.14, a=0.016)
    if k in ('heal', 'repair'):
        for j, f in enumerate([587, 740, 880] if k == 'heal' else [440, 587, 880, 1175]):
            glint(s + j * 0.069, f, 0.056, 0.101, j * 0.15 - 0.22)
        rush(s, 0.29, 740, 4350, 0.009, 0.131, 0.08)


def pack(y):
    # Store signed little-endian PCM. Most frames are centered, so only keep
    # the span in which the right channel differs from the left.
    y = y[:np.flatnonzero(y.any(axis=1))[-1]+1]
    assert np.isfinite(y).all() and abs(y).max() < 1
    left, right = np.rint(y*32767).astype('<i2').T
    diff = np.flatnonzero(left != right)

    def encode(data):
        return base64.b64encode(data.tobytes()).decode('ascii')

    result = [encode(left)]
    if diff.size:
        start, end = int(diff[0]), int(diff[-1])+1
        result.extend([start, encode(right[start:end])])
    return result


def render():
    global out, rng
    rng = np.random.default_rng(91907)
    rng.uniform(-1, 1, round(S*.36))  # noise table generated before the new takes
    bank = {}
    for kind in TAKES:
        out = np.zeros((S, 2))
        design(0, kind)
        data = pack(out)
        variants = bank.setdefault(kind, [])
        if data not in variants:
            variants.append(data)

    assert len(bank) == 12 and len(bank['shot']) == 16
    text = '// Generated by tools/sky167/render.py. PCM16 LE at 32000 Hz.\n'
    text += 'window.skyFx167=' + json.dumps(bank, indent=1) + ';\n'
    path = Path('mobile-offline/audio/effects167.js')
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_text(text, encoding='ascii')
    print(path, len(text), {k: len(v) for k, v in bank.items()})


if __name__ == '__main__':
    render()
