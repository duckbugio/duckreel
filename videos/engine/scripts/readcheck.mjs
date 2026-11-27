// Reading-time check: every text the engine draws stays on screen long enough to be read.
// Idea from the Lemo-Opuscar review loop (core/render/readcheck.mjs), rewritten for reel.json.
//
//   node scripts/readcheck.mjs [--reel <name>]      exit 1 if a text is too short
//
// Unspoken text (counter and meter labels, a button's new label, the CTA) needs
//   letters / 15 + 1.5 s   (letters = characters without spaces), at least 1.5 s,
// counted from the word it appears on (`at`, plus `delay` frames) to the end of its scene,
// or to the end of the reel for the CTA. The voice does not read it, so the eye must.
// Captions are read along with the voice: they get a softer check, at most 20 characters
// per second over the time the caption is on screen (warning only).
// Not covered: text inside screenshots and cutouts (it is pixels), and the cover (frame 0
// is a still preview in the feed, its own checks are in `npm run cover`).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { FPS, loadBrand, timeline, takeReel, reelDir } from "./timeline.mjs";

const CPS = 15, PAD = 1.5, MIN = 1.5, CAPTION_CPS = 20, EXIT = 6; // EXIT: frames of the scene exit animation
const name = takeReel(process.argv.slice(2));
const reel = JSON.parse(readFileSync(resolve(reelDir(name), "reel.json"), "utf8"));
const tl = timeline(name);
const brand = loadBrand(); // the CTA falls back to the brand's domain and button (src/shots/CtaShot.tsx)
const end = tl.at(-1).from + tl.at(-1).frames;
const letters = (s) => s.replace(/[\s*]/g, "").length;
const need = (s) => Math.max(MIN, letters(s) / CPS + PAD);

const rows = [];
let bad = 0, warn = 0;
tl.forEach((t, i) => {
  const s = reel.scenes[i];
  const wordFrame = (at) => (at === undefined || at < 0 ? t.from : (t.words[at]?.frame ?? t.from));
  const sceneEnd = t.from + t.frames - EXIT;
  const add = (what, text, at, delay = 0, until = sceneEnd) => {
    if (!text) return;
    const from = wordFrame(at) + (at === undefined || at < 0 ? 0 : delay);
    const got = (until - from) / FPS, n = need(text), ok = got + 1e-6 >= n;
    if (!ok) bad++;
    rows.push(`${ok ? "OK  " : "SHORT"} ${s.id.padEnd(4)} ${what.padEnd(18)} at ${(from / FPS).toFixed(2)}s  ${String(letters(text)).padStart(3)} chars  need ${n.toFixed(2)}s  got ${got.toFixed(2)}s  "${text}"`);
  };
  // the caption: read along with the voice
  const cap = s.caption.replace(/\*/g, ""), shown = t.frames / FPS, cps = letters(cap) / shown;
  if (cps > CAPTION_CPS) { warn++; rows.push(`WARN  ${s.id.padEnd(4)} ${"caption".padEnd(18)} ${cps.toFixed(1)} chars/s over ${shown.toFixed(2)}s (max ${CAPTION_CPS})  "${cap}"`); }
  if (s.counter?.label) add("counter.label", s.counter.label, s.counter.at);
  if (s.meter?.label) add("meter.label", s.meter.label, s.meter.at);
  for (const c of s.callouts ?? []) if (c.after?.label) add(`after ${c.id}`, c.after.label, c.after.at, c.after.delay ?? 0);
  if (s.cta) {
    add("cta.headline", s.cta.headline, s.headlineAt, 0, end);
    add("cta.feature", s.cta.feature, s.featureAt, 0, end);
    add("cta.domain", s.cta.domain ?? brand.domain, s.domainAt, 0, end);
    add("cta.button", s.cta.button ?? brand.cta.button, s.buttonAt, 0, end);
  }
});
console.log(rows.join("\n"));
console.log(`\n${name}: ${bad ? `${bad} text(s) too short` : "every text holds long enough"}${warn ? `, ${warn} fast caption(s)` : ""} (rule: letters/${CPS} + ${PAD} s, min ${MIN} s)`);
process.exit(bad ? 1 : 0);
