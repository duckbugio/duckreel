# Where the rules come from

Public skills and guides were read as reference and synthesized, not copied.
Re-read them when the skill is revised.

| Source | Taken | Left out |
|---|---|---|
| Remotion's official best-practices skill | frame-driven animation only; `interpolate` with bezier or spring easing; `TransitionSeries` and its duration maths; exact version pinning; audio through `<Audio>` and `staticFile` | Studio-editable inline keyframes (edits happen in JSON); remote sound URLs (sounds are synthesized) |
| video-shotcraft (shot-recipe skill for Remotion) | recipe cards; energy arc from hook to a launch-style finale; speed is acceleration; deal-the-deck metaphor; hold after key information; text size floors; no handheld shake; riser, impact, sparkle; independent final review | a large card library; beat-grid sync to music (our clock is the voice) |
| claude-code-video-toolkit, video-design skill | one dominant thing per scene; one accent on what the narration names; changes land on the word; contact-sheet critique; still-stretch check; tabular numerals | act-based colour fields, design handoff files |
| demo-video skills (story structure) | hook, magic moment, proof, invite; one idea per scene; lead with the verb | screenshot slideshow pipelines |
| app-demo and demo-narrate skills | voice fills the runtime; music ducks under the voice; per-scene TTS with word budgets; contact sheets as the way an agent watches video | narrating existing recordings |
| blader/humanizer (MIT) | the catalogue of machine-writing tells, adapted to Russian voice-over (the phrase lists in script.md are Russian) | long-form prose rules |
| The user's style reference reel | off-white dotted ground, karaoke captions on top, phone with floating cards, counters, typing, colour wipes, a beat every 1 to 2 s, continuous narration over a quiet bed | |
| User feedback during the first reel | transparent cutouts, tokens only, marker highlight, crisp shadows, no dashes or on-screen full stops, no rhetorical questions, numbers that agree, domain on screen, free CTA | |
- Near-silences before the key moment, sound-carried cuts (J/L) and the reading-time rule
  (letters / 15 + 1.5 s) are adapted from the directing guide and the `readcheck` tool of
  Lemo-Opuscar (github.com/lemomo-ai/lemo-opuscar, DIRECTOR.md §6–7, core/render/readcheck.mjs),
  rewritten for this engine. From the same library, in our own words: three candidate
  structures and the "not the demo again" comparison (DIRECTOR.md §4, §11), one
  acceleration and one breath (§7), the speech check (core/tts/asr_check.py), the mix
  rules around the voice, two sound families and the low end on small speakers
  (TECHNIQUE.md §4–5, styles dark-keynote, living-screencast, microgame), designed exits
  and transitions made of the UI (styles dark-keynote, desktop-flythrough), the echo
  ending (§3), safe mastering and blank-frame checks (core/render/mux.sh, TECHNIQUE.md §8).
