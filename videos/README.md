# Engine and project folder

Short vertical promo reels about an app's features, and episodes of explainer series
that teach one technical concept, rendered with [Remotion](https://www.remotion.dev/). The rules for making them are the
[`duckreel`](../skills/duckreel/SKILL.md) skill; this folder is the tool plus an empty project:
your brand and your reels. A worked example (DuckBug's brand notes and a reel
script) is in [`../examples/duckbug`](../examples/duckbug/README.md). To start, see
[Set up for your app](#set-up-for-your-app).

```text
videos/
  engine/                     shared by every reel; knows nothing about a product
    src/                      shots, components, motion/shadow presets, STYLE tokens
    scripts/                  voice, capture, grid, cutouts, validate, render, sheets, deadframes, phonecheck, fit, pron, sfx
    brand.defaults.json       neutral values for whatever brand.json leaves out
    package.json, requirements.txt
  brand/                      your project (or DUCKREEL_PROJECT/brand, see below)
    brand.json                colours, font, logo, domain, voice, language, pronunciations
    logo.png
    README.md                 brand notes: glossary, how the name is written and spoken
  series/                     optional: <id>.json, defaults shared by the episodes of a series (title, layout, voice, CTA)
  reels/
    <name>/                   one reel: reel.json, screens/, voice/, voice.json, values.json, the render, README
  out/                        scratch: QA sheets, cutout previews (not committed)
```

## Prerequisites

| Need | For | Notes |
|---|---|---|
| Node 20+ | the engine (Remotion 4) | `npm ci` downloads a headless Chrome on first render |
| ffmpeg, ffprobe | voice clips, mastering, QA | on the `PATH` |
| Python 3.11+ | voice, cutouts, QA | a venv in `engine/.venv` |
| network | `npm run voice`, fonts | the voice is Microsoft's online service; the font comes from Google Fonts at render time |
| macOS with Xcode | `npm run capture`, numbers read off the screen | optional: rendering works anywhere, and screenshots can come from another tool |
| faster-whisper | `npm run asrcheck` | optional: `requirements-asr.txt`, the Whisper `small` model (about 480 MB) downloads on first run |

```bash
cd videos/engine
npm ci
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/pip install -r requirements-asr.txt   # optional, for npm run asrcheck
npm run check                                    # types pass (validate needs a reel: see below)
```

## Set up for your app

1. **Get the repository.** Fork or clone it; `videos/` is the tool and stays next to
   the skill. Your brand and reels live in `videos/brand/` and `videos/reels/`, or in
   a folder of your own repository ([`DUCKREEL_PROJECT`](#keep-your-reels-in-your-own-repository)).
2. **Install the skill** where your agent finds it:
   - working inside this repository: nothing to do, `.claude/skills/duckreel` and
     `.agents/skills/duckreel` are symlinks to `skills/duckreel`;
   - for every project of yours: `cp -R skills/duckreel ~/.claude/skills/` (or your
     agent's user skill folder). The skill is only the rules; run the engine from
     `<clone>/videos/engine`.
3. **Write the brand.** Create `brand/brand.json` ([reference](#brandjson-reference)):
   name, domain, the four accent steps of your app's colour, the voice and `language`,
   `pronunciations` for names the voice misreads. Put your square app icon in
   `brand/logo.png`. Fill in `brand/README.md` with your product's words (keep the
   "say / not / meaning" table: the skill reads it before writing a script).
   [`examples/duckbug/brand`](../examples/duckbug/brand/README.md) is a filled-in pair.
4. **Start the first reel from screenshots** (from `videos/engine`).

   ```bash
   mkdir -p ../reels/inbox/screens
   npm run capture -- list --reel inbox      # iOS simulator, or copy PNGs into screens/
   ```

   Screenshots are 1206×2622 PNG (an iPhone Pro simulator). Other sizes only warn in
   `validate`, but the phone mock-up is built for that size. Then a minimal
   `reels/inbox/reel.json`, which renders as it is once the voice is synthesized:

   ```json
   {
     "composition": "Inbox",
     "output": "inbox",
     "music": "music/bed.wav",
     "musicVolume": 0.32,
     "musicDuck": 0.11,
     "sfxVolume": 0.35,
     "screens": { "list": "screens/list.png" },
     "callouts": {
       "row": { "screen": "list", "x": 30, "y": 965, "w": 1160, "h": 760, "cutout": "rect" }
     },
     "scenes": [
       {
         "id": "s1",
         "caption": "Every request on *one screen*.",
         "shot": "phone",
         "screen": "list",
         "enter": "rise",
         "callouts": [{ "id": "row", "at": 3, "to": { "x": 0.5, "y": 0.45 }, "w": 820 }]
       },
       {
         "id": "s2",
         "caption": "Try the inbox on example.app.",
         "shot": "cta",
         "transition": "wipe",
         "hold": 1.8,
         "cta": { "headline": "Inbox", "feature": "every request on one screen" },
         "headlineAt": 2,
         "domainAt": 4,
         "buttonAt": 4
       }
     ]
   }
   ```

   ```bash
   npm run grid -- list --reel inbox         # pixel grid, to read callout rectangles
   npm run voice -- --reel inbox
   npm run validate -- --reel inbox          # warnings tell you what a real reel still needs
   npm run studio                            # live preview
   ```

   The domain, the button and the logo of the `cta` come from `brand.json`. From here
   ask your agent for the reel ("make a promo reel about the inbox"): the skill takes it
   through the script, the scenes, the render and QA.

`npm run validate` checks the brand too: colours are `#rrggbb`, the logo exists, the
font has the weights and subsets the engine needs. Without `brand/brand.json` the engine
runs on neutral defaults (blue accent, no logo, an English voice) and says so.

## Keep your reels in your own repository

The engine looks for `brand/`, `series/` and `reels/` next to itself (`videos/`). To keep them in
your app's repository instead, point it at that folder; the engine stays in its clone:

```bash
export DUCKREEL_PROJECT=~/code/my-app/promo   # holds brand/, series/ and reels/; out/ is created there
cd ~/code/duckreel/videos/engine
npm run validate -- --reel inbox
npm run render -- --reel inbox                # writes ~/code/my-app/promo/reels/inbox/inbox.mp4
```

Every command reads the variable (Node, Python and shell scripts alike).

## `brand.json` reference

Every field is optional; what is missing comes from `engine/brand.defaults.json`.

| Field | Meaning | DuckBug |
|---|---|---|
| `name` | product name, for your own reference | `DuckBug` |
| `domain` | what the `cta` types when the reel gives no `cta.domain` | `DuckBug.io` |
| `logo` | path under `videos/`; on the cover, the `cta` and the `outro`. `null`: no logo | `brand/logo.png` |
| `language` | language of the script: Whisper in `asrcheck` listens in it, the number check runs for `ru` only. A reel may override it with its own `language` | `ru` |
| `colors` | `accent`, `accentDeep`, `accentLight`, `accentPale` (four steps of the brand hue), `positive`, `warning`, `danger`, and the neutrals `bg`, `dot`, `ink`, `muted`, `soft`. They are the `STYLE` tokens and the names `recolor` accepts | purple accents, the UI kit's status colours |
| `font` | `{family, subsets}`: a [Google Fonts](https://fonts.google.com/) family with weights 600, 700 and 800 in those subsets | Montserrat, `cyrillic` + `latin` |
| `voice` | `{name, rate}`: an edge-tts voice (`.venv/bin/edge-tts --list-voices`), used when a reel has no `voice` | `ru-RU-SvetlanaNeural`, `+15%` |
| `cta.button` | button label of the `cta` when the reel gives none; `null`: no button | «Попробовать» |
| `units` | `{hour, minute}`: unit letters of durations the engine draws | `ч`, `м` |
| `pronunciations` | caption word to ONE spoken word without spaces, for what the voice misreads | `"CI": "си-ай"`, `"DuckBug.io": "Дакбаг"` |
| `asr` | `{model, aliases}`: Whisper model size, and extra "as Whisper writes it" to "as the script spells it" pairs on top of `pronunciations` | `small`; `pull` to «пулл» |
| `ocrLanguages` | macOS Vision languages for numbers read off the screen | `ru-RU`, `en-US` |
| `defaultReel` | the reel used without `--reel`; without it, the only reel there is | `pull-requests` |

Language: Russian is the fully supported path. In another language the voice, the
captions, the font and the render work the same; `asrcheck` falls back to plain
similarity without the number check, `as: "minutes"` reads only ч м с and h m s, and the
Humanizer phrase lists of the skill are Russian (see Language in the skill's
`references/script.md`).

## Commands

Run from `videos/engine`. All take `--reel <name>` (default: `defaultReel` of `brand.json`, else the only reel), passed
after `--`: `npm run render -- --reel inbox`.

| Command | Does |
|---|---|
| `npm run capture -- <screen>` | clean simulator screenshot into `reels/<name>/screens/<screen>.png` (9:41 status bar). `SIM=<udid>` picks a simulator |
| `npm run grid -- <screen>` | pixel grid over a screenshot into `out/grid-<screen>.png`, to read callout rectangles |
| `npm run voice [-- s3 s7]` | synthesizes voice clips and word timings for all or some scenes. `VOICE_PAUSE=12` paces the requests for a long script (the service throttles bursts); timings are saved after every clip |
| `npm run cutouts` | cuts callouts out of the screenshots; previews in `out/cutouts/<name>/_all.png` |
| `npm run validate` | prepares generated files, checks `reel.json`, prints values read from the screens. Runs before `render`, `studio`, `still` |
| `npm run studio` | live preview |
| `npm run render` | renders and masters to -16 LUFS into `reels/<name>/<output>.mp4` (temp file, checked, then moved in; `OUTPUT=<name>` for a new cut) |
| `npm run sheets` | contact sheets per scene into `out/qa/<name>/`, then the `fit` check |
| `npm run deadframes` | finds stretches where nothing moves (0.6 s by default, 1.6 s in the `explainer` layout) |
| `npm run fit` | explainer scenes: renders the settled frame of each in QA mode and fails if anything leaves the 64 px safe area or a text is clipped; stills in `out/fit/<name>/` |
| `npm run pron -- "text" ...` | test clips of doubtful words into `out/pron/` for a person to hear, in the reel's voice |
| `npm run readcheck` | checks that every text the engine draws stays on screen long enough to read (letters / 15 + 1.5 s) |
| `npm run blankframes` | finds runs of frames with only background (an empty transition) |
| `npm run soundsheet` | prints the sound plan per scene: cues, families, ducking, hushes, J/L-cuts |
| `npm run asrcheck [-- --mix]` | Whisper checks every voice clip (and the finished reel) against the script, in the configured language; numbers are checked for Russian only; needs `pip install -r requirements-asr.txt` |
| `npm run cover` | writes `<output>-cover.png` (frame 0) next to the mp4 and checks it; `--variants` renders `coverVariants` into `out/cover-variants/<name>/` |
| `npm run phonecheck` | checks that the phone body is on every frame and never switches on or off |
| `npm run sfx` | re-synthesizes the sound effects and the music bed |
| `npm run check` | type check |

## What is committed and what is generated

| Files | Status | Why |
|---|---|---|
| `brand/brand.json`, `brand/logo.png`, `brand/README.md` | committed | the project's brand |
| `series/<id>.json` | committed | defaults of a series |
| `reels/<name>/reel.json`, `screens/` | committed | the source of the reel |
| `reels/<name>/voice/*.mp3`, `voice.json` | committed | the speech service is remote and not reproducible; timings must match the audio |
| `reels/<name>/values.json` | committed | cache of numbers read off the screens, keyed by screenshot hash; lets machines without macOS render |
| `reels/<name>/<output>.mp4` | committed | the deliverable. Re-renders add about 19 MB of history each; move renders to Git LFS or release assets if that becomes a problem |
| `engine/public/`, `engine/src/generated/` | generated | cutouts, recoloured screens, sound, the brand and the registry of reels: deterministic, rebuilt by `validate` |
| `out/` | scratch | previews and QA sheets |

## Make a new reel

1. `mkdir -p reels/<name>` and start from the minimal `reel.json` above or from an
   existing reel's. Set `composition` (a unique id) and `output` (the file name).
2. Capture screens with `npm run capture -- <screen> --reel <name>` and list them in
   `"screens"`.
3. Write the scenes, then `npm run voice -- --reel <name>` and
   `npm run validate -- --reel <name>`.
4. `npm run render -- --reel <name>`, then `deadframes`, `phonecheck` and `sheets`.
5. Add `reels/<name>/README.md` with the script, the sources of every number and a
   note about any real data in the screens.

No engine edit is needed: the engine discovers every folder in `reels/` that has a
`reel.json`.

## Series and layouts

A reel may belong to a series: `"series": "<id>"` loads `series/<id>.json` (in the
project folder, next to `brand/` and `reels/`) as defaults that the reel overrides,
field by field at the top level. A series sets `seriesTitle`, `episodeLabel`, `logo`
(default: the brand's), `layout`, voice and mix, and `cta`, the default texts of the
closing slide (a scene's own `cta` overrides them).

`layout` is `promo` (default: captions on top, phone-first) or `explainer` (a header
with the series title, the episode and the chapter progress on top, the stage in the
middle, captions under it). An explainer reel also has `episode {number, title,
subtitle}`, `chapters [names]`, and each scene a `chapter` index; a scene hides the
header with `"header": false`. In this layout `validate` checks the reading time of
every text on the stage as an error, and `npm run fit` checks that every picture stays
inside the safe area.

`tileStyle` picks how the concept tiles of the explainer shots (`tiles`, `flow`, the store
of `split`) look: `icon` (default) is a line icon in a white square; `object` draws an
illustrated object instead (a stack of pages for `doc`, torn strips for `chunk`, the brand
logo with a sparkle for `model`, and so on, see `engine/src/components/Glyph.tsx`). An
icon with no drawing keeps the square, and `validate` warns about it.

A list told across several scenes (pitfalls, steps) marks each scene with `"point": {"n": 1,
"text": "нет документа"}`: a numbered pill on top of the stage, so the viewer sees
where one point ends and the next begins. `"keep": true` on a scene that goes on with the same
point keeps the pill still instead of popping it again. `episode.number` is optional: without
it the header shows the episode title only.

`"feed": true` (reel or series) lays a reel out for a feed's safe area (see "Feed safe area" in
the skill): in `promo` the captions sit right under the feed header (270, inset 110) and every
shot is drawn through one uniform fit into x 110–970, y 440–1540; in `explainer` the captions
move to 1070 (inset 130), the series header moves to a strip under them (left of the buttons)
and the stage is drawn into y 250–1050. Reels without the flag render as before.

```json
{
  "series": "explains",
  "composition": "ExplainsRag",
  "output": "rag",
  "episode": { "number": 1, "title": "RAG", "subtitle": "how a model reads your documents" },
  "chapters": ["Why", "Index", "Query", "Limits", "Recap"],
  "scenes": [
    { "id": "s1", "chapter": 0, "caption": "Acme explains: *RAG*.", "shot": "sting", "header": false, "titleAt": 0, "episodeAt": 2 }
  ]
}
```

Explainer shots (`sting`, `tiles`, `flow`, `steps`, `split`, `rank`, `chat`, `card`)
document their fields in `engine/src/shots/explain.tsx` and in the skill's
[`references/series.md`](../skills/duckreel/references/series.md). In them a beat of
`-1` means "already on screen", so several scenes build one picture.

## `reel.json` reference

Top level: `composition`, `output`, `voice {name, rate}` and `language` (both optional:
the brand's are the default), `music` (file under the
generated `shared/` assets, or `null`), `musicVolume`, `musicDuck`, `sfxVolume`,
`highlight` (preset name, default `C`), `recolor`, `screens`, `callouts`, `scenes`.
A reel of a series adds `series`, `layout`, `episode`, `chapters` (see
[Series and layouts](#series-and-layouts)); `screens` and `callouts` are optional there.

### Callouts

A named rectangle on a screenshot, in screenshot pixels. A loose rectangle is enough:
the cutout step finds the element's edge, fits a rounded shape and drops neighbours.

```json
"ci":      { "screen": "list", "x": 140, "y": 2032, "w": 148, "h": 80 },
"prCard1": { "screen": "list", "x": 30, "y": 1750, "w": 1160, "h": 490, "cutout": "rect" }
```

| Field | Meaning |
|---|---|
| `cutout` | `auto` (default) finds the element; `flood` keeps the raw mask (several shapes); `rect` uses the whole rectangle as a rounded card (list rows, loose text); `none` leaves it as is (rectangles used only for rings) |
| `tolerance` | 5: how much neighbouring pixels may differ and still be background |
| `edge` | 10: local contrast that counts as the element's edge |
| `pad` | 14: how far outside the rectangle to look for the edge |
| `radius`, `inset` | corner radius in screenshot px; pixels to shave off the edge |

### Recolour

`"recolor": [{ "from": "#1a7f37", "to": "positive", "tolerance": 16 }]` maps a flat
app colour to a colour token of the brand (or a hex) on every screen and cutout. Each pixel's
blend with white is kept, so white labels and icons stay clean.

### Values from the screen

```json
"to":      { "fromScreen": "openTile", "pattern": "^\\d+$" },
"minutes": { "sum": [ { "fromScreen": "runRev1Time", "as": "minutes" }, { "fromScreen": "runFixTime", "as": "minutes" } ] }
```

`as`: `number` (default), `minutes` («1ч 36м» or "1h 36m" is 96, «2м 50с» is 2.83), `text`.
`"value": 12` next to `fromScreen` is a manual override. `validate` prints every
reading and every sum: compare them with the screenshot yourself.

### Scenes

One scene is one caption line and one voice clip.

| Field | Meaning |
|---|---|
| `id` | `s1`, `s2`...; also the voice clip name |
| `caption` | shown and spoken. `*word*` marks the highlight. Keep the final «.» for the voice; it is not shown |
| `say` | what to speak instead, same number of words; normally `pronunciations` in `brand.json` is enough |
| `rate` | voice rate for this scene |
| `shot` | `swarm`, `deck`, `phone`, `versus`, `outro`, `cta`, and the explainer shots `sting`, `tiles`, `flow`, `steps`, `split`, `rank`, `chat`, `card` |
| `chapter`, `header` | explainer layout: index into `chapters`; `false` hides the series header (sting, CTA) |
| `transition` | how the scene enters: `cut` (default), `push-up`, `push-left`, `zoom`, `flip`, `wipe` |
| `hold` | seconds to stay after the last word |
| `sfx`, `autoSfx` | extra sound cues `[{at, delay, name, volume}]`; `false` silences the shot's own cues |

Every `at`-like field is a word index (from 0, split by spaces); `delay` is in frames.
Every `to` is the centre of an element in fractions of the frame; `w` is its width in
frame pixels.

`cta` scenes: `cta {headline, feature, kicker, domain, button, logo}` over the series'
`cta`; `domain`, `button` and `logo` default to the brand's (`"button": ""` leaves the
button out). `cy` moves the card vertically (0…1).

`phone` scenes: `screen`, `camera {zoom, rx, ry, rz, focus, at, then}`, `enter`,
`defocus`, `callouts [{id, at, delay, to, w, tilt, stay, from, marks, tapAt, vanish,
highlight, after}]`, `taps`, `sheet {screen, top, openAt, closeAt, closeDelay}`,
`meter {at, until, to, minutes, parts, label, size}`, `confetti`, `toast {text, at, y, tone}`,
`states [{id, at, delay, fill, label, icon}]` (an element of the screen redrawn in a new
state; the same object as `after` on a callout; `fill` is a `STYLE` token, `icon` is
`merge` or `check`, `at: -1` means already changed).
The other shots document their fields in the header of their file in
`engine/src/shots/` and in the skill's `references/shots.md`.

## Look and feel in one place

- Brand colours, font, logo, voice, pronunciations: `brand/brand.json`.
- Shadow preset, phone body (`STYLE.phone`: thickness and metal), caption size and
  highlight presets: `engine/src/timeline.ts`.
- Springs and easings: `engine/src/lib/motion.ts`.

## Third-party terms

Read these before you publish a reel or use the tool at work; none of it is legal advice.

- **Remotion** is not free for everyone. It is free for individuals and for companies of
  up to three people; a larger for-profit company needs a Remotion company licence. The
  terms: [remotion.dev/license](https://www.remotion.dev/license).
- **edge-tts** (LGPL-3.0) is an unofficial client of Microsoft Edge's online
  text-to-speech service. `npm run voice` sends the caption text to Microsoft and the
  clips come back under Microsoft's terms of use: check them before commercial use, or
  swap the voice step for a service you have a licence for.
- **Fonts.** No font files are shipped in this repository. The engine loads the family
  named in `brand.json` from Google Fonts at render time through
  `@remotion/google-fonts`. Montserrat, the default, is under the SIL Open Font License
  1.1. For any other family, check its licence on its Google Fonts page.
- **Whisper** (optional `asrcheck`): `faster-whisper` is MIT; check the licence of the
  model it downloads.
- **Sound effects and music** are synthesized by `engine/scripts/audio.py`: no samples.
- **The example project.** The DuckBug name and the texts in `examples/duckbug/` are
  DuckBug's and are not covered by the MIT licence: read them to learn how a reel is
  built, do not reuse them. DuckBug's screenshots, voice clips and renders are not in
  this repository.
- Ideas adapted from other skills and guides are credited in the skill's
  [`references/sources.md`](../skills/duckreel/references/sources.md).
