import React from "react";

/** Line icons for explainer shots, 24×24 grid. Add a path here to get a new `"icon"` name in JSON. */
const PATHS: Record<string, string> = {
  doc: "M7 3h7l4 4v14H7z M14 3v4h4 M10 12h6 M10 16h6",
  chunk: "M5 5h14v4H5z M5 10h14v4H5z M5 15h14v4H5z",
  db: "M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3z M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6 M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6",
  bot: "M6 9h12v10H6z M12 9V5 M12 4.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1 M9.5 13v1.5 M14.5 13v1.5 M4 13v3 M20 13v3",
  model: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M18.5 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z",
  search: "M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z M15.5 15.5L20 20",
  question: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8 M12 17v.2",
  chat: "M5 5h14v10H10l-4 4v-4H5z",
  book: "M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1z M12 6v13",
  brain: "M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 0V7a3 3 0 0 0-3-3z M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 0",
  clock: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z M12 7v5l3 2",
  numbers: "M5 8h3 M5 12h5 M5 16h2 M12 8h7 M14 12h5 M11 16h8",
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12 M18 6L6 18",
  shield: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2.2 2.2L15 10.5",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  folder: "M3 7h6l2 2h10v10H3z",
  target: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M12 11.5v1",
  scissors: "M7 5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z M7 14a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z M9 9l11 8 M9 15l11-8",
  prompt: "M4 5h16v14H4z M7 10l3 2-3 2 M12 14h5",
  task: "M5 5h14v14H5z M8.5 12l2.5 2.5 4.5-5",
};

export const ICONS = Object.keys(PATHS);

export const Icon: React.FC<{ name: string; size?: number; color?: string; stroke?: number; draw?: number }> = ({
  name,
  size = 64,
  color = "currentColor",
  stroke = 1.8,
  draw = 1,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[name] ?? PATHS.doc} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, Math.max(0, draw))} />
  </svg>
);
