"""Synthesize every sound the reels use — no samples, no licences to track.

Usage: npm run sfx      -> engine/public/shared/sfx/*.wav and engine/public/shared/music/bed.wav
(generated, not committed; `npm run validate` makes them when they are missing)

Pure standard library (wave + math), deterministic. Tweak and re-run.
"""
import math, random, struct, wave, sys
from array import array
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import ENGINE as ROOT, PUBLIC  # noqa: E402

SR = 44100
TAU = 2 * math.pi
rnd = random.Random(7)


def buf(sec):
    return array("d", [0.0]) * int(sec * SR)


def save(path: Path, data, peak=0.8, right=None):
    """Mono `data`, or a stereo pair with `right`. Remotion's <Audio> has no pan, so stereo is baked in."""
    path.parent.mkdir(parents=True, exist_ok=True)
    r = data if right is None else right
    m = max(1e-9, max(abs(x) for x in data), max(abs(x) for x in r))
    k = peak / m
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<hh", int(a * k * 32767), int(b * k * 32767)) for a, b in zip(data, r)))
    print(f"{path.relative_to(ROOT)}  {len(data) / SR:.2f}s")


def peaking(data, f0, gain_db, q):
    """RBJ peaking EQ, in place. Used to make room for the voice in the music bed."""
    a = 10 ** (gain_db / 40); w0 = TAU * f0 / SR; al = math.sin(w0) / (2 * q); c = math.cos(w0)
    b0, b1, b2 = 1 + al * a, -2 * c, 1 - al * a
    a0, a1, a2 = 1 + al / a, -2 * c, 1 - al / a
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    x1 = x2 = y1 = y2 = 0.0
    for i, x in enumerate(data):
        y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, x, y1, y
        data[i] = y


def tone(out, t0, dur, f0, f1=None, amp=1.0, decay=6.0, attack=0.004, shape="sine", curve=1.0):
    """Add a pitched note. f0->f1 glide, exponential decay."""
    f1 = f0 if f1 is None else f1
    n0, n = int(t0 * SR), int(dur * SR)
    ph = 0.0
    for i in range(n):
        j = n0 + i
        if j >= len(out):
            break
        t = i / SR
        u = (i / n) ** curve
        ph += TAU * (f0 + (f1 - f0) * u) / SR
        env = min(1.0, t / attack) * math.exp(-decay * t) * min(1.0, (n - i) / (0.01 * SR))
        s = math.sin(ph)
        if shape == "tri":
            s = 2 / math.pi * math.asin(s)
        elif shape == "soft":
            s = s + 0.3 * math.sin(2 * ph) + 0.12 * math.sin(3 * ph)
        out[j] += amp * env * s


def noise(out, t0, dur, amp=1.0, lo=0.2, hi=0.2, env="hann", decay=0.0, hp=False):
    """Add filtered noise. lo/hi = one-pole low-pass coefficient at start/end (0..1, higher = brighter)."""
    n0, n = int(t0 * SR), int(dur * SR)
    y = 0.0
    for i in range(n):
        j = n0 + i
        if j >= len(out):
            break
        u = i / n
        a = lo + (hi - lo) * u
        x = rnd.uniform(-1, 1)
        y += a * (x - y)
        e = math.sin(math.pi * u) ** 2 if env == "hann" else math.exp(-decay * i / SR) * min(1.0, (n - i) / (0.005 * SR))
        out[j] += amp * e * ((x - y) if hp else y)


def sfx():
    d = PUBLIC / "shared/sfx"

    o = buf(0.16)  # pop: card / chip appears (unpitched; kept for reels that name it)
    tone(o, 0, 0.14, 420, 980, decay=22, curve=0.5)
    save(d / "pop.wav", o, 0.7)

    # the product family: pops on the notes of the bed's Am7 chord, centred, one timbre
    for k, f in enumerate([880.0, 1046.5, 1318.5, 1568.0], 1):
        o = buf(0.18)
        tone(o, 0, 0.03, f * 0.6, f, decay=30, amp=0.5, curve=0.5)
        tone(o, 0.012, 0.16, f, decay=16, shape="soft")
        save(d / f"pop-{k}.wav", o, 0.62)
    # the pile-up family: detuned, off-key, thrown left and right
    for k, (f, pan) in enumerate([(507, -0.7), (733, 0.6), (611, -0.25)], 1):
        l, r = buf(0.16), buf(0.16)
        tone(l, 0, 0.14, f, f * 2.1, decay=22, curve=0.5)
        tone(r, 0.004, 0.14, f * 1.03, f * 2.2, decay=22, curve=0.5)
        save(d / f"pop-x{k}.wav", [x * (1 - max(0, pan)) for x in l], 0.62, [x * (1 + min(0, pan)) for x in r])

    o = buf(0.05)  # tick: counter step, karaoke accent
    tone(o, 0, 0.04, 2100, 1700, decay=90, attack=0.001)
    noise(o, 0, 0.012, 0.5, 0.9, 0.9, env="exp", decay=300, hp=True)
    save(d / "tick.wav", o, 0.45)

    o = buf(0.42)  # whoosh: camera move / transition
    noise(o, 0, 0.42, 1.0, 0.02, 0.35)
    noise(o, 0.05, 0.3, 0.4, 0.3, 0.05)
    save(d / "whoosh.wav", o, 0.6)

    o = buf(0.3)  # swish: lighter, faster whoosh
    noise(o, 0, 0.26, 1.0, 0.08, 0.5)
    save(d / "swish.wav", o, 0.5)

    o = buf(0.2)  # tap: finger press
    tone(o, 0, 0.12, 190, 90, decay=30, shape="soft")  # 2nd + 3rd harmonics: audible on a phone speaker
    noise(o, 0, 0.02, 0.6, 0.8, 0.8, env="exp", decay=220, hp=True)
    save(d / "tap.wav", o, 0.75)

    o = buf(0.5)  # thud: phone lands, impact
    tone(o, 0, 0.45, 110, 42, decay=11, curve=0.4, shape="soft")
    noise(o, 0, 0.06, 0.25, 0.3, 0.1, env="exp", decay=60)
    save(d / "thud.wav", o, 0.8)

    o = buf(1.5)  # success: merge payoff (major arpeggio, bell-ish)
    for k, f in enumerate([783.99, 987.77, 1174.66, 1567.98]):
        tone(o, k * 0.075, 1.1, f, decay=4.5, amp=0.8, shape="soft")
        tone(o, k * 0.075, 0.6, f * 2.01, decay=9, amp=0.18)
    save(d / "success.wav", o, 0.7)

    o = buf(0.9)  # riser: build-up before the payoff
    noise(o, 0, 0.9, 0.7, 0.01, 0.5)
    tone(o, 0, 0.9, 220, 880, decay=-1.6, amp=0.12, curve=2.0)
    for i in range(len(o)):  # ramp up, cut hard
        o[i] *= (i / len(o)) ** 1.5
    save(d / "riser.wav", o, 0.55)

    o = buf(0.07)  # key: typing
    noise(o, 0, 0.03, 1.0, 0.6, 0.3, env="exp", decay=160)
    tone(o, 0, 0.03, 1300, 900, decay=120, amp=0.3)
    save(d / "key.wav", o, 0.35)


def music():
    """16 bars, 112 BPM, Am7 - Fmaj7 - C - G. Soft pad, pluck, kick, hat. Loops cleanly."""
    bpm, bars = 112, 16
    beat = 60 / bpm
    total = bars * 4 * beat
    o = buf(total)
    A = 220.0
    st = lambda n: A * 2 ** (n / 12)  # semitones from A3
    chords = [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 15], [-2, 2, 5, 10]]  # Am7 Fmaj7 C G
    roots = [-12, -16, -9, -14]
    for bar in range(bars):
        ch = chords[(bar // 2) % 4]
        t0 = bar * 4 * beat
        if bar % 2 == 0:  # pad, two bars long
            for n in ch:
                for det in (-0.04, 0.04):
                    tone(o, t0, 8 * beat, st(n + det), amp=0.055, decay=0.25, attack=0.5, shape="tri")
        full = bar >= 2  # first two bars: pad + pluck only (intro under the hook)
        for s in range(8):  # eighth notes
            t = t0 + s * beat / 2
            n = ch[(s * 3 + bar) % 4] + (12 if s % 3 == 0 else 0)
            tone(o, t, 0.3, st(n + 12), amp=0.07 if s % 2 else 0.1, decay=11, shape="soft")
            if full and s % 2 == 1:
                noise(o, t, 0.05, 0.05, 0.9, 0.9, env="exp", decay=90, hp=True)
        if full:
            for b in range(4):
                t = t0 + b * beat
                tone(o, t, 0.28, 105, 44, amp=0.34, decay=13, curve=0.35, shape="soft")
                tone(o, t + beat / 2, 0.22, st(roots[(bar // 2) % 4]), amp=0.16, decay=8, shape="soft")
            noise(o, t0 + 1 * beat, 0.11, 0.08, 0.5, 0.3, env="exp", decay=38)
            noise(o, t0 + 3 * beat, 0.11, 0.08, 0.5, 0.3, env="exp", decay=38)
    peaking(o, 1400, -4.5, 0.45)  # leave the speech band (about 300 Hz to 4 kHz) to the voice
    save(PUBLIC / "shared/music/bed.wav", o, 0.7)


if __name__ == "__main__":
    sfx()
    music()
