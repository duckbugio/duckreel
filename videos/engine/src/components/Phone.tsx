import React from "react";
import { AbsoluteFill, getInputProps, Img, staticFile } from "remotion";
import { rgba } from "../brand";
import { useReel, useRect } from "../lib/context";
import { lerp } from "../lib/motion";
import { H, resolveMarkStyle, SHOT_H, SHOT_W, STYLE, W } from "../timeline";
import { shadowFilter } from "../lib/shadow";
import { FaceState, MarkerStroke, StateFace } from "./Crop";

/**
 * Camera pose of the phone.
 * The point (fx, fy) of the screenshot (px) sits at (ax, ay) of the frame (0..1);
 * zoom and 3D rotation pivot around that point, so a tilted close-up stays on target.
 */
export type Pose = { zoom: number; rx: number; ry: number; rz: number; fx: number; fy: number; ax: number; ay: number };

export const POSE_DEFAULT: Pose = { zoom: 1, rx: 0, ry: 0, rz: 0, fx: SHOT_W / 2, fy: SHOT_H / 2, ax: 0.5, ay: 0.605 };

export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  zoom: lerp(a.zoom, b.zoom, t),
  rx: lerp(a.rx, b.rx, t),
  ry: lerp(a.ry, b.ry, t),
  rz: lerp(a.rz, b.rz, t),
  fx: lerp(a.fx, b.fx, t),
  fy: lerp(a.fy, b.fy, t),
  ax: lerp(a.ax, b.ax, t),
  ay: lerp(a.ay, b.ay, t),
});

/** screenshot px -> canvas px (ignores the 3D tilt; good enough for where a card flies out from) */
export const toCanvas = (p: Pose, px: number, py: number) => ({
  x: p.ax * W + (px - p.fx) * STYLE.screenScale * p.zoom,
  y: p.ay * H + (py - p.fy) * STYLE.screenScale * p.zoom,
});

const BEZEL = 18;
const SW = SHOT_W * STYLE.screenScale;
const SH = SHOT_H * STYLE.screenScale;

export type SheetState = { screen: string; top: number; p: number };
export type InScreen = {
  highlight?: { id: string; p: number; style?: string }[];
  touch?: { id: string; frame: number; at: number }[];
  /** elements of the screen redrawn in a new state (StateFace), e.g. the merge button after the tap */
  states?: ({ id: string; p: number } & FaceState)[];
};

export const Phone: React.FC<{
  pose: Pose;
  screen: string;
  sheet?: SheetState;
  inScreen?: InScreen;
  dim?: number;
  blur?: number;
}> = ({ pose, screen, sheet, inScreen, dim = 0, blur = 0 }) => {
  const { content } = useReel();
  const rect = useRect();
  const k = STYLE.screenScale;
  const ox = pose.fx * k + BEZEL;
  const oy = pose.fy * k + BEZEL;
  const P = STYLE.phone;
  // The body is a stack of slices 3 px apart: seen edge-on they merge into a solid side wall whose
  // visible width follows the pose (the more rotateX / rotateY, the more of it shows).
  const slices = Math.round(P.depth / 3);
  const mix = (a: string, b: string, t: number) => {
    const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const [x, y] = [p(a), p(b)];
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
  };
  const sideButton = (side: "left" | "right", top: number, height: number): React.CSSProperties => ({
    position: "absolute",
    [side]: -5,
    top,
    width: 9,
    height,
    borderRadius: 5,
    background: `linear-gradient(180deg, ${P.frame}, ${P.button})`,
    transform: `translateZ(${-P.depth / 2}px)`,
  });
  const S = STYLE.shadow;
  const markChoice = (getInputProps() as { markStyle?: unknown }).markStyle ?? content.markStyle;
  // `npm run phonecheck` paints the body in a flat colour to measure how much of it the camera sees
  const qaBody = (getInputProps() as { qaBody?: string }).qaBody;
  return (
    // Opacity and blur live on this flat wrapper, never on the 3D element below: a filter or an opacity
    // under 1 on a preserve-3d element flattens it, and the body would vanish for exactly those frames.
    <AbsoluteFill style={{ opacity: 1 - dim * 0.6, filter: blur > 0.05 ? `blur(${blur}px)` : undefined }}>
    <AbsoluteFill style={{ perspective: 2600, perspectiveOrigin: `${pose.ax * 100}% ${pose.ay * 100}%` }}>
      <div
        style={{
          position: "absolute",
          left: pose.ax * W - ox,
          top: pose.ay * H - oy,
          width: SW + BEZEL * 2,
          height: SH + BEZEL * 2,
          transformOrigin: `${ox}px ${oy}px`,
          transform: `scale(${pose.zoom}) rotateX(${pose.rx}deg) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* shadow on the ground: the house preset, scaled for a thick, far object; it shifts against the tilt */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 92,
            transform: `translateZ(${-P.depth}px)`,
            boxShadow:
              `${-pose.ry * 0.5}px ${S.contactY * 5 + pose.rx * 0.3}px ${S.contactBlur * 7}px rgba(${S.color},${S.contactAlpha}), ` +
              `${-pose.ry * 2.4}px ${S.ambientY * 5 + pose.rx * 1.6}px ${S.ambientBlur * 8}px rgba(${S.color},${S.ambientAlpha + 0.05})`,
          }}
        />
        {/* body thickness: slices from the back to the front */}
        {Array.from({ length: slices }, (_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 92,
              background: qaBody ?? mix(P.sideBack, P.side, i / Math.max(1, slices - 1)),
              transform: `translateZ(${-P.depth + (i * P.depth) / slices}px)`,
            }}
          />
        ))}
        {/* side buttons sit in the middle of the wall and peek out when seen from the front */}
        <div style={sideButton("left", 250, 62)} />
        <div style={sideButton("left", 350, 104)} />
        <div style={sideButton("left", 476, 104)} />
        <div style={sideButton("right", 390, 170)} />
        {/* front: metal rim lit from above, then the black glass */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 92,
            background: `linear-gradient(${180 - pose.ry * 1.5}deg, ${P.frame} 0%, ${P.frameShade} 100%)`,
            boxShadow: "inset 0 2px 0 rgba(255,255,255,0.75), inset 0 -1px 0 rgba(21,26,38,0.18)",
          }}
        />
        <div style={{ position: "absolute", inset: 6, borderRadius: 86, background: P.bezel }} />
        <div
          style={{
            position: "absolute",
            left: BEZEL,
            top: BEZEL,
            width: SW,
            height: SH,
            borderRadius: 76,
            overflow: "hidden",
            background: "#fff",
          }}
        >
          <Img src={staticFile(content.screens[screen])} style={{ width: "100%", height: "100%" }} />
          {sheet && sheet.p > 0.001 && (
            <>
              <div style={{ position: "absolute", inset: 0, background: `rgba(20,20,30,${0.2 * Math.min(1, sheet.p)})` }} />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundImage: `url(${staticFile(content.screens[sheet.screen])})`,
                  backgroundSize: "100% 100%",
                  clipPath: `inset(${sheet.top * k}px 0 0 0 round 60px 60px 0 0)`,
                  transform: `translateY(${(1 - sheet.p) * (SHOT_H - sheet.top) * k}px)`,
                }}
              />
            </>
          )}
          {inScreen?.states?.map((st) => {
            const r = rect(st.id);
            const sp = Math.min(1, sheet?.p ?? 0);
            // an element of the sheet rides with the sheet; an element of the base screen is hidden while the sheet covers it
            const onSheet = sheet && r.screen === sheet.screen;
            if (!onSheet && r.screen !== screen) return null;
            const show = onSheet ? (sp > 0.02 ? 1 : 0) : sheet && r.y > sheet.top ? 1 - sp : 1;
            if (show * st.p <= 0.001) return null;
            return (
              <div
                key={`state-${st.id}`}
                style={{
                  position: "absolute",
                  left: r.x * k,
                  top: r.y * k + (onSheet ? (1 - sp) * (SHOT_H - sheet.top) * k : 0),
                  width: r.w * k,
                  height: r.h * k,
                  opacity: show,
                }}
              >
                <StateFace w={r.w * k} h={r.h * k} radius={(r.radius ?? 12) * k} p={st.p} fill={st.fill} label={st.label} icon={st.icon} />
              </div>
            );
          })}
          {/* the element a card flies out of: same language as the marks on cards (STYLE mark presets) */}
          {inScreen?.highlight?.map((h) => {
            const r = rect(h.id);
            const ms = resolveMarkStyle(markChoice, r, h.style);
            const q = Math.min(1, Math.max(0, h.p));
            if (q <= 0.001) return null;
            const [x, y, w, hh] = [r.x * k, r.y * k, r.w * k, r.h * k];
            return (
              <React.Fragment key={h.id}>
                {(ms.dim > 0 || ms.lift > 0) && r.src && (
                  <Img
                    src={staticFile(r.src)}
                    style={{
                      position: "absolute",
                      left: x,
                      top: y,
                      width: w,
                      height: hh,
                      opacity: Math.min(1, h.p * 3),
                      transform: ms.lift ? `translateY(${-ms.lift * 40 * q}px) scale(${1 + ms.lift * h.p})` : undefined,
                      filter: ms.lift ? shadowFilter(q, 0.4) : undefined,
                    }}
                  />
                )}
                <MarkerStroke x={x} y={y - (ms.lift ? ms.lift * 40 * q : 0)} w={w} h={hh} q={q} ms={ms} seed={h.id.length} />
                {ms.underline > 0 && <div style={{ position: "absolute", left: x, top: y + hh + 3, width: w * q, height: 3, borderRadius: 3, background: STYLE.accent }} />}
                {ms.outline > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      left: x - 5,
                      top: y - 5,
                      width: w + 10,
                      height: hh + 10,
                      borderRadius: (r.radius ?? 12) * k + 5,
                      border: `${Math.max(1.5, ms.outline * 0.75)}px solid ${STYLE.accent}`,
                      background: rgba(STYLE.accent, 0.08),
                      opacity: h.p * ms.outlineOpacity,
                      transform: `scale(${1.15 - 0.15 * q})`,
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
          {inScreen?.touch?.map((t) => {
            const r = rect(t.id);
            const d = t.frame - t.at;
            if (d < -10 || d > 22) return null;
            const cx = (r.x + r.w / 2) * k;
            const cy = (r.y + r.h / 2) * k;
            const press = d < 0 ? 1 + -d * 0.06 : 1;
            const rip = Math.max(0, d) / 22;
            return (
              <React.Fragment key={t.id}>
                <div
                  style={{
                    position: "absolute",
                    left: r.x * k,
                    top: r.y * k,
                    width: r.w * k,
                    height: r.h * k,
                    background: rgba(STYLE.accent, d >= 0 ? 0.1 * (1 - rip) : 0),
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: cx - 130 * rip,
                    top: cy - 130 * rip,
                    width: 260 * rip,
                    height: 260 * rip,
                    borderRadius: "50%",
                    border: `5px solid ${rgba(STYLE.accent, 0.8 * (1 - rip))}`,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: cx - 34,
                    top: cy - 34,
                    width: 68,
                    height: 68,
                    borderRadius: "50%",
                    background: "rgba(30,30,50,0.32)",
                    border: "4px solid rgba(255,255,255,0.9)",
                    boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
                    opacity: d < 0 ? (10 + d) / 6 : 1 - d / 10,
                    transform: `scale(${press})`,
                  }}
                />
              </React.Fragment>
            );
          })}
          {/* dynamic island + glass sheen that slides with the tilt */}
          <div style={{ position: "absolute", left: SW / 2 - 94, top: 20, width: 188, height: 56, borderRadius: 28, background: "#000" }} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(${115 + pose.ry * 2}deg, rgba(255,255,255,${0.1 + Math.abs(pose.ry) * 0.008}) 0%, rgba(255,255,255,0) ${28 + pose.ry + pose.rx}%)`,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
    </AbsoluteFill>
  );
};
