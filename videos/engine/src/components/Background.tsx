import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { rgba } from "../brand";
import { fontFamily, useReel } from "../lib/context";
import { STYLE } from "../timeline";

/**
 * The paper behind every scene. It never stops drifting, and two soft colour blobs float over it.
 * `"background": {"pattern": ...}` of the reel or its series picks the paper, so every rubric of a
 * channel can have its own: "dots" (default), "grid" (graph paper), "lines" (a ruled sheet with a
 * margin), "cross" (small plus signs), "none".
 */
type Bg = { pattern?: string; text?: string; tint?: string; strength?: number };
const PATTERNS: Record<string, (frame: number, bg: Bg) => React.ReactNode> = {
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
  /** a huge outlined sign of the rubric ("Аа", "№", "°") drifting in a corner, over faint dots */
  glyph: (frame, bg) => (
    <>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle, ${STYLE.dot} 2px, transparent 2.6px)`, backgroundSize: "34px 34px", backgroundPosition: `${Math.sin(frame / 80) * 10}px ${-frame * 0.5}px`, opacity: 0.6 }} />
      <div style={{ position: "absolute", right: -120 + Math.sin(frame / 70) * 24, bottom: 120 + Math.cos(frame / 55) * 30, fontFamily, fontSize: 1000, fontWeight: 800, lineHeight: 0.8, letterSpacing: -40, color: "transparent", WebkitTextStroke: `4px ${rgba(STYLE.ink, 0.1)}`, transform: `rotate(${-10 + Math.sin(frame / 90) * 2}deg)`, whiteSpace: "nowrap" }}>{bg.text ?? "?"}</div>
    </>
  ),
  /** contour lines of a map that slowly breathe */
  contour: (frame) => (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 11 }, (_, i) => {
        const r = 120 + i * 105 + Math.sin(frame / 60 + i * 0.5) * 14;
        const pts = Array.from({ length: 40 }, (_, k) => {
          const a = (k / 40) * Math.PI * 2;
          const w = 1 + 0.16 * Math.sin(a * 3 + i * 0.7) + 0.09 * Math.sin(a * 5 - i + frame / 110);
          return `${760 + Math.cos(a) * r * w * 0.95},${1320 + Math.sin(a) * r * w}`;
        });
        return <polygon key={i} points={pts.join(" ")} fill="none" stroke={rgba(STYLE.ink, 0.085)} strokeWidth={3} strokeLinejoin="round" />;
      })}
    </svg>
  ),
  /** print dots that grow towards one corner */
  halftone: (frame) => (
    <>
      {[5, 9, 14].map((d, i) => (
        <AbsoluteFill key={i} style={{ backgroundImage: `radial-gradient(circle, ${rgba(STYLE.ink, 0.13)} ${d}px, transparent ${d + 1}px)`, backgroundSize: "46px 46px", backgroundPosition: `${Math.sin(frame / 80) * 8}px ${-frame * 0.4}px`, WebkitMaskImage: `radial-gradient(circle at 0% 100%, #000 ${[62, 44, 26][i]}%, transparent ${[82, 60, 40][i]}%)` }} />
      ))}
    </>
  ),
  /** soft beams of light turning slowly from above */
  rays: (frame) => (
    <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${frame * 0.12}deg at 50% -10%, ${rgba(STYLE.ink, 0.06)} 0deg 7deg, transparent 7deg 20deg)`, WebkitMaskImage: "linear-gradient(#000 20%, transparent 85%)" }} />
  ),
  /** rows of a name sliding sideways on a slant: the channel's name, or the name and the rubric (`text`, parts split by "|") */
  words: (frame, bg) => {
    const parts = (bg.text ?? "").split("|").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return null;
    const k = bg.strength ?? 1; // how visible the rows are: 1 by default, 0.5 for a whisper
    return (
      <div style={{ position: "absolute", left: -500, top: -300, width: 2080, height: 2520, transform: "rotate(-12deg)", fontFamily, fontWeight: 800, fontSize: 150, lineHeight: 1, textTransform: "uppercase", letterSpacing: -3, whiteSpace: "nowrap" }}>
        {Array.from({ length: 13 }, (_, r) => {
          const word = parts[r % parts.length];
          const outline = r % 2 === 1;
          return (
            <div key={r} style={{ position: "absolute", top: r * 196, left: 0, transform: `translateX(${r % 2 ? -900 + frame * 0.9 : -200 - frame * 0.9}px)`, color: outline ? "transparent" : rgba(STYLE.ink, 0.045 * k), WebkitTextStroke: outline ? `2.5px ${rgba(STYLE.ink, 0.085 * k)}` : undefined }}>
              {Array.from({ length: 8 }, () => word).join("   ")}
            </div>
          );
        })}
      </div>
    );
  },
  none: () => null,
};

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { content } = useReel();
  // --props='{"background":{"pattern":"contour"}}' previews a paper without editing the reel
  const bg: Bg = (getInputProps() as { background?: Bg }).background ?? (content as { background?: Bg }).background ?? {};
  const pattern = bg.pattern ?? "dots";
  return (
    <AbsoluteFill style={{ background: STYLE.bg }}>
      {(PATTERNS[pattern] ?? PATTERNS.dots)(frame, bg)}
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          left: -300 + Math.sin(frame / 70) * 70,
          top: 900 + Math.cos(frame / 50) * 50,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${rgba(bg.tint ?? STYLE.accent, 0.14)}, transparent 65%)`,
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
          background: `radial-gradient(circle, ${rgba(bg.tint ?? STYLE.accent, 0.08)}, transparent 65%)`,
        }}
      />
    </AbsoluteFill>
  );
};
