"""Find blank frames: moments where the picture is empty (a transition shows only background).

Usage: npm run blankframes [-- --reel <name>]      (OUTPUT=<name> checks reels/<reel>/<OUTPUT>.mp4)

Our background is light, so a black-frame detector would miss it: a frame counts as blank when
almost no pixel differs from the frame's own median colour (under 1.5% of pixels, caption band
excluded). Frame 0 is the cover and never blank; two or more blank frames in a row are reported.
The explainer layout builds a picture from one small tile upwards and its tiles are white on an
off-white ground, so a stage with a single tile is not blank: there the level is 0.4%.
Idea from the Lemo-Opuscar review loop (blank frames in transitions, `blackdetect`).
Exit 1 if any run is found.
"""
import json, os, subprocess, sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import VIDEOS, load_reel, reel_dir, take_reel  # noqa: E402
FPS, SW, SH = 30, 135, 240
BAND = int(SH * 340 / 1920)
DIFF, LEVEL = 18, 1.5


def main():
    name = take_reel(sys.argv[1:])
    reel = reel_dir(name)
    cfg = load_reel(name)
    video = reel / f"{os.environ.get('OUTPUT') or cfg['output']}.mp4"
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"scale={SW}:{SH},format=gray", "-f", "rawvideo", "-"])
    n = len(raw) // (SW * SH)
    level = 0.4 if cfg.get("layout") == "explainer" else LEVEL
    blank = []
    for i in range(n):
        im = Image.frombytes("L", (SW, SH), raw[i * SW * SH:(i + 1) * SW * SH]).crop((0, BAND, SW, SH))
        h = im.histogram(); total = sum(h); acc = 0; med = 0
        for v, c in enumerate(h):
            acc += c
            if acc >= total / 2: med = v; break
        off = sum(c for v, c in enumerate(h) if abs(v - med) > DIFF)
        blank.append(100.0 * off / total < level)
    runs, i = [], 1
    while i < n:
        if blank[i]:
            j = i
            while j < n and blank[j]: j += 1
            if j - i >= 2: runs.append((i, j))
            i = j
        else:
            i += 1
    print(f"{video.relative_to(VIDEOS)}: {n} frames — blank = under {level}% of pixels away from the median colour")
    for a, b in runs: print(f"  {a / FPS:6.2f}–{b / FPS:6.2f}s  {b - a} blank frame(s)")
    print("  nothing found" if not runs else f"  {len(runs)} blank run(s) to fix")
    sys.exit(1 if runs else 0)


if __name__ == "__main__":
    main()
