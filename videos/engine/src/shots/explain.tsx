import React from "react";
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from "remotion";
import { rgb, rgba } from "../brand";
import { Arrow, beat, fit, SAFE, SAFE_W, Stage, StageTitle, Stamp, Surface, Tile, Tone, toneColor } from "../components/Explain";
import { Typing } from "../components/Fx";
import { Icon } from "../components/Icon";
import { fontFamily, useReel } from "../lib/context";
import { EASE, float, pop, ramp, SPRING } from "../lib/motion";
import { shadowBox } from "../lib/shadow";
import { layoutOf, logoOf, STYLE, TimedScene, W } from "../timeline";
import { tileStyleOf } from "../components/Glyph";
import { Cue, field, Shot, ShotProps } from "./types";

/**
 * Explainer shots: concept-first visuals for the `explainer` layout (header on top, stage in the
 * middle, captions below). Every beat field is a word index; -1 = already on screen when the scene
 * starts (so consecutive scenes can build one picture), omitted = not in this scene.
 */

const useStage = () => {
  const { content } = useReel();
  const s = layoutOf(content).stage;
  return { top: s.top, bottom: s.bottom, cy: (s.top + s.bottom) / 2, h: s.bottom - s.top };
};
const cue = (frame: number, name: string, volume?: number): Cue[] => (Number.isFinite(frame) && frame >= 0 ? [{ frame, name, volume }] : []);

/* ------------------------------------------------------------------ sting */

/**
 * Rubric intro: logo lands, the series title types, the episode title pops with a marker stroke.
 * Texts come from the series (`seriesTitle`, `logo`) and the reel (`episode`). JSON: "titleAt", "episodeAt".
 */
const StingView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const { content } = useReel();
  const tAt = beat(scene, field<number>(scene, "titleAt", 0));
  const eAt = beat(scene, field<number>(scene, "episodeAt", 1));
  const logo = pop(frame, 0, SPRING.heavy);
  const ep = pop(frame, eAt, SPRING.pop);
  const stroke = ramp(frame, eAt + 4, eAt + 16);
  const fl = float(abs, 4, 10);
  return (
    // feed layout: the block (logo 420 .. subtitle 1170) moves up so that, drawn through `fit`, it ends above the captions
    <AbsoluteFill style={{ fontFamily, alignItems: "center", top: layoutOf(content).feed ? -150 : 0 }}>
      <svg width={W} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {[0, 1, 2, 3].map((i) => {
          const t = ((frame + i * 22) % 88) / 88;
          return <circle key={i} cx={W / 2} cy={640} r={140 + t * 1000} fill="none" stroke={STYLE.accentLight} strokeWidth={10 - t * 6} opacity={(1 - t) * 0.7 * Math.min(1, frame / 8)} />;
        })}
      </svg>
      {logoOf(content) && (
        <Img
          src={staticFile(`shared/${logoOf(content)}`)}
          style={{
            position: "absolute",
            top: 420 + fl.y,
            width: 230,
            height: 230,
            borderRadius: 56,
            boxShadow: shadowBox(logo, 2),
            opacity: Math.min(1, logo * 2),
            transform: `translateY(${(1 - logo) * -220}px) rotate(${(1 - logo) * -30 + fl.r * 2}deg)`,
          }}
        />
      )}
      <div style={{ position: "absolute", top: 700, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Typing frame={frame} at={tAt} text={content.seriesTitle ?? ""} cps={26} style={{ fontSize: 76, fontWeight: 800, letterSpacing: -2, color: STYLE.ink }} />
      </div>
      <div style={{ position: "absolute", top: 830, opacity: Math.min(1, ep * 2), transform: `scale(${0.4 + 0.6 * ep}) rotate(${(1 - ep) * -5}deg)` }}>
        <div style={{ position: "absolute", left: -18, right: -18, bottom: 26, height: 64, borderRadius: 14, background: STYLE.accentLight, opacity: 0.85, clipPath: `inset(0 ${(1 - stroke) * 100}% 0 0)`, transform: "skewX(-8deg) rotate(-0.6deg)" }} />
        <div style={{ position: "relative", fontSize: 240, fontWeight: 800, letterSpacing: -6, lineHeight: 1.05, color: STYLE.accentDeep }}>{content.episode?.title}</div>
      </div>
      {content.episode?.subtitle && (
        <div style={{ position: "absolute", top: 1110, fontSize: 46, fontWeight: 600, color: STYLE.soft, opacity: ramp(frame, eAt + 10, eAt + 20), transform: `translateY(${(1 - ramp(frame, eAt + 10, eAt + 20)) * 20}px)` }}>
          {content.episode.subtitle}
        </div>
      )}
    </AbsoluteFill>
  );
};
export const StingShot: Shot = {
  component: StingView,
  sfx: (s) => [...cue(0, "thud", 0.7), ...Array.from({ length: 6 }, (_, i) => ({ frame: beat(s, field<number>(s, "titleAt", 0)) + i * 3, name: "key", volume: 0.7 })), ...cue(beat(s, field<number>(s, "episodeAt", 1)), "pop"), ...cue(beat(s, field<number>(s, "episodeAt", 1)) + 4, "swish", 0.6)],
};

/* ------------------------------------------------------------------ tiles */

/**
 * 1 to 4 icon tiles in a row, each on its word; signs between them («≠», «≈», «+», «→»); an optional stamp.
 * JSON: "title", "tiles": [{icon, label, at, tone, activeAt}], "between": [{text, at, tone}], "stamp": {text, at, delay (frames after the word), tone}
 */
type TileCfg = { icon: string; label?: string; at?: number; tone?: Tone; activeAt?: number };
const TilesView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const st = useStage();
  const tiles = field<TileCfg[]>(scene, "tiles", []);
  const between = field<{ text: string; at?: number; tone?: Tone }[]>(scene, "between", []);
  const stamp = field<{ text: string; at?: number; delay?: number; tone?: Tone } | null>(scene, "stamp", null);
  const n = tiles.length;
  const size = n >= 4 ? 190 : n === 3 ? 250 : n === 2 ? 300 : 340;
  const gap = n >= 4 ? 64 : n === 3 ? 96 : 200;
  const total = n * size + (n - 1) * gap;
  // a label may be wider than its tile, but never wider than the room it has before the safe edge
  const labelWidth = size + 2 * Math.max(0, Math.min(gap / 2 - 8, (W - total) / 2 - SAFE));
  return (
    <Stage scene={scene}>
      <StageTitle text={field<string>(scene, "title", "")} p={pop(frame, 0, SPRING.snappy)} top={st.top + 40} />
      {tiles.map((t, i) => {
        const at = beat(scene, t.at ?? -1);
        const fl = float(abs, i + 1, 9);
        const p = pop(frame, at, SPRING.pop);
        return (
          <div key={i} style={{ position: "absolute", left: (W - total) / 2 + i * (size + gap) + fl.x, top: st.cy - size / 2 - 10 + fl.y, width: size, display: "flex", justifyContent: "center", transform: `rotate(${fl.r * 2 + (i % 2 ? 3 : -3) * (1 - Math.min(1, p))}deg)` }}>
            <Tile icon={t.icon} label={t.label} labelWidth={labelWidth} p={p} draw={ramp(frame, at + 2, at + 16)} size={size} tone={t.tone} active={pop(frame, beat(scene, t.activeAt), SPRING.snappy)} />
          </div>
        );
      })}
      {between.map((b, i) => {
        const p = pop(frame, beat(scene, b.at ?? -1), SPRING.pop);
        return (
          <div key={i} style={{ position: "absolute", left: (W - total) / 2 + (i + 1) * size + i * gap, top: st.cy - 70, width: gap, textAlign: "center", fontFamily, fontSize: Math.min(110, gap * 0.9), fontWeight: 800, lineHeight: 1, color: toneColor(b.tone ?? "brand"), opacity: Math.min(1, p * 2), transform: `scale(${p}) rotate(${Math.sin(abs / 12) * 5}deg)` }}>
            {b.text}
          </div>
        );
      })}
      {stamp && (
        <div style={{ position: "absolute", left: 0, right: 0, top: Math.min(st.cy + size / 2 + 110, st.bottom - 200), textAlign: "center" }}>
          <Stamp frame={frame} at={beat(scene, stamp.at ?? 0, stamp.delay ?? 0)} text={stamp.text} tone={stamp.tone} />
        </div>
      )}
    </Stage>
  );
};
export const TilesShot: Shot = {
  component: TilesView,
  sfx: (s) => [
    ...field<TileCfg[]>(s, "tiles", []).flatMap((t) => cue(beat(s, t.at ?? -1), "pop", 0.8)),
    ...field<{ at?: number }[]>(s, "between", []).flatMap((b) => cue(beat(s, b.at ?? -1), "tick")),
    ...cue(beat(s, field<{ at?: number } | null>(s, "stamp", null)?.at, field<{ delay?: number } | null>(s, "stamp", null)?.delay ?? 0), "thud", 0.9),
  ],
};

/* ------------------------------------------------------------------ steps */

/**
 * Numbered list; rows arrive on their words and one of them is active.
 * JSON: "title", "rows": [{text, note, at, icon}], "activeAt": [word of row 0, word of row 1, ...] or "active": <index>
 */
type Row = { text: string; note?: string; at?: number; icon?: string; tone?: Tone };
const StepsView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const st = useStage();
  const rows = field<Row[]>(scene, "rows", []);
  const activeAt = field<(number | null)[]>(scene, "activeAt", []);
  const fixed = field<number>(scene, "active", -1);
  let active = fixed;
  activeAt.forEach((a, i) => {
    if (a !== null && frame >= beat(scene, a)) active = i;
  });
  const rowH = rows.length > 4 ? 124 : 148;
  const top = st.cy - (rows.length * rowH) / 2 + (field<string>(scene, "title", "") ? 50 : 0);
  return (
    <Stage scene={scene}>
      <StageTitle text={field<string>(scene, "title", "")} p={pop(frame, 0, SPRING.snappy)} top={top - 120} />
      {rows.map((r, i) => {
        const at = beat(scene, r.at ?? -1);
        const p = pop(frame, at, SPRING.pop);
        const on = active === i ? pop(frame, activeAt[i] !== undefined && activeAt[i] !== null ? beat(scene, activeAt[i] as number) : -999, SPRING.snappy) : 0;
        const fl = float(abs, i + 2, 4);
        return (
          <div key={i} style={{ position: "absolute", left: SAFE + 6 + (1 - Math.min(1, p)) * -120 + fl.x, top: top + i * rowH + fl.y, width: SAFE_W - 12, opacity: Math.min(1, p * 2) * (active >= 0 && active !== i ? 0.55 : 1) }}>
            <Surface p={p} radius={30} lift={1 + on} style={{ display: "flex", alignItems: "center", gap: 26, padding: "0 30px", height: rowH - 24, outline: `${4 * on}px solid ${STYLE.accent}`, transform: `scale(${1 + 0.03 * on})` }}>
              <div style={{ width: 64, height: 64, borderRadius: 32, background: on > 0.5 ? STYLE.accent : STYLE.accentPale, color: on > 0.5 ? "#fff" : STYLE.accentDeep, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800, flexShrink: 0 }}>
                {r.icon ? <Icon name={r.icon} size={40} /> : i + 1}
              </div>
              <div style={{ fontSize: fit(r.text, SAFE_W - 190 - (r.note ? r.note.length * 24 + 30 : 0), 50), fontWeight: 700, color: toneColor(r.tone ?? "ink"), letterSpacing: -0.5, whiteSpace: "nowrap" }}>{r.text}</div>
              {r.note && <div style={{ marginLeft: "auto", fontSize: 38, fontWeight: 600, color: STYLE.soft, whiteSpace: "nowrap" }}>{r.note}</div>}
            </Surface>
          </div>
        );
      })}
    </Stage>
  );
};
export const StepsShot: Shot = {
  component: StepsView,
  sfx: (s) => [...field<Row[]>(s, "rows", []).flatMap((r) => cue(beat(s, r.at ?? -1), "pop", 0.7)), ...field<(number | null)[]>(s, "activeAt", []).flatMap((a) => (a === null ? [] : cue(beat(s, a), "tick")))],
};

/* ------------------------------------------------------------------- flow */

/**
 * A pipeline: nodes in a row (or two rows) joined by arrows that draw themselves; one node can light up.
 * JSON: "title", "nodes": [{icon, label, at, activeAt, tone}], "wrap": 3 (nodes per row), "stamp": {...}
 */
type Node = { icon: string; label?: string; at?: number; activeAt?: number; tone?: Tone };
const FlowView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const st = useStage();
  const nodes = field<Node[]>(scene, "nodes", []);
  const wrap = field<number>(scene, "wrap", nodes.length > 4 ? 3 : nodes.length);
  const stamp = field<{ text: string; at?: number; delay?: number; tone?: Tone } | null>(scene, "stamp", null);
  const rowsN = Math.ceil(nodes.length / wrap);
  const size = wrap >= 4 ? 170 : wrap === 3 ? 220 : 250;
  const gapX = Math.min(300, (SAFE_W - wrap * size) / Math.max(1, wrap - 1));
  // illustrated objects reach past the square (sparkles, bubble tails) and their labels sit lower:
  // the arrows keep away from them and the rows get more room for the arrow between them
  const pad = tileStyleOf(useReel().content) === "object" ? 30 : 0;
  const rowH = size + 150 + pad * 2;
  const pos = (i: number) => {
    const row = Math.floor(i / wrap), col = i % wrap;
    const inRow = Math.min(wrap, nodes.length - row * wrap);
    const x0 = (W - (inRow * size + (inRow - 1) * gapX)) / 2;
    return { x: x0 + col * (size + gapX) + size / 2, y: st.cy - (rowsN * rowH) / 2 + row * rowH + size / 2 + 30 };
  };
  return (
    <Stage scene={scene}>
      <StageTitle text={field<string>(scene, "title", "")} p={pop(frame, 0, SPRING.snappy)} top={st.top + 30} />
      {nodes.slice(1).map((nd, k) => {
        const a = pos(k), b = pos(k + 1);
        // an arrow needs both of its ends on screen
        const at = Math.max(beat(scene, nd.at ?? -1), beat(scene, nodes[k].at ?? -1)) - 3;
        const same = Math.abs(a.y - b.y) < 1;
        return same ? (
          <Arrow key={k} frame={frame} at={at} x1={a.x + size / 2 + 14 + pad} y1={a.y} x2={b.x - size / 2 - 22 - pad} y2={b.y} />
        ) : (
          <Arrow key={k} frame={frame} at={at} x1={a.x} y1={a.y + size / 2 + 78 + pad / 2} x2={b.x} y2={b.y - size / 2 - 22} dashed />
        );
      })}
      {nodes.map((nd, i) => {
        const at = beat(scene, nd.at ?? -1);
        const p = pop(frame, at, SPRING.pop);
        const { x, y } = pos(i);
        const fl = float(abs, i + 5, 6);
        return (
          <div key={i} style={{ position: "absolute", left: x - size / 2 + fl.x, top: y - size / 2 + fl.y, width: size, display: "flex", justifyContent: "center" }}>
            <Tile icon={nd.icon} label={nd.label} labelWidth={size} p={p} draw={ramp(frame, at + 2, at + 14)} size={size} tone={nd.tone} active={pop(frame, beat(scene, nd.activeAt), SPRING.snappy)} />
          </div>
        );
      })}
      {stamp && (
        <div style={{ position: "absolute", left: 0, right: 0, top: st.bottom - 150, textAlign: "center" }}>
          <Stamp frame={frame} at={beat(scene, stamp.at ?? 0, stamp.delay ?? 0)} text={stamp.text} tone={stamp.tone} />
        </div>
      )}
    </Stage>
  );
};
export const FlowShot: Shot = {
  component: FlowView,
  sfx: (s) => [
    ...field<Node[]>(s, "nodes", []).flatMap((n) => [...cue(beat(s, n.at ?? -1), "pop", 0.8), ...cue(beat(s, n.activeAt), "tick")]),
    ...cue(beat(s, field<{ at?: number } | null>(s, "stamp", null)?.at, field<{ delay?: number } | null>(s, "stamp", null)?.delay ?? 0), "thud", 0.9),
  ],
};

/* ------------------------------------------------------------------ split */

/**
 * A document is cut into chunks, each chunk gets a row of numbers, and everything drops into a store.
 * JSON: "doc": {"title", "lines": ["...", ...]}, "cutAt", "vectorsAt", "noteAt" + "note", "storeAt" + "store": {icon, label}
 */
const vec = (i: number) => `[${[0, 1].map((k) => (random(`v${i}-${k}`) * 2 - 1).toFixed(2)).join(", ")}, …]`;
const SplitView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const st = useStage();
  const doc = field<{ title?: string; lines: string[] }>(scene, "doc", { lines: [] });
  const store = field<{ icon?: string; label?: string }>(scene, "store", {});
  const inAt = beat(scene, field<number>(scene, "at", -1));
  const cutAt = beat(scene, field<number | undefined>(scene, "cutAt", undefined));
  const vecAt = beat(scene, field<number | undefined>(scene, "vectorsAt", undefined));
  const noteAt = beat(scene, field<number | undefined>(scene, "noteAt", undefined));
  const storeAt = beat(scene, field<number | undefined>(scene, "storeAt", undefined));
  const n = doc.lines.length;
  const enter = pop(frame, inAt, SPRING.heavy);
  const rowH = 104;
  const top = st.cy - (n * rowH) / 2 - (Number.isFinite(storeAt) ? 110 : 20);
  const stored = Number.isFinite(storeAt) ? pop(frame, storeAt + 14, SPRING.pop) : 0;
  return (
    <Stage scene={scene}>
      {doc.title && <StageTitle text={doc.title} p={enter * (1 - (Number.isFinite(storeAt) ? ramp(frame, storeAt, storeAt + 10) : 0))} top={top - 120} />}
      {doc.lines.map((line, i) => {
        const cut = pop(frame, cutAt + i * 2, SPRING.pop);
        const v = pop(frame, vecAt + i * 3, SPRING.pop);
        const drop = Number.isFinite(storeAt) ? ramp(frame, storeAt + i * 3, storeAt + 14 + i * 3, EASE.in) : 0;
        const fl = float(abs, i + 1, 5 * Math.min(1, cut));
        const badge = 262; // width of the numbers badge; the text card gives way to it
        const narrow = Math.min(1, v) * (badge + 14);
        const longest = Math.max(...doc.lines.map((l) => l.length));
        const size = fit("x".repeat(longest), SAFE_W - 20 - badge - 14 - 64, 40); // sized for the narrow state, so it never reflows
        return (
          <div key={i} style={{ position: "absolute", left: SAFE + 10 + fl.x * 0.5, top: top + i * rowH + (i - (n - 1) / 2) * 14 * Math.min(1, cut) + fl.y + drop * (st.bottom - 240 - top - i * rowH), width: SAFE_W - 20, height: rowH - 12, opacity: enter * (1 - drop), transform: `scale(${(0.6 + 0.4 * enter) * (1 - drop * 0.6)}) rotate(${(i % 2 ? 1 : -1) * 1.4 * Math.min(1, cut)}deg)` }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: SAFE_W - 20 - narrow, height: "100%", background: "#fff", borderRadius: 10 + 16 * Math.min(1, cut), boxShadow: shadowBox(enter, 1 + Math.min(1, cut)), display: "flex", alignItems: "center", padding: "0 32px", fontSize: size, fontWeight: 600, color: STYLE.ink, overflow: "hidden", whiteSpace: "nowrap" }}>{line}</div>
            <div style={{ position: "absolute", right: 0, top: 10, width: badge, height: rowH - 32, justifyContent: "center", borderRadius: 16, background: STYLE.accentDeep, color: "#fff", display: "flex", alignItems: "center", fontSize: 27, fontWeight: 700, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", opacity: Math.min(1, v * 2), transform: `scale(${Math.min(1, v)}) translateX(${(1 - Math.min(1, v)) * -60}px)` }}>{vec(i)}</div>
          </div>
        );
      })}
      {Number.isFinite(noteAt) && (
        <div style={{ position: "absolute", left: 0, right: 0, top: top + n * rowH + 36, textAlign: "center" }}>
          <Stamp frame={frame} at={noteAt} text={field<string>(scene, "note", "")} tone="brand" size={54} rotate={-3} />
        </div>
      )}
      {Number.isFinite(storeAt) && (
        <div style={{ position: "absolute", left: 0, right: 0, top: st.bottom - 330, display: "flex", justifyContent: "center", transform: `scale(${1 + 0.08 * Math.sin(Math.PI * Math.min(1, stored))})` }}>
          <Tile icon={store.icon ?? "db"} label={store.label} p={pop(frame, storeAt - 4, SPRING.pop)} size={210} active={stored} />
        </div>
      )}
    </Stage>
  );
};
export const SplitShot: Shot = {
  component: SplitView,
  sfx: (s) => {
    const n = field<{ lines: string[] }>(s, "doc", { lines: [] }).lines.length;
    const b = (k: string) => beat(s, field<number | undefined>(s, k, undefined));
    return [
      ...cue(beat(s, field<number>(s, "at", -1)), "thud", 0.6),
      ...cue(b("cutAt"), "swish", 0.8),
      ...Array.from({ length: n }, (_, i) => cue(b("vectorsAt") + i * 3, "tick")).flat(),
      ...cue(b("noteAt"), "pop"),
      ...cue(b("storeAt"), "whoosh", 0.7),
      ...cue(b("storeAt") + 14, "thud", 0.8),
    ];
  },
};

/* ------------------------------------------------------------------- rank */

/**
 * Similarity table: rows with bars that grow to their score; the best `top` rows get a check.
 * JSON: "title", "query", "rows": [{label, score 0..1}], "at", "barsAt", "pickAt", "top": 3
 */
const RankView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const st = useStage();
  const rows = field<{ label: string; score: number }[]>(scene, "rows", []);
  const top = field<number>(scene, "top", 3);
  const inAt = beat(scene, field<number>(scene, "at", -1));
  const barsAt = beat(scene, field<number | undefined>(scene, "barsAt", undefined));
  const pickAt = beat(scene, field<number | undefined>(scene, "pickAt", undefined));
  const query = field<string>(scene, "query", "");
  const order = rows.map((r, i) => ({ i, s: r.score })).sort((a, b) => b.s - a.s).map((x) => x.i);
  const rowH = 108;
  const y0 = st.cy - (rows.length * rowH) / 2 + 40;
  const enter = pop(frame, inAt, SPRING.heavy);
  const fl = float(abs, 3, 6);
  return (
    <Stage scene={scene}>
      <StageTitle text={field<string>(scene, "title", "")} p={enter} top={y0 - 190} />
      {query && (
        <div style={{ position: "absolute", left: 0, right: 0, top: y0 - 96, display: "flex", justifyContent: "center", opacity: Math.min(1, enter * 2) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 28px", borderRadius: 999, background: STYLE.accentDeep, color: "#fff", fontSize: 34, fontWeight: 700 }}>
            <Icon name="search" size={36} />
            {query}
          </div>
        </div>
      )}
      <Surface p={enter} radius={40} style={{ position: "absolute", left: SAFE + fl.x * 0.4, top: y0 + fl.y, width: SAFE_W - 8, padding: "18px 0", opacity: Math.min(1, enter * 2), transform: `scale(${0.7 + 0.3 * enter})` }}>
        {rows.map((r, i) => {
          const place = order.indexOf(i);
          const g = ramp(frame, barsAt + i * 2, barsAt + 18 + i * 2);
          const picked = place < top ? pop(frame, pickAt + place * 4, SPRING.pop) : 0;
          const faded = place >= top && frame >= pickAt ? ramp(frame, pickAt, pickAt + 10) : 0;
          return (
            <div key={i} style={{ height: rowH, display: "flex", alignItems: "center", gap: 24, padding: "0 34px", background: rgba(STYLE.accentPale, Math.min(1, picked)), opacity: 1 - faded * 0.6 }}>
              <div style={{ width: 480, flexShrink: 0, fontSize: fit("x".repeat(Math.max(...rows.map((x) => x.label.length))), 470, 38), fontWeight: 700, color: STYLE.ink, whiteSpace: "nowrap" }}>{r.label}</div>
              <div style={{ flex: 1, height: 22, borderRadius: 11, background: STYLE.accentPale, overflow: "hidden" }}>
                <div style={{ width: `${r.score * g * 100}%`, height: "100%", borderRadius: 11, background: place < top && frame >= pickAt ? STYLE.accent : STYLE.accentLight }} />
              </div>
              <div style={{ width: 76, fontSize: 30, fontWeight: 700, color: STYLE.soft, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{(r.score * g).toFixed(2)}</div>
              <div style={{ width: 52, height: 52, borderRadius: 26, background: STYLE.positive, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${picked})` }}>
                <Icon name="check" size={34} stroke={3} draw={ramp(frame, pickAt + place * 4 + 2, pickAt + place * 4 + 10)} />
              </div>
            </div>
          );
        })}
      </Surface>
    </Stage>
  );
};
export const RankShot: Shot = {
  component: RankView,
  sfx: (s) => {
    const b = (k: string) => beat(s, field<number | undefined>(s, k, undefined));
    return [...cue(beat(s, field<number>(s, "at", -1)), "thud", 0.6), ...Array.from({ length: 5 }, (_, i) => cue(b("barsAt") + i * 3, "tick", 0.7)).flat(), ...Array.from({ length: field<number>(s, "top", 3) }, (_, i) => cue(b("pickAt") + i * 4, "pop", 0.8)).flat()];
  },
};

/* ------------------------------------------------------------------- chat */

/**
 * A question bubble and an answer bubble that type themselves; source chips under the answer; a stamp.
 * JSON: "question": {text, at}, "answer": {text, at, tone}, "typing": {at} (the bot is typing: three dots, until the answer), "sources": {labels: [...], at}, "stamp": {text, at, tone}
 */
type Bubble = { text: string; at?: number; tone?: Tone };
const ChatView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const st = useStage();
  const q = field<Bubble | null>(scene, "question", null);
  const a = field<Bubble | null>(scene, "answer", null);
  const src = field<{ labels: string[]; at?: number } | null>(scene, "sources", null);
  const stamp = field<{ text: string; at?: number; delay?: number; tone?: Tone } | null>(scene, "stamp", null);
  const typing = field<{ at?: number } | null>(scene, "typing", null);
  const tAt = beat(scene, typing?.at ?? -1);
  const qAt = beat(scene, q?.at ?? -1), aAt = beat(scene, a?.at ?? -1), sAt = beat(scene, src?.at ?? -1);
  const qp = q ? pop(frame, qAt, SPRING.pop) : 0, ap = a ? pop(frame, aAt, SPRING.pop) : 0;
  const fl = float(abs, 6, 6);
  // a numbered point sits on top of the stage: the bubbles start under it
  const top = st.top + (a ? 70 : 220) + (field<unknown>(scene, "point", null) ? 100 : 0);
  const bubble = (mine: boolean): React.CSSProperties => ({ maxWidth: 780, padding: "30px 38px", borderRadius: 40, fontSize: 46, lineHeight: 1.3, fontWeight: 600, whiteSpace: "normal" });
  return (
    <Stage scene={scene}>
      {q && (
        <div style={{ position: "absolute", right: SAFE + 12 - fl.x * 0.5, top: top + fl.y, display: "flex", alignItems: "flex-end", gap: 18, opacity: Math.min(1, qp * 2), transform: `translateY(${(1 - Math.min(1, qp)) * 60}px) scale(${0.8 + 0.2 * qp})`, transformOrigin: "100% 100%" }}>
          <div style={{ ...bubble(true), background: STYLE.accent, color: "#fff", borderBottomRightRadius: 10, boxShadow: shadowBox(Math.min(1, qp), 1.6, rgb(STYLE.accentDeep)) }}>
            <Typing frame={frame} at={qAt + 4} text={q.text} cps={34} style={{ whiteSpace: "pre-wrap" }} />
          </div>
        </div>
      )}
      {typing && frame >= tAt && !(a && frame >= aAt) && (() => {
        const tp = pop(frame, tAt, SPRING.pop);
        return (
          <div style={{ position: "absolute", left: SAFE + 12 + fl.x * 0.5, top: top + 300 - fl.y, display: "flex", alignItems: "flex-end", gap: 18, opacity: Math.min(1, tp * 2), transform: `translateY(${(1 - Math.min(1, tp)) * 60}px) scale(${0.8 + 0.2 * tp})`, transformOrigin: "0% 100%" }}>
            <div style={{ width: 84, height: 84, borderRadius: 42, background: STYLE.accentPale, color: STYLE.accentDeep, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon name="model" size={50} />
            </div>
            <div style={{ display: "flex", gap: 14, padding: "36px 40px", borderRadius: 40, borderBottomLeftRadius: 10, background: "#fff", boxShadow: shadowBox(Math.min(1, tp), 1.6) }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 22, height: 22, borderRadius: 11, background: STYLE.accent, opacity: 0.35 + 0.65 * Math.max(0, Math.sin((frame - tAt) / 4 - i * 0.9)), transform: `translateY(${-10 * Math.max(0, Math.sin((frame - tAt) / 4 - i * 0.9))}px)` }} />
              ))}
            </div>
          </div>
        );
      })()}
      {a && frame >= aAt && (
        <div style={{ position: "absolute", left: SAFE + 12 + fl.x * 0.5, top: top + 300 - fl.y, opacity: Math.min(1, ap * 2), transform: `translateY(${(1 - Math.min(1, ap)) * 60}px) scale(${0.8 + 0.2 * ap})`, transformOrigin: "0% 100%" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
            <div style={{ width: 84, height: 84, borderRadius: 42, background: STYLE.accentPale, color: STYLE.accentDeep, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon name="model" size={50} />
            </div>
            <div style={{ ...bubble(false), background: "#fff", color: toneColor(a.tone ?? "ink"), borderBottomLeftRadius: 10, boxShadow: shadowBox(Math.min(1, ap), 1.6) }}>
              <Typing frame={frame} at={aAt + 4} text={a.text} cps={36} style={{ whiteSpace: "pre-wrap" }} />
            </div>
          </div>
          {src && (
            <div style={{ display: "flex", gap: 14, marginTop: 22, marginLeft: 102, flexWrap: "wrap", maxWidth: 800 }}>
              {src.labels.map((l, i) => {
                const p = pop(frame, sAt + i * 4, SPRING.pop);
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 22px", borderRadius: 999, background: STYLE.accentPale, color: STYLE.accentDeep, fontSize: 32, fontWeight: 700, opacity: Math.min(1, p * 2), transform: `scale(${p})` }}>
                    <Icon name="doc" size={30} />
                    {l}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {stamp && (
        <div style={{ position: "absolute", left: 0, right: 0, top: st.bottom - 170, textAlign: "center" }}>
          <Stamp frame={frame} at={beat(scene, stamp.at ?? 0, stamp.delay ?? 0)} text={stamp.text} tone={stamp.tone} />
        </div>
      )}
    </Stage>
  );
};
const typeCues = (at: number, text: string) => (Number.isFinite(at) && at >= 0 ? Array.from({ length: Math.min(8, Math.ceil(text.length / 6)) }, (_, i) => ({ frame: at + 4 + i * 4, name: "key", volume: 0.6 })) : []);
export const ChatShot: Shot = {
  component: ChatView,
  sfx: (s) => {
    const q = field<Bubble | null>(s, "question", null), a = field<Bubble | null>(s, "answer", null);
    const src = field<{ labels: string[]; at?: number } | null>(s, "sources", null);
    return [
      ...(q ? [...cue(beat(s, q.at ?? -1), "pop"), ...typeCues(beat(s, q.at ?? -1), q.text)] : []),
      ...(a ? [...cue(beat(s, a.at ?? -1), "pop"), ...typeCues(beat(s, a.at ?? -1), a.text)] : []),
      ...(src ? src.labels.flatMap((_, i) => cue(beat(s, src.at ?? -1) + i * 4, "tick")) : []),
      ...cue(beat(s, field<{ at?: number } | null>(s, "stamp", null)?.at, field<{ delay?: number } | null>(s, "stamp", null)?.delay ?? 0), "thud", 0.9),
    ];
  },
};

/* ------------------------------------------------------------------- card */

/**
 * A titled card that is assembled piece by piece (a prompt, a request, a config): rows fly in on their words.
 * JSON: "title", "icon", "rows": [{tag, text, at, tone}], "at"
 */
const CardView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const st = useStage();
  const rows = field<{ tag?: string; text: string; at?: number; tone?: Tone }[]>(scene, "rows", []);
  const enter = pop(frame, beat(scene, field<number>(scene, "at", -1)), SPRING.heavy);
  const fl = float(abs, 8, 6);
  const h = 150 + rows.length * 112;
  return (
    <Stage scene={scene}>
      <Surface p={enter} radius={44} lift={2} style={{ position: "absolute", left: SAFE + 6 + fl.x * 0.4, top: st.cy - h / 2 + fl.y, width: SAFE_W - 12, height: h, opacity: Math.min(1, enter * 2), transform: `scale(${0.7 + 0.3 * enter})`, overflow: "hidden" }} >
        <div style={{ display: "flex", alignItems: "center", gap: 18, height: 110, padding: "0 36px", background: STYLE.accentDeep, color: "#fff", fontSize: 44, fontWeight: 800 }}>
          <Icon name={field<string>(scene, "icon", "prompt")} size={52} />
          {field<string>(scene, "title", "")}
        </div>
        {rows.map((r, i) => {
          const at = beat(scene, r.at ?? -1);
          const p = pop(frame, at, SPRING.pop);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, height: 96, margin: "16px 24px 0", padding: "0 24px", borderRadius: 24, background: r.tone === "brand" ? STYLE.accentPale : STYLE.bg, opacity: Math.min(1, p * 2), transform: `translateX(${(1 - Math.min(1, p)) * (i % 2 ? 300 : -300)}px) scale(${0.8 + 0.2 * p})` }}>
              {r.tag && <div style={{ padding: "6px 16px", borderRadius: 12, background: toneColor(r.tone ?? "muted"), color: "#fff", fontSize: 26, fontWeight: 800, whiteSpace: "nowrap" }}>{r.tag}</div>}
              <div style={{ fontSize: fit(r.text, SAFE_W - 12 - 96 - (r.tag ? r.tag.length * 17 + 52 : 0), 40), fontWeight: 600, color: STYLE.ink, whiteSpace: "nowrap" }}>{r.text}</div>
            </div>
          );
        })}
      </Surface>
    </Stage>
  );
};
export const CardShot: Shot = {
  component: CardView,
  sfx: (s) => [...cue(beat(s, field<number>(s, "at", -1)), "thud", 0.6), ...field<{ at?: number }[]>(s, "rows", []).flatMap((r) => cue(beat(s, r.at ?? -1), "pop", 0.8))],
};

export type { TimedScene };
