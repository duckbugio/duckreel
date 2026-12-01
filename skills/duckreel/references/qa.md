# QA checklist

Run from `videos/engine`. Add `-- --reel <name>` for a reel other than the default.
Look at the pictures; do not trust the code.

```bash
npm run check        # types
npm run validate     # JSON, references, stale voice, safe zones, values from the screen
npm run cutouts      # videos/out/cutouts/<name>/_all.png: every callout on a checkerboard
npm run render       # videos/reels/<name>/<output>.mp4, mastered to -16 LUFS
npm run deadframes   # stretches with only idle drift (0.6 s in promo reels, 1.6 s in explainers); exit 1 if any
npm run readcheck    # every text the engine draws stays long enough to read; exit 1 if not
npm run blankframes  # runs of frames with nothing but background (an empty transition); exit 1 if any
npm run safesheet    # videos/out/safe/<name>.jpg: every scene with the feed's controls painted over; look at it
npm run soundsheet   # the sound plan per scene: cues, families, ducking, hushes, J/L-cuts
npm run asrcheck -- --mix   # Whisper hears every clip and the finished reel; numbers must match in Russian, other languages are similarity only (needs requirements-asr.txt)
npm run sheets       # videos/out/qa/<name>/<scene>.jpg, 6 fps, 8 frames per row; then runs the fit check
npm run fit          # explainer pictures: nothing outside the 64 px safe area, no clipped text; exit 1 if any
npm run pron -- "..."  # test clips of a doubtful word into videos/out/pron/ for a person to hear
npm run cover        # videos/reels/<name>/<output>-cover.png: frame 0 as a picture, with its checks
npm run phonecheck   # the phone body is on every frame and never switches on or off; exit 1 on a jump
```

## Before rendering

- [ ] `validate`: 0 errors; every warning read and fixed or accepted on purpose.
- [ ] **Screen values.** Compare each "from screen" line with the screenshot yourself.
      OCR has read «2ч 38м» as 38 minutes before. The number spoken in the caption
      must equal the value, and a sum must equal its terms.
- [ ] **Cutouts.** Each callout is the whole element and nothing else: no page
      background, no halo, no eaten border or corner, icons and avatars intact,
      neighbours gone. `[rect]` only for things without a shape of their own.
- [ ] **Recolour.** Zoom a recoloured button: flat token colour, white label and icon
      without a dark or light fringe.
- [ ] **Script.** Humanizer pass done; no long dashes, no rhetorical questions; the
      numbers agree with each other.

## Picture, every scene sheet

- [ ] `deadframes` prints `nothing found`. For each stretch it names the scene and the
      word: add a real beat there, do not just shorten the scene.
- [ ] **Phone body.** `phonecheck` prints `without jumps`. It renders the reel twice at
      quarter size with the body painted black and white; the difference is the part
      of the body the camera sees, measured per frame (table in
      `videos/out/phonecheck/<name>.txt`). A value that drops to nothing or appears
      within one frame is a flattened 3D context or a conditional render. Scenes it
      notes as "edge-on" are worth a look on the sheet: a phone seen straight on shows
      no side wall, a tilted one must.
- [ ] **One payoff.** At the payoff beat one element carries the message. No toast or
      pill repeating what the button already says.
- [ ] **Cover.** `npm run cover` prints `ok`: frame 0 is not empty, the kicker, the
      headline and the sub-line are inside the centre square, the headline is 92 px or
      more. Look at `_compare.png` of the variants: the headline reads on the 210 px
      thumbnail and survives the 1:1 crop; the full 9:16 frame is filled top to bottom; the first second of the video is not dead.
- [ ] **Beat on the word.** The frame where a card, ring or number appears is the
      frame where its word turns dark in the caption.
- [ ] **Caption.** Two lines at most, nothing cut off, nothing behind or over it.
- [ ] **Reading time.** `readcheck` prints `every text holds long enough`. Unspoken text
      (counter and meter labels, a button's new label, the CTA lines) needs
      letters / 15 + 1.5 s from the word it appears on, at least 1.5 s; captions are read
      with the voice and only warn above 20 characters per second. Fix a SHORT line with
      `hold` on the scene, an earlier `at`, or fewer words, not by speeding the voice.
      It does not see text inside screenshots and cutouts: check those on the sheets.
      Explainers: `validate` checks every text on the stage against max(1.2 s, 0.35 s per
      word + 0.6 s) after it is fully there, as an error (`references/series.md`).
- [ ] **Overlaps.** Cards do not cover each other's text or the part of the phone
      they talk about; rings sit on the right element.
- [ ] **Edges.** Nothing important within 60 px of the sides, in the top 130 px or in
      the bottom 320 px.
- [ ] **Fit** (explainers). `npm run fit` reports 0 problems, and its stills in
      `videos/out/fit/<name>/` show every label whole: no ellipsis, no badge running off
      its row, 64 px side margins.
- [ ] **Legibility.** At thumbnail size (270 px wide) the hero text of each scene and
      the CTA domain still read.
- [ ] **Cuts.** The first frame of a scene continues the last frame of the previous
      one, or there is a transition. No leftover panels around a transition.
      `blankframes` prints `nothing found`.
- [ ] **Not the previous reel.** The six-axis table (script.md) shows the opening, the
      signature scene and one more axis differ from the last reel.
- [ ] **Contradicting pixels.** Nothing readable on screen contradicts the narration
      (for example a wall-clock total next to "eleven minutes").
- [ ] **Data.** Only what the account owner approved; status bar 9:41.
- [ ] **Jitter.** Step a suspicious second at full rate:
      `ffmpeg -ss T -t 1 -i <video> -vf "fps=30,scale=216:-2,tile=10x3" -frames:v 1 j.jpg`

## Sound

- [ ] `render` measured the encoded file and moved it into place: it fails (and leaves
      the accepted cut untouched) outside -16 ± 0.7 LUFS or above -1.0 dB true peak.
      Read its low-end line: no `⚠` about the band under 120 Hz.
- [ ] `asrcheck -- --mix` prints `every line heard as written`. A DIFF on a number is a
      real error; a DIFF on a name may be Whisper: listen, then decide. Outside Russian
      the summary says `similarity only`: numbers were not checked, ask the user to listen.
- [ ] `soundsheet`: two hushes, the first cue after each is the key one; at least two
      J/L-cuts; no marked word with an effect on its onset left unmoved.
- [ ] `npm run voice` printed no `[!]` for the scenes of this cut.
- [ ] `validate` shows no `hush` or `pace` warning.
- [ ] You cannot hear. Tell the user what to listen for: every pronunciation from
      the dictionary, new slang, numbers, the music bed and the sound balance.

## File

- [ ] 1080×1920, 30 fps, h264 and aac, 25 to 40 s.
- [ ] The previous cut is kept until the user accepts the new one.
