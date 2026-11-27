import React, { useEffect, useRef } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, getInputProps, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BRAND } from "../generated/brand";
import { fontFamily, useReel } from "../lib/context";
import { CLAMP, EASE } from "../lib/motion";
import { shadowBox } from "../lib/shadow";
import { coverFrames, H, resolveHighlight, STYLE, W } from "../timeline";
import { Crop, cropHeight, FaceState } from "./Crop";
import { Phone, POSE_DEFAULT, Pose } from "./Phone";

/**
 * The cover: frame 0 of the video, the still picture a feed shows before anything plays.
 * It is complete on frame 0 (nothing fades in), holds for `hold` seconds with a slow drift,
 * then leaves with motion while the opening scene starts under it.
 *
 * JSON (reel.json or the series file, the reel wins):
 * "cover": {
 *   "kicker": "Acme · inbox",                    small line with the logo (`logo`, default: the brand's)
 *   "headline": "Agents wrote it, you merged it from the phone",
 *   "accent": "merged",                          word(s) of the headline under the marker stroke
 *   "sub": "review and fixes in 11 minutes",     optional line under the headline
 *   "hero": {"type": "card" | "phone" | "big" | "chips" | "chat", ...}   one strong picture
 *   "around": [{"id": "runFixer", "x": 0.7, "y": 0.95, "w": 700, "tilt": 4}]   cutouts that fill the frame outside the centre square
 *   "hold": 0.5                                  seconds the cover stands before it leaves
 * }
 * Everything readable stays inside the centre square (COVER_SAFE): feeds crop the preview to 1:1 or 3:4.
 */
export type CoverHero =
  | { type: "card"; id: string; w?: number; tilt?: number; after?: FaceState; behind?: string[] }
  | { type: "phone"; screen: string; zoom?: number; rx?: number; ry?: number; rz?: number; fy?: number; states?: ({ id: string } & FaceState)[] }
  | { type: "big"; text: string; label?: string }
  | { type: "chips"; items: string[]; sep?: string; active?: number }
  | { type: "chat"; question: string; answer: string; tag?: string };
/** A cutout placed anywhere on the cover (frame fractions): fills the frame outside the centre square, may run off the edge. */
export type CoverProp = { id: string; x: number; y: number; w: number; tilt?: number };
export type CoverCfg = { kicker?: string; headline: string; accent?: string; sub?: string; hero?: CoverHero; around?: CoverProp[]; hold?: number; logo?: string };

/** The centre square of the frame: what survives a 1:1 crop of the preview. */
export const COVER_SAFE = { left: 64, right: W - 64, top: (H - W) / 2 + 20, bottom: (H + W) / 2 - 20 };
/** Smallest headline size: about 18 px on a 210 px wide thumbnail. */
export const COVER_MIN_FONT = 92;
export const COVER_EXIT = 9; // frames the cover takes to leave

/** Greedy wrap with an average glyph width: how many lines the headline takes at this size. */
const wrapLines = (text: string, width: number, size: number) => {
  let lines = 1;
  let x = 0;
  for (const w of text.split(/\s+/)) {
    const ww = w.length * size * 0.66;
    if (x > 0 && x + size * 0.3 + ww > width) {
      lines += 1;
      x = ww;
    } else x += (x > 0 ? size * 0.3 : 0) + ww;
  }
  return lines;
};
/** The biggest headline that fits the width in at most 3 lines, every word whole. */
const fitHeadline = (text: string, width: number, max: number) => {
  const longest = Math.max(...text.split(/\s+/).map((w) => w.length));
  let size = Math.floor(Math.min(max, width / (longest * 0.66)));
  while (size > 60 && wrapLines(text, width, size) > 3) size -= 4;
  return { size, lines: wrapLines(text, width, size) };
};

const Hero: React.FC<{ hero: CoverHero; top: number; height: number; drift: number }> = ({ hero, top, height, drift }) => {
  const { content } = useReel();
  const cy = top + height / 2;
  if (hero.type === "card") {
    const w = hero.w ?? 860;
    const r = content.callouts[hero.id];
    const h = cropHeight(r, w);
    return (
      <>
        {(hero.behind ?? []).map((id, i, all) => {
          const bw = w * 0.86;
          const bh = cropHeight(content.callouts[id], bw);
          const k = i - (all.length - 1) / 2;
          return (
            <div key={id} style={{ position: "absolute", left: W / 2 - bw / 2 + k * 90, top: cy - bh / 2 - 150 - Math.abs(k) * 10, transform: `rotate(${k * 7}deg)`, opacity: 0.96 }}>
              <Crop id={id} w={bw} />
            </div>
          );
        })}
        <div style={{ position: "absolute", left: W / 2 - w / 2, top: cy - h / 2 + ((hero.behind ?? []).length ? 90 : 0), transform: `rotate(${(hero.tilt ?? -3) + drift * 0.6}deg) scale(${1 + drift * 0.012})` }}>
          <Crop id={hero.id} w={w} state={hero.after ? { ...hero.after, p: 1 } : undefined} />
        </div>
      </>
    );
  }
  if (hero.type === "phone") {
    const pose: Pose = { ...POSE_DEFAULT, zoom: hero.zoom ?? 1.05, rx: (hero.rx ?? 18) + drift, ry: (hero.ry ?? -10) + drift * 1.5, rz: hero.rz ?? 2, fy: hero.fy ?? POSE_DEFAULT.fy, ax: 0.5, ay: (top + height * 0.62) / H };
    return <Phone pose={pose} screen={hero.screen} inScreen={{ states: (hero.states ?? []).map((s) => ({ ...s, p: 1 })) }} />;
  }
  if (hero.type === "big") {
    const size = Math.min(height * 0.78, (W - 130) / (hero.text.length * 0.6));
    return (
      <div style={{ position: "absolute", left: 0, right: 0, top: cy - size * (hero.label ? 0.72 : 0.55), textAlign: "center", transform: `scale(${1 + drift * 0.012})` }}>
        <div style={{ fontSize: size, fontWeight: 800, letterSpacing: -size * 0.03, lineHeight: 1, color: STYLE.accentDeep }}>{hero.text}</div>
        {hero.label && <div style={{ marginTop: 22, fontSize: 50, fontWeight: 700, color: STYLE.accent }}>{hero.label}</div>}
      </div>
    );
  }
  if (hero.type === "chips") {
    const n = hero.items.length;
    const size = Math.min(60, (W - 200) / (Math.max(...hero.items.map((x) => x.length)) * 0.62 + 2));
    return (
      <div style={{ position: "absolute", left: 0, right: 0, top, height, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
        {hero.items.map((it, i) => {
          const on = i === (hero.active ?? n - 1);
          return (
            <React.Fragment key={it}>
              <div
                style={{
                  padding: `${size * 0.42}px ${size * 0.9}px`,
                  borderRadius: size * 0.6,
                  background: on ? STYLE.accent : "#fff",
                  color: on ? "#fff" : STYLE.ink,
                  fontSize: size,
                  fontWeight: 700,
                  boxShadow: shadowBox(1, on ? 1.4 : 1),
                  transform: `translateX(${(i - (n - 1) / 2) * 46}px) rotate(${(i % 2 ? 1.5 : -1.5) + drift * 0.3}deg)`,
                }}
              >
                {it}
              </div>
              {i < n - 1 && <div style={{ fontSize: size * 0.8, fontWeight: 800, lineHeight: 0.8, color: STYLE.accent, transform: `translateX(${(i - (n - 2) / 2) * 46}px)` }}>{hero.sep ?? "↓"}</div>}
            </React.Fragment>
          );
        })}
      </div>
    );
  }
  // chat: a question and the answer, two bubbles
  const bubble = (mine: boolean): React.CSSProperties => ({
    maxWidth: 760,
    padding: "28px 38px",
    borderRadius: 38,
    fontSize: 46,
    fontWeight: 700,
    lineHeight: 1.22,
    background: mine ? STYLE.accent : "#fff",
    color: mine ? "#fff" : STYLE.ink,
    boxShadow: shadowBox(1, 1.2),
    alignSelf: mine ? "flex-end" : "flex-start",
  });
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top, height, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
      <div style={{ ...bubble(true), transform: `rotate(${1.5 + drift * 0.3}deg)` }}>{hero.question}</div>
      <div style={{ ...bubble(false), position: "relative", transform: `rotate(${-1.5 - drift * 0.3}deg)` }}>
        {hero.answer}
        {hero.tag && (
          <div style={{ position: "absolute", right: -20, bottom: -22, padding: "6px 20px", borderRadius: 14, border: `5px solid ${STYLE.accent}`, color: STYLE.accent, background: "#fff", fontSize: 34, fontWeight: 800, transform: "rotate(-7deg)" }}>
            {hero.tag}
          </div>
        )}
      </div>
    </div>
  );
};

export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { content } = useReel();
  const props = getInputProps() as { cover?: CoverCfg; qa?: unknown };
  // the length of the cover always comes from the reel; --props may swap its texts and hero for a preview
  const base = (content as unknown as { cover?: CoverCfg }).cover;
  const cfg = (props.cover ? { ...props.cover, hold: base?.hold } : base) as CoverCfg | undefined;
  const ref = useRef<HTMLDivElement>(null);
  const qa = props.qa === "cover";
  // `npm run cover` checks on frame 0 that every glyph of the headline, the kicker and the sub-line is inside the centre square
  useEffect(() => {
    if (!qa || !ref.current) return;
    const handle = delayRender("cover fit");
    document.fonts.ready.then(() => {
      const bad: string[] = [];
      ref.current!.querySelectorAll<HTMLElement>("[data-cover]").forEach((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        for (const r of Array.from(range.getClientRects())) {
          const k = W / window.innerWidth || 1;
          const [l, t, rr, b] = [r.left * k, r.top * k, r.right * k, r.bottom * k];
          if (l < COVER_SAFE.left - 1 || rr > COVER_SAFE.right + 1 || t < COVER_SAFE.top - 1 || b > COVER_SAFE.bottom + 1) {
            bad.push(`${el.dataset.cover}: ${Math.round(l)},${Math.round(t)} to ${Math.round(rr)},${Math.round(b)}`);
            break;
          }
        }
        if (el.dataset.cover === "headline" && parseFloat(getComputedStyle(el).fontSize) < COVER_MIN_FONT) bad.push(`headline font ${getComputedStyle(el).fontSize} is under ${COVER_MIN_FONT}px`);
      });
      if (bad.length) cancelRender(new Error(`QA-COVER [${bad.join("; ")}]`));
      else continueRender(handle);
    });
  }, [qa]);
  if (!cfg) return null;
  const hold = coverFrames({ cover: cfg });
  if (frame > hold + COVER_EXIT) return null;
  const out = interpolate(frame, [hold, hold + COVER_EXIT], [0, 1], { ...CLAMP, easing: EASE.out });
  const drift = Math.sin(frame / 14); // slow life while the cover stands
  const hl = resolveHighlight("C");
  const safeH = COVER_SAFE.bottom - COVER_SAFE.top;
  const words = cfg.headline.split(/\s+/);
  const { size, lines } = fitHeadline(cfg.headline, W - 160, 136);
  const accent = new Set((cfg.accent ?? "").toLowerCase().split(/\s+/).filter(Boolean));
  const textH = 70 + 28 + size * 1.1 * lines + (cfg.sub ? 74 : 0);
  const heroTop = COVER_SAFE.top + textH + 30;
  const heroH = COVER_SAFE.bottom - heroTop;
  return (
    <AbsoluteFill ref={ref} style={{ fontFamily, opacity: 1 - out }}>
      {/* the hero leaves forward, the words leave up: the opening scene comes in through the cover */}
      <AbsoluteFill style={{ transform: `scale(${1 + frame * 0.0012 + out * 0.35})`, transformOrigin: `50% ${((heroTop + heroH / 2) / H) * 100}%` }}>
        {(cfg.around ?? []).map((a, i) => {
          const h = cropHeight(content.callouts[a.id], a.w);
          return (
            <div key={`${a.id}-${i}`} style={{ position: "absolute", left: a.x * W - a.w / 2, top: a.y * H - h / 2 + Math.sin(frame / 14 + i * 2) * 5, transform: `rotate(${(a.tilt ?? 0) + drift * 0.4 * (i % 2 ? 1 : -1)}deg)` }}>
              <Crop id={a.id} w={a.w} />
            </div>
          );
        })}
        {cfg.hero && <Hero hero={cfg.hero} top={heroTop} height={heroH} drift={drift} />}
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 80, right: 80, top: COVER_SAFE.top, textAlign: "center", transform: `translateY(${-out * 220}px)` }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 18, height: 70 }}>
          {(cfg.logo ?? BRAND.logo) && <Img src={staticFile(`shared/${cfg.logo ?? BRAND.logo}`)} style={{ width: 62, height: 62, borderRadius: 16, boxShadow: shadowBox(1, 0.5) }} />}
          {cfg.kicker && (
            <span data-cover="kicker" style={{ fontSize: 40, fontWeight: 700, color: STYLE.accent, letterSpacing: 0.2 }}>
              {cfg.kicker}
            </span>
          )}
        </div>
        <div data-cover="headline" style={{ marginTop: 28, fontSize: size, fontWeight: 800, lineHeight: 1.1, letterSpacing: -size * 0.025, color: STYLE.ink, textWrap: "balance" as never }}>
          {words.map((w, i) => {
            const on = accent.has(w.toLowerCase().replace(/[.,:!?«»]/g, ""));
            return (
              <React.Fragment key={i}>
                <span style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap" }}>
                  {on && (
                    <span
                      style={{
                        position: "absolute",
                        left: -hl.padX - 4,
                        right: -hl.padX - 4,
                        bottom: "6%",
                        height: `${hl.markerHeight * 100}%`,
                        borderRadius: hl.radius + 4,
                        background: hl.fill,
                        opacity: hl.fillOpacity,
                        transform: "skewX(-8deg) rotate(-0.6deg)",
                      }}
                    />
                  )}
                  <span style={{ position: "relative", color: on ? STYLE.accentDeep : undefined }}>{w}</span>
                </span>{" "}
              </React.Fragment>
            );
          })}
        </div>
        {cfg.sub && (
          <div data-cover="sub" style={{ marginTop: 20, fontSize: 46, fontWeight: 600, color: STYLE.soft }}>
            {cfg.sub}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
