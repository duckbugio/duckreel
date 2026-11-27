import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { fontFamily } from "../lib/context";
import { pop, ramp, SPRING } from "../lib/motion";
import { shadowBox } from "../lib/shadow";
import { STYLE, W } from "../timeline";
import { Icon } from "./Icon";

/** Shared pieces of the explainer shots (videos in the `explainer` layout). */

export type Tone = "brand" | "ink" | "positive" | "danger" | "muted";
export const toneColor = (t: Tone = "brand") =>
  ({ brand: STYLE.accent, ink: STYLE.ink, positive: STYLE.positive, danger: STYLE.danger, muted: STYLE.soft })[t];

/** Beat convention of every explainer shot: -1 = already on screen, undefined = not in this scene. */
export const beat = (scene: { w: (i?: number) => number }, at: number | undefined, delay = 0) =>
  at === undefined ? Infinity : at < 0 ? -999 : scene.w(at) + delay;

/** Side margin every explainer picture keeps: nothing readable sits closer to the frame edge. */
export const SAFE = 64;
export const SAFE_W = W - SAFE * 2;

/** Font size that lets `text` fit `width` on one line (a bold geometric sans such as Montserrat is about 0.62 em per character; pass `k` for a wider font). */
export const fit = (text: string, width: number, max: number, k = 0.62) => Math.min(max, width / (Math.max(1, text.length) * k));

/**
 * Root of an explainer picture. With `--props='{"qa":true}'` it measures the settled frame and fails the
 * render when a visible element leaves the safe area or a text is clipped by its container
 * (`npm run fit` runs this for every explainer scene). Mark intended clipping with data-clip="ok".
 */
export const Stage: React.FC<{ children: React.ReactNode; scene?: { frames: number } }> = ({ children, scene }) => {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useCurrentFrame();
  const qa = Boolean((getInputProps() as { qa?: boolean }).qa);
  useLayoutEffect(() => {
    if (!qa) return;
    const handle = delayRender("fit check");
    document.fonts.ready.then(() => {
      const root = ref.current;
      const problems: string[] = [];
      const seen = new Set<string>();
      const visible = (el: Element) => {
        let o = 1;
        for (let n: Element | null = el; n && n !== root; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
        return o > 0.5;
      };
      root?.querySelectorAll<HTMLElement>("*").forEach((el) => {
        if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") return;
        if (el.closest("[data-fit='skip']")) return; // full-frame overlays such as arrows
        let r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || !visible(el)) return;
        const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0);
        const own = textNodes.length > 0;
        if (own) {
          // measure the glyphs, not the box: a centred title lives in a full-width box
          const range = document.createRange();
          range.selectNodeContents(el);
          const rects = Array.from(range.getClientRects()).filter((x) => x.width > 0);
          if (rects.length) r = new DOMRect(Math.min(...rects.map((x) => x.left)), r.top, Math.max(...rects.map((x) => x.right)) - Math.min(...rects.map((x) => x.left)), r.height);
        }
        const label = (el.textContent ?? "").trim().slice(0, 40) || el.tagName.toLowerCase();
        const add = (msg: string) => {
          if (!seen.has(msg)) problems.push(msg);
          seen.add(msg);
        };
        if ((own || el.tagName === "IMG" || el.tagName.toLowerCase() === "svg") && (r.left < SAFE - 1.5 || r.right > W - SAFE + 1.5))
          add(`"${label}" leaves the safe area (x ${Math.round(r.left)}…${Math.round(r.right)}, allowed ${SAFE}…${W - SAFE})`);
        const cs = getComputedStyle(el);
        if (el.dataset.clip !== "ok" && (cs.overflowX === "hidden" || cs.textOverflow === "ellipsis") && el.scrollWidth > el.clientWidth + 2)
          add(`"${label}" is clipped by its container (${el.scrollWidth}px of text in ${el.clientWidth}px)`);
      });
      if (problems.length) cancelRender(new Error(`QA-FIT ${JSON.stringify(problems)}`));
      else continueRender(handle);
    });
  }, [qa, frame]);
  return (
    // a slow push-in keeps a held picture alive while it is being read; it ends at exactly 1,
    // so the settled frame is the layout the fit check measures
    <AbsoluteFill ref={ref} style={{ fontFamily, transform: `scale(${scene ? 0.965 + 0.035 * Math.min(1, frame / scene.frames) : 1})`, transformOrigin: "50% 40%" }}>
      {children}
    </AbsoluteFill>
  );
};

/** White rounded surface with the house shadow. */
export const Surface: React.FC<{ p?: number; radius?: number; style?: React.CSSProperties; children?: React.ReactNode; lift?: number }> = ({
  p = 1,
  radius = 36,
  style,
  children,
  lift = 1.6,
}) => (
  <div style={{ background: "#fff", borderRadius: radius, boxShadow: shadowBox(Math.min(1, p), lift), fontFamily, ...style }}>{children}</div>
);

/** Icon on a pale tile with a label chip under it. */
export const Tile: React.FC<{ icon: string; label?: string; p: number; draw?: number; size?: number; tone?: Tone; active?: number; labelWidth?: number }> = ({
  icon,
  label,
  p,
  draw = 1,
  size = 220,
  tone = "brand",
  active = 0,
  labelWidth,
}) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: Math.min(1, p * 2), transform: `scale(${0.4 + 0.6 * p})`, fontFamily }}>
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        background: active > 0.5 ? toneColor(tone) : "#fff",
        color: active > 0.5 ? "#fff" : toneColor(tone),
        boxShadow: shadowBox(Math.min(1, p), 1.8),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        outline: `${4 * active}px solid ${STYLE.accentLight}`,
        outlineOffset: 6,
      }}
    >
      <Icon name={icon} size={size * 0.52} draw={draw} />
    </div>
    {label &&
      (() => {
        // one line when it fits at a readable size, otherwise wrap inside the room the tile has
        const room = (labelWidth ?? size) - 40;
        const one = fit(label, room, 38);
        const wrap = one < 30;
        return (
          <div
            style={{
              padding: "8px 20px",
              borderRadius: wrap ? 26 : 999,
              background: STYLE.accentPale,
              color: STYLE.accentDeep,
              fontSize: wrap ? Math.min(34, fit(label.split(" ").sort((a, b) => b.length - a.length)[0], room, 34)) : one,
              lineHeight: 1.15,
              fontWeight: 700,
              whiteSpace: wrap ? "normal" : "nowrap",
              textAlign: "center",
              maxWidth: room + 40,
            }}
          >
            {label}
          </div>
        );
      })()}
  </div>
);

/** Rubber-stamp verdict that slams in, slightly rotated. */
export const Stamp: React.FC<{ frame: number; at: number; text: string; tone?: Tone; size?: number; rotate?: number }> = ({
  frame,
  at,
  text,
  tone = "danger",
  size = 72,
  rotate = -8,
}) => {
  if (frame < at) return null;
  const p = pop(frame, at, SPRING.pop);
  return (
    <div
      style={{
        display: "inline-block",
        padding: `${size * 0.14}px ${size * 0.42}px`,
        border: `${Math.max(5, size * 0.09)}px solid ${toneColor(tone)}`,
        borderRadius: size * 0.28,
        color: toneColor(tone),
        background: "rgba(255,255,255,0.92)",
        fontFamily,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: 2,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        opacity: Math.min(1, p * 2),
        transform: `rotate(${rotate}deg) scale(${2.2 - 1.2 * Math.min(1, p)})`,
        boxShadow: shadowBox(Math.min(1, p), 1.4),
      }}
    >
      {text}
    </div>
  );
};

/** Arrow that draws itself from (x1,y1) to (x2,y2) in canvas px. */
export const Arrow: React.FC<{ frame: number; at: number; x1: number; y1: number; x2: number; y2: number; color?: string; dashed?: boolean }> = ({
  frame,
  at,
  x1,
  y1,
  x2,
  y2,
  color = STYLE.accent,
  dashed,
}) => {
  if (frame < at) return null;
  const t = ramp(frame, at, at + 10);
  const ex = x1 + (x2 - x1) * t, ey = y1 + (y2 - y1) * t;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 22;
  return (
    <svg data-fit="skip" style={{ position: "absolute", inset: 0, overflow: "visible" }} width="100%" height="100%">
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={dashed ? "4 16" : undefined} />
      <path
        d={`M${ex} ${ey} L${ex - h * Math.cos(a - 0.5)} ${ey - h * Math.sin(a - 0.5)} M${ex} ${ey} L${ex - h * Math.cos(a + 0.5)} ${ey - h * Math.sin(a + 0.5)}`}
        stroke={color}
        strokeWidth={7}
        strokeLinecap="round"
        fill="none"
        opacity={t}
      />
    </svg>
  );
};

/** Heading of a stage: small, above the visual. */
export const StageTitle: React.FC<{ text?: string; p: number; top: number }> = ({ text, p, top }) =>
  text ? (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top,
        textAlign: "center",
        fontFamily,
        fontSize: 60,
        fontWeight: 800,
        letterSpacing: -1,
        color: STYLE.accentDeep,
        opacity: Math.min(1, p * 2),
        transform: `translateY(${(1 - Math.min(1, p)) * 30}px)`,
      }}
    >
      {text}
    </div>
  ) : null;
