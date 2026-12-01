import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Crop, cropHeight, FaceState } from "../components/Crop";
import { Confetti, Meter, Toast, TouchDot } from "../components/Fx";
import { mixPose, Phone, Pose, POSE_DEFAULT, toCanvas } from "../components/Phone";
import { useReel, useRect } from "../lib/context";
import { CLAMP, EASE, float, lerp, pop, ramp, SPRING } from "../lib/motion";
import { fitCss, H, layoutOf, Rect, TimedScene, Vec, W } from "../timeline";
import { Cue, field, Shot, ShotProps } from "./types";

/* ---- JSON shape (all optional except screen + camera) ---- */
type CameraPose = { zoom?: number; rx?: number; ry?: number; rz?: number; focus?: string; at?: Vec };
/** `then`: a second camera move inside the scene, starting on word `when` (+ `delay` frames) */
type Camera = CameraPose & { then?: CameraPose & { when: number; delay?: number } };
type Mark = { id: string; at: number; style?: string }; // style: one of MARK_STYLES, overrides the size rule
type Callout = {
  id: string;
  at: number; // word index; -1 = already on screen when the scene starts
  delay?: number; // extra frames after the word
  to: Vec; // centre of the card, fractions of the frame
  w: number; // card width in canvas px
  tilt?: number;
  stay?: boolean; // keep it for the next scene (no exit animation)
  exit?: "return"; // leave by flying back into its place on the phone instead of fading up
  tapAt?: number; // word index of a tap on the card
  vanish?: boolean; // after the tap the card bursts away
  after?: After; // state change of the element: it is redrawn with a new fill and label
  highlight?: boolean; // false = no ring on the phone screen
  from?: string; // fly out of another callout of this scene (a hero card) instead of the phone
  marks?: Mark[]; // parts of this card pointed at, each on its word (-1 = already there); look: STYLE mark presets
  highlightStyle?: string; // look of the source element on the phone screen, overrides the size rule
};
/** `at`: word index, -1 = already in the new state. */
type After = { at: number; delay?: number } & FaceState;
type Sheet = { screen: string; top: number; openAt?: number; closeAt?: number; closeDelay?: number };
type Tap = { id: string; at: number };
type MeterCfg = { at: number; to: Vec; minutes: number; label: string; size?: number; fill?: number ; parts?: number[]; until?: number };
type At = { at: number; delay?: number };

const resolvePose = (cam: CameraPose | undefined, rect: (id: string) => Rect): Pose => {
  const f = cam?.focus ? rect(cam.focus) : null;
  return {
    zoom: cam?.zoom ?? 1,
    rx: cam?.rx ?? 0,
    ry: cam?.ry ?? 0,
    rz: cam?.rz ?? 0,
    fx: f ? f.x + f.w / 2 : POSE_DEFAULT.fx,
    fy: f ? f.y + f.h / 2 : POSE_DEFAULT.fy,
    ax: cam?.at?.x ?? POSE_DEFAULT.ax,
    ay: cam?.at?.y ?? POSE_DEFAULT.ay,
  };
};

const ENTER: Record<string, (to: Pose) => Pose> = {
  rise: (to) => ({ ...to, zoom: to.zoom * 0.62, rx: 58, rz: -28, ay: to.ay + 0.95 }),
  spin: (to) => ({ ...to, zoom: to.zoom * 0.5, ry: to.ry - 200, rz: 14 }),
  drop: (to) => ({ ...to, zoom: to.zoom * 1.5, rx: -30, ay: to.ay - 1.1 }),
};

const MASK = "linear-gradient(to bottom, transparent 300px, #000 390px)";

const wordAt = (s: TimedScene, a: At) => s.w(a.at) + (a.delay ?? 0);

export const PhoneShotView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const { scenes, content } = useReel();
  const rect = useRect();
  // feed layouts: the picture is drawn through `fit`; the phone dissolves in frame px, under the captions wherever they are
  const L = layoutOf(content);
  const fit = fitCss(L.fit);
  const fade = L.phoneFade;
  const mask = fade ? `linear-gradient(to bottom, transparent ${fade[0]}px, #000 ${fade[1]}px${fade[3] ? `, #000 ${fade[2]}px, transparent ${fade[3]}px` : ""})` : MASK;

  const enter = field<string | null>(scene, "enter", null);
  const callouts = field<Callout[]>(scene, "callouts", []);
  const taps = field<Tap[]>(scene, "taps", []);
  const sheetCfg = field<Sheet | null>(scene, "sheet", null);
  const meter = field<MeterCfg | null>(scene, "meter", null);
  const confetti = field<(At & { to: Vec }) | null>(scene, "confetti", null);
  const toast = field<(At & { text: string; y: number; tone?: string }) | null>(scene, "toast", null);
  const states = field<({ id: string } & After)[]>(scene, "states", []);
  const afterP = (a: After) => (a.at < 0 ? 1 : pop(frame, wordAt(scene, a), SPRING.snappy));
  const defocus = field<number>(scene, "defocus", 0);

  /* camera: previous pose -> this pose, then it keeps drifting */
  const cam = scene.camera as Camera;
  const to = resolvePose(cam, rect);
  const prev = scenes[scene.index - 1];
  const prevCam = prev?.shot === "phone" ? (prev.camera as Camera) : null;
  const from = enter ? ENTER[enter](to) : prevCam ? resolvePose(prevCam.then ?? prevCam, rect) : { ...to, zoom: to.zoom * 0.92 };
  const move = enter ? pop(frame, 0, SPRING.heavy) : pop(frame, 0, SPRING.smooth, 20);
  let pose = mixPose(from, to, move);
  if (cam.then) pose = mixPose(pose, resolvePose(cam.then, rect), pop(frame, scene.w(cam.then.when) + (cam.then.delay ?? 0), SPRING.smooth, 22));
  const t = frame / scene.frames;
  pose.zoom *= 1 + 0.06 * t;
  pose.ry += Math.sin(abs / 34) * 2.2;
  pose.rx += Math.cos(abs / 43) * 1.4;
  pose.ay += Math.sin(abs / 29) * 0.003;
  // every tap punches the camera in for a moment
  const hits = [...taps.map((x) => scene.w(x.at)), ...callouts.filter((c) => c.tapAt !== undefined).map((c) => scene.w(c.tapAt))];
  for (const h of hits) if (frame >= h) pose.zoom *= 1 + 0.035 * Math.exp(-(frame - h) / 5);

  const fog = defocus * ramp(frame, 2, 14);
  // whip blur: proportional to how far the camera travels this frame
  const c0 = toCanvas(from, POSE_DEFAULT.fx, POSE_DEFAULT.fy);
  const c1 = toCanvas(to, POSE_DEFAULT.fx, POSE_DEFAULT.fy);
  const travel = Math.hypot(c1.x - c0.x, c1.y - c0.y) + Math.abs(to.zoom - from.zoom) * 500;
  const whip = enter ? 0 : Math.min(10, Math.abs(move - pop(frame - 1, 0, SPRING.smooth, 20)) * travel * 0.1);

  /* sheet (second screenshot sliding up over the first) */
  let sheet;
  if (sheetCfg) {
    let p = sheetCfg.openAt === undefined ? 1 : pop(frame, scene.w(sheetCfg.openAt) + 4, SPRING.snappy);
    if (sheetCfg.closeAt !== undefined) p *= 1 - pop(frame, scene.w(sheetCfg.closeAt) + (sheetCfg.closeDelay ?? 8), SPRING.snappy);
    sheet = { screen: sheetCfg.screen, top: sheetCfg.top, p };
  }

  const exit = interpolate(frame, [scene.frames - 6, scene.frames], [0, 1], CLAMP);
  const visible = sheet && sheet.p > 0.5 ? sheet.screen : (scene.screen as string);

  return (
    <AbsoluteFill>
      {/* the phone fades out under the caption band, so captions never collide with it */}
      <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>
      <AbsoluteFill style={fit}>
      <Phone
        pose={pose}
        screen={scene.screen as string}
        sheet={sheet}
        dim={fog * 0.5}
        blur={fog * 5 + whip}
        inScreen={{
          highlight: callouts
            .filter((c) => c.at >= 0 && !c.from && c.highlight !== false && rect(c.id).screen === visible)
            .map((c) => ({ id: c.id, style: c.highlightStyle, p: pop(frame, wordAt(scene, c), SPRING.snappy) * (1 - exit) })),
          touch: taps.map((x) => ({ id: x.id, frame, at: scene.w(x.at) })),
          states: states.map((st) => ({ ...st, p: afterP(st) })),
        }}
      />
      </AbsoluteFill>
      </AbsoluteFill>

      <AbsoluteFill style={fit}>
      {meter && (
        <div
          style={{
            position: "absolute",
            left: meter.to.x * W - (meter.size ?? 560) / 2 + float(abs, 9).x,
            top: meter.to.y * H - (meter.size ?? 560) / 2 + float(abs, 9).y,
            opacity: 1 - exit,
            transform: `rotate(${float(abs, 9).r}deg) scale(${1 - exit * 0.15})`,
          }}
        >
          <Meter frame={frame} at={scene.w(meter.at)} minutes={meter.minutes} label={meter.label} size={meter.size} fill={meter.fill} parts={meter.parts} grow={meter.until === undefined ? undefined : Math.max(12, scene.w(meter.until) + 6 - scene.w(meter.at) - 4)} />
        </div>
      )}

      {callouts.map((c, i) => {
        const r = rect(c.id);
        const at = c.at < 0 ? -999 : wordAt(scene, c);
        if (frame < at) return null;
        // where the card flies out from: a hero card, the phone, or (if its screen is hidden) from below
        let src = toCanvas(pose, r.x + r.w / 2, r.y + r.h / 2);
        let srcW = r.w * 0.5 * pose.zoom;
        const hero = c.from ? callouts.find((x) => x.id === c.from) : null;
        if (hero) {
          const hr = rect(hero.id);
          const hk = hero.w / hr.w;
          src = { x: hero.to.x * W + (r.x + r.w / 2 - hr.x - hr.w / 2) * hk, y: hero.to.y * H + (r.y + r.h / 2 - hr.y - hr.h / 2) * hk };
          srcW = r.w * hk;
        } else if (r.screen !== visible) {
          src = { x: c.to.x * W, y: c.to.y * H + 260 };
          srcW = c.w * 0.4;
        }
        const marks = c.marks?.map((m) => ({ id: m.id, style: m.style, p: m.at < 0 ? 1 : pop(frame, scene.w(m.at), SPRING.pop) }));
        // the card nods every time a ring lands on it, so the beat reads at a glance
        const nod = (c.marks ?? []).reduce((acc, m) => {
          const d = frame - scene.w(m.at);
          return m.at >= 0 && d >= 0 && d < 10 ? acc + Math.sin((Math.PI * d) / 10) : acc;
        }, 0);
        const fl = float(abs, i + 1);
        const tapF = c.tapAt !== undefined ? scene.w(c.tapAt) : null;
        const press = tapF === null ? 0 : interpolate(frame, [tapF - 2, tapF, tapF + 7], [0, 1, 0], CLAMP);
        const gone = tapF !== null && c.vanish ? ramp(frame, tapF + 5, tapF + 14) : 0;
        const back = c.exit === "return" && !c.stay ? ramp(frame, scene.frames - 10, scene.frames, EASE.in) : 0;
        // the next scene opens out of this card (`expand`): it stays put until the transition takes it
        const next = scenes[scene.index + 1];
        const opensNext = next?.transition === "expand" && next.expandFrom === c.id;
        const out = c.stay || opensNext || c.exit === "return" ? 0 : exit;
        // the state change lands with a small pop of the element itself
        const ad = c.after && c.after.at >= 0 ? frame - wordAt(scene, c.after) : -1;
        const morph = ad >= 0 && ad < 12 ? Math.sin((Math.PI * ad) / 12) : 0;
        // draw two trailing ghosts while the card is flying: cheap motion blur
        return [2, 1, 0].map((lag) => {
          const p = pop(frame - lag, at, SPRING.pop) * (1 - back);
          if (lag > 0 && (p <= 0 || p > 0.97 || c.at < 0) && back === 0) return null;
          const w = lerp(srcW, c.w, p);
          const x = lerp(src.x, c.to.x * W, p) + fl.x * p;
          const y = lerp(src.y, c.to.y * H, p) + fl.y * p - out * 40;
          const h = cropHeight(r, w);
          return (
            <div
              key={`${c.id}-${lag}`}
              style={{
                position: "absolute",
                left: x - w / 2,
                top: y - h / 2,
                opacity: (lag === 0 ? 1 : lag === 1 ? 0.3 : 0.15) * (1 - out) * (1 - gone) * (1 - Math.max(0, back - 0.85) / 0.15),
                transform: `rotate(${(c.tilt ?? 0) * p + (1 - p) * -10 + fl.r + nod * 1.2}deg) scale(${(1 - press * 0.07) * (1 - out * 0.2) * (1 + gone * 0.35) * (1 + nod * 0.04) * (1 + morph * 0.06)})`,
              }}
            >
              <Crop id={c.id} w={w} shadow={lag === 0 ? Math.min(1, p) : 0} marks={lag === 0 ? marks : undefined} state={c.after && lag === 0 ? { ...c.after, p: afterP(c.after) } : undefined} />
            </div>
          );
        });
      })}

      {callouts.map((c) =>
        c.tapAt === undefined ? null : (
          <TouchDot key={c.id} frame={frame} at={scene.w(c.tapAt)} x={c.to.x * W + c.w * 0.12} y={c.to.y * H + 8} />
        ),
      )}
      {confetti && <Confetti frame={frame} at={wordAt(scene, confetti)} x={confetti.to.x * W} y={confetti.to.y * H} />}
      {toast && <Toast frame={frame} at={wordAt(scene, toast)} x={0} y={toast.y * H} text={toast.text} tone={toast.tone} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const PhoneShot: Shot = {
  component: PhoneShotView,
  ownFit: true,
  sfx: (s) => {
    const cues: Cue[] = [];
    const enter = field<string | null>(s, "enter", null);
    if (enter) cues.push({ frame: 0, name: "whoosh", volume: 0.9 }, { frame: 13, name: "thud", volume: 0.7 });
    else cues.push({ frame: 0, name: "swish", volume: 0.45 });
    for (const c of field<Callout[]>(s, "callouts", [])) {
      if (c.at >= 0) cues.push({ frame: wordAt(s, c), name: "pop" });
      if (c.tapAt !== undefined) cues.push({ frame: s.w(c.tapAt), name: "tap" });
      for (const m of c.marks ?? []) if (m.at >= 0) cues.push({ frame: s.w(m.at), name: "tick" });
    }
    for (const x of field<Tap[]>(s, "taps", [])) cues.push({ frame: s.w(x.at), name: "tap" });
    // a second camera move whooshes, as loud as the move is long
    const cam = s.camera as Camera | undefined;
    if (cam?.then) {
      const d = Math.abs((cam.then.zoom ?? cam.zoom ?? 1) - (cam.zoom ?? 1)) * 3 + (Math.abs((cam.then.rx ?? 0) - (cam.rx ?? 0)) + Math.abs((cam.then.ry ?? 0) - (cam.ry ?? 0))) / 40;
      if (d > 0.15) cues.push({ frame: s.w(cam.then.when) + (cam.then.delay ?? 0), name: "swish", volume: Math.min(0.9, 0.25 + d * 0.5) });
    }
    for (const c of field<Callout[]>(s, "callouts", [])) if (c.exit === "return" && !c.stay) cues.push({ frame: s.frames - 10, name: "swish", volume: 0.35 });
    const sheet = field<Sheet | null>(s, "sheet", null);
    if (sheet?.openAt !== undefined) cues.push({ frame: s.w(sheet.openAt) + 4, name: "swish", volume: 0.8 });
    const meter = field<MeterCfg | null>(s, "meter", null);
    if (meter) {
      cues.push({ frame: s.w(meter.at), name: "pop" });
      for (let i = 0; i < 9; i++) cues.push({ frame: s.w(meter.at) + 4 + i * 3, name: "tick", volume: 0.6 });
    }
    const confetti = field<At | null>(s, "confetti", null);
    if (confetti) cues.push({ frame: wordAt(s, confetti), name: "success" });
    return cues;
  },
};
