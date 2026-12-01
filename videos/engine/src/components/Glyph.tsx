import React from "react";
import { getInputProps, Img, staticFile } from "remotion";
import { rgba } from "../brand";
import { fontFamily, useReel } from "../lib/context";
import { shadowFilter } from "../lib/shadow";
import { logoOf, STYLE } from "../timeline";
import { Icon } from "./Icon";

/**
 * Pictures for the concept tiles of the explainer shots (tiles, flow, split's store), picked with
 * `"tileStyle"` in the reel or series JSON (or `--props='{"tileStyle":"object"}'`):
 *   "icon"   the line icon in a white square (the default, drawn by <Tile> itself)
 *   "object" an illustrated object that floats on the paper, no square; the brand logo plays the model
 * An icon with no drawing here falls back to the square. Every picture is drawn in a 200×200 box.
 */
export type TileStyle = "icon" | "object";
export const TILE_STYLES: TileStyle[] = ["icon", "object"];
/** The tile style of a reel: `--props` first, then the reel/series JSON, else "icon". */
export const tileStyleOf = (content: { tileStyle?: TileStyle }): TileStyle =>
  ((getInputProps() as { tileStyle?: TileStyle }).tileStyle ?? content.tileStyle ?? "icon") as TileStyle;

type GlyphProps = { d: number; logo: string | null; good?: boolean };
const A = STYLE.accent, D = STYLE.accentDeep, L = STYLE.accentLight, P = STYLE.accentPale, INK = STYLE.ink;
const G = STYLE.positive;
const LINE = "#dcd6e4"; // a text line on white paper
const EDGE = rgba(INK, 0.1);

/** 4-point sparkle. */
const star = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}z`;

/** Text lines that write themselves in with `d`. */
const Lines: React.FC<{ x: number; y: number; w: number[]; d: number; gap?: number; h?: number; color?: string }> = ({ x, y, w, d, gap = 20, h = 9, color = LINE }) => (
  <>
    {w.map((wi, i) => {
      const k = Math.min(1, Math.max(0, d * (w.length + 1) - i));
      return <rect key={i} x={x} y={y + i * gap} width={wi * k} height={h} rx={h / 2} fill={color} />;
    })}
  </>
);

/** A strip of paper cut out of a page: torn top and bottom edges. */
const strip = (x: number, y: number, w: number, h: number, seed: number) => {
  const n = 12, step = w / n;
  const j = (i: number) => (((Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1) + 1) % 1;
  let p = `M${x} ${y + 3}`;
  for (let i = 1; i <= n; i++) p += `L${x + i * step} ${y + (i % 2 ? 0 : 5) * j(i) + 1}`;
  p += `L${x + w} ${y + h - 3}`;
  for (let i = n - 1; i >= 0; i--) p += `L${x + i * step} ${y + h - (i % 2 ? 5 : 0) * j(i + 20) - 1}`;
  return p + "z";
};

/** The brand's logo as a character (falls back to a sparkle tile when the brand has no logo). */
const Duck: React.FC<{ x: number; y: number; size: number; rot?: number; logo: string | null }> = ({ x, y, size, rot = 0, logo }) => (
  <div style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: size * 0.24, background: "#fff", overflow: "hidden", transform: `rotate(${rot}deg)`, boxShadow: `0 0 0 1.5px ${EDGE}` }}>
    {logo ? (
      <Img src={staticFile(`shared/${logo}`)} style={{ width: "100%", height: "100%" }} />
    ) : (
      <svg viewBox="0 0 200 200" width={size} height={size}><path d={star(100, 100, 70)} fill={A} /></svg>
    )}
  </div>
);
const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 200 200" width={200} height={200} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{children}</svg>
);
const Sparkles: React.FC<{ d: number }> = ({ d }) => (
  <Svg>
    <g transform={`translate(160 42) scale(${Math.min(1, d * 1.6)}) rotate(${(1 - d) * -60})`}>
      <path d={star(0, 0, 34)} fill={A} stroke="#fff" strokeWidth={5} strokeLinejoin="round" />
    </g>
    <g transform={`translate(182 92) scale(${Math.min(1, Math.max(0, d * 1.6 - 0.5))})`}>
      <path d={star(0, 0, 15)} fill={L} stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
    </g>
  </Svg>
);
const bubble = (x: number, y: number, w: number, h: number, r: number, tail: "left" | "right") =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}` +
  (tail === "right" ? `v${r + 18}l-26 -18h${-(w - r - 26)}` : `a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r - 26)}l-26 18v${-(r + 18)}`) +
  (tail === "right" ? `a${r} ${r} 0 0 1 ${-r} ${-r}` : "") +
  `v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/* ---------- objects ---------- */
const OBJECT: Record<string, React.FC<GlyphProps>> = {
  doc: ({ d }) => (
    <Svg>
      <g transform="rotate(-9 100 100)"><rect x={40} y={26} width={116} height={152} rx={13} fill={P} stroke={L} strokeWidth={2} /></g>
      <g transform="rotate(5 100 100)">
        <path d="M62 16H126L160 50V172a13 13 0 0 1-13 13H62a13 13 0 0 1-13-13V29a13 13 0 0 1 13-13z" fill="#fff" stroke={EDGE} strokeWidth={1.5} />
        <path d="M126 16v21a13 13 0 0 0 13 13h21z" fill={L} />
        <rect x={64} y={46} width={46} height={13} rx={6.5} fill={A} />
        <rect x={60} y={111} width={90 * Math.min(1, d * 1.5)} height={21} rx={5} fill={L} opacity={0.8} />
        <Lines x={64} y={77} w={[80, 62, 80, 50, 70]} d={d} />
      </g>
    </Svg>
  ),
  chunk: ({ d }) => (
    <Svg>
      {[
        { x: 14, y: 22, r: -5, hot: false },
        { x: 34, y: 76, r: 3, hot: true },
        { x: 18, y: 130, r: -2, hot: false },
      ].map((s, i) => (
        <g key={i} transform={`rotate(${s.r} 100 ${s.y + 24})`}>
          <path d={strip(s.x, s.y, 152, 48, i + 1)} fill={s.hot ? P : "#fff"} stroke={s.hot ? L : EDGE} strokeWidth={1.5} />
          <Lines x={s.x + 16} y={s.y + 13} w={[[112, 84], [120, 70], [96, 116]][i]} d={Math.max(0, d * 1.4 - i * 0.2)} gap={15} h={8} color={s.hot ? A : LINE} />
        </g>
      ))}
    </Svg>
  ),
  db: ({ d }) => (
    <Svg>
      <defs>
        <linearGradient id="glyph-db" x1="0" x2="1"><stop offset="0" stopColor={D} /><stop offset="0.55" stopColor={A} /><stop offset="1" stopColor={D} /></linearGradient>
      </defs>
      {[138, 98, 58].map((y, i) => (
        <g key={i} transform={`translate(0 ${(1 - Math.min(1, Math.max(0, d * 2 - i * 0.4))) * -40})`} opacity={Math.min(1, Math.max(0, d * 3 - i * 0.6))}>
          <path d={`M28 ${y}v26a72 22 0 0 0 144 0v-26z`} fill="url(#glyph-db)" />
          <ellipse cx={100} cy={y} rx={72} ry={22} fill={i === 2 ? P : L} stroke={A} strokeWidth={2} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={52 + k * 15} y={y + 27 + Math.sin((k + 1) * 0.9) * 3} width={8} height={[10, 16, 7, 13][(k + i) % 4]} rx={4} fill="#fff" opacity={0.75} />
          ))}
        </g>
      ))}
      <ellipse cx={100} cy={58} rx={40} ry={11} fill={L} />
    </Svg>
  ),
  model: ({ d, logo }) => (
    <>
      <div style={{ position: "absolute", left: 22, top: 30, width: 148, height: 148, borderRadius: 38, background: L, transform: "rotate(7deg)" }} />
      <Duck x={22} y={30} size={148} rot={-5} logo={logo} />
      <Sparkles d={d} />
    </>
  ),
  question: ({ d }) => (
    <Svg>
      <g transform="rotate(-8 100 100)"><path d={bubble(34, 40, 150, 104, 34, "left")} fill={L} /></g>
      <g transform="rotate(4 100 100)">
        <path d={bubble(20, 26, 156, 112, 36, "right")} fill={A} />
        <text x={98} y={118} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={96} fill="#fff" opacity={Math.min(1, d * 2)}>?</text>
      </g>
    </Svg>
  ),
  chat: ({ d, logo }) => (
    <>
      <Svg>
        <g transform="rotate(-4 100 100)">
          <path d={bubble(36, 20, 150, 118, 32, "left")} fill="#fff" stroke={EDGE} strokeWidth={1.5} />
          <Lines x={58} y={46} w={[104, 88, 60]} d={d} gap={24} h={11} />
          <rect x={58} y={46} width={104 * Math.min(1, d * 2)} height={11} rx={5.5} fill={A} />
        </g>
      </Svg>
      <Duck x={132} y={116} size={66} rot={8} logo={logo} />
    </>
  ),
  numbers: ({ d }) => (
    <Svg>
      <g transform="rotate(-4 100 100)">
        <rect x={8} y={42} width={184} height={120} rx={26} fill="#fff" stroke={EDGE} strokeWidth={1.5} />
        <path d="M36 60H26v84h10M164 60h10v84h-10" fill="none" stroke={D} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        {[0.55, -0.8, 0.95, 0.3, -0.45, 0.75, -0.25].map((v, i) => {
          const h = Math.abs(v) * 40 * Math.min(1, Math.max(0, d * 2.4 - i * 0.2));
          return <rect key={i} x={44 + i * 16.8} y={v > 0 ? 102 - h : 102} width={13} height={Math.max(0.01, h)} rx={5} fill={v > 0 ? A : L} />;
        })}
        <rect x={42} y={100.5} width={116} height={3} rx={1.5} fill={rgba(INK, 0.18)} />
      </g>
    </Svg>
  ),
  book: ({ d }) => (
    <Svg>
      <path d="M100 52C78 36 44 34 18 42v118c26-8 60-6 82 10z" fill={D} />
      <path d="M100 52c22-16 56-18 82-10v118c-26-8-60-6-82 10z" fill={D} />
      <path d="M100 46C80 32 50 30 26 36v114c24-6 54-4 74 10z" fill="#fff" stroke={EDGE} strokeWidth={1.5} />
      <path d="M100 46c20-14 50-16 74-10v114c-24-6-54-4-74 10z" fill={P} stroke={EDGE} strokeWidth={1.5} />
      <Lines x={40} y={58} w={[46, 52, 40, 50, 34]} d={d} gap={18} h={8} />
      <Lines x={114} y={58} w={[46, 38, 52, 30, 44]} d={Math.max(0, d * 1.2 - 0.2)} gap={18} h={8} color={L} />
      <path d="M100 46v124" stroke={rgba(INK, 0.15)} strokeWidth={2} />
      <path d="M146 30v42l-10-8-10 8V32" fill={A} />
    </Svg>
  ),
  shield: ({ d }) => (
    <Svg>
      <g transform="rotate(-6 100 100)"><path d="M100 22l64 22v50c0 42-28 70-64 84-36-14-64-42-64-84V44z" fill={L} /></g>
      <g transform="rotate(3 100 100)">
        <path d="M100 16l66 22v52c0 44-29 72-66 86-37-14-66-42-66-86V38z" fill={A} />
        <path d="M100 30l52 17v43c0 34-22 57-52 69-30-12-52-35-52-69V47z" fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={3} />
        <text x={100} y={112} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={36} fill="#fff" opacity={Math.min(1, d * 2)}>RAG</text>
      </g>
    </Svg>
  ),
  search: ({ d }) => (
    <Svg>
      <g transform="rotate(-6 100 100)">
        <rect x={20} y={34} width={120} height={140} rx={14} fill="#fff" stroke={EDGE} strokeWidth={1.5} />
        <Lines x={38} y={58} w={[84, 64, 80, 52, 72, 60]} d={d} gap={18} h={8} />
      </g>
      <g transform={`translate(${(1 - Math.min(1, d * 1.3)) * -30} 0)`}>
        <path d="M146 134l36 36" stroke={D} strokeWidth={20} strokeLinecap="round" />
        <circle cx={116} cy={102} r={46} fill={rgba(STYLE.accentPale, 0.75)} stroke={A} strokeWidth={13} />
        <rect x={90} y={88} width={52} height={9} rx={4.5} fill={A} />
        <rect x={90} y={104} width={36} height={9} rx={4.5} fill={L} />
        <path d="M94 82a28 28 0 0 1 18-12" stroke="#fff" strokeWidth={7} strokeLinecap="round" fill="none" />
      </g>
    </Svg>
  ),
  target: ({ d, good }) => {
    const c = good ? G : A;
    const k = Math.min(1, Math.max(0, d * 1.6 - 0.4));
    return (
      <Svg>
        <circle cx={96} cy={106} r={78} fill="#fff" stroke={EDGE} strokeWidth={1.5} />
        <circle cx={96} cy={106} r={58} fill={rgba(c, 0.18)} />
        <circle cx={96} cy={106} r={38} fill="#fff" />
        <circle cx={96} cy={106} r={20} fill={c} />
        <g transform={`translate(${(1 - k) * 60} ${(1 - k) * -60})`} opacity={k}>
          <path d="M98 104L170 32" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <path d="M164 22l18 4-4 18-18 4 4-18z" fill={c} />
        </g>
      </Svg>
    );
  },
  bot: ({ d, logo }) => {
    const k = Math.min(1, Math.max(0, d * 1.6 - 0.3));
    return (
      <>
        <div style={{ position: "absolute", left: 14, top: 44, width: 146, height: 146, borderRadius: 36, background: L, transform: "rotate(6deg)" }} />
        <Duck x={14} y={44} size={146} rot={-4} logo={logo} />
        <Svg>
          <g transform={`translate(150 52) scale(${k}) rotate(6)`}>
            <path d={bubble(-46, -40, 92, 64, 20, "left")} fill="#fff" stroke={EDGE} strokeWidth={1.5} />
            <rect x={-30} y={-24} width={60} height={10} rx={5} fill={A} />
            <rect x={-30} y={-6} width={42} height={10} rx={5} fill={L} />
          </g>
        </Svg>
      </>
    );
  },
  site: ({ d, logo }) => {
    const k = Math.min(1, Math.max(0, d * 1.6 - 0.5));
    return (
      <>
        <Svg>
          <g transform="rotate(-3 100 100)">
            <rect x={8} y={24} width={184} height={150} rx={16} fill="#fff" stroke={EDGE} strokeWidth={1.5} />
            <path d="M8 40a16 16 0 0 1 16-16h152a16 16 0 0 1 16 16v14H8z" fill={P} />
            {[26, 42, 58].map((x) => <circle key={x} cx={x} cy={39} r={5} fill={L} />)}
            <rect x={76} y={33} width={98} height={12} rx={6} fill="#fff" />
            <rect x={24} y={70} width={70} height={46} rx={8} fill={P} />
            <Lines x={104} y={72} w={[72, 56, 64]} d={d} gap={16} h={8} />
            <Lines x={24} y={130} w={[110, 84]} d={d} gap={16} h={8} />
          </g>
          <g transform={`translate(150 150) scale(${k})`}>
            <circle r={34} fill={A} stroke="#fff" strokeWidth={5} />
          </g>
        </Svg>
        {k > 0 && <Duck x={150 - 20 * k} y={150 - 20 * k} size={40 * k} logo={logo} />}
      </>
    );
  },
  scissors: ({ d }) => {
    const open = 14 * (1 - Math.min(1, d * 1.4));
    return (
      <Svg>
        <g transform="rotate(-4 100 100)">
          <path d={strip(10, 30, 170, 46, 4)} fill="#fff" stroke={EDGE} strokeWidth={1.5} />
          <Lines x={26} y={44} w={[130, 96]} d={d} gap={15} h={8} />
          <path d="M12 98h172" stroke={L} strokeWidth={4} strokeDasharray="10 9" strokeLinecap="round" />
        </g>
        <g transform="translate(104 124)">
          <g transform={`rotate(${-open})`}><path d="M0 0L74 -22" stroke={D} strokeWidth={12} strokeLinecap="round" /><circle cx={-30} cy={22} r={22} fill="none" stroke={A} strokeWidth={11} /></g>
          <g transform={`rotate(${open})`}><path d="M0 0L74 22" stroke={D} strokeWidth={12} strokeLinecap="round" /><circle cx={-30} cy={-22} r={22} fill="none" stroke={A} strokeWidth={11} /></g>
          <circle cx={0} cy={0} r={6} fill="#fff" />
        </g>
      </Svg>
    );
  },
};

const sign = (s: string) => (Array.from(s).reduce((a, c) => a + c.charCodeAt(0), 0) % 2 ? 1 : -1);

export const hasGlyph = (style: TileStyle, icon: string) => style === "object" && icon in OBJECT;

/** The picture of a tile in the "object" style; same box as the classic square (size × size). */
export const Glyph: React.FC<{ icon: string; size: number; p: number; draw: number; active: number; tone?: string }> = ({ icon, size, p, draw, active, tone }) => {
  const logo = logoOf(useReel().content);
  const muted = tone === "muted";
  const Draw = OBJECT[icon];
  const k = (size / 200) * 0.94; // with the active step-forward (×1.08) it stays inside the square
  return (
    <div style={{ width: size, height: size, position: "relative" }}>
      {/* active: a soft accent halo and a thin ring around it, the object steps forward */}
      <div style={{ position: "absolute", left: "50%", top: "50%", width: size * 1.2, height: size * 1.2, marginLeft: -size * 0.6, marginTop: -size * 0.6, borderRadius: "50%", background: `radial-gradient(closest-side, ${rgba(A, 0.5)} 0%, ${rgba(A, 0.24)} 60%, ${rgba(A, 0)} 100%)`, boxShadow: `inset 0 0 0 4px ${rgba(A, 0.55)}`, opacity: active, transform: `scale(${0.6 + 0.4 * active})` }} />
      <div style={{ position: "absolute", left: (size - 200) / 2, top: (size - 200) / 2, width: 200, height: 200, transform: `scale(${k * (1 + 0.08 * active)}) rotate(${sign(icon) * 2 * (1 - active)}deg)`, filter: [shadowFilter(Math.min(1, p), 1.3 / k), muted ? "grayscale(1) opacity(0.55)" : ""].filter(Boolean).join(" ") || undefined }}>
        <Draw d={Math.min(1, Math.max(0, draw))} logo={logo} good={tone === "positive"} />
      </div>
    </div>
  );
};
