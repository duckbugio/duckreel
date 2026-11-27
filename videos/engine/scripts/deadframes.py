"""Find stretches of the render where nothing visibly moves.

Usage: npm run deadframes [-- --reel <name>] [--min 0.6] [--level 4]
(defaults: --min 0.6 --level 4 for promo reels, --min 1.6 --level 1.5 for the explainer layout)

How: the video is decoded small and grey; for every frame we measure how many pixels changed
against the frame 0.2 s earlier (so slow drifts count as stillness, real moves do not).
The caption band is ignored — karaoke recolouring is not motion. A stretch of >= --min seconds
with less than --level % of pixels changing (4% = only idle float and drift, no beat) is reported with its scene and the word being spoken.
Exit code 1 if anything is found outside the allowed holds: the last second of the reel, and
the declared breath of a scene (`"breath": true`: its stillness after the last word is on purpose).
OUTPUT=<name> checks reels/<name>/<OUTPUT>.mp4 instead of the reel's own output.
"""
import json, os, subprocess, sys
from pathlib import Path

from PIL import Image, ImageChops

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import ENGINE as ROOT, VIDEOS, load_reel, reel_dir, take_reel  # noqa: E402
FPS, SW, SH = 30, 135, 240
BAND = int(SH * 340 / 1920)  # caption band, not analysed
LAG = 6  # compare with the frame 0.2 s earlier
STEP = 14  # a pixel "changed" if it moved by more than this many grey levels


def main():
    args = sys.argv[1:]
    def opt(flag, default):
        if flag not in args:
            return default
        i = args.index(flag)
        value = float(args[i + 1])
        del args[i:i + 2]
        return value

    min_arg, level_arg = opt("--min", None), opt("--level", None)
    name = take_reel(args)
    reel = reel_dir(name)
    cfg = load_reel(name)
    # explainers hold a picture while a sentence is read: allow longer calm stretches there
    explainer = cfg.get("layout") == "explainer"
    # ...and a short label is held about 1.5 s on purpose so it can be read (see the reading-time rule)
    min_s = min_arg if min_arg is not None else (1.6 if explainer else 0.6)
    # an explainer beat is a tile or an arrow, not a camera move: fewer pixels change
    level = level_arg if level_arg is not None else (1.5 if explainer else 4.0)
    video = reel / f"{os.environ.get('OUTPUT') or cfg['output']}.mp4"
    breaths = {sc["id"] for sc in cfg["scenes"] if sc.get("breath")}
    scenes = json.loads(subprocess.check_output(
        ["node", "-e", "import('./scripts/timeline.mjs').then(m=>console.log(JSON.stringify(m.timeline(process.argv[1]))))", name], cwd=ROOT))
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"scale={SW}:{SH},format=gray", "-f", "rawvideo", "-"])
    n = len(raw) // (SW * SH)
    frames = [Image.frombytes("L", (SW, SH), raw[i * SW * SH:(i + 1) * SW * SH]).crop((0, BAND, SW, SH)) for i in range(n)]
    area = SW * (SH - BAND)
    motion = [100.0] * n
    for i in range(LAG, n):
        hist = ImageChops.difference(frames[i], frames[i - LAG]).histogram()
        motion[i] = 100.0 * sum(hist[STEP:]) / area

    def where(f):
        s = next((x for x in scenes if x["from"] <= f < x["from"] + x["frames"]), scenes[-1])
        said = [w for w in s["words"] if w["frame"] <= f]
        word = said[-1]["text"] if said else "(before the first word)"
        return s, word + (" (after the last word)" if f > s["speechEnd"] else "")

    found, i = [], LAG
    while i < n:
        if motion[i] < level:
            j = i
            while j < n and motion[j] < level:
                j += 1
            start = i - LAG  # the still stretch began LAG frames before the difference dropped
            if (j - start) / FPS >= min_s:
                found.append((start, j))
            i = j
        else:
            i += 1
    print(f"{video.relative_to(VIDEOS)}: {n / FPS:.1f}s — stretches >= {min_s}s where under {level}% of pixels change (idle drift only)")
    bad = 0
    for a, b in found:
        s, word = where(a)
        tail_ok = b >= n - 2 and (b - a) / FPS <= 1.2
        breath_ok = s["id"] in breaths and a >= s["speechEnd"] - 3 and b <= s["from"] + s["frames"] + 3 and (b - a) / FPS <= 0.8
        bad += not (tail_ok or breath_ok)
        note = "  (final hold, allowed)" if tail_ok else "  (declared breath, allowed)" if breath_ok else ""
        print(f"  {a / FPS:6.2f}–{b / FPS:6.2f}s  {(b - a) / FPS:.2f}s still  scene {s['id']}  on «{word}»{note}")
    per = []
    for s in scenes:
        m = motion[max(LAG, s["from"]):s["from"] + s["frames"]]
        per.append(f"{s['id']} {sum(m) / max(1, len(m)):.1f}")
    print("  mean motion per scene (% px): " + ", ".join(per))
    print("  nothing found" if not found else f"  {bad} stretch(es) to fix")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
