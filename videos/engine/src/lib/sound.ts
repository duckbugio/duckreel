// The reel's sound plan in one place: cues, their volumes, the music envelope, the hushes.
// Used by Reel.tsx (playback) and scripts/soundsheet.mjs (a printed sound sheet, since the agent cannot hear).
import { SHOTS } from "../shots";
import { Cue } from "../shots/types";
import { Hush, Timeline, TimedScene, TRANSITION_FRAMES } from "../timeline";

/** SFX under the voice sit this much lower (about -5 dB); the payoff scene (a tap) is exempt. */
export const SFX_DUCK = 0.56;
/** A cue that lands on the onset of a *marked* word moves this many frames earlier, so it does not mask the consonant. */
export const ONSET_LEAD = 3;
/** Music level inside a hush, relative to its normal level: a quiet room, not digital zero (about -30 dB). */
export const HUSH_FLOOR = 0.03;
/** A cue that starts this close before speech still rings over the first word, so it is ducked too (a whoosh is 13 frames). */
export const RING = 10;

export type PlannedCue = Cue & { scene: string; duck: number; moved?: number; family?: string };

const hushList = (s: TimedScene): Hush[] => (s.hush ? (Array.isArray(s.hush) ? s.hush : [s.hush]) : []);
const isPayoff = (s: TimedScene) => ((s.callouts as { tapAt?: number }[] | undefined) ?? []).some((c) => c.tapAt !== undefined);
const marked = (s: TimedScene) =>
  s.caption.split(/\s+/).filter(Boolean).map((w, i) => (w.includes("*") ? i : -1)).filter((i) => i >= 0);

/** [start, end) absolute frames of every hush; `sfx: true` also silences effects in the window. */
export const hushes = (t: Timeline) =>
  t.scenes.flatMap((s) =>
    hushList(s).map((h) => {
      const end = s.from + s.w(h.at ?? 0) + (h.delay ?? 0);
      return { scene: s.id, from: end - (h.frames ?? 12), to: end, sfx: !!h.sfx };
    }),
  );

/** Speech intervals in absolute frames. */
export const speech = (t: Timeline) => t.scenes.map((s) => [s.from + s.voiceFrom, s.from + s.speechEnd] as const);

/** All sound cues in absolute frames, with families, onset leads and ducking applied. */
export function plan(t: Timeline): PlannedCue[] {
  const out: PlannedCue[] = [];
  const talk = speech(t);
  const hs = hushes(t);
  let tone = 0; // in-key pops cycle through the chord notes across the reel
  t.scenes.forEach((s, i) => {
    const shot = SHOTS[s.shot];
    if (!shot) throw new Error(`Unknown shot "${s.shot}" in scene ${s.id}. Known: ${Object.keys(SHOTS).join(", ")}`);
    const own = s.autoSfx === false ? [] : (shot.sfx?.(s, t.scenes[i - 1]) ?? []);
    const extra = (s.sfx ?? []).map((c) => ({ frame: s.w(c.at ?? 0) + (c.delay ?? 0), name: c.name, volume: c.volume }));
    const onsets = marked(s).map((k) => s.words[k]);
    const scattered = s.shot === "swarm"; // the pile of PRs: scattered, detuned; the product: one family, in key
    let sw = 0;
    for (const c of [...own, ...extra]) {
      let name = c.name;
      let family: string | undefined;
      if (name === "pop") {
        name = scattered ? `pop-x${(sw++ % 3) + 1}` : `pop-${(tone++ % 4) + 1}`;
        family = scattered ? "scattered" : "in key";
      }
      // a cue on the onset of a marked word slides a little earlier
      let frame = c.frame;
      let moved: number | undefined;
      const hit = onsets.find((o) => frame >= o - 1 && frame <= o + 2);
      if (hit !== undefined && !["riser", "success"].includes(name)) { moved = frame - (hit - ONSET_LEAD); frame = hit - ONSET_LEAD; }
      const abs = s.from + frame;
      const inSpeech = talk.some(([a, b]) => abs >= a - RING && abs < b);
      let duck = inSpeech && !isPayoff(s) ? SFX_DUCK : 1;
      if (hs.some((h) => h.sfx && abs >= h.from && abs < h.to)) duck = 0;
      out.push({ ...c, name, frame: abs, scene: s.id, duck, moved, family });
    }
    const tf = TRANSITION_FRAMES[s.transition ?? "cut"];
    // the transition whoosh: ducked like any cue when the scene's voice starts while it still rings
    if (tf) out.push({ frame: s.from, name: "whoosh", volume: 0.9, scene: s.id, duck: talk.some(([a, b]) => s.from >= a - RING && s.from < b) ? SFX_DUCK : 1 });
  });
  return out.filter((c) => c.frame >= 0 && c.frame < t.total).sort((a, b) => a.frame - b.frame);
}

/** Gain of a cue that started at `start` (absolute), heard at absolute frame `f`: a hush with `sfx` cuts it off. */
export const cueGain = (hs: ReturnType<typeof hushes>, start: number, f: number) => {
  for (const h of hs) if (h.sfx && start < h.from && f >= h.from - 1 && f < h.to) return f < h.from ? 0.5 : 0;
  return 1;
};

/** Music: ducked under the voice, open in the gaps, near-silent inside a hush. */
export function musicEnvelope(t: Timeline) {
  const { content, total } = t;
  const talk = speech(t);
  const hs = hushes(t);
  return (f: number) => {
    const gap = Math.min(...talk.map(([a, b]) => (f < a ? a - f : f > b ? f - b : 0)));
    const open = Math.min(1, Math.max(0, (gap - 3) / 11));
    const edge = Math.min(1, f / 8, (total - 1 - f) / 23);
    let hush = 1;
    for (const h of hs) {
      const k = f < h.from - 4 || f >= h.to + 2 ? 1 : f < h.from ? 1 - (f - (h.from - 4)) / 4 : f < h.to ? 0 : (f - h.to) / 2;
      hush = Math.min(hush, HUSH_FLOOR + (1 - HUSH_FLOOR) * k);
    }
    return (content.musicDuck + (content.musicVolume - content.musicDuck) * open) * Math.max(0, edge) * hush;
  };
}
