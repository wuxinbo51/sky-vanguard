"""Run from any directory with Python, numpy, scipy, Node 20+ and ffmpeg.
Pass --preview /path/to/a-new-file.mp3 to audition the current and proposed mixes.
This is a dry-bus simulation. It does not measure the browser or a physical phone.
"""
import argparse
import base64
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SR = 32000
LENGTH = 12 * SR
T = np.arange(LENGTH) / SR
WINDOW = round(.080 * SR)
BAND = butter(2, (230, 7400), fs=SR, btype="band", output="sos")
# Invert only the static changes from 0.16.9 when recreating the baseline.
DELTA = dict(shot=3, hit=2, shield=1.5, intercept=1.5, **{"break": 1.5})


def decode(file):
    b = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(file),
                                 "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"])
    return np.frombuffer(b, dtype="<f4").reshape(-1, 2)


def reduced(x):
    return sosfilt(BAND, x.mean(axis=1))


def dip(at, depth, wait, attack, release):
    dt = T - at
    return np.where(dt < 0, 1, np.where(
        dt < wait, depth+(1-depth)*np.exp(-np.maximum(dt, 0)/attack),
        1-(1-depth)*np.exp(-np.maximum(dt-wait, 0)/release)))


def render(data, live):
    if live:
        # Use the scheduled AudioParam values, including overlapping dips.
        times, levels = np.array(data["musicCurve"]).T
        assert np.all(np.diff(times) > 0)
        gain = np.interp(T, times, levels, left=data["music"])
    else:
        gain = np.ones(LENGTH)*data["music"]
        for at, alert in data["ducks"]:
            envelope = dip(at, .56 if alert else .79, .33 if alert else .13, .022, .14)
            gain = np.minimum(gain, data["music"]*envelope)
    effects = np.zeros((LENGTH, 2))
    shots = []
    for event in data["samples"]:
        key, at = event["kind"], event["at"]
        start = round(at * SR)
        x = np.frombuffer(base64.b64decode(event["pcm"]), dtype="<f4").reshape(-1, 2)
        if not live:
            x = x / (10 ** (DELTA.get(key, 0)/20))
        elif key == "kill":
            times, levels = np.array(event["boost"]).T
            # The gain ramp is exponential, i.e. linear in decibels.
            x = x * np.exp(np.interp(at+np.arange(len(x))/SR, times, np.log(levels)))[:, None]
        if key == "shot":
            shots.append((start, reduced(x)[:WINDOW]))
        effects[start:start+len(x)] += x[:LENGTH-start]
    assert len(shots) == 16 and np.isfinite(effects).all() and abs(effects).max() < 1
    return effects, shots, gain[:, None]


def gaps(sample, song):
    # Shift the same pattern by one second at a time. Wrap around loop ends.
    _, shots, envelope = sample
    offsets = np.arange(len(song)//SR)[:, None]*SR
    ids = offsets + np.arange(WINDOW)
    ratios = []
    for start, shot in shots:
        bg = song[(ids+start) % len(song)] * envelope[start:start+WINDOW, 0]
        ratios.append(10*np.log10((shot**2).mean() / (bg**2).mean(axis=1)))
    return np.array(ratios)


def preview(file, mixes, song):
    # Use one common gain and soft clipper so both halves retain their relative level.
    fade = np.minimum(1, T/.055)*np.clip((12-T)/.38, 0, 1)
    halves = []
    for fx, _, gain in mixes:
        x = (fx + song[15*SR:27*SR]*gain)*fade[:, None]
        halves.append(.47*np.tanh(x/.47))
    clip = np.vstack([halves[0], np.zeros((SR, 2)), halves[1]])
    clip *= .78/abs(clip).max()
    subprocess.run(["ffmpeg", "-n", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2",
                    "-i", "pipe:0", "-codec:a", "libmp3lame", "-b:a", "192k", "-metadata",
                    "title=苍穹行动 · 0 秒 V0.16.9 对照 / 13 秒当前混音", str(file)],
                   input=clip.astype("<f4").tobytes(), check=True)
    out = decode(file)
    assert out.shape == clip.shape and np.max(abs(out)) < .95
    assert np.max(abs(out[LENGTH+2000:LENGTH+SR-2000])) < .001
    assert np.corrcoef(out.ravel(), clip.ravel())[0, 1] > .995
    print("Preview verified:", len(out)/SR, "seconds, PCM peak", round(float(abs(out).max()), 3))


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    data = json.loads(subprocess.check_output(["node", str(HERE/"render.cjs")]))
    print("Build", data["version"], "| V0.16.9 reference vs live, 80ms shot / music, 230–7400Hz mono, before compressor")
    mixes = [render(data, live) for live in (False, True)]
    for at, strong in data["ducks"]:
        if strong:
            i = round(SR*at)
            assert np.array_equal(mixes[0][0][i:i+SR//2], mixes[1][0][i:i+SR//2])
    result = []
    for name in ("flight", "summit", "ace", "storm"):
        music = decode(ROOT/"audio"/"sky166"/(name+".mp3"))
        mono = reduced(music)
        row = np.stack([gaps(mix, mono).ravel() for mix in mixes])
        print(name, row.shape[1], "windows, median dB", np.round(np.median(row, axis=1), 2))
        result.append(row)
        if name == "flight" and args.preview:
            preview(args.preview, mixes, music)
    all_gaps = np.hstack(result)
    assert np.isfinite(all_gaps).all()
    print("Windows", all_gaps.shape[1], "p10/median/p90 dB per mix")
    print(np.round(np.percentile(all_gaps, [10, 50, 90], axis=1).T, 2))
    print("Below music", np.sum(all_gaps < 0, axis=1))


if __name__ == "__main__":
    main()
