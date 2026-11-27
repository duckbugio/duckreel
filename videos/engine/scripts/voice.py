"""Generate voiceover clips + per-word timings for every scene.

Usage: npm run voice                           (all scenes of the default reel)
       npm run voice -- s3 s7                  (only these scenes)
       npm run voice -- --reel inbox           (another reel: videos/reels/inbox/reel.json)

Reads  reels/<name>/reel.json (over series/<id>.json when it names a "series")
Writes reels/<name>/voice/<scene>.mp3 and reels/<name>/voice.json  (both committed: the TTS
       service is remote and not reproducible, and the timings must match the audio)

The voice is the reel's `voice` {name, rate} (or its series'), else the brand's (videos/brand/brand.json); any
edge-tts voice of any language works (`.venv/bin/edge-tts --list-voices`).

A scene's `caption` is what is shown. Words listed in `pronunciations` of the brand (one caption
word to ONE spoken word without spaces, e.g. "CI": "see-eye") are respelled for the voice
automatically; an explicit `say` on the scene overrides that (same number of space-separated
words as the caption). A scene may set its own `rate`. VOICE_PAUSE=<seconds> spaces the requests (default 1; about 12
for a long script, the free service throttles bursts).

Every clip is compressed after synthesis (TTS has a high peak-to-average ratio; a compressed
voice sits steadily above the music). `npm run voice -- --compress` only compresses clips
that are not compressed yet (no new synthesis, the timings stay).
"""
import asyncio, json, os, re, subprocess, sys, time
from pathlib import Path

import edge_tts

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import load_brand, load_reel, reel_dir, take_reel  # noqa: E402


# Seconds between requests. The free speech service throttles: for a long script (30+ clips)
# run with VOICE_PAUSE=12 instead of hammering it with retries.
PAUSE = float(os.environ.get("VOICE_PAUSE", "1"))


def spoken(text: str) -> str:
    return text.replace("*", "")


def pronounce(caption: str, pron: dict) -> str:
    """Swap words the voice cannot read (CI, PR, the product name...) for their spelling from the brand's `pronunciations`.
    Word by word, punctuation kept, so the word count - and the karaoke timing - stays aligned."""
    out = []
    for tok in spoken(caption).split():
        m = re.match(r"^(\W*)(.*?)(\W*)$", tok, re.S)
        head, core, tail = m.groups()
        hit = pron.get(core) or pron.get(core.lower())
        out.append(f"{head}{hit}{tail}" if hit else tok)
    return " ".join(out)


async def synth(text, voice, rate, out: Path):
    com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words, audio = [], bytearray()
    async for chunk in com.stream():
        if chunk["type"] == "audio":
            audio += chunk["data"]
        elif chunk["type"] == "WordBoundary":
            s = chunk["offset"] / 1e7
            words.append({"text": chunk["text"], "start": round(s, 3), "end": round(s + chunk["duration"] / 1e7, 3)})
    if not audio:
        raise RuntimeError("no audio")
    out.write_bytes(audio)
    return words


COMPRESS = "highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2"


def compress(path: Path):
    tmp = path.with_suffix(".tmp.mp3")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(path), "-af", COMPRESS, "-c:a", "libmp3lame", "-q:a", "2", str(tmp)], check=True)
    tmp.replace(path)


def duration(path: Path) -> float:
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))


def align(caption: str, words, dur: float):
    """Give every caption token (split on spaces) a start time."""
    tokens = spoken(caption).split()
    has_letters = [bool(re.search(r"\w", t)) for t in tokens]
    real = [i for i, h in enumerate(has_letters) if h]
    starts = [None] * len(tokens)
    exact = len(words) == len(real)
    if exact:
        for i, w in zip(real, words):
            starts[i] = w["start"]
    else:  # fallback: spread evenly
        for k, i in enumerate(real):
            starts[i] = round(dur * k / max(1, len(real)), 3)
    last = 0.0
    for i in range(len(tokens)):
        if starts[i] is None:
            starts[i] = last
        last = starts[i]
    return starts, exact


def main():
    args = sys.argv[1:]
    name = take_reel(args)
    only_compress = "--compress" in args
    args = [a for a in args if a != "--compress"]
    only = set(args)
    reel = reel_dir(name)
    content = reel / "reel.json"
    timings_path = reel / "voice.json"
    voice_dir = reel / "voice"
    cfg = load_reel(name)
    voice_dir.mkdir(parents=True, exist_ok=True)
    timings = json.loads(timings_path.read_text()) if timings_path.exists() else {}
    ids = {sc["id"] for sc in cfg["scenes"]}
    timings = {k: v for k, v in timings.items() if k in ids}
    brand = load_brand()
    pron = brand.get("pronunciations") or {}
    voice = cfg.get("voice") or brand["voice"]
    for sc in cfg["scenes"]:
        if only and sc["id"] not in only:
            continue
        out = voice_dir / f"{sc['id']}.mp3"
        if only_compress:
            if sc["id"] in timings and not timings[sc["id"]].get("compressed") and out.exists():
                compress(out); timings[sc["id"]]["compressed"] = True; print(f"{sc['id']}: compressed")
            continue
        text = spoken(sc["say"]) if sc.get("say") else pronounce(sc["caption"], pron)
        for attempt in range(12):  # the free service sometimes returns nothing; back off a little more each time
            try:
                words = asyncio.run(synth(text, voice["name"], sc.get("rate", voice.get("rate", "+0%")), out))
                break
            except Exception as e:
                print(f"  {sc['id']}: retry ({e})")
                time.sleep(max(PAUSE, 3 + 2 * attempt))
        else:
            sys.exit(f"voice failed for {sc['id']}")
        time.sleep(PAUSE)  # the service throttles bursts
        compress(out)
        dur = duration(out)
        starts, exact = align(sc["caption"], words, dur)
        end = words[-1]["end"] if words else dur
        timings[sc["id"]] = {"duration": round(dur, 3), "end": round(min(end, dur), 3),
                             "caption": sc["caption"], "spoken": text, "starts": starts, "compressed": True}
        flag = "" if exact else "  [!] word count mismatch, timings spread evenly"
        print(f"{sc['id']}: speech {end:.2f}s / file {dur:.2f}s  {text}{flag}")
        # save after every scene: a later failure of the remote service must not lose finished clips
        timings_path.write_text(json.dumps({x["id"]: timings[x["id"]] for x in cfg["scenes"] if x["id"] in timings}, ensure_ascii=False, indent=1))
    ordered = {sc["id"]: timings[sc["id"]] for sc in cfg["scenes"] if sc["id"] in timings}
    timings_path.write_text(json.dumps(ordered, ensure_ascii=False, indent=1))
    total = sum(v["end"] for v in ordered.values())
    print(f"speech total: {total:.1f}s over {len(ordered)} scenes")


if __name__ == "__main__":
    main()
