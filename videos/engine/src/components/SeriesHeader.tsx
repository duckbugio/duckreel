import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { fontFamily, useReel } from "../lib/context";
import { CLAMP, pop, SPRING } from "../lib/motion";
import { FEED_SAFE, layoutOf, logoOf, STYLE, W } from "../timeline";

/**
 * Persistent header of a series episode: logo, rubric name, episode title on the left;
 * current chapter and a segmented progress bar on the right and below.
 * Data: content.seriesTitle, content.logo (else the brand's), content.episodeLabel ("episode"),
 * content.episode, content.chapters, scene.chapter. All of it comes from the series config and the reel.
 * A scene hides it with "header": false (sting, CTA).
 */
export const SeriesHeader: React.FC = () => {
  const frame = useCurrentFrame();
  const { scenes, content } = useReel();
  const s = scenes.find((x) => frame >= x.from && frame < x.from + x.frames) ?? scenes[scenes.length - 1];
  const chapters = content.chapters ?? [];
  const idx = (s.chapter as number | undefined) ?? 0;
  // fade with scenes that opt out
  const shown = (x: typeof s | undefined) => (x && x.header !== false ? 1 : 0);
  const prev = scenes[s.index - 1];
  const vis = interpolate(frame - s.from, [0, 8], [shown(prev), shown(s)], CLAMP);
  if (vis <= 0.001) return null;
  // progress inside the chapter: by time across its scenes
  const inChapter = scenes.filter((x) => ((x.chapter as number | undefined) ?? 0) === idx && x.header !== false);
  const c0 = inChapter[0]?.from ?? 0;
  const c1 = inChapter.length ? inChapter[inChapter.length - 1].from + inChapter[inChapter.length - 1].frames : 1;
  const part = Math.min(1, Math.max(0, (frame - c0) / Math.max(1, c1 - c0)));
  const first = scenes.find((x) => ((x.chapter as number | undefined) ?? 0) === idx);
  const swap = pop(frame, first ? first.from : 0, SPRING.snappy);
  const L = layoutOf(content);
  if (L.headerAt === "foot") {
    // feed layout: the top 250 px belong to the feed, so the header is a quiet strip under the captions:
    // logo and rubric on the left, the chapter on the right, the progress under them. It ends left of the buttons column.
    const left = L.captionInset ?? FEED_SAFE.side;
    const right = FEED_SAFE.buttonsX - 30;
    const top = L.captionTop + L.captionSize * 1.36 * 2 + 58;
    const g = 10;
    const sw = (right - left - g * (chapters.length - 1)) / Math.max(1, chapters.length);
    return (
      <div style={{ position: "absolute", left, width: right - left, top, height: 96, fontFamily, opacity: vis }}>
        {logoOf(content) && <Img src={staticFile(`shared/${logoOf(content)}`)} style={{ position: "absolute", left: 0, top: 0, width: 52, height: 52, borderRadius: 14 }} />}
        <div style={{ position: "absolute", left: logoOf(content) ? 68 : 0, top: 0, lineHeight: "52px", fontSize: 30, fontWeight: 700, color: STYLE.soft, letterSpacing: -0.3, whiteSpace: "nowrap" }}>{content.seriesTitle}</div>
        {chapters.length > 0 && (
          <>
            <div style={{ position: "absolute", right: 0, top: 0, lineHeight: "52px", fontSize: 30, fontWeight: 800, color: STYLE.accent, whiteSpace: "nowrap", opacity: Math.min(1, swap * 2), transform: `translateY(${(1 - Math.min(1, swap)) * 10}px)` }}>
              <span style={{ fontWeight: 600, color: STYLE.soft, marginRight: 14 }}>
                {idx + 1}/{chapters.length}
              </span>
              {chapters[idx]}
            </div>
            {chapters.map((_, i) => (
              <div key={i} style={{ position: "absolute", left: i * (sw + g), top: 72, width: sw, height: 8, borderRadius: 4, background: STYLE.accentPale, overflow: "hidden" }}>
                <div style={{ width: `${(i < idx ? 1 : i === idx ? part : 0) * 100}%`, height: "100%", borderRadius: 4, background: i < idx ? STYLE.accentLight : STYLE.accent }} />
              </div>
            ))}
          </>
        )}
      </div>
    );
  }
  const pad = 64;
  const gap = 12;
  const segW = (W - pad * 2 - gap * (chapters.length - 1)) / Math.max(1, chapters.length);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 260, fontFamily, opacity: vis }}>
      {logoOf(content) && <Img src={staticFile(`shared/${logoOf(content)}`)} style={{ position: "absolute", left: pad, top: 96, width: 84, height: 84, borderRadius: 22 }} />}
      <div style={{ position: "absolute", left: pad + 104, top: 96, fontSize: 38, fontWeight: 800, color: STYLE.ink, letterSpacing: -0.5 }}>{content.seriesTitle}</div>
      <div style={{ position: "absolute", left: pad + 104, top: 144, fontSize: 30, fontWeight: 600, color: STYLE.soft }}>
        {content.episode?.number ? `${content.episodeLabel ?? "episode"} ${content.episode.number} · ` : ""}
        {content.episode?.title}
      </div>
      {chapters.length > 0 && (
        <>
          <div style={{ position: "absolute", right: pad, top: 100, textAlign: "right", fontSize: 26, fontWeight: 600, color: STYLE.soft }}>
            {idx + 1}/{chapters.length}
          </div>
          <div
            style={{
              position: "absolute",
              right: pad,
              top: 134,
              textAlign: "right",
              fontSize: 38,
              fontWeight: 800,
              color: STYLE.accent,
              opacity: Math.min(1, swap * 2),
              transform: `translateY(${(1 - Math.min(1, swap)) * 14}px)`,
            }}
          >
            {chapters[idx]}
          </div>
          {chapters.map((_, i) => (
            <div key={i} style={{ position: "absolute", left: pad + i * (segW + gap), top: 206, width: segW, height: 8, borderRadius: 4, background: STYLE.accentPale, overflow: "hidden" }}>
              <div style={{ width: `${(i < idx ? 1 : i === idx ? part : 0) * 100}%`, height: "100%", borderRadius: 4, background: i < idx ? STYLE.accentLight : STYLE.accent }} />
            </div>
          ))}
        </>
      )}
    </div>
  );
};
