import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { Background } from "./components/Background";
import { Caption } from "./components/Caption";
import { Cover } from "./components/Cover";
import { SeriesHeader } from "./components/SeriesHeader";
import { fontFamily, ReelContext } from "./lib/context";
import { transitionFor } from "./lib/transitions";
import { SHOTS } from "./shots";
import { cueGain, hushes, musicEnvelope, plan } from "./lib/sound";
import { coverFrames, fitCss, fitPoint, H, layoutOf, Timeline, TRANSITION_FRAMES, W } from "./timeline";

/** Where an `expand` transition opens from: the previous scene's callout named in `expandFrom`, as it sits in the frame. */
const expandBox = (t: Timeline, i: number) => {
  const s = t.scenes[i];
  if (s.transition !== "expand" || !s.expandFrom) return undefined;
  const c = ((t.scenes[i - 1]?.callouts as { id: string; to: { x: number; y: number }; w: number }[] | undefined) ?? []).find((x) => x.id === s.expandFrom);
  const r = t.content.callouts[s.expandFrom];
  if (!c || !r) return undefined;
  // a feed layout draws the shot through `fit`: the card sits where that puts it
  const fit = layoutOf(t.content).fit;
  const k = fit?.scale ?? 1;
  return { ...fitPoint(fit, c.to.x * W, c.to.y * H), w: c.w * k, h: ((c.w * r.h) / r.w) * k };
};

export const Reel: React.FC<{ timeline: Timeline }> = ({ timeline }) => {
  const { content, scenes, total } = timeline;
  const cues = React.useMemo(() => plan(timeline), [timeline]);
  const frame = useCurrentFrame();
  const cover = coverFrames(content); // frames the cover stands before the first scene

  // music ducks under the voice, opens up in the gaps and drops to a quiet room inside a hush (lib/sound.ts)
  const musicVolume = React.useMemo(() => musicEnvelope(timeline), [timeline]);
  const hs = React.useMemo(() => hushes(timeline), [timeline]);
  const fit = fitCss(layoutOf(content).fit); // feed layouts: every shot is drawn scaled into the safe area

  return (
    <ReelContext.Provider value={timeline}>
      <AbsoluteFill style={{ fontFamily }}>
        <Background />
        <Sequence from={cover}>
        <TransitionSeries>
          {scenes.map((s, i) => {
            const Shot = SHOTS[s.shot].component;
            const next = scenes[i + 1];
            const tail = next ? TRANSITION_FRAMES[next.transition ?? "cut"] : 0;
            const tr = i > 0 ? transitionFor(s.transition ?? "cut", expandBox(timeline, i)) : null;
            return (
              <React.Fragment key={s.id}>
                {tr && <TransitionSeries.Transition presentation={tr.presentation} timing={tr.timing} />}
                <TransitionSeries.Sequence name={`${s.id} · ${s.shot}`} durationInFrames={s.frames + tail}>
                  {fit && !SHOTS[s.shot].ownFit ? <AbsoluteFill style={fit}><Shot scene={s} /></AbsoluteFill> : <Shot scene={s} />}
                </TransitionSeries.Sequence>
              </React.Fragment>
            );
          })}
        </TransitionSeries>
        </Sequence>
        {layoutOf(content).header && frame >= cover && <SeriesHeader />}
        {frame >= cover && <Caption />}
        <Cover />

        {scenes.map((s) => (
          <Sequence key={s.id} name={`voice ${s.id}`} from={s.from + s.voiceFrom} layout="none">
            <Audio src={staticFile(`reels/${timeline.name}/voice/${s.id}.mp3`)} />
          </Sequence>
        ))}
        {cues.map((c, i) => (
          <Sequence key={i} name={`sfx ${c.name}`} from={c.frame} layout="none">
            <Audio src={staticFile(`shared/sfx/${c.name}.wav`)} volume={(f) => (c.volume ?? 1) * content.sfxVolume * c.duck * cueGain(hs, c.frame, c.frame + f)} />
          </Sequence>
        ))}
        {content.music && <Audio src={staticFile(`shared/${content.music}`)} volume={musicVolume} loop />}
      </AbsoluteFill>
    </ReelContext.Provider>
  );
};
