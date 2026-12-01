import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { rgba } from "../brand";
import { beat } from "../components/Explain";
import { fontFamily, useReel } from "../lib/context";
import { EASE, float, lerp, pop, ramp, SPRING } from "../lib/motion";
import { H, logoOf, STYLE, W } from "../timeline";
import { Cue, field, Shot, ShotProps } from "./types";

/**
 * Poster: big kinetic typography for word-first reels (a quiz, a word of the day). No icon tiles.
 * Every beat is a word index; -1 = already on screen, omitted = not in this scene.
 * JSON:
 *   "kicker":  {text, at, y}                      small spaced label in a pill
 *   "big":     {text ("A\nB" = two lines), at, y (0..1), max, fromY, fromMax, tone: "ink"|"accent"}
 *              "count": {from, to, decimals, prefix, suffix, at, frames} on `big` counts a number up to its value instead of `text`
 *   "glow":    {color, at, y}                     a soft colour light behind the picture (cold blue, warm orange): a mood, from the reel
 *   "sub":     {text, at}                         one line under the big word
 *   "options": {top, rows: [{tag, text, at, wrongAt, rightAt}]}   answer rows; wrong ones get struck, the right one fills
 *   "versus":  {top, rows: [{label, word, at, wordAt, tone}]}     stacked label + huge word, a rule between them
 *   "art":     [{layers: [{src (under brand/), at, from}], w, h, x (0..1), top | bottom, at, outAt, enter: "rise"|"pop", tilt, sway, front, sfx}]
 *              a picture of the project: same-sized layers in one frame; a layer with `at` drops in from `from` px
 *   "snow":    {at, top, height, count}           falling dots over a band of the frame
 *   "photo":   {src (under brand/), at, dim, credit}   full-frame photo behind everything, slow push-in, darkened
 *   "timer":   {at, delay, frames, y}              a bar that runs out with ticks: the pause to think
 *   "wordwall": {words[], accent, at, top, rows}   rows of dim words sliding sideways behind the end card
 *   "rings":   true                               accent rings keep spreading behind the big word (end card)
 *   "button":  {text, done, at, tapAt, y}          a pill button; on `tapAt` it is pressed and turns into its `done` state
 *   "logo":    {at, y}                            brand logo
 *   "handle":  {text, at, y}                      account handle
 */
/**
 * Safe area of a feed (Reels, Shorts, TikTok), in frame px. A tall phone scales the video to its
 * height and cuts about 55 px off each side; the app draws its header over the top 250 px, the
 * account, the description and the progress bar under 1700 px, and a column of buttons at x > 920
 * between 1280 and 1860 px. Nothing readable goes there: SAFE is the side margin of this shot, and
 * a reel keeps its texts between 250 and 1300 px with `captionTop` near 1130.
 */
const SAFE = 110;
const SAFE_W = W - SAFE * 2;
type Count = { from?: number; to: number; decimals?: number; prefix?: string; suffix?: string; at?: number; frames?: number };
type Big = { count?: Count; text: string; at?: number; y?: number; max?: number; fromY?: number; fromMax?: number; tone?: "ink" | "accent" };
type Opt = { tag?: string; text: string; at?: number; wrongAt?: number; rightAt?: number };
type Vs = { label: string; word: string; ruleAt?: number; at?: number; wordAt?: number; tone?: "ink" | "accent" };
/** Text colour on top of the accent: dark on a light accent (yellow), white on a dark one (red). */
const lum = (hex: string) => [1, 3, 5].reduce((s, i, k) => s + (parseInt(hex.slice(i, i + 2), 16) / 255) * [0.299, 0.587, 0.114][k], 0);
const ON_ACCENT = lum(STYLE.accent) > 0.6 ? STYLE.bg : "#ffffff";
const K = 0.8; // em per character of Montserrat 800 capitals (Cyrillic is wide)
/** A counted number as text: "−67,8°". The minus is a real minus sign, the decimal mark a comma. */
const fmtCount = (c: Count, v: number) => (c.prefix ?? (v < 0 ? "−" : "")) + Math.abs(v).toFixed(c.decimals ?? 0).replace(".", ",") + (c.suffix ?? "");
const sizeFor = (text: string, max: number) => Math.min(max, ...text.split("\n").map((l) => SAFE_W / (Math.max(1, l.length) * K)));

type ArtLayer = { src: string; at?: number; from?: number };
type Art = { layers: ArtLayer[]; w: number; h: number; x?: number; top?: number; bottom?: number; at?: number; outAt?: number; enter?: "rise" | "pop"; tilt?: number; sway?: number; front?: boolean; sfx?: string };
/** A picture from the project (SVG or PNG under brand/): a stack of same-sized layers in one moving frame. */
const ArtView: React.FC<{ art: Art; frame: number; abs: number; scene: ShotProps["scene"] }> = ({ art, frame, abs, scene }) => {
  const p = pop(frame, beat(scene, art.at ?? -1), SPRING.heavy) - ramp(frame, beat(scene, art.outAt), beat(scene, art.outAt) + 10, EASE.in);
  const fl = float(abs, 3, 8);
  const sway = art.sway ?? 1;
  const rise = art.enter !== "pop";
  const transform = rise
    ? `translate(${Math.sin(abs / 45) * 10 * sway}px, ${(1 - p) * (art.h + 40)}px) scale(${1.03 + Math.sin(abs / 33) * 0.012 * sway}) rotate(${art.tilt ?? 0}deg)`
    : `translate(${fl.x * 2 * sway}px, ${(1 - p) * 120 + fl.y * 1.6 * sway}px) rotate(${(art.tilt ?? 0) + fl.r * 2 * sway + (1 - p) * 10}deg) scale(${(0.7 + 0.3 * p) * (1 + Math.sin(abs / 24) * 0.022 * sway)})`;
  return (
    <div style={{ position: "absolute", left: (art.x ?? 0.5) * W - art.w / 2, width: art.w, height: art.h, ...(art.bottom !== undefined ? { bottom: art.bottom } : { top: art.top ?? 300 }), opacity: rise ? 1 : Math.min(1, p * 2), transformOrigin: "50% 100%", transform }}>
      {art.layers.map((l, i) => {
        const lp = l.at === undefined ? 1 : pop(frame, beat(scene, l.at), SPRING.heavy);
        return <Img key={i} src={staticFile(`shared/${l.src}`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: Math.min(1, lp * 4), transform: `translateY(${(1 - lp) * (l.from ?? 0)}px)` }} />;
      })}
    </div>
  );
};

const PosterView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const { content } = useReel();
  const kicker = field<{ text: string; at?: number; y?: number } | null>(scene, "kicker", null);
  const big = field<Big | null>(scene, "big", null);
  const sub = field<{ text: string; at?: number } | null>(scene, "sub", null);
  const options = field<{ top?: number; rows: Opt[] } | null>(scene, "options", null);
  const versus = field<{ top?: number; rows: Vs[] } | null>(scene, "versus", null);
  const art = field<Art[]>(scene, "art", []);
  const snow = field<{ at?: number; top?: number; height?: number; count?: number } | null>(scene, "snow", null);
  const logo = field<{ at?: number; y?: number } | null>(scene, "logo", null);
  const handle = field<{ text: string; at?: number; y?: number } | null>(scene, "handle", null);
  const breathe = 1 + Math.sin(abs / 26) * 0.03;
  const sway = Math.sin(abs / 19) * 0.7;
  const rings = field<boolean>(scene, "rings", false);
  const photo = field<{ src: string; at?: number; dim?: number; credit?: string } | null>(scene, "photo", null);
  const timer = field<{ at?: number; delay?: number; frames?: number; y?: number } | null>(scene, "timer", null);

  // big word: may travel from its place in the previous scene
  const cnt = big?.count;
  const cntAt = cnt ? beat(scene, cnt.at ?? 0) : 0;
  const bigFinal = big ? (cnt ? fmtCount(cnt, cnt.to) : big.text) : "";
  const bigText = big ? (cnt ? fmtCount(cnt, lerp(cnt.from ?? 0, cnt.to, ramp(frame, cntAt, cntAt + (cnt.frames ?? 26), EASE.out))) : big.text) : "";
  const glow = field<{ color: string; at?: number; y?: number } | null>(scene, "glow", null);
  const move = ramp(frame, 0, 14, EASE.inOut);
  const bigY = big ? lerp(big.fromY ?? big.y ?? 0.3, big.y ?? 0.3, move) * H : 0;
  const bigSize = big ? lerp(sizeFor(bigFinal, big.fromMax ?? big.max ?? 300), sizeFor(bigFinal, big.max ?? 300), move) : 0;
  const bigAt = big ? beat(scene, big.at ?? -1) : Infinity;
  const bigLines = big ? bigText.split("\n") : [];
  let letter = 0;

  return (
    <AbsoluteFill style={{ fontFamily }}>
      {glow && <AbsoluteFill style={{ background: `radial-gradient(circle at 50% ${glow.y ?? 36}%, ${rgba(glow.color, 0.46)}, transparent 64%)`, opacity: (glow.at === undefined || glow.at < 0 ? 1 : ramp(frame, beat(scene, glow.at), beat(scene, glow.at) + 12)) * (0.86 + Math.sin(abs / 14) * 0.14) }} />}
      {photo && (() => {
        const at = beat(scene, photo.at ?? -1);
        const o = photo.at === undefined || photo.at < 0 ? 1 : ramp(frame, at, at + 14);
        const t = frame / Math.max(1, scene.frames);
        const dim = photo.dim ?? 0.62;
        return (
          <AbsoluteFill style={{ opacity: o }}>
            <Img src={staticFile(`shared/${photo.src}`)} style={{ position: "absolute", inset: 0, width: W, height: H, objectFit: "cover", transform: `scale(${1.12 + t * 0.1}) translate(${Math.sin(abs / 90) * 14 - t * 20}px, ${-t * 16}px)` }} />
            <AbsoluteFill style={{ background: `linear-gradient(180deg, ${rgba(STYLE.bg, dim)} 0%, ${rgba(STYLE.bg, dim - 0.12)} 35%, ${rgba(STYLE.bg, Math.min(1, dim + 0.25))} 62%, ${rgba(STYLE.bg, 0.96)} 100%)` }} />
            {photo.credit && <div style={{ position: "absolute", left: SAFE, bottom: 70, fontSize: 24, fontWeight: 600, color: rgba(STYLE.ink, 0.55) }}>{photo.credit}</div>}
          </AbsoluteFill>
        );
      })()}
      {rings && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {[0, 1, 2, 3].map((i) => {
            const t = ((abs + i * 24) % 96) / 96;
            return <circle key={i} cx={W / 2} cy={H * 0.36} r={160 + t * 900} fill="none" stroke={STYLE.accent} strokeWidth={14 - t * 10} opacity={(1 - t) * 0.55} />;
          })}
        </svg>
      )}
      {kicker && (() => {
        const p = pop(frame, beat(scene, kicker.at ?? -1), SPRING.snappy);
        return (
          <div style={{ position: "absolute", left: 0, right: 0, top: kicker.y ?? 170, display: "flex", justifyContent: "center", opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * -30}px)` }}>
            <div style={{ color: STYLE.soft, fontSize: 46, fontWeight: 700 }}>{kicker.text}</div>
          </div>
        );
      })()}

      {logo && logoOf(content) && (() => {
        const p = pop(frame, beat(scene, logo.at ?? -1), SPRING.heavy);
        const fl = float(abs, 9, 6);
        return <Img src={staticFile(`shared/${logoOf(content)}`)} style={{ position: "absolute", left: W / 2 - 90, top: (logo.y ?? 230) + fl.y, width: 180, height: 180, borderRadius: 44, border: `3px solid ${rgba(STYLE.ink, 0.25)}`, opacity: Math.min(1, p * 2), transform: `scale(${0.5 + 0.5 * p}) rotate(${(1 - p) * -20}deg)` }} />;
      })()}

      {big && (
        <div style={{ position: "absolute", left: SAFE, width: SAFE_W, top: bigY, transform: `translateY(-50%) scale(${breathe}) rotate(${sway}deg)`, textAlign: "center", fontSize: bigSize, fontWeight: 800, lineHeight: 0.98, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", color: big.tone === "accent" ? STYLE.accent : STYLE.ink, textTransform: "uppercase" }}>
          {bigLines.map((line, li) => (
            <div key={li} style={{ whiteSpace: "nowrap" }}>
              {[...line].map((ch, ci) => {
                const p = pop(frame, bigAt + letter++ * 1.3, SPRING.pop);
                return (
                  <span key={ci} style={{ display: "inline-block", whiteSpace: "pre", opacity: Math.min(1, p * 3), transform: `translateY(${(1 - p) * bigSize * 0.5}px) rotate(${(1 - p) * (ci % 2 ? 8 : -8)}deg)` }}>
                    {ch}
                  </span>
                );
              })}
            </div>
          ))}
          {sub && (() => {
            const at = beat(scene, sub.at ?? -1);
            const p = pop(frame, at, SPRING.pop);
            const stroke = ramp(frame, at + 3, at + 13);
            return (
              <div style={{ marginTop: 44, display: "inline-block", position: "relative", fontSize: 72, fontWeight: 800, letterSpacing: 0, lineHeight: 1.2, textTransform: "none", color: ON_ACCENT, opacity: Math.min(1, p * 2), transform: `scale(${0.6 + 0.4 * p}) rotate(${-3 + (1 - p) * -6 + Math.sin(abs / 7) * 2.5}deg)` }}>
                <div style={{ position: "absolute", left: -22, right: -22, top: 4, bottom: 0, borderRadius: 14, background: STYLE.accent, clipPath: `inset(0 ${(1 - stroke) * 100}% 0 0)`, transform: "skewX(-8deg)" }} />
                <span style={{ position: "relative" }}>{sub.text}</span>
              </div>
            );
          })()}
        </div>
      )}

      {options && options.rows.map((o, i) => {
        const p = pop(frame, beat(scene, o.at ?? -1), SPRING.pop);
        const wrong = ramp(frame, beat(scene, o.wrongAt, i * 4), beat(scene, o.wrongAt, i * 4) + 9);
        const right = pop(frame, beat(scene, o.rightAt), SPRING.pop);
        const fl = float(abs, i + 2, 5);
        const rowH = 164;
        const filled = right > 0.5;
        return (
          <div key={i} style={{ position: "absolute", left: SAFE, width: SAFE_W, top: (options.top ?? 560) + i * (rowH + 30) + fl.y, height: rowH, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 34, padding: "0 36px", borderRadius: 44, background: filled ? STYLE.accent : rgba(STYLE.ink, 0.08), border: `3px solid ${filled ? STYLE.accent : rgba(STYLE.ink, 0.18)}`, opacity: Math.min(1, p * 2) * (1 - wrong * 0.68), transform: `translateX(${(1 - p) * (i % 2 ? -260 : 260) + fl.x}px) scale(${1 + right * 0.06 - wrong * 0.05}) rotate(${wrong * (i % 2 ? 2.5 : -2.5)}deg)` }}>
            <div style={{ width: 96, height: 96, borderRadius: 48, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: filled ? ON_ACCENT : rgba(STYLE.ink, 0.14), color: filled ? STYLE.accent : STYLE.ink, fontSize: 50, fontWeight: 800 }}>{o.tag ?? String(i + 1)}</div>
            <div style={{ position: "relative", fontSize: 62, fontWeight: 700, color: filled ? ON_ACCENT : STYLE.ink, whiteSpace: "nowrap" }}>
              {o.text}
              <div style={{ position: "absolute", left: -8, right: -8, top: "54%", height: 7, borderRadius: 4, background: STYLE.ink, transformOrigin: "0 50%", transform: `scaleX(${wrong})` }} />
            </div>
          </div>
        );
      })}

      {art.filter((x) => !x.front).map((x, i) => <ArtView key={i} art={x} frame={frame} abs={abs} scene={scene} />)}
      {snow && (() => {
        const o = pop(frame, beat(scene, snow.at ?? -1), SPRING.smooth);
        const top = snow.top ?? H - 520, h = snow.height ?? 520;
        return (
          <svg width={W} height={h} style={{ position: "absolute", left: 0, top }}>
            {Array.from({ length: snow.count ?? 26 }, (_, i) => {
              const speed = 1.2 + (i % 5) * 0.5;
              return <circle key={i} cx={((i * 197) % W) + Math.sin(abs / 20 + i) * 14} cy={(i * 83 + abs * speed) % h} r={3 + (i % 3) * 1.5} fill={STYLE.ink} opacity={0.5 * o} />;
            })}
          </svg>
        );
      })()}

      {(() => {
        const wall = field<{ words: string[]; accent?: string; at?: number; top?: number; rows?: number } | null>(scene, "wordwall", null);
        if (!wall) return null;
        const o = ramp(frame, beat(scene, wall.at ?? -1), beat(scene, wall.at ?? -1) + 16);
        const n = wall.rows ?? 4;
        return Array.from({ length: n }, (_, r) => {
          const row = Array.from({ length: 4 }, () => wall.words.map((_, k) => wall.words[(k + r * 3) % wall.words.length])).flat();
          const speed = 2.2 + r * 0.7;
          const x = r % 2 ? -1700 + frame * speed : -160 - frame * speed;
          return (
            <div key={r} data-clip="ok" style={{ position: "absolute", left: 0, top: (wall.top ?? 880) + r * 108, whiteSpace: "nowrap", fontSize: 84, fontWeight: 800, textTransform: "uppercase", letterSpacing: "-0.01em", opacity: o, transform: `translateX(${x}px)` }}>
              {row.map((w, k) => (
                <span key={k} style={{ marginRight: 56, color: w === wall.accent ? rgba(STYLE.accent, 0.9) : rgba(STYLE.ink, 0.17) }}>{w}</span>
              ))}
            </div>
          );
        });
      })()}

      {timer && (() => {
        const at = beat(scene, timer.at ?? 0, timer.delay ?? 0);
        const n = timer.frames ?? 45;
        const p = pop(frame, at, SPRING.snappy);
        const left = 1 - Math.min(1, Math.max(0, (frame - at) / n));
        const beatPulse = 1 + Math.max(0, 1 - ((frame - at) % 10) / 4) * 0.5;
        return (
          <div style={{ position: "absolute", left: SAFE, width: SAFE_W, top: timer.y ?? 1150, height: 22, borderRadius: 11, background: rgba(STYLE.ink, 0.14), opacity: Math.min(1, p * 2), transform: `scaleY(${frame >= at && left > 0 ? beatPulse : 1})` }}>
            <div style={{ width: `${left * 100}%`, height: "100%", borderRadius: 11, background: STYLE.accent }} />
          </div>
        );
      })()}

      {versus && versus.rows.map((r, i) => {
        const lp = pop(frame, beat(scene, r.at ?? -1), SPRING.snappy);
        const wAt = beat(scene, r.wordAt ?? r.at ?? -1);
        const wp = pop(frame, wAt, SPRING.pop);
        const fl = float(abs, i + 5, 6);
        const blockH = 400;
        const top = (versus.top ?? 300) + i * blockH;
        const size = Math.min(210, SAFE_W / (r.word.length * K));
        return (
          <React.Fragment key={i}>
            {i > 0 && <div style={{ position: "absolute", left: SAFE, top: top - 36, height: 5, borderRadius: 3, width: SAFE_W * ramp(frame, beat(scene, r.ruleAt ?? r.at ?? -1), beat(scene, r.ruleAt ?? r.at ?? -1) + 12), background: rgba(STYLE.ink, 0.3) }} />}
            <div style={{ position: "absolute", left: SAFE, width: SAFE_W, top: top + 20, textAlign: "center", fontSize: 50, fontWeight: 700, color: STYLE.soft, opacity: Math.min(1, lp * 2), transform: `translateY(${(1 - lp) * 24}px)` }}>{r.label}</div>
            <div style={{ position: "absolute", left: SAFE, width: SAFE_W, top: top + 96 + fl.y, textAlign: "center", fontSize: size, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.1, textTransform: "uppercase", whiteSpace: "nowrap", color: r.tone === "accent" ? STYLE.accent : STYLE.ink, opacity: Math.min(1, wp * 2), transform: `scale(${(0.5 + 0.5 * wp) * (1 + Math.sin(abs / 22 + i * 2) * 0.035)}) rotate(${(1 - wp) * -6 + fl.r + Math.sin(abs / 17 + i) * 0.8}deg)` }}>{r.word}</div>
          </React.Fragment>
        );
      })}

      {art.filter((x) => x.front).map((x, i) => <ArtView key={`f${i}`} art={x} frame={frame} abs={abs} scene={scene} />)}

      {(() => {
        const btn = field<{ text: string; done?: string; at?: number; tapAt?: number; y?: number } | null>(scene, "button", null);
        if (!btn) return null;
        const p = pop(frame, beat(scene, btn.at ?? -1), SPRING.pop);
        const tapAt = beat(scene, btn.tapAt);
        const press = Math.max(0, 1 - Math.abs(frame - tapAt - 2) / 4); // a short dip under the finger
        const done = frame >= tapAt + 4 && Boolean(btn.done);
        const turned = pop(frame, tapAt + 4, SPRING.pop);
        const ring = ramp(frame, tapAt, tapAt + 16);
        const fl = float(abs, 11, 5);
        return (
          <div style={{ position: "absolute", left: 0, right: 0, top: (btn.y ?? 600) + fl.y, display: "flex", justifyContent: "center", opacity: Math.min(1, p * 2), transform: `scale(${(0.6 + 0.4 * p) * (1 - press * 0.07) * (1 + (done ? (1 - turned) * 0.08 : 0))})` }}>
            <div style={{ position: "relative", padding: "34px 76px", borderRadius: 999, fontSize: 66, fontWeight: 800, whiteSpace: "nowrap", background: done ? "transparent" : STYLE.accent, color: done ? STYLE.ink : ON_ACCENT, boxShadow: `inset 0 0 0 5px ${STYLE.accent}` }}>
              {done ? btn.done : btn.text}
              {Number.isFinite(tapAt) && frame >= tapAt && ring < 1 && <div style={{ position: "absolute", left: "50%", top: "50%", width: 120 + ring * 520, height: 120 + ring * 520, marginLeft: -(60 + ring * 260), marginTop: -(60 + ring * 260), borderRadius: "50%", border: `6px solid ${rgba(STYLE.ink, (1 - ring) * 0.7)}` }} />}
            </div>
          </div>
        );
      })()}

      {handle && (() => {
        const p = pop(frame, beat(scene, handle.at ?? -1), SPRING.pop);
        return (
          <div style={{ position: "absolute", left: 0, right: 0, top: handle.y ?? 1130, textAlign: "center", fontSize: 58, fontWeight: 700, color: STYLE.soft, opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 30}px)` }}>{handle.text}</div>
        );
      })()}
    </AbsoluteFill>
  );
};

const cue = (frame: number, name: string, volume?: number): Cue[] => (Number.isFinite(frame) && frame >= 0 ? [{ frame, name, volume }] : []);
export const PosterShot: Shot = {
  component: PosterView,
  sfx: (s) => {
    const big = field<Big | null>(s, "big", null);
    const sub = field<{ at?: number } | null>(s, "sub", null);
    const options = field<{ rows: Opt[] } | null>(s, "options", null);
    const versus = field<{ rows: Vs[] } | null>(s, "versus", null);
    const handle = field<{ at?: number } | null>(s, "handle", null);
    return [
      ...(big ? cue(beat(s, big.at ?? -1), "thud", 0.9) : []),
      ...(sub ? cue(beat(s, sub.at ?? -1), "pop") : []),
      ...(big?.count ? [...Array.from({ length: Math.floor((big.count.frames ?? 26) / 3) }, (_, i) => cue(beat(s, big.count!.at ?? 0) + i * 3, "tick", 0.8)).flat(), ...cue(beat(s, big.count.at ?? 0) + (big.count.frames ?? 26), "thud", 1)] : []),
      ...(options?.rows ?? []).flatMap((o, i) => [...cue(beat(s, o.at ?? -1), "pop", 0.8), ...cue(beat(s, o.wrongAt, i * 4), "tick"), ...cue(beat(s, o.rightAt), "success", 0.9)]),
      ...(versus?.rows ?? []).flatMap((r) => [...cue(beat(s, r.at ?? -1), "tick"), ...cue(beat(s, r.wordAt ?? r.at ?? -1), "thud", 0.8)]),
      ...field<Art[]>(s, "art", []).flatMap((x) => [...cue(beat(s, x.at ?? -1), x.sfx ?? "swish", 0.8), ...x.layers.flatMap((l) => cue(beat(s, l.at), "whoosh", 0.8))]),
      ...(handle ? cue(beat(s, handle.at ?? -1), "pop", 0.7) : []),
      ...(() => {
        const b = field<{ at?: number; tapAt?: number } | null>(s, "button", null);
        return b ? [...cue(beat(s, b.at ?? -1), "pop", 0.8), ...cue(beat(s, b.tapAt), "tap", 1), ...cue(beat(s, b.tapAt) + 4, "success", 0.9)] : [];
      })(),
      ...(big && (big.at ?? -1) >= 0 ? Array.from({ length: 4 }, (_, i) => cue(beat(s, big.at) + 2 + i * 3, "key", 0.7)).flat() : []),
      ...(versus?.rows ?? []).flatMap((r) => (r.ruleAt !== undefined ? cue(beat(s, r.ruleAt), "swish", 0.8) : [])),
      ...(() => {
        const tm = field<{ at?: number; delay?: number; frames?: number } | null>(s, "timer", null);
        if (!tm) return [];
        const at = beat(s, tm.at ?? 0, tm.delay ?? 0), n = tm.frames ?? 45;
        return [...cue(at, "riser", 0.6), ...Array.from({ length: Math.floor(n / 10) + 1 }, (_, i) => cue(at + i * 10, "tick", 1)).flat()];
      })(),
    ];
  },
};
