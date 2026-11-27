import React from "react";
import { TimedScene } from "../timeline";

/** A sound cue produced by a shot: local frame + file name in public/sfx (without .wav). */
export type Cue = { frame: number; name: string; volume?: number };

export type ShotProps = { scene: TimedScene };
export type Shot = {
  component: React.FC<ShotProps>;
  /** default sound design of the shot, derived from the same JSON that drives the picture */
  sfx?: (scene: TimedScene, prev?: TimedScene) => Cue[];
};

/** Read a shot-specific field from the scene JSON. */
export const field = <T,>(scene: TimedScene, key: string, fallback: T): T =>
  (scene[key] as T | undefined) ?? fallback;
