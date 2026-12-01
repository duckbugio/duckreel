import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { rgba } from "../brand";
import { useReel } from "../lib/context";
import { STYLE } from "../timeline";

/**
 * The paper behind every scene. It never stops drifting, and two soft colour blobs float over it.
 * `"background": {"pattern": ...}` of the reel or its series picks the paper, so every rubric of a
 * channel can have its own: "dots" (default), "grid" (graph paper), "lines" (a ruled sheet with a
 * margin), "cross" (small plus signs), "none".
 */
const PATTERNS: Record<string, (frame: number) => React.ReactNode> = {
  dots: (frame) => (
    <>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle, ${STYLE.dot} 2px, transparent 2.6px)`, backgroundSize: "34px 34px", backgroundPosition: `${Math.sin(frame / 80) * 10}px ${-frame * 0.5}px` }} />
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle, ${STYLE.dot} 3.5px, transparent 4.2px)`, backgroundSize: "238px 238px", backgroundPosition: `${60 + Math.sin(frame / 60) * 24}px ${-frame * 1.3}px`, opacity: 0.55 }} />
    </>
  ),
  grid: (frame) => (
    <>
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${rgba(STYLE.ink, 0.055)} 2px, transparent 2px), linear-gradient(90deg, ${rgba(STYLE.ink, 0.055)} 2px, transparent 2px)`, backgroundSize: "60px 60px", backgroundPosition: `${Math.sin(frame / 80) * 10}px ${-frame * 0.5}px` }} />
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${rgba(STYLE.ink, 0.1)} 3px, transparent 3px), linear-gradient(90deg, ${rgba(STYLE.ink, 0.1)} 3px, transparent 3px)`, backgroundSize: "300px 300px", backgroundPosition: `${Math.sin(frame / 80) * 10}px ${-frame * 0.5}px` }} />
    </>
  ),
  lines: (frame) => (
    <>
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${rgba(STYLE.ink, 0.085)} 2px, transparent 2px)`, backgroundSize: "100% 76px", backgroundPosition: `0 ${-frame * 0.6}px` }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 84 + Math.sin(frame / 70) * 4, width: 4, background: rgba(STYLE.accent, 0.3) }} />
    </>
  ),
  cross: (frame) => (
    <AbsoluteFill
      style={{
        backgroundImage: `linear-gradient(${rgba(STYLE.ink, 0.12)}, ${rgba(STYLE.ink, 0.12)}), linear-gradient(${rgba(STYLE.ink, 0.12)}, ${rgba(STYLE.ink, 0.12)})`,
        backgroundSize: "20px 3px, 3px 20px",
        backgroundRepeat: "space",
        backgroundPosition: `${Math.sin(frame / 80) * 10}px ${-frame * 0.5}px`,
        WebkitMaskImage: "repeating-linear-gradient(90deg, #000 0 20px, transparent 20px 96px), repeating-linear-gradient(#000 0 20px, transparent 20px 96px)",
      }}
    />
  ),
  none: () => null,
};

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { content } = useReel();
  const pattern = (content as { background?: { pattern?: string } }).background?.pattern ?? "dots";
  return (
    <AbsoluteFill style={{ background: STYLE.bg }}>
      {(PATTERNS[pattern] ?? PATTERNS.dots)(frame)}
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          left: -300 + Math.sin(frame / 70) * 70,
          top: 900 + Math.cos(frame / 50) * 50,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${rgba(STYLE.accent, 0.14)}, transparent 65%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 800,
          height: 800,
          right: -280 + Math.cos(frame / 64) * 60,
          top: 300 + Math.cos(frame / 90) * 70,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${rgba(STYLE.accent, 0.08)}, transparent 65%)`,
        }}
      />
    </AbsoluteFill>
  );
};
