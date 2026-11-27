"""Where things live. Mirror of scripts/timeline.mjs (paths + --reel parsing).

videos/
  engine/            this project: code, generated public/ and src/generated/
  brand/             the project's brand: brand.json, logo
  series/<id>.json   defaults shared by the episodes of a series
  reels/<name>/      one reel: reel.json, screens/, voice/, voice.json, values.json, final mp4
  out/               scratch: QA sheets, cutout previews, grids (not committed)
"""
import json, os
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
# the project folder (brand/, reels/, out/): the engine's parent, or DUCKREEL_PROJECT when the engine lives elsewhere
VIDEOS = Path(os.environ["DUCKREEL_PROJECT"]).resolve() if os.environ.get("DUCKREEL_PROJECT") else ENGINE.parent
REELS = VIDEOS / "reels"
PUBLIC = ENGINE / "public"  # generated: what Remotion serves
GENERATED = ENGINE / "src" / "generated"  # generated: registry + cutout manifests
OUT = VIDEOS / "out"
BRAND_FILE = VIDEOS / "brand" / "brand.json"
SERIES = VIDEOS / "series"


def _merge(base: dict, over: dict) -> dict:
    out = dict(base)
    for k, v in (over or {}).items():
        out[k] = _merge(base[k], v) if isinstance(v, dict) and isinstance(base.get(k), dict) else v
    return out


def load_brand() -> dict:
    """The project's brand: videos/brand/brand.json over engine/brand.defaults.json. Mirror of loadBrand() in timeline.mjs."""
    brand = json.loads((ENGINE / "brand.defaults.json").read_text())
    if BRAND_FILE.exists():
        brand = _merge(brand, json.loads(BRAND_FILE.read_text()))
    return brand


def default_reel() -> str:
    """The reel used without `--reel`: "defaultReel" of the brand, else the only reel there is."""
    named = load_brand().get("defaultReel")
    if named:
        return named
    reels = sorted(d.name for d in REELS.iterdir() if (d / "reel.json").exists()) if REELS.exists() else []
    if len(reels) == 1:
        return reels[0]
    raise SystemExit(f"Which reel? Pass --reel <name> ({', '.join(reels)}) or set \"defaultReel\" in videos/brand/brand.json"
                     if reels else "No reels yet: create videos/reels/<name>/reel.json")


def take_reel(args: list) -> str:
    """Remove `--reel <name>` from args and return the name (default: see default_reel)."""
    if "--reel" in args:
        i = args.index("--reel")
        name = args[i + 1]
        del args[i:i + 2]
        return name
    return default_reel()


def load_reel(name: str) -> dict:
    """reel.json with the defaults of its series (videos/series/<id>.json) underneath. Mirror of readReel() in timeline.mjs."""
    reel = json.loads((reel_dir(name) / "reel.json").read_text())
    if reel.get("series"):
        f = SERIES / f"{reel['series']}.json"
        if not f.exists():
            raise SystemExit(f"No series '{reel['series']}': {f} not found")
        return {**json.loads(f.read_text()), **reel}
    return reel


def reel_dir(name: str) -> Path:
    d = REELS / name
    if not (d / "reel.json").exists():
        raise SystemExit(f"No reel '{name}': {d / 'reel.json'} not found")
    return d
