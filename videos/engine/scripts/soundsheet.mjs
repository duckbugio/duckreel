// The sound sheet: the agent cannot hear, so print what the mix will do, scene by scene.
//   node scripts/soundsheet.mjs [--reel <name>]
// For every cue: time, scene, name (with its family: in key / scattered), volume after ducking, whether it was
// moved off the onset of a marked word; the music state (ducked / open / hush); the hushes; the J/L-cuts
// (a cue starting before its scene's first frame, or ringing past its scene's last frame).
// It uses the engine's own sound plan (src/lib/sound.ts), bundled on the fly with esbuild.
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { OUT, ROOT, takeReel } from "./timeline.mjs";

const name = takeReel(process.argv.slice(2));
mkdirSync(OUT, { recursive: true });
const file = resolve(OUT, "soundsheet.bundle.mjs");
await build({
  stdin: {
    contents: `export { REELS } from "./src/generated/reels"; export * from "./src/lib/sound";`,
    resolveDir: ROOT, loader: "ts",
  },
  bundle: true, platform: "node", format: "esm", outfile: file, jsx: "automatic", logLevel: "error",
  loader: { ".png": "empty", ".wav": "empty", ".mp3": "empty" },
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
});
const S = await import(pathToFileURL(file).href);
const t = S.REELS.find((r) => r.name === name);
if (!t) { console.error(`No reel "${name}" in src/generated/reels.ts (run npm run validate)`); process.exit(2); }

// sound lengths (frames) to find L-cuts: read the wav headers
import { readFileSync } from "node:fs";
const len = {};
const frames = (n) => {
  if (len[n] !== undefined) return len[n];
  try { const b = readFileSync(resolve(ROOT, "public/shared/sfx", `${n}.wav`)); len[n] = Math.round(((b.length - 44) / (b.readUInt32LE(28))) * 30); } catch { len[n] = 0; }
  return len[n];
};
const sec = (f) => (f / 30).toFixed(2).padStart(6);
const music = S.musicEnvelope(t);
const hs = S.hushes(t);
const cues = S.plan(t);
let j = 0, l = 0;
console.log(`${name}: ${cues.length} cues, ${hs.length} hush(es), sfxVolume ${t.content.sfxVolume}, music ${t.content.music ?? "none"}`);
for (const s of t.scenes) {
  const m = music(s.from + Math.round((s.voiceFrom + s.speechEnd) / 2)), open = music(s.from + s.frames - 2);
  console.log(`\n${s.id}  ${sec(s.from)}s  «${s.caption.replace(/\*/g, "")}»   music under voice ${m.toFixed(2)}, in the gap ${open.toFixed(2)}${s.breath ? "   [breath]" : ""}`);
  for (const h of hs.filter((h) => h.scene === s.id)) console.log(`   hush ${sec(h.from)}–${sec(h.to)}s  music → room${h.sfx ? ", effects cut too" : ""}`);
  for (const c of cues.filter((c) => c.scene === s.id)) {
    const end = c.frame + frames(c.name);
    const jc = c.frame < s.from ? "  J-cut" : "";
    const lc = end > s.from + s.frames + 3 ? "  L-cut" : "";
    if (jc) j++; if (lc) l++;
    const vol = (c.volume ?? 1) * c.duck;
    console.log(`   ${sec(c.frame)}s  ${c.name.padEnd(9)} vol ${vol.toFixed(2)}${c.duck < 1 ? (c.duck === 0 ? " (cut by hush)" : " (ducked under voice)") : ""}${c.family ? `  [${c.family}]` : ""}${c.moved ? `  moved ${c.moved} f off a marked word` : ""}${jc}${lc}`);
  }
}
console.log(`\nsound-carried cuts: ${j} J-cut(s), ${l} L-cut(s)${j + l < 2 ? "  ⚠ fewer than two: see Sound in references/motion.md" : ""}`);
