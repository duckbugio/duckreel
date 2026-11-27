import { STYLE } from "../timeline";

const S = STYLE.shadow;

/**
 * The shadow of everything that floats above the dotted ground. One preset (STYLE.shadow), one light
 * (straight from above): a small sharp contact shadow that pins the object to the page plus a modest
 * ambient one that lifts it. `k` 0..1 follows the entrance spring; `lift` > 1 for big, far objects.
 */

/** For transparent cutouts: follows the alpha shape. */
export const shadowFilter = (k = 1, lift = 1) =>
  k < 0.02
    ? undefined
    : `drop-shadow(0 ${S.contactY}px ${S.contactBlur}px rgba(${S.color},${S.contactAlpha * k})) ` +
      `drop-shadow(0 ${S.ambientY * lift * k}px ${S.ambientBlur * lift * k}px rgba(${S.color},${S.ambientAlpha * k}))`;

/** For our own rounded cards (box-shadow blur is ~2x a drop-shadow radius, hence the factor). */
export const shadowBox = (k = 1, lift = 1, tint: string = S.color) =>
  `0 ${S.contactY}px ${S.contactBlur * 2}px rgba(${tint},${S.contactAlpha * k}), ` +
  `0 ${S.ambientY * lift * k}px ${S.ambientBlur * 2 * lift * k}px rgba(${tint},${S.ambientAlpha * k}), ` +
  `0 0 0 1px rgba(${S.color},0.05)`;
