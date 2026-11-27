# duckreel

**Turn your app's screenshots into a vertical promo reel: written, voiced, scored and
checked by your coding agent.**

duckreel is an [Agent Skill](https://agentskills.io/) plus a
[Remotion](https://www.remotion.dev/) engine. You give your agent a feature and a few
screenshots; it writes the script, lays out the scenes, synthesizes the voice and
renders a 1080×1920 reel for Reels, Shorts and TikTok:

- **a phone in motion** with your real screens, and UI elements lifting out of them as cards;
- **karaoke captions** timed to the voice, word by word;
- **sound design**: synthesized effects in key, a music bed that ducks under the voice,
  near-silence before the payoff;
- **your brand**: colours, font, logo, domain and voice from one `brand.json`.

A reel is data, not code: one `reel.json` per reel. The voice is the clock, so every
motion lands on a word.

## Why an agent and not a template

The skill carries the craft a template leaves out, and checks it automatically:

- **Script first.** Three candidate structures for the same feature, a plain-language
  pass that strips ad-speak, the benefit as a number read off the screen.
- **Motion rules.** Motion lands on the word it illustrates, every text stays on screen
  long enough to read, exits are designed, the hero element is big.
- **QA the agent can run, since it cannot watch or listen:** `readcheck` (time on
  screen per text), `asrcheck` (Whisper listens to the mix and compares it with the
  script, numbers must match), `blankframes` and `deadframes` (empty or frozen
  stretches), `soundsheet` (a printed sound plan per scene), contact sheets, and
  loudness mastered to −16 LUFS.

## Quick start

```bash
git clone https://github.com/duckbugio/duckreel.git
cd duckreel/videos/engine
npm ci
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

Then open the repository in your agent and ask:

> Make a promo reel about the inbox of my app. Screens are in ~/Desktop/inbox/.

Agents that read `.claude/skills/` (Claude Code) or `.agents/skills/` (Codex, OpenCode)
find the skill on their own. Brand set-up, a minimal `reel.json` and every command:
[`videos/README.md`](videos/README.md#set-up-for-your-app).

**Reels in your own repository.** Keep `brand/` and `reels/` next to your app and point
the engine at them with `DUCKREEL_PROJECT=<folder>`; see
[Keep your reels in your own repository](videos/README.md#keep-your-reels-in-your-own-repository).

**Skill everywhere.** For a user-wide install, copy the skill and keep the clone for
the engine:

```bash
cp -R skills/promo-video ~/.claude/skills/      # or ~/.agents/skills/ for Codex
```

## Requirements

Node 20+, ffmpeg, Python 3.11+, network access for the voice and the font. macOS with
Xcode only for capturing simulator screenshots; optional
[faster-whisper](https://github.com/SYSTRAN/faster-whisper) for `asrcheck`.

The skill is tuned for Russian (voice, phrase lists, the number check); any other
language is a `brand.json` value, and the docs say what is reduced.

## Layout

```text
skills/promo-video/   the skill: SKILL.md and references (script, motion, shots, QA)
videos/engine/        the Remotion engine and its scripts
videos/brand/         your brand: brand.json, logo, brand notes
videos/reels/         your reels, one folder each
examples/duckbug/     a worked example: a real product's brand notes and a reel script
```

## Made at DuckBug

duckreel grew out of the feature reels of [DuckBug](https://duckbug.io), where agents
write, review and fix pull requests and you merge them from your phone.
[`examples/duckbug`](examples/duckbug/README.md) shows its brand notes and the script of
one reel: a pull request followed from the end, from «ready to merge» back to the agents
that got it there.

## Third-party terms

Read [Third-party terms](videos/README.md#third-party-terms) before you publish a reel
or use duckreel at work. In short: **Remotion** is free for individuals and companies of
up to three people, larger companies need a
[Remotion company licence](https://www.remotion.dev/license); the voice comes from
Microsoft's online text-to-speech through edge-tts, under Microsoft's terms; the font is
loaded from Google Fonts (Montserrat, SIL OFL 1.1, by default). Sounds and music are
synthesized, no samples.

## Contributing

Issues and pull requests are welcome. Keep one canonical `SKILL.md` in
`skills/<name>/` (the `.claude` and `.agents` entries are symlinks), keep the
instructions agent-neutral, and never commit dependencies, generated files, renders of
private accounts or personal data. CI checks the layout.

## License

The skill, the engine and the documentation are under the [MIT License](LICENSE).

Not covered: the DuckBug name and the texts in `examples/duckbug/` (brand notes and
scripts). They are DuckBug's and stay all rights reserved; read them to learn how a reel
is built, do not reuse them. Third-party tools keep their own terms.
