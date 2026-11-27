import React from "react";
import { getInputProps, Img, staticFile } from "remotion";
import { rgba } from "../brand";
import { useReel, useRect } from "../lib/context";
import { shadowFilter } from "../lib/shadow";
import { MarkStyle, resolveMarkStyle, STYLE } from "../timeline";

/**
 * A callout drawn `w` canvas px wide: the UI element itself, cut out of the screenshot on a
 * transparent background (`npm run cutouts`), with our own soft shadow following its shape.
 * Swap the PNG, re-run the cutouts, and it updates.
 */
export const Crop: React.FC<{
  id: string;
  w: number;
  shadow?: number; // 0..1, 0 = no shadow (ghost copies)
  style?: React.CSSProperties;
  /** rings around smaller callouts that live inside this one; p = 0..1 */
  marks?: { id: string; p: number; style?: string }[];
  /** the element after a state change (see StateFace); p = 0..1 */
  state?: FaceState & { p: number };
}> = ({ id, w, shadow = 1, style, marks, state }) => {
  const rect = useRect();
  const r = rect(id);
  const k = w / r.w;
  const h = r.h * k;
  const { content } = useReel();
  const markChoice = (getInputProps() as { markStyle?: unknown }).markStyle ?? content.markStyle;
  return (
    <div style={{ width: w, height: h, position: "relative", ...style }}>
      <Img
        src={staticFile(r.src ?? "")}
        style={{
          width: "100%",
          height: "100%",
          display: "block",
          filter: shadowFilter(shadow),
        }}
      />
      {state && state.p > 0.001 && <StateFace w={w} h={r.h * k} radius={(r.radius ?? 12) * k} {...state} />}
      {marks?.map((m) => {
        const s = rect(m.id);
        if (m.p <= 0) return null;
        const ms = resolveMarkStyle(markChoice, s, m.style);
        const q = Math.min(1, m.p);
        const x = (s.x - r.x) * k;
        const y = (s.y - r.y) * k;
        const mw = s.w * k;
        const mh = s.h * k;
        const rad = (s.radius ?? 12) * k;
        const pad = 7;
        return (
          <React.Fragment key={m.id}>
            {(ms.dim > 0 || ms.lift > 0) && (
              // the part itself, cut out of the card again: full contrast over the dimmed card, and it can rise
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity: Math.min(1, m.p * 3),
                  transformOrigin: `${x + mw / 2}px ${y + mh / 2}px`,
                  transform: ms.lift ? `translateY(${-ms.lift * 90 * q}px) scale(${1 + ms.lift * m.p})` : undefined,
                  filter: ms.lift ? shadowFilter(q, 0.55) : undefined,
                }}
              >
                <div style={{ position: "absolute", inset: 0, clipPath: `inset(${y - pad}px ${w - x - mw - pad}px ${h - y - mh - pad}px ${x - pad}px round ${rad + pad}px)` }}>
                  <Img src={staticFile(r.src ?? "")} style={{ width: "100%", height: "100%", display: "block" }} />
                  {ms.lift > 0 && <MarkerStroke x={x} y={y} w={mw} h={mh} q={q} ms={ms} seed={m.id.length} />}
                </div>
              </div>
            )}
            {!ms.lift && <MarkerStroke x={x} y={y} w={mw} h={mh} q={q} ms={ms} seed={m.id.length} />}
            {ms.underline > 0 && (
              <>
                <div style={{ position: "absolute", left: x, top: y + mh + 5, width: mw * q, height: ms.underline, borderRadius: ms.underline, background: STYLE.accent }} />
                <div
                  style={{
                    position: "absolute",
                    left: x + mw * q - ms.underline * 1.3,
                    top: y + mh + 5 - ms.underline * 0.8,
                    width: ms.underline * 2.6,
                    height: ms.underline * 2.6,
                    borderRadius: "50%",
                    background: STYLE.accent,
                    transform: `scale(${m.p})`,
                  }}
                />
              </>
            )}
            {ms.outline > 0 && (
              <div
                style={{
                  position: "absolute",
                  left: x - 8,
                  top: y - 8,
                  width: mw + 16,
                  height: mh + 16,
                  borderRadius: rad + 8,
                  border: `${ms.outline}px solid ${STYLE.accent}`,
                  background: rgba(STYLE.accent, "0.10"),
                  opacity: q * ms.outlineOpacity,
                  transform: `scale(${1.5 - 0.5 * m.p})`,
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/**
 * A highlighter stroke over an element (x, y, w, h in px of the parent). It wipes in left to right with `q`.
 * Blend `darken`: white and pale chips take the tint, text, icons and solid buttons keep their colour,
 * so it never muddies a green chip the way a multiply would.
 */
export const MarkerStroke: React.FC<{ x: number; y: number; w: number; h: number; q: number; ms: MarkStyle; seed?: number }> = ({ x, y, w, h, q, ms, seed = 0 }) => {
  if (ms.marker <= 0 || q <= 0) return null;
  const blend: React.CSSProperties = { position: "absolute", mixBlendMode: "darken", opacity: ms.markerOpacity };
  if (ms.markerShape === "thin")
    return <div style={{ ...blend, left: x - 6, top: y + h * (1 - ms.marker) + 2, width: w + 12, height: h * ms.marker, borderRadius: 6, background: STYLE.accentLight, clipPath: `inset(0 ${(1 - q) * 100}% 0 0 round 6px)`, transform: "skewX(-8deg) rotate(-0.6deg)" }} />;
  const padX = Math.max(8, h * 0.22);
  const padY = ms.marker >= 1 ? Math.max(3, h * 0.1) : 0;
  const bw = w + padX * 2;
  const bh = h * ms.marker + padY * 2;
  const left = x - padX;
  const top = y + h * (1 - ms.marker) - padY + (ms.marker < 1 ? h * 0.06 : 0);
  if (ms.markerShape === "bar")
    return <div style={{ ...blend, left, top, width: bw, height: bh, borderRadius: Math.min(bh * 0.32, 14), background: STYLE.accentLight, clipPath: `inset(0 ${(1 - q) * 100}% 0 0 round ${Math.min(bh * 0.32, 14)}px)`, transform: "skewX(-7deg) rotate(-0.7deg)" }} />;
  // rough: wobbly top and bottom edges, ragged ends, like a real felt tip
  const n = 9;
  const rnd = (i: number) => Math.sin((i + 1) * 12.9898 + seed * 78.233) * 0.5 + 0.5;
  const topEdge = Array.from({ length: n + 1 }, (_, i) => `${(i / n) * bw},${rnd(i) * bh * 0.2}`);
  const bottomEdge = Array.from({ length: n + 1 }, (_, i) => `${((n - i) / n) * bw},${bh - rnd(i + 20) * bh * 0.14}`);
  return (
    <svg width={bw} height={bh} style={{ ...blend, left, top, overflow: "visible", clipPath: `inset(-10px ${(1 - q) * 100}% -10px -10px)`, transform: "rotate(-1.2deg)" }}>
      <polygon points={[`-${bh * 0.12},${bh * 0.55}`, ...topEdge, `${bw + bh * 0.16},${bh * 0.4}`, ...bottomEdge].join(" ")} fill={STYLE.accentLight} strokeLinejoin="round" stroke={STYLE.accentLight} strokeWidth={bh * 0.12} />
    </svg>
  );
};

/**
 * A state change of a UI element ("Merge" -> "Merged"): `"after": {"at": 6, "fill": "accent", "label": "Merged", "icon": "merge"}`.
 * The cutout is a picture, so the new state is drawn by us on top of it with the element's own
 * shape: fill from a STYLE token, white label, optional icon. No recolouring, so no fringes.
 */
export type FaceState = { fill?: string; label: string; icon?: string };

export const tokenColor = (name: string | undefined, fallback: string) =>
  name ? ((STYLE as unknown as Record<string, string>)[name] ?? name) : fallback;

const FACE_ICONS: Record<string, React.ReactNode> = {
  merge: (
    <>
      <circle cx="7" cy="5.5" r="2.5" />
      <circle cx="17" cy="16.5" r="2.5" />
      <path d="M7 8v11 M7 10c0 4 3 6.5 7.5 6.5" />
    </>
  ),
  check: <path d="M4.5 12.5l5 5L19.5 7" />,
};

export const StateFace: React.FC<FaceState & { w: number; h: number; radius: number; p: number }> = ({ w, h, radius, p, fill, label, icon }) => {
  const size = Math.min(h * 0.4, (w * 0.8) / (label.length * 0.62 + (icon ? 1.4 : 0)));
  const q = Math.min(1, p);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: radius,
        background: tokenColor(fill, STYLE.accent),
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        fontWeight: 700,
        fontSize: size,
        letterSpacing: -0.3,
        whiteSpace: "nowrap",
        opacity: Math.min(1, p * 3),
        clipPath: `circle(${q * 75}% at 50% 50%)`,
      }}
    >
      {/* the new label slides up into place while the colour spreads: one object changing, not a second one arriving */}
      <div style={{ display: "flex", alignItems: "center", gap: size * 0.35, transform: `translateY(${(1 - q) * h * 0.45}px)`, opacity: Math.min(1, Math.max(0, p * 2 - 0.4)) }}>
        {icon && FACE_ICONS[icon] && (
          <svg width={size * 1.15} height={size * 1.15} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            {FACE_ICONS[icon]}
          </svg>
        )}
        {label}
      </div>
    </div>
  );
};

export const cropHeight = (r: { w: number; h: number }, w: number) => (r.h * w) / r.w;
