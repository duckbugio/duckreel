# Explainer series

An explainer is concept-first: the viewer leaves knowing how a thing works (RAG,
embeddings, agents, CI, code review...). The product appears only at the end, as the
place where the concept is already at work. Episodes are 90 to 150 s and share a
series config: title, logo, layout, voice, mix and the closing slide.

Everything else in this skill still applies (contract, pipeline, house rules, the
Humanizer pass, motion, QA, the report). This file adds what differs.

```text
<project>/                       videos/, or the folder in DUCKREEL_PROJECT
  series/<id>.json               series defaults: title, logo, layout, voice, mix, CTA texts
  reels/<episode>/               reel.json with "series": "<id>", screens/, voice/, render
engine/src/shots/explain.tsx     the explainer shots
engine/src/components/           Explain.tsx (stage, tiles, arrows), Icon.tsx, SeriesHeader.tsx
```

A new episode is a new folder in `reels/`. The series file gives it the header, the
layout, the voice and the closing slide; the episode adds `episode`, `chapters` and
`scenes`. The worked example is DuckBug's «DuckBug объясняет», episode 1: RAG.

## What makes an episode

1. **One concept, one running example.** Pick a question a developer would really ask
   and carry it through every step (the RAG episode follows one support question from
   the document to the answer).
2. **Chapters.** 4 or 5 named parts shown in the header with a progress bar: why it
   exists, how it is built, how it runs, where it breaks, recap.
3. **A picture for every sentence.** Each line of narration changes the stage: a tile
   appears, an arrow draws, a row lights up. Consecutive scenes build one picture (the
   `-1` convention below).
4. **Honest limits.** One chapter is about where the thing fails. No magic.
5. **The ending is fixed in shape, not in words:** recap in one line, then a real
   product feature that connects to the concept, shown on real screenshots, then the
   `cta` slide whose headline, feature line and button are written for this episode and
   lure with that feature (DuckBug: «Заведи базу знаний своего проекта на DuckBug.io»).
   The domain stays on screen at least 1.5 s. Claim only what the captured screens show.
   No "free" line.

## Steps

1. **Research the concept** well enough to explain it without hand-waving; write down
   every factual claim and check it. Wrong technical content is worse than a dull episode.
2. **Find the product hook.** Open the app read-only, find the section that relates to
   the concept, capture it (`npm run capture -- <screen> --reel <episode>`), and write the
   one or two sentences the screens support. If nothing supports a strong claim, say so
   to the user and offer the weaker true one.
3. **Write the script** with the shape below, then the Humanizer pass
   (`references/script.md`). Show the user the script and the tells you removed.
4. **Lay out the scenes**: one line, one scene, one shot from the catalog below. Give
   each scene a `chapter`.
5. **Voice, validate, render, QA** as for any reel, with `--reel <episode>`. A long
   episode means many voice clips and the speech service throttles: run
   `VOICE_PAUSE=12 npm run voice -- --reel <episode>` (about 15 s a clip, steady) rather
   than retrying in bursts. Finished clips are saved as they come.
6. **Fit and reading time**: `npm run fit -- --reel <episode>` and the reading-time
   errors of `validate` must both be clean before the final render.
7. **Compare with the reference style**: a beat on every line, the header always
   readable, captions under the stage, nothing important in the bottom 320 px.

## Rules specific to a series

- Layout `explainer`: header on top, stage in the middle (290 to 1270 px), captions
  under it (from 1340 px). The phone, when it appears, is small enough to fit the stage
  (`camera.zoom` about 0.68, `at {x 0.5, y 0.405}`).
- An explainer holds a picture while a sentence is read, so `npm run deadframes` uses
  calmer defaults for this layout (1.6 s, 1.5% of pixels: a short label is held about
  1.5 s on purpose so it can be read). It must still find nothing: every line needs a
  visible change, and a held picture needs its float and drift.
- `npm run blankframes` is calmer here too (0.4% instead of 1.5%): the picture is built up
  from one white tile on an off-white ground, which is not an empty frame. Start a scene
  with its first element already there (`"at": -1`) so a cut never lands on a bare stage.
- The first scene is the `sting` (series title, episode title) and the last is `cta`;
  both hide the header with `"header": false`. The `cover` of promo reels is optional
  here: the sting is the first frame.
- Brand colours only (tokens). A reference video in another palette is a reference for
  structure and pacing, not for colour.
- **Everything fits and can be read.** Pictures keep 64 px side margins; text shrinks or
  wraps, it is never cut. Every text on the stage stays long enough to be read
  (`validate` enforces the reading-time rule as an error in this layout). Prefer showing
  a text on the first word of its line and holding the scene to speeding up.
- The series voice is slower than in promo reels (DuckBug: `+8%` against `+15%`): the
  viewer is learning.
- Words on the stage are short labels (1 to 3 words). Sentences belong to the narration;
  the only long text on stage is what the example needs (a question, an answer).
- Stamps (DuckBug: «мимо», «пусто», «сверено») are verdicts, at most one per scene.
- English terms keep their spelling on screen and get a pronunciation in `pronunciations`
  of `brand.json` (DuckBug: `RAG` is «рэг», `top-k` «топ-кей»).
- Stress the voice gets wrong is fixed by rephrasing (`references/script.md`); test a
  doubtful word with `npm run pron` before anything depends on it.
- Every episode README lists the factual claims and where the product hook is visible.

## Script shape (90 to 150 s, about 200 to 300 words, 28 to 40 lines)

| Chapter | Share | Job | Lines |
|---|---|---|---|
| Sting | 2 s | «<series title>: X.» | 1 |
| Why | 20% | the everyday problem, shown on the running example, then the one-line idea | 6 to 8 |
| How it is built | 20% | the preparation step by step | 5 to 7 |
| How it runs | 20% | one request travelling through the system | 6 to 8 |
| Where it breaks | 20% | 3 or 4 honest limits and what people do about them | 5 to 7 |
| Recap and product | 15% | the whole thing in one line; the feature on real screens; the `cta` slide | 4 to 5 |

- One line is one scene: 3 to 9 words. Longer lines only when a sentence cannot be
  split without losing sense.
- Define a term the moment you use it, in plain words (DuckBug: «Это эмбеддинг: числа,
  которые описывают смысл текста»).
- Keep the example concrete and the same all the way through.
- The CTA line names the domain and the feature of this episode.
- All house rules apply: no long dashes, no on-screen full stops, no rhetorical
  questions, numbers that agree, the product name spoken as in `pronunciations`.

## Series config: `<project>/series/<id>.json`

Resolved like `brand/` and `reels/`: in the project folder (`videos/`, or
`DUCKREEL_PROJECT`). Defaults for every episode; the episode's `reel.json` overrides any
top-level field (a shallow merge: a reel's `voice` replaces the series' `voice` whole).

| Field | Meaning |
|---|---|
| `seriesTitle` | rubric name in the header and the sting (DuckBug: «DuckBug объясняет») |
| `episodeLabel` | the word before the episode number in the header (default `episode`); without `episode.number` nothing is shown, for a series with no order |
| `logo` | header and sting logo, a path under the project (default: the brand's `logo`; `null` for none) |
| `layout` | `explainer` |
| `tileStyle` | `icon` (default: a line icon in a white square) or `object` (an illustrated object per concept, the brand logo plays the model; `engine/src/components/Glyph.tsx`) |
| `feed` | `true`: laid out for a feed's safe area (captions at 1070, the header in a strip under them, the stage drawn into y 250–1050); see "Feed safe area" in the skill |
| `voice`, `music`, `musicVolume`, `musicDuck`, `sfxVolume`, `highlight` | as in any reel |
| `cta` | defaults of the closing slide: `headline`, `feature`, `domain`, `button`, `logo` (domain, button and logo fall back to the brand's); the `cta` of the last scene overrides any of them |

The DuckBug example:

```json
{
  "seriesTitle": "DuckBug объясняет",
  "layout": "explainer",
  "tileStyle": "object",
  "feed": true, "captionTop": 1070, "captionInset": 130,
  "voice": {"name": "ru-RU-SvetlanaNeural", "rate": "+8%"},
  "music": "music/bed.wav", "musicVolume": 0.28, "musicDuck": 0.09, "sfxVolume": 0.3,
  "highlight": "C",
  "cta": {"headline": "Попробуй", "button": "Открыть"}
}
```

Episode `reel.json` adds: `"series": "<id>"`, `composition`, `output`,
`episode {number (optional), title, subtitle}`, `chapters [names]`, optional `screens` and
`callouts` for the product part, and `scenes` (each with `chapter: <index>`).

## Layout rules the engine checks

- Safe area: 64 px on each side. Shots lay themselves out inside it and size text with
  `fit()`; long tile labels wrap. `npm run fit` renders the settled frame of every
  explainer scene in QA mode and measures the real glyphs: anything outside the safe
  area or a clipped text fails it. Stills go to `out/fit/<name>/`; `sheets` runs it too.
  Mark intended clipping with `data-clip="ok"`.
- Reading time: max(1.2 s, 0.35 s per word + 0.6 s) for every text on the stage,
  counted from the moment it is fully visible to the end of the scene (plus following
  scenes that keep it with `-1`). Typed text counts from the end of typing. A caption
  needs 0.3 s per word + 0.3 s. Fix by showing the text earlier, adding `hold`, or
  cutting words.

## Build-up convention

Every beat field is a word index. In the explainer shots `-1` means "already on screen
when the scene starts" and an omitted beat means "not in this scene". That is how
several lines build one picture: the first scene cuts the document (`"cutAt": 1`), the
next shows it already cut and adds numbers (`"cutAt": -1, "vectorsAt": 2`), and so on.
Repeat the same data (`doc`, `rows`, `question`) in each of those scenes.

## Shot catalog (`engine/src/shots/explain.tsx`)

| Shot | Picture | JSON |
|---|---|---|
| `sting` | logo lands, series title types, episode title pops with a marker stroke | `titleAt`, `episodeAt`; texts from the series and `episode` |
| `tiles` | 1 to 4 icon tiles with labels; signs between them; a stamp | `title`, `tiles [{icon, label, at, tone, activeAt}]`, `between [{text, at, tone}]`, `stamp {text, at, delay, tone}` (`delay` in frames lands the stamp inside a reading hold) |
| `flow` | a pipeline of tiles joined by arrows that draw themselves; a tile can light up | `title`, `nodes [{icon, label, at, activeAt, tone}]`, `wrap`, `stamp` |
| `steps` | a numbered list; rows arrive on their words, one is active | `title`, `rows [{text, note, at, icon, tone}]`, `activeAt [word per row]` or `active` |
| `split` | a document is cut into chunks, each gets a row of numbers, they drop into a store | `doc {title, lines[]}`, `at`, `cutAt`, `vectorsAt`, `noteAt` + `note`, `storeAt` + `store {icon, label}` |
| `rank` | a table of rows with bars growing to a score; the best `top` rows get a check | `title`, `query`, `rows [{label, score}]`, `at`, `barsAt`, `pickAt`, `top` |
| `chat` | a question bubble and an answer bubble that type themselves; three typing dots before the answer; source chips; a stamp | `question {text, at}`, `typing {at}`, `answer {text, at, tone}`, `sources {labels[], at}`, `stamp` |
| `card` | a titled card assembled row by row (a prompt, a request, a config) | `title`, `icon`, `at`, `rows [{tag, text, at, tone}]` |
| `phone` | the real app, small, inside the stage | `camera {zoom 0.68, at {x 0.5, y 0.405}}`, `callouts` as in promo reels |
| `cta` | closing slide: headline, a feature line under it, the domain typed into a plate, a button | `cta {headline, feature, button}` over the series defaults; `headlineAt`, `featureAt`, `domainAt`, `buttonAt`; `cy` moves the card (0.4 in this layout) |

A list told across several scenes (pitfalls, steps) puts `"point": {"n": 1, "text": "нет документа"}` on each
scene: a numbered pill on top of the stage shows where one point ends and the next begins;
`"keep": true` on a scene that goes on with the same point keeps the pill still.

Tones: `brand`, `ink`, `positive`, `danger`, `muted`. Icons are listed in
`engine/src/components/Icon.tsx`; add a path there for a new one.

Which shot for which sentence:

- a thing or an actor is introduced: `tiles`
- A is not B, A is like B: `tiles` with a sign between
- something moves through stages: `flow`
- a named list (the letters of an abbreviation, the limits, the recap): `steps` or `flow`
- data changes shape (text to chunks to numbers): `split`
- choosing the best of several: `rank`
- what the user sees: `chat`
- what the system sends: `card`

Not built yet: a before and after split screen, a timeline, code with a highlighted
line, a graph of nodes with a moving token, a quiz frame.

## Where the format comes from

The format was modelled on a dark explainer reel. Taken from it: a persistent header
with the chapter and a segmented progress bar, one picture per sentence in the upper two
thirds, captions under the picture, stamps for verdicts, tables with growing bars,
pipelines with arrows, a numbered recap. Deliberately different: the brand's light theme
and tokens, flat icon tiles instead of illustrated 3D objects, the marker highlight in
captions instead of a coloured current word, a product feature and the CTA slide instead
of a subscribe card.
