import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { EASE, pop, ramp, SPRING } from "../lib/motion";
import { H, STYLE, W } from "../timeline";
import { field, Shot, ShotProps } from "./types";

/**
 * "Not this": a drawn laptop pops in, gets struck through on a word and drops out of frame.
 * JSON: "strikeAt": 1
 */
const VersusView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const at = scene.w(field<number>(scene, "strikeAt", 0));
  const p = pop(frame, 0, SPRING.pop);
  const strike = ramp(frame, at, at + 7);
  const shake = frame >= at + 5 ? Math.exp(-(frame - at - 5) / 4) * Math.sin((frame - at) * 2.4) * 16 : 0;
  const fall = ramp(frame, Math.max(at + 12, scene.frames - 8), scene.frames + 6, EASE.in);
  const lid = 1 - 0.35 * fall;
  return (
    <AbsoluteFill style={{ perspective: 1500 }}>
      <div
        style={{
          position: "absolute",
          left: W / 2 - 380,
          top: 0.54 * H - 280,
          width: 760,
          height: 560,
          transform: `translate(${shake}px, ${fall * 1300}px) rotate(${-4 + fall * 28}deg) rotateX(${14 * (1 - p)}deg) rotateY(${Math.sin(frame / 9) * 7}deg) scale(${(0.3 + 0.7 * p) * (1.2 + frame * 0.004)})`,
          opacity: Math.min(1, p * 2),
        }}
      >
        <svg width={760} height={560} viewBox="0 0 760 560">
          <g transform={`translate(0 ${(1 - lid) * 380}) scale(1 ${lid})`}>
            <rect x={110} y={20} width={540} height={370} rx={34} fill="#fff" stroke={STYLE.ink} strokeWidth={16} />
            <rect x={160} y={78} width={250} height={26} rx={13} fill={STYLE.muted} />
            <rect x={160} y={130} width={440} height={22} rx={11} fill="#e3e5ec" />
            <rect x={160} y={176} width={380} height={22} rx={11} fill="#e3e5ec" />
            <rect x={160} y={222} width={410} height={22} rx={11} fill="#e3e5ec" />
            <rect x={160} y={292} width={150} height={50} rx={25} fill={STYLE.accent} opacity={0.25} />
          </g>
          <path d="M40 400 H720 L690 470 Q684 486 664 486 H96 Q76 486 70 470 Z" fill={STYLE.ink} />
          <rect x={320} y={414} width={120} height={16} rx={8} fill="#3a4052" />
          <line
            x1={70}
            y1={520}
            x2={690}
            y2={0}
            stroke={STYLE.danger}
            strokeWidth={30}
            strokeLinecap="round"
            strokeDasharray={820}
            strokeDashoffset={820 * (1 - strike)}
          />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

export const VersusShot: Shot = {
  component: VersusView,
  sfx: (s) => {
    const at = s.w(field<number>(s, "strikeAt", 0));
    return [
      { frame: 0, name: "pop" },
      { frame: at, name: "swish", volume: 0.9 },
      { frame: at + 6, name: "thud", volume: 0.8 },
    ];
  },
};
