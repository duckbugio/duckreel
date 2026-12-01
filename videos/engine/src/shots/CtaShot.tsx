import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { rgb } from "../brand";
import { TouchDot, Typing } from "../components/Fx";
import { BRAND } from "../generated/brand";
import { fontFamily, useReel } from "../lib/context";
import { float, pop, ramp, SPRING } from "../lib/motion";
import { shadowBox } from "../lib/shadow";
import { H, layoutOf, STYLE, W } from "../timeline";
import { field, Shot, ShotProps } from "./types";

/**
 * Call to action, the last slide of a reel: logo, one big word, the domain typed into a plate,
 * a button that gets tapped. Rings keep spreading behind it so the hold is never a freeze.
 * JSON: "cta": {"headline": "Inbox", "domain": "example.app", "button": "Try it", "logo": "brand/logo.png"},
 *       "headlineAt": 1, "domainAt": 2, "buttonAt": 4 (word indexes). Texts live in JSON only.
 * `domain`, `button` and `logo` default to the brand's (`domain`, `cta.button`, `logo` of
 * videos/brand/brand.json); `"button": ""` or `"logo": ""` leaves that element out.
 * Optional "feature" (+ "featureAt"): one line under the headline naming the feature that lures.
 * Optional "kicker" (+ "kickerAt"): a small badge over the headline ("free"), subordinate to it.
 * The ending is about one feature: the headline names it, never a slogan of the whole service.
 * A series (or the reel) sets the defaults in its top-level `cta`; the scene's `cta` overrides any of
 * them (merged in src/timeline.ts). Optional "cy" (0…1): the card's vertical centre (default 0.56,
 * 0.4 in the explainer layout).
 */
type Cta = { headline: string; feature?: string; kicker?: string; domain: string; button?: string; logo?: string };

/** The scene's `cta` with the brand's domain, button and logo where the reel gives none. */
const ctaOf = (scene: ShotProps["scene"]): Cta => {
  const c = field<Partial<Cta>>(scene, "cta", {});
  return { ...c, headline: c.headline ?? "", domain: c.domain ?? BRAND.domain, button: c.button ?? BRAND.cta.button ?? undefined, logo: c.logo ?? BRAND.logo ?? undefined };
};

const CtaView: React.FC<ShotProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const abs = scene.from + frame;
  const cta = ctaOf(scene);
  const { content } = useReel();
  const hAt = scene.w(field<number>(scene, "headlineAt", 0));
  const dAt = scene.w(field<number>(scene, "domainAt", 1));
  const bAt = scene.w(field<number>(scene, "buttonAt", 2));
  const fAt = scene.w(field<number>(scene, "featureAt", field<number>(scene, "headlineAt", 0)));
  const feat = ramp(frame, fAt, fAt + 10);
  const kick = pop(frame, scene.w(field<number>(scene, "kickerAt", field<number>(scene, "headlineAt", 0))), SPRING.pop);
  const tapAt = bAt + 12;
  const logo = pop(frame, 0, SPRING.heavy);
  const head = pop(frame, hAt, SPRING.pop);
  const underline = ramp(frame, hAt + 4, hAt + 16);
  const plate = pop(frame, dAt - 3, SPRING.pop);
  const button = pop(frame, bAt, SPRING.pop);
  const press = frame >= tapAt - 2 && frame < tapAt + 8 ? Math.sin((Math.PI * (frame - tapAt + 2)) / 10) : 0;
  const breathe = 1 + 0.025 * Math.sin(abs / 9);
  const fl = float(abs, 2, 10);
  // explainer in a feed: the card has 800 px between the feed header and the captions, so it is packed tighter
  const L = layoutOf(content);
  const compact = L.feed && L.header;
  const lift = compact ? 70 : 0; // px the button rises when the card is packed
  const cy = field<number>(scene, "cy", compact ? 0.416 : L.header ? 0.4 : 0.56) * H;
  return (
    <AbsoluteFill style={{ fontFamily }}>
      {/* rings spreading from the button: gentle, constant motion behind the card */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const t = ((frame + i * 18) % 90) / 90;
          return (
            <circle
              key={i}
              cx={W / 2}
              cy={cy + 260 - lift}
              r={120 + t * 1100}
              fill="none"
              stroke={STYLE.accentLight}
              strokeWidth={10 - t * 6}
              opacity={(1 - t) * 0.75 * Math.min(1, frame / 10)}
            />
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: cy - 560 + fl.y,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: compact ? 34 : 44,
        }}
      >
        {cta.logo && (
          <Img
            src={staticFile(`shared/${cta.logo}`)}
            style={{
              width: compact ? 150 : 180,
              height: compact ? 150 : 180,
              borderRadius: compact ? 38 : 44,
              boxShadow: shadowBox(logo, 1.6),
              opacity: Math.min(1, logo * 2),
              transform: `translateY(${(1 - logo) * -160}px) rotate(${(1 - logo) * -30 + fl.r * 2}deg)`,
            }}
          />
        )}
        <div style={{ position: "relative", opacity: Math.min(1, head * 2), transform: `scale(${0.5 + 0.5 * head}) rotate(${(1 - head) * -4}deg)` }}>
          <div
            style={{
              position: "absolute",
              left: -14,
              right: -14,
              bottom: 18,
              height: 44,
              borderRadius: 10,
              background: STYLE.accentLight,
              opacity: 0.85,
              clipPath: `inset(0 ${(1 - underline) * 100}% 0 0)`,
              transform: "skewX(-8deg) rotate(-0.6deg)",
            }}
          />
          {cta.kicker && (
            <div
              style={{
                position: "absolute",
                right: -26,
                top: -54,
                zIndex: 1,
                padding: "10px 26px",
                borderRadius: 999,
                background: STYLE.positive,
                color: "#fff",
                fontSize: 34,
                fontWeight: 700,
                boxShadow: shadowBox(Math.min(1, kick), 0.6),
                opacity: Math.min(1, kick * 2),
                transform: `scale(${0.4 + 0.6 * kick}) rotate(${6 - (1 - kick) * 20}deg)`,
              }}
            >
              {cta.kicker}
            </div>
          )}
          <div style={{ position: "relative", fontSize: Math.min(160, 900 / (Math.max(1, cta.headline.length) * 0.66)), fontWeight: 800, letterSpacing: -2, lineHeight: 1.05, color: STYLE.accentDeep }}>
            {cta.headline}
          </div>
        </div>
        {cta.feature && (
          <div style={{ marginTop: -18, fontSize: 46, fontWeight: 600, color: STYLE.soft, textAlign: "center", maxWidth: 900, opacity: feat, transform: `translateY(${(1 - feat) * 20}px)` }}>
            {cta.feature}
          </div>
        )}
        <div
          style={{
            padding: "34px 64px",
            borderRadius: 44,
            background: "#fff",
            boxShadow: shadowBox(Math.min(1, plate), 2),
            opacity: Math.min(1, plate * 2),
            transform: `scale(${(0.7 + 0.3 * plate) * (1 + 0.03 * press)}) rotate(${-fl.r}deg)`,
          }}
        >
          <Typing frame={frame} at={dAt} text={cta.domain} cps={26} style={{ fontSize: 124, fontWeight: 800, letterSpacing: -3, color: STYLE.ink }} />
        </div>
        {cta.button && (
          <div
            style={{
              marginTop: 10,
              padding: "34px 86px",
              borderRadius: 999,
              background: STYLE.accent,
              color: "#fff",
              fontSize: 64,
              fontWeight: 700,
              boxShadow: shadowBox(Math.min(1, button), 1.8, rgb(STYLE.accentDeep)),
              opacity: Math.min(1, button * 2),
              transform: `translateY(${(1 - button) * 120}px) scale(${(0.8 + 0.2 * button) * breathe * (1 - 0.07 * press)})`,
            }}
          >
            {cta.button}
          </div>
        )}
      </div>
      {cta.button && <TouchDot frame={frame} at={tapAt} x={W / 2 + 120} y={cy + 290 - lift + fl.y} />}
    </AbsoluteFill>
  );
};

export const CtaShot: Shot = {
  component: CtaView,
  sfx: (s) => {
    const dAt = s.w(field<number>(s, "domainAt", 1));
    const bAt = s.w(field<number>(s, "buttonAt", 2));
    const n = ctaOf(s).domain.length;
    return [
      { frame: 0, name: "thud", volume: 0.6 },
      { frame: s.w(field<number>(s, "headlineAt", 0)), name: "pop" },
      ...Array.from({ length: Math.min(n, 8) }, (_, i) => ({ frame: dAt + Math.round((i * 30) / 26) * 1 + i, name: "key", volume: 0.7 })),
      { frame: bAt, name: "pop" },
      { frame: bAt + 12, name: "tap" },
      { frame: bAt + 14, name: "success", volume: 0.6 },
    ];
  },
};
