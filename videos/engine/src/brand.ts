/**
 * The project's brand, as the engine sees it. The values live in videos/brand/brand.json (merged over
 * engine/brand.defaults.json by scripts/prepare.mjs into src/generated/brand.ts); nothing about a
 * particular product is written in the engine code.
 */
export type Brand = {
  name: string;
  /** what the CTA types when the reel does not give its own `cta.domain` */
  domain: string;
  /** path under videos/ (e.g. "brand/logo.png"); null = no logo on the cover, the CTA or the sign-off */
  logo: string | null;
  /** language of the script and the voice ("ru", "en"...): Whisper and the number check follow it */
  language: string;
  /** flat colour tokens: STYLE in src/timeline.ts, and the names a reel's `recolor` may use */
  colors: {
    bg: string; dot: string; ink: string; muted: string; soft: string;
    accent: string; accentDeep: string; accentLight: string; accentPale: string;
    positive: string; warning: string; danger: string;
  };
  /** a Google Fonts family that has the weights 600, 700 and 800 in these subsets */
  font: { family: string; subsets: string[] };
  /** edge-tts voice used when the reel has no `voice` of its own */
  voice: { name: string; rate: string };
  cta: { button: string | null };
  /** unit letters of a duration the engine draws (the `meter`): "1h 36m" */
  units: { hour: string; minute: string };
  defaultReel: string | null;
  ocrLanguages: string[];
  pronunciations: Record<string, string>;
  asr: { model: string; aliases: Record<string, string> };
};

/** "#8f52cc" -> "143,82,204", for rgba() strings. */
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",");
export const rgba = (hex: string, alpha: number | string) => `rgba(${rgb(hex)},${alpha})`;
