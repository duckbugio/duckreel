import React from "react";
import { AbsoluteFill } from "remotion";
import { linearTiming, springTiming, TransitionPresentation, TransitionPresentationComponentProps, TransitionTiming } from "@remotion/transitions";
import { flip } from "@remotion/transitions/flip";
import { slide } from "@remotion/transitions/slide";
import { EASE, SPRING } from "./motion";
import { H, STYLE, TRANSITION_FRAMES, TransitionName, W } from "../timeline";

/** Punch through: the old scene flies past the camera, the new one arrives from depth. */
const Zoom: React.FC<TransitionPresentationComponentProps<Record<string, unknown>>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
}) => {
  const out = presentationDirection === "exiting";
  return (
    <AbsoluteFill
      style={{
        opacity: out ? 1 - Math.min(1, p * 1.6) : Math.min(1, p * 1.8),
        transform: `scale(${out ? 1 + p * 1.1 : 0.55 + 0.45 * p})`,
        filter: p > 0 && p < 1 ? `blur(${(out ? p : 1 - p) * 14}px)` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Brand-colour block sweeps up over the old scene and off the new one. */
const Wipe: React.FC<TransitionPresentationComponentProps<Record<string, unknown>>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
}) => {
  const out = presentationDirection === "exiting";
  const show = out ? p < 0.5 : p >= 0.5;
  const y = out ? 100 - Math.min(1, p * 2) * 100 : -Math.max(0, p * 2 - 1) * 100;
  const running = p > 0 && p < 1;
  const panel = running && (out ? p < 0.5 : p >= 0.5);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: show ? 1 : 0 }}>{children}</AbsoluteFill>
      {panel && (
        <AbsoluteFill style={{ transform: `translateY(${y}%)` }}>
          <AbsoluteFill style={{ background: `linear-gradient(180deg, ${STYLE.accent}, ${STYLE.accentDeep})` }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: -90, height: 92, background: STYLE.accent, opacity: 0.35 }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: -90, height: 92, background: STYLE.accentDeep, opacity: 0.35 }} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** The next screen opens out of a card of the previous scene: a rounded window grows from the card to the frame. */
type Box = { x: number; y: number; w: number; h: number };
const Expand: React.FC<TransitionPresentationComponentProps<{ box?: Box }>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
  passedProps,
}) => {
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ filter: p > 0 && p < 1 ? `blur(${p * 6}px)` : undefined }}>{children}</AbsoluteFill>;
  const b = passedProps.box ?? { x: W / 2, y: H / 2, w: W * 0.6, h: 160 };
  const k = EASE.inOut(Math.min(1, Math.max(0, p)));
  const l = (b.x - b.w / 2) * (1 - k), r = (W - b.x - b.w / 2) * (1 - k);
  const t = (b.y - b.h / 2) * (1 - k), bo = (H - b.y - b.h / 2) * (1 - k);
  const rad = 36 * (1 - k);
  return (
    <AbsoluteFill style={{ clipPath: p >= 1 ? undefined : `inset(${t}px ${r}px ${bo}px ${l}px round ${rad}px)`, opacity: Math.min(1, p * 4) }}>
      {children}
    </AbsoluteFill>
  );
};

type AnyPresentation = TransitionPresentation<Record<string, unknown>>;

export const transitionFor = (name: TransitionName, box?: Box): { presentation: AnyPresentation; timing: TransitionTiming } | null => {
  const d = TRANSITION_FRAMES[name];
  if (!d) return null;
  const smooth = springTiming({ config: SPRING.smooth, durationInFrames: d });
  switch (name) {
    case "push-up":
      return { presentation: slide({ direction: "from-bottom" }) as unknown as AnyPresentation, timing: smooth };
    case "push-left":
      return { presentation: slide({ direction: "from-right" }) as unknown as AnyPresentation, timing: smooth };
    case "flip":
      return { presentation: flip({ direction: "from-right" }) as unknown as AnyPresentation, timing: smooth };
    case "zoom":
      return { presentation: { component: Zoom, props: {} }, timing: linearTiming({ durationInFrames: d, easing: EASE.inOut }) };
    case "expand":
      return { presentation: { component: Expand as unknown as AnyPresentation["component"], props: { box } }, timing: linearTiming({ durationInFrames: d, easing: EASE.inOut }) };
    case "wipe":
      return { presentation: { component: Wipe, props: {} }, timing: linearTiming({ durationInFrames: d, easing: EASE.inOut }) };
    default:
      return null;
  }
};
