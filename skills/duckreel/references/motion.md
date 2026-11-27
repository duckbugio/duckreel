# Motion language

Presets live in `engine/src/lib/motion.ts`, tokens in `engine/src/timeline.ts`.
Use the names; do not add ad hoc numbers to a shot.

## Timing

| Thing | Value |
|---|---|
| format | 1080×1920, 30 fps |
| scene | 1.3 to 2.8 s; payoff up to 4.3 s; CTA up to 5 s |
| beat density | one visual beat every 1 to 2 s, landing on the word that names it |
| pauses | lead 0.04 s and gap 0.16 s per scene (`timeline.ts`) |
| card entrance | 8 to 12 frames, about 10% overshoot |
| stagger in a group | 2 to 4 frames; a deal accelerates; stretch it to fill a pause in the narration |
| exit | last 6 frames of the scene: fade, scale 0.8, 40 px up |
| holds | payoff at least 0.9 s; CTA 1.5 s with the domain on screen at least 1.5 s |

Rules:

- **Vary the pace.** An even pace reads flat. Run the proof lines with an acceleration
  (each scene a little shorter: fewer words, not faster voice) and give the reel one
  **breath** right before the payoff: `"breath": true` with `"hold": 0.5` on that scene.
  It is the only stillness `deadframes` lets through, and it is where a hush sits.
  `validate` prints the scene lengths as a line and warns on an even pace or no breath.
- **Motion lands on the word.** `"anticipate": 5` in `reel.json` starts every word-timed
  move (and its sound) 5 frames before the word, so the spring's peak meets the word
  instead of trailing it by 0.2 s. Captions still turn dark on the word itself. It is a
  reel-wide taste call: 0 (start on the word) or 4 to 6; show the owner both.
- **Nothing is ever still.** The camera drifts, cards float, the background scrolls.
  `npm run deadframes` must find nothing. A small beat (a ring, a nod) does not count
  for it: a real beat moves a card or the camera.
- **A scene longer than 2.5 s needs two beats** or a second camera move (`camera.then`).
- **One hero per frame.** If the phone is not the hero, lay it down and defocus it
  (`rx 32`, `defocus 0.5`) and bring a card forward.
- **Legible first.** UI text meant to be read is at least 32 px on the final frame.
  Lift it out of the phone as a cutout instead of zooming the phone. Cutouts are
  screenshot resolution: keep `w` under about 2.5 times the element's on-phone width.
- **Captions own the top band** (150 to 330 px). The phone is masked there; keep
  cards at `y >= 0.24`. The bottom 320 px is covered by the host app's UI.
- **One payoff element per beat.** Never show the same message twice on screen. When
  the button turns into «Слито в main», that is the payoff: the label slides in inside
  the button, the button pops a little, confetti starts from it. No toast, no second
  pill under it. `validate` warns when a scene has both a callout `after` and a `toast`.
- **Speed is acceleration.** Springs and bezier ease-outs, never linear for position
  or scale.
- **Read while it stands.** While marks land on a card, the camera has stopped: put
  marks after `camera.then` settles (about 20 frames), not during the move.
- **Exits are designed.** A card that came out of the phone can go back into it:
  `"exit": "return"` on a callout flies it back to its source in the last 10 frames
  (with a soft swish) instead of the default fade up.
- **Heroes are big.** At the payoff the hero takes at least a third of the frame
  height or 80% of its width; a reel uses at least four different camera poses
  (`validate` warns on both).

## Springs and easings

| Preset | Config | Use for |
|---|---|---|
| `SPRING.pop` | damping 12, mass 0.6, stiffness 170 | cards, chips, numbers landing |
| `SPRING.snappy` | damping 20, mass 0.7, stiffness 220 | sheet, highlight ring |
| `SPRING.smooth` | damping 200, 20 to 22 frames | camera moves, slide transitions |
| `SPRING.heavy` | damping 15, mass 1.15, stiffness 110 | phone landing, logo card |
| `EASE.out` | bezier(0.16, 1, 0.3, 1) | counters, rings, strokes |
| `EASE.inOut` | bezier(0.65, 0, 0.35, 1) | wipes, zoom transition, slow ring fill |
| `EASE.in` | bezier(0.7, 0, 0.84, 0) | things leaving |

## Camera (the phone is the camera)

A pose is `zoom, rx, ry, rz`, a `focus` (a callout to look at) and `at` (where it
lands in the frame). Zoom and tilt pivot around the focus.

| Move | Pose | When |
|---|---|---|
| establishing | zoom 0.98, rx 10, ry -12, rz -3, `enter: "rise"` | first time the phone appears |
| hero card, phone lying | zoom 0.9 to 0.98, at y 1.04, rx 32, `defocus 0.5` | reading details off a lifted card |
| side by side | zoom 0.92, at x 0.34, ry 22 | tiles flying out to the right |
| push-in | `camera.then` zoom 1.3 on a `focus` | after a tap, to follow the new screen |
| low angle on a button | zoom 1.05, focus at y 0.88, rx 34 | before the payoff tap |
| release | `then` zoom 0.9, rx 6, 8 frames after the tap | after the payoff |

Every scene changes the pose (flip the sign of `ry`, step the zoom 3 to 5%). Tilt at
most 12° when the screen must be read. No handheld shake; a tap punches the zoom
3.5% and decays in about 10 frames.

## The phone body

The phone is a product object, not a flat screen: a body `STYLE.phone.depth` px thick (42)
built from stacked slices, so the side wall widens with `rx` and `ry`; a metal rim lit from
above around the black glass; side buttons; a ground shadow from the shadow preset that
shifts against the tilt. Its colours are the neutral `STYLE.phone` tokens. Change the
thickness or the metal there, never in a shot.

The body must be there on every frame and follow the camera. CSS flattens a
`preserve-3d` element that has a `filter` or an opacity under 1, so the defocus blur
and the dimming of the phone sit on a flat wrapper around it, never on the 3D element
itself (the body used to vanish for exactly the blurred frames and pop back).
`npm run phonecheck` measures the visible body on every frame and fails on a jump.

## Transitions

`cut` (default, between phone scenes: the camera move carries it), `push-up` 14 f,
`push-left` 14 f, `zoom` 12 f, `flip` 16 f, `wipe` 18 f (brand colour block),
`expand` 16 f (the next scene opens out of a card of the previous one:
`"transition": "expand", "expandFrom": "<callout id>"` — a transition made of the UI
itself, prefer it over the generic ones). Each type at most once per reel; `validate`
warns on a repeat. `npm run blankframes` catches a transition that shows only background.

## Depth and blur

CSS 3D only. Parallax comes from layers moving at different speeds. Motion blur,
cheapest first: trailing ghosts on flying cards (frames 0, -1, -2 at opacity 1, 0.3,
0.15), a whip blur on the phone proportional to camera travel (capped at 10 px), and
14 px in the zoom transition. A full-frame sampled motion blur multiplies render time
and is not used.

## Colour

Every colour is a `STYLE` token; never a hex in a component. The tokens are the `colors`
of `videos/brand/brand.json`; the project's brand notes say where each value comes from.

- Brand: `accent`, `accentDeep`, `accentLight`, `accentPale`, four steps of the app's
  own brand hue (DuckBug: `#8f52cc`, `#633d88`, `#d2baeb`, `#eee5f7`, its frontend
  tokens). No other hues.
- A finished action takes the colour the app gives that state. DuckBug: a merged PR is
  brand purple (`accent`), so after the tap the button and the toast are `accent` and
  read «Слито» (`after` / `states`, `toast.tone`).
- Positive action before it happens (the main button on every screen and cutout, seal,
  tap ripple, green confetti): `positive` (DuckBug: `#30aa6e`, the positive colour of
  the UI kit its frontend uses).
- The app may draw a colour differently from the token. Map it in the reel:
  `"recolor": [{"from": "#1a7f37", "to": "positive"}]`. The step keeps each pixel's
  blend with white, so white labels stay clean. Never edit screenshots by hand.
- Counter digit `accentDeep`, counter label `accent`.

## Pointing at a part of a card (`marks`) and at the source on the phone

One rule, by size, set in `MARK_STYLES` / `MARK_AUTO` in `engine/src/timeline.ts`:

- **Small element** (a chip, a short text: «Ревью», «Ревьювер», «Завершён», «2м 50с»; not
  taller than 84 and not wider than 460 screenshot px): the caption marker stroke under
  its lower half, wiping in on the word. It is blended with `darken`, so a pale or green
  chip takes the tint and its text stays clean.
- **Large element** (a tile, a card, a wide button): it rises a little on the crisp
  shadow (`lift`), no outline. The calmer alternative is a thin pale ring:
  `"markStyle": {"preset": "auto", "large": "outlineLight"}` in `reel.json`.
- No saturated outline boxes around parts of a card.
- A single mark may differ: `"marks": [{"id": "x", "at": 2, "style": "lift"}]`; the source
  element of a callout: `"highlightStyle": "outlineLight"`.

## Caption highlight

One object per preset in `HIGHLIGHTS`; a reel picks one with `"highlight": "C"`.
House style is `C`, a pale marker stroke behind the lower part of the words. Rules
for any preset: border at most 2 px and never the saturated accent, low-saturation
fill, text stays ink (contrast at least 7:1), the marked word still reads on a
210 px-wide thumbnail, one style per reel, no looping or pulsing.

## Shadows

One preset, `STYLE.shadow`, through `shadowFilter` (cutouts, follows the alpha) and
`shadowBox` (our own cards) in `engine/src/lib/shadow.ts`.

- Two layers, one light straight from above: a contact shadow (y 2, blur 2, 26%)
  and a modest ambient one (y 10, blur 9, 15%).
- No wide soft glow: a blur over about 12 px under a small badge looks soapy.
- Bigger objects raise `lift` (1.6 to 2.4), never the opacity. Shadow colour is ink,
  or the object's own darker hue for coloured buttons. Ghost copies have no shadow.
- Screenshot shadows are cut off by the cutout step, so there is one light source.

## Numbers, typing, rings

- A counter is already rolling when the scene opens and lands on its word, then
  pulses. Tabular numerals always.
- Typing runs at 20 to 30 characters per second; the caret blinks twice and leaves.
- A ring fills while its value counts. With `parts` it is cut into one segment per
  term and bumps as each closes; `until` makes it fill until a given word. Label the
  ring with what it counts.
- Check marks draw over 10 frames, 3 frames after their container pops.

## Sound

`npm run sfx` synthesizes everything (pure Python, no licences to track):
`pop tick whoosh swish tap thud success riser key` and a 16-bar music bed.

- Each shot emits its own cues from the same JSON beats (`sfx()` next to the
  component). Add per scene with `"sfx": [{"at": 3, "delay": -27, "name": "riser"}]`;
  `"autoSfx": false` silences a scene.
- Payoff phrase: riser starting 27 frames before the tap, cut into silence, tap, success.
- **Two near-silences at least.** The voice never stops, but the music can: before the
  payoff and before one more key moment (the hook number, the CTA) drop the bed to a
  quiet room (not digital zero: that sounds like a glitch) with `"hush"` on the scene:
  `{"at": 4, "frames": 8, "sfx": true}` ends on word `at` (+ `delay`) and lasts `frames`
  (8 to 30); `sfx: true` also cuts effects already ringing, so the riser rises and stops
  dead and **the first sound after the hush is the tap**. Several as a list. `validate`
  warns when a reel with music has fewer than two.
- **Sound carries the cut at least twice.** J-cut: the next scene's sound starts before
  the picture changes (`"sfx": [{"at": 0, "delay": -6, "name": "whoosh"}]` on the next
  scene: a negative `delay` on word 0 plays in the previous scene). L-cut: a ringing sound
  (success, key, riser tail) placed late enough to run over the cut.
- **Around the voice** (in `src/lib/sound.ts`, nothing to set per reel):
  effects under speech are ducked about 5 dB (not in the payoff scene); an effect that
  lands on the onset of a `*marked*` word moves 3 frames earlier, so it does not mask the
  consonant; the music bed has a -4.5 dB dip around 1.4 kHz for the voice; every voice
  clip is compressed (`npm run voice` does it; `-- --compress` for old clips).
- **Two sound families tell the story.** The pile-up (`swarm`) pops are detuned and thrown
  left and right (`pop-x1..3`); the product pops are one timbre on the notes of the bed's
  Am7 chord, centred (`pop-1..4`). A second camera move whooshes as loud as it is long.
- **Low end for a phone speaker.** Kick, thud and tap carry their 2nd and 3rd harmonics;
  `render` prints the energy under 120 Hz against the rest and warns when it is heavier.
- `npm run soundsheet` prints all of this per scene (cue, family, ducking, moves, hushes,
  J/L-cuts). The agent cannot hear: read it instead.
- Mix: `sfxVolume 0.35`, `musicVolume 0.32` in pauses, `musicDuck 0.11` under the
  voice (about 17 dB below it).
- `render` masters to -16 LUFS, true peak -1.5 dB, two-pass and linear.
- Third-party audio only if it is CC0 or clearly royalty-free, with the source
  written in the reel README. Otherwise `"music": null`.
