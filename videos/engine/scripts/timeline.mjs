// Scene timing for the scripts. MUST mirror src/timeline.ts (LEAD_FIRST, LEAD, GAP, FPS).
// Also the one place where the scripts learn the layout:
//   videos/engine (this project) · videos/brand (the project's brand) · videos/series/<id>.json (a series)
//   · videos/reels/<name> (one reel) · videos/out (scratch)
// CLI: node scripts/timeline.mjs [--reel <name>]  ->  "<id> <startSec> <durSec>" per scene
//      node scripts/timeline.mjs --default-reel   ->  the reel used when --reel is not given
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), ".."); // videos/engine
// the project folder (brand/, reels/, out/): the engine's parent, or DUCKREEL_PROJECT when the engine lives elsewhere
export const VIDEOS = process.env.DUCKREEL_PROJECT ? resolve(process.env.DUCKREEL_PROJECT) : resolve(ROOT, "..");
export const PUBLIC = resolve(ROOT, "public"); // generated: what Remotion serves
export const GENERATED = resolve(ROOT, "src/generated"); // generated: registry + cutout manifests
export const OUT = resolve(VIDEOS, "out");
export const BRAND_DIR = resolve(VIDEOS, "brand"); // brand.json, the logo and other brand assets
export const BRAND_FILE = resolve(BRAND_DIR, "brand.json");
export const SERIES_DIR = resolve(VIDEOS, "series"); // <series>.json: defaults shared by the episodes of a series

const merge = (base, over) => {
  const out = { ...base };
  for (const [k, v] of Object.entries(over ?? {})) {
    const both = v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object" && !Array.isArray(base[k]);
    out[k] = both ? merge(base[k], v) : v;
  }
  return out;
};

/**
 * The project's brand: videos/brand/brand.json over engine/brand.defaults.json (colours, font, logo,
 * domain, voice, language, pronunciations...). Mirror: load_brand() in scripts/paths.py.
 */
export const loadBrand = () => {
  const defaults = JSON.parse(readFileSync(resolve(ROOT, "brand.defaults.json"), "utf8"));
  if (!existsSync(BRAND_FILE)) return defaults;
  try {
    return merge(defaults, JSON.parse(readFileSync(BRAND_FILE, "utf8")));
  } catch (e) {
    console.error(`videos/brand/brand.json is not valid JSON: ${e.message}`);
    process.exit(2);
  }
};

export const listReels = () =>
  readdirSync(resolve(VIDEOS, "reels"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(resolve(VIDEOS, "reels", d.name, "reel.json")))
    .map((d) => d.name)
    .sort();

/** The reel used without `--reel`: "defaultReel" of the brand, else the only reel there is. */
export const defaultReel = () => {
  const named = loadBrand().defaultReel;
  if (named) return named;
  const reels = existsSync(resolve(VIDEOS, "reels")) ? listReels() : [];
  if (reels.length === 1) return reels[0];
  console.error(reels.length ? `Which reel? Pass --reel <name> (${reels.join(", ")}) or set "defaultReel" in videos/brand/brand.json` : "No reels yet: create videos/reels/<name>/reel.json");
  process.exit(2);
};

/** Removes `--reel <name>` from an argv array and returns the name. */
export const takeReel = (argv) => {
  const i = argv.indexOf("--reel");
  if (i < 0) return defaultReel();
  const [, name] = argv.splice(i, 2);
  return name;
};

export const reelDir = (name) => {
  const dir = resolve(VIDEOS, "reels", name);
  if (!existsSync(resolve(dir, "reel.json"))) {
    console.error(`No reel "${name}": ${resolve(dir, "reel.json")} not found`);
    process.exit(2);
  }
  return dir;
};
export const FPS = 30;
const LEAD_FIRST = 0.3, LEAD = 0.04, GAP = 0.16;

export const readJson = (p, fallback) => {
  try {
    return JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
  } catch (e) {
    if (fallback !== undefined) return fallback;
    throw e;
  }
};

export const words = (caption) => caption.replace(/\*/g, "").split(/\s+/).filter(Boolean);

/** The config of a series: videos/series/<id>.json. */
export const readSeries = (id) => {
  const file = resolve(SERIES_DIR, `${id}.json`);
  if (!existsSync(file)) {
    console.error(`No series "${id}": ${file} not found`);
    process.exit(2);
  }
  return readJson(file);
};

/** reel.json with the defaults of its series (videos/series/<id>.json) underneath. Mirror: load_reel() in scripts/paths.py. */
export const readReel = (name) => {
  const reel = readJson(resolve(reelDir(name), "reel.json"));
  return reel.series ? { ...readSeries(reel.series), ...reel } : reel;
};

/** Frames the cover stands before the first scene (mirrors coverFrames in src/timeline.ts). */
export const coverFrames = (c) => (c.cover ? Math.round((c.cover.hold ?? 0.5) * FPS) : 0);

/** [{id, caption, from, frames, words: [{text, frame}]}] in absolute frames */
export function timeline(name) {
  const dir = reelDir(name);
  const content = readReel(name);
  const voice = readJson(resolve(dir, "voice.json"), {});
  let t = coverFrames(content);
  return content.scenes.map((s, i) => {
    const v = voice[s.id] ?? { end: 1.5, starts: [] };
    const lead = i === 0 ? LEAD_FIRST : LEAD;
    const frames = Math.ceil((lead + v.end + GAP + (s.hold ?? 0)) * FPS);
    const voiceFrom = Math.round(lead * FPS);
    const ws = words(s.caption).map((text, k) => ({ text, frame: t + voiceFrom + Math.round((v.starts[k] ?? 0) * FPS) }));
    const out = { id: s.id, caption: s.caption, from: t, frames, speechEnd: t + voiceFrom + Math.round(v.end * FPS), words: ws };
    t += frames;
    return out;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--default-reel")) {
    console.log(defaultReel());
    process.exit(0);
  }
  for (const s of timeline(takeReel(process.argv.slice(2))))
    console.log(s.id, (s.from / FPS).toFixed(3), (s.frames / FPS).toFixed(3));
}
