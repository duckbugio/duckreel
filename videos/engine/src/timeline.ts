import { rgb } from "./brand";
import { BRAND } from "./generated/brand";
import { FPS } from "./lib/motion";

export { FPS };
export const W = 1080;
export const H = 1920;
export const SHOT_W = 1206; // screenshot size (iPhone 18 Pro simulator)
export const SHOT_H = 2622;

/**
 * Visual tuning in one place. The flat colours are the project's brand (`colors` of
 * videos/brand/brand.json over engine/brand.defaults.json): the paper (`bg`, `dot`), the text
 * (`ink`, `muted`, `soft`), four steps of the brand hue (`accent`, `accentDeep`, `accentLight`,
 * `accentPale`) and the status colours (`positive`, `warning`, `danger`). A reel's `recolor` may
 * name any of them.
 */
export const STYLE = {
  ...BRAND.colors,
  // One light for everything that floats: straight from above, a tight contact shadow plus a
  // modest ambient one, tinted with `ink`. Offsets/blur in canvas px at full size; see src/lib/shadow.ts.
  shadow: { color: rgb(BRAND.colors.ink), contactY: 2, contactBlur: 2, contactAlpha: 0.26, ambientY: 10, ambientBlur: 9, ambientAlpha: 0.15 },
  // Phone mock-up: a neutral aluminium body. Not app colours, so they are plain neutrals that sit
  // between `bg` and `ink`; `depth` is the thickness of the body in canvas px at zoom 1.
  phone: {
    depth: 42,
    frame: "#dfe1e8", // front rim of the frame, lit from above
    frameShade: "#b4b8c4", // the same metal in shade (lower rim, far side)
    side: "#c3c6d1", // side wall next to the front
    sideBack: "#8f94a3", // side wall towards the back
    button: "#a9adba", // side buttons
    bezel: "#11131a", // black glass border around the screen
  },
  screenScale: 0.5, // screenshot px -> canvas px at zoom 1
  captionTop: 150,
  captionSize: 56,
};

/**
 * Look of the *marked* caption words. Everything about the highlight is here.
 * Pick one per reel with `"highlight": "A"` in the content JSON, or override single fields:
 * `"highlight": { "preset": "A", "radius": 6 }`. Preview any of them without touching files:
 * `npx remotion still src/index.ts <composition> out/x.png --frame=340 --props='{"highlight":"B"}'`.
 */
export type Highlight = {
  shape: "box" | "marker"; // box around the words, or a highlighter stroke behind their lower part
  fill: string;
  fillOpacity: number;
  borderWidth: number; // px, 0 = none
  borderColor: string;
  borderOpacity: number;
  radius: number;
  padX: number; // px of air left and right of the words
  padY: number; // px the box grows above and below the text line (negative = tighter)
  markerHeight: number; // marker only: part of the line height it covers, from the bottom (0..1)
  text: string | null; // colour of the words once highlighted; null = normal spoken colour
  weight: number;
  on: "fade" | "wipe" | "pop" | "none"; // how it appears on the spoken word
};

const BOX: Highlight = {
  shape: "box", fill: STYLE.accent, fillOpacity: 0.12, borderWidth: 3, borderColor: STYLE.accent, borderOpacity: 1,
  radius: 14, padX: 12, padY: 0, markerHeight: 0.42, text: null, weight: 700, on: "pop",
};

export const HIGHLIGHTS: Record<string, Highlight> = {
  /** v2 look: saturated accent outline + tint */
  current: BOX,
  /** like the reference: pale grey-blue plate, hairline navy outline */
  A: { ...BOX, fill: "#dfe5f3", fillOpacity: 1, borderWidth: 1.5, borderColor: "#2c3a66", borderOpacity: 0.55, radius: 12, padX: 11, padY: -3, on: "fade" },
  /** fill only: soft accent wash that wipes in, no outline */
  B: { ...BOX, fill: STYLE.accent, fillOpacity: 0.16, borderWidth: 0, radius: 14, padX: 12, padY: -3, on: "wipe" },
  /** highlighter stroke under the words, no box */
  C: { ...BOX, shape: "marker", fill: STYLE.accentLight, fillOpacity: 0.85, borderWidth: 0, radius: 6, padX: 6, padY: 0, markerHeight: 0.4, on: "wipe" },
  /** inverted: solid ink pill, white words */
  D: { ...BOX, fill: STYLE.ink, fillOpacity: 1, borderWidth: 0, radius: 12, padX: 13, padY: -4, text: "#ffffff", on: "pop" },
};
export const HIGHLIGHT_DEFAULT = "C"; // house style: marker stroke

export const resolveHighlight = (choice: unknown): Highlight => {
  if (typeof choice === "string") return HIGHLIGHTS[choice] ?? HIGHLIGHTS[HIGHLIGHT_DEFAULT];
  if (choice && typeof choice === "object") {
    const o = choice as Partial<Highlight> & { preset?: string };
    return { ...(HIGHLIGHTS[o.preset ?? HIGHLIGHT_DEFAULT] ?? HIGHLIGHTS[HIGHLIGHT_DEFAULT]), ...o };
  }
  return HIGHLIGHTS[HIGHLIGHT_DEFAULT];
};

/**
 * Frame layouts. `promo`: captions on top, the stage below (phone-first reels).
 * `explainer`: series header on top, the stage in the middle, captions under it.
 */
export const LAYOUTS = {
  promo: { captionTop: STYLE.captionTop, captionSize: STYLE.captionSize, header: false, stage: { top: 360, bottom: 1600 } },
  explainer: { captionTop: 1340, captionSize: 54, header: true, stage: { top: 290, bottom: 1270 } },
} as const;
export type LayoutName = keyof typeof LAYOUTS;
/**
 * Feed-safe variants, opt-in with `"feed": true` in the reel or its series (see "Feed safe area" in the skill).
 * A feed draws a header over the top 250 px, the account under 1700 px and buttons at x > 920 from 1215 px down;
 * a tall phone cuts 55 px off each side. Readable content keeps a 110 px side margin.
 * `promo`: captions right under the feed header (270..422), every shot is drawn through `fit`, so a
 *   composition made for the full frame (cards up to 1000 px wide, y 360..1640) lands in x 110..970, y 440..1540.
 * `explainer`: captions at 1070..1217 with a 130 px margin, the series header becomes a strip under the
 *   captions (`headerAt: "foot"`), and the stage is laid out in the old 952 px wide box (`stage`, 886 px high)
 *   and drawn through `fit`, so on screen it is x 110..970, y 250..1050.
 * `fit`: uniform scale about (W / 2, y). `phoneFade`: where a phone shot dissolves, [top from, top to, bottom from, bottom to].
 */
export const FEED_SAFE = { top: 250, bottom: 1700, side: 110, buttonsX: 920, buttonsY: 1215 };
export type Fit = { scale: number; y: number };
const FEED_LAYOUTS = {
  promo: { captionTop: 270, captionInset: 110, headerAt: "top", stage: LAYOUTS.promo.stage, fit: { scale: 0.86, y: 931 } as Fit, phoneFade: [420, 510, 0, 0] },
  explainer: { captionTop: 1070, captionInset: 130, headerAt: "foot", stage: { top: 207, bottom: 1093 }, fit: { scale: 0.903, y: 650 } as Fit, phoneFade: [215, 275, 965, 1045] },
} as const;
/** The reel (or its series) may move the caption band with `captionTop`: feeds cover the top and the bottom of the frame with their own controls,
 *  and narrow it with `captionInset` (side margin in px): a tall phone cuts the sides of the video. `"feed": true` picks the feed-safe variant above. */
export const layoutOf = (c: { layout?: string; captionTop?: number; captionInset?: number; feed?: boolean }) => {
  const name = (LAYOUTS[c.layout as LayoutName] ? c.layout : "promo") as LayoutName;
  const base = LAYOUTS[name];
  const feed = c.feed ? FEED_LAYOUTS[name] : null;
  return {
    ...base,
    stage: feed ? feed.stage : base.stage,
    captionTop: typeof c.captionTop === "number" ? c.captionTop : feed ? feed.captionTop : base.captionTop,
    captionInset: typeof c.captionInset === "number" ? c.captionInset : feed ? feed.captionInset : undefined,
    feed: !!feed,
    headerAt: (feed ? feed.headerAt : "top") as "top" | "foot",
    fit: feed ? (feed.fit as Fit) : undefined,
    phoneFade: feed ? (feed.phoneFade as readonly number[]) : undefined,
  };
};
/** CSS of a layout's `fit` (nothing without one), and the same mapping for a point or a length. */
export const fitCss = (fit?: Fit): { transform: string; transformOrigin: string } | undefined => (fit ? { transform: `scale(${fit.scale})`, transformOrigin: `${W / 2}px ${fit.y}px` } : undefined);
export const fitPoint = (fit: Fit | undefined, x: number, y: number) => (fit ? { x: W / 2 + (x - W / 2) * fit.scale, y: fit.y + (y - fit.y) * fit.scale } : { x, y });
/** Logo of the series header and sting: the reel's (or its series') `logo`, else the brand's; null = none. */
export const logoOf = (c: { logo?: string | null }) => (c.logo === undefined ? BRAND.logo : c.logo) || null;

/** Frames the cover stands before the first scene starts (0 without a cover). */
export const coverFrames = (c: { cover?: { hold?: number } }) => (c.cover ? Math.round((c.cover.hold ?? 0.5) * 30) : 0);

/**
 * How a part of a callout card, or the source element on the phone screen, is pointed at
 * (callout `marks`, and the highlight of the element a card flies out of). Everything about it is here.
 *
 * The house rule is `"auto"`: a SMALL element (a chip, a short text: "Review", "2m 50s") gets the
 * marker stroke of the captions; a LARGE one (a tile, a card) gets `large`: it rises on our shadow (`lift`)
 * or, with `"large": "outlineLight"`, a thin pale outline. Small = not taller than `smallMaxH` and not
 * wider than `smallMaxW` screenshot px.
 * Per reel: `"markStyle": "auto"` (default), `"markStyle": {"preset": "auto", "large": "outlineLight"}`,
 * or one style for everything: `"markStyle": "outline"`. Per mark or callout: `"style": "C" | "lift" | "outline" | ...`.
 * Preview without touching files: `--props='{"markStyle":{"preset":"auto","large":"outlineLight"}}'`.
 */
export type MarkStyle = {
  outline: number; // px of the brand ring around the element, 0 = none
  outlineOpacity: number; // opacity of the ring; its tint inside follows
  dim: number; // 0..1, how far the rest of the card fades (spotlight)
  lift: number; // the element rises out of the card: extra scale (0.06 = 6%), with its own crisp shadow
  marker: number; // 0..1, part of the height a highlighter stroke covers from the bottom, 0 = none
  markerShape: "thin" | "bar" | "rough"; // thin: the caption stroke; bar: one soft full pass; rough: uneven hand-drawn edge
  markerOpacity: number; // the stroke is `accentLight` blended with `darken`: light backgrounds take the tint, text and solid colours stay
  underline: number; // px of a brand bar under the element, 0 = none
};
const MARK_NONE: MarkStyle = { outline: 0, outlineOpacity: 1, dim: 0, lift: 0, marker: 0, markerShape: "thin", markerOpacity: 0.85, underline: 0 };
export const MARK_STYLES: Record<string, MarkStyle> = {
  /** small elements: the caption marker stroke under the lower part of the text */
  C: { ...MARK_NONE, marker: 0.46 },
  /** large elements: the element rises on our shadow, no outline */
  lift: { ...MARK_NONE, lift: 0.06 },
  /** large elements, the calmer alternative: a thin pale ring */
  outlineLight: { ...MARK_NONE, outline: 2, outlineOpacity: 0.55 },
  /** the first look: a 4 px brand ring with a tint */
  outline: { ...MARK_NONE, outline: 4 },
  /** a soft full-height highlighter pass */
  marker: { ...MARK_NONE, marker: 1, markerShape: "bar", markerOpacity: 0.75 },
};
/** The size rule of `"auto"`. */
export const MARK_AUTO = { smallMaxH: 84, smallMaxW: 460, small: "C", large: "lift" };
export const MARK_STYLE_DEFAULT = "auto";

/**
 * The style of one mark: its own `style`, else the reel's `markStyle`, where "auto" decides by the size of
 * the element (`rect` in screenshot px).
 */
export const resolveMarkStyle = (choice: unknown, rect?: { w: number; h: number }, own?: string): MarkStyle => {
  const fallback = MARK_STYLES[MARK_AUTO.large];
  if (own && MARK_STYLES[own]) return MARK_STYLES[own];
  const o = (typeof choice === "string" ? { preset: choice } : (choice ?? {})) as Partial<MarkStyle> & Partial<typeof MARK_AUTO> & { preset?: string };
  const preset = o.preset ?? MARK_STYLE_DEFAULT;
  if (preset !== "auto") return { ...(MARK_STYLES[preset] ?? fallback), ...o };
  const rule = { ...MARK_AUTO, ...o };
  const small = !!rect && rect.h <= rule.smallMaxH && rect.w <= rule.smallMaxW;
  return MARK_STYLES[small ? rule.small : rule.large] ?? fallback;
};

/** Seconds. Pauses are deliberately tight: the narration should feel continuous. */
const LEAD_FIRST = 0.3; // before the first word of the video
const LEAD = 0.04; // before the first word of every other scene
const GAP = 0.16; // after the last word of a scene (+ scene.hold)

export type Vec = { x: number; y: number };
/** A callout: where the element sits on its screenshot. `src`/`radius` come from `npm run cutouts`. */
export type Rect = { screen: string; x: number; y: number; w: number; h: number; src?: string; radius?: number };
export type Cutout = { src: string; x: number; y: number; w: number; h: number; radius: number; mode: string };
export type TransitionName = "cut" | "push-up" | "push-left" | "zoom" | "flip" | "wipe" | "expand";
export type SfxCue = { at?: number; delay?: number; name: string; volume?: number };
export type Hush = { at?: number; delay?: number; frames?: number; sfx?: boolean };

export type Scene = {
  id: string;
  caption: string;
  say?: string;
  shot: string;
  hold?: number;
  transition?: TransitionName;
  sfx?: SfxCue[];
  autoSfx?: boolean;
  /** near-silence: the music drops out for `frames` frames ending on word `at` + `delay` */
  hush?: Hush | Hush[];
  /** a declared breath: the scene's `hold` is a deliberate pause (deadframes lets it through) */
  breath?: boolean;
  /** `expand` transition: the callout of the previous scene this scene opens out of */
  expandFrom?: string;
  // shot-specific fields live next to these, see src/shots/*
  [key: string]: unknown;
};

export type Content = {
  composition: string;
  output: string;
  /** edge-tts voice; without it the brand's `voice` is used */
  voice?: { name: string; rate: string };
  /** language of this reel's script, if it differs from the brand's `language` */
  language?: string;
  music: string | null;
  musicVolume: number;
  musicDuck: number;
  sfxVolume: number;
  highlight?: string | (Partial<Highlight> & { preset?: string });
  /** explainer tiles: "icon" (line icon in a white square, default) or "object" (illustrated objects, see components/Glyph.tsx) */
  tileStyle?: "icon" | "object";
  markStyle?: string | (Partial<MarkStyle> & { preset?: string; large?: string; small?: string; smallMaxH?: number; smallMaxW?: number });
  recolor?: { from: string; to: string; tolerance?: number }[];
  /** frames motion starts before its word so it lands on it (0 = starts on the word) */
  anticipate?: number;
  /** frame 0 of the video, the still preview of a feed: see components/Cover.tsx */
  cover?: { headline: string; hold?: number; [key: string]: unknown };
  /** frame layout: "promo" (default) or "explainer" (series header, stage in the middle, captions under it) */
  layout?: LayoutName;
  /** true: the feed-safe variant of the layout (FEED_LAYOUTS): nothing readable under the controls of a feed */
  feed?: boolean;
  /** move / narrow the caption band by hand (px); with `feed` they default to the feed-safe values */
  captionTop?: number;
  captionInset?: number;
  /** series this reel belongs to (videos/series/<id>.json): its fields are the defaults of the reel */
  series?: string;
  /** rubric name shown in the header and the sting, e.g. "<Product> explains" */
  seriesTitle?: string;
  /** logo of the header and the sting, a path under videos/ (default: the brand's logo) */
  logo?: string | null;
  episode?: { number?: number; title: string; subtitle?: string };
  /** names of the parts; a scene points at one with "chapter": <index> */
  chapters?: string[];
  /** the word before the episode number in the header ("episode", "выпуск") */
  episodeLabel?: string;
  /** default texts of the closing `cta` shot; a scene's own `cta` overrides them */
  cta?: Record<string, unknown>;
  screens: Record<string, string>;
  callouts: Record<string, Rect>;
  scenes: Scene[];
};

export type VoiceInfo = { duration: number; end: number; starts: number[] };

export type TimedScene = Scene & {
  index: number;
  from: number; // absolute frame where the scene starts
  frames: number; // own length (the next scene starts at from + frames)
  voiceFrom: number; // local frame where the voice clip starts
  speechEnd: number; // local frame of the last spoken sound
  words: number[]; // local frame of each caption token
  /** local frame of word i (clamped); negative i counts from the end */
  w: (i?: number) => number;
};

export type Timeline = { name: string; content: Content; scenes: TimedScene[]; total: number };

export function buildTimeline(
  name: string,
  raw: Content,
  voice: Record<string, VoiceInfo>,
  cutouts: Record<string, Cutout>,
  values: Record<string, { value: number | string }> = {},
  series: Partial<Content> = {},
): Timeline {
  raw = { ...series, ...raw } as Content; // the reel overrides its series
  // every callout becomes its transparent cutout: tight bounds of the element + its own corner radius
  const callouts: Record<string, Rect> = {};
  for (const [id, r] of Object.entries(raw.callouts ?? {})) {
    const c = cutouts[id];
    if (!c) throw new Error(`No cutout for callout "${id}". Run: npm run cutouts`);
    callouts[id] = { screen: r.screen, x: c.x, y: c.y, w: c.w, h: c.h, src: c.src, radius: c.radius };
  }
  // { "fromScreen": ... } objects become the value read off the screenshot (`npm run validate`),
  // { "sum": [...] } the total of several of them
  const resolve = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(resolve);
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      if (Array.isArray(o.sum)) return (o.sum as unknown[]).reduce((a: number, t) => a + Number(resolve(t)), 0);
      if (typeof o.fromScreen === "string") {
        if (o.value !== undefined) return o.value;
        const hit = values[`${o.fromScreen}|${o.pattern ?? ""}|${o.as ?? "number"}`];
        if (!hit) throw new Error(`No screen value for "${o.fromScreen}". Run: npm run validate`);
        return hit.value;
      }
      return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, resolve(v)]));
    }
    return node;
  };
  // the video shows the prepared copies of the screenshots (recoloured by `npm run cutouts`)
  const screens = Object.fromEntries(Object.keys(raw.screens ?? {}).map((k) => [k, `reels/${name}/cutouts/_screen-${k}.png`]));
  // a series (or the reel) may set the default texts of the closing `cta`; the scene's own `cta` overrides them
  const withCta = (sc: Scene): Scene => (sc.shot === "cta" && raw.cta ? { ...sc, cta: { ...raw.cta, ...((sc.cta as object | undefined) ?? {}) } } : sc);
  const content: Content = { ...raw, screens, callouts, scenes: (resolve(raw.scenes) as Scene[]).map(withCta) };
  let t = coverFrames(content); // the cover stands first, the scenes start after it
  const lead0 = Math.max(0, Math.round(content.anticipate ?? 0)); // motion lands on the word instead of starting on it
  const scenes = content.scenes.map((s, index): TimedScene => {
    const v = voice[s.id];
    if (!v) throw new Error(`No voice for scene ${s.id}. Run: npm run voice`);
    const lead = index === 0 ? LEAD_FIRST : LEAD;
    const frames = Math.ceil((lead + v.end + GAP + (s.hold ?? 0)) * FPS);
    const voiceFrom = Math.round(lead * FPS);
    const words = v.starts.map((st) => voiceFrom + Math.round(st * FPS));
    const from = t;
    t += frames;
    return {
      ...s,
      index,
      from,
      frames,
      voiceFrom,
      speechEnd: voiceFrom + Math.round(v.end * FPS),
      words,
      w: (i = 0) => Math.max(0, (words[Math.min(Math.max(i < 0 ? words.length + i : i, 0), words.length - 1)] ?? voiceFrom) - lead0),
    };
  });
  return { name, content, scenes, total: t };
}

/** Length of the transition INTO a scene, in frames (0 = hard cut). */
export const TRANSITION_FRAMES: Record<TransitionName, number> = {
  cut: 0,
  "push-up": 14,
  "push-left": 14,
  zoom: 12,
  flip: 16,
  wipe: 18,
  expand: 16,
};
