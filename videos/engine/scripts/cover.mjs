// The cover: frame 0 of the video, also saved as a picture for platforms that take a separate cover.
// Usage: npm run cover [-- --reel <name>]              -> videos/reels/<name>/<output>-cover.png (1080x1920)
//        npm run cover -- --reel <name> --variants     -> every "coverVariants" entry of reel.json into
//                                                         videos/out/cover-variants/<name>/ with _compare.png
// Checks (exit 1): frame 0 is not empty; the kicker, the headline and the sub-line are inside the centre
// square that survives a 1:1 crop; the headline is at least 92 px (about 18 px on a 210 px thumbnail).
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { OUT, ROOT, readJson, reelDir, takeReel } from "./timeline.mjs";

const argv = process.argv.slice(2);
const name = takeReel(argv);
const content = readJson(resolve(reelDir(name), "reel.json"));
const variants = argv.includes("--variants");
execFileSync("node", ["scripts/validate.mjs", "--reel", name], { cwd: ROOT, stdio: "ignore" });

const still = (file, cover) => {
  const props = { qa: "cover", ...(cover ? { cover } : {}) };
  const r = spawnSync("npx", ["remotion", "still", "src/index.ts", content.composition, file, "--frame=0", "--log=error", `--props=${JSON.stringify(props)}`], { cwd: ROOT, encoding: "utf8" });
  const fit = /QA-COVER \[(.*?)\]/.exec(`${r.stdout}${r.stderr}`);
  if (fit) return [`outside the centre square or too small: ${fit[1]}`];
  if (r.status !== 0) return [`render failed: ${(r.stderr || r.stdout).trim().split("\n").slice(-2).join(" ")}`];
  // not empty: the picture must differ from plain paper. 54x96 gray, standard deviation of the pixels
  const raw = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "scale=54:96,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 }).stdout;
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  const sd = Math.sqrt(raw.reduce((a, b) => a + (b - mean) ** 2, 0) / raw.length);
  return sd < 12 ? [`frame 0 looks empty (contrast ${sd.toFixed(1)}, need 12 or more)`] : [];
};

let failed = 0;
const report = (label, file, problems) => {
  console.log(`${problems.length ? "  FAIL  " : "  ok    "}${label}  ${file.replace(resolve(ROOT, "..") + "/", "videos/")}`);
  for (const p of problems) console.log(`          ${p}`);
  failed += problems.length;
};

if (!variants) {
  if (!content.cover) {
    console.error(`${name}: no "cover" in reel.json (or its series). Frame 0 is whatever the first scene shows`);
    process.exit(1);
  }
  const file = resolve(reelDir(name), `${content.output}-cover.png`);
  report("cover", file, still(file));
} else {
  const dir = resolve(OUT, "cover-variants", name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const list = Object.entries(content.coverVariants ?? {});
  if (!list.length) {
    console.error(`${name}: no "coverVariants" in reel.json`);
    process.exit(1);
  }
  const files = [];
  for (const [id, cover] of list) {
    const file = resolve(dir, `${id}.png`);
    report(id, file, still(file, cover));
    files.push([id, file]);
  }
  // compare: full frame, the centred 1:1 crop, and a 210 px thumbnail of each
  const py = resolve(ROOT, ".venv/bin/python");
  execFileSync(py, ["scripts/cover_compare.py", resolve(dir, "_compare.png"), ...files.flat()], { cwd: ROOT, stdio: "inherit" });
}
process.exit(failed ? 1 : 0);
