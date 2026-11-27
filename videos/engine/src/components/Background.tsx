import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { rgba } from "../brand";
import { STYLE } from "../timeline";

/** Off-white dotted paper that never stops drifting (two parallax dot layers + soft colour blobs). */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: STYLE.bg }}>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle, ${STYLE.dot} 2px, transparent 2.6px)`,
          backgroundSize: "34px 34px",
          backgroundPosition: `${Math.sin(frame / 80) * 10}px ${-frame * 0.5}px`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle, ${STYLE.dot} 3.5px, transparent 4.2px)`,
          backgroundSize: "238px 238px",
          backgroundPosition: `${60 + Math.sin(frame / 60) * 24}px ${-frame * 1.3}px`,
          opacity: 0.55,
        }}
      />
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
