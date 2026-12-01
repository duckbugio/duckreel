# Shot catalog

`"shot"` in a scene selects a component in `engine/src/shots/`. Word indexes count
from 0 by spaces in `caption`. Field-by-field reference: `videos/README.md` and the
header comment of each shot file.

| Shot | What happens | Good for | Key fields |
|---|---|---|---|
| `swarm` | UI pieces drift at different depths, then get sucked into one point | hook: "it piles up" | `items[]`, `sink` |
| `deck` | a big number rolls up and lands on its word; cards are dealt into a fan, faster and faster; a wave keeps riffling through it | "N things" | `counter{to, at, label, color, labelColor}`, `cards[]`, `dealAt`, `waveAt` |
| `phone` | 3D phone, camera and everything in the recipes below | any screen | see recipes |
| `versus` | a drawn laptop pops in, gets struck through, falls | "you do not need X" | `strikeAt` |
| `outro` | logo card lands, the title types, recap cards fly in from the corners, a seal stamps on a word | recap card; not the ending of a feature reel (that is `cta`) | `outro{title, subtitle, logo}`, `recap[]`, `recapAt`, `recapStagger`, `subtitleAt`, `sealAt` |
| `poster` | big kinetic typography: a huge word lands letter by letter, answer rows where the wrong ones get struck and the right one fills, two stacked words with a rule between them, a timer bar for the pause to think, rows of dim words sliding behind an end card, pictures of the project rising along an edge | word-first reels without an app: a quiz, a word of the day, "this or that" | `big{text, at, y, max, fromY, fromMax, tone, count{from, to, decimals, prefix, suffix, at, frames}}`, `sub`, `kicker`, `options{top, rows[{tag, text, at, wrongAt, rightAt}]}`, `versus{top, rows[{label, word, at, wordAt, ruleAt, tone}]}`, `timer{at, delay, frames}`, `wordwall{words, accent}`, `art[{layers[{src, at, from}], w, h, top/bottom, at, outAt, enter}]`, `snow`, `glow{color, at, y}`, `photo{src, dim, credit}`, `button{text, done, at, tapAt, y}`, `logo`, `handle`, `rings` |
| `cta` | logo, the feature name with a marker stroke, one line about it, the domain typed into a plate, a brand button that gets tapped; rings keep spreading | last slide, the only sign-off | `cta{headline, feature, kicker, domain, button, logo}` (the last three default to the brand's), `headlineAt`, `featureAt`, `kickerAt`, `domainAt`, `buttonAt` |

Explainer shots (`sting`, `tiles`, `flow`, `steps`, `split`, `rank`, `chat`, `card`) and the
`explainer` layout belong to the series format: see `references/series.md`.

## Recipes inside `phone`

| Recipe | JSON | Notes |
|---|---|---|
| Rise: the phone flies up lying flat and stands | `"enter": "rise"`, usually with `"transition": "push-up"` | also `spin`, `drop` |
| Callout pop: a UI element lifts out of the phone | `callouts: [{id, at, to, w, tilt}]` | the source rises on the phone screen (mark presets, see motion.md); exit is automatic, or `"exit": "return"` to fly back into the phone |
| Expand: the next scene opens out of this card | next scene `"transition": "expand", "expandFrom": "<id>"` | the UI is the transition; once per reel |
| Breath: the reel holds still for a beat before the payoff | `"breath": true, "hold": 0.5`, often with a `hush` | the only stillness `deadframes` allows |
| Hero card with marks: the phone lies down, one card comes forward, marker strokes land on its parts word by word and the card nods | callout with `marks: [{id, at, style}]`, `camera.rx 32`, `defocus 0.5` | the readable way to show small UI |
| Chip out of a hero | `{"id": "review", "from": "prCard1", ...}` | flies out of the card instead of the phone |
| Build-up across lines | `"stay": true` now, `"at": -1` in the next scene with the same `to`, `w`, `tilt` | float is continuous across the cut |
| Cards from another screen | callouts whose screen is not on the phone; marks on small `"cutout": "none"` rects | they rise from below; proof like "the reviewer took 3 min" |
| Tap on the screen | `taps: [{id, at}]` | touch dot, ripple, row flash, camera punch |
| Sheet: a second screenshot slides up | `sheet: {screen, top, openAt}`; later scenes omit `openAt`; `closeAt` closes | `top` is the sheet's top edge in screenshot px |
| Push-in after the tap | `camera.then: {when, zoom, focus, at}` | second beat for a long line |
| Side-by-side tiles | `camera: {zoom 0.92, at.x 0.34, ry 22}` and staggered callouts | one tile per word |
| Meter: a ring fills while a value counts | `meter: {at, until, to, minutes, parts, label, size}` | `minutes` and `parts` read from the screen; one segment per part |
| State change: an element turns into its next state (DuckBug: «Слить» becomes a purple «Слито») | on a callout `after: {at, delay, fill, label, icon}`; on the phone screen `states: [{id, at, delay, fill, label, icon}]`; `at: -1` means already changed | the new face is drawn by the engine in the element's own shape, fill is a STYLE token |
| Payoff: hero button, riser, tap, the button changes state («Слито в main»), confetti from it, sheet closes, camera releases | callout `tapAt` and `after`, scene `states`, `confetti`, `sheet.closeAt`, `camera.then`, `hold 0.9` | once per reel; later scenes keep the new state with `at: -1` |

## Building blocks (`engine/src/components`)

`Phone` (pose, sheet, in-screen rings and touches), `Crop` (a callout as a transparent
cutout with a shape-following shadow and `marks`), `Caption` (karaoke), `Background`,
and in `Fx`: `TouchDot`, `Confetti`, `Toast`, `Meter`, `Typing`.

## Adding a shot

1. `engine/src/shots/<Name>Shot.tsx` exports `{ component, sfx }`. Read fields with
   `field(scene, "key", fallback)` and time everything with `scene.w(i)`.
2. Document the JSON in the file header, register it in `shots/index.ts`, and add its
   name and word-index fields to `scripts/validate.mjs`.
3. It must be alive on every frame and finish its exit by `scene.frames`, or keep
   going when the next scene has a transition.
4. Add a row to this file.

## Not built yet

A scrolling list inside the phone, a before and after split, bars growing from real
numbers, a notification stack, a zoom-out "map" of every shot of the reel.

## Poster reels

`poster` draws nothing about a product: every word is in `reel.json` and every picture is a file of
the project under `brand/` (for example `brand/art/skyline.svg`), named in `art[].layers[].src`.
Layers of one `art` item share a size and move as one frame; a layer with its own `at` drops in
from `from` px (a sheet into a sleeve). Build a multi-part drawing as one flat shape (merge the
parts in an SVG mask, then apply opacity once), or overlapping translucent parts show through.
Text on the accent colour turns dark by itself when the accent is light. Make frame 0 complete
(`at: -1` on the word, the plate and the logo): it is the cover, exported with
`npx remotion still src/index.ts <composition> <file>.png --frame=0`.

A number is counted, not typed: `count` on `big` runs from `from` to `to` with ticks and lands with a thud;
the caption says the number in words. `glow` is a mood light behind the picture, its colour comes from the reel.

### Feed safe area

The zones, the caption rules and the checks are in the skill ("Feed safe area"). In this shot: the
side margin is 110 px, a small title sits at `y` 0.18 with `max` 96, three answer rows start at
`top` 465, a timer at `y` 1030, a front picture ends by 1050 px, and the series sets
`"captionTop": 1070, "captionInset": 130`. A picture may run to the bottom edge, its readable part
(a sign) stays above 1700 px.

### Background per rubric

`"background": {"pattern": ...}` in the reel or its series picks the paper behind every scene
(`engine/src/components/Background.tsx`): `dots` (default), `grid`, `lines`, `cross`, `contour`
(map lines), `halftone`, `rays`, `glyph` (a huge outlined sign, `text`), `words` (faint slanted rows
of a name sliding sideways: `text` is `"name|rubric"`, `strength` 1 by default, 0.5 for a whisper),
`none`. `tint` recolours the two soft blobs. `words` with the channel's name and the rubric makes a
watermark and tells rubrics apart; it renders slower than the others. Preview one without editing
files: `--props='{"background":{"pattern":"contour"}}'`.

### Quiz rule

While the question is asked the caption highlights none of the options, and the right answer does
not sit in the same place in every reel.

### Ending of a poster reel

Two beats: the question to the viewer with the comment ask, then a subscribe scene: `logo`,
`handle` and a `button` that is tapped on the word and turns into its `done` state. The line names
what comes next and starts with a connective from the previous slide ("And subscribe, a new word
is coming"). Promise only what the plan holds. The opening line is a real question in words, not
an imperative ("What is X?", not "Guess what X is").

A front picture (`art` with `enter: "pop"`) breathes and drifts with `sway` 1; with a smaller
`sway` a diagram that is held for several lines stands still and `deadframes` fails. Read the whole
`deadframes` report, not its last lines.
