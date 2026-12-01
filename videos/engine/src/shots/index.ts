import { CtaShot } from "./CtaShot";
import { DeckShot } from "./DeckShot";
import { CardShot, ChatShot, FlowShot, RankShot, SplitShot, StepsShot, StingShot, TilesShot } from "./explain";
import { OutroShot } from "./OutroShot";
import { PhoneShot } from "./PhoneShot";
import { SwarmShot } from "./SwarmShot";
import { PosterShot } from "./PosterShot";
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
  // explainer shots (concept-first, `explainer` layout)
  sting: StingShot,
  tiles: TilesShot,
  steps: StepsShot,
  flow: FlowShot,
  split: SplitShot,
  rank: RankShot,
  chat: ChatShot,
  card: CardShot,
  // word-first reels: big typography, answer rows, pictures of the project
  poster: PosterShot,
};
