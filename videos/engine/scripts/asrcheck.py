"""Speech check: Whisper listens to the voice clips (and the finished reel) and compares with the script.

Usage: npm run asrcheck [-- --reel <name>]            every clip of the reel vs voice.json "spoken"
       npm run asrcheck -- --mix [<file.mp4>]         also the finished reel, scene by scene
                                                      (default: reels/<name>/<output>.mp4)

Needs requirements-asr.txt (faster-whisper; the "small" model, about 480 MB, downloads on first run;
`asr.model` of the brand picks another size).
Idea from the Lemo-Opuscar review loop (core/tts/asr_check.py), rewritten for our files.

Whisper listens in the reel's language: `language` of reel.json, else of videos/brand/brand.json.
A line passes when the transcript is similar enough to the text (>= 0.85 after normalising case,
punctuation and, for Russian, ё and digits).
Russian only: every number must also be heard as the same number (digits are spelled out and
compared by stem). A number heard differently is the error that matters most in a promo, so it
fails the line on its own. For other languages there are no number words here, so the check is
plain similarity and numbers are yours to listen to; the summary line says which mode ran.
Whisper cannot check stress or intonation: the owner still listens to those.
Exit 0 all pass, 1 some lines differ, 2 the check could not run.
"""
import difflib, json, re, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import ENGINE as ROOT, load_brand, reel_dir, take_reel  # noqa: E402

THRESHOLD = 0.85
ONES = "ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать".split()
TENS = "_ _ двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто".split()
HUNDREDS = "_ сто двести триста четыреста пятьсот шестьсот семьсот восемьсот девятьсот".split()


def num_words(n: int) -> str:
    """0..999999 → Russian cardinal (nominative); enough for promo numbers."""
    if n < 20: return ONES[n]
    out = []
    if n >= 1000:
        k, n = divmod(n, 1000)
        kw = num_words(k).split()
        if kw[-1] == "один": kw[-1] = "одна"
        if kw[-1] == "два": kw[-1] = "две"
        tail = k % 100
        word = "тысяч" if 10 < tail < 20 else {1: "тысяча", 2: "тысячи", 3: "тысячи", 4: "тысячи"}.get(k % 10, "тысяч")
        out += kw + [word]
        if n == 0: return " ".join(out)
    if n >= 100: out.append(HUNDREDS[n // 100]); n %= 100
    if n >= 20: out.append(TENS[n // 10]); n %= 10
    if n or not out: out.append(ONES[n])
    return " ".join(out)


# Whisper writes some product words in Latin while the script spells them for the voice: read them the
# way the script does. Filled in main() from the brand: its `pronunciations` plus `asr.aliases`.
LATIN: dict = {}
LANG = "ru"


def aliases(brand: dict) -> dict:
    out = {k.lower(): v.lower().replace("-", " ").replace("ё", "е") for k, v in (brand.get("pronunciations") or {}).items() if re.fullmatch(r"[A-Za-z]+", k)}
    out.update({k.lower(): v.lower().replace("ё", "е") for k, v in ((brand.get("asr") or {}).get("aliases") or {}).items()})
    return out

NUMBER_STEMS = sorted({w[:4] for w in ONES + TENS[2:] + HUNDREDS[1:] + ["тысяч"]}, key=len, reverse=True)


def norm(s: str) -> list[str]:
    s = s.lower().replace("*", "")
    if LANG == "ru":
        s = s.replace("ё", "е")
        s = re.sub(r"(\d)[\s ](\d{3})\b", r"\1\2", s)               # 1 000 → 1000
        s = re.sub(r"\d+", lambda m: " " + num_words(int(m.group())) + " ", s)
    s = re.sub(r"[a-z]+", lambda m: " " + LATIN.get(m.group(), m.group()) + " ", s)
    return re.sub(r"[^\w\s]|_", " ", s).split()


def numbers(words: list[str]) -> list[str]:
    """Number words by stem (пятнадцать / пятнадцати both → «пятн»), so a case ending does not fail a line."""
    return [w[:4] for w in words if any(w.startswith(st) for st in NUMBER_STEMS) and len(w) > 2]


def compare(want: str, got: str):
    a, b = norm(want), norm(got)
    sim = difflib.SequenceMatcher(None, " ".join(a), " ".join(b)).ratio()
    na, nb = (numbers(a), numbers(b)) if LANG == "ru" else ([], [])  # number words are Russian only
    ok = sim >= THRESHOLD and na == nb
    why = "" if ok else ("numbers " + " ".join(na) + " ≠ " + " ".join(nb) if na != nb else f"similarity {sim:.2f}")
    return ok, sim, why


def main():
    args = sys.argv[1:]
    name = take_reel(args)
    mix = "--mix" in args
    rest = [a for a in args if a != "--mix"]
    reel = reel_dir(name)
    cfg = json.loads((reel / "reel.json").read_text())
    voice = json.loads((reel / "voice.json").read_text())
    brand = load_brand()
    global LANG, LATIN
    LANG = (cfg.get("language") or brand.get("language") or "en").split("-")[0].lower()
    LATIN = aliases(brand)
    try:
        from faster_whisper import WhisperModel
        model = WhisperModel((brand.get("asr") or {}).get("model") or "small", device="cpu", compute_type="int8")
    except Exception as e:  # noqa: BLE001
        print(f"asrcheck: Whisper is not available ({e}). Install: .venv/bin/pip install -r requirements-asr.txt", file=sys.stderr)
        sys.exit(2)
    hear = lambda path: " ".join(seg.text for seg in model.transcribe(str(path), language=LANG, beam_size=5, vad_filter=False)[0]).strip()
    bad = 0
    print("clips")
    for sc in cfg["scenes"]:
        v = voice.get(sc["id"]); path = reel / "voice" / f"{sc['id']}.mp3"
        if not v or not path.exists(): print(f"  MISS {sc['id']}"); bad += 1; continue
        ok, sim, why = compare(v["spoken"], hear(path)); bad += not ok
        print(f"  {'OK  ' if ok else 'DIFF'} {sc['id']:<4} {sim:.2f}  {v['spoken']}" + ("" if ok else f"\n       heard: {hear(path)}   ({why})"))
    if mix:
        video = Path(rest[0]) if rest else reel / f"{cfg['output']}.mp4"
        times = {}
        for line in subprocess.check_output(["node", str(ROOT / "scripts/timeline.mjs"), "--reel", name], text=True).split("\n"):
            if line.strip(): i, a, d = line.split(); times[i] = (float(a), float(a) + float(d))
        segs, _ = model.transcribe(str(video), language=LANG, beam_size=5, word_timestamps=True)
        words = [(w.start, w.word) for s in segs for w in (s.words or [])]
        print(f"mix  {video.name}")
        for k, sc in enumerate(cfg["scenes"]):
            a, b = times[sc["id"]]
            a -= 1.0 if k == 0 else 0.15  # Whisper puts the first word of a file early (it pads it with the silence before)
            got = " ".join(t for st, t in words if a <= st < b - 0.1)
            ok, sim, why = compare(voice[sc["id"]]["spoken"], got); bad += not ok
            print(f"  {'OK  ' if ok else 'DIFF'} {sc['id']:<4} {sim:.2f}  " + (voice[sc['id']]['spoken'] if ok else f"heard: {got}   ({why})"))
    print(f"\n{name}: {'every line heard as written' if not bad else f'{bad} line(s) differ'} (language {LANG}, threshold {THRESHOLD}, {'numbers must match' if LANG == 'ru' else 'similarity only: the number check is Russian only'})")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
