import React from "react";
import { interpolate, random } from "remotion";
import { rgba } from "../brand";
import { BRAND } from "../generated/brand";
import { fontFamily } from "../lib/context";
import { CLAMP, EASE, pop, ramp, SPRING } from "../lib/motion";
import { shadowBox } from "../lib/shadow";
import { STYLE } from "../timeline";

/** Touch indicator for taps on cards that live outside the phone. Lands on `at`. */
export const TouchDot: React.FC<{ frame: number; at: number; x: number; y: number }> = ({ frame, at, x, y }) => {
  const d = frame - at;
  if (d < -12 || d > 24) return null;
  const approach = ramp(frame, at - 12, at);
  const rip = Math.max(0, d) / 24;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x - 190 * rip,
          top: y - 190 * rip,
          width: 380 * rip,
          height: 380 * rip,
          borderRadius: "50%",
          border: `7px solid rgba(255,255,255,${0.95 * (1 - rip)})`,
          boxShadow: `0 0 0 3px ${rgba(STYLE.positive, 0.5 * (1 - rip))}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 46 + (1 - approach) * 90,
          top: y - 46 + (1 - approach) * 130,
          width: 92,
          height: 92,
          borderRadius: "50%",
          background: "rgba(20,20,40,0.34)",
          border: "5px solid rgba(255,255,255,0.95)",
          boxShadow: "0 10px 24px rgba(0,0,0,0.28)",
          opacity: d < 0 ? approach : Math.max(0, 1 - d / 9),
          transform: `scale(${d < 0 ? 1.25 - 0.25 * approach : 0.86})`,
        }}
      />
    </>
  );
};

const CONFETTI = [STYLE.accent, STYLE.positive, STYLE.warning, STYLE.accentLight, STYLE.accentDeep];

/** One-shot particle burst. Deterministic (remotion `random`). */
export const Confetti: React.FC<{ frame: number; at: number; x: number; y: number; count?: number }> = ({
  frame,
  at,
  x,
  y,
  count = 54,
}) => {
  const d = frame - at;
  if (d < 0 || d > 46) return null;
  const t = d / 30;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const ang = random(`a${i}`) * Math.PI * 2;
        const speed = 620 + random(`s${i}`) * 1250;
        const drag = 1 - Math.exp(-3.2 * t);
        const px = x + (Math.cos(ang) * speed * drag) / 3.2;
        const py = y + (Math.sin(ang) * speed * drag) / 3.2 - 160 * drag + 620 * t * t;
        const size = 14 + random(`z${i}`) * 18;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px,
              top: py,
              width: size,
              height: size * (i % 3 === 0 ? 1 : 0.45),
              borderRadius: i % 3 === 0 ? "50%" : 4,
              background: CONFETTI[i % CONFETTI.length],
              opacity: interpolate(d, [28, 46], [1, 0], CLAMP),
              transform: `rotate(${random(`r${i}`) * 360 + d * (10 + random(`w${i}`) * 22)}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

/** Success pill that pops in; the check mark draws itself. */
export const Toast: React.FC<{ frame: number; at: number; x: number; y: number; text: string; tone?: string }> = ({ frame, at, x, y, text, tone }) => {
  if (frame < at) return null;
  const p = pop(frame, at, SPRING.pop);
  const check = ramp(frame, at + 3, at + 13);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: y,
        display: "flex",
        justifyContent: "center",
        transform: `translate(${x}px, ${(1 - p) * 70}px) scale(${0.6 + 0.4 * p})`,
        opacity: Math.min(1, p * 2),
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "26px 46px",
          borderRadius: 999,
          background: tone ? ((STYLE as unknown as Record<string, string>)[tone] ?? tone) : STYLE.positive,
          color: "#fff",
          fontFamily,
          fontWeight: 700,
          fontSize: 52,
          boxShadow: tone ? shadowBox(1, 1.6) : shadowBox(1, 1.6, "24,110,68"),
        }}
      >
        <svg width={52} height={52} viewBox="0 0 24 24">
          <path
            d="M4 12.5l5 5L20 6.5"
            fill="none"
            stroke="#fff"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={24}
            strokeDashoffset={24 * (1 - check)}
          />
        </svg>
        {text}
      </div>
    </div>
  );
};

/** "1h 36m" style value for a number of minutes; the unit letters are the brand's `units` (ч / м for Russian). */
export const formatMinutes = (m: number) => {
  const h = Math.floor(m / 60);
  const mm = Math.round(m % 60);
  const u = BRAND.units;
  return h > 0 ? `${h}${u.hour} ${String(mm).padStart(2, "0")}${u.minute}` : `${mm}${u.minute}`;
};

/** Number that counts up from 0 on `at` and lands exactly on `to` after `dur` frames. */
export const countUp = (frame: number, at: number, to: number, dur = 20) =>
  Math.round(to * interpolate(frame, [at, at + dur], [0, 1], { ...CLAMP, easing: EASE.out }));

/** Ring that fills while the value counts up — the "chart grows" beat. */
export const Meter: React.FC<{
  frame: number;
  at: number;
  minutes: number;
  label: string;
  fill?: number; // 0..1 how far the ring goes
  parts?: number[]; // the terms the value is made of: the ring is cut into these segments
  grow?: number; // frames the ring takes to fill (default 26)
  size?: number;
}> = ({ frame, at, minutes, label, fill = 1, size = 560, parts, grow = 26 }) => {
  const total = (parts ?? []).reduce((a, b) => a + b, 0);
  let run = 0;
  const cuts = total > 0 ? (parts ?? []).map((v) => (run += v) / total) : [];
  const p = pop(frame, at, SPRING.pop);
  const g = interpolate(frame, [at + 4, at + 4 + grow], [0, 1], { ...CLAMP, easing: grow > 30 ? EASE.inOut : EASE.out });
  const r = size * 0.33;
  const c = 2 * Math.PI * r;
  const done = pop(frame, at + 4 + grow, SPRING.pop);
  // the card bumps each time the ring closes a segment, so a slow fill still has beats
  const ease = grow > 30 ? EASE.inOut : EASE.out;
  let bump = 0;
  for (const cut of cuts) {
    let hit = at + 4 + grow;
    for (let f = at + 4; f <= at + 4 + grow; f++) {
      if (interpolate(f, [at + 4, at + 4 + grow], [0, 1], { ...CLAMP, easing: ease }) >= cut - 0.001) {
        hit = f;
        break;
      }
    }
    const d = frame - hit;
    if (d >= 0 && d < 9) bump += Math.sin((Math.PI * d) / 9);
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.14,
        background: "#fff",
        boxShadow: shadowBox(1, 2),
        opacity: Math.min(1, p * 1.6),
        transform: `scale(${(0.5 + 0.5 * p) * (1 + 0.05 * bump)})`,
        position: "relative",
        fontFamily,
      }}
    >
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id="meter" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={STYLE.accent} />
            <stop offset="1" stopColor={STYLE.accentDeep} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={STYLE.accentPale} strokeWidth={size * 0.055} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#meter)"
          strokeWidth={size * 0.055}
          strokeLinecap={cuts.length ? "butt" : "round"}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - g * fill)}
        />
        {/* one notch per term (review round, fix round...), cut as the ring passes it */}
        {cuts.map((f, i) => {
          const a = f * fill * 2 * Math.PI;
          const on = g * fill >= f * fill - 0.001 ? 1 : 0;
          return (
            <line
              key={i}
              x1={size / 2 + Math.cos(a) * (r - size * 0.04)}
              y1={size / 2 + Math.sin(a) * (r - size * 0.04)}
              x2={size / 2 + Math.cos(a) * (r + size * 0.04)}
              y2={size / 2 + Math.sin(a) * (r + size * 0.04)}
              stroke="#fff"
              strokeWidth={size * 0.018}
              opacity={on}
            />
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        <div
          style={{
            fontSize: size * 0.135,
            fontWeight: 800,
            color: STYLE.ink,
            letterSpacing: -2,
            fontVariantNumeric: "tabular-nums",
            transform: `scale(${1 + 0.08 * Math.sin(Math.PI * Math.min(1, done))})`,
          }}
        >
          {formatMinutes(minutes * g)}
        </div>
        <div style={{ fontSize: size * 0.046, fontWeight: 600, color: STYLE.soft }}>{label}</div>
      </div>
    </div>
  );
};

/** Text that types itself, `cps` characters per second, with a caret. */
export const Typing: React.FC<{ frame: number; at: number; text: string; cps?: number; style?: React.CSSProperties }> = ({
  frame,
  at,
  text,
  cps = 22,
  style,
}) => {
  const n = Math.max(0, Math.min(text.length, Math.floor(((frame - at) * cps) / 30)));
  const doneAt = at + Math.ceil((text.length * 30) / cps);
  // the caret blinks twice after the last letter, then leaves
  const caret = n < text.length || (frame < doneAt + 24 && Math.floor((frame - doneAt) / 6) % 2 === 1);
  return (
    <div style={{ whiteSpace: "pre", ...style }}>
      {text.slice(0, n)}
      <span style={{ opacity: frame >= at && caret ? 1 : 0, color: STYLE.accent }}>|</span>
      <span style={{ opacity: 0 }}>{text.slice(n)}</span>
    </div>
  );
};
