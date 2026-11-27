import React from "react";
import { Composition } from "remotion";
import { REELS } from "./generated/reels";
import { Reel } from "./Reel";
import { FPS, H, W } from "./timeline";

const COMPOSITIONS = REELS.map((timeline) => ({
  timeline,
  Component: (() => <Reel timeline={timeline} />) as React.FC,
}));

export const Root = () => (
  <>
    {COMPOSITIONS.map(({ timeline, Component }) => (
      <Composition
        key={timeline.name}
        id={timeline.content.composition}
        component={Component}
        durationInFrames={timeline.total}
        fps={FPS}
        width={W}
        height={H}
      />
    ))}
  </>
);
