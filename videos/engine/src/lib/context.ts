import { createContext, useContext } from "react";
import { Rect, Timeline } from "../timeline";

/** The brand's font (`font` of videos/brand/brand.json), loaded in the generated module. */
export { fontFamily } from "../generated/brand";

export const ReelContext = createContext<Timeline | null>(null);

export const useReel = () => {
  const t = useContext(ReelContext);
  if (!t) throw new Error("ReelContext missing");
  return t;
};

/** A named rectangle on a screenshot (content.callouts). */
export const useRect = () => {
  const { content } = useReel();
  return (id: string): Rect => {
    const r = content.callouts[id];
    if (!r) throw new Error(`Unknown callout "${id}". Add it to "callouts" in the content JSON.`);
    return r;
  };
};
