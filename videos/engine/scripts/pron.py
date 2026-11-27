"""Make short test clips so a person can hear how the voice reads a word, before a reel depends on it.

Usage: npm run pron -- "вариант один" "вариант два" ...        (uses the voice of the default reel)
       npm run pron -- --reel rag "превращают в числа" "превращают в набор чисел"
       (without --reel: the default reel of the brand, or the only reel there is)

Writes videos/out/pron/NN-<slug>.mp3 (scratch, not committed) and prints the list.
The engine cannot hear: stress marks and respellings are guesses until someone listens, so the
robust fix is to rephrase until the problem form does not occur.
"""
import asyncio, re, sys, time
from pathlib import Path

import edge_tts

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import OUT, load_brand, load_reel, take_reel  # noqa: E402


async def synth(text, voice, rate, out: Path):
    data = bytearray()
    async for chunk in edge_tts.Communicate(text, voice, rate=rate).stream():
        if chunk["type"] == "audio":
            data += chunk["data"]
    if not data:
        raise RuntimeError("no audio")
    out.write_bytes(data)


def main():
    args = sys.argv[1:]
    cfg = load_reel(take_reel(args))
    voice = cfg.get("voice") or load_brand()["voice"]  # the reel's (or its series') voice, else the brand's
    out = OUT / "pron"
    out.mkdir(parents=True, exist_ok=True)
    for n, text in enumerate(args, 1):
        slug = re.sub(r"[^\w]+", "-", text.lower(), flags=re.U).strip("-")[:40]
        path = out / f"{n:02d}-{slug}.mp3"
        for attempt in range(10):
            try:
                asyncio.run(synth(text, voice["name"], voice.get("rate", "+0%"), path))
                print(f"{path.name}  «{text}»")
                break
            except Exception:
                time.sleep(6 + 2 * attempt)
        else:
            print(f"FAILED  «{text}»")
        time.sleep(4)


if __name__ == "__main__":
    main()
