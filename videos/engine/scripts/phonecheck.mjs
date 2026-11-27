// Is the phone body always there? Renders the reel twice at low resolution with the body painted in
// two flat colours; the difference of the two renders is exactly the part of the body the camera sees.
// Its area per frame must change smoothly: a body that switches on or off between two frames (a
// flattened 3D context, a conditional render) fails the check.
// Usage: npm run phonecheck [-- --reel <name>]   -> exit 1 on a jump; table in videos/out/phonecheck/<name>.txt
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { FPS, OUT, ROOT, readJson, reelDir, takeReel, timeline } from "./timeline.mjs";

const argv = process.argv.slice(2);
const name = takeReel(argv);
const reuse = argv.includes("--reuse"); // measure the renders of the last run again
const content = readJson(resolve(reelDir(name), "reel.json"));
const dir = resolve(OUT, "phonecheck");
mkdirSync(dir, { recursive: true });
execFileSync("node", ["scripts/validate.mjs", "--reel", name], { cwd: ROOT, stdio: "ignore" });

const SCALE = 0.25;
const file = (c) => resolve(dir, `${name}-${c}.mp4`);
if (!reuse)
  for (const [c, colour] of [["a", "#000000"], ["b", "#ffffff"]])
    execFileSync("npx", ["remotion", "render", "src/index.ts", content.composition, file(c), "--muted", `--scale=${SCALE}`, "--crf=4", "--image-format=png", "--log=error", `--props=${JSON.stringify({ qaBody: colour })}`], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });

// mean brightness of the difference per frame ~ visible body area. Linear, so blur and dimming scale it
// smoothly; differences under 8 levels are encoder noise
const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file("a")], { encoding: "utf8" });
const [fw, fh] = probe.stdout.trim().split(",").map(Number);
const ff = spawnSync("ffmpeg", ["-v", "error", "-i", file("a"), "-i", file("b"), "-filter_complex", "[0:v]format=gray[a];[1:v]format=gray[b];[a][b]blend=all_mode=difference", "-f", "rawvideo", "-pix_fmt", "gray", "-"], { maxBuffer: 1 << 30 });
const area = [];
for (let o = 0; o + fw * fh <= ff.stdout.length; o += fw * fh) {
  let sum = 0;
  for (let i = o; i < o + fw * fh; i++) if (ff.stdout[i] > 8) sum += ff.stdout[i];
  area.push((sum / (fw * fh * 255)) * 100); // % of the frame
}
if (!area.length) {
  console.error("phonecheck: no frames measured", ff.stderr);
  process.exit(2);
}
const tl = timeline(name);
const sceneOf = (f) => tl.find((s) => f >= s.from && f < s.from + s.frames) ?? tl[tl.length - 1];
const peak = Math.max(...area);
const FLOOR = 0.03; // % of the frame: below this the body is edge-on or off screen
const problems = [];
const rows = [];
for (let f = 0; f < area.length; f++) {
  const s = sceneOf(f);
  rows.push(`${String(f).padStart(5)}  ${(f / FPS).toFixed(2).padStart(6)}s  ${s.id.padEnd(5)} ${area[f].toFixed(3)}`);
  if (f === 0) continue;
  const [lo, hi] = [Math.min(area[f], area[f - 1]), Math.max(area[f], area[f - 1])];
  // the visible body may grow or shrink with the camera (a whip triples it in a frame), never appear or vanish within one frame
  if (hi > Math.max(FLOOR * 2, peak * 0.12) && lo < hi * 0.25) problems.push({ f, s, from: area[f - 1], to: area[f] });
}
writeFileSync(resolve(dir, `${name}.txt`), "frame    time  scene body %\n" + rows.join("\n") + "\n");
const withPhone = tl.filter((s) => area.slice(s.from, s.from + s.frames).some((a) => a > FLOOR));
const flat = withPhone.filter((s) => {
  const a = area.slice(s.from, s.from + s.frames);
  return a.filter((x) => x <= FLOOR).length > a.length * 0.5;
});
console.log(`${name}: ${area.length} frames, the phone body is seen in ${withPhone.length} scene(s) (${withPhone.map((s) => s.id).join(", ") || "none"}), peak ${peak.toFixed(2)}% of the frame`);
for (const s of flat) console.log(`  note   ${s.id}: the body is edge-on or hidden for more than half of the scene. Fine for a straight-on phone, look at the sheet`);
for (const p of problems) console.log(`  JUMP   frame ${p.f} (${(p.f / FPS).toFixed(2)}s, ${p.s.id}): visible body ${p.from.toFixed(2)}% -> ${p.to.toFixed(2)}% of the frame in one frame`);
console.log(problems.length ? `  ${problems.length} jump(s): the body switches instead of moving. Table: videos/out/phonecheck/${name}.txt` : `  the body follows the camera without jumps. Table: videos/out/phonecheck/${name}.txt`);
process.exit(problems.length ? 1 : 0);
