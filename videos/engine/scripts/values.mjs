// Read numbers off the screenshots so they are never typed by hand.
// Any value in the content JSON may be written as
//   { "fromScreen": "<callout id>", "pattern": "^\\d+$", "as": "number" | "minutes" | "text", "value": <manual override> }
// or as a total of several such readings: { "sum": [ {"fromScreen": ...}, {"fromScreen": ...} ] }
// The callout rect is OCR-ed on device (macOS Vision, scripts/ocr.swift, languages: `ocrLanguages` of the
// brand); the first line matching `pattern` wins. `as: "minutes"` reads Russian and English units (ч м с / h m s).
// Results are cached in reels/<name>/values.json (committed, so machines without macOS Vision can
// still render) and only re-read when the screenshot or the rect changes.
// Usage: node scripts/values.mjs [--reel <name>]
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, loadBrand, readJson, reelDir, takeReel } from "./timeline.mjs";

export const valueKey = (v) => `${v.fromScreen}|${v.pattern ?? ""}|${v.as ?? "number"}`;

const DEFAULT_PATTERN = { number: "^\\d+([.,]\\d+)?$", minutes: "\\d+\\s*[чмhm]", text: "." };

export function parseValue(line, as) {
  if (as === "text") return line.trim();
  if (as === "minutes") {
    // "1ч 36м" -> 96, "2м 50с" -> 2.83 (seconds are kept as a fraction, sums stay exact)
    const h = /(\d+)\s*[чh]/i.exec(line), m = /(\d+)\s*[мm]/i.exec(line), sec = /(\d+)\s*[сcs](?![а-яa-z])/i.exec(line);
    return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) + (sec ? Math.round((+sec[1] / 60) * 1000) / 1000 : 0);
  }
  return parseFloat(line.replace(/\s/g, "").replace(",", "."));
}

export function findRefs(node, path = "", out = []) {
  if (Array.isArray(node)) node.forEach((v, i) => findRefs(v, `${path}[${i}]`, out));
  else if (node && typeof node === "object") {
    if (typeof node.fromScreen === "string") out.push({ path, ref: node });
    else for (const [k, v] of Object.entries(node)) findRefs(v, path ? `${path}.${k}` : k, out);
  }
  return out;
}

/** -> { values: {key: {value, line, hash}}, report: [{path, key, value, source, error}] } */
export function resolveValues(name) {
  const dir = reelDir(name);
  const content = readJson(resolve(dir, "reel.json"));
  const cachePath = resolve(dir, "values.json");
  const cache = readJson(cachePath, {});
  const values = {}, report = [], shaOf = {};
  const languages = (loadBrand().ocrLanguages ?? ["en-US"]).join(",");
  for (const { path, ref } of findRefs(content.scenes, "scenes")) {
    const key = valueKey(ref), as = ref.as ?? "number";
    if (ref.value !== undefined) {
      report.push({ path, key, value: ref.value, source: "manual override" });
      continue;
    }
    const c = content.callouts[ref.fromScreen];
    if (!c) {
      report.push({ path, key, error: `unknown callout "${ref.fromScreen}"` });
      continue;
    }
    const file = resolve(dir, content.screens[c.screen]);
    shaOf[file] ??= createHash("sha1").update(readFileSync(file)).digest("hex");
    const hash = `${shaOf[file]}:${c.x},${c.y},${c.w},${c.h}`;
    if (values[key]) {
      report.push({ path, key, value: values[key].value, source: "same as above" });
      continue;
    }
    if (cache[key]?.hash === hash) {
      values[key] = cache[key];
      report.push({ path, key, value: cache[key].value, source: `cached, line "${cache[key].line}"` });
      continue;
    }
    let lines = [];
    try {
      lines = execFileSync("swift", [resolve(ROOT, "scripts/ocr.swift"), file, c.x, c.y, c.w, c.h, languages].map(String), { encoding: "utf8" })
        .split("\n").map((l) => l.trim()).filter(Boolean);
    } catch (e) {
      report.push({ path, key, error: `OCR failed (${String(e.message).split("\n")[0]}). Add "value" by hand.` });
      continue;
    }
    // each row = one line of text with alternative readings (tab-separated, best first)
    const re = new RegExp(ref.pattern ?? DEFAULT_PATTERN[as]);
    // durations: OCR likes to read the digit 3 as the letter З and 0 as О next to a unit
    const fix = (l) => (as === "minutes" ? l.replace(/[Зз](?=\s*\d*\s*[чмсhms])/g, "3").replace(/[ОоO](?=\s*[чмсhms](?![а-яa-z]))/g, "0") : l);
    const readings = lines.flatMap((l) => l.split("\t")).map(fix);
    let line, value = NaN;
    if (as === "minutes" && !ref.pattern) {
      // trust only an unambiguous reading: "Nч Mм", "Mм Sс", or "Mм" with no other digits on the line
      const full = /(\d+\s*[чh]\s*)?\d+\s*[мm](\s*\d+\s*[сcs](?![а-яa-z]))?/i;
      line =
        readings.find((l) => /\d+\s*[чh]\s*\d+\s*[мm]/i.test(l)) ??
        readings.find((l) => /^\D*\d+\s*[мm]\s*\d+\s*[сcs]\D*$/i.test(l)) ??
        readings.find((l) => /^\D*\d+\s*[мm]\D*$/i.test(l));
      if (line !== undefined) value = parseValue(full.exec(line)[0], as);
    } else {
      line = readings.find((l) => re.test(l));
      if (line !== undefined) value = parseValue(as === "number" ? re.exec(line)[0] : line, as);
    }
    if (line === undefined || (as !== "text" && !Number.isFinite(value))) {
      report.push({ path, key, error: `no confident reading in ${JSON.stringify(lines)}. Fix "pattern" or add "value".` });
      continue;
    }
    values[key] = { value, line, hash };
    report.push({ path, key, value, source: `read from screen, line "${line}"` });
  }
  writeFileSync(cachePath, JSON.stringify(values, null, 1) + "\n");
  return { values, report };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { report } = resolveValues(takeReel(process.argv.slice(2)));
  for (const r of report) console.log(r.error ? `[!] ${r.path}: ${r.error}` : `${r.path} = ${r.value}  (${r.source})`);
  if (report.some((r) => r.error)) process.exit(1);
}
