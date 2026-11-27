import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Crop } from "../components/Crop";
import { Typing } from "../components/Fx";
import { fontFamily } from "../lib/context";
import { EASE, pop, ramp, SPRING } from "../lib/motion";
import { H, STYLE, W } from "../timeline";
import { field, Shot, ShotProps } from "./types";

/**
 * A big number counts up while cards are dealt into a fan, faster and faster.
 * JSON: "counter": {"to": 12, "at": 2, "label": "open PRs"}, "cards": ["calloutId", ...], "dealAt": 0, "waveAt": 3
 */
/** color / labelColor: a STYLE token name ("ink", "accent", "accentDeep", "soft"...) */
type Counter = { to: number; at: number; label: string; color?: string; labelColor?: string };
const tok = (name: string | undefined, fallback: string) => (name && (STYLE as Record<string, unknown>)[name] as string) || fallback;

const dealFrame = (start: number, i: number) => start + Math.round(9 * Math.sqrt(i) * 1.15); // accelerating deal

const DeckView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const counter = field<Counter>(scene, "counter", { to: 0, at: 0, label: "" });
  const cards = field<string[]>(scene, "cards", []);
  const start = scene.w(field<number>(scene, "dealAt", 0));
  const cAt = scene.w(counter.at);
  const burst = pop(frame, 0, SPRING.pop);
  // the number is already rolling when the scene opens and lands on its word
  const value = Math.round(counter.to * ramp(frame, 4, cAt + 6, EASE.inOut));
  const landed = pop(frame, cAt + 6, SPRING.pop);
  const waveAt = scene.w(field<number>(scene, "waveAt", -1));
  const n = cards.length;
  const leave = ramp(frame, scene.frames, scene.frames + 10, EASE.in);
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0.2 * H,
          textAlign: "center",
          transform: `scale(${0.2 + 0.8 * burst}) translateY(${-leave * 200}px)`,
          opacity: Math.min(1, burst * 2),
        }}
      >
        <div
          style={{
            fontSize: 400,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: -14,
            color: tok(counter.color, STYLE.ink),
            fontVariantNumeric: "tabular-nums",
            transform: `scale(${1 + 0.14 * Math.sin(Math.PI * Math.min(1, landed))})`,
          }}
        >
          {value}
        </div>
        <Typing
          frame={frame}
          at={waveAt > 0 ? waveAt - 3 : cAt + 2}
          text={counter.label}
          cps={30}
          style={{ fontSize: 58, fontWeight: 700, color: tok(counter.labelColor, STYLE.accent), marginTop: 4 }}
        />
      </div>
      <AbsoluteFill style={{ perspective: 1800 }}>
        <div style={{ position: "absolute", inset: 0, transform: `rotateX(${16 - leave * 30}deg) rotateY(${Math.sin(abs / 30) * 5}deg) scale(${1 + 0.05 * (frame / scene.frames)}) translateY(${leave * 500}px)`, transformOrigin: "50% 75%" }}>
          {cards.map((id, i) => {
            const at = dealFrame(start, i);
            if (frame < at) return null;
            const k = i - (n - 1) / 2;
            const sway = Math.sin(abs / 26 + i * 0.5) * 1.2;
            return [2, 1, 0].map((lag) => {
              const p = pop(frame - lag, at, SPRING.pop);
              if (lag > 0 && (p <= 0 || p > 0.96)) return null;
              // riffle: a wave keeps running through the fan, so the deck is never still
              const wave = frame >= waveAt + i * 2 ? Math.max(0, Math.sin(((frame - waveAt - i * 2) / 20) * Math.PI * 2 - 0.2)) : 0;
              const x = W / 2 + k * (62 + ramp(frame, start, scene.frames, EASE.inOut) * 16) * p;
              const y = 0.66 * H + Math.abs(k) * 14 * p + (1 - p) * 900 - wave * 110;
              return (
                <div
                  key={`${i}-${lag}`}
                  style={{
                    position: "absolute",
                    left: x - 250,
                    top: y - 140,
                    opacity: lag === 0 ? 1 : lag === 1 ? 0.3 : 0.14,
                    transformOrigin: "50% 160%",
                    transform: `rotate(${(k * 9 + sway) * p + (1 - p) * -40}deg) scale(${0.6 + 0.4 * p})`,
                  }}
                >
                  <Crop id={id} w={500} shadow={lag === 0 ? 0.8 : 0} />
                </div>
              );
            });
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const DeckShot: Shot = {
  component: DeckView,
  sfx: (s) => {
    const counter = field<Counter>(s, "counter", { to: 0, at: 0, label: "" });
    const start = s.w(field<number>(s, "dealAt", 0));
    return [
      { frame: 0, name: "thud", volume: 0.6 },
      ...field<string[]>(s, "cards", []).map((_, i) => ({ frame: dealFrame(start, i), name: "pop", volume: 0.5 })),
      ...Array.from({ length: 7 }, (_, i) => ({ frame: 5 + Math.round(((s.w(counter.at) + 1) * i) / 6), name: "tick", volume: 0.7 })),
      { frame: s.w(counter.at) + 6, name: "pop" },
    ];
  },
};
