import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { Crop } from "../components/Crop";
import { EASE, pop, ramp, SPRING } from "../lib/motion";
import { H, W } from "../timeline";
import { field, Shot, ShotProps } from "./types";

/**
 * Hook shot: pieces of the UI drift in depth like notifications piling up,
 * then get sucked into one point on the last frames (the next shot explodes from it).
 * JSON: "items": ["calloutId", ...], "sink": {x, y}
 */
const SwarmView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const items = field<string[]>(scene, "items", []);
  const sink = field(scene, "sink", { x: 0.5, y: 0.5 });
  const suck = ramp(frame, scene.frames - 10, scene.frames, EASE.in);
  return (
    <AbsoluteFill style={{ perspective: 1600 }}>
      {items.map((id, i) => {
        const depth = 0.35 + random(`d${i}`) * 0.65; // 0.35 far .. 1 near
        const x0 = (0.08 + random(`x${i}`) * 0.84) * W;
        const y0 = (0.34 + random(`y${i}`) * 0.6) * H;
        const dir = random(`v${i}`) > 0.5 ? 1 : -1;
        const p = pop(frame + 7, i * 2, SPRING.pop); // +7: the very first frame (the cover) is already populated
        const drift = frame * (1.5 + depth * 5) * dir;
        const x = x0 + drift + (sink.x * W - x0 - drift) * suck;
        const y = y0 - frame * depth * 2.2 + (sink.y * H - (y0 - frame * depth * 2.2)) * suck;
        const w = 260 + depth * 420;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - w / 2,
              top: y - 60,
              zIndex: Math.round(depth * 100),
              opacity: Math.min(1, p * 1.5) * (0.45 + depth * 0.55),
              filter: depth < 0.6 ? `blur(${(0.6 - depth) * 12}px)` : undefined,
              transform: `scale(${(0.4 + 0.6 * p) * (1 - suck * 0.92)}) rotateZ(${(random(`r${i}`) - 0.5) * 26 + frame * dir * 0.25}deg) rotateY(${(random(`q${i}`) - 0.5) * 50}deg)`,
            }}
          >
            <Crop id={id} w={w} shadow={depth} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const SwarmShot: Shot = {
  component: SwarmView,
  sfx: (s) => [
    ...field<string[]>(s, "items", []).slice(0, 6).map((_, i) => ({ frame: i * 4, name: "pop", volume: 0.45 })),
    { frame: Math.max(0, s.frames - 27), name: "riser", volume: 0.8 },
  ],
};
