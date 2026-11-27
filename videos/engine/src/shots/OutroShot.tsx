import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { Crop, cropHeight, FaceState } from "../components/Crop";
import { Typing } from "../components/Fx";
import { BRAND } from "../generated/brand";
import { fontFamily, useRect } from "../lib/context";
import { float, pop, ramp, SPRING } from "../lib/motion";
import { shadowBox } from "../lib/shadow";
import { H, STYLE, Vec, W } from "../timeline";
import { field, Shot, ShotProps } from "./types";

/**
 * Sign-off: logo card lands, the name types itself, then one piece of every feature
 * shown in the reel flies in around it ("group photo").
 * JSON: "outro": {"title", "subtitle", "logo" (default: the brand's)}, "recap": [{"id", "to": {x,y}, "w", "tilt"}],
 *       "recapAt": 0, "recapDelay": 10, "recapStagger": 3 (frames between cards), "subtitleAt": 1, "sealAt": 3 (word indexes)
 */
type Recap = { id: string; to: Vec; w: number; tilt?: number; after?: FaceState }; // `after`: show the element in its new state

const recapFrame = (s: ShotProps["scene"]) => s.w(field<number>(s, "recapAt", 0)) + field<number>(s, "recapDelay", 10);

const OutroView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const rect = useRect();
  const o = { title: "", subtitle: "", logo: BRAND.logo, ...field<{ title?: string; subtitle?: string; logo?: string }>(scene, "outro", {}) };
  const recap = field<Recap[]>(scene, "recap", []);
  const rAt = recapFrame(scene);
  const sAt = scene.w(field<number>(scene, "subtitleAt", 1));
  const sealAt = scene.w(field<number>(scene, "sealAt", -1));
  const p = pop(frame, 2, SPRING.heavy);
  const sub = ramp(frame, sAt, sAt + 10);
  const seal = pop(frame, sealAt, SPRING.pop);
  const sealDraw = ramp(frame, sealAt + 3, sealAt + 12);
  const pulse = frame >= sealAt ? Math.sin(Math.PI * Math.min(1, (frame - sealAt) / 10)) : 0;
  const breathe = 1 + ramp(frame, 0, scene.frames) * 0.04;
  return (
    <AbsoluteFill style={{ fontFamily, transform: `scale(${breathe})` }}>
      {recap.map((r, i) => {
        const at = rAt + 2 + i * field<number>(scene, "recapStagger", 3);
        if (frame < at) return null;
        const fl = float(abs, i + 3, 16);
        const h = cropHeight(rect(r.id), r.w);
        const fromX = r.to.x < 0.5 ? -700 : W + 700;
        const fromY = r.to.y < 0.5 ? -300 : H + 300;
        return [2, 1, 0].map((lag) => {
          const q = pop(frame - lag, at, SPRING.pop);
          if (lag > 0 && (q <= 0 || q > 0.96)) return null;
          // on the seal word every card leans in towards the logo
          const x = fromX + (r.to.x * W - fromX) * q + fl.x + (W / 2 - r.to.x * W) * 0.06 * pulse;
          const y = fromY + (r.to.y * H - fromY) * q + fl.y + (0.5 * H - r.to.y * H) * 0.06 * pulse;
          return (
            <div
              key={`${i}-${lag}`}
              style={{
                position: "absolute",
                left: x - r.w / 2,
                top: y - h / 2,
                opacity: lag === 0 ? 1 : lag === 1 ? 0.3 : 0.14,
                transform: `rotate(${(r.tilt ?? 0) * q + (1 - q) * 50 + fl.r}deg)`,
              }}
            >
              <Crop id={r.id} w={r.w} shadow={lag === 0 ? 0.9 : 0} state={r.after ? { ...r.after, p: 1 } : undefined} />
            </div>
          );
        });
      })}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0.335 * H,
          display: "flex",
          justifyContent: "center",
          opacity: Math.min(1, p * 2),
          transform: `translateY(${(1 - p) * 500}px) rotate(${(1 - p) * 10}deg) scale(${(0.7 + 0.3 * p) * (1 + 0.05 * pulse)})`,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 26,
            padding: "64px 70px 58px",
            minWidth: 760,
            borderRadius: 60,
            background: "#fff",
            boxShadow: shadowBox(1, 2.4),
            position: "relative",
          }}
        >
          {frame >= sealAt && (
            <div
              style={{
                position: "absolute",
                right: -38,
                top: -38,
                width: 132,
                height: 132,
                borderRadius: "50%",
                background: STYLE.positive,
                boxShadow: shadowBox(1, 1.2, "24,110,68"),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transform: `scale(${seal}) rotate(${(1 - seal) * -60}deg)`,
              }}
            >
              <svg width={76} height={76} viewBox="0 0 24 24">
                <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={24} strokeDashoffset={24 * (1 - sealDraw)} />
              </svg>
            </div>
          )}
          {o.logo && (
            <Img
              src={staticFile(`shared/${o.logo}`)}
              style={{ width: 210, height: 210, borderRadius: 50, transform: `rotate(${(1 - p) * -40}deg) scale(${0.5 + 0.5 * p})` }}
            />
          )}
          <Typing frame={frame} at={scene.w(0)} text={o.title} cps={20} style={{ fontSize: 104, fontWeight: 800, color: STYLE.ink, letterSpacing: -2 }} />
          <div style={{ fontSize: 42, fontWeight: 600, color: STYLE.soft, opacity: sub, transform: `translateY(${(1 - sub) * 20}px)` }}>
            {o.subtitle}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const OutroShot: Shot = {
  component: OutroView,
  sfx: (s) => {
    const rAt = recapFrame(s);
    const sealAt = s.w(field<number>(s, "sealAt", -1));
    return [
      { frame: 2, name: "thud", volume: 0.8 },
      ...Array.from({ length: 5 }, (_, i) => ({ frame: s.w(0) + i * 3, name: "key", volume: 0.7 })),
      ...field<Recap[]>(s, "recap", []).map((_, i) => ({ frame: rAt + 2 + i * field<number>(s, "recapStagger", 3), name: "pop", volume: 0.55 })),
      { frame: sealAt, name: "success", volume: 0.7 },
      { frame: sealAt, name: "thud", volume: 0.5 },
    ];
  },
};
