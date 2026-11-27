// Fit check for explainer pictures: renders the settled frame of every explainer scene in QA mode.
// The Stage component then measures the DOM and fails when something visible leaves the 64 px safe
// area or a text is clipped by its container. The stills stay in videos/out/fit/<reel>/ as a gallery.
// Usage: npm run fit [-- --reel <name>]     exit 1 if anything overflows
import { spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { OUT, ROOT, readReel, takeReel, timeline } from "./timeline.mjs";

const EXPLAIN = ["tiles", "flow", "steps", "split", "rank", "chat", "card"]; // shots built on <Stage>
const name = takeReel(process.argv.slice(2));
const reel = readReel(name);
const shotOf = Object.fromEntries(reel.scenes.map((s) => [s.id, s.shot]));
const jobs = timeline(name)
  .filter((s) => EXPLAIN.includes(shotOf[s.id]))
  .map((s) => ({ id: s.id, frame: s.from + s.frames - 2 }));
if (!jobs.length) {
  console.log(`${name}: no explainer scenes, nothing to check`);
  process.exit(0);
}
const dir = resolve(OUT, "fit", name);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

const run = (job) =>
  new Promise((done) => {
    const p = spawn("npx", ["remotion", "still", "src/index.ts", reel.composition, resolve(dir, `${job.id}.png`), `--frame=${job.frame}`, "--scale=0.5", "--props={\"qa\":true}", "--log=error"], { cwd: ROOT });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => {
      const m = /QA-FIT (\[.*\])/.exec(out);
      let problems = [];
      if (m) {
        try {
          problems = JSON.parse(m[1]);
        } catch {
          problems = [m[1]];
        }
      } else if (code !== 0) problems = [`render failed: ${out.trim().split("\n").filter((l) => !l.includes("webpack")).pop()}`];
      done({ ...job, problems });
    });
  });

const results = [];
const queue = [...jobs];
await Promise.all(
  Array.from({ length: 5 }, async () => {
    while (queue.length) results.push(await run(queue.shift()));
  }),
);
results.sort((a, b) => a.frame - b.frame);
let bad = 0;
for (const r of results)
  for (const p of r.problems) {
    bad++;
    console.log(`  ${r.id} (frame ${r.frame}): ${p}`);
  }
console.log(`${name}: ${jobs.length} explainer scenes checked, ${bad} problem(s). Stills: ${dir}/`);
process.exit(bad ? 1 : 0);
