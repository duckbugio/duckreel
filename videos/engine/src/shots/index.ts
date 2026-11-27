import { CtaShot } from "./CtaShot";
import { DeckShot } from "./DeckShot";
import { OutroShot } from "./OutroShot";
import { PhoneShot } from "./PhoneShot";
import { SwarmShot } from "./SwarmShot";
import { Shot } from "./types";
import { VersusShot } from "./VersusShot";

/** "shot" in the content JSON -> component. Add a new shot type here. */
export const SHOTS: Record<string, Shot> = {
  swarm: SwarmShot,
  deck: DeckShot,
  phone: PhoneShot,
  versus: VersusShot,
  outro: OutroShot,
  cta: CtaShot,
};
