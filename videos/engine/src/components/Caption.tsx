import React from "react";
import { getInputProps, interpolate, useCurrentFrame } from "remotion";
import { fontFamily, useReel } from "../lib/context";
import { CLAMP, EASE, pop, ramp, SPRING } from "../lib/motion";
import { layoutOf, resolveHighlight, STYLE } from "../timeline";

/** House style: no full stop at the end of a sentence on screen. The voice still gets it (pause + intonation).
 *  A full stop inside a caption ("Acme. Inbox on your phone") becomes a line break instead. */
function tokens(caption: string) {
  let inside = false;
  const raws = caption.split(/\s+/);
  return raws.map((raw, i) => {
    if (raw.startsWith("*")) inside = true;
    const hl = inside;
    if (raw.replace(/[.,:;!?»]+$/, "").endsWith("*")) inside = false;
    let text = raw.replace(/\*/g, "");
    const stop = /[^.]\.(»)?$/.test(text);
    if (stop) text = text.replace(/\.(»)?$/, "$1");
    return { text, hl, br: stop && i < raws.length - 1 };
  });
}

/** Karaoke caption: upcoming words grey, spoken words ink, *marked* words get a box that pops on their word. */
export const Caption: React.FC = () => {
  const frame = useCurrentFrame();
  const { scenes, content } = useReel();
  // --props='{"highlight":"A"}' previews a style without editing the reel
  const hl = resolveHighlight((getInputProps() as { highlight?: unknown }).highlight ?? content.highlight);
  const s = scenes.find((x) => frame >= x.from && frame < x.from + x.frames) ?? scenes[scenes.length - 1];
  const f = frame - s.from;
  const enter = interpolate(f, [0, 4], [0, 1], CLAMP);
  const toks = tokens(s.caption);
  const on = (i: number) => interpolate(f, [s.words[i] - 2, s.words[i] + 2], [0, 1], CLAMP);
  const word = (i: number, lit = 0) => (
    <span key={i} style={{ color: lit > 0.5 && hl.text ? hl.text : on(i) > 0.5 ? STYLE.ink : STYLE.muted }}>
      {toks[i].text}
      {toks[i].br && <br />}
    </span>
  );
  const groups: { hl: boolean; idx: number[] }[] = [];
  toks.forEach((t, i) => {
    const last = groups[groups.length - 1];
    if (t.hl && last?.hl) last.idx.push(i);
    else groups.push({ hl: t.hl, idx: [i] });
  });
  return (
    <div
      style={{
        position: "absolute",
        top: layoutOf(content).captionTop,
        left: layoutOf(content).captionInset ?? (layoutOf(content).header ? 56 : 64),
        right: layoutOf(content).captionInset ?? (layoutOf(content).header ? 56 : 64),
        height: layoutOf(content).captionSize * 1.36 * 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily,
        fontWeight: 700,
        fontSize: layoutOf(content).captionSize,
        lineHeight: 1.36,
        letterSpacing: -0.5,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 14}px)`,
      }}
    >
      <div style={{ textAlign: "center", textWrap: "balance" } as React.CSSProperties}>
        {groups.map((g, gi) => {
          const sep = gi < groups.length - 1 ? " " : "";
          if (!g.hl) return <React.Fragment key={gi}>{g.idx.map((i, k) => [word(i), k < g.idx.length - 1 ? " " : ""])}{sep}</React.Fragment>;
          const at = s.words[g.idx[0]] - 1;
          const spring = pop(f, at, SPRING.pop);
          const lin = hl.on === "none" ? (f >= at ? 1 : 0) : ramp(f, at, at + (hl.on === "wipe" ? 9 : 5), EASE.out);
          const marker = hl.shape === "marker";
          const rgba = (hex: string, a: number) => {
            const n = parseInt(hex.slice(1), 16);
            return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
          };
          return (
            <React.Fragment key={gi}>
              <span
                style={{
                  display: "inline-block",
                  position: "relative",
                  padding: `0 ${hl.padX}px`,
                  margin: `0 ${8 - hl.padX}px`,
                  fontWeight: hl.weight,
                  transform: hl.on === "pop" ? `scale(${0.94 + 0.06 * spring}) rotate(${(1 - spring) * -2}deg)` : undefined,
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: marker ? `${(1 - hl.markerHeight) * 100 - 8}%` : -hl.padY,
                    bottom: marker ? "8%" : -hl.padY,
                    borderRadius: hl.radius,
                    background: rgba(hl.fill, hl.fillOpacity),
                    boxShadow: hl.borderWidth ? `inset 0 0 0 ${hl.borderWidth}px ${rgba(hl.borderColor, hl.borderOpacity)}` : undefined,
                    opacity: hl.on === "wipe" ? (lin > 0 ? 1 : 0) : hl.on === "pop" ? Math.min(1, spring) : lin,
                    clipPath: hl.on === "wipe" ? `inset(0 ${(1 - lin) * 100}% 0 0 round ${hl.radius}px)` : undefined,
                    transform: marker ? "skewX(-8deg) rotate(-0.6deg)" : undefined,
                  }}
                />
                <span style={{ position: "relative" }}>{g.idx.map((i, k) => [word(i, lin), k < g.idx.length - 1 ? " " : ""])}</span>
              </span>
              {sep}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
