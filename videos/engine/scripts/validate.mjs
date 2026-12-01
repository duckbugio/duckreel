// Check a reel's JSON before rendering. Errors stop the render, warnings do not.
// Also prepares the generated files the video needs: cutouts and values read from the screen.
// Usage: npm run validate [-- --reel <name>]
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { BRAND_DIR, FPS, GENERATED, PUBLIC, ROOT, VIDEOS, loadBrand, readJson, readReel, reelDir, takeReel, timeline, words } from "./timeline.mjs";
import { FONT_WEIGHTS, fontModule, prepare } from "./prepare.mjs";
import { findRefs, resolveValues, valueKey } from "./values.mjs";

const name = takeReel(process.argv.slice(2));
const dir = reelDir(name);
prepare(); // registry of reels, shared assets and voice clips into engine/public
const W = 1080, H = 1920, CAPTION_BOTTOM = 330, UI_ZONE = 320;
const SHOTS = ["swarm", "deck", "phone", "versus", "outro", "cta", "sting", "tiles", "steps", "flow", "split", "rank", "chat", "card", "poster"]; // keep in sync with src/shots/index.ts
const TRANSITIONS = ["cut", "push-up", "push-left", "zoom", "flip", "wipe", "expand"];
const isWordKey = (k) => /^(at|when|until)$|At$/.test(k); // every beat field is a word index
const ID_KEYS = ["id", "focus", "from"]; // fields that name a callout
const ID_LISTS = ["items", "cards"];

const errors = [], warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

const content = readReel(name); // reel.json over its series (videos/series/<id>.json)
content.screens ??= {};
content.callouts ??= {};
const explainer = content.layout === "explainer";
if (content.layout && !["promo", "explainer"].includes(content.layout)) err("layout", `"${content.layout}" is not a layout. Known: promo, explainer`);
// keep in sync with TILE_STYLES and the OBJECT drawings in src/components/Glyph.tsx
const TILE_STYLES = ["icon", "object"];
const OBJECT_ICONS = ["doc", "chunk", "db", "model", "question", "chat", "numbers", "book", "shield", "search", "target", "scissors", "site", "bot"];
if (content.tileStyle && !TILE_STYLES.includes(content.tileStyle)) err("tileStyle", `"${content.tileStyle}" is not a tile style. Known: ${TILE_STYLES.join(", ")}`);
if (content.tileStyle === "object") {
  const tiles = new Set();
  for (const s of content.scenes ?? []) {
    for (const t of [...(s.tiles ?? []), ...(s.nodes ?? [])]) if (t?.icon) tiles.add(t.icon);
    if (s.shot === "split") tiles.add(s.store?.icon ?? "db");
  }
  const missing = [...tiles].filter((i) => !OBJECT_ICONS.includes(i));
  if (missing.length) warn("tileStyle", `no object drawing for ${missing.join(", ")}: these tiles keep the square`);
}

/* ---- the project's brand: videos/brand/brand.json over engine/brand.defaults.json ---- */
const brand = loadBrand();
if (!existsSync(resolve(BRAND_DIR, "brand.json"))) warn("brand", "videos/brand/brand.json is missing: the reel uses the engine's neutral defaults (colours, font, voice, no logo)");
for (const [k, v] of Object.entries(brand.colors)) if (!/^#[0-9a-fA-F]{6}$/.test(v ?? "")) err(`brand.colors.${k}`, `"${v}" is not a #rrggbb colour`);
if (brand.logo && !existsSync(resolve(VIDEOS, brand.logo))) err("brand.logo", `videos/${brand.logo} does not exist (the logo lives in videos/brand/)`);
{
  // the font is a Google Fonts family loaded through @remotion/google-fonts; the engine draws with three weights
  let info;
  try {
    info = createRequire(import.meta.url)(`@remotion/google-fonts/${fontModule(brand.font.family)}`).getInfo();
  } catch {
    err("brand.font.family", `"${brand.font.family}" is not a Google Fonts family known to @remotion/google-fonts`);
  }
  for (const w of info ? FONT_WEIGHTS : []) {
    if (!info.fonts.normal?.[w]) err("brand.font.family", `"${brand.font.family}" has no weight ${w}; the engine draws with ${FONT_WEIGHTS.join(", ")}`);
    else for (const sub of brand.font.subsets ?? []) if (!info.fonts.normal[w][sub]) err("brand.font.subsets", `"${brand.font.family}" ${w} has no "${sub}" subset (it has: ${Object.keys(info.fonts.normal[w]).join(", ")})`);
  }
}
const voiceCfg = content.voice ?? brand.voice;
if (!voiceCfg?.name) err("voice", `no voice: set "voice" in videos/brand/brand.json or in reel.json`);

/* ---- screens and callout rects ---- */
const sizes = {};
for (const [key, file] of Object.entries(content.screens ?? {})) {
  const p = resolve(dir, file);
  if (!existsSync(p)) {
    err(`screens.${key}`, `file reels/${name}/${file} does not exist`);
    continue;
  }
  const b = readFileSync(p);
  sizes[key] = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; // PNG IHDR
  if (sizes[key].w !== 1206 || sizes[key].h !== 2622) warn(`screens.${key}`, `is ${sizes[key].w}x${sizes[key].h}, expected 1206x2622 (iPhone 18 Pro)`);
}
for (const [id, c] of Object.entries(content.callouts ?? {})) {
  const s = sizes[c.screen];
  if (!content.screens?.[c.screen]) err(`callouts.${id}`, `screen "${c.screen}" is not in "screens"`);
  else if (s && (c.x < 0 || c.y < 0 || c.w <= 0 || c.h <= 0 || c.x + c.w > s.w || c.y + c.h > s.h))
    err(`callouts.${id}`, `rect ${c.x},${c.y} ${c.w}x${c.h} is outside the ${s.w}x${s.h} screenshot`);
  if (c.cutout && !["auto", "flood", "rect", "none"].includes(c.cutout)) err(`callouts.${id}.cutout`, `"${c.cutout}" — use auto, flood, rect or none`);
}

/* ---- generated files: cutouts + values from the screen ---- */
let cutouts = {};
if (!errors.length) {
  try {
    const out = execFileSync(resolve(ROOT, ".venv/bin/python"), [resolve(ROOT, "scripts/cutouts.py"), "--reel", name], { encoding: "utf8" });
    cutouts = readJson(resolve(GENERATED, `${name}.cutouts.json`));
    for (const line of out.split("\n")) {
      const m = /^(\S+)\s+(\S+)\s.*?(nothing found.*|loose content.*|several shapes.*)$/.exec(line);
      const asked = m && content.callouts[m[1]]?.cutout;
      if (m && !asked) warn(`callouts.${m[1]}`, `cutout fell back to "${m[2]}" (${m[3]}). Look at out/cutouts/${name}/${m[1]}.png; set "cutout" to make it explicit`);
    }
  } catch (e) {
    err("cutouts", `scripts/cutouts.py failed: ${String(e.stderr || e.message).trim().split("\n").pop()}`);
  }
}
const { report, values } = resolveValues(name);
for (const r of report) if (r.error) err(r.path, r.error);

/* ---- voice ---- */
const voice = readJson(resolve(dir, "voice.json"), {});
const pron = brand.pronunciations ?? {};
for (const [k, v] of Object.entries(pron)) if (/\s/.test(v)) err(`brand.pronunciations.${k}`, `"${v}" must be one word (no spaces), or the karaoke timing shifts`);
const pronounce = (caption) =>
  words(caption).map((tok) => {
    const m = /^([^\p{L}\p{N}_]*)(.*?)([^\p{L}\p{N}_]*)$/su.exec(tok);
    const hit = pron[m[2]] ?? pron[m[2].toLowerCase()];
    return hit ? m[1] + hit + m[3] : tok;
  }).join(" ");

/* ---- scenes ---- */
const sfxFiles = (n) => existsSync(resolve(PUBLIC, "shared/sfx", `${n}.wav`));
const seen = new Set();
const transitionsUsed = {};
(content.scenes ?? []).forEach((s, i) => {
  const at = `scenes[${i}] (${s.id})`;
  if (!s.id) return err(`scenes[${i}]`, `has no "id"`);
  if (seen.has(s.id)) err(at, `duplicate id`);
  seen.add(s.id);
  if (!SHOTS.includes(s.shot)) err(`${at}.shot`, `"${s.shot}" is not a shot. Known: ${SHOTS.join(", ")}`);
  if (s.transition && !TRANSITIONS.includes(s.transition)) err(`${at}.transition`, `"${s.transition}" is not a transition. Known: ${TRANSITIONS.join(", ")}`);
  if (s.transition && s.transition !== "cut") (transitionsUsed[s.transition] ??= []).push(s.id);
  if (s.transition === "expand") {
    const prev = content.scenes[i - 1];
    if (!s.expandFrom) err(`${at}.expandFrom`, `"expand" opens out of a card of the previous scene: name its callout id`);
    else if (!(prev?.callouts ?? []).some((c) => c.id === s.expandFrom)) err(`${at}.expandFrom`, `"${s.expandFrom}" is not a callout of the previous scene (${prev?.id})`);
  }
  for (const c of s.callouts ?? []) if (c.exit !== undefined && c.exit !== "return") err(`${at}.callouts.${c.id}.exit`, `"${c.exit}": the only exit is "return" (fly back into the phone)`);
  if (s.breath && !(s.hold > 0.25)) warn(`${at}.breath`, `a breath needs a "hold" of 0.4 to 0.6 s after the last word to be seen`);
  const n = words(s.caption ?? "").length;
  if (!n) err(`${at}.caption`, `is empty`);
  if (s.say && words(s.say).length !== n) err(`${at}.say`, `has ${words(s.say).length} words, caption has ${n} — they must match word for word`);
  if (((s.caption ?? "").match(/\*/g) ?? []).length % 2) err(`${at}.caption`, `odd number of * marks`);
  for (const f of ["caption", "say"]) if (/[—–]/.test(s[f] ?? "")) err(`${at}.${f}`, `has a long dash (— or –). House style: no long dashes; use a comma, a colon or split the phrase`);

  const v = voice[s.id];
  const expected = s.say ? words(s.say).join(" ") : pronounce(s.caption ?? "");
  if (!v) err(at, `no voice. Run: npm run voice -- --reel ${name} ${s.id}`);
  else {
    if (v.caption !== s.caption || (v.spoken !== undefined && v.spoken !== expected))
      err(at, `voice is stale (recorded "${v.spoken ?? v.caption}", now "${expected}"). Run: npm run voice -- --reel ${name} ${s.id}`);
    else if (v.starts.length !== n) err(at, `voice has ${v.starts.length} word timings, caption has ${n} words. Run: npm run voice -- --reel ${name} ${s.id}`);
    if (!existsSync(resolve(dir, `voice/${s.id}.mp3`))) err(at, `reels/${name}/voice/${s.id}.mp3 is missing. Run: npm run voice -- --reel ${name} ${s.id}`);
  }
  if (s.chapter !== undefined && !(content.chapters ?? [])[s.chapter]) err(`${at}.chapter`, `chapter ${s.chapter} is not in "chapters"`);
  if (s.screen && !content.screens[s.screen]) err(`${at}.screen`, `"${s.screen}" is not in "screens"`);

  const callout = (id, where) => {
    if (typeof id === "string" && !content.callouts[id]) err(where, `callout "${id}" is not in "callouts"`);
  };
  const walk = (node, path) => {
    if (Array.isArray(node)) return node.forEach((x, k) => walk(x, `${path}[${k}]`));
    if (!node || typeof node !== "object" || node.fromScreen) return;
    for (const [k, val] of Object.entries(node)) {
      const p = `${path}.${k}`;
      if (isWordKey(k) && typeof val === "number" && (val < -1 || val >= n || !Number.isInteger(val)))
        err(p, `word ${val} does not exist — "${words(s.caption).join(" ")}" has words 0…${n - 1}`);
      if (ID_KEYS.includes(k) && path !== at) callout(val, p);
      if (ID_LISTS.includes(k) && Array.isArray(val)) val.forEach((id, j) => callout(id, `${p}[${j}]`));
      if (k === "name" && path.includes(".sfx") && !sfxFiles(val)) err(p, `sound "${val}" is not a generated sound (npm run sfx makes: pop tick whoosh swish tap thud success riser key)`);
      if (k === "screen" && path !== at && !content.screens[val]) err(p, `"${val}" is not in "screens"`);
      if (k === "to" && val && typeof val === "object" && typeof val.x === "number") {
        if (val.x < 0 || val.x > 1 || val.y < 0 || val.y > 1) err(p, `${val.x},${val.y} is outside the frame (use 0…1)`);
        else {
          const c = cutouts[node.id];
          const w = node.w ?? node.size ?? 0;
          const h = c && node.w ? (c.h * node.w) / c.w : (node.size ?? 0);
          const top = val.y * H - h / 2, bottom = val.y * H + h / 2;
          if (h && !explainer && top < CAPTION_BOTTOM) warn(p, `top edge at ${Math.round(top)}px is inside the caption band (0…${CAPTION_BOTTOM}px)`);
          if (h && bottom > H - UI_ZONE) warn(p, `bottom edge at ${Math.round(bottom)}px is in the bottom ${UI_ZONE}px that Reels/Shorts UI covers`);
          if (w && (val.x * W - w / 2 < -40 || val.x * W + w / 2 > W + 40)) warn(p, `sticks out of the frame sideways`);
        }
      }
      walk(val, p);
    }
  };
  walk(s, at);
});
// two caption lines at most: about 26 characters fit a line at the promo caption size
content.scenes.forEach((s, i) => {
  const n = words(s.caption ?? "").join(" ").length;
  if (n > 52 && !explainer) warn(`scenes[${i}] (${s.id}).caption`, `${n} characters will not fit two lines (about 52). Shorten it or split the scene`);
});
/* ---- feed safe area: a reel that sets "captionTop" or "captionInset" is laid out for a feed ----
   The app draws a header over the top 250 px, the account and the description under 1700 px and
   a column of buttons at x > 920 from about 1215 px down; a tall phone cuts about 55 px off each
   side. Captions are two lines at most, end above the buttons and keep a side margin; nothing a
   `poster` scene places by hand sits under the header. See "Feed safe area" in the skill. */
const FEED = { top: 250, buttons: 1215, side: 110 };
if (content.feed === true || typeof content.captionTop === "number" || typeof content.captionInset === "number") {
  const size = explainer ? 54 : 56;
  const inset = content.captionInset ?? (explainer ? 56 : 64);
  const top = content.captionTop ?? (explainer ? 1340 : 150);
  const perLine = Math.floor((W - 2 * inset) / (size * 0.6)); // a bold geometric sans is about 0.6 em a character
  if (inset < FEED.side) err("captionInset", `${inset}px: captions need a side margin of at least ${FEED.side}px, a tall phone cuts about 55px off each side`);
  if (top > 600 && top + size * 1.36 * 2 > FEED.buttons + 4) err("captionTop", `${top}px: two caption lines end at ${Math.round(top + size * 1.36 * 2)}px, under the buttons of the feed (from ${FEED.buttons}px). Use ${Math.floor(FEED.buttons - size * 1.36 * 2)} or less`);
  content.scenes.forEach((s, i) => {
    const at = `scenes[${i}] (${s.id})`;
    let lines = 1, len = 0;
    for (const w of words(s.caption ?? "")) {
      const n = w.replace(/\*/g, "").length;
      if (len && len + 1 + n > perLine) (lines++, (len = n));
      else len += (len ? 1 : 0) + n;
    }
    if (lines > 2) err(`${at}.caption`, `needs ${lines} lines at ${perLine} characters a line: the third line runs under the buttons of the feed. Shorten it or split the scene`);
    if (s.shot !== "poster") return;
    const px = (k, v) => typeof v === "number" && v > 1 && v < FEED.top && err(`${at}.${k}`, `${v}px is under the header of the feed (top ${FEED.top}px)`);
    px("kicker.y", s.kicker?.y), px("logo.y", s.logo?.y), px("handle.y", s.handle?.y), px("options.top", s.options?.top), px("versus.top", s.versus?.top), px("timer.y", s.timer?.y);
    (s.art ?? []).forEach((a, k) => px(`art[${k}].top`, a.top));
    // the big word: its size follows the longest line, its block (with the plate under it) is centred on `y`
    if (s.big) {
      const text = String(s.big.text ?? "");
      const longest = Math.max(1, ...text.split("\n").map((l) => l.length));
      const fs = Math.min(s.big.max ?? 300, (W - 2 * FEED.side) / (longest * 0.8));
      const h = text.split("\n").length * fs * 0.98 + (s.sub ? 130 : 0);
      const cy = (s.big.y ?? 0.3) * H;
      if (cy - h / 2 < FEED.top) err(`${at}.big`, `starts at ${Math.round(cy - h / 2)}px, under the header of the feed (top ${FEED.top}px). Lower "y" or "max"`);
      if (top > 600 && cy + h / 2 > top) err(`${at}.big`, `with its plate ends at ${Math.round(cy + h / 2)}px, inside the caption band (from ${top}px). Raise "y" or lower "max"`);
      if (s.logo && cy - h / 2 < (s.logo.y ?? 230) + 180) err(`${at}.big`, `starts at ${Math.round(cy - h / 2)}px, on the logo (ends at ${(s.logo.y ?? 230) + 180}px). Lower "y" or "max"`);
    }
    const under = (k, bottom) => typeof bottom === "number" && top > 600 && bottom > top && err(`${at}.${k}`, `ends at ${Math.round(bottom)}px, inside the caption band (from ${top}px)`);
    if (s.options) under("options", (s.options.top ?? 560) + s.options.rows.length * 194 - 30);
    if (s.timer) under("timer", (s.timer.y ?? 1150) + 22);
    (s.art ?? []).forEach((a, k) => a.front && under(`art[${k}]`, (a.top ?? 300) + a.h));
    if (s.wordwall) under("wordwall", (s.wordwall.top ?? 880) + ((s.wordwall.rows ?? 4) - 1) * 108 + 84);
  });
}
// the cover: frame 0, the still preview of a feed
for (const [where, c] of [["cover", content.cover], ...Object.entries(content.coverVariants ?? {}).map(([k, v]) => [`coverVariants.${k}`, v])]) {
  if (!c) continue;
  if (!c.headline) err(where, `"headline" is missing`);
  for (const k of ["kicker", "headline", "sub"]) {
    const v = c[k] ?? "";
    if (/[—–]/.test(v)) err(`${where}.${k}`, "long dash on the cover");
    if (/\.\s*$/.test(v)) err(`${where}.${k}`, "full stop at the end of a cover line");
    if (/\?/.test(v) && k !== "headline") warn(`${where}.${k}`, "a question on the cover: state it");
  }
  const hw = words(c.headline ?? "").length;
  if (hw > 7) warn(`${where}.headline`, `${hw} words: a cover headline reads at thumbnail size with 7 or fewer`);
  for (const a of (c.accent ?? "").split(/\s+/).filter(Boolean))
    if (!words(c.headline ?? "").some((w) => w.toLowerCase().replace(/[.,:!?«»]/g, "") === a.toLowerCase())) err(`${where}.accent`, `"${a}" is not a word of the headline`);
  if ((c.hold ?? 0.5) > 0.8) warn(`${where}.hold`, "the cover stands longer than 0.8 s: the first second will feel dead");
  if (c.hero?.type === "card" && !content.callouts?.[c.hero.id]) err(`${where}.hero.id`, `unknown callout "${c.hero.id}"`);
  for (const a of c.around ?? []) if (!content.callouts?.[a.id]) err(`${where}.around`, `unknown callout "${a.id}"`);
  if (c.hero?.type === "phone" && !content.screens?.[c.hero.screen]) err(`${where}.hero.screen`, `unknown screen "${c.hero.screen}"`);
}
if (!content.cover && !explainer) warn("cover", `no "cover": frame 0 of the video is the preview a feed shows, design it (see the Cover section of the skill)`);
// one payoff per beat: a button that changes state and a toast saying the same thing are two elements for one message
content.scenes.forEach((s, i) => {
  if (s.toast && (s.callouts ?? []).some((c) => c.after)) warn(`scenes[${i}] (${s.id})`, `a callout changes state ("after") and a toast pops in the same scene: two elements say one thing. Keep the state change, drop "toast"`);
});
for (const [t, ids] of Object.entries(transitionsUsed)) if (ids.length > 1 && !explainer) warn("transitions", `"${t}" is used ${ids.length} times (${ids.join(", ")}) — the rule is once per reel`);
for (const [i, r] of (content.recolor ?? []).entries()) {
  const tokens = brand.colors;
  for (const k of ["from", "to"]) if (!/^#[0-9a-fA-F]{6}$/.test(tokens[r[k]] ?? r[k] ?? "")) err(`recolor[${i}].${k}`, `"${r[k]}" is neither a colour token (${Object.keys(tokens).join(", ")}) nor a #rrggbb colour`);
}
/* ---- reading time: text on the stage must stay long enough to be read ----
   need = max(1.2 s, 0.35 s per word + 0.6 s). Silent reading runs at 200-250 words a minute
   (0.25-0.3 s a word); the viewer is also listening, so a bit slower, plus 0.6 s to find the text.
   The clock starts when the text is fully there (after its entrance or typing) and runs to the end
   of the scene, plus the following scenes that keep the same text on screen.
   An error in the explainer layout (the picture is the lesson), a warning in promo reels. */
const stageTexts = (s) => {
  const out = [];
  const add = (text, at, cps, delay = 0) => {
    if (typeof text === "string" && text.trim()) out.push({ text: text.trim(), at: at ?? -1, cps, delay });
  };
  const stamp = () => s.stamp && add(s.stamp.text, s.stamp.at ?? 0, 0, s.stamp.delay ?? 0);
  if (["tiles", "flow", "steps", "rank", "card"].includes(s.shot)) add(s.title, s.at ?? 0);
  if (s.shot === "tiles") (s.tiles ?? []).forEach((t) => add(t.label, t.at)), stamp();
  if (s.shot === "flow") (s.nodes ?? []).forEach((t) => add(t.label, t.at)), stamp();
  if (s.shot === "steps") (s.rows ?? []).forEach((r) => add([r.text, r.note].filter(Boolean).join(" "), r.at));
  if (s.shot === "split") {
    (s.doc?.lines ?? []).forEach((l) => add(l, s.at));
    if (s.noteAt !== undefined) add(s.note, s.noteAt);
    if (s.storeAt !== undefined) add(s.store?.label, s.storeAt);
  }
  if (s.shot === "rank") add(s.query, s.at), (s.rows ?? []).forEach((r) => add(r.label, s.at));
  if (s.shot === "chat") {
    if (s.question) add(s.question.text, s.question.at, 34);
    if (s.answer) add(s.answer.text, s.answer.at, 36);
    (s.sources?.labels ?? []).forEach((l) => add(l, s.sources.at));
    stamp();
  }
  if (s.shot === "card") (s.rows ?? []).forEach((r) => add([r.tag, r.text].filter(Boolean).join(" "), r.at));
  if (s.shot === "cta" && explainer) {
    const c = { ...(content.cta ?? {}), ...(s.cta ?? {}) };
    add(c.headline, s.headlineAt ?? 0), add(c.feature, s.featureAt ?? s.headlineAt ?? 0), add(c.domain ?? brand.domain, s.domainAt ?? 1, 26), add(c.button ?? brand.cta.button, s.buttonAt ?? 2);
  }
  return out;
};
if (!errors.length) {
  const tl = timeline(name);
  const need = (text) => Math.max(1.2, text.split(/\s+/).length * 0.35 + 0.6);
  const report = explainer ? err : warn;
  content.scenes.forEach((s, i) => {
    const t = tl[i];
    const dur = t.frames / FPS;
    const cap = words(s.caption ?? "").length * 0.3 + 0.3; // captions are heard while they are read
    if (explainer && dur + 0.05 < cap) warn(`scenes[${i}] (${s.id}).caption`, `${words(s.caption).length} words need ${cap.toFixed(1)}s on screen, the scene lasts ${dur.toFixed(1)}s. Add "hold" or split the line`);
    for (const item of stageTexts(s)) {
      if (item.at < 0) continue; // counted where it first appeared
      const from = (t.words[Math.min(item.at, t.words.length - 1)].frame - t.from + (item.delay ?? 0)) / FPS + 0.3 + (item.cps ? item.text.length / item.cps : 0);
      let have = dur - from;
      for (let k = i + 1; k < content.scenes.length && stageTexts(content.scenes[k]).some((x) => x.text === item.text && x.at < 0); k++) have += tl[k].frames / FPS;
      const want = need(item.text);
      if (have + 0.05 < want)
        report(`scenes[${i}] (${s.id})`, `"${item.text}" is readable for ${have.toFixed(1)}s, needs ${want.toFixed(1)}s. Add "hold": ${(Math.ceil((want - have + (s.hold ?? 0)) * 10) / 10).toFixed(1)}, show it earlier, or shorten it`);
    }
  });
}
const HIGHLIGHTS = ["current", "A", "B", "C", "D"]; // keep in sync with HIGHLIGHTS in src/timeline.ts
const hlName = typeof content.highlight === "string" ? content.highlight : content.highlight?.preset;
if (hlName && !HIGHLIGHTS.includes(hlName)) err("highlight", `"${hlName}" is not a highlight preset. Known: ${HIGHLIGHTS.join(", ")}`);
if (content.music && !existsSync(resolve(PUBLIC, "shared", content.music))) err("music", `${content.music} is not in engine/public/shared (npm run sfx, or "music": null)`);

// near-silences (scene.hush): the music drops out before the payoff and one more key moment
{
  let n = 0;
  content.scenes.forEach((s, i) => {
    for (const h of s.hush ? (Array.isArray(s.hush) ? s.hush : [s.hush]) : []) {
      n++;
      const where = `scenes[${i}] (${s.id}).hush`;
      if (h.at !== undefined && !(Number.isInteger(h.at) && h.at >= 0 && h.at < words(s.caption ?? "").length)) err(where, `"at" ${h.at} is not a word index of the caption`);
      const f = h.frames ?? 12;
      if (f < 8 || f > 30) warn(where, `${f} frames: a near-silence reads at 8 to 30 frames (0.25 to 1 s); shorter is a glitch, longer a dropout`);
    }
  });
  if (content.music && n < 2) warn("hush", `${n} near-silence(s): give the reel at least two "hush" (before the payoff and one more key moment), see Sound in references/motion.md`);
}
// pace: one acceleration, one breath (references/motion.md, Timing)
{
  const tl = timeline(name);
  const durs = tl.map((t) => t.frames / 30);
  console.log("  pace         " + tl.map((t, k) => `${t.id} ${durs[k].toFixed(1)}`).join(" · "));
  const body = durs.slice(0, -1); // the CTA is long by rule
  const spread = Math.max(...body) / Math.min(...body);
  if (spread < 1.6) warn("pace", `scene lengths only vary ×${spread.toFixed(2)}: an even pace reads flat. Shorten a run of proof scenes (an acceleration) and give one beat a breath`);
  if (!(content.scenes ?? []).some((s) => s.breath)) warn("pace", `no scene declares a breath ("breath": true with "hold" 0.4 to 0.6 s), usually right before the payoff`);
}
// camera: at least four different poses, and the payoff hero takes a third of the frame height or most of its width
// (promo reels; an explainer teaches with pictures, not camera moves)
if (!explainer) {
  const poses = new Set();
  for (const s of content.scenes ?? []) for (const c of [s.camera, s.camera?.then].filter(Boolean)) poses.add(JSON.stringify([c.zoom, c.rx, c.ry, c.rz, c.focus, c.at?.x, c.at?.y]));
  if (poses.size < 4) warn("camera", `${poses.size} different camera poses: use at least four moves in a reel`);
  for (const s of content.scenes ?? []) for (const c of (s.callouts ?? []).filter((c) => c.tapAt !== undefined)) {
    const r = content.callouts?.[c.id]; if (!r) continue;
    const h = (c.w * r.h) / r.w;
    if (h < 1920 / 3 && c.w < 1080 * 0.8) warn(`${s.id}.callouts.${c.id}`, `the payoff card is ${Math.round(c.w)}×${Math.round(h)} px: make it at least a third of the frame height or 80% of its width`);
  }
}
/* ---- report ---- */
for (const r of report) if (!r.error) console.log(`  from screen  ${r.path} = ${r.value}  (${r.source})`);
const sums = (node, path) => {
  if (Array.isArray(node)) return node.forEach((x, i) => sums(x, `${path}[${i}]`));
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node.sum)) {
    const terms = node.sum.map((t) => t.value ?? values[valueKey(t)]?.value);
    if (terms.every((t) => Number.isFinite(t))) console.log(`  from screen  ${path} = ${Math.round(terms.reduce((a, b) => a + b, 0) * 100) / 100}  (sum of ${terms.join(" + ")})`);
    return;
  }
  for (const [k, v] of Object.entries(node)) sums(v, `${path}.${k}`);
};
sums(content.scenes, "scenes");
if (findRefs(content.scenes).length === 0) console.log("  from screen  (no values are read from the screen)");
for (const w of warnings) console.log(`  warning      ${w}`);
for (const e of errors) console.log(`  ERROR        ${e}`);
const total = (content.scenes ?? []).reduce((a, s) => a + (voice[s.id]?.end ?? 0), 0);
console.log(`${name}: ${content.scenes?.length ?? 0} scenes, ${Object.keys(content.callouts ?? {}).length} callouts, speech ${total.toFixed(1)}s — ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
